ANTIPOLO CITY HEALTH OFFICE - PATIENT BLOOD REQUEST MONITORING SYSTEM
Fresh Vercel + Google Apps Script setup

FILES
- index.html       Vercel frontend
- Code.gs          Google Apps Script JSON API backend
- api/blood.js     Vercel serverless proxy

GITHUB PROJECT STRUCTURE
/ (repository root)
  index.html
  Code.gs                 (reference copy; deploy its contents in Apps Script)
  /api
    blood.js

GOOGLE APPS SCRIPT SETUP
1. Open the Google Spreadsheet that will store patient blood requests.
2. Open Extensions > Apps Script. This should be a script bound to that spreadsheet.
3. Replace the entire Code.gs with the supplied Code.gs.
4. Save.
5. In the function dropdown, select initializeSystem and click Run.
6. Approve the requested Google Spreadsheet permissions.
7. Confirm a tab named BLOOD_REQUESTS exists and row 1 has the exact A-L headers.
8. Deploy > New deployment > Web app.
   Execute as: Me
   Who has access: Anyone
   Deploy and copy the URL ending /exec.
9. Every time Code.gs changes: Deploy > Manage deployments > Edit > Version > New version > Deploy.
   Keep the same deployment URL when updating an existing deployment.

VERCEL SETUP
1. Commit index.html at repository root.
2. Commit api/blood.js at /api/blood.js.
3. In Vercel > Project > Settings > Environment Variables add:
   Name: GAS_WEB_APP_URL
   Value: the new deployed Apps Script URL ending /exec (no query parameters).
4. Save and redeploy Vercel.
5. Visit the Vercel site. Do not open index.html as a local file; /api/blood is a Vercel serverless route.

INITIAL LOGIN
Username: admin
Password: admin123
Change the password immediately from Settings after first login.
The password hash and salt are stored in Apps Script Script Properties.

IMPORTANT
- The Apps Script Web App must be deployed as Execute as Me and accessible to Anyone for the Vercel server-to-server request to reach it. This is a deployment access setting, not a substitute for the application's admin login.
- Do not share the Vercel URL publicly. Patient data is sensitive. Restrict distribution to authorized personnel and obtain organizational approval before production use.
- initializeSystem does not delete patient rows. It creates the tab if missing and checks that existing row 1 matches the required A-L headers. Back up the spreadsheet before any manual header corrections.
- This version uses one administrator account. It does not yet provide individual staff accounts or audit logs.
