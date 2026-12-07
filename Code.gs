/**
 * Antipolo City Health Office
 * Patient Blood Request Monitoring System
 * Google Apps Script backend
 *
 * Sheet tab: BLOOD_REQUESTS
 * Columns A-L are created automatically by setupBloodRequestSheet().
 */

const CONFIG = {
  SHEET_NAME: 'BLOOD_REQUESTS',
  HEADERS: [
    'Patient Number',                 // A
    'Patient Full Name',              // B
    'Age',                            // C
    'Gender',                         // D
    'Date Request',                   // E
    'Number of Blood Units Request',  // F
    'Blood Type',                     // G
    'Barangay',                       // H
    'Hospital',                       // I
    'Diagnosis',                      // J
    'Contact Number',                 // K
    'Status / Originating Office'     // L
  ],
  TIMEZONE: 'Asia/Manila'
};

/**
 * Adds a shortcut menu when the spreadsheet is opened.
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Blood Request System')
    .addItem('Create / Update Column Headers', 'setupBloodRequestSheet')
    .addToUi();
}

/**
 * Run this function once from the Apps Script editor.
 * It creates the BLOOD_REQUESTS tab and writes the column labels.
 */
function setupBloodRequestSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(CONFIG.SHEET_NAME);

  const currentHeaders = sheet.getRange(1, 1, 1, CONFIG.HEADERS.length).getDisplayValues()[0];
  const isBlank = currentHeaders.every(value => !String(value).trim());

  if (isBlank) {
    sheet.getRange(1, 1, 1, CONFIG.HEADERS.length).setValues([CONFIG.HEADERS]);
  } else {
    // Keep existing data intact; only refresh the header row.
    sheet.getRange(1, 1, 1, CONFIG.HEADERS.length).setValues([CONFIG.HEADERS]);
  }

  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, CONFIG.HEADERS.length)
    .setBackground('#12365A')
    .setFontColor('#FFFFFF')
    .setFontWeight('bold')
    .setWrap(true);
  sheet.setRowHeight(1, 34);
  sheet.setColumnWidth(1, 145);
  sheet.setColumnWidth(2, 220);
  sheet.setColumnWidth(3, 70);
  sheet.setColumnWidth(4, 90);
  sheet.setColumnWidth(5, 120);
  sheet.setColumnWidth(6, 190);
  sheet.setColumnWidth(7, 100);
  sheet.setColumnWidth(8, 145);
  sheet.setColumnWidth(9, 210);
  sheet.setColumnWidth(10, 220);
  sheet.setColumnWidth(11, 145);
  sheet.setColumnWidth(12, 210);
  sheet.getRange('E:E').setNumberFormat('dd-mmm-yyyy');
  sheet.getRange('A:A').setNumberFormat('@');
  sheet.getRange('K:K').setNumberFormat('@');
  sheet.getRange('C:C').setNumberFormat('0');
  sheet.getRange('F:F').setNumberFormat('0');

  SpreadsheetApp.getUi().alert(
    'Setup complete!\n\nThe BLOOD_REQUESTS sheet and A-L column labels are ready.'
  );
  return 'Setup complete';
}

/**
 * Health check for the Vercel-hosted frontend.
 * The user interface is hosted on Vercel, so this Apps Script project
 * does not need an HTML file named 'index'.
 */
function doGet() {
  return jsonOutput_({
    success: true,
    service: 'Antipolo City Health Office Patient Blood Request API',
    status: 'online',
    message: 'API is running. Open the Vercel website to use the dashboard.'
  });
}

/** JSON API used by the Vercel-hosted frontend. */
function doPost(e) {
  try {
    const payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    let result;
    switch (String(payload.action || '')) {
      case 'login':
        result = adminLogin(payload.username, payload.password);
        break;
      case 'getRecords':
        result = { success: true, records: getBloodRequests(payload.sessionToken) };
        break;
      case 'saveRecord':
        result = saveBloodRequest(payload.data, payload.sessionToken);
        break;
      case 'changePassword':
        result = changeAdminPassword(payload.currentPassword, payload.newPassword, payload.sessionToken);
        break;
      case 'logout':
        result = adminLogout(payload.sessionToken);
        break;
      default:
        throw new Error('Unknown API action.');
    }
    result = result || { success: true };
    result.success = true;
    return jsonOutput_(result);
  } catch (error) {
    return jsonOutput_({ success: false, error: error && error.message ? error.message : String(error) });
  }
}

