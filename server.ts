import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(__dirname, 'data');
const CONFIG_FILE = path.resolve(DATA_DIR, 'app-config.json');

interface ServerConfig {
  gasUrl: string;
  updatedAt: string;
}

/**
 * Validasi ketat URL Google Apps Script Web App untuk mencegah SSRF.
 * Hanya mengizinkan HTTPS ke domain resmi script.google.com/macros/ atau /a/macros/.
 */
function parseValidGasUrl(rawUrl: unknown): string {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return '';
  }
  if (parsed.protocol !== 'https:') return '';
  if (parsed.hostname !== 'script.google.com') return '';
  const isMacrosPath =
    parsed.pathname.startsWith('/macros/') ||
    /^\/a\/[^/]+\/macros\//.test(parsed.pathname);
  if (!isMacrosPath) return '';
  return parsed.toString();
}

function readPersistedConfig(): ServerConfig | null {
  try {
    if (!fs.existsSync(CONFIG_FILE)) return null;
    const raw = fs.readFileSync(CONFIG_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<ServerConfig>;
    return {
      gasUrl: parseValidGasUrl(parsed.gasUrl),
      updatedAt: String(parsed.updatedAt || ''),
    };
  } catch {
    return null;
  }
}

function writePersistedConfig(gasUrl: string): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const payload: ServerConfig = {
    gasUrl,
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(payload, null, 2), 'utf8');
}

function getEffectiveGasConfig(): {
  gasUrl: string;
  source: 'env' | 'server' | 'none';
} {
  const persisted = readPersistedConfig();
  if (persisted) {
    if (persisted.gasUrl) {
      return { gasUrl: persisted.gasUrl, source: 'server' };
    }
    return { gasUrl: '', source: 'none' };
  }

  const envUrl = parseValidGasUrl(
    process.env.GAS_WEBAPP_URL || process.env.VITE_GAS_WEBAPP_URL || ''
  );
  if (envUrl) {
    return { gasUrl: envUrl, source: 'env' };
  }

  return { gasUrl: '', source: 'none' };
}

async function fetchGasPublic(gasUrl: string): Promise<{ ok: boolean; [k: string]: unknown }> {
  const separator = gasUrl.includes('?') ? '&' : '?';
  const target = `${gasUrl}${separator}action=public&t=${Date.now()}`;
  const res = await fetch(target, {
    method: 'GET',
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`Google Apps Script merespons HTTP ${res.status}.`);
  }
  const text = await res.text();
  try {
    return JSON.parse(text) as { ok: boolean; [k: string]: unknown };
  } catch {
    throw new Error(
      'Google Apps Script tidak mengembalikan JSON (kemungkinan halaman login Google). Pastikan deployment Web App diset "Execute as: Me" dan "Who has access: Anyone", serta jalankan setupSpreadsheet() untuk menyetujui izin.'
    );
  }
}

