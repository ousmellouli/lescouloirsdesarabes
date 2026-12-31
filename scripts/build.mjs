// Build the static site into dist/ : node scripts/build.mjs
// - pre-renders the Arabic (/) and French (/fr/) pages with Playwright so that
//   crawlers and link previews see real content,
// - adds Open Graph / Twitter / hreflang / JSON-LD metadata,
// - generates the 1200x630 share images, favicon, manifest, sitemap, robots, _headers.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.config.json'), 'utf8'));
const SITE = cfg.url.replace(/\/$/, '');
const B = new URL(SITE).pathname.replace(/\/$/, ''); // base path, '' at a domain root
// --preview : flat, relative-link copy of the multi-page site in dist-preview/ (for a private preview, not for deploy)
const PREVIEW = process.argv.includes('--preview');
// Cloudflare Web Analytics (private stats, cookie-free); not in previews
const BEACON = cfg.cfBeacon && !PREVIEW ? `<script>(function(){try{if(localStorage.getItem('tlna_moi')==='1'||/[?&]moi(=1)?(&|$)/.test(location.search))return}catch(e){}var s=document.createElement('script');s.defer=1;s.src='https://static.cloudflareinsights.com/beacon.min.js';s.setAttribute('data-cf-beacon','{"token": "${cfg.cfBeacon}"}');document.head.appendChild(s)})()</script>\n` : '';
const MULTI = PREVIEW || !!cfg.multipage;
// "languages" in site.config.json: which language versions are published. ["ar","fr"] (default) = both;
// ["fr"] = French only: Arabic stays in the source, its addresses forward to the French pages, no language switch.
const LANGS_ON = cfg.languages || ['ar', 'fr'];
const AR_ON = LANGS_ON.includes('ar');
if (!AR_ON && !MULTI) throw new Error('French-only mode needs multipage');
const DIST = path.join(ROOT, PREVIEW ? 'dist-preview' : 'dist');
const R = PREVIEW ? '' : B + '/'; // prefix for site files (relative in preview)
// multi-page: one page per section. [id, slug]
const PAGES = [['home', ''], ['pekin', 'pekin-2026'], ['programme', 'programme'], ['medailles', 'resultats-pekin'], ['nosres', 'tous-nos-resultats-pekin'], ['engagements', 'engagements'], ['classement', 'classement'], ['cote', 'resultats'], ['tunisie25', 'championnats-tunisie-25m'], ['restn', 'resultats-tunisie-25m'], ['rectn', 'records-de-tunisie'], ['algerie25', 'championnat-algerie-25m'], ['tndz', 'tunisie-algerie-face-a-face'], ['calendrier', 'calendrier'], ['palmares', 'palmares'], ['records', 'records'],
  ['legendes', 'legendes'], ['finales', 'finales'], ['sources', 'sources'], ['contact', 'contact']];
const pagePath = (lg, slug) => PREVIEW
  ? (lg === 'ar' ? (slug ? slug + '.html' : 'accueil.html') : (slug ? 'fr-' + slug + '.html' : 'fr.html'))
  : (lg === 'ar' ? '/' : '/fr/') + (slug ? slug + '/' : '');
