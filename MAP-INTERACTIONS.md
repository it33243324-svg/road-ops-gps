# Map controls and traffic display

## Map selection, section details and traffic history

A click on empty map background clears the ordinary KP selection, header KP,
selected-label state and Google Map action, and notifies the ruler. Clicks on
KP labels, marker hit areas, controls, popups, PIN controls and coloured-section
hit strokes keep that selection. PIN inputs/display state are independent.

Map/cluster priority is closure (including IC/ramp closures), jam, accident,
broken vehicle, falling object/other, then work/regulation. Jam icons remain
the car symbol even when the cause is construction. Winter-tire sections fade
road colour/orange; explicit speed restrictions fade road colour/yellow.
The speed category and full-width ５０キロ規制 detail are recognised; rain/fog
alone never invents a speed limit.

Same-road, same-direction, same-kind ranges touching/overlapping within the
small KP/endpoint tolerance are connected. Different speed limits, carriageways,
roads and separated intervals remain distinct. Transparent 26px-or-wider SVG
hit strokes sit above roads but below labels/icons; clicking opens one popup
with the complete connected span and original reasons/subsections. Coincident
restrictions on that road are also listed. Paint stays at normal road priority.
Visible section endpoints get icons at about 150 screen pixels of interval
length; longer paths add intermediate anchors about every 260 screen pixels.
Only anchors on visible segment runs are mounted, duplicates near primary icons
are omitted, and the same priority chooses clustered representatives. Small
pans reuse marker nodes. Additional icons do not inflate the source event count.

The right side of the traffic header opens a local history panel. The current
snapshot is recorded as initial entries, then new/change/clear entries are
appended only for actual content changes. Retrieval failure does not clear old
traffic and is recorded once until recovery. Up to 500 public traffic entries
are kept in versioned localStorage, without GPS or credentials. Saved entries
survive closing; a new page establishes a fresh baseline rather than inferring
events during its closed interval. Denied/full storage leaves an in-memory log.
Hidden-tab timers attempt log-only collection without map redrawing, subject
to browser/OS suspension. Closing the page stops this client collector.
Build date (Japan time) and short Git commit appear in small text to the right
of the logo; version.json contains the same identity. Preview branding remains.

## Traffic interval colour changes

Jam/closure sections retain the existing white edge and one-second fade at
normal road priority with traffic icons intact. Jams alternate road colour/red;
closures alternate black/red on every road, without a road-colour phase.
Two recognised named endpoints supply a road-following interval as before.
The API also preserves iHighway's separate jam `distance` field as validated
`jamLengthKm` and fills an empty detail with that distance in km. A one-place
jam report such as 本郷IC付近 now uses that reported length to trace upstream
from its reference point along the recorded road. Local increasing KP establishes
up/down orientation even when route geometry is reversed; physical road distance
determines the drawn length. The icon remains at its existing reference point.
These inferred intervals carry `mapPathApproximate` and `reported-jam-length`
internally, since a facility marked 付近 does not provide an exact jam-head KP.
Unknown length, direction or location does not create a data-level jam interval.
Tracing stops at missing geometry/recorded road limits. Schematic map X/Y is
never treated as latitude/longitude, and passing-time sections are not mistaken
for congestion extents.

The display intentionally covers about 115% of a resolved interval, per the
user's visibility preference. Zoomed-out views extend that road-following stroke
to at least about 72 CSS pixels where recorded geometry permits. A known point
without a resolved range also receives a local road highlight of this screen
length; it does not acquire a reported distance or exact interval in the data.
Road boundaries borrow available room on the other side and never extend beyond
recorded geometry. Zoom updates adjust the same three SVG paths so the fade
animation keeps its phase, with road-width scaling and red/black colours intact.
The existing icons stay at their reference locations. These expanded display
strokes are approximate and are not measurements of the actual restricted span.

## Facility name search

The separate upper-toolbar search covers named IC/SIC/JCT/SA/PA facilities,
tunnels, bridges and other named facilities in the existing four-road data.
It works at any map zoom, including names whose map labels are hidden.
Partial names, existing aliases, full-width text, Latin case and TN/トンネル
are matched locally. Road names can be combined with facility names to narrow
results. Duplicate nearby same-name records are merged; different roads and
distant same-name locations remain separate. At most 20 results are rendered,
with a total count and narrowing prompt. KP numbers are not indexed or searched.
Numeric/KP-only queries point users to the existing KP input.

