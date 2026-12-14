// sibeha.com — live results relay (Cloudflare Worker "tlna-live", no bindings, no secrets)
// World Aquatics' results API does not allow calls from other websites (no CORS header), so the
// Programme page reads it through this Worker, which adds CORS and an edge cache so WA gets at most
// one request per URL every ~20 s whatever the number of visitors.
//   GET /status        -> {u, ev:{CODE:[[heatName, phase, status, beijingTime], ...]}}  (every event, every heat)
//   GET /medals        -> {u, c:[[NAT, waName, rank, G, S, B, T, [[medal, CODE, name, age, time, record, [[leg, age]]?]]]]}
//   GET /ftntv         -> FTN TV live session + sessions of the Championnats de Tunisie (see ftnTV)
//   GET /event/CODE    -> {u, code, name, h:[{n, p, st, t, r:[[rank, heatRank, lane, name, nat, time, rt, record, medal, q, behind, [relay legs]]]}]}
// CODE is the site's event code: W400FR, M1500FR, RW4x100FR, RX4x50MED ...

const COMP = 5052;
const API = "https://api.worldaquatics.com/fina";

const STROKE = { Freestyle: "FR", Backstroke: "BK", Breaststroke: "BR", Butterfly: "FL", Medley: "IM" };
// "Women's 400m Freestyle" -> W400FR ; "Men's 4x100m Medley Relay" -> RM4x100MED ; "Mixed 4x50m Freestyle Relay" -> RX4x50FR
export function codeOf(name) {
  const g = /^Women/.test(name) ? "W" : /^Men/.test(name) ? "M" : "X";
  const r = name.match(/(4x\d+)m (Freestyle|Medley) Relay/);
  if (r) return "R" + g + r[1] + (r[2] === "Freestyle" ? "FR" : "MED");
  const m = name.match(/(\d+)m (\w+)/);
  return m ? g + m[1] + (STROKE[m[2]] || m[2]) : null;
}

export function slimStatus(comp) {
  const ev = {};
  for (const sp of comp.Sports || []) for (const d of sp.DisciplineList || []) {
    const c = codeOf(d.DisciplineName); if (!c) continue;
    ev[c] = { id: d.Id, h: (d.HeatList || []).map((h) => [h.Name, h.Phase, h.ResultStatus || "", ""]) };
  }
  return ev;
}

export function slimEvent(e) {
  const leg = (s) => [s.FullName, s.SubResultTime || s.Time || "", s.RT || ""];
  return {
    name: e.DisciplineName,
    h: (e.Heats || []).map((h) => ({
      n: h.Name, p: h.PhaseName, st: h.ResultStatus || "", t: (h.Time || "").slice(0, 5), d: h.Date || "",
      r: (h.Results || []).map((x) => {
        const row = [x.Rank ?? null, x.HeatRank ?? null, x.Lane ?? null, x.FullName || x.NATName || x.NAT, x.NAT, x.Time || "",
          x.RT || "", x.RecordType || "", x.MedalTag || "", x.Qualified || "", x.TimeBehind || ""];
        if (x.SubResults) row.push(x.SubResults.map(leg));
        return row;
      }),
    })),
  };
}

const cors = (origin) => ({
  "Access-Control-Allow-Origin": "*", // public data; also lets private previews read it
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Vary": "Origin",
});

const MEM = new Map(); // in-isolate cache (the Cache API is a no-op on *.workers.dev)
async function wa(path, ttl, ctx) {
  // At most one WA call per path per ttl seconds per isolate (Cache API calls would count as subrequests too).
  const m = MEM.get(path); if (m && m.exp > Date.now()) return m.j;
  let j;
  try {
    const r = await fetch(`${API}/${path}${path.includes("?") ? "&" : "?"}nocache=${Date.now()}`, {
      headers: { "Accept": "application/json", "User-Agent": "Mozilla/5.0 (compatible; sibeha-live)" },
    });
    if (!r.ok) throw new Error("WA " + r.status);
    j = await r.json();
  } catch (e) { if (m) return m.j; throw e; } // WA busy or down: serve the last good copy
  MEM.set(path, { j, exp: Date.now() + ttl * 1000 });
  if (MEM.size > 150) MEM.delete(MEM.keys().next().value);
  return j;
}

