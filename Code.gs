/**
 * Antipolo City Health Office Patient Blood Request Monitoring System
 * Fresh Google Apps Script JSON API backend for Vercel-hosted index.html.
 * Bind this script to the target Google Spreadsheet.
 */
const APP = {
  SHEET_NAME: 'BLOOD_REQUESTS',
  TIMEZONE: 'Asia/Manila',
  HEADERS: [
    'Patient Number', 'Patient Full Name', 'Age', 'Gender', 'Date Request',
    'Number of Blood Units Request', 'Blood Type', 'Barangay', 'Hospital',
    'Diagnosis', 'Contact Number', 'Status / Originating Office'
  ],
  USERNAME: 'admin',
  DEFAULT_PASSWORD: 'admin123',
  SESSION_SECONDS: 21600
};

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Blood Request System')
    .addItem('Initialize / Check Sheet', 'initializeSystem')
    .addToUi();
}

/** Run once manually in Apps Script and authorize spreadsheet access. */
function initializeSystem() {
  const sheet = ensureSheet_();
  initializeAdmin_();
  SpreadsheetApp.getUi().alert('Setup complete. BLOOD_REQUESTS sheet is ready. Initial login: admin / admin123. Change the password after first login.');
  return sheet.getName();
}

/** Public health check. No patient data is returned. */
function doGet() {
  return json_({ success: true, status: 'online', service: 'Antipolo Blood Request API', version: '2.0' });
}

/** JSON endpoint called only by the Vercel serverless proxy. */
function doPost(e) {
  try {
    const body = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const req = JSON.parse(body);
    let result;
    switch (String(req.action || '')) {
      case 'login': result = login_(req.username, req.password); break;
      case 'getRecords': requireSession_(req.sessionToken); result = { records: listRecords_() }; break;
      case 'saveRecord': requireSession_(req.sessionToken); result = saveRecord_(req.data || {}); break;
      case 'changePassword': requireSession_(req.sessionToken); result = updatePassword_(req.currentPassword, req.newPassword); break;
      case 'logout': logout_(req.sessionToken); result = { message: 'Logged out.' }; break;
      default: throw new Error('Unknown action.');
    }
    return json_(Object.assign({ success: true }, result || {}));
  } catch (err) {
    return json_({ success: false, error: err && err.message ? err.message : String(err) });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function ensureSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('No spreadsheet is bound to this Apps Script project. Open the spreadsheet, then Extensions > Apps Script.');
  let sh = ss.getSheetByName(APP.SHEET_NAME);
  if (!sh) sh = ss.insertSheet(APP.SHEET_NAME);
  const current = sh.getRange(1, 1, 1, APP.HEADERS.length).getDisplayValues()[0];
  if (current.every(v => !String(v).trim())) sh.getRange(1, 1, 1, APP.HEADERS.length).setValues([APP.HEADERS]);
  else {
    // Do not overwrite an existing header row or existing patient data automatically.
    const same = APP.HEADERS.every((h, i) => String(current[i]).trim() === h);
    if (!same) throw new Error('The BLOOD_REQUESTS header row does not match the required A-L layout. Back up the sheet, then correct row 1 before continuing.');
  }
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, APP.HEADERS.length).setBackground('#12365A').setFontColor('#FFFFFF').setFontWeight('bold').setWrap(true);
  sh.setRowHeight(1, 36);
  [145, 230, 75, 90, 125, 190, 100, 150, 210, 230, 150, 230].forEach((w, i) => sh.setColumnWidth(i + 1, w));
  sh.getRange('A:A').setNumberFormat('@');
  sh.getRange('E:E').setNumberFormat('dd-mmm-yyyy');
  sh.getRange('K:K').setNumberFormat('@');
  return sh;
}

function initializeAdmin_() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('ADMIN_SALT') || !p.getProperty('ADMIN_HASH')) {
    const salt = Utilities.getUuid();
    p.setProperties({ ADMIN_SALT: salt, ADMIN_HASH: hash_(APP.DEFAULT_PASSWORD, salt) });
  }
}

function login_(username, password) {
  initializeAdmin_();
  if (String(username || '').trim().toLowerCase() !== APP.USERNAME) throw new Error('Invalid username or password.');
  const p = PropertiesService.getScriptProperties();
  const salt = p.getProperty('ADMIN_SALT');
  if (hash_(String(password || ''), salt) !== p.getProperty('ADMIN_HASH')) throw new Error('Invalid username or password.');
  const token = Utilities.getUuid() + Utilities.getUuid();
  CacheService.getScriptCache().put('BR_SESSION_' + token, 'admin', APP.SESSION_SECONDS);
  return { token: token, username: APP.USERNAME, message: 'Login successful.' };
}

