const crypto = require('node:crypto');

const sessionName = '__Host-valk-session';
const flowName = '__Host-valk-oauth';
function cookie(name, value, seconds) {
  return `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${seconds}`;
}
function sign(value) {
  const body = Buffer.from(JSON.stringify(value)).toString('base64url');
  const mac = crypto.createHmac('sha256', process.env.SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${mac}`;
}
function read(req, name) {
  try {
    const raw = (req.headers.cookie || '').split('; ').find(item => item.startsWith(`${name}=`));
    if (!raw || !process.env.SESSION_SECRET) return null;
    const [body, signature] = raw.slice(name.length + 1).split('.');
    const expected = crypto.createHmac('sha256', process.env.SESSION_SECRET).update(body).digest();
    const actual = Buffer.from(signature, 'base64url');
    if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;
    const data = JSON.parse(Buffer.from(body, 'base64url').toString());
    return data.exp > Date.now() ? data : null;
  } catch { return null; }
}
function redirect(res, location) {
  res.statusCode = 302;
  res.setHeader('Location', location);
  res.end();
}
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const action = req.query.action;
  if (action === 'session' && req.method === 'GET') {
    return res.status(200).json({ user: read(req, sessionName)?.user || null });
  }
  if (action === 'logout' && req.method === 'POST') {
    if (!process.env.APP_ORIGIN || req.headers.origin !== process.env.APP_ORIGIN)
      return res.status(403).json({ error: 'Invalid origin' });
    res.setHeader('Set-Cookie', [cookie(sessionName, '', 0), cookie(flowName, '', 0)]);
    return res.status(200).json({ ok: true });
  }
  if (req.method !== 'GET') return res.status(405).end();
  const { DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET, SESSION_SECRET, APP_ORIGIN } = process.env;
  if (!DISCORD_CLIENT_ID || !DISCORD_CLIENT_SECRET || !SESSION_SECRET || !APP_ORIGIN)
    return redirect(res, '/?login=setup');
  const callback = `${APP_ORIGIN}/api/auth?action=callback`;
  if (action === 'discord') {
    const state = crypto.randomBytes(32).toString('base64url');
    const verifier = crypto.randomBytes(32).toString('base64url');
    res.setHeader('Set-Cookie', cookie(flowName, sign({ state, verifier, exp: Date.now() + 600000 }), 600));
    const query = new URLSearchParams({ client_id: DISCORD_CLIENT_ID, redirect_uri: callback,
      response_type: 'code', scope: 'identify', state, code_challenge_method: 'S256',
      code_challenge: crypto.createHash('sha256').update(verifier).digest('base64url') });
    return redirect(res, `https://discord.com/oauth2/authorize?${query}`);
  }
  if (action !== 'callback') return res.status(404).end();
  const flow = read(req, flowName);
  res.setHeader('Set-Cookie', cookie(flowName, '', 0));
  if (!flow || req.query.state !== flow.state || req.query.iss && req.query.iss !== 'https://discord.com')
    return redirect(res, '/?login=failed');
  if (req.query.error) return redirect(res, '/?login=cancelled');
  if (typeof req.query.code !== 'string') return redirect(res, '/?login=failed');
  try {
    const tokenResponse = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST', signal: AbortSignal.timeout(10000),
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'authorization_code', client_id: DISCORD_CLIENT_ID,
        client_secret: DISCORD_CLIENT_SECRET, code: req.query.code, redirect_uri: callback,
        code_verifier: flow.verifier })
    });
    if (!tokenResponse.ok) throw new Error('Token exchange failed');
    const token = await tokenResponse.json();
    const profileResponse = await fetch('https://discord.com/api/v10/users/@me', {
      signal: AbortSignal.timeout(10000), headers: { Authorization: `Bearer ${token.access_token}` }
    });
    if (!profileResponse.ok) throw new Error('Profile request failed');
    const profile = await profileResponse.json();
    if (!/^\d+$/.test(profile.id) || typeof profile.username !== 'string') throw new Error('Invalid profile');
    const user = { id: profile.id, username: profile.username,
      name: profile.global_name || profile.username };
    res.setHeader('Set-Cookie', [cookie(flowName, '', 0),
      cookie(sessionName, sign({ user, exp: Date.now() + 86400000 }), 86400)]);
    return redirect(res, '/');
  } catch { return redirect(res, '/?login=failed'); }
};
