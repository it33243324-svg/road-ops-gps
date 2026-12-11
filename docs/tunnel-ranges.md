# Single-mainline tunnel ranges (Ver.8-β)

The approved design replaces the colored highway stroke over a verified tunnel range with a pale gray fill, a thin gray casing and stationary diagonal hatching. It always follows one existing KPMAP mainline, even at detailed zoom, and does not draw separate up/down bore lines. Existing TN labels and facility popups remain independent. Bridges receive no range overlay.

`tunnel-ranges-build.mjs` computes the display geometry during the build, using the original portal/path records and the built road geometry. Each candidate bore is projected onto a continuous mainline chain; the closest valid bore is used once per tunnel. Mainline vertices are preserved between projected endpoints. There is no point-plus-published-length estimate, new KP calibration or edit to the source road/tunnel geometry. Endpoint distance is limited to 200m and path-length consistency is checked. Disconnected chains are not joined across gaps over 1m.

Current coverage: 114 tunnel ranges, with 27 catalogue entries retaining their name/point-only presentation. 22 lack portal/path geometry. Five fail the mainline alignment checks: 山陽道 中庄TN・金田TN、中国道 三尾TN・小原TN・萩原TN. Their original positions and KP are deliberately unchanged pending a separate accuracy review.

The generated geometry script is about 49KB before compression and receives the normal content-addressed cache policy. The renderer creates only viewport-intersecting ranges, reuses existing vector strokes, and adjusts widths for route selection and zoom. It uses the same stacking level as highway strokes, immediately after the base overlay pane and before traffic intervals; regulation planning strokes and all existing clickable labels stay above it. Hatching is static and does not add an animation loop or pointer target.

`tests/tunnel-ranges.test.cjs` covers dual-bore consolidation, exact mainline projection, unknown extents, disjoint chains, unchanged source data, real 武田山TN coverage, 390px/1280px layer placement, traffic priority, static pattern, reuse and widths.
