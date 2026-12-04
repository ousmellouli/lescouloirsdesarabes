// Builds data/athletes.json: public sporting data on every Arab swimmer who has
// swum at the World Championships (50 m since 1973, 25 m since 1993), with the
// Beijing 2026 entrants first.
//
// Inputs:
//   scripts/athletes/wa-snapshot.json  World Aquatics athlete API snapshot
//                                      (made with scripts/athletes/fetch-wa.js)
//   src/app.html                       the site's own lists (Arabic names,
//                                      legends, record holders, Beijing entries)
// Run: node scripts/athletes/build-athletes.mjs
//
// PUBLIC DATA ONLY. Contacts and outreach tracking live in a private Google
// Sheet and must never be added to this repository.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const WA = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/athletes/wa-snapshot.json'), 'utf8'));
const WD = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/athletes/wikidata-snapshot.json'), 'utf8'));
const SRC = fs.readFileSync(path.join(ROOT, 'src/app.html'), 'utf8');

// --- read the site's inline constants -------------------------------------
function grab(name) {
  const m = new RegExp(`const ${name}\\s*=\\s*`).exec(SRC);
  if (!m) throw new Error('missing ' + name);
  let j = m.index + m[0].length;
  const open = SRC[j], close = open === '[' ? ']' : '}';
  let d = 0, k = j, q = '';
  for (; k < SRC.length; k++) {
    const c = SRC[k];
    if (q) { if (c === '\\') { k++; continue; } if (c === q) q = ''; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if (c === open) d++; else if (c === close && !--d) break;
  }
  return (0, eval)('(' + SRC.slice(j, k + 1) + ')');
}
const NATIONS = grab('NATIONS'), MEDALS = grab('MEDALS'), FINALS = grab('FINALS'),
  ENTRIES = grab('ENTRIES'), LEGENDS = grab('LEGENDS'), HOLDERS = grab('HOLDERS'),
  RECORDS = grab('RECORDS'), SCRATCH = grab('SCRATCH');

// --- name helpers -----------------------------------------------------------
const fold = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const toks = s => fold(s).replace(/[^a-z ]/g, ' ').split(/\s+/).filter(Boolean);
const cap = w => w.toLowerCase().replace(/(^|[\s\-'])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase());
const waName = a => `${cap(a.fn)} ${cap(a.ln)}`.replace(/\s+/g, ' ').trim();

// site name -> WA athlete: same nation (or a past nation), last WA surname
// token in the site name and first WA given-name token in the site name.
function findWA(name, nat) {
  const t = new Set(toks(name).flatMap(x => [x, x.replace(/^(al|el)/, '')]));
  const ok = a => {
    const ln = toks(a.ln).map(x => x.replace(/^(al|el)/, '')).filter(Boolean);
    const fn = toks(a.fn);
    return ln.length && ln.every(x => t.has(x) || t.has('al' + x) || t.has('el' + x)) && t.has(fn[0]);
  };
  return WA.find(a => (a.nat === nat || a.wc.some(r => r[9] === nat)) && ok(a)) || null;
}

// --- event codes --------------------------------------------------------------
const STK = { FR: 'FR', BK: 'BK', BR: 'BR', FL: 'FL', Medley: 'IM' };
function evCode(d) { // "100 FR" -> "100FR", "4x100 Medley Relay" -> "4x100IM-R", "Mixed ..." -> "X4x50FR-R"
  const mixed = /^Mixed /.test(d); const s = d.replace(/^Mixed /, '');
  const m = /^(4x)?(\d+) (FR|BK|BR|FL|Medley)( Relay)?$/.exec(s);
  if (!m) return d;
  return (mixed ? 'X' : '') + (m[1] || '') + m[2] + STK[m[3]] + (m[4] ? '-R' : '');
}

// --- build ------------------------------------------------------------------
const BEIJING_FROM = '2026-11-30';
const TODAY = new Date().toISOString().slice(0, 10);
const byId = new Map();
for (const a of WA) {
  const res = a.wc.map(r => ({
    date: r[0], pool: r[1], city: r[2], ev: evCode(r[3]), phase: r[4],
    rank: r[5], time: r[6] || null, medal: r[7] || null, record: r[8] || null, nat: r[9],
  })).sort((x, y) => x.date.localeCompare(y.date));
  // Beijing 2026 rows without a time are entries for days not yet swum
  const done = res.filter(r => !(r.date >= BEIJING_FROM && !r.time));
  const ind = done.filter(r => !r.ev.endsWith('-R'));
  const yrs = p => [...new Set(done.filter(r => r.pool === p).map(r => +r.date.slice(0, 4)))];
  const med = { G: 0, S: 0, B: 0 };
  for (const r of done) if (r.medal) med[r.medal]++;
  const best = ind.filter(r => r.rank).sort((x, y) => x.rank - y.rank || x.date.localeCompare(y.date))[0];
  const pb = { SC: {}, LC: {} };
  for (const p of a.pb) if (!/Relay/.test(p[1])) pb[p[0]][evCode(p[1])] = { time: p[2], year: +p[3] };
  const nats = [...new Set([...res.map(r => r.nat), a.nat])];
  byId.set(a.id, {
    id: `wa-${a.id}`,
    waId: a.id,
    name: { fr: waName(a), ar: null, wa: `${a.ln} ${a.fn}`.trim() },
    nat: a.nat,
    natHistory: nats.length > 1 ? nats : undefined,
    sex: a.g,
    birthYear: a.by || null,
    heightCm: a.h || null,
    club: a.club || null,
    coach: null,
    lastResult: a.last ? (a.last > TODAY ? TODAY : a.last) : null,
    active: !!a.last && a.last >= '2025-01-01',
    tags: [],
    beijing2026: null,
    worlds: {
      lc: yrs('LC'), sc: yrs('SC'),
      starts: done.length,
      finals: ind.filter(r => r.phase === 'Finals' && r.rank && r.rank <= 8).length,
      semis: ind.filter(r => r.phase === 'Semifinals').length,
      medals: med,
      best: best ? { ev: best.ev, pool: best.pool, year: +best.date.slice(0, 4), city: best.city, rank: best.rank, time: best.time } : null,
      results: done.map(({ nat, ...r }) => (nat !== a.nat ? { ...r, nat } : r)),
    },
    pb,
    sources: ['World Aquatics'],
  });
  const ath = byId.get(a.id);
  const bj = res.filter(r => r.date >= BEIJING_FROM && r.pool === 'SC');
  if (bj.length) ath.beijing2026 = {
    events: [...new Set(bj.map(r => r.ev))],
    swum: bj.filter(r => r.time).map(r => ({ ev: r.ev, phase: r.phase, rank: r.rank, time: r.time, record: r.record })),
  };
}

// Wikidata: Arabic name and a shorter usual name. Match on the World Aquatics
// id first, then on name (same nation, every Wikidata name token present).
{
  const key = s => new Set(toks(s).map(x => (/^(al|el)/.test(x) && x.length > 4 ? x.slice(2) : x)));
  const used = new Set(), byWA = new Map();
  for (const w of WD) for (const i of w.wa) byWA.set(i, w);
  const link = (a, w) => {
    used.add(w.q); a.wikidata = w.q;
    if (w.ar) a.name.ar = w.ar;
    if (w.en && toks(w.en).length >= 2) a.name.fr = w.en.replace(/\s*\(.*\)$/, '');
    if (!a.sources.includes('Wikidata')) a.sources.push('Wikidata');
  };
  for (const a of byId.values()) { const w = byWA.get(a.waId); if (w) link(a, w); }
  for (const a of byId.values()) {
    if (a.wikidata) continue;
    const ka = new Set([...key(a.name.fr), ...key(a.name.wa)]);
    const c = WD.filter(w => !used.has(w.q) && w.c.includes(a.nat) && toks(w.en).length >= 2 && [...key(w.en)].every(x => ka.has(x)));
    if (c.length === 1) link(a, c[0]);
  }
}

// site-only athletes (not found in the World Aquatics snapshot)
const extra = new Map();
function attach(name, ar, nat, fields = {}) {
  if (!name || /^Relais/.test(name)) return null;
  const wa = findWA(name, nat);
  let ath = wa ? byId.get(wa.id)
    : [...byId.values()].find(a => a.nat === nat && fold(a.name.fr) === fold(name)) || extra.get(fold(name) + nat);
  if (!ath) {
    ath = {
      id: 'site-' + toks(name).join('-'), waId: null,
      name: { fr: name, ar: ar || null, wa: null }, nat, sex: fields.sex || null,
      birthYear: null, heightCm: null, club: null, coach: null, lastResult: null, active: null,
      tags: [], beijing2026: null, worlds: null, pb: { SC: {}, LC: {} }, sources: ['sibeha.com'],
    };
    extra.set(fold(name) + nat, ath);
  }
  ath.name.fr = name; // the site's spelling wins
  if (ar) ath.name.ar = ar; // the site's Arabic spelling wins too
  if (!ath.sources.includes('sibeha.com')) ath.sources.push('sibeha.com');
  return ath;
}
const tag = (a, t) => a && !a.tags.includes(t) && a.tags.push(t);

for (const e of ENTRIES) {
  const a = attach(e[1], e[2], e[0]);
  tag(a, 'pekin-2026');
  const ev = e[4].map(x => x[0].replace(/^[MW]/, ''));
  a.beijing2026 = a.beijing2026 || { events: [], swum: [] };
  a.beijing2026.events = [...new Set([...a.beijing2026.events, ...ev])];
  a.beijing2026.ambition = e[5]; // medal | final | semi | heats (site's own estimate)
  if (!a.sex) a.sex = e[4][0][0][0] === 'W' ? 'F' : 'M';
}
for (const s of SCRATCH) {
  const a = findWA(s[0].split(' ').reverse().join(' '), s[1]) || null;
  const ath = a && byId.get(a.id);
  if (ath && ath.beijing2026) ath.beijing2026.scratched = s[2].map(x => x.replace(/^[MW]/, ''));
}
for (const m of MEDALS) tag(attach(m[4], m[5], m[6]), 'medaille-mondiale');
for (const f of FINALS) tag(attach(f[2], f[3], f[4]), 'finaliste-mondial');
for (const l of LEGENDS) tag(attach(l.n, l.ar, l.nat), 'legende');
for (const h of HOLDERS) tag(attach(h.n, h.ar, h.nat), 'recordman-arabe');
for (const r of RECORDS) tag(attach(r[4], r[5], r[6], { sex: r[1] === 'W' ? 'F' : 'M' }), 'record-arabe');
for (const a of byId.values()) {
  if (a.worlds && a.worlds.medals.G + a.worlds.medals.S + a.worlds.medals.B) tag(a, 'medaille-mondiale');
  if (a.worlds && a.worlds.finals) tag(a, 'finaliste-mondial');
}

// Arabic names still missing: transliterations made by hand (to be checked)
const ARN = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/athletes/arabic-names.json'), 'utf8'));
for (const a of [...byId.values(), ...extra.values()])
  if (!a.name.ar && ARN[a.id]) { a.name.ar = ARN[a.id]; a.name.arCheck = true; }

// order: Beijing 2026 entrants, then medals, finals, number of starts
const score = a => [a.beijing2026 ? 1 : 0, a.worlds ? a.worlds.medals.G * 1e4 + a.worlds.medals.S * 1e2 + a.worlds.medals.B : 0,
  a.worlds ? a.worlds.finals : 0, a.worlds ? a.worlds.starts : 0];
const cmp = (x, y) => { const a = score(x), b = score(y); for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return b[i] - a[i]; return x.name.fr.localeCompare(y.name.fr); };
const athletes = [...byId.values(), ...extra.values()].sort(cmp);

const byNat = {};
for (const a of athletes) byNat[a.nat] = (byNat[a.nat] || 0) + 1;
const out = {
  updated: new Date().toISOString().slice(0, 10),
  about: 'Base publique des nageurs arabes aux Championnats du monde (grand bassin depuis 1973, petit bassin depuis 1993). Données sportives publiques uniquement : aucun contact ici.',
  sources: {
    'World Aquatics': 'api.worldaquatics.com, profils et résultats des athlètes (instantané du 3 déc. 2026)',
    'Wikidata': 'noms arabes et noms usuels (query.wikidata.org, 3 déc. 2026)',
    'sibeha.com': 'listes du site : noms arabes, légendes, records arabes, engagés de Pékin',
  },
  fields: {
    'worlds.results[]': 'meilleure phase atteinte par épreuve et par championnat ; rank = place dans cette phase (finales directes de 800/1500 = classement général)',
    'worlds.finals': 'finales individuelles avec une place de 1 à 8',
    'pb': 'meilleurs temps trouvés dans les résultats World Aquatics, par bassin (SC = 25 m, LC = 50 m) ; pas forcément exhaustif',
    'beijing2026.ambition': "estimation du site (medal, final, semi, heats)",
    'name.arCheck': 'true = nom arabe translittéré à la main, à faire vérifier',
  },
  nations: Object.fromEntries(Object.entries(NATIONS).map(([k, v]) => [k, { fr: v[0], ar: v[1], athletes: byNat[k] || 0 }])),
  count: athletes.length,
  athletes,
};
// one athlete per line: readable diffs, small file
const { athletes: list, ...head } = out;
const txt = JSON.stringify(head, null, 1).replace(/\n}$/, ',\n "athletes": [\n') +
  list.map(a => '  ' + JSON.stringify(a)).join(',\n') + '\n ]\n}\n';
JSON.parse(txt);
fs.writeFileSync(path.join(ROOT, 'data/athletes.json'), txt);
console.log(`data/athletes.json: ${athletes.length} athletes (${athletes.filter(a => a.beijing2026).length} at Beijing 2026, ${extra.size} site-only)`);