async function postToGasServer(
  gasUrl: string,
  bodyObj: Record<string, unknown>
): Promise<{ ok: boolean; code?: string; message?: string; [k: string]: unknown }> {
  const res = await fetch(gasUrl, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(bodyObj),
  });
  if (!res.ok) {
    throw new Error(`Google Apps Script merespons HTTP ${res.status}.`);
  }
  const text = await res.text();
  try {
    return JSON.parse(text) as { ok: boolean; code?: string; message?: string; [k: string]: unknown };
  } catch {
    throw new Error(
      'Apps Script mengembalikan halaman error/otorisasi (bukan JSON). Buka editor Apps Script, jalankan setupSpreadsheet() untuk menyetujui izin Google Drive & Sheets, lalu Deploy → New version.'
    );
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  // Endpoint konfigurasi bersama lintas perangkat
  app.get('/api/config', (_req: Request, res: Response) => {
    const cfg = getEffectiveGasConfig();
    res.json({
      ok: true,
      configured: Boolean(cfg.gasUrl),
      source: cfg.source,
      gasUrl: cfg.gasUrl,
    });
  });

  // Simpan / putuskan koneksi Google Apps Script secara global di server (khusus Superadmin)
  app.post('/api/config', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as {
        gasUrl?: string;
        username?: string;
        pin?: string;
      };

      const rawUrl = String(body.gasUrl || '').trim();
      const username = String(body.username || '').trim();
      const pin = String(body.pin || '').trim();

      if (!username || !pin) {
        res.status(401).json({
          ok: false,
          message: 'Kredensial Superadmin diperlukan untuk mengubah koneksi database.',
        });
        return;
      }

      if (!rawUrl) {
        // Beralih kembali ke Mode Simulasi Lokal: verifikasi ke GAS aktif bila ada
        const current = getEffectiveGasConfig();
        if (current.gasUrl) {
          const authCheck = await postToGasServer(current.gasUrl, {
            action: 'adminDashboard',
            username,
            pin,
          });
          const userRole = (authCheck.currentUser as { role?: string } | undefined)?.role;
          if (!authCheck.ok || userRole !== 'superadmin') {
            res.status(403).json({
              ok: false,
              message: authCheck.message || 'Hanya Superadmin yang dapat mengubah koneksi server.',
            });
            return;
          }
        }
        writePersistedConfig('');
        res.json({
          ok: true,
          configured: false,
          source: 'none',
          gasUrl: '',
        });
        return;
      }

      const validUrl = parseValidGasUrl(rawUrl);
      if (!validUrl) {
        res.status(400).json({
          ok: false,
          message:
            'URL harus berupa URL Web App Google Apps Script resmi (https://script.google.com/macros/s/.../exec).',
        });
        return;
      }

      // 1. Uji koneksi GET publik ke Google Apps Script
      const publicCheck = await fetchGasPublic(validUrl);
      if (!publicCheck.ok) {
        res.status(400).json({
          ok: false,
          message: String(
            publicCheck.message || 'Endpoint Google Apps Script menolak permintaan publik.'
          ),
        });
        return;
      }

      // 2. Verifikasi kredensial Superadmin pada target Google Apps Script
      const authCheck = await postToGasServer(validUrl, {
        action: 'adminDashboard',
        username,
        pin,
      });

      if (!authCheck.ok) {
        const isUnauthorized = authCheck.code === 'UNAUTHORIZED';
        res.status(isUnauthorized ? 401 : 400).json({
          ok: false,
          code: authCheck.code || 'AUTH_ERROR',
          message: isUnauthorized
            ? 'Username atau PIN tidak cocok dengan sheet AdminUsers di Google Spreadsheet tujuan. Pastikan akun Anda terdaftar sebagai superadmin di Spreadsheet tersebut.'
            : String(authCheck.message || 'Gagal memverifikasi Superadmin di Google Spreadsheet.'),
        });
        return;
      }

      const userRole = (authCheck.currentUser as { role?: string } | undefined)?.role;
      if (userRole !== 'superadmin') {
        res.status(403).json({
          ok: false,
          message: 'Akses ditolak. Hanya akun dengan role superadmin yang dapat menghubungkan server.',
        });
        return;
      }

      writePersistedConfig(validUrl);
      res.json({
        ok: true,
        configured: true,
        source: 'server',
        gasUrl: validUrl,
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'Gagal menguji dan menyimpan koneksi Google Apps Script.',
      });
    }
  });

  // Proxy same-origin GET ke Google Apps Script (mengatasi blokir CORS/redirect di browser HP)
  app.get('/api/gas', async (req: Request, res: Response) => {
    try {
      const cfg = getEffectiveGasConfig();
      const headerGas = parseValidGasUrl(req.header('x-gas-url'));
      const targetUrl = cfg.gasUrl || headerGas;

      if (!targetUrl) {
        res.status(400).json({
          ok: false,
          code: 'NOT_CONFIGURED',
          message: 'URL Google Apps Script belum dihubungkan di server.',
        });
        return;
      }

      const data = await fetchGasPublic(targetUrl);
      res.json(data);
    } catch (err) {
      res.status(502).json({
        ok: false,
        message:
          err instanceof Error ? err.message : 'Gagal mengambil data dari Google Apps Script.',
      });
    }
  });

  // Proxy same-origin POST ke Google Apps Script
  app.post('/api/gas', async (req: Request, res: Response) => {
    try {
      const cfg = getEffectiveGasConfig();
      const headerGas = parseValidGasUrl(req.header('x-gas-url'));
      const targetUrl = cfg.gasUrl || headerGas;

      if (!targetUrl) {
        res.status(400).json({
          ok: false,
          code: 'NOT_CONFIGURED',
          message: 'URL Google Apps Script belum dihubungkan di server.',
        });
        return;
      }

      const payload = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      const data = await postToGasServer(targetUrl, payload);
      res.json(data);
    } catch (err) {
      res.status(502).json({
        ok: false,
        message:
          err instanceof Error ? err.message : 'Gagal mengirim permintaan ke Google Apps Script.',
      });
    }
  });

  const isProd =
    process.env.NODE_ENV === 'production' || process.env.npm_lifecycle_event === 'start';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server Pemilihan Ketua RT berjalan di port ${PORT}`);
  });
}

startServer();
