import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import type { AdminDashboardData } from '../types/election';

function makeFileSlug(judul: string): string {
  return (
    judul
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'pemilu-rt'
  );
}

function formatDateTime(iso: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function safeSpreadsheetText(val: string): string {
  const str = String(val ?? '');
  return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
}

export function exportResultsToXlsx(data: AdminDashboardData): void {
  const wb = XLSX.utils.book_new();
  const total = data.summary.totalSuara;

  // Sheet 1: Ringkasan Hasil
  const summaryRows: (string | number)[][] = [
    ['LAPORAN HASIL PEMILIHAN KETUA RT'],
    ['Judul Pemilihan', data.meta.judul],
    ['Periode', data.meta.periode],
    ['Status', data.meta.status],
    ['Total Suara Masuk', total],
    ['Diekspor Oleh', `${data.currentUser.nama} (${data.currentUser.role})`],
    ['Waktu Ekspor', new Date().toLocaleString('id-ID')],
    [],
    ['No. Urut', 'ID Kandidat', 'Nama Kandidat', 'Jumlah Suara', 'Persentase (%)'],
    ...data.summary.perKandidat.map((k) => [
      k.nomorUrut,
      safeSpreadsheetText(k.id),
      safeSpreadsheetText(k.nama),
      k.jumlahSuara,
      Number(k.persentase.toFixed(1)),
    ]),
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [
    { wch: 18 },
    { wch: 16 },
    { wch: 30 },
    { wch: 16 },
    { wch: 16 },
  ];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan Hasil');

  // Sheet 2: Sebaran per Blok
  const blokRows: (string | number)[][] = [
    ['Blok', 'Jumlah Suara', 'Persentase (%)'],
    ...data.summary.perBlok.map((b) => [
      `Blok ${safeSpreadsheetText(b.blok)}`,
      b.jumlahSuara,
      total > 0 ? Number(((b.jumlahSuara / total) * 100).toFixed(1)) : 0,
    ]),
  ];
  const wsBlok = XLSX.utils.aoa_to_sheet(blokRows);
  wsBlok['!cols'] = [{ wch: 20 }, { wch: 16 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, wsBlok, 'Sebaran Blok');

  // Sheet 3: Daftar Pemilih
  const voterRows: (string | number)[][] = [
    ['No', 'Waktu Vote', 'Terakhir Diubah', 'Nama Pemilih', 'Blok', 'Nomor Rumah', 'Kandidat Pilihan'],
    ...data.votes.map((v, idx) => [
      idx + 1,
      formatDateTime(v.timestamp),
      v.updatedAt ? formatDateTime(v.updatedAt) : '-',
      safeSpreadsheetText(v.namaPemilih),
      safeSpreadsheetText(v.blok),
      safeSpreadsheetText(v.nomorRumah),
      safeSpreadsheetText(v.kandidatNama),
    ]),
  ];
  const wsVoters = XLSX.utils.aoa_to_sheet(voterRows);
  wsVoters['!cols'] = [
    { wch: 6 },
    { wch: 22 },
    { wch: 22 },
    { wch: 26 },
    { wch: 10 },
    { wch: 14 },
    { wch: 28 },
  ];
  XLSX.utils.book_append_sheet(wb, wsVoters, 'Daftar Pemilih');

  const slug = makeFileSlug(data.meta.judul);
  XLSX.writeFile(wb, `hasil-pemilihan-${slug}.xlsx`);
}

export function exportResultsToPdf(data: AdminDashboardData): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const total = data.summary.totalSuara;

  // Header Dokumen
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(15, 23, 42);
  doc.text('LAPORAN HASIL PEMILIHAN KETUA RT', 14, 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(`${data.meta.judul} · ${data.meta.periode}`, 14, 25);
  doc.text(
    `Status: ${data.meta.status} | Total Suara Masuk: ${total} | Dicetak: ${new Date().toLocaleString('id-ID')}`,
    14,
    30
  );
  doc.text(`Petugas: ${data.currentUser.nama} (${data.currentUser.role})`, 14, 35);

  // Tabel 1: Perolehan Kandidat
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('1. Rekapitulasi Perolehan Suara Kandidat', 14, 44);

  autoTable(doc, {
    startY: 47,
    head: [['No. Urut', 'Nama Kandidat', 'Jumlah Suara', 'Persentase']],
    body: data.summary.perKandidat.map((k) => [
      String(k.nomorUrut).padStart(2, '0'),
      k.nama,
      String(k.jumlahSuara),
      `${k.persentase.toFixed(1)}%`,
    ]),
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: [4, 120, 87], textColor: 255 },
    theme: 'grid',
  });

  // Tabel 2: Sebaran Blok
  const afterTallyY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 80;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. Sebaran Suara per Blok', 14, afterTallyY + 10);

  autoTable(doc, {
    startY: afterTallyY + 13,
    head: [['Blok', 'Jumlah Suara', 'Persentase']],
    body:
      data.summary.perBlok.length > 0
        ? data.summary.perBlok.map((b) => [
            `Blok ${b.blok}`,
            String(b.jumlahSuara),
            total > 0 ? `${((b.jumlahSuara / total) * 100).toFixed(1)}%` : '0.0%',
          ])
        : [['-', '0', '0.0%']],
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: [3, 105, 161], textColor: 255 },
    theme: 'grid',
  });

  // Tabel 3: Daftar Pemilih
  const afterBlokY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 120;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('3. Daftar Pemilih Tercatat', 14, afterBlokY + 10);

  autoTable(doc, {
    startY: afterBlokY + 13,
    head: [['No', 'Waktu Vote', 'Nama Pemilih', 'Blok / No.', 'Kandidat Pilihan']],
    body:
      data.votes.length > 0
        ? data.votes.map((v, idx) => [
            String(idx + 1),
            formatDateTime(v.timestamp),
            v.namaPemilih,
            `Blok ${v.blok} No. ${v.nomorRumah}`,
            v.kandidatNama,
          ])
        : [['-', '-', 'Belum ada suara masuk', '-', '-']],
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    headStyles: { fillColor: [15, 23, 42], textColor: 255 },
    theme: 'striped',
  });

  const slug = makeFileSlug(data.meta.judul);
  doc.save(`hasil-pemilihan-${slug}.pdf`);
}
