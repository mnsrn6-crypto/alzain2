// يبني الموقع الثابت من content/site.json إلى مجلد dist/
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const site = JSON.parse(readFileSync(join(root, 'content/site.json'), 'utf8'));
// معرض الأعمال: العناصر اللي بتتضاف من صفحة /add/ بتيجي من content/gallery.json
let gallery = [];
try {
 const gf = join(root, 'content/gallery.json');
 if (existsSync(gf)) { const g = JSON.parse(readFileSync(gf, 'utf8')); gallery = Array.isArray(g) ? g : (g.items || []); }
} catch (e) { console.error('gallery.json: ' + e.message); }
const FONTS = {
  ibm: { family: '"IBM Plex Sans Arabic"', href: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;600;700&display=swap' },
  cairo: { family: 'Cairo', href: 'https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700&display=swap' },
  tajawal: { family: 'Tajawal', href: 'https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700&display=swap' },
};
const font = FONTS[process.env.FONT || site.font || 'ibm'] || FONTS.ibm;

const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tel = site.phone_intl || ('+2' + String(site.phone_display || '').replace(/\D/g, ''));
const wa = site.whatsapp || String(site.phone_display || '').replace(/\D/g, '');
const waLink = 'https://wa.me/' + wa;

const ICON_PHONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>';
const ICON_WA = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.6 2 2.2 6.4 2.2 11.84c0 1.74.46 3.44 1.32 4.94L2 22l5.36-1.4a9.85 9.85 0 0 0 4.68 1.19c5.43 0 9.84-4.4 9.84-9.84 0-2.63-1.02-5.1-2.88-6.96A9.78 9.78 0 0 0 12.04 2zm5.76 13.9c-.24.68-1.4 1.3-1.94 1.38-.5.07-1.12.1-1.8-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.8-4.17-4.94-4.36-.15-.2-1.18-1.57-1.18-3 0-1.42.75-2.12 1.01-2.41.26-.29.57-.36.76-.36l.55.01c.17 0 .41-.07.63.48.24.57.8 1.98.87 2.12.07.15.12.32.02.51-.1.2-.15.32-.29.49l-.44.5c-.14.15-.29.31-.13.6.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.42.29.15.46.12.63-.07.17-.2.73-.85.93-1.14.2-.29.39-.24.66-.15.27.1 1.68.79 1.97.94.29.15.48.22.55.34.07.12.07.7-.17 1.38z"/></svg>';
const ICON_PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-5.6-7-11a7 7 0 1 1 14 0c0 5.4-7 11-7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>';
const LOGO = '<svg class="logo" viewBox="0 0 120 120" role="img" aria-label="' + esc(site.brand) + '"><polygon points="60,5 107,32 107,88 60,115 13,88 13,32" fill="#101B2B" stroke="#C9A227" stroke-width="3.5" stroke-linejoin="round"/><g fill="none" stroke="#C9A227" stroke-width="4" stroke-linecap="square"><polyline points="28,60 60,32 92,60"/><line x1="36" y1="60" x2="36" y2="92"/><line x1="84" y1="60" x2="84" y2="92"/></g><g fill="none" stroke="#E9EDF4" stroke-width="3"><line x1="36" y1="60" x2="84" y2="60"/><line x1="60" y1="36" x2="60" y2="60"/><line x1="60" y1="60" x2="44" y2="92" stroke-width="2"/><line x1="60" y1="60" x2="76" y2="92" stroke-width="2"/></g><line x1="24" y1="92" x2="96" y2="92" stroke="#E9EDF4" stroke-width="3.5"/></svg>';

const CSS = `
:root{--ink:#0B1220;--ink-2:#0E1725;--card:#111C2C;--line:rgba(233,238,246,.09);--gold:#C9A227;--gold-2:#DFC05C;--text:#E9EDF4;--muted:#98A5B8;--wa:#128C7E;--wa-tx:#4CB9A8;--max:1080px;--ff:${font.family},Cairo,system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif}
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
body{margin:0;background:var(--ink);color:var(--text);font-family:var(--ff);font-size:17px;line-height:1.85;font-weight:400;padding-bottom:env(safe-area-inset-bottom,0px)}
img{max-width:100%}
a{color:inherit}
:focus-visible{outline:2px solid var(--gold-2);outline-offset:3px;border-radius:4px}
.hero{position:relative;display:flex;align-items:center;justify-content:center;text-align:center;min-height:min(90svh,820px);padding:80px 22px 64px;background:url(${esc(site.hero_image || '/hero.webp')}) center/cover no-repeat;overflow:hidden}
.hero::before{content:"";position:absolute;inset:0;background:radial-gradient(58% 46% at 50% 46%,rgba(7,12,22,.55) 0%,rgba(7,12,22,0) 72%),linear-gradient(180deg,rgba(11,18,32,.62) 0%,rgba(11,18,32,.72) 38%,rgba(11,18,32,.93) 78%,var(--ink) 100%)}
.hero-inner{position:relative;max-width:740px}
.logo{width:96px;height:96px;display:block;margin:0 auto 20px}
.brand{display:inline-flex;align-items:center;gap:14px;font-size:14px;font-weight:500;color:var(--gold)}
.brand::before,.brand::after{content:"";width:24px;height:1px;background:rgba(201,162,39,.55)}
.badge{display:inline-block;margin:20px 0 8px;padding:6px 17px;border:1px solid rgba(201,162,39,.35);border-radius:999px;font-size:13.5px;font-weight:400;color:#D9C071;background:rgba(201,162,39,.06)}
h1{margin:8px 0 14px;text-shadow:0 2px 30px rgba(4,8,16,.55);font-size:clamp(34px,7.2vw,60px);font-weight:700;line-height:1.26;color:#F5F7FA}
h1 span{display:block;color:var(--gold)}
.tag{max-width:600px;margin:0 auto;text-shadow:0 1px 18px rgba(4,8,16,.6);color:var(--muted);font-size:clamp(15px,2.1vw,18px);line-height:1.9}
.addr{display:inline-flex;align-items:center;gap:8px;margin:16px 0 28px;color:#C3CCDA;font-size:15px;font-weight:400}
.addr svg{width:16px;height:16px;stroke:var(--gold);flex:none}
.btns{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-width:158px;padding:13px 26px;border:1px solid transparent;border-radius:6px;font:inherit;font-size:16px;font-weight:500;text-decoration:none;transition:background-color .18s,border-color .18s,color .18s}
.btn svg{width:18px;height:18px;flex:none}
.btn-primary{background:var(--gold);color:#0B1220}
.btn-primary:hover{background:var(--gold-2)}
.btn-wa{border-color:rgba(18,140,126,.75);color:var(--wa-tx);background:rgba(18,140,126,.05)}
.btn-wa:hover{background:rgba(18,140,126,.14);border-color:var(--wa-tx)}
section{max-width:var(--max);margin:0 auto;padding:clamp(44px,6vw,68px) 22px}
h2{position:relative;margin:0 0 26px;padding-top:16px;font-size:clamp(22px,3.1vw,29px);font-weight:500;line-height:1.5}
h2::before{content:"";position:absolute;top:0;right:0;width:40px;height:2px;background:var(--gold)}
.grid{display:grid;gap:1px;background:var(--line);border:1px solid var(--line);border-radius:8px;overflow:hidden}
.stats{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}
.stat{background:var(--ink);padding:26px 14px;text-align:center}
.stat b{display:block;unicode-bidi:isolate;direction:ltr;font-size:clamp(24px,3.5vw,31px);font-weight:700;line-height:1.15;color:var(--gold)}
.stat small{display:block;margin-top:9px;font-size:14px;font-weight:400;color:var(--muted);line-height:1.6}
.svc{grid-template-columns:repeat(auto-fit,minmax(228px,1fr))}
.svc div{display:flex;align-items:center;gap:11px;background:var(--ink);padding:18px 16px;font-size:15.5px;font-weight:400}
.svc div::before{content:"";flex:none;width:6px;height:6px;background:var(--gold);transform:rotate(45deg)}
.gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}
.gal figure{position:relative}
.gal .del{position:absolute;top:6px;inset-inline-end:6px;z-index:2;border:1px solid #C9A227;background:rgba(11,18,32,.86);color:#E9C96A;font:600 12px/1 inherit;padding:7px 10px;border-radius:999px;cursor:pointer}
.gal .del:disabled{opacity:.5}
figure{position:relative;margin:0;aspect-ratio:4/3;border:1px solid var(--line);border-radius:8px;overflow:hidden;background:var(--card)}
figure img{display:block;width:100%;height:100%;object-fit:cover;transition:transform .5s ease}
figure:hover img{transform:scale(1.025)}
figure.vid iframe{display:block;width:100%;height:100%;border:0;background:#000}
figcaption{position:absolute;inset:auto 0 0 0;padding:30px 12px 11px;font-size:13.5px;font-weight:500;line-height:1.5;background:linear-gradient(transparent,rgba(6,11,20,.92))}
.contact{border:1px solid var(--line);border-radius:12px;background:linear-gradient(180deg,#101B2B,#0C1524);padding:clamp(30px,4.6vw,50px) 22px;text-align:center}
.contact h2{padding-top:0;margin:0 0 6px}
.contact h2::before{display:none}
.lead{margin:0 0 24px;color:var(--muted)}
.phones{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin:0 0 26px}
.phones a{display:inline-flex;align-items:center;gap:9px;padding:11px 18px;border:1px solid var(--line);border-radius:8px;text-decoration:none;font-weight:500;font-size:17px;color:var(--text)}
.phones .lbl{font-size:13.5px;font-weight:400;color:var(--muted)}
.phones a svg{width:18px;height:18px;flex:none;stroke:var(--gold)}
.phones a.wa svg{stroke:none;fill:var(--wa-tx)}
.phones a.wa{border-color:rgba(18,140,126,.45)}
.num{direction:ltr;font-variant-numeric:tabular-nums;letter-spacing:.02em}
.bar{position:fixed;inset:auto 0 0 0;display:none;gap:10px;padding:10px 14px calc(10px + env(safe-area-inset-bottom,0px));background:rgba(11,18,32,.95);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border-top:1px solid var(--line)}
.bar a{flex:1;display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:13px;border-radius:6px;border:1px solid transparent;font-weight:500;font-size:15px;text-decoration:none}
.bar a svg{width:17px;height:17px;flex:none}
.bar a.p{background:var(--gold);color:#0B1220}
.bar a.w{border-color:rgba(18,140,126,.7);color:var(--wa-tx)}
.bar a.w svg{fill:currentColor;stroke:none}
@media (max-width:719px){.bar{display:flex}body{padding-bottom:calc(78px + env(safe-area-inset-bottom,0px))}}
@media (max-width:560px){.gal{grid-template-columns:1fr 1fr;gap:10px}.logo{width:84px;height:84px}.btn{min-width:0;flex:1 1 140px}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}html{scroll-behavior:auto}}
`.trim();

const stats = (site.stats || []).map(s => `<div class="stat"><b>${esc(s.value)}</b><small>${esc(s.label)}</small></div>`).join('');
const services = (site.services || []).map(s => `<div>${esc(typeof s === 'string' ? s : s.name)}</div>`).join('');
const worksFromGallery = (gallery || []).map((w) => {
 const cap = esc(w.caption || '');
 const src = esc(w.src || '');
 if (w.type === 'video') return `<figure class="vid"><video controls playsinline preload="metadata" src="${src}"></video><figcaption>${cap}</figcaption></figure>`;
 return `<figure><img loading="lazy" src="${src}" width="640" height="480" alt="${cap}"><figcaption>${cap}</figcaption></figure>`;
}).join('');
const worksFromSite = (site.works || []).map(w => `<figure><img loading="lazy" src="${esc(w.image)}" width="640" height="480" alt="${esc(w.alt || w.caption || '')}"><figcaption>${esc(w.caption || w.alt || '')}</figcaption></figure>`).join('');
const works = worksFromGallery || worksFromSite;
const seo = site.seo || {};
const desc = esc(seo.description || site.tagline || '');
const ld = {
  '@context': 'https://schema.org', '@type': 'LocalBusiness',
  name: site.brand, description: seo.description || site.tagline,
  url: seo.url, image: (seo.url || '').replace(/\/$/, '') + (seo.og_image || '/og-image.jpg'),
  telephone: tel,
  address: { '@type': 'PostalAddress', streetAddress: site.address, addressCountry: 'EG' },
  areaServed: 'EG',
  hasOfferCatalog: { '@type': 'OfferCatalog', name: 'خدمات ' + site.brand, itemListElement: (site.services || []).map(s => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: typeof s === 'string' ? s : s.name } })) },
};

