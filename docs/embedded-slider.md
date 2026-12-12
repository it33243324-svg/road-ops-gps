# Reversible slider placement (Ver.11.4-β)

`ui-layout.json` sets `sliderInMap: true`. To restore the previous layout, set it
to `false`, rebuild and deploy to staging. No geometry, selected KP, PIN draft or
saved plan needs migration. The original outside-map CSS and viewport fitting
remain available. `KPMAPKpRuler.setEmbedded(false/true)` switches placement without
recreating the slider, for verification and review.

The existing slider is placed directly inside the Leaflet container, at its
bottom. Its frame includes the hanging selected-KP readout. The map height uses
the previous map-plus-slider viewport budget instead of subtracting the slider a
second time. At short heights it reserves at least 160px above the dock. PIN rows
can extend this minimum; fullscreen can scroll a tall dock.

The nearest-KP window sits above the measured dock height. Scale and map credit
share a separate row between that window and the slider. The Ver.11.5-β background uses a 72%/58%/70% white-to-cool glass gradient,
a fine reflective rim, inset highlights and a quiet outer shadow. Supported
browsers blur only this dock by 8px (5px on narrow screens), with mild saturation;
unsupported browsers use a more opaque 86%/77%/83% fallback. Numbers have a fine
white backing stroke; controls, labels and readout retain stronger contrast.
No continuous gloss animation or full-map blur is added.
Map labels and regulation pins remain beneath the dock, while the regulation
editor stays above it. Pointer and wheel propagation is stopped at the slider
boundary so selection and dragging never trigger map gestures or empty-map
deselection. The existing slider navigation/follow logic is preserved.

The independent `tn-grey-wide-preview.html` compares three gray variants of the
approved-for-exploration hatch option 3. It retains the 21px pitch, 3px hatching
and 3.2s period, with selected-only 24/28/32px widths vs a normal 16px. This comparison page remains historical; option 1 with a wider 32px hatch
pitch is installed for TN selection in Ver.11.5-β (see tunnel-ranges.md).
