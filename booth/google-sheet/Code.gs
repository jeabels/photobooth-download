/**
 * Snaps Studio — photobooths for sale website: the owner's Google Sheet.
 *
 * You upload proof and feedback from the owner page (booth/owner/), and the
 * website (booth/index.html) shows them to visitors:
 *   Proofs     proof of payment, delivery and pick-up: photos and videos with a caption
 *   Feedback   what buyers said: name, booth, stars, their words, screenshots or videos
 * Files are saved in your Google Drive, in a folder named "<studio name> website proof",
 * and are viewable by anyone with the link, so the website can show them.
 *
 * To take something off the website, set its "Show on website" cell to No
 * (or delete the row).
 *
 * Setup: see SETUP.md next to this file.
 */

var STUDIO_NAME = 'Snaps Studio';
var MAX_FILE_MB = 25;   // keep in step with MAX_MB in booth/owner/index.html
var MAX_FILES = 6;

var TABS = {
  Proofs:   ['Added', 'Type', 'Booth', 'Caption', 'Date', 'Files', 'File IDs', 'Show on website'],
  Feedback: ['Added', 'Name', 'Booth', 'Rating', 'Feedback', 'Date', 'Files', 'File IDs', 'Show on website']
};
var TYPES = ['Payment', 'Delivery', 'Pick-up'];

/** Run once from the Apps Script editor (choose "setup", then Run). */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(TABS).forEach(function (name) {
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    var head = TABS[name];
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#F3EFE7');
    sh.setFrozenRows(1);
  });
  var settings = ss.getSheetByName('Settings') || ss.insertSheet('Settings');
  if (settings.getLastRow() < 2) {
    settings.getRange(1, 1, 3, 2).setValues([
      ['Setting', 'Value'],
      ['Owner code', newCode_()],
      ['Studio name', STUDIO_NAME]
    ]);
    settings.getRange(1, 1, 1, 2).setFontWeight('bold');
    settings.setColumnWidth(1, 180); settings.setColumnWidth(2, 260);
  }
  var first = ss.getSheetByName('Sheet1');
  if (first && first.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(first);
  folder_();
  ss.toast('Ready. Your owner code is in the Settings tab. Now deploy as a web app (see SETUP.md).', studio_(), 10);
}