const PURL = { ar: {}, fr: {} };
for (const lg of ['ar', 'fr']) for (const [id, slug] of PAGES) PURL[lg][id] = PREVIEW ? pagePath(lg, slug) : B + pagePath(lg, slug);
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const write = (p, s) => { const f = path.join(DIST, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

// ---------- 1. app source -> head / body, with site hooks ----------
let app = read('src/app.html');
const results = JSON.parse(read('data/results.json'));
const must = (re, rep) => { if (!re.test(app)) throw new Error('pattern not found: ' + re); app = app.replace(re, rep); };
must(/const COTE_UPDATED = "[^"]*";/, `let COTE_UPDATED = ${JSON.stringify(results.updated || '')};`);
must(/const RESULTS = \[\];/, `let RESULTS = ${JSON.stringify(results.results || [])};`);
must(/const DEPECHES = \[\];/, `let DEPECHES = ${JSON.stringify(results.depeches || [])};`);
must(/let LANG='(?:fr|ar)';\s*try\{const s=localStorage\.getItem\('ca-lang'\);[^\n]*?catch\(e\)\{\}/, `let LANG=document.documentElement.getAttribute('data-lang')||'ar';`);
must(/<title>[^<]*<\/title>\s*/, '');
must(/<meta name="claude:viewport-fit-sides"[^>]*>\s*/, '');
must(/(<img class="logo-mark"[^>]*?src=")data:image\/svg\+xml;base64,[^"]+"/, `$1${R}logo-mark.svg"`);
must(/src="\/(nage-(?:fr|ar)\.svg)"/g, `src="${R}$1"`);
// fonts served from the site itself (16 Dec 2026): no third-party round trip, and the Latin faces used above the fold are preloaded,
// so the headings no longer switch font a split second after the page shows. Falls back to Google Fonts if the download fails.
{
  const gl = app.match(/<link rel="stylesheet" href="(https:\/\/fonts\.googleapis\.com\/css2\?[^"]+)">/);
  if (gl) try {
    const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
    const css = await (await fetch(gl[1].replace(/&amp;/g, '&'), { headers: { 'user-agent': UA } })).text();
    if (!/@font-face/.test(css)) throw new Error('no @font-face');
    fs.mkdirSync(path.join(DIST, 'assets/fonts'), { recursive: true });
    const files = new Map(); const pre = [];
    for (const u of new Set(css.match(/https:\/\/fonts\.gstatic\.com\/[^)]+\.woff2/g))) {
      const r = await fetch(u); if (!r.ok) throw new Error('font ' + r.status + ' ' + u);
      const name = u.split('/s/')[1].replace(/\//g, '-'); fs.writeFileSync(path.join(DIST, 'assets/fonts', name), Buffer.from(await r.arrayBuffer())); files.set(u, name);
    }
    const local = css.replace(/https:\/\/fonts\.gstatic\.com\/[^)]+\.woff2/g, u => `${R}assets/fonts/${files.get(u)}`);
    // Latin faces of Archivo (headings, text) and Newsreader (kickers, italic) are needed on every page
    for (const m of local.matchAll(/\/\* latin \*\/\s*@font-face\s*\{[^}]*font-family: '(Archivo|Newsreader)';[^}]*src: url\(([^)]+)\)/g)) if (!pre.includes(m[2])) pre.push(m[2]);
    fs.writeFileSync(path.join(DIST, 'assets/fonts.css'), local);
    app = app.replace(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\s*/, '').replace(gl[0],
      pre.map(h => `<link rel="preload" href="${h}" as="font" type="font/woff2" crossorigin>`).join('\n') + `\n<link rel="stylesheet" href="${R}assets/fonts.css">`);
    console.log('fonts: self-hosted', files.size, 'files, preloaded', pre.length);
  } catch (e) { console.warn('fonts: kept Google Fonts (' + e.message + ')'); }
}
const cut = app.indexOf('<header>');
let appHead = app.slice(0, cut); const appBody = app.slice(cut);

const LANGS = {
  fr: { title: 'La natation du monde arabe',
        desc: "Histoire, statistiques, records et grands noms des 22 pays arabes aux Championnats du monde de natation, de 1973 à aujourd'hui.",
        locale: 'fr_FR', og: '/partage-accueil-v2.jpg', path: '/fr/' },
  ar: { path: '/', title: 'السباحة العربية — السبّاحون العرب في بطولات العالم للسباحة',
        desc: 'تاريخ وإحصائيات وأرقام قياسية وأبرز أسماء الدول العربية الـ22 في بطولات العالم للسباحة (50م و25م). المسجلون والنتائج المباشرة من بكين 2026 (1–6 ديسمبر).',
        locale: 'ar_AR', og: '/og-ar.png' }
};
const strip = s => String(s).replace(/<[^>]+>/g, '').replace(/[ \t\r\n]+/g, ' ').trim();
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function head(lg, pg) {
  const L0 = LANGS[lg];
  const L = pg ? { ...L0, title: pg.title, desc: pg.desc || L0.desc, path: pg.path, og: pg.og || L0.og, ogType: pg.ogType, v: pg.v } : L0, url = SITE + L.path;
  const alt = pg ? pg.alt : { ar: SITE + '/', fr: SITE + '/fr/' };
  const ld = [{ '@context': 'https://schema.org', '@type': 'WebSite', name: lg === 'ar' ? 'السباحة العربية' : 'Toute la Natation Arabe', url, inLanguage: lg, description: L.desc },
    { '@context': 'https://schema.org', '@type': 'SportsEvent', name: 'World Aquatics Swimming Championships (25m) Beijing 2026', sport: 'Swimming',
      startDate: '2026-12-01', endDate: '2026-12-06', eventStatus: 'https://schema.org/EventScheduled',
      location: { '@type': 'Place', name: 'Beijing', address: { '@type': 'PostalAddress', addressLocality: 'Beijing', addressCountry: 'CN' } },
      organizer: { '@type': 'Organization', name: 'World Aquatics', url: 'https://www.worldaquatics.com' } }];
  return `<meta charset="utf-8">
${new URL(SITE).protocol==='https:'?`<script>if(location.protocol==='http:'&&location.hostname!=='localhost'&&location.hostname!=='127.0.0.1')location.replace('https:'+location.href.slice(5));</script>\n`:''}<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(L.title)}</title>
<meta name="description" content="${esc(L.desc)}">
<link rel="canonical" href="${url}">
${AR_ON ? `<link rel="alternate" hreflang="ar" href="${alt.ar}">
<link rel="alternate" hreflang="fr" href="${alt.fr}">
<link rel="alternate" hreflang="x-default" href="${alt.ar}">` : `<link rel="alternate" hreflang="fr" href="${alt.fr}">
<link rel="alternate" hreflang="x-default" href="${alt.fr}">`}
<meta name="theme-color" content="#00569C">
<link rel="icon" href="${R}favicon.svg" type="image/svg+xml">
<link rel="icon" href="${R}favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="${R}apple-touch-icon.png">
<link rel="manifest" href="${R}manifest.webmanifest">
<meta name="apple-mobile-web-app-title" content="Sibeha">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta property="og:type" content="${L.ogType || 'website'}">
<meta property="og:site_name" content="Toute la Natation Arabe">
<meta property="og:title" content="${esc(L.title)}">
<meta property="og:description" content="${esc(L.desc)}">
<meta property="og:url" content="${url}${L.v ? '?v=' + L.v : ''}">
<meta property="og:locale" content="${L.locale}">
${AR_ON ? `<meta property="og:locale:alternate" content="${lg === 'ar' ? 'fr_FR' : 'ar_AR'}">\n` : ''}<meta property="og:image" content="${SITE}${L.og}${L.v ? '?v=' + L.v : ''}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(L.ogAlt || L.title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(L.title)}">
<meta name="twitter:description" content="${esc(L.desc)}">
<meta name="twitter:image" content="${SITE}${L.og}">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
`;
}
const page = (lg, body, extraHead = '', pg = null) =>
  `<!doctype html>\n<html lang="${lg}" dir="${lg === 'ar' ? 'rtl' : 'ltr'}" data-lang="${lg}"${pg ? ` data-page="${pg.id}"` : ''}>\n<head>\n${head(lg, pg)}${appHead}${extraHead}${AR_ON ? '' : '<style>.lang{display:none!important}</style>\n'}${BEACON}</head>\n<body>\n${body}\n</body>\n</html>\n`;

// ---------- 2. static assets ----------
const v = Date.now().toString(36);
fs.mkdirSync(path.join(DIST, 'assets'), { recursive: true });
// 20 Dec 2026: the app's 220 KB stylesheet is a cached file (assets/app.css) instead of being inlined in every page, so moving
// from one page to another does not re-download it and the browser can reuse it: the masthead and the menu paint sooner.
{ const m = appHead.match(/<style>([\s\S]*?)<\/style>/); if (m) { fs.writeFileSync(path.join(DIST, 'assets/app.css'), m[1]);
  appHead = appHead.replace(m[0], () => `<link rel="stylesheet" href="${R}assets/app.css?v=${v}">`); } }
fs.copyFileSync(path.join(ROOT, 'src/site.css'), path.join(DIST, 'assets/site.css'));
fs.copyFileSync(path.join(ROOT, 'src/site.js'), path.join(DIST, 'assets/site.js'));
fs.mkdirSync(path.join(DIST, 'data'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'data/results.json'), path.join(DIST, 'data/results.json'));
fs.copyFileSync(path.join(ROOT, 'data/entries.json'), path.join(DIST, 'data/entries.json'));
fs.copyFileSync(path.join(ROOT, 'data/heats.json'), path.join(DIST, 'data/heats.json'));
fs.copyFileSync(path.join(ROOT, 'data/records.json'), path.join(DIST, 'data/records.json'));
fs.cpSync(path.join(ROOT, 'public'), DIST, { recursive: true });

// ---------- 3. pre-render with Playwright ----------
const tmp = path.join(ROOT, '.prerender');
fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(path.join(tmp, 'fr'), { recursive: true });
fs.writeFileSync(path.join(tmp, 'index.html'), page('ar', appBody));
fs.writeFileSync(path.join(tmp, 'fr/index.html'), page('fr', appBody));
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(tmp, p);
  if (!f.startsWith(tmp) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); fs.createReadStream(f).pipe(res);
}).listen(0);
const port = server.address().port;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const pg = await ctx.newPage();
const errors = [];
pg.on('pageerror', e => errors.push(e.message));
for (const lg of LANGS_ON.includes('fr') ? (AR_ON ? ['ar', 'fr'] : ['fr']) : ['ar']) {
  await pg.goto(`http://127.0.0.1:${port}${LANGS[lg].path}`, { waitUntil: 'networkidle' });
  await pg.waitForFunction(() => document.querySelectorAll('#t-med tbody tr').length > 0);
  const body = await pg.evaluate(() => document.body.innerHTML);
  const siteCfg = { url: SITE, base: B, root: R };
  if (MULTI) siteCfg.pages = { order: PAGES.map(p => p[0]), url: AR_ON ? PURL : { fr: PURL.fr, ar: PURL.fr } };
  // 14 Dec 2026: anti-flash. The baked HTML still holds the old masthead (Pékin countdown), menu and home layout that site.js rebuilds;
  // ca-boot hides only those blocks until site.js has run (removed at the end of its boot, or after 4 s as a safety net).
  const tnEnd = await pg.evaluate(() => typeof TN25_DAYS !== 'undefined' && TN25_DAYS.length ? TN25_DAYS[TN25_DAYS.length - 1].d : '');
  const boot = `(function(){var h=document.documentElement;h.classList.add('ca-boot');${tnEnd ? `try{if(new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Tunis'}).format(new Date())<='${tnEnd}')h.classList.add('ca-boot-tn')}catch(e){}` : ''}setTimeout(function(){if(!h.classList.contains('ca-g'))h.classList.remove('ca-boot')},4000)})()`;
  const site = `<script>${boot}</script>\n<link rel="preload" href="${R}assets/site.js?v=${v}" as="script">\n<link rel="stylesheet" href="${R}assets/site.css?v=${v}">\n<script>window.CA_SITE=${JSON.stringify(siteCfg)}</script>\n`;
  let full = body.replace(/<\/script>\s*$/, '</script>') + `\n<script src="${R}assets/site.js?v=${v}" defer></script>`;
  full = full.replace(/ src="photos\//g, ` src="${R}photos/`);
  full = full.replace(/ href="docs\//g, ` href="${R}docs/`); // documents (PDF) live at the site root
  full = full.replace(/ srcset="([^"]*)"/g, (m, v) => ` srcset="${v.replace(/(^|, )photos\//g, `$1${R}photos/`)}"`); // static photos baked into the page resolve from the site root
  if (!MULTI) { write(LANGS[lg].path + 'index.html', page(lg, full, site)); continue; }
  // section links point to their own page
  full = full.replace(/href="#(pekin|programme|medailles|nosres|engagements|classement|cote|tunisie25|restn|rectn|algerie25|tndz|calendrier|palmares|nations|records|legendes|finales|sources|contact)"/g, (m, id) => `href="${PURL[lg][id]}" data-pg="${id}"`);
  const info = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('section.page')].map(s => [s.id, {
    nav: (document.querySelector(`nav.sections a[href="#${s.id}"]`) || {}).textContent || '',
    h2: (s.querySelector('h2') || {}).textContent || '', lead: (s.querySelector('.standfirst') || {}).textContent || '' }])));
  info.contact = lg === 'ar' ? { nav: 'اتصل بنا', h2: 'اقترح تصحيحاً', lead: '' } : { nav: 'Contact', h2: 'Proposer une correction', lead: '' };
  const brand = lg === 'ar' ? 'السباحة العربية' : 'Toute la Natation Arabe';
  for (const [id, slug] of PAGES) {
    const I = info[id], ppath = pagePath(lg, slug);
    const pgm = { id, path: PREVIEW ? LANGS[lg].path : ppath,
      title: id === 'home' ? LANGS[lg].title : `${(I.h2 || I.nav).trim()} — ${brand}`,
      desc: id === 'home' ? '' : (I.lead || '').trim().slice(0, 300),
      alt: { ar: SITE + pagePath('ar', slug), fr: SITE + pagePath('fr', slug) } };
    if (PREVIEW) pgm.alt = { ar: SITE + '/', fr: SITE + '/fr/' };
    if (!AR_ON) pgm.alt = { ar: SITE + pagePath('fr', slug), fr: SITE + pagePath('fr', slug) };
    write(PREVIEW ? ppath : ppath + 'index.html', page(lg, full, site, pgm));
    // French only: the French home also answers at the site root (canonical /fr/), with no redirect
    if (!AR_ON && id === 'home') write(PREVIEW ? 'accueil.html' : 'index.html', page(lg, full, site, pgm));
    // each dépêche gets its own share address (Résultats page, opened on the dépêche, with its own Facebook preview)
    if (id === 'cote' && lg === 'fr' && !PREVIEW) for (const d of (results.depeches || []).filter(d => d.slug)) {
      const c = d.fr, sp = ppath + d.slug + '/';
      write(sp + 'index.html', page(lg, full.replace('<body', '<body'), site, { ...pgm, path: sp,
        title: strip(c.t), desc: strip(c.lead).slice(0, 300), og: `/partage/${d.slug}.jpg`, ogType: 'article', v: d.shareV }));
    }
  }
}
if (errors.length) { console.error('page errors during pre-render:', errors); process.exitCode = 1; }

// ---------- 4. share images (1200x630), favicons ----------
const OGSW = fs.readFileSync(path.join(ROOT, 'scripts/assets/og-swimmer.svg'), 'utf8').replace('<svg ', '<svg class="sw" ');
const ogHTML = lg => `<!doctype html><html lang="${lg}" dir="${lg === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75..100,400..900&family=Newsreader:ital,opsz,wght@1,6..72,600&family=Noto+Kufi+Arabic:wght@700;900&display=swap">
<style>*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:#00569C;color:#fff;font-family:Archivo,"Noto Kufi Arabic",sans-serif;position:relative;overflow:hidden}
.lanes{position:absolute;inset:0;background:repeating-linear-gradient(180deg,transparent 0 88px,rgba(255,255,255,.14) 88px 92px)}
.in{position:absolute;inset:56px 64px;display:flex;flex-direction:column}
.kick{font:italic 600 34px Newsreader,serif;opacity:.95}
h1{font-weight:900;font-stretch:78%;font-size:${lg === 'ar' ? 104 : 112}px;line-height:${lg === 'ar' ? 1.15 : .88};letter-spacing:-.02em;margin-top:18px}
[dir=rtl] h1,[dir=rtl] .kick,[dir=rtl] .box{font-family:"Noto Kufi Arabic",sans-serif;font-style:normal}
.box{margin-top:auto;display:flex;gap:0;align-items:stretch}
.y{background:#FFE500;color:#0E1A24;padding:18px 26px;font-weight:900;font-size:44px;font-stretch:80%}
.n{background:#003254;padding:18px 26px;font-size:30px;font-weight:700;display:flex;align-items:center}
.sw{position:absolute;top:150px;width:640px;height:auto}[dir=ltr] .sw{right:-40px}[dir=rtl] .sw{left:-40px}
.in{z-index:1}[dir=ltr] .in{right:560px}[dir=rtl] .in{left:560px}.box{flex-direction:column;align-items:flex-start}.box .n{font-size:26px}
</style></head><body><div class="lanes"></div>${OGSW}<div class="in">
<div class="kick">${lg === 'ar' ? 'الدليل الشامل' : 'Le Guide Complet'}</div>
<h1>${lg === 'ar' ? 'السباحة العربية' : 'La natation du monde arabe'}</h1>
<div class="box"><div class="y">${lg === 'ar' ? 'بكين 2026' : 'Pékin 2026'}</div><div class="n">${lg === 'ar' ? '1–6 ديسمبر · الحوض القصير 25م' : '1–6 décembre · petit bassin 25 m'}</div></div>
</div></body></html>`;
// French share image: public/partage-accueil-v2.jpg (use a new file name when it changes, chat apps cache the old one)
for (const lg of ['ar']) {
  const p2 = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await p2.setContent(ogHTML(lg), { waitUntil: 'networkidle' });
  await p2.evaluate(() => document.fonts.ready);
  await p2.screenshot({ path: path.join(DIST, `og-${lg}.png`) });
  await p2.close();
}
// share cards keep the map-only mark (the header logo with the swimmer has a header-blue outline)
const LOGO = fs.readFileSync(path.join(ROOT, 'scripts/assets/logo-map-only.svg'), 'utf8');
for (const d of (results.depeches || []).filter(d => d.slug && d.img)) {
  const c = d.fr, img = 'data:image/webp;base64,' + fs.readFileSync(path.join(ROOT, 'public/photos', (d.share && d.share.img) || d.img)).toString('base64');
  // duo layout (share.duo): two stacked photos on the right, each with a name/time label
  const du = d.share && d.share.duo;
  const lb = x => `<div class="dl" style="${x.at}">${esc(x.name)} · <b>${esc(x.time)}</b></div>`;
  const duoHTML = du ? `<style>.ph{width:560px;height:340px;background-position:${du.pos1 || '65% 30%'}}.fade{display:none}.ph2{position:absolute;right:0;top:346px;width:560px;height:284px;background:url(data:image/webp;base64,${fs.readFileSync(path.join(ROOT, 'public/photos', du.img)).toString('base64')}) ${du.pos2 || '70% 45%'}/cover}
.fl{position:absolute;right:0;top:340px;width:560px;height:6px;background:#FFE500}.fd{position:absolute;left:640px;top:0;width:120px;height:630px;background:linear-gradient(90deg,#003254,rgba(0,50,84,0))}
.dl{position:absolute;right:20px;background:#003254;color:#fff;font:800 15px Archivo;letter-spacing:.06em;text-transform:uppercase;padding:6px 10px}.dl b{color:#FFE500}</style>
<div class="fl"></div><div class="ph2"></div>${du.nofade ? '' : '<div class="fd"></div>'}${lb({ ...du.l1, at: 'top:296px' })}${lb({ ...du.l2, at: 'top:360px' })}` : '';
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75..100,400..900&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,600&display=swap">
<style>*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:#003254;color:#fff;font-family:Archivo,sans-serif;position:relative;overflow:hidden}
.ph{position:absolute;top:0;right:0;width:700px;height:630px;background:url(${img}) ${d.imgPos || '40% center'}/cover}
.fade{position:absolute;top:0;right:0;width:700px;height:630px;background:linear-gradient(90deg,#003254 0,rgba(0,50,84,.55) 22%,rgba(0,50,84,0) 48%)}
.in{position:absolute;left:56px;top:48px;bottom:44px;width:590px;display:flex;flex-direction:column}
.k{display:flex;gap:12px;align-items:center;font:800 20px Archivo;letter-spacing:.08em;text-transform:uppercase}
.k .t{background:#E30613;padding:5px 12px}.k .w{opacity:.85}
h1{font:500 56px/1.05 Newsreader,serif;margin-top:22px;letter-spacing:-.01em}
.lead{font-size:23px;line-height:1.35;margin-top:18px;opacity:.92;font-stretch:90%}
.cta{margin-top:auto;display:flex;align-items:stretch}
.cta .y{background:#FFE500;color:#0E1A24;font:900 28px Archivo;font-stretch:82%;padding:14px 22px;display:flex;align-items:center;gap:10px}
.brand{position:absolute;right:28px;bottom:26px;display:flex;align-items:center;gap:12px;background:rgba(0,50,84,.82);padding:10px 16px;font:800 20px Archivo;font-stretch:85%}
.brand svg{width:64px;height:auto}
</style></head><body><div class="ph"></div><div class="fade"></div><div class="in">
<div class="k"><span class="t">${esc(d.tag || 'Dépêche')}</span><span class="w">${esc(strip(d.share && d.share.kicker || 'Pékin 2026'))}</span></div>
<h1>${esc(strip(d.share && d.share.t || c.t))}</h1>
${d.share && d.share.lead ? `<p class="lead">${esc(strip(d.share.lead))}</p>` : ''}
<div class="cta"><div class="y">Lire la suite sur sibeha.com →</div></div>
</div>${duoHTML}${d.share && d.share.cr ? `<div style="position:absolute;right:12px;top:10px;font:600 13px Archivo;background:rgba(0,0,0,.55);padding:4px 8px">${esc(d.share.cr)}</div>` : ''}<div class="brand"${du ? ' style="left:490px;right:auto;bottom:46px;width:150px;padding:0;background:none;font-size:16px;line-height:1.1;gap:8px"' : ''}>${LOGO}<span>La natation du monde arabe</span></div></body></html>`;
  // split layout (share.split): photo on the left, narrow navy panel on the right with a round inset photo and a big figure
  const sp = d.share && d.share.split;
  const htmlSplit = sp && `<!doctype html><html lang="fr"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75..100,400..900&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,600&display=swap">
<style>*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:#003254;color:#fff;font-family:Archivo,sans-serif;position:relative;overflow:hidden}
.ph{position:absolute;top:0;left:0;width:820px;height:630px;background:url(${img}) ${d.imgPos || '40% center'}/cover}
.fade{position:absolute;top:0;left:640px;width:180px;height:630px;background:linear-gradient(90deg,rgba(0,50,84,0),#003254)}
.in{position:absolute;left:820px;right:36px;top:44px;bottom:40px;display:flex;flex-direction:column}
.k{display:flex;gap:10px;align-items:center;font:800 17px Archivo;letter-spacing:.08em;text-transform:uppercase}.k .t{background:#E30613;padding:5px 10px}.k .w{opacity:.9}
.ark{display:flex;gap:16px;align-items:center;margin-top:26px}
.ark .c{width:118px;height:118px;border-radius:50%;border:5px solid #FFE500;background:url(data:image/webp;base64,${fs.readFileSync(path.join(ROOT, 'public/photos', sp.img)).toString('base64')}) ${sp.pos || '50% 25%'}/cover;flex:none}
.ark .big{font:900 84px/0.9 Archivo;font-stretch:78%;color:#FFE500}
.s{font:700 19px/1.3 Archivo;margin-top:14px}
h1{font:500 31px/1.12 Newsreader,serif;margin-top:20px}
.foot{margin-top:auto;display:flex;flex-direction:column;gap:14px;align-items:flex-start}
.y{background:#FFE500;color:#0E1A24;font:900 22px Archivo;font-stretch:82%;padding:11px 16px}
.brand{display:flex;align-items:center;gap:10px;font:800 16px Archivo;font-stretch:85%}.brand svg{width:48px;height:auto}
</style></head><body><div class="ph"></div><div class="fade"></div><div class="in">
<div class="k"><span class="t">${esc(d.tag || 'Dépêche')}</span><span class="w">${esc(strip(d.share.kicker || ''))}</span></div>
<div class="ark"><div class="c"></div><div class="big">${sp.big}</div></div>
<div class="s">${sp.line}</div>
<h1>${esc(strip(sp.t))}</h1>
<div class="foot"><div class="y">Lire la suite sur sibeha.com →</div><div class="brand">${LOGO}<span>La natation du monde arabe</span></div></div>
</div></body></html>`;
  const p4 = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await p4.setContent(htmlSplit || html, { waitUntil: 'networkidle' });
  await p4.evaluate(() => document.fonts.ready);
  fs.mkdirSync(path.join(DIST, 'partage'), { recursive: true });
  await p4.screenshot({ path: path.join(DIST, `partage/${d.slug}.jpg`), type: 'jpeg', quality: 88 });
  await p4.close();
}
const favSmall = fs.readFileSync(path.join(DIST, 'favicon.svg'), 'utf8');
const favApp = fs.readFileSync(path.join(ROOT, 'scripts/assets/icon-app.svg'), 'utf8');
for (const [name, s] of [['favicon-32.png', 32], ['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512]]) {
  const fav = s <= 48 ? favSmall : favApp;
  const p3 = await browser.newPage({ viewport: { width: s, height: s } });
  await p3.setContent(`<style>*{margin:0}svg{width:${s}px;height:${s}px;display:block}</style>${fav}`);
  await p3.screenshot({ path: path.join(DIST, name), omitBackground: true });
  await p3.close();
}
// ---------- 4b. first paint (16 Dec 2026) ----------
// site.js rebuilds the masthead, the menu, the phone tab bar, the home « À la une » and the Pékin dossier strip once the whole
// (1.9 MB) page is parsed, so they used to pop in a split second late. Each page now carries a still copy (« ghost ») of that
// finished chrome, shown from the first paint while ca-boot is on; site.js removes the ghosts in the same frame as it builds the real ones.
if (MULTI && !PREVIEW) {
  const gsrv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (B && p.startsWith(B)) p = p.slice(B.length) || '/'; if (p.endsWith('/')) p += 'index.html';
    const f = path.join(DIST, p);
    if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    const ty = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }[path.extname(f)] || 'application/octet-stream';
    res.writeHead(200, { 'content-type': ty }); fs.createReadStream(f).pipe(res);
  }).listen(0);
  const gport = gsrv.address().port;
  const gctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await gctx.route(u => new URL(u).hostname !== '127.0.0.1' && !/fonts\.(googleapis|gstatic)\.com$/.test(new URL(u).hostname), r => r.abort());
  const gp = await gctx.newPage();
  const files = [];
  const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (e.name === 'index.html') files.push(f); } };
  walk(DIST);
  let nGhost = 0;
  for (const f of files) {
    let html = fs.readFileSync(f, 'utf8');
    if (!/<html[^>]* data-page="/.test(html) || !html.includes('ca-boot')) continue;
    const rel = '/' + path.relative(DIST, path.dirname(f)).split(path.sep).join('/');
    await gp.goto(`http://127.0.0.1:${gport}${B}${rel === '/' ? '/' : rel + '/'}`, { waitUntil: 'load' });
    await gp.waitForFunction(() => !document.documentElement.classList.contains('ca-boot'), null, { timeout: 15000 });
    const g = await gp.evaluate(() => {
      const PG = document.documentElement.dataset.page, $ = s => document.querySelector(s);
      const ghost = (el, keepIds) => { if (!el) return ''; const c = el.cloneNode(true); c.classList.add('ca-ghost'); c.setAttribute('aria-hidden', 'true');
        // ids the page script looks up while the ghost is still there (language buttons, old Pékin countdown) are dropped; the others style it
        c.querySelectorAll('img').forEach(i => { i.removeAttribute('loading'); i.setAttribute('decoding', 'sync'); });
        if (!keepIds) c.querySelectorAll('#btn-fr, #btn-ar, #countdown').forEach(x => x.removeAttribute('id'));
        return c.outerHTML; };
      // FTN « Live » block: keep the dates so the page can fix « Bientôt / Live · Jour n » before the first paint
      const tn = $('header .mx-tn');
      if (tn && typeof TN25_DAYS !== 'undefined') { tn.dataset.days = TN25_DAYS.map(d => d.d).join(' '); const dd = tn.querySelector('.mx-tn-d'); if (dd) tn.dataset.base = dd.textContent.split(' · ')[0]; }
      const hd = $('body > header'), hdc = hd && hd.cloneNode(true);
      if (hdc) { const o = hd.querySelectorAll('.brand-wm'); hdc.querySelectorAll('.brand-wm').forEach((w, i) => { if (getComputedStyle(o[i]).display === 'none') w.remove(); }); } // e.g. the Arabic wordmark on French pages
      const head = ghost(hdc), une = PG === 'home' ? ghost($('main > .ap-une')) : '', toc = PG === 'home' ? ghost($('main > .ca-toc')) : '';
      const dosEl = $(`#${PG} > .wrap > .ap-dos`); let dos = '';
      if (dosEl) { dos = ghost(dosEl); const nx = dosEl.nextElementSibling; if (nx && nx.matches('.rp-tz')) dos += ghost(nx); }
      const tabs = $('#ca-tabs'); const st = tabs && tabs.querySelector('#ca-inst-strip');
      // pictures of that chrome seen at first sight: preloaded so they show with it (not a beat later)
      const pics = new Set();
      for (const el of document.querySelectorAll('body > header *, main > .ap-une *, main > .ap-une, .ap-dos *')) {
        const r = el.getBoundingClientRect(); if (!r.width || !r.height || r.top > 900) continue;
        if (el.tagName === 'IMG' && el.currentSrc && !el.currentSrc.startsWith('data:')) pics.add(new URL(el.currentSrc).pathname);
        const bg = [null, '::before', '::after'].map(x => getComputedStyle(el, x).backgroundImage).join(' '); for (const m of bg.matchAll(/url\("?([^")]+)"?\)/g)) if (!m[1].startsWith('data:')) pics.add(new URL(m[1], location.href).pathname);
      }
      return { PG, head, une, toc, dos, pics: [...pics], fixed: ghost(tabs, true) + ghost($('#ca-fab'), true), strip: !!st };
    });
    if (!g.head) continue;
    // still copy of the masthead + fixed bars, then a tiny script: live countdown, FTN day, install strip (dismissed / installed app)
    const fix = `<script>(function(){var d=document,h=d.documentElement,g=d.querySelector('header.ca-ghost');if(!g)return;h.classList.add('ca-apres','ca-g');
var P=function(n){return(n<10?'0':'')+n},fl=g.querySelector('.mx-bud');if(fl){var r=Math.max(0,Date.parse(fl.getAttribute('data-d1')+'T00:00:00+02:00')-Date.now())/1e3|0,v={d:''+(r/86400|0),h:P((r%86400)/3600|0),m:P((r%3600)/60|0),s:P(r%60)};[].forEach.call(fl.querySelectorAll('[data-mx-u]'),function(e){e.textContent=v[e.getAttribute('data-mx-u')]});var j=fl.querySelector('.mx-j');if(j){var td='';try{td=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Tunis'}).format(new Date())}catch(e){}if(td)j.textContent='J\u00a0-\u00a0'+Math.max(0,Math.round((Date.parse(fl.getAttribute('data-d1'))-Date.parse(td))/864e5))}}
var tn=g.querySelector('.mx-tn[data-days]');if(tn){var t='';try{t=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Tunis'}).format(new Date())}catch(e){}var D=tn.getAttribute('data-days').split(' ');if(t&&t>D[D.length-1])tn.parentNode.removeChild(tn);else if(t){var i=D.indexOf(t),b=tn.querySelector('.mx-live b'),x=tn.querySelector('.mx-tn-d');tn.classList.toggle('on',i>=0);if(b)b.textContent=i>=0?'Live':'Bientôt';if(x)x.textContent=tn.getAttribute('data-base')+(i>=0?' · Jour '+(i+1)+'/'+D.length:'')}}
var s=d.querySelector('#ca-tabs.ca-ghost #ca-inst-strip'),no=false;try{no=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true||+localStorage.getItem('ca-inst-x')>Date.now()}catch(e){}if(s&&no)s.parentNode.removeChild(s);else if(s)h.classList.add('ca-inst-on')})()</script>`;
    const sj = html.indexOf('<link rel="preload" href="' + R + 'assets/site.js');
    if (sj > 0 && g.pics.length) html = html.slice(0, sj) + g.pics.map(u => `<link rel="preload" href="${u}" as="image">\n`).join('') + html.slice(sj);
    const hi = html.search(/<body>\s*<header>/); if (hi < 0) { console.warn('ghost: no <header> in', f); continue; }
    html = html.slice(0, hi + 6) + '\n' + g.head + '\n' + g.fixed + '\n' + fix + html.slice(hi + 6);
    if (g.une || g.toc) {
      const mi = html.indexOf('<main>\n'), si = html.indexOf('<section class="page"', mi);
      if (mi > 0 && si > 0) html = html.slice(0, mi + 7) + g.une + '\n' + html.slice(mi + 7, si) + g.toc + '\n' + html.slice(si);
    }
    if (g.dos) {
      const pi = html.indexOf(`<section class="page" id="${g.PG}"><div class="wrap">`), ri = html.indexOf('<div class="runhead">', pi), re = html.indexOf('</div>', ri);
      if (pi > 0 && ri > 0 && re > 0 && html.slice(pi, ri).indexOf('<section', 10) < 0) html = html.slice(0, re + 6) + g.dos + html.slice(re + 6);
    }
    // every page carries all the sections (1.9 MB) and only shows its own: put its own section first in <main>, so the browser
    // reaches it (and paints it) right after the masthead instead of after ~700 KB of hidden sections
    if (g.PG !== 'home') {
      const a = html.indexOf(`<section class="page" id="${g.PG}">`), m0 = html.indexOf('<section class="page"', html.indexOf('<main>'));
      if (a > m0 && m0 > 0) {
        let e = html.indexOf('<section class="page"', a + 10); const mEnd = html.indexOf('</main>', a); if (e < 0 || (mEnd > 0 && mEnd < e)) e = mEnd;
        const sec = html.slice(a, e);
        if (e > a && /<\/section>\s*$/.test(sec)) html = html.slice(0, m0) + sec + html.slice(m0, a) + html.slice(e);
      }
    }
    fs.writeFileSync(f, html); nGhost++;
  }
  await gctx.close(); gsrv.close();
  console.log('first-paint ghosts in', nGhost, 'pages');
}
await browser.close(); server.close();
fs.rmSync(tmp, { recursive: true, force: true });

// French only: each Arabic page address forwards to its French page (query and #hash kept)
const fwd = (to, title) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${esc(title)}</title><link rel="canonical" href="${SITE}${to.slice(B.length)}"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${to}"><script>location.replace(${JSON.stringify(to)}+location.search+location.hash)</script></head><body><a href="${to}">${esc(title)}</a></body></html>\n`;
if (!AR_ON && !PREVIEW) {
  for (const [id, slug] of PAGES) if (slug) write(pagePath('ar', slug) + 'index.html', fwd(B + pagePath('fr', slug), 'Toute la Natation Arabe'));
  write('ar/index.html', fwd(B + '/fr/', 'Toute la Natation Arabe'));
} else
// old Arabic address /ar/ now lives at the root
write('ar/index.html', `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>السباحة العربية</title><link rel="canonical" href="${SITE}/"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${B}/"><script>location.replace(${JSON.stringify(B + '/')}+location.search+location.hash)</script></head><body><a href="${B}/">السباحة العربية</a></body></html>\n`);

// ---------- 5. manifest, sitemap, robots, headers, 404 ----------
// installable app (PWA, 9 Dec 2026): « Installer l'app » in the phone bar, no App Store
write('manifest.webmanifest', JSON.stringify({ id: B + '/fr/', name: 'Sibeha · La natation du monde arabe', short_name: 'Sibeha',
  description: 'La natation du monde arabe : résultats, records, palmarès et articles.',
  start_url: B + (AR_ON ? '/' : '/fr/') , scope: B + '/', display: 'standalone', orientation: 'portrait', dir: AR_ON ? 'rtl' : 'ltr',
  background_color: '#003254', theme_color: '#00569C', lang: AR_ON ? 'ar' : 'fr', categories: ['sports', 'news'],
  icons: [{ src: B + '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' }, { src: B + '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: B + '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' }, { src: B + '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }, null, 1));
// service worker: always the network first (fresh results), the last copy only when offline
write('sw.js', `/* sibeha.com app: network first, cached copy only when offline (${new Date().toISOString()}) */
const C='sibeha-v1', HOME='${B}/fr/';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.add(HOME)).catch(()=>{})); self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{const r=e.request; if(r.method!=='GET'||new URL(r.url).origin!==location.origin) return;
  e.respondWith(fetch(r).then(res=>{if(res.ok&&(r.mode==='navigate'||/\\/assets\\//.test(r.url))){const cp=res.clone(); caches.open(C).then(c=>c.put(r,cp));} return res;})
    .catch(()=>caches.match(r,{ignoreSearch:r.mode==='navigate'}).then(m=>m||(r.mode==='navigate'?caches.match(HOME):Response.error()))));});
`);
const today = new Date().toISOString().slice(0, 10);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${(MULTI && !PREVIEW ? PAGES.map(p => p[1]) : ['']).flatMap(sl => (AR_ON ? ['ar', 'fr'] : ['fr']).map(lg => `<url><loc>${SITE}${pagePath(lg, sl)}</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq>${AR_ON ? `
<xhtml:link rel="alternate" hreflang="ar" href="${SITE}${pagePath('ar', sl)}"/><xhtml:link rel="alternate" hreflang="fr" href="${SITE}${pagePath('fr', sl)}"/>` : ''}</url>`)).join('\n')}
</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /entretien/\nDisallow: /prive/\nSitemap: ${SITE}/sitemap.xml\n`);
write('_headers', `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
${B}/assets/*
  Cache-Control: public, max-age=31536000, immutable
${B}/data/*
  Cache-Control: no-cache
  Access-Control-Allow-Origin: *
/*.png
  Cache-Control: public, max-age=86400
`);
write('404.html', `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page introuvable — Toute la Natation Arabe</title>
<style>body{margin:0;font-family:Archivo,system-ui,sans-serif;background:#00569C;color:#fff;display:grid;place-items:center;min-height:100vh;text-align:center;padding:16px}a{color:#0E1A24;background:#FFE500;padding:10px 18px;font-weight:800;text-decoration:none;display:inline-block;margin:6px}</style></head>
<body><div><h1>404</h1>${AR_ON ? `<p>Cette page n’existe pas · هذه الصفحة غير موجودة</p><a href="${B}/">الرئيسية</a>` : '<p>Cette page n’existe pas</p>'}<a href="${B}/fr/">Accueil</a></div></body></html>\n`);
write('.nojekyll', '');
const host = new URL(SITE).hostname; if (!host.endsWith('github.io') && !PREVIEW) write('CNAME', host + '\n');
if (PREVIEW) write('index.html', `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${AR_ON ? "Aperçu multi-pages" : "Aperçu version française"}</title><style>:root{--bg:#00569C;--fg:#fff}body{margin:0;min-height:100vh;display:grid;place-items:center;background:var(--bg);color:var(--fg);font-family:Archivo,system-ui,sans-serif;text-align:center;padding:16px}
a{display:inline-block;margin:8px;padding:14px 22px;background:#FFE500;color:#0E1A24;font-weight:800;text-decoration:none;font-size:1.1rem}p{opacity:.85;max-width:40ch;margin:10px auto}</style></head>
<body><div><h1>Toute la Natation Arabe${AR_ON ? ' · السباحة العربية' : ''}</h1><p>${AR_ON ? "Version test : chaque rubrique sur sa propre page." : "Aperçu : version française seule (la version arabe est mise de côté)."} Rien n'est publié sur le site.</p>
${AR_ON ? '<a href="accueil.html">النسخة العربية</a>' : ''}<a href="fr.html">Version française</a></div></body></html>\n`);
console.log('built', fs.readdirSync(DIST).join(' '));
