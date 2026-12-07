// Vercel serverless proxy for the Google Apps Script Blood Request API.
// Configure GAS_WEB_APP_URL in Vercel Project Settings > Environment Variables.
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Method not allowed.' });
  }

  const gasUrl = process.env.GAS_WEB_APP_URL;
  if (!gasUrl) {
    return res.status(500).json({ success: false, error: 'Server configuration is missing GAS_WEB_APP_URL.' });
  }

  try {
    const upstream = await fetch(gasUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(req.body || {}),
      redirect: 'follow'
    });
    const raw = await upstream.text();
    let data;
    try {
      data = JSON.parse(raw);
    } catch (_) {
      throw new Error('Google Apps Script returned an unexpected response. Check the Web App deployment and permissions.');
    }
    return res.status(upstream.ok ? 200 : upstream.status).json(data);
  } catch (error) {
    return res.status(502).json({ success: false, error: error.message || 'Unable to reach Google Apps Script.' });
  }
}
