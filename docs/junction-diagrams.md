# JCT official diagrams

Test release Ver.7-β adds the NEXCO West official junction drawings to existing facility popups. The popup thumbnail opens an accessible native dialog; the full drawing loads only on demand. The dialog supports fitted and enlarged views, scroll, Escape/close, an official PDF link and image-error recovery. Opening or closing it does not change KP selection or map center.

17 exact-name junctions are covered. Sources were resolved from the official Chugoku/Kansai regional image-map links and rasterized intact from their one-page PDFs. `assets/jct-maps/sources.json` records the URL, PDF checksum, dimensions and retrieval date. WebP thumbnails and large images total about 2.5 MB on disk; no images load at startup. Matching is restricted to JCT items, so an identically named IC never receives a JCT drawing.

大竹JCT and 勝央JCT remain ordinary facility popups because matching diagrams were not verified in the two official regional collections. No unrelated drawing is substituted. Existing coordinates, KP data and facility classification are unchanged. IC diagrams and TN range styling remain research/preview work, and bridge range rendering is deferred.

Validation: `tests/junction-maps.test.cjs` covers all source/image mappings, unknown/IC matching, 390px and 1280px popup interactions, enlargement, error recovery, repeated opening and closing without map motion. Build and full application regression suite are required before staging deployment.
