/**
 * Snaps Studio — photobooths for sale website: the owner's Google Sheet.
 *
 * Receives what buyers send from the website (booth/index.html) and keeps it here:
 *   Orders      orders from the "Order now" form
 *   Details     order details and files (logo, design ideas, delivery address)
 *   Payments    proof of payment: amount, method, reference number and the screenshot
 *   Handover    proof of delivery and pick-up: who, when, where, condition, photos and videos
 *   Feedback    star rating, comments, and an optional video or photos of their booth
 * Files are saved in your Google Drive, in a folder named "<studio name> uploads", one
 * folder per buyer. Only you can open them: nothing is shared publicly.
 *
 * Feedback appears on the website as a review only after you set its
 * "Show on website" cell to Yes.
 *
 * Setup: see SETUP.md next to this file.
 */

var STUDIO_NAME = 'Snaps Studio';

/* Largest file the website accepts (Apps Script takes about 50 MB per upload,
   and files grow by a third on the way). Keep in step with MAX_MB in booth/index.html. */
var MAX_FILE_MB = 25;
var MAX_FILES = 5;

var TABS = {
  Orders:    ['Received', 'Ref', 'Name', 'Mobile', 'Booth', 'Delivery or pick-up', 'Preferred date', 'City / address', 'Business name on prints', 'Notes', 'Status'],
  Details:   ['Received', 'Ref', 'Name', 'Mobile', 'Date', 'Details', 'Files', 'Folder'],
  Payments:  ['Received', 'Ref', 'Name', 'Mobile', 'Date', 'Amount', 'Method', 'Reference no.', 'Note', 'Proof', 'Folder', 'Checked'],
  Handover:  ['Received', 'Ref', 'Delivery or pick-up', 'Name', 'Mobile', 'Date', 'Time', 'Received by', 'Place', 'Condition and notes', 'Photos / videos', 'Folder'],
  Feedback:  ['Received', 'Ref', 'Name', 'Booth', 'Date', 'Rating', 'Comments', 'Video / photo', 'Video link', 'OK to post', 'Show on website']
};
var STATUS = { Orders: ['New', 'Replied', 'Paid', 'Delivered', 'Picked up', 'Cancelled'], Payments: ['Not yet', 'Confirmed', 'Problem'], Feedback: ['No', 'Yes'] };

/** Run once from the Apps Script editor (choose "setup", then Run). */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(TABS).forEach(function (name) {
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    var head = TABS[name];
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#F3EFE7');
    sh.setFrozenRows(1);
    sh.autoResizeColumns(1, head.length);
  });
  var settings = ss.getSheetByName('Settings') || ss.insertSheet('Settings');
  if (settings.getLastRow() < 2) {
    settings.getRange(1, 1, 3, 2).setValues([
      ['Setting', 'Value'],
      ['Email me new uploads', Session.getEffectiveUser().getEmail()],
      ['Studio name', STUDIO_NAME]
    ]);
    settings.getRange(1, 1, 1, 2).setFontWeight('bold');
    settings.setColumnWidth(1, 200); settings.setColumnWidth(2, 320);
  }
  var first = ss.getSheetByName('Sheet1');
  if (first && first.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(first);
  rootFolder_();
  SpreadsheetApp.getUi && SpreadsheetApp.getActive().toast('Ready. Now deploy as a web app (see SETUP.md).', STUDIO_NAME, 8);
}

function setting_(key) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Settings');
  if (!sh || sh.getLastRow() < 2) return '';
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues();
  for (var i = 0; i < rows.length; i++) if (String(rows[i][0]).trim() === key) return String(rows[i][1]).trim();
  return '';
}
function studio_() { return setting_('Studio name') || STUDIO_NAME; }

function rootFolder_() {
  var name = studio_() + ' uploads';
  var found = DriveApp.getFoldersByName(name);
  return found.hasNext() ? found.next() : DriveApp.createFolder(name);
}
function subFolder_(parent, name) {
  var found = parent.getFoldersByName(name);
  return found.hasNext() ? found.next() : parent.createFolder(name);
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function s_(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max || 200); }
/* A cell that starts with = + - or @ would run as a formula. */
function cell_(v, max) { var t = s_(v, max); return /^[=+\-@]/.test(t) ? "'" + t : t; }
function day_(v) { var t = s_(v, 10); return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : ''; }
function ref_() {
  var abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = 'SS-';
  for (var i = 0; i < 5; i++) r += abc.charAt(Math.floor(Math.random() * abc.length));
  return r;
}