function jsonOutput_(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

function getRequestSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sheet) {
    setupBloodRequestSheetSilent_();
    sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
  }
  return sheet;
}

function setupBloodRequestSheetSilent_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(CONFIG.SHEET_NAME);
  sheet.getRange(1, 1, 1, CONFIG.HEADERS.length).setValues([CONFIG.HEADERS]);
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, CONFIG.HEADERS.length)
    .setBackground('#12365A').setFontColor('#FFFFFF').setFontWeight('bold');
  sheet.getRange('E:E').setNumberFormat('dd-mmm-yyyy');
  sheet.getRange('A:A').setNumberFormat('@');
  sheet.getRange('K:K').setNumberFormat('@');
}

/** Returns all request records for the dashboard. */
function getBloodRequests(sessionToken) {
  requireAdminSession_(sessionToken);
  const sheet = getRequestSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  const values = sheet.getRange(2, 1, lastRow - 1, CONFIG.HEADERS.length).getValues();
  return values
    .filter(row => row.some(value => value !== '' && value !== null))
    .map(row => ({
      patientNumber: String(row[0] || ''),
      patientName: String(row[1] || ''),
      age: row[2] === '' ? '' : Number(row[2]),
      gender: String(row[3] || ''),
      dateRequest: row[4] instanceof Date
        ? Utilities.formatDate(row[4], CONFIG.TIMEZONE, 'yyyy-MM-dd')
        : String(row[4] || ''),
      unitsRequested: row[5] === '' ? '' : Number(row[5]),
      bloodType: String(row[6] || ''),
      barangay: String(row[7] || ''),
      hospital: String(row[8] || ''),
      diagnosis: String(row[9] || ''),
      contactNumber: String(row[10] || ''),
      status: String(row[11] || '')
    }))
    .reverse();
}

/** Validates and saves one blood request. */
function saveBloodRequest(data, sessionToken) {
  requireAdminSession_(sessionToken);
  if (!data) throw new Error('No request data received.');

  const record = {
    patientNumber: clean_(data.patientNumber),
    patientName: clean_(data.patientName),
    age: Number(data.age),
    gender: clean_(data.gender),
    dateRequest: clean_(data.dateRequest),
    unitsRequested: Number(data.unitsRequested),
    bloodType: clean_(data.bloodType),
    barangay: clean_(data.barangay),
    hospital: clean_(data.hospital),
    diagnosis: clean_(data.diagnosis),
    contactNumber: clean_(data.contactNumber),
    status: clean_(data.status)
  };

  const required = [
    ['Patient Number', record.patientNumber],
    ['Patient Full Name', record.patientName],
    ['Age', data.age],
    ['Gender', record.gender],
    ['Date Request', record.dateRequest],
    ['Number of Blood Units Request', data.unitsRequested],
    ['Blood Type', record.bloodType],
    ['Barangay', record.barangay],
    ['Hospital', record.hospital],
    ['Diagnosis', record.diagnosis],
    ['Contact Number', record.contactNumber],
    ['Status / Originating Office', record.status]
  ];
  required.forEach(([label, value]) => {
    if (value === '' || value === null || value === undefined) {
      throw new Error(label + ' is required.');
    }
  });

  if (!Number.isInteger(record.age) || record.age < 0 || record.age > 120) {
    throw new Error('Age must be a whole number from 0 to 120.');
  }
  if (!Number.isInteger(record.unitsRequested) || record.unitsRequested < 1) {
    throw new Error('Number of blood units must be at least 1.');
  }
  if (!['Male', 'Female'].includes(record.gender)) {
    throw new Error('Gender must be Male or Female.');
  }
  if (!['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].includes(record.bloodType)) {
    throw new Error('Please select a valid blood type.');
  }

  const sheet = getRequestSheet_();
  const lock = LockService.getDocumentLock();
  lock.waitLock(10000);
  try {
    const lastRow = sheet.getLastRow();
    if (lastRow >= 2) {
      const existingNumbers = sheet.getRange(2, 1, lastRow - 1, 1)
        .getDisplayValues().flat().map(value => String(value).trim().toLowerCase());
      if (existingNumbers.includes(record.patientNumber.toLowerCase())) {
        throw new Error('Patient Number already exists. Please use a unique patient number.');
      }
    }

    const dateParts = record.dateRequest.split('-').map(Number);
    if (dateParts.length !== 3 || !dateParts[0] || !dateParts[1] || !dateParts[2]) {
      throw new Error('Please enter a valid request date.');
    }
    const requestDate = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]);

    const nextRow = sheet.getLastRow() + 1;
    // Text fields are explicitly stored as text to preserve leading zeroes in phone numbers and IDs.
    sheet.getRange(nextRow, 1, 1, CONFIG.HEADERS.length).setValues([[
      "'" + record.patientNumber,
      record.patientName,
      record.age,
      record.gender,
      requestDate,
      record.unitsRequested,
      record.bloodType,
      record.barangay,
      record.hospital,
      record.diagnosis,
      "'" + record.contactNumber,
      record.status
    ]]);
    sheet.getRange(nextRow, 1).setNumberFormat('@');
    sheet.getRange(nextRow, 5).setNumberFormat('dd-mmm-yyyy');
    sheet.getRange(nextRow, 11).setNumberFormat('@');
  } finally {
    lock.releaseLock();
  }

  return {
    success: true,
    message: 'Blood request saved successfully.',
    records: getBloodRequests(sessionToken)
  };
}


