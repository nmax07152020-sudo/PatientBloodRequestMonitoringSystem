// Vercel serverless proxy. Configure GAS_WEB_APP_URL in Vercel Environment Variables.
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Method not allowed.' });
  }
  const gasUrl = process.env.GAS_WEB_APP_URL;
  if (!gasUrl || !/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(gasUrl)) {
    return res.status(500).json({ success: false, error: 'GAS_WEB_APP_URL is missing or invalid. Use the deployed Google Apps Script URL ending in /exec.' });
  }
  try {
    const payload = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
    const upstream = await fetch(gasUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: payload,
      redirect: 'follow'
    });
    const raw = await upstream.text();
    let parsed;
    try { parsed = JSON.parse(raw); }
    catch (_) {
      return res.status(502).json({
        success: false,
        error: 'Google Apps Script did not return JSON. Check the deployed version and Web App access setting.',
        upstreamStatus: upstream.status,
        upstreamContentType: upstream.headers.get('content-type') || '',
        upstreamUrl: upstream.url || '',
        responsePreview: raw.replace(/\s+/g, ' ').slice(0, 700)
      });
    }
    return res.status(200).json(parsed);
  } catch (err) {
    return res.status(502).json({ success: false, error: 'Unable to reach Google Apps Script: ' + (err.message || String(err)) });
  }
}
