// Vercel serverless proxy for the Google Apps Script Blood Request API.
// Set GAS_WEB_APP_URL in Vercel Project Settings > Environment Variables.
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Method not allowed.' });
  }

  const gasUrl = process.env.GAS_WEB_APP_URL;
  if (!gasUrl) {
    return res.status(500).json({ success: false, error: 'Missing GAS_WEB_APP_URL environment variable. Add it in Vercel and redeploy.' });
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
    const contentType = upstream.headers.get('content-type') || '';

    let data;
    try {
      data = JSON.parse(raw);
    } catch (_) {
      const finalUrl = upstream.url || '';
      const excerpt = raw.replace(/\s+/g, ' ').slice(0, 280);
      let hint = 'Google Apps Script did not return JSON.';
      if (/accounts\.google\.com|ServiceLogin/i.test(finalUrl + ' ' + raw)) {
        hint = 'Google Apps Script is asking for Google sign-in. In Apps Script, open Deploy > Manage deployments > Edit, set Execute as: Me and Who has access: Anyone, deploy a New version, then try again.';
      } else if (/Exception:|Error:/i.test(raw)) {
        hint = 'Google Apps Script returned an error. Check that the latest Code.gs version is deployed and that the doPost(e) function is present.';
      } else if (contentType.includes('text/html')) {
        hint = 'Google returned an HTML page instead of the API JSON. Check Web App access permissions and deployment version.';
      }
      return res.status(502).json({
        success: false,
        error: hint,
        upstreamStatus: upstream.status,
        upstreamContentType: contentType,
        upstreamUrl: finalUrl,
        responsePreview: excerpt
      });
    }

    return res.status(200).json(data);
  } catch (error) {
    return res.status(502).json({ success: false, error: error.message || 'Unable to reach Google Apps Script.' });
  }
}