// ---------------- ADMIN AUTHENTICATION ----------------
// Initial account: admin / admin123. The password is stored as a salted SHA-256 hash,
// never as plain text. Change it immediately after the first login.
const AUTH_CONFIG = {
  USERNAME: 'admin',
  DEFAULT_PASSWORD: 'admin123',
  SESSION_TTL_SECONDS: 21600 // 6 hours
};

function adminLogin(username, password) {
  const user = clean_(username).toLowerCase();
  const pass = String(password === null || password === undefined ? '' : password);
  if (user !== AUTH_CONFIG.USERNAME) throw new Error('Invalid username or password.');

  const props = PropertiesService.getScriptProperties();
  let salt = props.getProperty('ADMIN_PASSWORD_SALT');
  let savedHash = props.getProperty('ADMIN_PASSWORD_HASH');
  if (!salt || !savedHash) {
    salt = Utilities.getUuid();
    savedHash = passwordHash_(AUTH_CONFIG.DEFAULT_PASSWORD, salt);
    props.setProperties({ ADMIN_PASSWORD_SALT: salt, ADMIN_PASSWORD_HASH: savedHash });
  }
  if (passwordHash_(pass, salt) !== savedHash) throw new Error('Invalid username or password.');

  const token = Utilities.getUuid() + Utilities.getUuid();
  CacheService.getScriptCache().put('ADMIN_SESSION_' + token, 'admin', AUTH_CONFIG.SESSION_TTL_SECONDS);
  return { success: true, token: token, username: AUTH_CONFIG.USERNAME };
}

function changeAdminPassword(currentPassword, newPassword, sessionToken) {
  requireAdminSession_(sessionToken);
  const current = String(currentPassword === null || currentPassword === undefined ? '' : currentPassword);
  const next = String(newPassword === null || newPassword === undefined ? '' : newPassword);
  if (next.length < 8) throw new Error('New password must be at least 8 characters.');
  if (next === AUTH_CONFIG.DEFAULT_PASSWORD) throw new Error('Please choose a password other than the default password.');

  const props = PropertiesService.getScriptProperties();
  const salt = props.getProperty('ADMIN_PASSWORD_SALT');
  const savedHash = props.getProperty('ADMIN_PASSWORD_HASH');
  if (!salt || !savedHash || passwordHash_(current, salt) !== savedHash) {
    throw new Error('Current password is incorrect.');
  }
  const newSalt = Utilities.getUuid();
  props.setProperties({ ADMIN_PASSWORD_SALT: newSalt, ADMIN_PASSWORD_HASH: passwordHash_(next, newSalt) });
  return { success: true, message: 'Admin password updated successfully.' };
}

function adminLogout(sessionToken) {
  if (sessionToken) CacheService.getScriptCache().remove('ADMIN_SESSION_' + sessionToken);
  return { success: true };
}

function requireAdminSession_(sessionToken) {
  const token = String(sessionToken || '');
  if (!token || CacheService.getScriptCache().get('ADMIN_SESSION_' + token) !== 'admin') {
    throw new Error('Your session has expired. Please log in again.');
  }
}

function passwordHash_(password, salt) {
  const bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    String(salt) + ':' + String(password),
    Utilities.Charset.UTF_8
  );
  return bytes.map(function (b) {
    const value = (b < 0 ? b + 256 : b).toString(16);
    return value.length === 1 ? '0' + value : value;
  }).join('');
}

function clean_(value) {
  return String(value === null || value === undefined ? '' : value).trim();
}