const html = `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(seo.title || site.brand)}</title>
<meta name="description" content="${desc}">
<meta name="theme-color" content="#0B1220">
<link rel="canonical" href="${esc(seo.url || '')}">
<link rel="icon" href="favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.brand)}">
<meta property="og:locale" content="ar_EG">
<meta property="og:title" content="${esc(seo.title || site.brand)}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${esc(seo.url || '')}">
<meta property="og:image" content="${esc((seo.url || '').replace(/\/$/, '') + (seo.og_image || '/og-image.jpg'))}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="هيكل معدني وهناجر من تنفيذ ${esc(site.brand)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(seo.title || site.brand)}">
<meta name="twitter:description" content="${desc}">
<meta name="twitter:image" content="${esc((seo.url || '').replace(/\/$/, '') + (seo.og_image || '/og-image.jpg'))}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${font.href}" rel="stylesheet">
<style>${CSS}</style></head><body>
<header class="hero"><div class="hero-inner">
${LOGO}
<div class="brand">${esc(site.brand)}</div>
<div><span class="badge">${esc(site.badge)}</span></div>
<h1>${esc(site.hero_title)}<span>${esc(site.hero_title_accent)}</span></h1>
<p class="tag">${esc(site.tagline)}</p>
<p class="addr">${ICON_PIN}<span>${esc(site.address)}</span></p>
<div class="btns"><a class="btn btn-primary" href="tel:${esc(tel)}">${ICON_PHONE}اتصل الآن</a><a class="btn btn-wa" href="${esc(waLink)}">${ICON_WA}واتساب</a></div>
</div></header>
<main>
<section aria-labelledby="why"><h2 id="why">${esc(site.why_title || 'لماذا الزين؟')}</h2><div class="grid stats">${stats}</div></section>
<section aria-labelledby="svc"><h2 id="svc">${esc(site.services_title || 'خدماتنا')}</h2><div class="grid svc">${services}</div></section>
<section aria-labelledby="works"><h2 id="works">${esc(site.works_title || 'أعمالنا')}</h2><div class="gal">${works}</div></section>
<script>(function(){function canDel(){return fetch("/api/session").then(function(r){return r.ok?r.json():null;}).then(function(s){return !!(s&&s.ok&&s.authed);}).catch(function(){return false;});}canDel().then(function(can){fetch("/api/gallery").then(function(r){return r.ok?r.json():null;}).then(function(d){if(!d||!d.items||!d.items.length)return;var g=document.querySelector(".gal");if(!g)return;d.items.slice().reverse().forEach(function(it){var f=document.createElement("figure");if(it.type==="video"&&it.youtubeId){f.className="vid";var ifr=document.createElement("iframe");ifr.src="https://www.youtube.com/embed/"+it.youtubeId;ifr.loading="lazy";ifr.allow="accelerometer;autoplay;clipboard-write;encrypted-media;picture-in-picture";ifr.allowFullscreen=true;f.appendChild(ifr);}else if(it.src){var im=document.createElement("img");im.loading="lazy";im.src=it.src;im.width=640;im.height=480;im.alt=it.caption||"";f.appendChild(im);}else{return;}var c=document.createElement("figcaption");c.textContent=it.caption||"";f.appendChild(c);if(can){var b=document.createElement("button");b.type="button";b.className="del";b.textContent="امسح";b.onclick=function(){if(!confirm("تمسح «"+(it.caption||"الصورة")+"»؟ مش هترجع تاني."))return;b.disabled=true;b.textContent="بيمسح...";fetch("/api/delete",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({id:it.id})}).then(function(r){return r.json();}).then(function(j){if(j&&j.ok){f.parentNode.removeChild(f);}else{b.disabled=false;b.textContent="امسح";alert("مش عارف أمسحها، جرب تاني.");}}).catch(function(){b.disabled=false;b.textContent="امسح";alert("مش عارف أمسحها، جرب تاني.");});};f.appendChild(b);}g.insertBefore(f,g.firstChild);});}).catch(function(){});});})();</script>
<section aria-labelledby="contact"><div class="contact"><h2 id="contact">${esc(site.contact_title || 'تواصل معنا')}</h2>
<p class="lead">${esc(site.contact_lead || '')}</p>
<div class="phones"><a href="tel:${esc(tel)}" aria-label="اتصال هاتفي">${ICON_PHONE}<span class="lbl">اتصال</span><span class="num">${esc(site.phone_display)}</span></a><a class="wa" href="${esc(waLink)}" aria-label="واتساب">${ICON_WA}<span class="lbl">واتساب</span><span class="num">${esc(site.phone_display)}</span></a></div>
<div class="btns"><a class="btn btn-primary" href="tel:${esc(tel)}">اتصال</a><a class="btn btn-wa" href="${esc(waLink)}">راسلنا على واتساب</a></div></div></section>
</main>
<nav class="bar" aria-label="تواصل سريع"><a class="p" href="tel:${esc(tel)}">${ICON_PHONE}اتصال</a><a class="w" href="${esc(waLink)}">${ICON_WA}واتساب</a></nav>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</body></html>`;

