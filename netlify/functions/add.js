// Netlify Function: /api/add
const crypto = require('crypto');
const REPO = process.env.GITHUB_REPO || 'mnsrn6-crypto/alzain2';
const BRANCH = 'main';
const GALLERY_PATH = 'content/gallery.json';
const COOKIE = 'zain_add';
function sign(value, secret) {
  return crypto.createHmac('sha256', secret).update(value).digest('hex');
}
function makeToken(secret) {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 30; // 30 يوم
  const payload = String(exp);
  return payload + '.' + sign(payload, secret);
}
function checkToken(token, secret) {
  if (!token) return false;
  const [payload, sig] = String(token).split('.');
  if (!payload || !sig) return false;
  if (Number(payload) < Date.now()) return false;
  return crypto.timingSafeEqual(Buffer.from(sign(payload, secret)), Buffer.from(sig));
}
function readCookie(event, name) {
  const raw = (event.headers.cookie || '').split(';').map((s) => s.trim());
  for (const c of raw) {
    const i = c.indexOf('=');
    if (i > -1 && c.slice(0, i) === name) return decodeURIComponent(c.slice(i + 1));
  }
  return '';
}
function json(statusCode, body, extraHeaders) {
  return {
    statusCode,
    headers: Object.assign({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }, extraHeaders || {}),
    body: JSON.stringify(body),
  };
}
function cloudinarySignature(params, secret) {
  const toSign = Object.keys(params)
    .sort()
    .map((k) => k + '=' + params[k])
    .join('&');
  return crypto.createHash('sha1').update(toSign + secret).digest('hex');
}
async function ghGet() {
  const res = await fetch(`https://api.github.com/repos/${REPO}/contents/${GALLERY_PATH}?ref=${BRANCH}`, {
    headers: {
      authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      accept: 'application/vnd.github+json',
      'user-agent': 'zain-add',
    },
  });
  if (res.status === 404) return { sha: null, items: [] };
  if (!res.ok) throw new Error('github read ' + res.status);
  const data = await res.json();
  const text = Buffer.from(data.content, 'base64').toString('utf8');
  let items = [];
  try {
    const parsed = JSON.parse(text);
    items = Array.isArray(parsed) ? parsed : parsed.items || [];
  } catch (e) {
    items = [];
  }
  return { sha: data.sha, items };
}
async function ghPut(items, sha, message) {
  const body = {
    message,
    branch: BRANCH,
    content: Buffer.from(JSON.stringify(items, null, 1) + '\n', 'utf8').toString('base64'),
  };
  if (sha) body.sha = sha;
  const res = await fetch(`https://api.github.com/repos/${REPO}/contents/${GALLERY_PATH}`, {
    method: 'PUT',
    headers: {
      authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      accept: 'application/vnd.github+json',
      'content-type': 'application/json',
      'user-agent': 'zain-add',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error('github write ' + res.status + ' ' + (await res.text()).slice(0, 200));
}
exports.handler = async (event) => {
  const secret = process.env.SESSION_SECRET || '';
  const pass = process.env.ADD_PASSWORD || '';
  if (event.httpMethod === 'POST' && (event.path || '').endsWith('/login')) {
    let body = {};
    try {
      body = JSON.parse(event.body || '{}');
    } catch (e) {}
    const given = String(body.password || '');
    const ok = pass && given.length === pass.length && crypto.timingSafeEqual(Buffer.from(given), Buffer.from(pass));
    if (!ok) {
      await new Promise((r) => setTimeout(r, 600)); // بطّئ المحاولات الغلط
      return json(401, { ok: false, error: 'كلمة السر غلط' });
    }
    const token = makeToken(secret);
    return json(200, { ok: true }, {
      'set-cookie': `${COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}`,
    });
  }
  if (!checkToken(readCookie(event, COOKIE), secret)) {
    return json(401, { ok: false, error: 'محتاج كلمة السر' });
  }
  if (event.httpMethod === 'GET') {
    return json(200, { ok: true, cloud: process.env.CLOUDINARY_CLOUD, key: process.env.CLOUDINARY_KEY });
  }
  if (event.httpMethod !== 'POST') return json(405, { ok: false, error: 'method' });
  let body = {};
  try {
    body = JSON.parse(event.body || '{}');
  } catch (e) {
    return json(400, { ok: false, error: 'bad json' });
  }
  if (body.action === 'sign') {
    const kind = body.kind === 'video' ? 'video' : 'image';
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = 'alzain/works';
    const sig = cloudinarySignature({ folder, timestamp }, process.env.CLOUDINARY_SECRET || '');
    return json(200, {
      ok: true,
      cloud: process.env.CLOUDINARY_CLOUD,
      key: process.env.CLOUDINARY_KEY,
      timestamp,
      folder,
      signature: sig,
      resourceType: kind,
    });
  }
  if (body.action === 'save') {
    const url = String(body.url || '');
    const caption = String(body.caption || '').slice(0, 120).trim();
    const kind = body.kind === 'video' ? 'video' : 'image';
    if (!/^https:\/\/res\.cloudinary\.com\//.test(url)) return json(400, { ok: false, error: 'bad url' });
    if (!caption) return json(400, { ok: false, error: 'محتاج اسم أو وصف' });
    const { sha, items } = await ghGet();
    const item = { type: kind, src: url, caption, added: new Date().toISOString().slice(0, 10) };
    const next = [item].concat(items).slice(0, 60);
    try {
      await ghPut(next, sha, `إضافة عمل من صفحة الإضافة: ${caption}`);
    } catch (e) {
      return json(502, { ok: false, error: 'مش قادر أحفظ على الموقع، جرب تاني' });
    }
    return json(200, { ok: true, item, count: next.length });
  }
  return json(400, { ok: false, error: 'unknown action' });
};
