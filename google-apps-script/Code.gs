// Run setupXiuWall once in the Apps Script editor, then deploy as a web app.
const XIU_ORIGIN = 'https://meownii.github.io';
const XIU_BLOCKED_TERMS = []; // Add custom words or phrases here.
const XIU_PNG_LIMIT = 512 * 1024;
const XIU_PAGE_SIZE = 24;
const XIU_REASONS = ['inappropriate', 'harassment', 'spam', 'other'];

function setupXiuWall() {
  const owner = Session.getEffectiveUser().getEmail();
  if (!owner || Session.getActiveUser().getEmail() !== owner) throw new Error('Run setup from the owner’s Apps Script editor.');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const config = PropertiesService.getScriptProperties();
    let sheetId = config.getProperty('XIU_SHEET');
    if (!sheetId) {
      const book = SpreadsheetApp.create('Xiu Doodle Wall');
      sheetId = book.getId();
      config.setProperty('XIU_SHEET', sheetId);
    }
    let folderId = config.getProperty('XIU_FOLDER');
    if (!folderId) {
      folderId = DriveApp.createFolder('Xiu Doodle Wall — drawings').getId();
      config.setProperty('XIU_FOLDER', folderId);
    }
    const book = SpreadsheetApp.openById(sheetId);
    const fields = {
      Drawings: ['ID', 'Posted UTC', 'Private Drive file ID', 'Request ID'],
      Messages: ['ID', 'Posted UTC', 'Message', 'Request ID'],
      Reports: ['Kind and post ID', 'Reporter key', 'Reason', 'Reported UTC'],
      'Blocked images': ['Image fingerprint'],
      Setup: ['Setting', 'Value']
    };
    Object.keys(fields).forEach(name => {
      const tab = book.getSheetByName(name) || book.insertSheet(name);
      if (!tab.getLastRow()) {
        tab.appendRow(fields[name]);
        tab.setFrozenRows(1);
      }
    });
    let token = config.getProperty('XIU_ADMIN');
    if (!token) {
      token = Utilities.getUuid() + Utilities.getUuid();
      config.setProperty('XIU_ADMIN', token);
    }
    book.getSheetByName('Setup').getRange(2, 1, 2, 2).setValues([
      ['Optional admin token (keep private)', token],
      ['Private image folder', 'https://drive.google.com/drive/folders/' + folderId]
    ]);
    SpreadsheetApp.flush();
    console.log('Xiu wall ready. Private spreadsheet: ' + book.getUrl());
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  const channel = e && e.parameter && e.parameter.channel;
  if (!validId_(channel)) {
    return HtmlService.createHtmlOutput('Xiu Doodle Wall service. Open the Doodle Room on the Xiu website.');
  }

  const html = `<!doctype html><meta charset="utf-8"><script>
    (() => {
      const origin = ${JSON.stringify(XIU_ORIGIN)};
      const channel = ${JSON.stringify(channel)};
      if (window.top === window) return;
      const say = (payload) => window.top.postMessage({ ...payload, xiuWall: channel }, origin);
      window.addEventListener("message", (event) => {
        if (event.origin !== origin || event.source !== window.top) return;
        const request = event.data;
        if (request?.xiuWall !== channel || typeof request.id !== "string") return;
        google.script.run
          .withSuccessHandler(result => say({ id: request.id, result }))
          .withFailureHandler(() => say({ id: request.id, result: { ok: false, error: "The Google service could not process the request. Please try again." } }))
          .wallRequest(request.action, request.payload);
      });
      say({ ready: true });
    })();
  </script>`;
  return HtmlService.createHtmlOutput(html)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function validId_(value) {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

function result_(fields) {
  return Object.assign({ ok: true }, fields);
}

function fail_(message) {
  return { ok: false, error: message };
}

function find_(sheet, column, value) {
  const end = sheet.getLastRow();
  if (end < 2) return null;
  return sheet.getRange(2, column, end - 1, 1)
    .createTextFinder(value).matchEntireCell(true).matchCase(true).findNext();
}

function table_(book, kind) {
  return book.getSheetByName(kind === 'message' ? 'Messages' : 'Drawings');
}

function withWrite_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return fail_('The wall is busy. Please try again.');
  try {
    const result = fn();
    SpreadsheetApp.flush();
    return result;
  } finally {
    lock.releaseLock();
  }
}

function digest_(value) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, value)
    .map(byte => ((byte + 256) % 256).toString(16).padStart(2, '0')).join('');
}

function rateAllowed_(client, action) {
  const limits = { post: [3, 30], report: [5, 60], admin: [8, 100] }[action];
  const cache = CacheService.getScriptCache();
  const period = Math.floor(Date.now() / 600000);
  const keys = [action + ':' + period + ':' + client, action + ':' + period + ':global'];
  const seen = cache.getAll(keys);
  if (keys.some((key, i) => Number(seen[key] || 0) >= limits[i])) return false;
  const updates = {};
  keys.forEach(key => { updates[key] = String(Number(seen[key] || 0) + 1); });
  cache.putAll(updates, 610);
  return true;
}

