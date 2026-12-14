/* Worker « abonnés » : inscriptions au rapport complet Pékin 2026 (BROUILLON, pas déployé)
 * Liaisons : DB (D1), RAPPORTS (R2, contient pekin-2026.pdf), secrets RESEND_KEY, TURNSTILE_SECRET, EXPORT_TOKEN
 * Routes : POST /subscribe · GET /confirm?t= · GET /rapport?t= · GET|POST /unsubscribe?t= · GET /export.csv (Bearer EXPORT_TOKEN)
 *
 * D1 :
 * CREATE TABLE abonnes(id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, country TEXT, lang TEXT,
 *   source TEXT, consent_text TEXT, consent_at TEXT, confirmed_at TEXT, status TEXT DEFAULT 'pending',
 *   token TEXT UNIQUE, dl_until TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
 */
const SITE = 'https://www.sibeha.com';
const FROM = 'La natation du monde arabe <rapport@sibeha.com>';
const ORIGINS = ['https://www.sibeha.com', 'https://sibeha.com'];

export const MAILS = {
  confirm: (url, unsub) => ({
    subject: 'Confirmez votre adresse pour recevoir le rapport Pékin 2026',
    html: frame(`<h1 style="margin:0 0 14px;font-size:24px">Encore un clic&nbsp;!</h1>
      <p>Merci de votre intérêt pour <b>le rapport complet Pékin 2026</b>. Confirmez votre adresse pour le télécharger&nbsp;:</p>
      <p style="margin:24px 0"><a href="${url}" style="background:#ffe100;color:#111;padding:14px 22px;font-weight:800;text-decoration:none;display:inline-block">Confirmer et télécharger le rapport</a></p>
      <p style="font-size:13px;color:#555">Le lien de téléchargement reste valable 7 jours. Si vous n’avez rien demandé, ignorez ce message&nbsp;: aucune donnée ne sera gardée.</p>`, unsub)
  }),
  welcome: (url, unsub) => ({
    subject: 'Votre rapport complet Pékin 2026',
    html: frame(`<h1 style="margin:0 0 14px;font-size:24px">Voici votre rapport</h1>
      <p>Adresse confirmée, merci&nbsp;! Le rapport complet Pékin 2026 est prêt&nbsp;:</p>
      <p style="margin:24px 0"><a href="${url}" style="background:#ffe100;color:#111;padding:14px 22px;font-weight:800;text-decoration:none;display:inline-block">Télécharger le PDF</a></p>
      <p>Vous recevrez aussi notre lettre d’information&nbsp;: records arabes, résultats et rendez-vous jusqu’à Los Angeles 2028.</p>`, unsub)
  }),
  goodbye: () => ({
    subject: 'Désinscription confirmée',
    html: frame(`<h1 style="margin:0 0 14px;font-size:24px">C’est fait</h1>
      <p>Vous êtes désinscrit et votre adresse a été effacée de notre liste. Vous ne recevrez plus de message de notre part.</p>
      <p>Vous pouvez revenir quand vous voulez sur <a href="${SITE}/fr/" style="color:#00305a">sibeha.com</a>.</p>`, null)
  })
};
function frame(body, unsub) {
  return `<!doctype html><html lang="fr"><body style="margin:0;background:#eef1f5;font-family:Helvetica,Arial,sans-serif;color:#111">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
  <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff">
  <tr><td style="background:#00305a;color:#fff;padding:18px 26px;border-bottom:5px solid #ffe100;font-size:18px">La <b>NATATION</b> du monde arabe</td></tr>
  <tr><td style="padding:28px 26px;font-size:16px;line-height:1.5">${body}</td></tr>
  <tr><td style="padding:16px 26px;background:#f4f6fa;font-size:12px;color:#666;line-height:1.5">
  Vous recevez ce message parce que cette adresse a été inscrite sur sibeha.com.${unsub ? ` <a href="${unsub}" style="color:#00305a">Se désabonner en un clic</a>.` : ''}<br>Contact&nbsp;: contact@sibeha.com</td></tr>
  </table></td></tr></table></body></html>`;
}

