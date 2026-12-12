# Single-mainline tunnel ranges (Ver.8-β)

The approved design replaces the colored highway stroke over a verified tunnel range with a pale gray fill, a thin gray casing and stationary diagonal hatching. It always follows one existing KPMAP mainline, even at detailed zoom, and does not draw separate up/down bore lines. The original labels and information content remain available. Bridges receive no range overlay.

`tunnel-ranges-build.mjs` computes the display geometry during the build, using the original portal/path records and the built road geometry. Each candidate bore is projected onto a continuous mainline chain; the closest valid bore is used once per tunnel. Mainline vertices are preserved between projected endpoints. There is no point-plus-published-length estimate, new KP calibration or edit to the source road/tunnel geometry. Endpoint distance is limited to 200m and path-length consistency is checked. Disconnected chains are not joined across gaps over 1m.

Current coverage: 114 tunnel ranges, with 27 catalogue entries retaining their name/point-only presentation. 22 lack portal/path geometry. Five fail the mainline alignment checks: 山陽道 中庄TN・金田TN、中国道 三尾TN・小原TN・萩原TN. Their original positions and KP are deliberately unchanged pending a separate accuracy review.

The generated geometry script is about 49KB before compression and receives the normal content-addressed cache policy. The renderer creates only viewport-intersecting ranges, reuses existing vector strokes, and adjusts widths for route selection and zoom. It uses the same stacking level as highway strokes, immediately after the base overlay pane and before traffic intervals; regulation planning strokes and all existing clickable labels stay above it. Hatching is static and does not add an animation loop. A separate transparent stroke is the accessible pointer/keyboard target; visual strokes remain non-interactive.

`tests/tunnel-ranges.test.cjs` covers dual-bore consolidation, exact mainline projection, unknown extents, disjoint chains, unchanged source data, real 武田山TN coverage, 390px/1280px layer placement, traffic priority, static pattern, reuse and widths.


## Selection (Ver.11-β)

Selecting a TN label, a facility-search result or a hatch stroke opens the same TN popup and highlights its entire verified mainline range with a teal/white outline and two portal markers. If needed, the view fits the complete range with padding. Closing the popup clears the highlight and the mirrored facility-search name. A TN selection never overwrites the current KP or PIN plan. Unknown ranges keep point-only details; no extent is guessed.

The separate investigation of the 27 skipped entries found 18 review-only range candidates (8 name matches and 10 position/published-length matches). A clone-only build produces 132 ranges instead of 114. None of those candidates, representative-point changes, KP changes or mainline changes is applied in this release. The other nine need direction/split handling (上大野2), representative-point review (金近・西下野2), separate carriageway handling (三尾・小原・萩原3), or branch support (中庄・金田2 on 倉敷早島支線).

Names and lengths were cross-checked against https://corp.w-nexco.co.jp/_data/newly/h25/0611/pdfs/01.pdf (2013 inventory; historical), and 金近 against the 2023 official position map https://corp.w-nexco.co.jp/_data/newly/r5/0718/images/map-01.jpg . These checks do not turn OSM geometry into surveyed portal coordinates.


## Click reliability (Ver.11.2-β)

Live-browser hit inspection reproduced a Canvas in omittedLabelDotPane intercepting the entire map rectangle at zoom 15+. Transparent pixels could consume a TN click or choose a nearby omitted KP instead. Dots continue to paint on Canvas, now with pointer-events:none. One compound SVG path supplies only the individual 9px dot hit circles (nonzero fill rule prevents overlapping circles cancelling into holes). Nearest-anchor selection, node reuse, rotation and GPS-follow cancellation are preserved. No per-dot DOM elements are added.

TNs have their own transparent input strokes on pane 420, at least 28px wide (36px on narrow maps), independent of the original gray hatching. They remain below omitted KP hits (430), traffic interval hits (440), regulation geometry (450), and facility/KP labels. Selection, extent geometry and the existing teal/white emphasis are unchanged. The SVG input paths support Enter/Space, are reused with viewport strokes, and are removed together when a range leaves view.

`tn-selection-preview.html` compares ten uncommitted emphasis designs using the same real 武田山TN mainline shape and KP anchors on a clearly labelled schematic background. It supports select/clear/replay, pause, phone width and focused comparison. Off-screen/hidden-page animation is paused and reduced-motion is respected. These proposed visual effects are not installed in the regular map.


`tn-hatch-flow-preview.html` (preview only, Ver.11.3-β) compares six moving diagonal hatch designs: fine/slow, standard, spaced, reversed, white on teal, and a fixed outline with moving hatching. SVG pattern translation loops by exactly one tile period. Direction is decorative rather than a travel-direction indicator. The page supports global speed, pause, replay, phone width and focused comparison; inactive/off-screen/hidden/reduced-motion SVGs pause. It adds no animation to the regular TN controller.


## Selected light-gray moving hatch (Ver.11.5-β)

Approved gray-preview option 1 replaces the teal/white selection outline with a 24px pale-gray interior (#e4e8ea), 26px neutral casing (#9aa5ac), and 3px gray diagonal hatching (#89949b). The hatch tile pitch is widened from the preview's 21px to 32px. It translates one full tile every 3.2 seconds, purely as a selection effect, not a traffic-direction signal. The two portals remain marked. Unselected TNs retain their previous static widths and appearance; clearing a selection removes the wider overlay immediately. No geometry, KP or coverage data changes.

One shared SVG pattern uses native animateTransform; no JavaScript animation loop is added. It pauses when selection is absent, the selected range leaves the rendered viewport, the map leaves the screen, the document is hidden, or reduced motion is requested. Selection layers are reused on ordinary map updates. Existing input paths, keyboard/label/search selection, traffic/PIN priority, mirrored search names and KP state remain unchanged.


## Road-relative hatch and restrained selection (Ver.11.6-β)

Selection now adds only 2px to the normal zoom/route-dependent TN width, rather than using a fixed 24px interior. The selected hatch interval returns to 21px, with the same light-gray colors, 3px stripe weight and 3.2-second period. Unselected hatching also follows the local road direction.

A map-wide diagonal tile can become parallel to a north-east/south-west road. `tunnel-hatching.js` instead builds stripe geometry in longitudinal/transverse road coordinates from the existing projected TN centerline: each stripe crosses at 45 degrees relative to its local road tangent. It clips both ends in road coordinates so stripes do not extend beyond the portals, and follows bends. A single SVG path per visible TN contains the ordinary hatch marks. The selected path uses native SVG d interpolation over 17 phases per 21px period, with fixed command counts and an identical visible stripe set at the loop boundary. Geometry regenerates only on map/selection updates, with no JavaScript animation loop or per-stripe DOM nodes. Motion pause and reduced-motion handling are retained.

Orientation tests cover east-west, north-south and four oblique directions, curve geometry, portal clipping, full-period continuity, selection width updates, native-animation attributes, lifecycle pause, and input/geometry reuse on 390px and 1280px maps.
