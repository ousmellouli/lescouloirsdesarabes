/* Worker « tlna-entretiens » : questionnaires d'entretien privés (un lien par invité) + suivi pour Ous.
 * Liaisons : DB (D1 tlna-entretiens), FILES (R2 tlna-entretiens), MAILER (send_email), variable TO (adresse d'Ous).
 * Invité (jeton secret dans l'URL de la page sibeha.com/entretien/#<jeton>) :
 *   GET  /g/<t>                    questions, réponses, fichiers (marque « ouvert »)
 *   PUT  /g/<t>/a/<i>   {text}     enregistre une réponse
 *   POST /g/<t>/f/<i>   (corps = fichier, en-têtes Content-Type, X-Name)  ajoute une note vocale ou une photo (25 Mo max)
 *   DELETE /g/<t>/f/<id>
 *   POST /g/<t>/submit             envoie : e-mail à Ous la première fois
 * Ous (en-tête Authorization: Bearer <clé>, dont seule l'empreinte SHA-256 est dans la table admin) :
 *   GET /admin/guests · GET /admin/g/<t> · GET /admin/file/<id> · POST /admin/sent/<t>
 */
import { EmailMessage } from "cloudflare:email";

const ORIGINS = ["https://www.sibeha.com", "https://sibeha.com"];
const FROM = "contact@sibeha.com";
const MAX_FILE = 25 * 1024 * 1024, MAX_FILES = 40, MAX_TEXT = 20000;

const cors = (o) => ({
  "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0],
  "Access-Control-Allow-Methods": "GET, PUT, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Name",
  "Access-Control-Max-Age": "86400", "Vary": "Origin",
});
const now = () => new Date().toISOString();
const b64 = (s) => btoa(unescape(encodeURIComponent(s)));
const hdr = (s) => `=?UTF-8?B?${b64(s)}?=`;
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");

async function guest(env, t) {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(t)) return null;
  return env.DB.prepare("SELECT * FROM guests WHERE token=?").bind(t).first();
}
async function full(env, g) {
  const a = (await env.DB.prepare("SELECT idx,text,updated_at FROM answers WHERE token=?").bind(g.token).all()).results;
  const f = (await env.DB.prepare("SELECT id,idx,name,type,size FROM files WHERE token=? ORDER BY created_at").bind(g.token).all()).results;
  return { name: g.name, role: g.role, intro: g.intro, questions: JSON.parse(g.questions), answers: a, files: f, submitted_at: g.submitted_at, last_at: g.last_at };
}
async function mail(env, subject, body) {
  const raw = [
    `From: ${hdr("Entretiens sibeha.com")} <${FROM}>`, `To: <${env.TO}>`, `Subject: ${hdr(subject)}`,
    `Message-ID: <${crypto.randomUUID()}@sibeha.com>`, `Date: ${new Date().toUTCString()}`,
    `MIME-Version: 1.0`, `Content-Type: text/plain; charset=UTF-8`, `Content-Transfer-Encoding: base64`, ``,
    b64(body).replace(/.{76}/g, "$&\r\n"),
  ].join("\r\n");
  await env.MAILER.send(new EmailMessage(FROM, env.TO, raw));
}