const dist = join(root, 'dist');
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
writeFileSync(join(dist, 'index.html'), html, 'utf8');

const ASSETS = ['favicon.ico', 'apple-touch-icon.png', 'og-image.jpg', 'robots.txt', 'sitemap.xml'];
for (const a of ASSETS) if (existsSync(join(root, a))) cpSync(join(root, a), join(dist, a));
for (const dir of ['admin', 'images', 'add']) if (existsSync(join(root, dir))) cpSync(join(root, dir), join(dist, dir), { recursive: true });
// الصور المرفوعة من لوحة التعديل بتتحفظ في images/uploads وتتنسخ تلقائيًا، وصور الأعمال القديمة في جذر الريبو
for (const w of site.works || []) {
  const p = String(w.image || '').replace(/^\//, '');
  if (p && existsSync(join(root, p)) && !existsSync(join(dist, p))) {
    mkdirSync(join(dist, p.split('/').slice(0, -1).join('/')), { recursive: true });
    cpSync(join(root, p), join(dist, p));
  }
}
if (existsSync(join(root, site.hero_image.replace(/^\//, '')))) {
  const p = site.hero_image.replace(/^\//, '');
  mkdirSync(join(dist, p.split('/').slice(0, -1).join('/')), { recursive: true });
  cpSync(join(root, p), join(dist, p));
}
const bytes = Buffer.byteLength(html, 'utf8');
console.log('built dist/index.html — ' + bytes + ' bytes, font=' + (process.env.FONT || site.font || 'ibm'));