var OK_TYPES = /^(image\/(jpeg|png|webp|heic|heif|gif)|video\/(mp4|quicktime|webm|3gpp|x-m4v)|application\/pdf)$/;

/** Saves the uploaded files in a folder for this client; returns { links, folderUrl }. */
function saveFiles_(files, kind, ref, name, date) {
  files = Array.isArray(files) ? files.slice(0, MAX_FILES) : [];
  if (!files.length) return { links: [], folderUrl: '' };
  var client = subFolder_(rootFolder_(), (date || 'no date') + ' · ' + (s_(name, 60).replace(/[\\\/:*?"<>|]/g, '') || 'client') + ' · ' + ref);
  var folder = subFolder_(client, kind);
  var links = [];
  files.forEach(function (f, i) {
    var type = s_(f && f.type, 60).toLowerCase();
    if (!OK_TYPES.test(type)) return;
    var bytes = Utilities.base64Decode(String(f.data || ''));
    if (!bytes.length || bytes.length > MAX_FILE_MB * 1024 * 1024) return;
    var fname = s_(f.name, 80).replace(/[\\\/:*?"<>|]/g, '') || (kind + '-' + (i + 1));
    var file = folder.createFile(Utilities.newBlob(bytes, type, fname));
    links.push(file.getUrl());
  });
  return { links: links, folderUrl: client.getUrl() };
}

function notify_(subject, lines) {
  var to = setting_('Email me new uploads');
  if (!to || !/@/.test(to)) return;
  try { MailApp.sendEmail(to, studio_() + ' · ' + subject, lines.filter(Boolean).join('\n') + '\n\nOpen the sheet: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl()); } catch (e) {}
}

function append_(tab, row, statusCol) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(tab);
  if (!sh) throw new Error('Run setup first.');
  sh.appendRow(row);
  if (statusCol) {
    var r = sh.getLastRow();
    sh.getRange(r, statusCol).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUS[tab], true).build());
  }
}

function doPost(e) {
  var d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad request' }); }
  if (!d || typeof d !== 'object') return json_({ ok: false, error: 'bad request' });
  if (d.website) return json_({ ok: true, ref: ref_() });   // honeypot: a field people never see

  var lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (err) { return json_({ ok: false, error: 'busy' }); }
  try {
    var now = new Date(), ref = s_(d.ref, 12).toUpperCase();
    if (!/^SS-[A-Z0-9]{5}$/.test(ref)) ref = ref_();
    var name = s_(d.name, 80), mobile = s_(d.mobile, 30), date = day_(d.date);
    if (!name) return json_({ ok: false, error: 'Please add your name.' });

    if (d.action === 'order') {
      if (!s_(d.booth) || !s_(d.address)) return json_({ ok: false, error: 'Please choose a booth and add your city or address.' });
      append_('Orders', [now, ref, cell_(name), cell_(mobile), cell_(d.booth, 60), cell_(d.get, 20), date, cell_(d.address, 300),
        cell_(d.header, 80), cell_(d.notes, 2000), 'New'], 11);
      notify_('New order ' + ref + ': ' + s_(d.booth, 60), ['Name: ' + name, 'Mobile: ' + mobile, 'Booth: ' + s_(d.booth, 60),
        'Delivery or pick-up: ' + s_(d.get, 20), 'Preferred date: ' + date, 'City / address: ' + s_(d.address, 300),
        d.header ? 'Name on prints: ' + s_(d.header, 80) : '', d.notes ? '\n' + s_(d.notes, 2000) : '']);
      return json_({ ok: true, ref: ref });
    }

    if (d.action === 'details') {
      var det = saveFiles_(d.files, 'Order details', ref, name, date);
      append_('Details', [now, ref, cell_(name), cell_(mobile), date, cell_(d.details, 5000), det.links.join('\n'), det.folderUrl]);
      notify_('Order details from ' + name, ['Ref: ' + ref, 'Date: ' + date, 'Files: ' + det.links.length, '', s_(d.details, 5000)]);
      return json_({ ok: true, ref: ref, files: det.links.length });
    }

    if (d.action === 'payment') {
      var pay = saveFiles_(d.files, 'Proof of payment', ref, name, date);
      if (!pay.links.length) return json_({ ok: false, error: 'Please attach your proof of payment (a screenshot or photo).' });
      append_('Payments', [now, ref, cell_(name), cell_(mobile), date, cell_(d.amount, 20), cell_(d.method, 30), cell_(d.refNo, 60),
        cell_(d.note, 500), pay.links.join('\n'), pay.folderUrl, 'Not yet'], 12);
      notify_('Proof of payment from ' + name, ['Ref: ' + ref, 'Date: ' + date, 'Amount: ' + s_(d.amount, 20),
        'Method: ' + s_(d.method, 30), 'Reference no.: ' + s_(d.refNo, 60), 'Proof: ' + pay.links.join(' ')]);
      return json_({ ok: true, ref: ref });
    }

    if (d.action === 'handover') {
      var kind = d.kind === 'Pick-up' ? 'Pick-up' : 'Delivery';
      if (!s_(d.by)) return json_({ ok: false, error: 'Please add who received the booth.' });
      var ho = saveFiles_(d.files, 'Proof of ' + kind.toLowerCase(), ref, name, date);
      if (!ho.links.length) return json_({ ok: false, error: 'Please attach at least one photo or video.' });
      append_('Handover', [now, ref, kind, cell_(name), cell_(mobile), date, cell_(d.time, 10), cell_(d.by, 80), cell_(d.place, 200),
        cell_(d.condition, 2000), ho.links.join('\n'), ho.folderUrl]);
      notify_('Proof of ' + kind.toLowerCase() + ' from ' + name, ['Ref: ' + ref, 'Date: ' + date, 'Time: ' + s_(d.time, 10),
        'By: ' + s_(d.by, 80), 'Place: ' + s_(d.place), d.condition ? '\n' + s_(d.condition, 2000) : '', 'Files: ' + ho.links.join(' ')]);
      return json_({ ok: true, ref: ref });
    }

    if (d.action === 'feedback') {
      var rating = Math.max(1, Math.min(5, Math.round(Number(d.rating) || 0)));
      if (!Number(d.rating)) return json_({ ok: false, error: 'Please choose a star rating.' });
      var link = /^https:\/\//.test(s_(d.videoLink, 500)) ? s_(d.videoLink, 500) : '';
      var fb = saveFiles_(d.files, 'Feedback', ref, name, date);
      append_('Feedback', [now, ref, cell_(name), cell_(d.event, 60), date, rating, cell_(d.comments, 3000), fb.links.join('\n'),
        link, d.consent ? 'Yes' : 'No', 'No'], 11);
      notify_('New feedback from ' + name + ' (' + rating + '★)', [s_(d.comments, 3000), fb.links.length ? 'Files: ' + fb.links.join(' ') : '', link ? 'Video link: ' + link : '']);
      return json_({ ok: true, ref: ref });
    }

    return json_({ ok: false, error: 'bad request' });
  } catch (err) {
    return json_({ ok: false, error: 'Something went wrong saving this. Please try again.' });
  } finally {
    lock.releaseLock();
  }
}

/** The website asks for reviews: feedback you marked "Show on website: Yes" and the client allowed. */
function doGet(e) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Feedback'), out = [];
  if (sh && sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, TABS.Feedback.length).getValues().forEach(function (r) {
      if (String(r[10]).trim() !== 'Yes' || String(r[9]).trim() !== 'Yes' || !String(r[6]).trim()) return;
      out.push({ name: String(r[2]).replace(/^'/, '').split(' ')[0], event: String(r[3]).replace(/^'/, ''), rating: Number(r[5]) || 5,
        text: String(r[6]).replace(/^'/, '').slice(0, 600) });
    });
  }
  return json_({ ok: true, reviews: out.reverse().slice(0, 12) });
}