Choosing a result by touch, click or arrow keys/Enter stops location following,
centres the map on its recorded coordinate at zoom 16 or closer, and opens a
named location marker. It preserves the existing numeric KP selection and PIN
inputs. Escape/outside focus closes suggestions; clear removes the search
marker. IME confirmation does not accidentally select a result. The index is
built once from existing loaded data, without extra network requests or timers.

## PIN regulation aid

The single 規制 action is immediately after Google Map, including fullscreen. It opens
a nonmodal draggable window in the upper right of the map on desktop, or a
centered modal on viewports up to 700 px. Native dialogs are preferred; the
fallback locks background siblings with inert and restores their prior state,
focus and page scrolling on close or resize. Escape closes PIN first.
Enter moves through emergency phone → stand start → taper start → end, skipping
the read-only taper end and all taper-distance controls. From end it focuses
the enabled View regulation section button, without activating it. IME
composition and held-key repeats do not advance fields.
The bottom View regulation section action fits the actual three section paths
to the map with one additional full zoom level of breathing room beyond the
previous padded fit (whose cap is zoom 17), reserving space for the desktop input window. It
keeps that desktop window open and closes the mobile modal before showing the
map. The final zoom is computed before navigation, with one fit and no intermediate
tile requests; repeated clicks keep the same overview and respect minimum zoom.
The × action closes the window; the former lower Close button is removed.

The PIN window has its own road selector, synchronized both ways with the
main map road selector. The automatic up/down result stays beside it, with
regulation distance on the following row. One current set of inputs is
shared across road selections: switching either road selector preserves all
entered KP values, taper distance, custom/preset mode, zero and blank fields.
The selected road changes only validation, direction and map/ruler geometry.
Unrecorded KP is reported without clearing or clamping the numbers, and returning
to a road keeps the current edits rather than restoring an older road snapshot.
The last inputs, road, taper mode, selected save slot and display state are saved in localStorage and restored after closing/reloading the same browser. Only entered values are stored; taper end, total, coordinates and direction are recalculated. New users start with blank KP inputs and 300 m taper distance, with 200 m and custom choices. Storage failure leaves editing usable and is shown in the PIN window. A separate versioned localStorage record holds at most three explicit snapshots. Header buttons 1/2/3 load a populated snapshot or select an empty destination without clearing current values; the save button registers or explicitly overwrites that destination. Editing the automatic last-input draft never overwrites snapshots. Unsupported/corrupt stored records are ignored.
Taper end is read-only. Direction comes from taper start to end, falling back
to stand start to taper start while the end is blank. Increasing KP is 下り on
the four supported roads, as in the existing current-location rules. Unknown
direction remains 未判定. Taper end adds/subtracts meters/1000; regulation
distance is the absolute difference between end and taper start.

Five full-name labels and numbered pins share the three section colors with
the ruler. Fractional KP uses adjacent recorded 0.1-KP anchors; gaps and values
outside the route are rejected. Points snap to the existing road geometry
within 150 m, and section paths reuse the existing road interval helper.
Invalid ordering or an overlong taper suppresses section lines. Individual
recorded points can still be inspected. The 18 px colored strokes with white
edges overlay the normal road line while traffic icons remain in their panes.

Each outer launcher is one whole button labelled 規制. Clicking opens the editor
when closed, and clicking again closes it, including when its overlays are hidden.
Both launch locations share the open state and update their accessible action
labels together. A single labelled
switch inside the editor controls display on both map and slider; the separate
outer power button is removed. Both launch locations share the same display
state: enabled shows an emerald button with the same glow/ripple rhythm as
KP/Google Map; disabled removes effects and hides all regulation map/ruler
overlays without erasing inputs or snapshots. Switching leaves the editor open;
opening/closing never changes display state. The editor is titled 規制補助 and
retains the existing storage keys and values. Viewing a regulation section
explicitly turns display on. Point labels navigate to the
exact calculated point and highlight the corresponding field without changing
the normal map KP selection. If there is no normal selection, the ruler can
use the first plan point as its reference; regular slider gestures still
commit through the existing recorded-KP picker. Plan labels use extra rows
above the existing facility/number bands and do not abbreviate the five names.
Map labels reuse their DOM and update on animation frames only after changes.
There are no polling timers or additional network requests for PIN.