function requireSession_(token) {
  if (!token || CacheService.getScriptCache().get('BR_SESSION_' + String(token)) !== 'admin') {
    throw new Error('Your session has expired. Please sign in again.');
  }
}

function logout_(token) {
  if (token) CacheService.getScriptCache().remove('BR_SESSION_' + String(token));
}

function updatePassword_(currentPassword, newPassword) {
  const next = String(newPassword || '');
  if (next.length < 8) throw new Error('New password must be at least 8 characters.');
  if (next === APP.DEFAULT_PASSWORD) throw new Error('Choose a password other than the initial password.');
  const p = PropertiesService.getScriptProperties();
  const oldSalt = p.getProperty('ADMIN_SALT');
  if (!oldSalt || hash_(String(currentPassword || ''), oldSalt) !== p.getProperty('ADMIN_HASH')) throw new Error('Current password is incorrect.');
  const salt = Utilities.getUuid();
  p.setProperties({ ADMIN_SALT: salt, ADMIN_HASH: hash_(next, salt) });
  return { message: 'Administrator password changed successfully.' };
}

function hash_(password, salt) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(salt) + ':' + String(password), Utilities.Charset.UTF_8);
  return bytes.map(b => ('0' + ((b < 0 ? b + 256 : b).toString(16))).slice(-2)).join('');
}

function listRecords_() {
  const sh = ensureSheet_();
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 12).getValues().filter(r => r.some(v => v !== '' && v !== null)).map(r => ({
    patientNumber: String(r[0] || ''), patientName: String(r[1] || ''), age: r[2] === '' ? '' : Number(r[2]),
    gender: String(r[3] || ''), dateRequest: r[4] instanceof Date ? Utilities.formatDate(r[4], APP.TIMEZONE, 'yyyy-MM-dd') : String(r[4] || ''),
    unitsRequested: r[5] === '' ? 0 : Number(r[5]), bloodType: String(r[6] || ''), barangay: String(r[7] || ''),
    hospital: String(r[8] || ''), diagnosis: String(r[9] || ''), contactNumber: String(r[10] || ''), status: String(r[11] || '')
  })).reverse();
}

function saveRecord_(d) {
  const fields = ['patientNumber','patientName','age','gender','dateRequest','unitsRequested','bloodType','barangay','hospital','diagnosis','contactNumber','status'];
  fields.forEach(k => { if (d[k] === undefined || d[k] === null || String(d[k]).trim() === '') throw new Error('Please complete all fields. Missing: ' + k); });
  const age = Number(d.age), units = Number(d.unitsRequested);
  if (!Number.isInteger(age) || age < 0 || age > 120) throw new Error('Age must be a whole number from 0 to 120.');
  if (!Number.isInteger(units) || units < 1) throw new Error('Blood units must be at least 1.');
  if (!['Male','Female'].includes(String(d.gender))) throw new Error('Select Male or Female.');
  if (!['A+','A-','B+','B-','AB+','AB-','O+','O-'].includes(String(d.bloodType))) throw new Error('Select a valid blood type.');
  const dateParts = String(d.dateRequest).split('-').map(Number);
  if (dateParts.length !== 3 || !dateParts[0] || dateParts[1] < 1 || dateParts[1] > 12 || dateParts[2] < 1 || dateParts[2] > 31) throw new Error('Enter a valid request date.');
  const date = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]);
  if (date.getFullYear() !== dateParts[0] || date.getMonth() !== dateParts[1] - 1 || date.getDate() !== dateParts[2]) throw new Error('Enter a valid request date.');

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = ensureSheet_();
    const patientNo = String(d.patientNumber).trim();
    const last = sh.getLastRow();
    if (last >= 2) {
      const exists = sh.getRange(2, 1, last - 1, 1).getDisplayValues().flat().some(v => v.trim().toLowerCase() === patientNo.toLowerCase());
      if (exists) throw new Error('Patient Number already exists.');
    }
    const row = sh.getLastRow() + 1;
    sh.getRange(row, 1, 1, 12).setValues([[
      patientNo, String(d.patientName).trim(), age, String(d.gender), date, units, String(d.bloodType),
      String(d.barangay).trim(), String(d.hospital).trim(), String(d.diagnosis).trim(), String(d.contactNumber).trim(), String(d.status).trim()
    ]]);
    sh.getRange(row, 1).setNumberFormat('@');
    sh.getRange(row, 5).setNumberFormat('dd-mmm-yyyy');
    sh.getRange(row, 11).setNumberFormat('@');
  } finally { lock.releaseLock(); }
  return { message: 'Blood request saved.', records: listRecords_() };
}