function blockedText_(value) {
  const normalize = text => text.normalize('NFKD').toLowerCase()
    .replace(/[\p{M}\p{Cf}]/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  if (/(?:https?:\s*\/\/|www\.|discord\.gg\/)/i.test(value.normalize('NFKC').replace(/\p{Cf}/gu, ''))) return true;
  const text = ' ' + normalize(value) + ' ';
  return ['kill yourself', 'go die', 'kys', 'vai se matar', 'se mata', 'morre sua',
    'nigger', 'faggot', 'retard', 'tranny'].concat(XIU_BLOCKED_TERMS)
    .map(normalize).filter(Boolean).some(phrase => text.includes(' ' + phrase + ' '));
}

function pngBytes_(value) {
  if (typeof value !== 'string' || value.length > Math.ceil(XIU_PNG_LIMIT / 3) * 4
      || value.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(value)) return null;
  const bytes = Utilities.base64Decode(value);
  const byte = i => bytes[i] & 255;
  const u32 = i => byte(i) * 16777216 + byte(i + 1) * 65536 + byte(i + 2) * 256 + byte(i + 3);
  if (bytes.length < 45 || bytes.length > XIU_PNG_LIMIT
      || ![137, 80, 78, 71, 13, 10, 26, 10].every((part, i) => part === byte(i))
      || u32(8) !== 13 || u32(12) !== 0x49484452
      || !u32(16) || u32(16) > 960 || !u32(20) || u32(20) > 600) return null;
  let hasData = false;
  for (let i = 33; i + 12 <= bytes.length;) {
    const size = u32(i), type = u32(i + 4), next = i + 12 + size;
    if (next > bytes.length) return null;
    if (type === 0x49444154 && size) hasData = true;
    if (type === 0x49454e44) return !size && hasData && next === bytes.length ? bytes : null;
    i = next;
  }
  return null;
}

function entry_(kind, row) {
  const date = row[1] instanceof Date ? row[1].toISOString() : new Date(row[1]).toISOString();
  const entry = { id: row[0], date, hasImage: kind === 'doodle' };
  if (kind === 'message') entry.message = String(row[2]).replace(/^\u200b/, '');
  return entry;
}

function list_(book, config, data, admin) {
  const tab = table_(book, data.kind);
  const last = tab.getLastRow();
  const before = data.before == null || data.before === '' ? last + 1 : Number(data.before);
  if (!Number.isSafeInteger(before) || before < 2) return fail_('Invalid page.');
  const end = Math.min(before - 1, last);
  const reportCounts = {};
  if (admin) {
    const reports = book.getSheetByName('Reports');
    if (reports.getLastRow() > 1) {
      reports.getRange(2, 1, reports.getLastRow() - 1, 1).getValues().forEach(([key]) => {
        if (typeof key === 'string' && key.startsWith(data.kind + ':')) {
          reportCounts[key] = (reportCounts[key] || 0) + 1;
        }
      });
    }
  }
  const entries = [];
  let next = null;
  // Rows are never shifted on deletion, so pagination stays stable.
  for (let upper = end; upper >= 2 && !next;) {
    const lower = Math.max(2, upper - 99);
    const rows = tab.getRange(lower, 1, upper - lower + 1, 3).getValues();
    for (let i = rows.length - 1; i >= 0; i--) {
      if (!validId_(rows[i][0])) continue;
      const count = reportCounts[data.kind + ':' + rows[i][0]] || 0;
      if (admin && data.reported && !count) continue;
      if (entries.length === XIU_PAGE_SIZE) {
        next = lower + i + 1;
        break;
      }
      const entry = entry_(data.kind, rows[i]);
      if (admin) entry.reportCount = count;
      entries.push(entry);
    }
    upper = lower - 1;
  }
  return result_({ entries, next, accepting: config.getProperty('XIU_PAUSED') !== '1' });
}

function post_(book, config, data) {
  if (data.honeypot !== '' || !validId_(data.requestId)) return fail_('The submission could not be accepted.');
  const drawing = data.kind === 'doodle';
  const message = typeof data.message === 'string' ? data.message.trim() : '';
  let bytes;
  if (drawing) {
    bytes = pngBytes_(data.image);
    if (!bytes || message) return fail_('Send a valid PNG of up to 512 KB.');
  } else {
    if (!message || message.length > 1000 || data.image) return fail_('Messages can contain 1 to 1,000 characters.');
    if (blockedText_(message)) return fail_('Please remove abusive language and links before posting.');
  }
  return withWrite_(() => {
    const sheet = table_(book, data.kind);
    const prior = find_(sheet, 4, data.requestId);
    if (prior) return result_({ entry: entry_(data.kind, sheet.getRange(prior.getRow(), 1, 1, 3).getValues()[0]) });
    if (config.getProperty('XIU_PAUSED') === '1') return fail_('Submissions are currently paused.');
    if (!rateAllowed_(data.client, 'post')) return fail_('Too many submissions. Please try again in a few minutes.');
    const id = Utilities.getUuid();
    const when = new Date();
    let file;
    if (drawing) {
      if (find_(book.getSheetByName('Blocked images'), 1, digest_(bytes))) {
        return fail_('This drawing was removed and cannot be posted again.');
      }
      const folder = DriveApp.getFolderById(config.getProperty('XIU_FOLDER'));
      file = folder.createFile(Utilities.newBlob(bytes, 'image/png', id + '.png'));
    }
    // The invisible marker keeps visitor text from becoming a Sheets formula.
    const row = [id, when, drawing ? file.getId() : '\u200b' + message, data.requestId];
    try {
      sheet.appendRow(row);
    } catch (err) {
      if (file) file.setTrashed(true);
      throw err;
    }
    return result_({ entry: entry_(data.kind, row) });
  });
}

function report_(book, config, data) {
  if (!validId_(data.id) || !XIU_REASONS.includes(data.reason)) return fail_('Choose a report reason.');
  return withWrite_(() => {
    if (!find_(table_(book, data.kind), 1, data.id)) return fail_('Post not found.');
    const reports = book.getSheetByName('Reports');
    const reporter = digest_(config.getProperty('XIU_ADMIN') + ':' + data.kind + ':' + data.id + ':' + data.client);
    if (find_(reports, 2, reporter)) return result_();
    if (!rateAllowed_(data.client, 'report')) return fail_('Too many reports. Please try again in a few minutes.');
    reports.appendRow([data.kind + ':' + data.id, reporter, data.reason, new Date()]);
    return result_();
  });
}

function remove_(book, data) {
  return withWrite_(() => {
    const sheet = table_(book, data.kind);
    const match = validId_(data.id) && find_(sheet, 1, data.id);
    if (!match) return fail_('Post not found.');
    const range = sheet.getRange(match.getRow(), 1, 1, 4);
    if (data.kind === 'doodle') {
      const [, , driveId] = range.getValues()[0];
      let file;
      try { file = DriveApp.getFileById(driveId); } catch (err) { console.warn(String(err)); }
      if (file) {
        if (data.block) {
          const blocked = book.getSheetByName('Blocked images');
          const key = digest_(file.getBlob().getBytes());
          if (!find_(blocked, 1, key)) blocked.appendRow([key]);
        }
        file.setTrashed(true);
      }
    }
    range.clearContent();
    const reports = book.getSheetByName('Reports');
    if (reports.getLastRow() > 1) {
      const matches = reports.getRange(2, 1, reports.getLastRow() - 1, 1)
        .createTextFinder(data.kind + ':' + data.id).matchEntireCell(true).findAll();
      if (matches.length) reports.getRangeList(matches.map(cell => 'A' + cell.getRow() + ':D' + cell.getRow())).clearContent();
    }
    return result_();
  });
}

function wallRequest(action, data) {
  try {
    if (!data || !validId_(data.client)) return fail_('Invalid request.');
    const config = PropertiesService.getScriptProperties();
    const sheetId = config.getProperty('XIU_SHEET');
    if (!sheetId || !config.getProperty('XIU_FOLDER') || !config.getProperty('XIU_ADMIN')) {
      return fail_('The wall has not been set up yet.');
    }
    const admin = ['adminList', 'remove', 'settings'].includes(action);
    if (admin && (typeof data.token !== 'string' || data.token.length > 100
        || digest_(data.token) !== digest_(config.getProperty('XIU_ADMIN')))) {
      return withWrite_(() => rateAllowed_(data.client, 'admin')
        ? fail_('Incorrect admin token.') : fail_('Too many sign-in attempts. Try again later.'));
    }
    if (!['message', 'doodle'].includes(data.kind) && action !== 'settings') return fail_('Invalid post type.');
    const book = SpreadsheetApp.openById(sheetId);
    if (action === 'gallery' || action === 'adminList') return list_(book, config, data, admin);
    if (action === 'post') return post_(book, config, data);
    if (action === 'report') return report_(book, config, data);
    if (action === 'remove') return remove_(book, data);
    if (action === 'settings' && typeof data.accepting === 'boolean') {
      return withWrite_(() => {
        config.setProperty('XIU_PAUSED', data.accepting ? '0' : '1');
        return result_();
      });
    }
    if (action === 'image' && data.kind === 'doodle' && validId_(data.id)) {
      const tab = table_(book, 'doodle');
      const match = find_(tab, 1, data.id);
      if (!match) return fail_('Drawing not found.');
      const file = DriveApp.getFileById(tab.getRange(match.getRow(), 3).getValue());
      if (file.isTrashed()) return fail_('Drawing not found.');
      return result_({ base64: Utilities.base64Encode(file.getBlob().getBytes()) });
    }
    return fail_('Unknown request.');
  } catch (err) {
    console.error(String(err));
    return fail_('The wall is temporarily unavailable. Please try again.');
  }
}