## KP slider

The slider sits directly below the map and above traffic information,
with a small inset from the page edges. Smaller KP values are on the right.
It uses only the selected KP; all widths default to ±5 KP. A shorter road, including the 0–1.5 KP Hiroshima–Iwakuni
dataset, fits its complete recorded extent to the available width with 16 px
at each end. That fitted axis stays still while the selection handle moves.
Swipes and horizontal wheel gestures reveal the rest of the
same road, stopping at the first and last recorded KP. Selection always uses a
real 0.1-KP record, preserves zoom and goes through the existing KP picker.
Only releasing the ruler or tapping it navigates the map. Nearby destinations
animate; jumps beyond the viewport go directly to the destination to avoid
requesting tiles for the entire path. Dragging reuses the
tick group. Only whole KP values have printed numbers; half KP and 0.1 KP
retain four tick strengths. Integer KP numbers use three levels: 20 px/boldest for multiples of 10,
17 px/bold for multiples of 5, and 14 px for the other integers. Facility names
are 17 px in two 28 px rows; the default row sits closer to the rail, with a
second row above it when names conflict. Bottom padding inside the frame is
reduced to 9 px and the gap before traffic information to 4 px. The road/KP readout sits below the rail in a pale
red callout joined to the large red handle by a red neck and pointer. They move
and scale as one selection object; at fitted-road endpoints the callout stays
inside the viewport while its pointer remains aligned with the actual KP.
The callout can also be dragged; tapping it retains the current KP. Focus
feedback stays on this selection object without framing the entire slider. The road-colour track is thicker and strengthens during input.
IC/SIC/JCT/PA/SA names share the next-facility projection cache
and stable rows, without stems; their labels use blue/teal/purple/green/amber
accents. Combined PA/SIC and SA/SIC labels keep their service-area colour.
TN/bridge and traffic events are omitted.
The upper next-IC/PA panel is temporarily hidden by the build-time
`showNextFacilitiesPanel = false` switch in `traffic_patch.mjs`. Its code and
shared facility projection cache remain available; set the switch to true and
rebuild to restore its previous display.
Map attribution sits inside the lower right of the map beside the scale, so
it remains visible in fullscreen without a separate row above the slider.

External KP selections and ruler selections both update the selected reference.
The slider has no reference selector, GPS reference mode or reset button; GPS
controls elsewhere on the map are unchanged. Arrow keys move 0.1 KP (0.5
with Shift), Page Up/Down move 1 KP, and Home/End choose the recorded endpoints.
Settling, a brief sheen and a selection halo run only on interaction; reduced
motion and hidden/offscreen state suppress animation.

The traffic list keeps the 20 km default and all existing radius choices. Incidents
and other traffic information appear in the upper section; construction and traffic
regulation appear in the lower section. Each section sorts by distance from the
current GPS location. Each map event has its own marker at its resolved point;
there is no clustering. Separate panes enforce front-to-back priority:
closure, accident, broken vehicle, falling object, other, construction/regulation.

The red time is **KPMAP's successful fetch time, in Asia/Tokyo**, not an incident's
occurrence time. The iHighway area07 records inspected on 2026-10-03 contain only
title, direction, reason, detail and schematic coordinate fields. They do not
provide occurrence times. No guessed event age or browser first-seen time is shown.
The display helper accepts only an explicit absolute `occurredAt` timestamp if a
future validated source provides it. A failed update preserves prior data and its
timestamp, marks the failed refresh, and retries at the normal schedule.

Traffic refreshes every minute while the page is visible. Returning to the
page refreshes if the last successful fetch is at least 30 seconds old; coming back
online also refreshes. Mobile browsers can suspend hidden tabs or locked screens;
this is not a background service or push-notification implementation.

Small white dots for omitted labels are hidden below zoom 15. At zoom 15
and above, omitted KP anchors remain selectable and recover their KP label.

## Background map recovery

Failed tile images are retried after 1.2 s, then 4 s; a pending request gets 15 s
before replacement. Each coordinate gets at most two automatic retries while
retained. Only visible tiles at the current tile zoom are retried; successful
images, geometry, provider and cache URLs stay unchanged. Movement, hidden tabs
and offline state pause recovery. Returning online renews the retry budget.
One timer exists only while a visible request needs recovery; no idle polling,
whole-layer redraw or loading overlay is added. Leaflet 1.9.4 grid internals are
used only to remove those failed coordinates and refill the grid. Layer removal
and map teardown clear recovery listeners and timers.

