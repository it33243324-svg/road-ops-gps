# Facility coverage review — 2026-12-11

Scope: 山陽道・中国道・広島道・広島岩国道路 only. No KP values,
existing representative points or geometry are changed. Append-only review.

| Road | New TN representative points | New bridge representative points |
|---|---:|---:|
| 山陽道 | 19 | 76 |
| 中国道 | 3 | 192 |
| 広島道 | 0 | 20 |
| 広島岩国道路 | 0 | 0 |
| Total | 22 | 288 |

30 Q地図 public vector tiles were downloaded and decoded: 26 bridge and
4 tunnel tiles, zero failed tiles. The NEXCO西日本 inspection records checked were
2,308 bridge and 291 tunnel inspection points before cross-carriageway/name
normalization. Numeric-only bridge identifiers are not promoted into labels.

The road's official name must match one of the four roads; combined official
広島浜田線 is assigned only within the modeled 広島道 corridor. The point must
be within 60m of the existing route geometry. Same-name TN within 5km is treated
as an existing structure (an inspection point can be at a portal of a long TN,
far from the existing representative point). Same-name bridges within 1km are
not duplicated. Different names within 120m (TN) / 45m (bridge) are held for
identity review. 438 out-of-corridor or conflicting candidate records remain
unresolved in `facility-additions-review.json`; these are not a count of proven
missing sites and were not applied.

The old OSM extraction was centered on the Chugoku region, while modeled routes
extend into Hyogo; the added eastern TNs are consistent with that coverage gap.
The former bridge enrichment matched only literal 広島自動車道 and missed the
combined official name 中国横断自動車道広島浜田線. Added Hiroshima bridges include
伴高架橋・奥畑川橋・広島太田川橋・毛木第一〜第三高架橋.

All new records retain the published inspection representative point and
published nominal length where available. They have no invented path/portals;
`inspectionReference.extentKnown` is false. These are 2024 inspection data,
not newly surveyed positions. Range-style previews use schematic sample KP,
not these point-only records. Existing OSM paths/portals remain the only source
of known spatial extents until further validation.

No new IC/JCT location passed an independent identity check in this review.
Existing combined PA/SA/BS+SIC facilities now also match their familiar smart-IC
names in search, e.g. 篠坂スマートIC and 沼田PAスマートIC. Existing visible names and
coordinates are retained.

Sources:
- Q地図 description and 2024 dataset provenance: https://qchizu.jp/road-structures/
- Public tiles: https://mapdata.qchizu.jp/m56001/release-20260922-154454/2024/
- NEXCO official bridge confirmation: https://corp.w-nexco.co.jp/corporate/release/chugoku/h29/0613/
- Construction contractor's bridge report: https://www.kajima.co.jp/news/digest/202503/p04.html
- Smart IC names: https://www.w-nexco.co.jp/etc/smartic/iclist.html
