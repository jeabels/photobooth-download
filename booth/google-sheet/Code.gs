/**
 * Snaps Studio — photobooths for sale website: the owner's Google Sheet.
 *
 * You change the website and upload proof and feedback from the owner page
 * (booth/owner/), and the website (booth/index.html) shows them to visitors:
 *   Settings   brand name, tagline, announcement, colour, logo, contact details
 *   Packages   each booth: price, old price, what's included, best for, shown or not
 *   Proofs     proof of payment, delivery and pick-up: photos and videos with a caption
 *   Feedback   what buyers said: name, booth, stars, their words, screenshots or videos
 * You can also edit the Settings and Packages tabs here directly.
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
  Packages: ['Booth', 'Price', 'Old price', 'Prints', 'Included (one per line)', 'Best for', 'Best seller', 'Show on website', 'Demo'],
  Proofs:   ['Added', 'Type', 'Booth', 'Caption', 'Date', 'Files', 'File IDs', 'Show on website'],
  Feedback: ['Added', 'Name', 'Booth', 'Rating', 'Feedback', 'Date', 'Files', 'File IDs', 'Show on website']
};
var TYPES = ['Payment', 'Delivery', 'Pick-up'];

/* Website settings: the Settings tab's label -> the website's name for it. */
var SITE_KEYS = [
  ['Brand name', 'brand', 'RESIBOOTH'],
  ['Brand line', 'brandLine', 'by Snaps Studio'],
  ['Tagline', 'tagline', 'Receipt, colour and dual photobooths for sale.'],
  ['Announcement', 'announcement', ''],
  ['Main colour', 'color', '#8B1414'],
  ['Logo', 'logo', ''],
  ['Price note', 'ratesNote', 'Prices are for the booth set. Delivery outside Metro Manila is quoted separately.'],
  ['Messenger', 'messenger', '100095276233681'],
  ['Mobile', 'mobile', '09562086962'],
  ['Facebook link', 'facebookUrl', 'https://www.facebook.com/profile.php?id=100095276233681'],
  ['Instagram', 'instagram', '']
];
var DEFAULT_PACKAGES = [
  ['Receipt Booth', '', '', 'Black-and-white receipt photo strips',
   'Snaps Photobooth app, receipt version\nThermal receipt printer (58 or 80 mm), Bluetooth or USB\nYour business name and design on every strip\nGCash and cash payments\nQR digital copy on every print\nSales record of every print',
   'the lowest cost per print: markets, cafés, schools and parties.', 'No', 'Yes', 'Receipt'],
  ['Dual Booth', '', '', 'Receipt strips and colour prints: guests choose',
   'Snaps Photobooth app, Receipt + Colour version\nThermal receipt printer and Canon SELPHY colour printer\nGuests choose Receipt or Colour after Start, each with its own price\n7 photo booth templates and 28 colour frames\nYour business name and design on every print\nGCash and cash payments\nQR digital copy on every print',
   'earning more per guest: cheap receipts and premium colour at one booth.', 'Yes', 'Yes', 'Dual'],
  ['Colour Booth', '', '', 'Colour 4×6 photos and strips on a Canon SELPHY',
   'Snaps Photobooth app, Canon SELPHY version\nCanon SELPHY CP1500 colour printer, over Wi-Fi\n7 photo booth templates and 28 colour frames\nYour business name and design on every print\nGCash and cash payments\nQR digital copy on every print',
   'premium colour prints from a compact booth you can set up anywhere.', 'No', 'Yes', 'Colour']
];

