# Frise des Mondiaux 25 m (page /fr/frise-mondiaux-25m/)

Data for the `TL` array in `src/app.html`.

- `wa-sc-results-2026-12-05.json.gz`: every short-course (25 m) result in the World Aquatics database of
  the 1,171 swimmers of the 22 Arab nations (`/fina/athletes?nationality=…&discipline=SW`, then
  `/fina/athletes/{id}/results`, read in the browser on 5 Dec 2026; the API is not reachable from the
  cloud container). Pool = SC Worlds, ISL, World Cup before 2023, or a meet named 25m/short course.
- `an.py` + `final.py` (python3, paths in /tmp/tl in the original run): Arab-record progression per event
  (also seeded with the site's RECORDS list), one record per race (fastest Arab of that heat/semi/final),
  finals = Finals phase, top 8 (top 10 in Beijing 2026), relays counted once.
- Before 2010 the WA database barely covers national meets, so 2000–2008 record counts are estimates
  (shown as such on the page). 2026 figures are provisional after day 5.

## Bassin de 50 m et eau libre (TL50, TLOW)

- `wa-lc-ow-results-2026-12-05.json.gz`: every result (all pools + open water) of the 1,291 Arab swimmers listed
  by World Aquatics under SW or OW (read in the browser on 5 Dec 2026). `lc.py` (50 m records + finals),
  `ow.py` (open water results at the Worlds and the stand-alone OW Worlds 2000–2010), `gen.py` (writes the
  TL50 / TLOW arrays). 50 m pool = everything not SC Worlds, ISL, pre-2023 World Cup or a meet named 25m/SC,
  and any time faster than the current Arab LC record is dropped as a short-course time. Budapest 2022 OW
  (Yousif Ibrahim, SUD, unranked) was read from the event page and added by hand.
- Checked: the 50 m finals and medals match the site's FINALS and MEDALS lists exactly.