export default {
  async fetch(req, env) {
    const o = req.headers.get("Origin") || "";
    const H = cors(o);
    const J = (x, s = 200) => new Response(JSON.stringify(x), { status: s, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...H } });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: H });
    const p = new URL(req.url).pathname.split("/").filter(Boolean);
    try {
      if (p[0] === "health") return J({ ok: true });

      /* ---------- invité ---------- */
      if (p[0] === "g") {
        if (o && !ORIGINS.includes(o)) return J({ error: "origin" }, 403);
        const g = await guest(env, p[1] || "");
        if (!g) return J({ error: "not_found" }, 404);
        const t = g.token, ts = now();
        if (req.method === "GET" && p.length === 2) {
          await env.DB.prepare("UPDATE guests SET opened_at=COALESCE(opened_at,?), last_at=? WHERE token=?").bind(ts, ts, t).run();
          return J(await full(env, g));
        }
        const n = JSON.parse(g.questions).length;
        if (req.method === "PUT" && p[2] === "a") {
          const i = +p[3]; if (!(i >= 0 && i < n)) return J({ error: "idx" }, 400);
          const b = await req.json();
          const text = String(b.text ?? "").slice(0, MAX_TEXT);
          await env.DB.batch([
            env.DB.prepare("INSERT INTO answers(token,idx,text,updated_at) VALUES(?,?,?,?) ON CONFLICT(token,idx) DO UPDATE SET text=excluded.text, updated_at=excluded.updated_at").bind(t, i, text, ts),
            env.DB.prepare("UPDATE guests SET last_at=? WHERE token=?").bind(ts, t),
          ]);
          return J({ ok: true, at: ts });
        }
        if (req.method === "POST" && p[2] === "f") {
          const i = +p[3]; if (!(i >= 0 && i < n)) return J({ error: "idx" }, 400);
          const type = (req.headers.get("Content-Type") || "").split(";")[0];
          if (!/^(audio|image|video)\//.test(type)) return J({ error: "type" }, 400);
          const size = +(req.headers.get("Content-Length") || 0);
          if (size > MAX_FILE) return J({ error: "size" }, 413);
          const c = await env.DB.prepare("SELECT COUNT(*) n FROM files WHERE token=?").bind(t).first();
          if (c.n >= MAX_FILES) return J({ error: "count" }, 429);
          const name = decodeURIComponent(req.headers.get("X-Name") || "fichier").replace(/[^\p{L}\p{N} ._()-]/gu, "_").slice(0, 120);
          const id = crypto.randomUUID(), rkey = `${t}/${id}`;
          const obj = await env.FILES.put(rkey, req.body, { httpMetadata: { contentType: type } });
          if (obj.size > MAX_FILE) { await env.FILES.delete(rkey); return J({ error: "size" }, 413); }
          await env.DB.batch([
            env.DB.prepare("INSERT INTO files(id,token,idx,rkey,name,type,size) VALUES(?,?,?,?,?,?,?)").bind(id, t, i, rkey, name, type, obj.size),
            env.DB.prepare("UPDATE guests SET last_at=? WHERE token=?").bind(ts, t),
          ]);
          return J({ ok: true, file: { id, idx: i, name, type, size: obj.size } });
        }
        if (req.method === "DELETE" && p[2] === "f") {
          const f = await env.DB.prepare("SELECT rkey FROM files WHERE id=? AND token=?").bind(p[3] || "", t).first();
          if (!f) return J({ error: "not_found" }, 404);
          await env.FILES.delete(f.rkey);
          await env.DB.prepare("DELETE FROM files WHERE id=?").bind(p[3]).run();
          return J({ ok: true });
        }
        if (req.method === "POST" && p[2] === "submit") {
          const first = !g.submitted_at;
          await env.DB.prepare("UPDATE guests SET submitted_at=?, last_at=? WHERE token=?").bind(ts, ts, t).run();
          const d = await full(env, g);
          const k = d.answers.filter(a => a.text && a.text.trim()).length;
          const body = [`${g.name} a envoyé ses réponses${first ? "" : " (nouvel envoi)"} : ${k} sur ${n}, ${d.files.length} fichier(s).`, ``,
            ...d.questions.map((q, i) => { const a = d.answers.find(x => x.idx === i); const fs = d.files.filter(f => f.idx === i);
              return `${i + 1}. ${q.q}\n${a && a.text ? a.text : "(pas de réponse écrite)"}${fs.length ? "\n[Fichiers : " + fs.map(f => f.name).join(", ") + "]" : ""}\n`; }),
            `Tableau de suivi : https://www.sibeha.com/entretien/suivi/`].join("\n");
          try { await mail(env, `Entretien : ${g.name} a envoyé ses réponses`, body); } catch (e) { console.log("mail", e && e.message); }
          return J({ ok: true, at: ts });
        }
        return J({ error: "not_found" }, 404);
      }

      /* ---------- Ous ---------- */
      if (p[0] === "admin") {
        const key = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "") || new URL(req.url).searchParams.get("k") || "";
        if (key.length < 20 || !(await env.DB.prepare("SELECT 1 FROM admin WHERE key_hash=?").bind(await sha(key)).first())) return J({ error: "auth" }, 401);
        if (p[1] === "guests") {
          const r = (await env.DB.prepare(`SELECT g.token,g.name,g.role,g.questions,g.created_at,g.sent_at,g.opened_at,g.last_at,g.submitted_at,
            (SELECT COUNT(*) FROM answers a WHERE a.token=g.token AND length(trim(a.text))>0) answered,
            (SELECT COUNT(*) FROM files f WHERE f.token=g.token) files FROM guests g ORDER BY g.created_at`).all()).results;
          return J(r.map(x => ({ ...x, questions: undefined, total: JSON.parse(x.questions).length })));
        }
        if (p[1] === "g") { const g = await guest(env, p[2] || ""); return g ? J(await full(env, g)) : J({ error: "not_found" }, 404); }
        if (p[1] === "sent" && req.method === "POST") {
          await env.DB.prepare("UPDATE guests SET sent_at=COALESCE(sent_at,?) WHERE token=?").bind(now(), p[2] || "").run();
          return J({ ok: true });
        }
        if (p[1] === "file") {
          const f = await env.DB.prepare("SELECT * FROM files WHERE id=?").bind(p[2] || "").first();
          if (!f) return J({ error: "not_found" }, 404);
          const obj = await env.FILES.get(f.rkey);
          if (!obj) return J({ error: "gone" }, 404);
          return new Response(obj.body, { headers: { "Content-Type": f.type, "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(f.name)}`, "Cache-Control": "private, no-store", ...H } });
        }
      }
      return J({ error: "not_found" }, 404);
    } catch (e) {
      return J({ error: "server", detail: String(e && e.message || e).slice(0, 200) }, 500);
    }
  },
};