/** Run once from the Apps Script editor (choose "setup", then Run). */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(TABS).forEach(function (name) {
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    var head = TABS[name];
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#F3EFE7');
    sh.setFrozenRows(1);
  });
  var pk = ss.getSheetByName('Packages');
  if (pk.getLastRow() < 2) pk.getRange(2, 1, DEFAULT_PACKAGES.length, TABS.Packages.length).setValues(DEFAULT_PACKAGES);
  pk.getRange(2, 5, Math.max(1, pk.getLastRow() - 1), 1).setWrap(true);
  var settings = ss.getSheetByName('Settings') || ss.insertSheet('Settings');
  if (settings.getLastRow() < 2) {
    settings.getRange(1, 1, 3, 2).setValues([
      ['Setting', 'Value'],
      ['Owner code', newCode_()],
      ['Studio name', STUDIO_NAME]
    ]);
    settings.getRange(1, 1, 1, 2).setFontWeight('bold');
    settings.setColumnWidth(1, 180); settings.setColumnWidth(2, 360);
  }
  var have = {};
  settings.getRange(1, 1, settings.getLastRow(), 1).getValues().forEach(function (r) { have[String(r[0]).trim()] = 1; });
  SITE_KEYS.forEach(function (k) { if (!have[k[0]]) settings.appendRow([k[0], k[2]]); });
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
function saveSetting_(key, value) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Settings');
  var rows = sh.getRange(1, 1, sh.getLastRow(), 1).getValues();
  for (var i = 0; i < rows.length; i++) if (String(rows[i][0]).trim() === key) { sh.getRange(i + 1, 2).setValue(value); return; }
  sh.appendRow([key, value]);
}
/* Google Drive links become direct image links; other https links are used as they are. */
function imageUrl_(v) {
  var t = String(v == null ? '' : v).trim(), m = t.match(/\/d\/([\w-]{20,})/) || t.match(/[?&]id=([\w-]{20,})/);
  if (m && /google\.com/.test(t)) return 'https://lh3.googleusercontent.com/d/' + m[1] + '=w800';
  return /^https:\/\//.test(t) ? t : '';
}
function site_() {
  var out = {};
  SITE_KEYS.forEach(function (k) {
    var v = setting_(k[0]);
    if (k[1] === 'logo') v = imageUrl_(v);
    if (k[1] === 'color' && !/^#[0-9a-f]{6}$/i.test(v)) v = '';
    if (v !== '') out[k[1]] = v;
  });
  return out;
}
var DEMOS = ['Receipt', 'Colour', 'Dual'];
function packages_(all) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Packages');
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, TABS.Packages.length).getValues().map(function (r) {
    var price = r[1] === '' ? null : Number(String(r[1]).replace(/[^\d.]/g, '')) || null;
    var was = r[2] === '' ? null : Number(String(r[2]).replace(/[^\d.]/g, '')) || null;
    return { name: plain_(r[0]).trim(), price: price, was: was, prints: plain_(r[3]),
      items: plain_(r[4]).split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean),
      bestFor: plain_(r[5]), popular: String(r[6]).trim() === 'Yes', show: String(r[7]).trim() !== 'No',
      demo: DEMOS.indexOf(String(r[8]).trim()) >= 0 ? String(r[8]).trim() : '' };
  }).filter(function (p) { return p.name && (all || p.show); });
}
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

    if (d.action === 'site') {
      var st = d.settings || {};
      SITE_KEYS.forEach(function (k) {
        if (k[1] === 'logo' || !(k[1] in st)) return;
        var v = s_(st[k[1]], 300);
        if (k[1] === 'color' && v && !/^#[0-9a-f]{6}$/i.test(v)) return;
        if (k[1] === 'facebookUrl' && v && !/^https:\/\//.test(v)) return;
        saveSetting_(k[0], v ? cell_(v, 300) : '');
      });
      if (d.logo && d.logo.data) {
        var logo = saveFiles_([d.logo], 'Logo');
        if (logo.length) saveSetting_('Logo', logo[0].url);
      } else if (d.removeLogo) saveSetting_('Logo', '');
      if (Array.isArray(d.packages)) {
        var rows = d.packages.slice(0, 12).map(function (p) {
          var num = function (x) { var n = Number(String(x == null ? '' : x).replace(/[^\d.]/g, '')); return n > 0 ? n : ''; };
          return [cell_(p.name, 60), num(p.price), num(p.was), cell_(p.prints, 120),
            (Array.isArray(p.items) ? p.items : String(p.items || '').split('\n')).map(function (x) { return cell_(x, 160); }).filter(Boolean).slice(0, 20).join('\n'),
            cell_(p.bestFor, 200), p.popular ? 'Yes' : 'No', p.show === false ? 'No' : 'Yes', DEMOS.indexOf(p.demo) >= 0 ? p.demo : ''];
        }).filter(function (r) { return r[0]; });
        var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Packages');
        if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, TABS.Packages.length).clearContent();
        if (rows.length) sh.getRange(2, 1, rows.length, TABS.Packages.length).setValues(rows);
      }
      return json_({ ok: true, site: site_(), packages: packages_(true) });
    }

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
  var all = e && e.parameter && e.parameter.all === '1';
  return json_({ ok: true, studio: studio_(), site: site_(), packages: packages_(all), proofs: proofs.slice(0, 200), feedback: feedback.slice(0, 100) });
}
