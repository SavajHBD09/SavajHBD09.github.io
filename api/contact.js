const EMAIL = /^[^\s@<>\r\n]+@[^\s@<>\r\n]+\.[^\s@<>\r\n]+$/;

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const reply = (status, error) => res.status(status).json(error ? { error } : { success: true });
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return reply(405, 'Use POST.');
  }
  const env = process.env;
  if (!['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REFRESH_TOKEN', 'GMAIL_USER', 'SITE_URL'].every(k => env[k])) {
    return reply(503, 'Contact form is not configured yet. Please use the email link.');
  }
  let origin;
  try { origin = new URL(env.SITE_URL).origin; }
  catch { return reply(503, 'Contact form configuration needs attention.'); }
  if (req.headers.origin !== origin) return reply(403, 'Please send your message from the website.');
  if (!(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) return reply(415, 'Send JSON.');
  let body;
  try {
    if (Number(req.headers['content-length']) > 24000) return reply(413, 'Message is too long.');
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) return reply(400, 'Invalid message.');
    if (Buffer.byteLength(JSON.stringify(body)) > 24000) return reply(413, 'Message is too long.');
  } catch { return reply(400, 'Invalid message.'); }
  if (body.website) return reply(400, 'Unable to submit this message.');
  if (!['name', 'email', 'message'].every(k => typeof body[k] === 'string')) return reply(400, 'Please fill in all fields.');
  const name = body.name.trim(), email = body.email.trim(), message = body.message.trim();
  if (!name || name.length > 100 || /[\r\n\x00-\x1f\x7f]/.test(name) || !EMAIL.test(email) || email.length > 254 || !message || message.length > 5000) {
    return reply(400, 'Enter a valid name, email, and message (maximum 5,000 characters).');
  }
  // The visitor cannot select a recipient or impersonate the sender.
  const sender = env.GMAIL_USER;
  if (!EMAIL.test(sender)) return reply(503, 'Contact form configuration needs attention.');
  let stage = 'authorization';
  try {
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST', signal: AbortSignal.timeout(8000),
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET,
        refresh_token: env.GOOGLE_REFRESH_TOKEN, grant_type: 'refresh_token' })
    });
    const token = await tokenResponse.json();
    if (!tokenResponse.ok || !token.access_token) throw new Error('authorization');
    const content = Buffer.from(`Name: ${name}\nEmail: ${email}\n\n${message}`, 'utf8').toString('base64').match(/.{1,76}/g).join('\r\n');
    const mime = [`From: ${sender}`, `To: ${sender}`, `Reply-To: ${email}`,
      'Subject: New portfolio enquiry', 'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', content].join('\r\n');
    stage = 'delivery';
    const sent = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST', signal: AbortSignal.timeout(8000),
      headers: { Authorization: `Bearer ${token.access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ raw: Buffer.from(mime).toString('base64url') })
    });
    const result = await sent.json();
    if (!sent.ok || !result.id) throw new Error('delivery');
    return reply(200);
  } catch {
    // Never log tokens, API responses, or visitor messages.
    console.error('Contact form failed at stage:', stage);
    return reply(502, stage === 'authorization'
      ? 'Email service is temporarily unavailable. Please use the email link.'
      : 'Delivery could not be confirmed. Please wait before trying again, or use the email link.');
  }
};