function newCode_() {
  var abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', c = '';
  for (var i = 0; i < 8; i++) c += abc.charAt(Math.floor(Math.random() * abc.length));
  return c;
}
function setting_(key) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Settings');
  if (!sh || sh.getLastRow() < 2) return '';
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues();
  for (var i = 0; i < rows.length; i++) if (String(rows[i][0]).trim() === key) return String(rows[i][1]).trim();
  return '';
}
function studio_() { return setting_('Studio name') || STUDIO_NAME; }
function folder_() {
  var name = studio_() + ' website proof';
  var found = DriveApp.getFoldersByName(name);
  return found.hasNext() ? found.next() : DriveApp.createFolder(name);
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function s_(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max || 200); }
/* A cell that starts with = + - or @ would run as a formula. */
function cell_(v, max) { var t = s_(v, max); return /^[=+\-@]/.test(t) ? "'" + t : t; }
function plain_(v) { return String(v == null ? '' : v).replace(/^'/, ''); }
function day_(v) {
  if (v instanceof Date && !isNaN(v)) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  var t = s_(v, 10); return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : '';
}

/* Wrong owner codes: after 10 in an hour, uploads stop for the rest of that hour. */
function codeOk_(code) {
  var cache = CacheService.getScriptCache(), fails = Number(cache.get('fails') || 0);
  if (fails >= 10) return 'locked';
  var real = setting_('Owner code');
  if (real && s_(code, 40).toUpperCase() === real.toUpperCase()) return 'ok';
  cache.put('fails', String(fails + 1), 3600);
  return 'wrong';
}

var OK_TYPES = /^(image\/(jpeg|png|webp|gif)|video\/(mp4|quicktime|webm|3gpp|x-m4v))$/;

/** Saves the files, viewable by link so the website can show them. Returns [{ id, kind }]. */
function saveFiles_(files, label) {
  files = Array.isArray(files) ? files.slice(0, MAX_FILES) : [];
  var folder = folder_(), out = [];
  files.forEach(function (f, i) {
    var type = s_(f && f.type, 60).toLowerCase();
    if (!OK_TYPES.test(type)) return;
    var bytes = Utilities.base64Decode(String(f.data || ''));
    if (!bytes.length || bytes.length > MAX_FILE_MB * 1024 * 1024) return;
    var ext = (s_(f.name, 80).match(/\.\w{2,5}$/) || [''])[0];
    var file = folder.createFile(Utilities.newBlob(bytes, type, (label + ' ' + (i + 1)).replace(/[\\\/:*?"<>|]/g, '') + ext));
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    out.push({ id: file.getId(), kind: /^video\//.test(type) ? 'video' : 'image', url: file.getUrl() });
  });
  return out;
}

function append_(tab, row) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(tab);
  if (!sh) throw new Error('Run setup first.');
  sh.appendRow(row);
  var r = sh.getLastRow(), col = TABS[tab].length;
  sh.getRange(r, col).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Yes', 'No'], true).build());
}

/** Uploads from the owner page. */
function doPost(e) {
  var d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad request' }); }
  if (!d || typeof d !== 'object') return json_({ ok: false, error: 'bad request' });

  var check = codeOk_(d.code);
  if (check === 'locked') return json_({ ok: false, error: 'Too many wrong codes. Try again in an hour.' });
  if (check !== 'ok') return json_({ ok: false, error: 'That owner code is not right.', code: 'wrong' });
  if (d.action === 'check') return json_({ ok: true });

  var lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (err) { return json_({ ok: false, error: 'Busy. Try again in a moment.' }); }
  try {
    var now = new Date(), date = day_(d.date), booth = s_(d.booth, 60);

    if (d.action === 'proof') {
      var type = TYPES.indexOf(d.type) >= 0 ? d.type : 'Delivery';
      var files = saveFiles_(d.files, type + ' ' + (date || ''));
      if (!files.length) return json_({ ok: false, error: 'Please add at least one photo or video.' });
      append_('Proofs', [now, type, cell_(booth), cell_(d.caption, 300), date, files.map(function (f) { return f.url; }).join('\n'),
        files.map(function (f) { return f.kind + ':' + f.id; }).join(' '), 'Yes']);
      return json_({ ok: true });
    }

    if (d.action === 'feedback') {
      var rating = Math.max(1, Math.min(5, Math.round(Number(d.rating) || 5)));
      var text = s_(d.text, 1500);
      var fb = saveFiles_(d.files, 'Feedback ' + s_(d.name, 40));
      if (!text && !fb.length) return json_({ ok: false, error: 'Add their words, a screenshot or a video.' });
      append_('Feedback', [now, cell_(d.name, 80), cell_(booth), rating, cell_(text, 1500), date, fb.map(function (f) { return f.url; }).join('\n'),
        fb.map(function (f) { return f.kind + ':' + f.id; }).join(' '), 'Yes']);
      return json_({ ok: true });
    }

    return json_({ ok: false, error: 'bad request' });
  } catch (err) {
    return json_({ ok: false, error: 'Something went wrong saving this. Please try again.' });
  } finally {
    lock.releaseLock();
  }
}

function media_(v) {
  return String(v || '').split(/\s+/).map(function (x) {
    var m = x.match(/^(image|video):([\w-]{20,})$/);
    return m ? { kind: m[1], id: m[2] } : null;
  }).filter(Boolean);
}
function rows_(tab) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(tab);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, TABS[tab].length).getValues()
    .filter(function (r) { return String(r[TABS[tab].length - 1]).trim() !== 'No' && r[0] !== ''; });
}

/** The website reads proof and feedback here, newest first. */
function doGet(e) {
  var proofs = rows_('Proofs').map(function (r) {
    return { type: plain_(r[1]), booth: plain_(r[2]), caption: plain_(r[3]), date: day_(r[4]) || day_(r[0]), media: media_(r[6]) };
  }).filter(function (p) { return p.media.length; }).reverse();
  var feedback = rows_('Feedback').map(function (r) {
    return { name: plain_(r[1]), booth: plain_(r[2]), rating: Number(r[3]) || 5, text: plain_(r[4]), date: day_(r[5]) || day_(r[0]), media: media_(r[7]) };
  }).filter(function (f) { return f.text || f.media.length; }).reverse();
  return json_({ ok: true, studio: studio_(), proofs: proofs.slice(0, 200), feedback: feedback.slice(0, 100) });
}
