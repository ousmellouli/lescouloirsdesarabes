// Refresh scripts/athletes/wa-snapshot.json.
// api.worldaquatics.com is not reachable from the cloud container: open
// https://api.worldaquatics.com/fina/athletes?name=x in a browser, paste this
// in the console (or a browser tool's JS runner), then save the copied JSON as
// scripts/athletes/wa-snapshot.json and run node scripts/athletes/build-athletes.mjs.
(async () => {
  const N = ['TUN','EGY','ALG','MAR','KSA','KUW','QAT','UAE','BRN','JOR','LBN','PLE','SUD','SYR','OMA','IRQ','YEM','DJI','COM','MTN','SOM','LBA'];
  const nc = 'nocache=' + Date.now(); // the API serves stale cached copies without it
  const ath = [];
  for (const n of N) for (let p = 0, np = 1; p < np; p++) {
    const j = await fetch(`/fina/athletes?nationality=${n}&discipline=SW&pageSize=100&page=${p}&${nc}`).then(r => r.json());
    np = j.pageInfo.numPages; ath.push(...j.content);
  }
  const res = {}; let i = 0;
  const worker = async () => { while (i < ath.length) { const a = ath[i++];
    for (let t = 0; t < 3 && !res[a.id]; t++) try { res[a.id] = (await fetch(`/fina/athletes/${a.id}/results?${nc}`).then(r => r.json())).Results || []; } catch (e) {} } };
  await Promise.all(Array.from({ length: 10 }, worker));
  const WC = ['World Championships', 'World Swimming Championships (25m)'];
  const pool = r => WC[1] === r.CompetitionType || /25m|short course|SCM/i.test(r.CompetitionName) ? 'SC'
    : (WC[0] === r.CompetitionType || /50m|LCM|long course/i.test(r.CompetitionName) ? 'LC' : null);
  const sec = t => { if (!t) return 1e9; const p = t.split(':'); return p.length > 1 ? +p[0] * 60 + +p[1] : +p[0]; };
  const ab = s => s.replace(/^(Men's|Women's) /, '').replace('Freestyle', 'FR').replace('Backstroke', 'BK').replace('Breaststroke', 'BR')
    .replace('Butterfly', 'FL').replace('Individual Medley', 'IM').replace(/ ?m /, ' ');
  const out = [];
  for (const a of ath) {
    const rs = (res[a.id] || []).filter(r => r.SportCode === 'SW');
    const wc = rs.filter(r => WC.includes(r.CompetitionType));
    if (!wc.length) continue;
    const pb = {};
    for (const r of rs) { if (!r.Time || /Relay|Mixed/i.test(r.DisciplineName)) continue; const p = pool(r); if (!p) continue;
      const k = p + '|' + r.DisciplineName; if (!pb[k] || sec(r.Time) < sec(pb[k][0])) pb[k] = [r.Time, r.Date]; }
    out.push({ id: a.id, fn: a.firstName, ln: a.lastName, nat: a.nationality, g: a.gender, by: a.dateOfBirth ? +a.dateOfBirth.slice(0, 4) : null, h: a.height || null,
      club: (rs.find(r => r.ClubName) || {}).ClubName || '', last: rs.reduce((m, r) => r.Date > m ? r.Date : m, ''),
      wc: wc.map(r => [r.Date, r.CompetitionType === WC[0] ? 'LC' : 'SC', r.CompetitionCity, ab(r.DisciplineName), r.PhaseName, r.Rank, r.Time || '', r.MedalTag || '', r.RecordType || '', r.NAT]),
      pb: Object.entries(pb).map(([k, v]) => { const [p, d] = k.split('|'); return [p, ab(d), v[0], v[1].slice(0, 4)]; }) });
  }
  copy(JSON.stringify(out)); console.log(out.length + ' athletes copied to the clipboard');
})();
