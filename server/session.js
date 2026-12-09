const crypto = require('node:crypto');
const SESSION = '__Host-notes_session', FLOW = '__Host-notes_oauth';
function config() {
 const origin = (process.env.APP_URL || '').replace(/\/$/,'');
 let validOrigin = false; try { const url = new URL(origin); validOrigin = url.protocol === 'https:' && url.origin === origin; } catch {}
 return { origin, owner: process.env.ADMIN_GITHUB_USERNAME || 'shiwakotisupriya', repo: process.env.GITHUB_REPO || 'shiwakotisupriya/website', branch: process.env.GITHUB_BRANCH || 'main', ready: Boolean(validOrigin && process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET && process.env.GITHUB_CONTENTS_TOKEN && process.env.SESSION_SECRET?.length >= 32) };
}
function sign(data) {
 const payload = Buffer.from(JSON.stringify(data)).toString('base64url');
 return payload+'.'+crypto.createHmac('sha256',process.env.SESSION_SECRET).update(payload).digest('base64url');
}
function verify(value,kind) {
 try {
  const [payload,signature,...extra] = (value || '').split('.'); if(extra.length || !payload || !signature) return null;
  const expected = crypto.createHmac('sha256',process.env.SESSION_SECRET).update(payload).digest();
  const actual = Buffer.from(signature,'base64url'); if(actual.length !== expected.length || !crypto.timingSafeEqual(actual,expected)) return null;
  const data = JSON.parse(Buffer.from(payload,'base64url')); if(data.kind !== kind || !Number.isFinite(data.exp) || data.exp <= Date.now()) return null;
  return data;
 } catch { return null; }
}
function cookie(req,name) { const entry = (req.headers.cookie || '').split(';').map(value=>value.trim()).find(value=>value.startsWith(name+'=')); return entry ? entry.slice(name.length+1) : ''; }
function setCookie(name,value,seconds) { return `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${seconds}`; }
function session(req) { const data = verify(cookie(req,SESSION),'session'); return data && typeof data.login === 'string' && data.login.toLowerCase() === config().owner.toLowerCase() ? data : null; }
function headers(res) { res.setHeader('Cache-Control','no-store'); res.setHeader('X-Content-Type-Options','nosniff'); res.setHeader('Referrer-Policy','no-referrer'); }
function json(res,status,value) { headers(res); return res.status(status).json(value); }
function sameOrigin(req) { return req.headers.origin === config().origin && req.headers['x-notes-request'] === '1'; }
async function github(path,options={}) {
 const response = await fetch('https://api.github.com'+path, { ...options, signal: AbortSignal.timeout(20000), headers: { Accept:'application/vnd.github+json', Authorization:'Bearer '+process.env.GITHUB_CONTENTS_TOKEN, 'Content-Type':'application/json', ...options.headers } });
 return response;
}
module.exports={crypto,SESSION,FLOW,config,sign,verify,cookie,setCookie,session,headers,json,sameOrigin,github};
