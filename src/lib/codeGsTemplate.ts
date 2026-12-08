export const CODE_GS_SOURCE = `/**
 * SISTEM PEMILIHAN KETUA RT — GOOGLE APPS SCRIPT BACKEND (Code.gs)
 * Sheet: "Kandidat", "Suara", "Pengaturan", "AdminUsers"
 */
var SHEET_KANDIDAT = 'Kandidat';
var SHEET_SUARA = 'Suara';
var SHEET_PENGATURAN = 'Pengaturan';
var SHEET_ADMIN_USERS = 'AdminUsers';
var EDIT_WINDOW_MS = 10 * 60 * 1000;

function setupSpreadsheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var sheetKandidat = ss.getSheetByName(SHEET_KANDIDAT) || ss.insertSheet(SHEET_KANDIDAT);
  if (sheetKandidat.getLastRow() === 0) {
    sheetKandidat.appendRow(['ID', 'Nama Kandidat', 'Nomor Urut', 'Visi Misi', 'Foto URL']);
    sheetKandidat.getRange(1, 1, 1, 5).setFontWeight('bold').setBackground('#ECFDF5');
    sheetKandidat.setFrozenRows(1);
    sheetKandidat.appendRow(['KND-01', 'H. Budi Santoso', 1, 'Mewujudkan lingkungan RT yang aman, rukun, dan transparan melalui digitalisasi kas warga serta jadwal ronda terpadu.', '']);
    sheetKandidat.appendRow(['KND-02', 'Ibu Siti Rahmawati', 2, 'Menggerakkan program bank sampah, penghijauan jalan warga, dan posyandu aktif demi kenyamanan keluarga.', '']);
  }

  var sheetSuara = ss.getSheetByName(SHEET_SUARA) || ss.insertSheet(SHEET_SUARA);
  if (sheetSuara.getLastRow() === 0) {
    sheetSuara.appendRow(['Timestamp', 'Nama Pemilih', 'Blok', 'Nomor Rumah', 'ID Kandidat', 'Nama Kandidat', 'Device ID', 'Updated At']);
    sheetSuara.getRange(1, 1, 1, 8).setFontWeight('bold').setBackground('#F1F5F9');
    sheetSuara.setFrozenRows(1);
  }

  var sheetPengaturan = ss.getSheetByName(SHEET_PENGATURAN) || ss.insertSheet(SHEET_PENGATURAN);
  if (sheetPengaturan.getLastRow() === 0) {
    sheetPengaturan.appendRow(['Kunci', 'Nilai']);
    sheetPengaturan.getRange(1, 1, 1, 2).setFontWeight('bold').setBackground('#F1F5F9');
    sheetPengaturan.appendRow(['Judul', 'Pemilihan Ketua RT 05 / RW 02']);
    sheetPengaturan.appendRow(['Periode', 'Periode 2026–2029']);
    sheetPengaturan.appendRow(['Status', 'Dibuka']);
    sheetPengaturan.setFrozenRows(1);
  }

  var sheetUsers = ss.getSheetByName(SHEET_ADMIN_USERS) || ss.insertSheet(SHEET_ADMIN_USERS);
  if (sheetUsers.getLastRow() === 0) {
    sheetUsers.appendRow(['ID', 'Username', 'Nama', 'Role', 'PIN', 'Aktif']);
    sheetUsers.getRange(1, 1, 1, 6).setFontWeight('bold').setBackground('#FEF3C7');
    sheetUsers.setFrozenRows(1);
    sheetUsers.appendRow(['ADM-01', 'superadmin', 'Ketua Panitia (Superadmin)', 'superadmin', '999999', 'Ya']);
    sheetUsers.appendRow(['ADM-02', 'admin', 'Panitia Pemungutan Suara', 'admin', '123456', 'Ya']);
  }

  var ssFile = DriveApp.getFileById(ss.getId());
  var parents = ssFile.getParents();
  if (parents.hasNext()) parents.next().getName();
}

function doGet(e) {
  try {
    ensureSheetsExist_();
    var publicPayload = buildPublicSummary_();
    return jsonResponse_({
      ok: true,
      mode: 'sheets',
      meta: publicPayload.meta,
      candidates: publicPayload.candidates,
      summary: publicPayload.summary,
      updatedAt: new Date().toISOString()
    });
  } catch (err) {
    return jsonResponse_({ ok: false, message: 'Gagal memuat data pemilihan: ' + err.message });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    ensureSheetsExist_();
    var rawBody = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var payload = JSON.parse(rawBody);
    var action = String(payload.action || '').trim();

    if (action === 'vote') return handleVote_(payload);
    if (action === 'updateVote') return handleUpdateVote_(payload);
    if (action === 'deviceStatus') return handleDeviceStatus_(payload.deviceId);

    var authUser = authenticateUser_(payload.username, payload.pin);
    if (!authUser) {
      return jsonResponse_({ ok: false, code: 'UNAUTHORIZED', message: 'Username atau PIN tidak valid.' });
    }

    if (action === 'adminDashboard') return handleAdminDashboard_(authUser);
    if (authUser.role !== 'superadmin') {
      return jsonResponse_({ ok: false, code: 'FORBIDDEN', message: 'Akses ditolak. Fitur ini khusus Superadmin.' });
    }

    switch (action) {
      case 'saveCandidate': return handleSaveCandidate_(payload.candidate || {}, authUser);
      case 'uploadCandidatePhoto': return handleUploadCandidatePhoto_(payload);
      case 'deleteCandidate': return handleDeleteCandidate_(payload.candidateId, authUser);
      case 'deleteVote': return handleDeleteVote_(payload.voteTimestamp, payload.blok, payload.nomorRumah, authUser);
      case 'resetVotes': return handleResetVotes_(authUser);
      case 'updateSettings': return handleUpdateSettings_(payload.settings || {}, authUser);
      case 'saveAdminUser': return handleSaveAdminUser_(payload.adminUser || {}, authUser);
      case 'deleteAdminUser': return handleDeleteAdminUser_(payload.userId, authUser);
      default: return jsonResponse_({ ok: false, message: 'Aksi tidak dikenal: ' + action });
    }
  } catch (err) {
    return jsonResponse_({ ok: false, message: 'Terjadi kesalahan server: ' + err.message });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

function handleVote_(payload) {
  var meta = readMeta_();
  if (meta.status === 'Ditutup') {
    return jsonResponse_({ ok: false, code: 'VOTING_CLOSED', message: 'Pemungutan suara saat ini telah ditutup oleh panitia RT.' });
  }
  var nama = cleanText_(payload.nama, 100);
  var blokRaw = cleanText_(payload.blok, 30);
  var nomorRaw = cleanText_(payload.nomorRumah, 20);
  var kandidatId = cleanText_(payload.kandidatId, 40);
  var deviceId = cleanText_(payload.deviceId, 80);
  if (!nama || !blokRaw || !nomorRaw || !kandidatId || !deviceId) {
    return jsonResponse_({ ok: false, code: 'VALIDATION_ERROR', message: 'Nama lengkap, blok, nomor rumah, identitas perangkat, dan kandidat wajib diisi.' });
  }
  var houseKey = normalizeHouseKey_(blokRaw, nomorRaw);
  var existingVotes = readVotesRaw_();
  for (var i = 0; i < existingVotes.length; i++) {
    if (existingVotes[i].deviceId && existingVotes[i].deviceId === deviceId) {
      return jsonResponse_({ ok: false, code: 'DUPLICATE_DEVICE', message: 'Perangkat ini sudah digunakan untuk memilih (1 perangkat hanya dapat memilih 1 kali).' });
    }
    if (normalizeHouseKey_(existingVotes[i].blok, existingVotes[i].nomorRumah) === houseKey) {
      return jsonResponse_({ ok: false, code: 'DUPLICATE_HOUSE', message: 'Rumah Blok ' + blokRaw.toUpperCase() + ' No. ' + nomorRaw.toUpperCase() + ' sudah tercatat menggunakan hak pilihnya.' });
    }
  }
  var candidates = readCandidates_();
  var selected = null;
  for (var j = 0; j < candidates.length; j++) {
    if (candidates[j].id === kandidatId) { selected = candidates[j]; break; }
  }
  if (!selected) return jsonResponse_({ ok: false, code: 'CANDIDATE_NOT_FOUND', message: 'Kandidat yang dipilih tidak ditemukan.' });

  var timestamp = new Date().toISOString();
  SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SUARA)
    .appendRow([timestamp, nama, blokRaw.toUpperCase(), nomorRaw.toUpperCase(), selected.id, selected.nama, deviceId, '']);
  SpreadsheetApp.flush();

  var updatedPublic = buildPublicSummary_();
  return jsonResponse_({
    ok: true,
    message: 'Terima kasih, suara Anda berhasil dicatat.',
    receipt: {
      deviceId: deviceId,
      timestamp: timestamp,
      updatedAt: '',
      namaPemilih: nama,
      kandidatId: selected.id,
      kandidatNama: selected.nama,
      nomorUrut: selected.nomorUrut,
      blok: blokRaw.toUpperCase(),
      nomorRumah: nomorRaw.toUpperCase()
    },
    meta: updatedPublic.meta,
    candidates: updatedPublic.candidates,
    summary: updatedPublic.summary
  });
}

function handleUpdateVote_(payload) {
  var meta = readMeta_();
  if (meta.status === 'Ditutup') {
    return jsonResponse_({ ok: false, code: 'VOTING_CLOSED', message: 'Pemungutan suara telah ditutup sehingga pilihan tidak dapat diubah.' });
  }
  var deviceId = cleanText_(payload.deviceId, 80);
  var kandidatId = cleanText_(payload.kandidatId, 40);
  if (!deviceId || !kandidatId) {
    return jsonResponse_({ ok: false, message: 'Identitas perangkat dan kandidat pilihan wajib diisi.' });
  }
  var candidates = readCandidates_();
  var selected = null;
  for (var j = 0; j < candidates.length; j++) {
    if (candidates[j].id === kandidatId) { selected = candidates[j]; break; }
  }
  if (!selected) return jsonResponse_({ ok: false, code: 'CANDIDATE_NOT_FOUND', message: 'Kandidat pilihan tidak ditemukan.' });

  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SUARA);
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return jsonResponse_({ ok: false, code: 'VOTE_NOT_FOUND', message: 'Data suara perangkat ini tidak ditemukan.' });

  var rows = sheet.getRange(2, 1, lastRow - 1, 8).getValues();
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][6] || '').trim() === deviceId) {
      var tsRaw = rows[i][0];
      var voteTime = tsRaw instanceof Date ? tsRaw.getTime() : new Date(String(tsRaw)).getTime();
      if (isNaN(voteTime) || (new Date().getTime() - voteTime) > EDIT_WINDOW_MS) {
        return jsonResponse_({ ok: false, code: 'VOTE_LOCKED', message: 'Batas waktu 10 menit telah berakhir. Pilihan Anda sudah terkunci permanen.' });
      }
      var updatedAt = new Date().toISOString();
      sheet.getRange(i + 2, 5, 1, 2).setValues([[selected.id, selected.nama]]);
      sheet.getRange(i + 2, 8).setValue(updatedAt);
      SpreadsheetApp.flush();
      var updatedPublic = buildPublicSummary_();
      return jsonResponse_({
        ok: true,
        message: 'Pilihan kandidat Anda berhasil diperbarui.',
        receipt: {
          deviceId: deviceId,
          timestamp: tsRaw instanceof Date ? tsRaw.toISOString() : String(tsRaw),
          updatedAt: updatedAt,
          namaPemilih: String(rows[i][1] || '').trim(),
          kandidatId: selected.id,
          kandidatNama: selected.nama,
          nomorUrut: selected.nomorUrut,
          blok: String(rows[i][2] || '').trim(),
          nomorRumah: String(rows[i][3] || '').trim()
        },
        meta: updatedPublic.meta,
        candidates: updatedPublic.candidates,
        summary: updatedPublic.summary
      });
    }
  }
  return jsonResponse_({ ok: false, code: 'VOTE_NOT_FOUND', message: 'Data suara perangkat ini tidak ditemukan.' });
}

function handleDeviceStatus_(deviceId) {
  var cleanId = cleanText_(deviceId, 80);
  if (!cleanId) return jsonResponse_({ ok: true, hasVoted: false });
  var votes = readVotesRaw_();
  var candidates = readCandidates_();
  for (var i = 0; i < votes.length; i++) {
    if (votes[i].deviceId === cleanId) {
      var voteTime = new Date(votes[i].timestamp).getTime();
      var locked = isNaN(voteTime) || (new Date().getTime() - voteTime) >= EDIT_WINDOW_MS;
      var nomorUrut = 0;
      for (var j = 0; j < candidates.length; j++) {
        if (candidates[j].id === votes[i].kandidatId) { nomorUrut = candidates[j].nomorUrut; break; }
      }
      return jsonResponse_({
        ok: true,
        hasVoted: true,
        locked: locked,
        receipt: {
          deviceId: cleanId,
          timestamp: votes[i].timestamp,
          updatedAt: votes[i].updatedAt || '',
          namaPemilih: votes[i].namaPemilih,
          kandidatId: votes[i].kandidatId,
          kandidatNama: votes[i].kandidatNama,
          nomorUrut: nomorUrut,
          blok: votes[i].blok,
          nomorRumah: votes[i].nomorRumah
        }
      });
    }
  }
  return jsonResponse_({ ok: true, hasVoted: false });
}

function handleAdminDashboard_(authUser) {
  var publicPayload = buildPublicSummary_();
  var votes = readVotesRaw_();
  var blokMap = {};
  for (var i = 0; i < votes.length; i++) {
    var b = votes[i].blok || 'Lainnya';
    blokMap[b] = (blokMap[b] || 0) + 1;
  }
  var perBlok = Object.keys(blokMap).sort().map(function (blokName) {
    return { blok: blokName, jumlahSuara: blokMap[blokName] };
  });
  var res = {
    ok: true,
    currentUser: { id: authUser.id, username: authUser.username, nama: authUser.nama, role: authUser.role },
    meta: publicPayload.meta,
    candidates: publicPayload.candidates,
    summary: { totalSuara: publicPayload.summary.totalSuara, perKandidat: publicPayload.summary.perKandidat, perBlok: perBlok },
    votes: votes,
    updatedAt: new Date().toISOString()
  };
  if (authUser.role === 'superadmin') {
    res.adminUsers = readAdminUsers_().map(function (u) {
      return { id: u.id, username: u.username, nama: u.nama, role: u.role, aktif: u.aktif };
    });
  }
  return jsonResponse_(res);
}

function handleSaveCandidate_(cand, authUser) {
  var id = cleanText_(cand.id, 40);
  var nama = cleanText_(cand.nama, 100);
  var nomorUrut = Number(cand.nomorUrut || 1);
  var visiMisi = cleanText_(cand.visiMisi, 1000);
  var fotoUrl = cleanText_(cand.fotoUrl, 500);
  if (!nama || !visiMisi || isNaN(nomorUrut) || nomorUrut < 1) {
    return jsonResponse_({ ok: false, message: 'Nomor urut, nama kandidat, dan visi-misi wajib diisi dengan benar.' });
  }
  if (fotoUrl && !/^https?:\\/\\//i.test(fotoUrl)) {
    return jsonResponse_({ ok: false, message: 'Foto URL harus diawali http:// atau https://.' });
  }
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_KANDIDAT);
  var lastRow = sheet.getLastRow();
  if (id && lastRow > 1) {
    var values = sheet.getRange(2, 1, lastRow - 1, 5).getValues();
    for (var i = 0; i < values.length; i++) {
      if (String(values[i][0]).trim() === id) {
        sheet.getRange(i + 2, 1, 1, 5).setValues([[id, nama, nomorUrut, visiMisi, fotoUrl]]);
        return handleAdminDashboard_(authUser);
      }
    }
  }
  sheet.appendRow([id || 'KND-' + String(new Date().getTime()).slice(-6), nama, nomorUrut, visiMisi, fotoUrl]);
  return handleAdminDashboard_(authUser);
}

function handleUploadCandidatePhoto_(payload) {
  var allowedMimes = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
  var mimeType = String(payload.mimeType || 'image/jpeg').trim().toLowerCase();
  if (!allowedMimes.hasOwnProperty(mimeType)) {
    return jsonResponse_({ ok: false, message: 'Format gambar tidak didukung. Gunakan JPG, PNG, WebP, atau GIF.' });
  }
  var rawBase64 = String(payload.base64Data || '').trim();
  if (rawBase64.indexOf('base64,') !== -1) rawBase64 = rawBase64.split('base64,')[1];
  if (!rawBase64 || rawBase64.length > 5500000) {
    return jsonResponse_({ ok: false, message: 'Ukuran foto terlalu besar atau kosong (maksimal ~4 MB).' });
  }
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var ssFile = DriveApp.getFileById(ss.getId());
  var parents = ssFile.getParents();
  var targetFolder = parents.hasNext() ? parents.next() : DriveApp.getRootFolder();
  var baseName = cleanText_(payload.fileName || 'kandidat', 60).replace(/\\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'foto_kandidat';
  var safeFileName = baseName + '_' + new Date().getTime() + '.' + allowedMimes[mimeType];
  var blob = Utilities.newBlob(Utilities.base64Decode(rawBase64), mimeType, safeFileName);
  var uploadedFile = targetFolder.createFile(blob);
  try { uploadedFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (shareErr) {}
  return jsonResponse_({
    ok: true,
    fileId: uploadedFile.getId(),
    fileName: uploadedFile.getName(),
    folderName: targetFolder.getName(),
    fotoUrl: 'https://drive.google.com/thumbnail?id=' + uploadedFile.getId() + '&sz=w800'
  });
}

function handleDeleteCandidate_(candidateId, authUser) {
  var id = cleanText_(candidateId, 40);
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_KANDIDAT);
  var lastRow = sheet.getLastRow();
  if (id && lastRow > 1) {
    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = ids.length - 1; i >= 0; i--) {
      if (String(ids[i][0]).trim() === id) { sheet.deleteRow(i + 2); return handleAdminDashboard_(authUser); }
    }
  }
  return jsonResponse_({ ok: false, message: 'Kandidat tidak ditemukan.' });
}

function handleDeleteVote_(timestamp, blok, nomorRumah, authUser) {
  var targetKey = normalizeHouseKey_(blok, nomorRumah);
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SUARA);
  var lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    var values = sheet.getRange(2, 1, lastRow - 1, 4).getValues();
    for (var i = values.length - 1; i >= 0; i--) {
      var rowTs = values[i][0] instanceof Date ? values[i][0].toISOString() : String(values[i][0]).trim();
      if (rowTs === String(timestamp).trim() && normalizeHouseKey_(values[i][2], values[i][3]) === targetKey) {
        sheet.deleteRow(i + 2);
        return handleAdminDashboard_(authUser);
      }
    }
  }
  return jsonResponse_({ ok: false, message: 'Data suara tidak ditemukan.' });
}

function handleResetVotes_(authUser) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SUARA);
  var lastRow = sheet.getLastRow();
  if (lastRow > 1) sheet.deleteRows(2, lastRow - 1);
  return handleAdminDashboard_(authUser);
}

function handleUpdateSettings_(settings, authUser) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_PENGATURAN);
  var lastRow = sheet.getLastRow();
  if (lastRow > 1) sheet.deleteRows(2, lastRow - 1);
  sheet.appendRow(['Judul', cleanText_(settings.judul, 120) || 'Pemilihan Ketua RT 05 / RW 02']);
  sheet.appendRow(['Periode', cleanText_(settings.periode, 60) || 'Periode 2026–2029']);
  sheet.appendRow(['Status', settings.status === 'Ditutup' ? 'Ditutup' : 'Dibuka']);
  return handleAdminDashboard_(authUser);
}

function handleSaveAdminUser_(user, authUser) {
  var id = cleanText_(user.id, 40);
  var username = cleanText_(user.username, 40).toLowerCase().replace(/\\s+/g, '');
  var nama = cleanText_(user.nama, 80);
  var role = user.role === 'superadmin' ? 'superadmin' : 'admin';
  var pin = cleanText_(user.pin, 40);
  var aktif = user.aktif === false ? 'Tidak' : 'Ya';
  if (!username || !nama) return jsonResponse_({ ok: false, message: 'Username dan nama lengkap wajib diisi.' });
  var existing = readAdminUsers_();
  for (var k = 0; k < existing.length; k++) {
    if (existing[k].username.toLowerCase() === username && existing[k].id !== id) {
      return jsonResponse_({ ok: false, message: 'Username "' + username + '" sudah dipakai.' });
    }
  }
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_ADMIN_USERS);
  var lastRow = sheet.getLastRow();
  if (id && lastRow > 1) {
    var rows = sheet.getRange(2, 1, lastRow - 1, 6).getValues();
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][0]).trim() === id) {
        var finalPin = pin ? pin : String(rows[i][4] || '').trim();
        if (finalPin.length < 4) return jsonResponse_({ ok: false, message: 'PIN minimal 4 karakter.' });
        if ((role !== 'superadmin' || aktif !== 'Ya') && String(rows[i][3]).trim() === 'superadmin') {
          var activeSupers = existing.filter(function (u) { return u.role === 'superadmin' && u.aktif && u.id !== id; });
          if (activeSupers.length === 0) return jsonResponse_({ ok: false, message: 'Minimal harus ada 1 akun Superadmin aktif.' });
        }
        sheet.getRange(i + 2, 1, 1, 6).setValues([[id, username, nama, role, finalPin, aktif]]);
        return handleAdminDashboard_(authUser);
      }
    }
  }
  if (!pin || pin.length < 4) return jsonResponse_({ ok: false, message: 'PIN baru wajib diisi minimal 4 karakter.' });
  sheet.appendRow(['ADM-' + String(new Date().getTime()).slice(-6), username, nama, role, pin, aktif]);
  return handleAdminDashboard_(authUser);
}

function handleDeleteAdminUser_(userId, authUser) {
  var id = cleanText_(userId, 40);
  if (id === authUser.id) return jsonResponse_({ ok: false, message: 'Anda tidak dapat menghapus akun yang sedang digunakan.' });
  var existing = readAdminUsers_();
  var target = null;
  for (var k = 0; k < existing.length; k++) if (existing[k].id === id) { target = existing[k]; break; }
  if (!target) return jsonResponse_({ ok: false, message: 'User admin tidak ditemukan.' });
  if (target.role === 'superadmin') {
    var activeSupers = existing.filter(function (u) { return u.role === 'superadmin' && u.aktif && u.id !== id; });
    if (activeSupers.length === 0) return jsonResponse_({ ok: false, message: 'Minimal harus ada 1 Superadmin aktif.' });
  }
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_ADMIN_USERS);
  var lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = ids.length - 1; i >= 0; i--) {
      if (String(ids[i][0]).trim() === id) { sheet.deleteRow(i + 2); return handleAdminDashboard_(authUser); }
    }
  }
  return jsonResponse_({ ok: false, message: 'User admin tidak ditemukan.' });
}

function buildPublicSummary_() {
  var meta = readMeta_();
  var candidates = readCandidates_();
  var votes = readVotesRaw_();
  var countMap = {};
  for (var i = 0; i < candidates.length; i++) countMap[candidates[i].id] = 0;
  for (var j = 0; j < votes.length; j++) if (countMap.hasOwnProperty(votes[j].kandidatId)) countMap[votes[j].kandidatId] += 1;
  var totalSuara = votes.length;
  var perKandidat = candidates.map(function (c) {
    var count = countMap[c.id] || 0;
    return { id: c.id, nama: c.nama, nomorUrut: c.nomorUrut, jumlahSuara: count, persentase: totalSuara > 0 ? Math.round((count / totalSuara) * 1000) / 10 : 0 };
  });
  return { meta: meta, candidates: candidates, summary: { totalSuara: totalSuara, perKandidat: perKandidat } };
}

function readCandidates_() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_KANDIDAT);
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  var rows = sheet.getRange(2, 1, lastRow - 1, 5).getValues();
  var list = [];
  for (var i = 0; i < rows.length; i++) {
    var id = String(rows[i][0] || '').trim();
    var nama = String(rows[i][1] || '').trim();
    if (!id || !nama) continue;
    list.push({ id: id, nama: nama, nomorUrut: Number(rows[i][2]) || i + 1, visiMisi: String(rows[i][3] || '').trim(), fotoUrl: String(rows[i][4] || '').trim() });
  }
  return list.sort(function (a, b) { return a.nomorUrut - b.nomorUrut; });
}

function readVotesRaw_() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SUARA);
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  var numCols = Math.max(sheet.getLastColumn(), 8);
  var rows = sheet.getRange(2, 1, lastRow - 1, numCols).getValues();
  var list = [];
  for (var i = 0; i < rows.length; i++) {
    var ts = rows[i][0];
    var nama = String(rows[i][1] || '').trim();
    if (!nama) continue;
    var upd = rows[i][7];
    list.push({
      timestamp: ts instanceof Date ? ts.toISOString() : String(ts || '').trim(),
      namaPemilih: nama,
      blok: String(rows[i][2] || '').trim(),
      nomorRumah: String(rows[i][3] || '').trim(),
      kandidatId: String(rows[i][4] || '').trim(),
      kandidatNama: String(rows[i][5] || '').trim(),
      deviceId: String(rows[i][6] || '').trim(),
      updatedAt: upd instanceof Date ? upd.toISOString() : String(upd || '').trim()
    });
  }
  return list.reverse();
}

function readMeta_() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_PENGATURAN);
  var result = { judul: 'Pemilihan Ketua RT 05 / RW 02', periode: 'Periode 2026–2029', status: 'Dibuka' };
  if (!sheet || sheet.getLastRow() <= 1) return result;
  var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues();
  for (var i = 0; i < rows.length; i++) {
    var key = String(rows[i][0] || '').trim();
    var val = String(rows[i][1] || '').trim();
    if (key === 'Judul' && val) result.judul = val;
    if (key === 'Periode' && val) result.periode = val;
    if (key === 'Status' && (val === 'Dibuka' || val === 'Ditutup')) result.status = val;
  }
  return result;
}

function readAdminUsers_() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_ADMIN_USERS);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 6).getValues();
  var list = [];
  for (var i = 0; i < rows.length; i++) {
    var id = String(rows[i][0] || '').trim();
    var username = String(rows[i][1] || '').trim();
    if (!id || !username) continue;
    list.push({
      id: id,
      username: username,
      nama: String(rows[i][2] || '').trim(),
      role: String(rows[i][3] || '').trim() === 'superadmin' ? 'superadmin' : 'admin',
      pin: String(rows[i][4] || '').trim(),
      aktif: String(rows[i][5] || '').trim().toLowerCase() !== 'tidak'
    });
  }
  return list;
}

function authenticateUser_(username, pin) {
  var cleanUser = String(username || '').trim().toLowerCase();
  var cleanPin = String(pin || '').trim();
  if (!cleanUser || !cleanPin) return null;
  var users = readAdminUsers_();
  for (var i = 0; i < users.length; i++) {
    if (users[i].aktif && users[i].username.toLowerCase() === cleanUser && users[i].pin === cleanPin) return users[i];
  }
  return null;
}

function ensureSheetsExist_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss.getSheetByName(SHEET_KANDIDAT) || !ss.getSheetByName(SHEET_SUARA) || !ss.getSheetByName(SHEET_PENGATURAN) || !ss.getSheetByName(SHEET_ADMIN_USERS)) {
    setupSpreadsheet();
  }
}

function normalizeHouseKey_(blok, nomorRumah) {
  var b = String(blok || '').trim().toUpperCase().replace(/^BLOK\\s+/i, '').replace(/\\s+/g, '');
  var n = String(nomorRumah || '').trim().toUpperCase().replace(/^NO\\.?\\s*/i, '').replace(/^0+(\\d)/, '$1').replace(/\\s+/g, '');
  return b + '|' + n;
}

function cleanText_(val, maxLen) {
  return String(val || '').replace(/[\\r\\n]+/g, ' ').trim().slice(0, maxLen || 200);
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}`;
