ANTIPOLO CITY HEALTH OFFICE - PATIENT BLOOD REQUEST MONITORING SYSTEM
VERCEL + GOOGLE APPS SCRIPT DEPLOYMENT

FILES
- index.html       Frontend page for Vercel
- api/blood.js     Vercel serverless proxy to Google Apps Script
- Code.gs          Google Apps Script backend

1) GOOGLE APPS SCRIPT
- Open the Apps Script project connected to your BLOOD_REQUESTS spreadsheet.
- Replace Code.gs with the supplied Code.gs.
- Keep the HTML file named "index" in the Apps Script project if you still want its own /exec URL to show the HTML login page.
- Save, then Deploy > Manage deployments > Edit > New version > Deploy.
- Use the deployed Web App URL ending in /exec. Configure access so the Vercel server can call it; the app's API still requires the admin login/session token for data operations.

2) VERCEL PROJECT FILES
- Put index.html in the project root.
- Put blood.js inside a folder named api (so the path is api/blood.js).
- Commit and push to GitHub, then let Vercel redeploy.

3) VERCEL ENVIRONMENT VARIABLE
In Vercel > Project > Settings > Environment Variables, add:
Name: GAS_WEB_APP_URL
Value: https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec
Use the clean /exec URL only; do not append ?utm_source=...
Enable it for Production (and Preview if needed), save, then redeploy.

4) LOGIN
Initial username: admin
Initial password: admin123
Change the password immediately in Settings > Change Password.

NOTES
- Frontend requests go to the same-origin Vercel /api/blood endpoint. Vercel forwards them server-to-server to Apps Script, avoiding browser CORS issues.
- Dashboard and reports are computed from actual Google Sheets rows. Hard-coded sample patients, counts, charts and activity entries were removed.
- Existing rows in your spreadsheet are NOT deleted. Review and manually remove any test rows in BLOOD_REQUESTS only if you confirm they are demo/test records.
- Restrict access to authorized personnel. Patient records contain sensitive personal and health information.