// Current short-course (25 m) records: world + the five continental records, every event.
// rec[CODE][TYPE] = [time, name, NAT, "YYYY-MM-DD", pending(1|0), meet]; TYPE = WR AF AM AS ER OC
const RTYPES = ["WR", "AF", "AM", "AS", "ER", "OC"];
async function records(ctx) {
  const rec = {};
  for (const t of RTYPES) {
    // the three genders of one record type in parallel (6 rounds instead of 18 one-by-one calls on a cold start)
    const js = await Promise.all(["M", "F", "X"].map((g) => wa(`records/SW?recordCode=${t}&eventTypeId=&region=&countryId=&gender=${g}&pool=SCM`, 900, ctx)));
    for (const r of js.flatMap((j) => j.records || [])) {
      const c = codeOf(r.eventDisciplineName || ""); if (!c) continue;
      const row = [String(r.timeFormatted || "").replace(/^00:/, "").replace(/^0(?=\d:)/, ""), r.fullName || r.nationalityName || "", r.nationalityCode || "",
        String(r.date || "").slice(0, 10), r.recordStatus === 1 ? 1 : 0, r.officialName || ""];
      const cur = (rec[c] ||= {})[t];
      if (!cur || row[0].length < cur[0].length || (row[0].length === cur[0].length && row[0] < cur[0])) rec[c][t] = row; // keep the fastest (pending beats ratified)
    }
  }
  return rec;
}

// Medal table of the whole meet (all countries), with each medallist; relays carry their four swimmers.
async function medals(ctx) {
  const j = await wa(`competitions/${COMP}/medals`, 30, ctx);
  const cs = ((j.Medals || {}).SportMedals || [])[0]?.Countries || [];
  const legsOf = async (h, nat) => {
    try {
      const e = await wa(`events/${h.EventDisciplineId}`, 600, ctx);
      const f = (e.Heats || []).find((x) => x.Name === h.Name) || {};
      const r = (f.Results || []).find((x) => x.NAT === nat);
      return r && r.SubResults ? r.SubResults.map((s) => [s.FullName || "", s.AthleteResultAge ?? null]) : null;
    } catch { return null; }
  };
  const c = [];
  for (const x of cs) {
    const list = [];
    for (const [k, m] of [["Gold", "G"], ["Silver", "S"], ["Bronze", "B"]]) for (const h of (x[k] || {}).Heats || []) {
      const relay = /Relay/.test(h.DisciplineName || "");
      for (const r of h.Results || []) {
        if (r.NAT && r.NAT !== x.CountryCode) continue;
        const row = [m, codeOf(h.DisciplineName || ""), relay ? "" : r.FullName || "", relay ? null : r.AthleteResultAge ?? null, r.Time || "", r.RecordType || ""];
        if (relay) row.push(await legsOf(h, x.CountryCode));
        list.push(row);
      }
    }
    c.push([x.CountryCode, x.CountryName, x.Rank, x.Gold?.Count || 0, x.Silver?.Count || 0, x.Bronze?.Count || 0, x.TotalCount || 0, list]);
  }
  return c;
}

