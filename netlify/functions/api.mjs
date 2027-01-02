// Netlify Function: /api/*  — صفحة الإضافة والصور والفيديو
// التخزين: Netlify Blobs (store اسمه "gallery")، مفيش أي حساب أو مفتاح خارجي.
// Environment variables المطلوبة: ADD_PASSWORD و SESSION_SECRET

import { getStore } from '@netlify/blobs';
import crypto from 'node:crypto';

export const config = { path: '/api/*' };

const STORE = 'gallery';
const LIST_KEY = 'items';
const COOKIE = 'zain_add';
const MAX_BYTES = 4 * 1024 * 1024; // 4 ميجا بعد التصغير

const store = () => getStore({ name: STORE, consistency: 'strong' });

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: Object.assign({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }, headers),
  });
}

function sign(value, secret) {
  return crypto.createHmac('sha256', secret).update(value).digest('hex');
}

function makeToken(secret) {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 30;
  const payload = String(exp);
  return payload + '.' + sign(payload, secret);
}

function checkToken(token, secret) {
  if (!token || !secret) return false;
  const [payload, sig] = String(token).split('.');
  if (!payload || !sig) return false;
  if (Number(payload) < Date.now()) return false;
  const expected = sign(payload, secret);
  if (expected.length !== sig.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig));
}

function readCookie(req, name) {
  const raw = (req.headers.get('cookie') || '').split(';').map((s) => s.trim());
  for (const c of raw) {
    const i = c.indexOf('=');
    if (i > -1 && c.slice(0, i) === name) return decodeURIComponent(c.slice(i + 1));
  }
  return '';
}

function youtubeId(url) {
  const s = String(url || '').trim();
  const patterns = [
    /(?:youtube\.com\/watch\?(?:.*&)?v=)([A-Za-z0-9_-]{11})/,
    /(?:youtu\.be\/)([A-Za-z0-9_-]{11})/,
    /(?:youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/,
    /(?:youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/,
  ];
  for (const p of patterns) {
    const m = s.match(p);
    if (m) return m[1];
  }
  return '';
}

async function readItems() {
  try {
    const raw = await store().get(LIST_KEY, { type: 'json' });
    return Array.isArray(raw) ? raw : [];
  } catch (e) {
    return [];
  }
}

async function writeItems(items) {
  await store().setJSON(LIST_KEY, items.slice(0, 80));
}

export default async (req, context) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api/, '');
  const secret = process.env.SESSION_SECRET || process.env.ADD_PASSWORD || '';
  const pass = process.env.ADD_PASSWORD || '';
  const isPreview = context && context.deploy && context.deploy.context === 'deploy-preview';
  const authed = isPreview || checkToken(readCookie(req, COOKIE), secret);

  // ---- دخول
  if (path === '/login' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch (e) {}
    const given = String(body.password || '');
    const ok = pass && given.length === pass.length && crypto.timingSafeEqual(Buffer.from(given), Buffer.from(pass));
    if (!ok) {
      await new Promise((r) => setTimeout(r, 500));
      return json({ ok: false, error: 'كلمة السر غلط' }, 401);
    }
    return json({ ok: true }, 200, {
      'set-cookie': `${COOKIE}=${encodeURIComponent(makeToken(secret))}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}`,
    });
  }

  // ---- قائمة الأعمال (عامة، بلا كلمة سر)
  if (path === '/gallery' && req.method === 'GET') {
    const items = await readItems();
    return json({ ok: true, items }, 200, { 'cache-control': 'public, max-age=30' });
  }

  // ---- الصور المخزنة
  if (path.startsWith('/media/') && req.method === 'GET') {
    const key = decodeURIComponent(path.slice('/media/'.length));
    const res = await store().getWithMetadata(key, { type: 'arrayBuffer' });
    if (!res || !res.data) return new Response('not found', { status: 404 });
    const type = (res.metadata && res.metadata.contentType) || 'image/webp';
    return new Response(res.data, {
      status: 200,
      headers: { 'content-type': type, 'cache-control': 'public, max-age=31536000, immutable' },
    });
  }

  // ---- هل الزائر داخل بكلمة السر؟ (لإظهار زرار المسح)
  if (path === '/session' && req.method === 'GET') return json({ ok: true, authed });

  if (!authed) return json({ ok: false, error: 'محتاج كلمة السر' }, 401);

  if (path === '/' && req.method === 'GET') return json({ ok: true, ready: true });

  // ---- إضافة صورة (base64 بعد التصغير في الموبايل)
  if (path === '/image' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch (e) { return json({ ok: false, error: 'bad json' }, 400); }
    const caption = String(body.caption || '').trim().slice(0, 120);
    const data = String(body.data || '');
    if (!caption) return json({ ok: false, error: 'محتاج اسم أو وصف' }, 400);
    const m = data.match(/^data:(image\/(?:webp|jpeg|png));base64,(.+)$/);
    if (!m) return json({ ok: false, error: 'الصورة مش مقروءة' }, 400);
    const bytes = Buffer.from(m[2], 'base64');
    if (bytes.length > MAX_BYTES) return json({ ok: false, error: 'الصورة كبيرة أوي' }, 413);

    const id = crypto.randomBytes(8).toString('hex');
    const key = `works/${id}.webp`;
    await store().set(key, bytes, { metadata: { contentType: 'image/webp' } });

    const items = await readItems();
    const item = { id, type: 'image', src: `/api/media/${key}`, caption, added: new Date().toISOString().slice(0, 10) };
    await writeItems([item].concat(items));
    return json({ ok: true, item });
  }

  // ---- إضافة فيديو يوتيوب
  if (path === '/video' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch (e) { return json({ ok: false, error: 'bad json' }, 400); }
    const caption = String(body.caption || '').trim().slice(0, 120);
    const yt = youtubeId(body.url);
    if (!caption) return json({ ok: false, error: 'محتاج اسم أو وصف' }, 400);
    if (!yt) return json({ ok: false, error: 'لينك اليوتيوب مش صح' }, 400);

    const id = crypto.randomBytes(8).toString('hex');
    const items = await readItems();
    const item = { id, type: 'video', youtubeId: yt, caption, added: new Date().toISOString().slice(0, 10) };
    await writeItems([item].concat(items));
    return json({ ok: true, item });
  }

  // ---- مسح عنصر
  if (path === '/delete' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch (e) { return json({ ok: false, error: 'bad json' }, 400); }
    const id = String(body.id || '');
    const items = await readItems();
    const item = items.find((x) => x.id === id);
    if (!item) return json({ ok: false, error: 'العنصر مش موجود' }, 404);
    if (item.type === 'image' && item.src && item.src.indexOf('/api/media/') === 0) {
      try { await store().delete(decodeURIComponent(item.src.slice('/api/media/'.length))); } catch (e) {}
    }
    await writeItems(items.filter((x) => x.id !== id));
    return json({ ok: true, deleted: id });
  }

  return json({ ok: false, error: 'unknown route' }, 404);
};