Both Google Map buttons use one shared handler and the selected KP's exact coordinates. iPhone/iPad (including desktop-style iPad browsers and standalone web apps) first navigate to the official comgooglemaps app URL in the current context. A hidden/pagehide event permanently cancels the fallback, including after returning from the app. A foreground unsuccessful attempt falls back once to the standard HTTPS Maps URL after 1.8 s. Blur, lost focus, or a suspended/late timer makes the result ambiguous: show a same-context web link instead of automatically creating a second destination. A pending attempt is shared by rapid same-location taps and replaced/cancelled for a different location. Browser code does not claim to query native app installation.
Android Chromium browsers use a Google Maps intent with an encoded browser_fallback_url handled by the browser itself; other mobile browsers retain a same-context universal URL. Desktop opens one separate tab with noopener and never retries a null return. Mobile never uses window.open, a blank popup, or an iframe to launch the app.
References: https://developers.google.com/maps/documentation/urls/ios-urlscheme and https://developer.chrome.com/docs/android/intents

The map has a permanent 2 px blue-grey border (#9ab1c1), including fullscreen.
The browser focus outline is suppressed on the map container only; keyboard
panning and focus styles on its controls remain available. Border-box sizing
keeps the border within the existing map width and fullscreen viewport.

## Controls (below zoom and the existing red location button)

1. Fullscreen: native Fullscreen API where available, CSS viewport fallback otherwise.
   Escape / the same button exits. The selected KP's existing Google Map action
   stays available in fullscreen. Fullscreen preserves map state and KP selection.
2. Follow: center on fresh accepted GPS updates, preserving zoom.
3. North / heading-up: use the last recently confirmed vehicle direction to put
   travel at the top; toggling back resets north to the top. Heading-up enables
   follow. Manual pan, KP input/jump, route changes and traffic-card navigation
   stop following so user exploration is never undone by the next GPS update.

GPS remains high accuracy and now requests uncached fixes (`maximumAge: 0`).
Old/out-of-order results, implausible leaps and briefly degraded accuracy are
filtered. Only tiny stationary jitter is damped; moving vehicles retain their GPS
coordinates. No artificial road snapping or promise of hardware precision is made.
The vehicle direction gate (40 km/h or more for at least 30 seconds of continuous good fixes) is
preserved; walking never changes travel direction. Position marker/wave DOM is
reused so GPS updates do not restart its ripple animation.

## Rotation dependency

Vendored `@tomickigrzegorz/leaflet-rotate` 0.3.0 (MIT), npm tarball integrity verified,
https://github.com/tomickigrzegorz/leaflet-rotate . Original minified code and license
are in `vendor/`. A separate `map-rotation-compat.js` shim supplies the map argument
when Leaflet 1.9.4's Canvas renderer calls Renderer.onAdd without it. Upstream vendor
code is unchanged. Keep the license with the bundle.

## Verification

```sh
npm install
npm run build
npm test
```

Build in a fresh checkout: the original patch-based build edits `build.mjs` in place.
Tests use the actual 42-event fixture solely in tests. DOM regression checks load
the real Leaflet code and the complete generated page; canvas drawing is stubbed,
so public-browser visual verification is also needed. GPS motion is simulated only
in tests. Coverage includes separate markers, nearby radius, ranking/distance,
unknown occurrence times, fresh GPS, walk/car direction, rotated coordinate
projection, KP click/input/jump/Google controls, 135 existing facility labels,
follow/manual-pan, fullscreen fallback and refresh-failure recovery. Live GPS
precision and mobile OS fullscreen behavior still depend on the user's device.

Fullscreen controls move 10 px inward, respecting device safe areas; the Google Map action sits beside zoom with the original selection ripple. F toggles fullscreen outside editable fields; Escape still exits. Location road/direction/KP occupy one row. Custom KP, location and traffic panes share the upright marker stacking context, with traffic above KP and its popups above labels. Direction confirmation shows 判定中; errors and insufficient evidence show 取得できません. Speed below 40 km/h or gaps over 10 seconds restart the 30-second confirmation. The API requests uncached upstream data; one-minute polling is independent of the upstream publication schedule.

The slider has a display-range selector for ±7, ±5 and ±3 km. Its label is スライダー倍率 and all devices default to ±5 km; after choosing, the range survives responsive resizes and road changes. Range changes keep the actual KP selection and map position. A shorter recorded road still fills the available width and is marked 全区間.

PIN manual fields use a pale amber empty state and 未入力 placeholder; zero is a value and calculated fields stay neutral. PIN section layers, ruler labels and leader lines are retained across edits, and an unchanged map view does not reproject PIN points. Offscreen/hidden rendering pauses until visible. Road endpoint projections use a bounded cache per immutable road chain.

While the slider changes through a drag, a bright stream and three moving chevrons emerge from the actual red handle in the physical drag direction. The effect follows pointer reversal immediately on both the scrolling normal axis and the fitted short-road handle, even though their KP changes have different signs. It stays inside the track band so names and KP numbers remain visible. Wheel feedback follows the moving track/handle; tap and keyboard feedback points toward the requested KP. No direction words are displayed. Feedback disappears after 450 ms without movement and clears on cancellation, hidden/offscreen state, range changes and teardown. Only the retained light/arrow layer animates, using transform/opacity; reduced-motion retains a static directional cue.

PIN inputs follow the regulation sequence vertically: emergency phone, stand start, taper start, calculated taper end, end, then taper-distance controls. The four section endpoints are linked by a continuous colored rail with the three phase names and computed individual distances between them. These colors match the existing map/ruler sections. Enter still skips automatic fields and taper-distance settings.

The slider倍率 control lives inside the framed plot. The lower border stops just below the ticks; the connected road/KP readout hangs below that border at its original size, into a reserved area at the top of the traffic frame. Only that readout extends pointer interaction below the frame; the full-width transparent range is limited to the 122 px track area, leaving traffic controls usable. PIN rows and their leader SVG share the same shifted chart origin.

The initial map height is fitted to the actual header/toolbar position, the visible ruler frame height and the visible viewport, with a 16 px bottom gap. Header wrapping, PIN rows, resize, fonts and fullscreen exit trigger a coalesced recalculation; page scroll is excluded from the document-top measurement. Editing a number or opening the phone PIN modal pauses fitting to avoid keyboard-driven resizing. Only changed heights invalidate Leaflet size, preserving zoom/center. The explicit PIN overview action refreshes this height before fitting its section, so a newly visible PIN row cannot crop the destination afterward. Extremely short windows retain a 160 px usable map and can scroll.

Mouse-wheel zoom uses the existing Leaflet 1.9.4 per-map handler and its 40 ms input batches. Input magnitude and OS pixel/line/page units no longer determine the zoom distance: each nonzero batch requests exactly one zoom level in its net direction, respecting map limits and retaining the pointer anchor (or center mode). There is no accumulated zoom backlog. This instance override leaves pinch/fractional zoom, buttons and other map instances unchanged. Disable/unload clears pending input and restores the native methods at teardown.

When visible PIN point labels provide room, the スライダー倍率 control is packed into the same row as those labels. Its measured width is reserved in the packing layout, so there is no separate empty strip above the PIN labels. Narrow layouts that cannot safely share retain the dedicated control row. Control measurements are cached across ordinary edits and drags; PIN and control slots never overlap.

### KP / traffic hover (approved previews 1 + 3 + 4)

On a fine mouse pointer, KP labels and all traffic pins lift 3px, scale to
110%, and show a single 0.6s sheen pass per hover entry. The existing traffic
sheen remains. Individual `translate` / `scale` properties compose with
Leaflet position, zoom-based size, and selected KP transforms. No per-marker
listeners or animation timers are added. Touch does not acquire sticky hover;
reduced-motion mode retains the pointer cue without movement or a new sheen.

### Stable map cursor and KP selection layout

The map and all its descendants keep the default arrow, including controls,
markers and the dragging state. Hover lift/scale/sheen remains unchanged.
The status message below the map reserves a fixed 18px text line (with the
existing padding) when empty, selected or cleared. Long messages ellipsize
instead of changing page height. The overview viewport budget now includes
that message box, so the ruler still fits and selection does not resize the
map or shift following content.

### Facility popups, keyboard and Hiroshima-Iwakuni ruler direction

IC/PA/SA/JCT, TN and bridge map labels open a Leaflet popup without automatic
map/page panning. Search uses the same detail content. Available catalogue
geometry supplies approximate entrance/exit KP and geometry length; absent
values are omitted. No external geometry is fetched or coordinates edited.
Facility and structure labels share the approved hover lift/scale/sheen.
`/` focuses facility search and `K` focuses KP input. Editing, composition,
modified browser shortcuts and the modal regulation window are excluded.
Left/right on a selected map KP steps 0.1KP along the ruler's screen direction;
without a selection Leaflet retains normal keyboard panning.
Only Hiroshima-Iwakuni is left-to-right increasing KP. Its ticks, facility/PIN
labels, segments, readout, pointer/wheel interactions and keys share this axis.
Other roads remain right-to-left increasing. Server-side traffic history
collection (idea 1) is not added; existing local history remains.

Facility/TN/bridge popup selection mirrors its full catalogue name into the
facility search input. Closing that selected popup (X, empty-map click or
removal) clears the mirrored name. Switching facilities replaces the name;
a newly typed search is preserved when an older popup closes. The search clear
button also closes the selected facility popup. KP/PIN inputs are independent.

Keyboard KP stepping uses a 0.95s map pan with quintic ease-in-out (gentle
start, faster middle, gentle finish). The selected KP/input update immediately.
Slider navigation now also uses this motion, under the Google Slide behavior
described below. Leaflet 1.9.4's native pan lifecycle is retained; a scoped
`_panAnim._easeOut` adapter restores the original curve on completion or stop.
Repeated keys replace the in-flight pan rather than queueing moves. Distant
jumps and reduced-motion/hidden/offscreen cases retain nonanimated behavior.

### Google Slide / グーグルスライド

User term for the eased map movement tied to KP navigation. The slider now
updates the selected KP/header/map while dragging (coalesced at 120ms), as well
as on release. Live pans take 0.45s and retarget continuously to the newest destination;
release eases the same movement into a 0.95s settle. Taps, native range input, horizontal wheel and keys share the settle.
Pointer cancel restores the gesture's starting KP. Vertical page scrolling is
not a selection. Road changes, deselection, manual map gestures, page hiding
and unload clear pending live work. Existing far-jump/reduced-motion guards
and Hiroshima-Iwakuni's opposite axis remain in force.

Held arrow keys and rapid taps (under 180ms apart) use the live Google Slide
path too. KP/input update on each key; the map coalesces the newest destination
while each 0.45s glide finishes. Entering repeat mode interrupts the initial
single-key 0.95s pan once, rather than restarting it for every key. Key release
(or 180ms without a further repeat) settles on the final KP over 0.95s. Both
map selection shortcuts and range-input keys share this behavior; pending key
settles are cleared with other navigation cancellation/teardown.

Road casings use the existing light selected-road white rather than black, so
selection/redraw cannot expose a black road rim. Geometry/width/order and
traffic warning colors remain unchanged. Road SVG/canvas browser focus boxes
are suppressed independently of keyboard-control focus styles.
Up/down keys zoom the map by one level (including with the ruler focused),
clamped to map limits. They do not pan or alter the selected KP. Text fields,
selects, editable content, IME, modified shortcuts and regulation inputs retain
their normal input behavior.

Google Slide live follow now retargets the in-progress native Leaflet pan,
rather than waiting for a pan to stop before starting another. It reuses the
same RAF/event/tile lifecycle and samples incoming targets at 120ms. A bounded
monotone Hermite curve carries the current forward velocity into the newest
direction; release retargets the same pan into a 0.95s settle. The original
native easing is restored on completion/cancellation. This Leaflet 1.9.4
adapter uses the same pinned PosAnimation state as the existing easing hook.
Slider travel within four viewports animates on narrow/high-zoom screens;
more extreme jumps retain the tile-safe immediate fallback.

Facility coverage 2026-12-11 appends 22 TN / 288 bridge inspection reference
points, with provenance, nominal length and an explicit unknown-extent flag.
All prior points/paths and KP coordinates are preserved. New entries participate
in existing viewport-culling, search and popups, without inventing endpoints.
See docs/facility-coverage-2026-12-11.md and facility-additions-review.json.
Combined PA/SA/BS+SIC names also match smart-IC aliases in facility search.