// ---- FTN TV (Fédération tunisienne de natation) -------------------------------------------------
// ftndigital.com/ftn-tv refuses to be framed (X-Frame-Options: SAMEORIGIN) and sends no CORS header,
// but each session there is a public Facebook video of the page ftndigital.tn, embeddable with
// Facebook's video plugin. /ftntv returns the current live session + every session of the
// competition so the Tunisie 25 m page can embed the right video without manual updates.
//   GET /ftntv -> {u, live:{title, day, slug, fb}|null, s:[[day, name, slug, fb, live]]}
const FTN = "https://ftndigital.com";
const FTN_COMP = "championnat-de-tunisie-tc-2026";
const TVMEM = new Map(); // url -> [time, text]
async function ftnGet(path, ttl) {
  const hit = TVMEM.get(path); if (hit && Date.now() - hit[0] < ttl * 1000) return hit[1];
  const r = await fetch(FTN + path, { headers: { "User-Agent": "Mozilla/5.0 (sibeha.com FTN TV relay)", Accept: "text/html" } });
  if (!r.ok) { if (hit) return hit[1]; throw new Error("ftn " + r.status); }
  const t = await r.text(); TVMEM.set(path, [Date.now(), t]); return t;
}
const fbId = (h) => { const m = h && h.match(/facebook\.com%2F[^"&]*?%2Fvideos%2F(\d+)/); return m ? m[1] : null; };
const txt = (s) => s.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").trim();
async function ftnTV() {
  const h = await ftnGet("/ftn-tv", 45);
  let live = null;
  const L = h.match(/<section class="tv-live"[\s\S]*?<\/section>/);
  if (L) {
    const t = L[0].match(/<h2[^>]*>([\s\S]*?)<\/h2>\s*<p>([\s\S]*?)<\/p>/), a = L[0].match(/class="tv-live-link" href="\/ftn-tv\/([^"]+)"/);
    live = { title: t ? txt(t[1]) : "", day: t ? txt(t[2]) : "", slug: a ? a[1] : null, fb: fbId(L[0]) };
  }
  const s = [];
  const G = h.match(new RegExp(`<section id="collection-${FTN_COMP}"[\\s\\S]*?<\\/section>`));
  if (G) for (const d of G[0].split('<div class="tv-day">').slice(1)) {
    const day = txt((d.match(/<h3[^>]*>([\s\S]*?)<\/h3>/) || [, ""])[1]);
    for (const li of d.split("<li>").slice(1)) {
      const a = li.match(/href="\/ftn-tv\/([^"]+)"/); if (!a) continue;
      const name = txt((li.match(/tv-session-name">([\s\S]*?)<\/span>/) || [, ""])[1]);
      s.push([day, name, a[1], null, /tv-live-badge/.test(li) ? 1 : 0]);
    }
  }
  // video id of each session page (cached 10 min; the live one comes from the main page)
  await Promise.all(s.map(async (x) => {
    if (live && x[2] === live.slug) { x[3] = live.fb; return; }
    try { x[3] = fbId(await ftnGet("/ftn-tv/" + x[2], 600)); } catch (e) {}
  }));
  return { live, s };
}

export default {
  async fetch(req, env, ctx) {
    const origin = req.headers.get("Origin");
    if (req.method === "OPTIONS") return new Response(null, { headers: { ...cors(origin), "Access-Control-Max-Age": "86400" } });
    const url = new URL(req.url);
    const out = (obj, maxAge, status = 200) => new Response(JSON.stringify(obj), {
      status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": `public, max-age=${maxAge}`, ...cors(origin) },
    });
    try {
      if (url.pathname === "/medals") return out({ u: new Date().toISOString(), c: await medals(ctx) }, 30);
      if (url.pathname === "/ftntv") return out({ u: new Date().toISOString(), ...(await ftnTV()) }, 30);
      if (url.pathname === "/records") return out({ u: new Date().toISOString(), rec: await records(ctx) }, 300);
      const comp = slimStatus(await wa(`competitions/${COMP}/events`, 20, ctx));
      if (url.pathname === "/status") {
        const ev = {}; for (const c in comp) ev[c] = comp[c].h;
        return out({ u: new Date().toISOString(), ev }, 15);
      }
      const m = url.pathname.match(/^\/event\/([A-Za-z0-9]+)$/);
      if (m) {
        const e = comp[m[1]]; if (!e) return out({ error: "unknown event" }, 60, 404);
        const sts = e.h.map((h) => h[2]);
        const busy = sts.some((s) => s && s !== "OFFICIAL" && s !== "START_LIST");
        const done = sts.length && sts.every((s) => s === "OFFICIAL");
        const ttl = busy ? 15 : done ? 300 : 30;
        return out({ u: new Date().toISOString(), code: m[1], ...slimEvent(await wa(`events/${e.id}`, ttl, ctx)) }, Math.min(ttl, 60));
      }
      return out({ ok: true, routes: ["/ftntv", "/status", "/event/CODE", "/records", "/medals"] }, 60);
    } catch (err) {
      return out({ error: String(err.message || err) }, 5, 502);
    }
  },
};
