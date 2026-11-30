# Position consistency review, 2026-11-30

This is a targeted correction of source mismatches, not a survey or a complete
refresh of the OSM/MLIT datasets. The machine-readable change record is
`position-review-20261130.json`.

## Corrected

- **Chugoku, 神代川橋:** the representative coordinate already agreed with the
  explicitly named OSM motorway bridge [way 545640192](https://www.openstreetmap.org/way/545640192)
  (version 16). Later enrichment had attached another nearby bridge's path and
  inspection metadata. Restore the named way's node geometry and remove the
  mismatched metadata. Preserve the original representative coordinate.
- **Chugoku, 西川橋:** the same defect affected
  [way 136249502](https://www.openstreetmap.org/way/136249502) (version 30).
  Restore that explicitly named way's path and remove the mismatched inspection
  metadata. Preserve the representative coordinate.
- **Hiroshima, 宮郷トンネル:** the two recorded bores were indexed under separate
  names, `宮郷トンネル` and `広島自動車道;宮郷トンネル`. An ordinary name lookup
  therefore had no down-carriageway portal and fell back to the centre.
  Combine the existing up/down variants under the canonical name and preserve
  the prefixed name as an alias. Every original entry, exit and path coordinate
  remains unchanged. This improves down-carriageway traffic references; it
  does not claim to locate an incident within the tunnel.

`scripts/enrich-bridges.py` now rejects an attempted attachment when the
inspection candidate's OSM way differs from the existing named structure's
recorded OSM ways. Spatial proximity and a shared name alone are insufficient.

## KP audit

All **8,682 KP records** retain their coordinates, numbers and coverage.
`tests/kp-calibration.test.mjs` verifies continuous 0.1 KP steps, valid geographic
coordinates, severe spacing-jump guards and the **14 existing road-ledger
controls**. The 394 previously calibrated points and all road geometry remain
unchanged.

A separate nearest-polyline audit found maximum distances to the stored road
geometry of 0.071 m (Chugoku), 0.064 m (Hiroshima) and 0.052 m
(Hiroshima-Iwakuni). Sanyo's first recorded boundary, 38.9 KP, is 12.69 m
from the stored line endpoint; all other Sanyo marks are within 1 m. This
boundary is retained until its source position and line coverage can be checked
independently.

Agreement with the app's own road line and ledger controls is an internal
consistency check. It does not establish real-world accuracy between controls,
and does not remove uncertainty from historical drawings or carriageway offsets.
No newly verified KP control was found in this review, so no additional KP
coordinates are moved merely to make intervals look more uniform.

## Deferred rather than guessed

- Sanyo `中庄トンネル` and `金田トンネル` each have two variants labelled `up`.
  Their geometry is well away from the supported mainline and projects to the
  same nearby mainline KP. Verify branch membership and direction before
  changing their portal references.
- Chugoku `椿山トンネル` has substantially different bore geometry in its
  source records. Current OSM ways still carry the same tunnel name. A
  separately verified portal/ledger reference is needed before changing it.

`tests/structure-position.test.cjs` covers both source and built catalogues,
named bridge-path consistency, unchanged representative points, and both
directions' Miyago entry/exit references and aliases.