const json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', ...h } });
const page = (t, msg) => new Response(frame(`<h1 style="margin:0 0 14px;font-size:24px">${t}</h1><p>${msg}</p>`, null), { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
const tok = () => [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join('');
const plus7 = () => new Date(Date.now() + 7 * 864e5).toISOString();

async function send(env, to, mail, unsubUrl) {
  const headers = unsubUrl ? { 'List-Unsubscribe': `<${unsubUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } : {};
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${env.RESEND_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM, to, subject: mail.subject, html: mail.html, headers })
  });
  if (!r.ok) throw new Error('send ' + r.status);
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url), origin = req.headers.get('Origin') || '';
    const cors = ORIGINS.includes(origin) ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'Content-Type' } : {};
    if (req.method === 'OPTIONS') return new Response(null, { headers: { ...cors, 'Access-Control-Allow-Methods': 'POST' } });
    const base = `${u.origin}`;

    if (u.pathname === '/subscribe' && req.method === 'POST') {
      const b = await req.json().catch(() => ({}));
      const email = String(b.email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 200) return json({ ok: false, err: 'email' }, 400, cors);
      if (!b.consent) return json({ ok: false, err: 'consent' }, 400, cors);
      const ts = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST',
        body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: b.ts || '', remoteip: req.headers.get('CF-Connecting-IP') || '' }) }).then(r => r.json());
      if (!ts.success) return json({ ok: false, err: 'turnstile' }, 400, cors);
      const t = tok();
      await env.DB.prepare(`INSERT INTO abonnes(email,country,lang,source,consent_text,consent_at,token,status) VALUES(?,?,?,?,?,datetime('now'),?,'pending')
        ON CONFLICT(email) DO UPDATE SET token=excluded.token, consent_text=excluded.consent_text, consent_at=excluded.consent_at`)
        .bind(email, String(b.country || '').slice(0, 3), b.lang === 'ar' ? 'ar' : 'fr', String(b.source || '').slice(0, 60), String(b.consent).slice(0, 400), t).run();
      await send(env, email, MAILS.confirm(`${base}/confirm?t=${t}`, `${base}/unsubscribe?t=${t}`), `${base}/unsubscribe?t=${t}`);
      return json({ ok: true }, 200, cors);   // même réponse que l’adresse soit nouvelle ou non
    }

    if (u.pathname === '/confirm') {
      const t = u.searchParams.get('t') || '';
      const row = await env.DB.prepare(`SELECT email,status FROM abonnes WHERE token=?`).bind(t).first();
      if (!row) return page('Lien expiré', 'Ce lien n’est plus valable. Inscrivez-vous à nouveau sur sibeha.com.');
      await env.DB.prepare(`UPDATE abonnes SET status='active', confirmed_at=COALESCE(confirmed_at,datetime('now')), dl_until=? WHERE token=?`).bind(plus7(), t).run();
      if (row.status !== 'active') await send(env, row.email, MAILS.welcome(`${base}/rapport?t=${t}`, `${base}/unsubscribe?t=${t}`), `${base}/unsubscribe?t=${t}`);
      return Response.redirect(`${base}/rapport?t=${t}`, 302);
    }

    if (u.pathname === '/rapport') {
      const t = u.searchParams.get('t') || '';
      const row = await env.DB.prepare(`SELECT dl_until FROM abonnes WHERE token=? AND status='active'`).bind(t).first();
      if (!row || row.dl_until < new Date().toISOString()) return page('Lien expiré', 'Le lien de téléchargement a expiré (7 jours). Écrivez-nous à contact@sibeha.com pour en recevoir un nouveau.');
      const pdf = await env.RAPPORTS.get('pekin-2026.pdf');
      return new Response(pdf.body, { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': 'inline; filename="rapport-pekin-2026.pdf"' } });
    }

    if (u.pathname === '/unsubscribe') {
      const t = u.searchParams.get('t') || '';
      const row = await env.DB.prepare(`SELECT email FROM abonnes WHERE token=?`).bind(t).first();
      if (row) { await env.DB.prepare(`DELETE FROM abonnes WHERE token=?`).bind(t).run(); await send(env, row.email, MAILS.goodbye()).catch(() => {}); }
      if (req.method === 'POST') return new Response('ok');
      return page('Désinscription confirmée', 'Votre adresse a été effacée de notre liste.');
    }

    if (u.pathname === '/export.csv') {
      if (req.headers.get('Authorization') !== `Bearer ${env.EXPORT_TOKEN}`) return new Response('Non autorisé', { status: 401 });
      const { results } = await env.DB.prepare(`SELECT email,country,lang,source,status,consent_at,confirmed_at,created_at FROM abonnes ORDER BY created_at`).all();
      const cols = ['email', 'country', 'lang', 'source', 'status', 'consent_at', 'confirmed_at', 'created_at'];
      const csv = [cols.join(','), ...results.map(r => cols.map(c => `"${String(r[c] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
      return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="abonnes.csv"' } });
    }
    return new Response('Not found', { status: 404 });
  }
};
