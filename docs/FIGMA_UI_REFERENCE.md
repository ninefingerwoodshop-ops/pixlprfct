# Figma reference

Current direction, from the owner on 2026-11-30:

> I don't need it to look precisely like Figma. I just need all the tools Figma has, plus the ones we built in.

PixlPrfct must offer every Figma tool and workflow, plus its own tools, in an
interface a Figma user finds familiar. Live Figma is the reference for what a tool
does, its options, states and interactions, and roughly where it lives. Exact
dimensions, radii, spacing and colors are no longer required. The measurements
below remain useful records, but a visual difference alone isn't a defect to fix.
See `AGENTS.md`.

This replaces the earlier direction of 2026-10-28, kept here for history:

> I want pixel-perfect from what Figma has. We're probably going to add a whole bunch more tools they don't have, but I want it to look exactly like Figma's.

## Bottom toolbelt

Observed groups: Move (Move, Hand, Scale), Region (Frame, Section, Slice), Shape (Rectangle, Line, Arrow, Ellipse, Polygon, Star, Image/video), Creation (Pen, Pencil), Type (Text, Text on path), Code (Code, Spec), Comment (Comment, Annotation, Measurement), Actions, and the Draw/Design/Motion/Dev Mode segment. Plugins are excluded at the user's request. Frame and Design mode must have distinct icons, as must the other mode controls.

## Motion reference

Observed in the live Figma file at a 1248 × 914 viewport:

- Timeline is docked across the bottom of the whole editor, not a floating card over the canvas.
- At the observed size, the timeline begins at y=714 and is 200px tall. It has a resize handle and collapse control.
- The canvas, sidebars, and inspector end above the timeline. The floating toolbelt sits above it, with roughly a 12px gap.
- Left track column aligns with the left sidebar boundary (x=298 in this view).
- Timeline header contains Play, auto-keyframing, current time, duration, time format, and Loop. No transform form belongs in this header.
- Time ruler sits beside these controls, with major and minor ticks, a blue scrubber head, and a vertical playhead.
- Tracks and diamond keyframes occupy the body. Keyframes can be selected, moved by dragging, and added by double-clicking. Zoom controls sit at the lower right.
- Right inspector switches to Motion and contains Animations, Transform (Position, Scale, Rotation), Layout (Width, Height), and Appearance (Opacity, Corner radius). Diamond controls add/remove property keyframes.

Reference colors follow the selected Figma theme. Match like-for-like themes when comparing. Recheck the live interface rather than treating these viewport-specific measurements as universal constants.

## Verification

Compare screenshots at the same viewport and theme. Check expanded and collapsed states, hover/selected states, keyboard input, resizing, timeline scrolling/zooming, switching modes, and document persistence. Document any remaining functional or visual differences instead of claiming parity.

## Current verification — 2026-10-28

The Motion view now uses the measured full-width dock, 200px starting height, 48px ruler/control header, property tracks, and right-hand transform inspector. Frame and Design mode have separate icons.

Verified in the local browser: moving a Position keyframe without moving the other property tracks, editing a position value at the playhead, scrubbing to the end, resizing with the keyboard, collapse/expand, timeline zoom, and switching between Motion, Design, and Dev Mode. Design restores its paint sections and the full-height canvas. Text-on-path creation and editing also work in the toolbar flow. The focused JavaScript checks (35) and Rust tests (3) pass.

This checkpoint was not certified as pixel-perfect. The local editor has since adopted the dark theme; the later inspector audit below records same-theme measurements. Motion also still needs parity for named animations, easing/curve editing, audio, and video export. Escape cancellation is implemented for keyframe and resize drags but has not yet been exercised in the browser. Keep these differences explicit during subsequent work.


## Dark palette and paint picker (2026-10-28)

The user selected Figma's dark appearance for the entire app. Shared chrome uses
`#2c2c2c` surfaces, `#383838` fields, `#444444` borders/hover, white primary text,
`#b3b3b3` secondary text and `#0d99ff` accent. The workspace is `#1e1e1e`.
Document fills, image pixels, export colors and project previews retain their
saved values. Projects, account/setup, menus and workspace tools share these tokens.

Live Figma picker measurements at 100% zoom: 240px wide, 12px corners,
40px header, 41px paint-mode toolbar, 16px content inset, 208px square spectrum,
24px fields/actions, 16px swatches in nine columns with 8px gaps. Gradient overview
uses a stop strip and 32px stop rows; editing a stop opens a second picker to the
left. Mode changes keep the top fixed; growing content scrolls within the viewport.

The current picker includes all six paint types, but complete Figma feature parity
is not claimed. AI image generation, shader-library creation workflows, and
per-gradient-stop variable bindings still need separate implementation.

## Right drawer audit (2026-10-28)

See [RIGHT_DRAWER_AUDIT.md](RIGHT_DRAWER_AUDIT.md) for measured Design section
geometry, browser checks, bug fixes, test results, and the remaining parity gaps.
The core text inspector now matches the observed section and field coordinates.
This is not a claim of complete visual or functional parity across the drawer.

## Section labels and Grid access (2026-10-29)

The user explicitly requests label-click collapse/expand for right-drawer
sections, without disclosure chevrons. This is an intentional interaction
extension to the Figma reference. Collapsing settings never disables their
document properties. Header add actions stay independent and reveal the section
when adding a paint, effect, or layout guide.

The user then requested a Layout header menu with **Flexbox** and **CSS Grid**.
Grid tools live inside Layout and collapse with it. Flexbox exposes horizontal
and vertical flow; the menu also removes an existing layout. Section hover
backgrounds extend across the drawer instead of ending at the label button.
These choices intentionally extend the reference UI.

Browser verification covered enabling and switching layout types, changing
columns and checking generated CSS after reload, label and keyboard collapse,
saved collapsed states, and adding paints/effects/guides from collapsed sections.
General CSS editing is available for every layer through **CSS & responsive
layout → Edit CSS**; see [CSS_EDITING.md](CSS_EDITING.md).

## Administration (2026-10-29)

The live team Admin console was inspected in Dashboard, People, Content,
Settings, and the invitation dialog. See [ADMIN_CONSOLE.md](ADMIN_CONSOLE.md)
for the measured geometry, implemented workflows, authorization, and remaining
parity limits. Admin is reachable from Projects in both server and static builds;
the local build exposes database setup without implying that a server is connected.

### Reusable effect styles (2026-10-29)

Inspected the live Figma desktop interface in Booking & Scheduler and Territory Track Design System. The Effects header uses the four-dot Apply styles button followed by Add effect. The Effect styles picker has a title, create (+), close, search, and style list. The live Edit effect style panel measures 304 CSS px wide, with a 40 px header, 136 px checkerboard preview, 112 px white circular sample, 16 px content insets, and 24 px name/description controls. Name and Description use a 96 px label-plus-gap column; Properties contains the same editable effect rows as the layer inspector. Create new effect style adds a Create style footer action. These observations are implemented with the shared settings popover, inputs and custom dropdown controls. The picker offers imported styles already present in the document; library publishing and importing continue through Manage libraries.

Reference captures: `figma-edit-effect-style.png` and `figma-create-effect-style.png` in the October 29 task artifact folder. No Figma style content was modified during inspection.

## Components and variants — live reference 2026-10-29

Inspected the native Figma app in Territory Track Design System, button page:
https://www.figma.com/design/wsDTBgrzPpnKyaJlMOakOG/Territory-Track-Design-System?node-id=10-607
The selected set has four-diamond layer/canvas glyphs, a purple dashed boundary,
and a purple variant-count badge. Its 241px right inspector has a 16px inset,
a 13px component title, a diamond-plus Add variant button, and a Properties list.
Rows are 208px wide and 24px high, with 8px gaps, 11px text, a hollow diamond,
property name, and muted comma-separated values. Clicking a property name edits
it inline. A selected main instead shows Current variant, a select-set action,
and two-column property-name / editable-value fields.

Create property → Variant opens a 304px popover to the left of the inspector:
40px title bar, 16px content inset, Name and Value fields, default Property /
Default values, and a right-aligned Create property button. Use the shared
settings popover and custom dropdowns. Interface colors are #2c2c2c and #383838;
component canvas paint remains authored document data.

Verification: the updated editor's title measured 13px, property rows 208×24px,
action buttons 24×24px, and inspector inset 16px. Browser interaction verified
creation, combining, renaming, multiple properties, instance switching, Assets
grouping, and reload persistence. This is the core variant-authoring workflow;
advanced Figma component features and whole-interface pixel parity are not
claimed. The existing editor panel remains 240px wide.

## Text alignment — live reference 2026-10-30

Inspected the native Figma Territory Track Design System button page at 100%
zoom, label node `10:609` within main `10:608`. Its Open Sans SemiBold 14 label
has a 14px line-height/text box, centered at y=13 inside a 40px parent. The
typography inspector exposes horizontal and vertical alignment independently.
The existing PixlPrfct design uses different authored dimensions (including
16px text in 42px buttons); those document choices were preserved.

The PixlPrfct canvas painted fixed-box labels about 4px above its CSS preview:
it used a top-origin font baseline and omitted the final line's leading from
text measurement. It now uses full line boxes and a measured alphabetic
baseline for Canvas/SVG, with the same vertical offset in inline editing.
Canvas and CSS screenshots of the actual Button page at the same 90% zoom
confirm the visible shift is gone. Reference and result captures are in
`.local/ui-audit-2026-10-30/`. Automated checks cover line wrapping, blank lines,
top/center/bottom offsets, Hug measurements and baseline alignment.

No new inspector layouts were introduced in this patch. Text-style and shadow
variable authoring is available through MCP; corresponding inspector pickers
remain a separate parity gap. Headless font metrics are approximate, and this
comparison is not a claim of exact rendering for every font/platform.

## Frame enclosure — live reference 2026-10-30

Tested in the native Figma app on a temporary page (removed after inspection).
Drawing a 100 × 75 frame around an existing 50 × 25 rectangle nests the rectangle
without changing its canvas position. The Layers panel indents it under the
frame. Moving that existing frame over a second rectangle leaves the second
rectangle outside its hierarchy in the observed Figma build.

The user explicitly requests that moving a frame over elements also adopt them.
PixlPrfct therefore supports enclosure on drawing and moving ordinary frames;
the move behavior is an intentional extension to the observed reference.
Only fully enclosed, visible, unlocked sibling trees are adopted. Groups,
components and nested frames remain intact, and rotated geometry is preserved.
Component instances, component sets, sections and generated grid cells do not
automatically capture layers as destination frames. Existing grid drop behavior
remains unchanged. No new interface controls or layout changes were introduced.

Browser verification covered drawing, frame-label dragging, the resulting layer
hierarchy, one-step undo/redo, and reload persistence. Reference and result
screenshots are retained in `.local/frame-containment/`.

## Component slots — live reference 2026-10-30

Inspected the native Figma app using temporary component/slot pages, removed
again after capture. Reference captures: `.local/slots/figma-create-property.png`,
`figma-slot-inspector.png`, `figma-instance.png`, `figma-picker.png`, and
`figma-picker-results.png`.

Observed workflow: Properties → + → Slot creates a property, including an
unbound property. A nested frame can Convert to slot and choose an existing
property or create one. Slots have a pink square-plus layer icon and empty
canvas target; the instance property displays Default/Modified with Add instances
and reset/delete-content actions. Main-component layout stays authoritative;
slot contents can contain ordinary layers and independent component instances.
The settings popover is 304 CSS px wide with a 40 px header, 16 px body inset,
24 px controls, dark #2c2c2c surface, Name/Description, layer limits, preferred
instances, empty display, and counter-axis fill. The Add instances picker is
240 px wide, with search, a library dropdown, page folders, component thumbnails,
and List/Grid/Show subfolders options.

Implemented the native slot model, authoring, content editing, advisory limits,
preferred component selection, canvas insertion targets, main/default propagation,
reset, clear, copy/paste, duplication, library remapping/protection, and same-name
slot preservation on variant swaps. The editor uses its shared custom dropdowns.
The browser check created an unbound property, drew a rectangle directly into
an instance slot, inserted a linked Badge, reset the slot, and inspected settings
and the folder-based picker. Captures: `.local/slots/pixlprfct-verified.png`,
`pixlprfct-create-slot.png`, and `pixlprfct-picker.png`.

This is working slot functionality, not a certification of exhaustive Figma
parity. Rich-text description formatting, bulk slot authoring across several
variants, and preservation of native Figma slot metadata during .fig import
remain unverified/unimplemented. Descriptions currently use plain text. Existing
Territory Track component definitions have not been migrated automatically.

Follow-up (2026-11-10, branch source, not installed): descriptions accept a
fixed Markdown subset (bold, italic, code, http/https/mailto links, bulleted and
numbered lists) with a formatting toolbar and live preview; a slot can be saved
to, or removed from, every variant of its component set in one undo step; and
`.fig` import reads native SLOT property definitions and their settings. Live
Figma was **not** re-inspected for this follow-up. The toolbar, the "Apply to
all variants" checkbox and the inline description under a property row are
PixlPrfct designs, and the import is derived from the schema embedded in `.fig`
files and tested with synthetic nodes, not with a real Figma export that
contains slots. Treat all three as unverified against Figma.

Installed locally as desktop **0.1.1-alpha.10** in both existing app bundles.
Native About confirms the version (`.local/slots/desktop-version.png`), both
strict/deep signature checks passed, and the saved Territory Track design was
reopened at its original draft URL. Final checks: 3 Rust + 946 JavaScript tests
pass; API catalog and Rust formatting are current; changed-code lint has zero
errors (13 existing app.js warnings). Changes remain local on
`codex/frame-containment`, alongside the frame-enclosure work.

## Evaluation follow-up — 2026-10-30

Inspected the live native Figma UI before implementing Pages, typography/style
controls, Page paint and shadow-variable selection. Captures are retained locally
in `.local/evaluation-fixes/figma-pages-text.png`, `figma-text-styles.png`,
`figma-create-text-style.png`, `figma-type-settings.png`, `figma-page.png`, and
`figma-shadow-variables.png`. The reference was read only; artwork was not changed.
The native capture is 3600×2006 physical pixels at 2× scale.

Measured structure: Pages has a 40px header with 24px Find/Add actions, 32px rows,
8px row insets, neutral #383838 selected background, and a resize boundary above
Layers. Its height and drawer width are user adjustable. Text styles use a 216px
picker with a 40px header, searchable grouped names and per-style edit controls;
the style form and Type settings are 304px. Letter spacing sits beside line height.
Page paint uses a 24px field and eye action. Shadow color Libraries uses a 240px
surface, 40px header and search row, library selector, and 32px swatch rows.

The implementation follows those measured surfaces and uses shared custom inputs
and dropdowns. Spacing accepts px/%; case preserves authored text; styles support
create/apply/edit/detach/delete; Page paint supports color/opacity/visibility and
persists per page. Shadow variables support collection/search/list/grid selection
and detachment. Unsupported advanced typography controls were not added as dummies.

Five reviewed Chromium baselines are committed under
`tests/browser/editor.spec.mjs-snapshots/`: Pages, Text styles, Type settings,
Shadow variables, and Motion. Geometry assertions check Pages dimensions/selection
color, swatch visibility and full-width Motion. Functional tests additionally
cover persistence, quota recovery, in-place slot text, variants, and Motion editing.
The screenshot review found and corrected a 28px shared-button override, invisible
shadow swatches, white picker rows and centered style labels.

This verifies the listed controls and regression states, not exhaustive pixel
parity across fonts, resolutions, all menus or the whole Figma interface. Existing
set-label placement and advanced typography/slot gaps remain tracked separately.

## Set labels — 2026-10-30 follow-up

Re-inspected the live Button component set at 53%, 28% and 3% zoom. Its name stays
at a fixed screen font size, aligned to the set's left edge above its boundary;
the four-diamond glyph precedes it. At 3% the name clips to the projected set
width rather than reserving a minimum 80px label. Captures are retained locally
as `figma-set-label-selected.png`, `figma-set-label-overview.png` and
`figma-set-label-3-percent.png` in `.local/evaluation-fixes/`.

Labels now use 12px type / 16px line height, a 12px glyph with 4px gap, a 24px row
26px above the boundary, and the projected frame width. The reported Table Row
label covered the preceding table header. PixlPrfct suppresses an automatic set
label if its text box intersects other root artwork, retaining selection through
Layers and the set outline; no authored geometry or paint is changed. This
collision safeguard is a PixlPrfct extension, not a claim that Figma uses the same
collision algorithm. Browser checks cover collision visibility, selection,
renaming, narrow-zoom clipping and reload. `set-labels-darwin.png` is the sixth
reviewed baseline. Whole-product visual parity remains unverified.


## Page Styles and text inspector — 2026-10-30 follow-up

Inspected the live Figma desktop Territory Track Design System, without editing
its artwork. The right inspector reports 241px. Styles has Text/Color/Effect
categories, 32px rows, 16px samples, slash folders, hover actions and inline text
metrics (`name · size/line-height`). Its Create style menu contains Text, Color,
Effect, Animation and Layout guide. Text/color creation forms are 304px wide:
40px header, 16px content inset, text preview 120px high and color preview 104px.
The text form has Name/Description, Properties, full-width family and paired
weight/size and line-height/letter-spacing controls.

Implemented and manually inspected the Text/Color/Effect paths using shared
controls. The top-level creation menu currently exposes these three implemented
paths. Figma's Animation/Layout guide entries, nested folder/group operations,
advanced paint thumbnails, and exhaustive matched-state pixel comparison remain
separate parity work. The existing Page variable-mode section remains visible.
The review corrected centered style labels, metadata placement, duplicate form
heading text and the paint row escaping its shared inspector styling.

The live text Layout inspector contains two Resizing captions; the earlier
suggestion that this duplication itself was a mismatch is withdrawn. Semibold
now fits the 88px weight field without shrinking the label font.

Evidence: local visualization files `figma-page-inspector-reference.png`,
`figma-create-color-style-reference.png`, `figma-text-inspector-reference.png`,
`pixl-page-styles-implemented.png`, `pixl-text-style-form.png`,
`pixl-color-style-form.png` and `pixl-text-inspector-legibility.png`. The three
new regression images live under `tests/browser/styles.spec.mjs-snapshots/`.

## Manage libraries — 2026-10-30 follow-up

Inspected live Figma desktop Manage libraries, the published Capwah Components
library detail, and its source file. The modal measures 760×640px: 40px header,
200px navigation, 16px content inset, 64px detail header and 24px controls.
Component tiles are 64px squares; shared styles use compact icon/swatch rows.
PixlPrfct keeps its own branding and adds device/import/export controls within
that structure. The live Added state and native Save local copy workflow were
also inspected. This is targeted matching, not whole-library/Figma parity.

The exported private `.fig` passes worker import and engine normalization with
46 component masters, 11 variant sets, 15 variables and 12 shared styles. It was
added to an existing disposable project; Assets showed the grouped components
and an inserted linked Button. The import report disclosed detached instances,
unsupported exposed-property/slot metadata and mixed-text limitations.

Reference/proof images: `figma-add-library-reference.png` and
`pixl-figma-library-added.png` under this task's local visualization directory.
The reviewed `library-add-to-existing-project-darwin.png` baseline covers the
760×640 modal with a real component thumbnail. Paint preview helpers now render
full paint stacks (including gradients/patterns), variables and opacity in Page
Styles, color-style forms and library details. Nested folder/group operations,
Animation/Layout guide creation and exhaustive matched-state pixel checks remain.

## Team workflow reference — 2026-10-30

Inspected live native Figma Share and Comments in Capwah Components before
implementation. Share: 480 CSS px dialog, 40 px header, 16 px content inset,
member/access rows with custom dropdowns, footer actions, Share beside Present.
Comments: right inspector (241 px in this window), 40 px heading, 24 px search,
16 px content inset, dark surface. References: `figma-share-reference.png` and
`figma-comments-reference.png` in this task’s visualization folder. No Figma
sharing settings or comments were changed. PixlPrfct uses its branding and shared
controls; editing lease/handoff and per-component override permissions are
PixlPrfct extensions. Page/layer comment links are implemented; canvas pins and
Figma-equivalent notification/settings workflows remain open. Geometry checks
and browser screenshots cover the new sharing surface, without claiming global
pixel parity.

## Review, release and presence references — 2026-10-30

Inspected live Figma before these alpha.14 changes. Screenshots retained in
`.local/team-next/figma-{inbox,comment-settings,invite,publish,multiplayer}.png`.
Inbox: approximately 384×340 CSS px, 48 px header, All/Unread tabs and settings.
Comment notification choices: Everything, Just mentions and replies, Nothing,
Mark all as read. Invite and nested Publish dialogs: 480 px width, 40 px header,
16 px inset; Publish has a description and grouped changes with footer actions.
Multiplayer: 24 px avatar in the right header and an approximately 224 px dark
popover, 16 px inset. No messages, invites or library releases were sent in Figma.

PixlPrfct follows these dimensions, its shared custom inputs/dropdowns and dark
palette. Release/pin/retirement/rollback and revision-bound reviews are working
PixlPrfct extensions. Presence uses 24 px initial avatars and named canvas cursors.
The final browser check measures avatar width, radius and background. Existing
visual regression cases pass. This verifies the inspected states, not global
pixel parity, multi-person Figma cursor behavior, spotlight or voice.

## Separate SVG Animation workspace — 2026-10-31

Inspected live native Figma Motion in Capwah Components before implementation,
including the Move tool's Motion entry, dock, controls, ruler, tracks, and right
inspector. At 1800×965 CSS px of editor content, the reference dock is approximately
200 px high with a 48 px controls/ruler row, a 296 px left track column, and a
241 px right inspector. Retained reference: `.local/svg-animation/figma-motion.png`.

The separate SVG Animation design type reuses the existing Motion dock styles,
icons, dark palette, custom dropdowns, and numeric input component. The dock
spans the entire window, defaults to 200 px, and collapses to 48 px. Properties
and easing stay in the right inspector. SVG element hierarchy and animator
behavior were also inspected in the signed-in SVGator Basic Animations demo;
these are functional extensions within the PixlPrfct interface.

Local proof: `.local/svg-animation/workspace.png`. Browser checks verify a
full-width dock at 1440 px, collapse and resize dimensions, working timeline
controls, and no visible native selects. This verifies the inspected layout and
core workflow; exhaustive matched-state pixel comparison is still outstanding.
No existing TT design-system gap is marked resolved by this separate feature.

### Motion paths and custom easing — 2026-10-31

Rechecked live Figma Motion and the signed-in SVGator Basic Animations easing
popover before extending the separate workspace. SVGator's popover has an
approximately 166 px square curve graph within a 344×284 px panel, with a preset
list alongside it. Retained reference:
`.local/svg-animation/svgator-easing-reference.png`.

The PixlPrfct extension keeps the full-width Motion dock and uses the right
inspector for curve controls and path assignment. The 200×176 px graph, two
keyboard-accessible drag handles, four shared numeric inputs, and shared custom
dropdowns fit its existing 240 px inspector. This adapts the SVGator workflow to
the established Figma-style inspector; it is not a claim of matching SVGator's
popover layout. Local proof at the normal 1160×924 browser viewport:
`.local/svg-animation/motion-path-workspace.png`.

Thirteen SVG browser cases verify the working core, editable curves, route
assignment, persistence, and native SVG export. Closed routes, nested transforms,
reverse travel, and reversed orientation have coverage. Exported route positions
match sampled editor previews within 0.25 SVG units. Exact global visual parity
and the remaining SVGator features remain unverified or unimplemented.

### Path morphing — 2026-10-31

Rechecked the live Figma Motion dock in Capwah Components. It retains its 200 px
height, full-width tracks/ruler and 241 px minimum right inspector. The SVGator
morph guide's rendered node-editing screenshots show anchors, connected Bézier
handles, and edits made after moving the playhead. The separate SVG workspace
extends this workflow with 6 px anchors/handles and larger invisible pointer
targets. Node coordinates use the shared numeric field with X/Y prefixes at
24 px height in the existing right inspector. No additional panel replaces the
Motion dock. This does not verify exact parity with Figma's vector editor.

Local proof: `.local/svg-animation/morph-workspace.png`. Browser checks cover
node and handle editing, cancel/undo, fixed-topology interpolation, ordinary
shape conversion and exported SVG geometry. Fifteen SVG browser cases pass;
triggers, node insertion/deletion and automatic matching of unrelated shapes
remain outside the implemented scope.


### SVG interactive export — 2026-10-31

Inspected the signed-in SVGator SVG(web) export dialog and animation-start menu.
The separate animator now offers an 800 px export dialog with a 320 px preview
and 240 px options column. The preview runs the actual exported SVG in a sandbox.
The existing dock and right inspector remain in place; choices use shared custom
dropdowns and the existing dark dialog palette. On-load, hover, click, repeat,
and response controls work. This extends the prior morph pass; scroll and
programmatic triggers remain unsupported. Nineteen SVG browser cases pass,
including keyboard playback, motion-path fallback, and read-only export.
Local proof: `site/assets/animation-export.png` (sample artwork, no reference UI).

### Grouped SVG timeline editing — 2026-10-31

Re-inspected live Figma Motion in Capwah Components before this pass. The dock
remains full-width, 200 px high, with a 48 px ruler/controls row and a 241 px
minimum right inspector. The live accessibility description identifies modifier
multi-selection, keyframe dragging and double-click key creation. The reference
file has no animation tracks, so selected-key styling and grouped-edit outcomes
could not be compared in that file. Reference capture:
`.local/svg-animation/figma-multiselect-reference.png`.

The separate SVG workspace retains that dock and inspector structure. Selected
diamonds reuse the existing blue Motion state; drag selection adds a blue marquee.
Copy/Paste/Delete/Select all use the shared keyboard-accessible context menu and
dark palette. Properties and active-key easing stay in the right inspector.
The clipboard currently targets the same elements/properties in the same tab.
This is implemented group editing, not a claim of full Figma/SVGator parity.

Verification: 25 SVG browser cases and 17 model/controller cases pass, including
group dragging, cancel, boundaries, selection-only document stability, paste
rejection, restored tracks, undo/redo and read-only gates. The manual browser
check moved two tracks together and pasted at 500/2000 ms with their 1500 ms
offset intact. Proofs: `.local/svg-animation/timeline-multiselect.png` and
`timeline-multiselect-menu.png`. This pass is local pending merge and has not
been packaged in a desktop release. No TT design-system gap is closed by it.

Release update, 2026-10-31: grouped timeline editing was merged in PR #37 and
packaged in Windows v0.1.1-alpha.15 through PR #38. The earlier paragraph records
its pre-merge checkpoint.

### SVG group easing — 2026-10-31

Rechecked the live native Figma Motion dock and right inspector before this pass.
At the captured 1800 × 1003 logical window size, the dock remains 200 px high
and the right inspector 241 px wide. The file has no animation tracks and reports
a connection problem, so selected-key easing states were not available for a
live comparison. Capture: `.local/svg-animation/figma-group-easing-reference.png`.

The SVG workspace extends its existing right-hand easing editor to the selected
keys. It retains shared dark dropdowns, number fields, the Bézier editor and the
full-width dock. Mixed curves show a disabled Mixed option until the user chooses
a curve; the inspector states the selection count. This is a functional SVG
extension, not a claim of verified pixel parity for Figma's selected-key UI.
The per-segment semantics follow SVGator's official
[easing guide](https://www.svgator.com/help/animation-and-interactivity/how-to-add-ease-effects).

Verification: 29 browser cases and 19 SVG model/controller cases pass, with zero
changed-code lint errors and the existing navigation warning. Manual inspection
confirmed Mixed → Ease out across Rotation and Scale X, with both keys still
selected. Proofs: `.local/svg-animation/group-easing-mixed.png` and
`group-easing-workspace.png`. This source update is not in Windows alpha.15.
No TT design-system gap is closed by this pass.

### SVG selection timing — 2026-10-31

Rechecked the native Figma Motion surface before changing the inspector. The
1800 × 1003 logical window still shows a 200 px dock and 241 px right inspector,
with 24 px paint controls. No animation tracks were visible. A subsequent attempt
to inspect a selected shape was unavailable; the native tool then reported that
the Mac was locked. Selected-key timing states were therefore not verified.

Selection Start and Duration are an SVG-workspace extension in the right
inspector. They use shared `numberField` and `settingRow` components, 24 px
fields, 16 px section insets, 8 px row gaps, and the existing dark palette. The
full-width timeline, keyframe selection, and group drag gestures are retained.
This does not claim exact parity with a Figma timing editor. SVGator's official
[keyframe guide](https://www.svgator.com/help/animation-and-interactivity/how-to-change-keyframe-values)
remains the reference for group selection and timing workflows; this pass adds
numeric proportional retiming to pxlprfct.

Manual verification compressed all five orbit-sample keys to 1800 ms, shifted
their start to 400 ms, and reopened the saved project. Both tracks retain their
selection, values and easing. At a 1280 × 720 viewport, the new fields measure
103 × 24 px; proof: `.local/svg-animation/selection-timing-workspace.png`.

The taller inspector exposed a shared dropdown bug: a queued scroll event from
revealing a trigger could dismiss its newly opened menu. Menus now ignore scroll
events that leave the positioned anchor unchanged, and still close when the
anchor moves. Browser coverage exercises both cases and the motion-path
orientation workflow that revealed the issue.

This pass is local pending merge and is not in Windows alpha.15. No TT
design-system gap is closed by it.

Verification: all 32 SVG browser cases and 22 model/controller cases pass.
Changed-code lint has zero errors and two existing warnings; editor asset
preparation and the browser editor build pass.

Merge update, 2026-10-31: group easing and selection timing were merged in
PRs #39 and #40. The earlier paragraphs retain their pre-merge checkpoints.
Windows alpha.16 release preparation includes both updates; see
[Desktop](DESKTOP.md) for package availability and platform verification limits.

Release update, 2026-10-31: PR #41 merged and Windows v0.1.1-alpha.16 was
published with group easing and selection timing. The preceding paragraph
records its preparation checkpoint.

### SVG animation reuse — 2026-10-31

Re-inspected live native Figma Motion in Capwah Components before this pass.
The 1800 × 1006 logical window retains the full-width, approximately 200 px
dock, 241 px right inspector, and toolbelt above the dock. The document has no
animation tracks. Its native Edit menu includes Copy, Paste, and Paste Over
Selection. No document content was changed. A later screenshot-save attempt
was unavailable, so this observation has no additional local reference PNG.

The SVG workspace adds **Paste to selected element** to the existing shared
dark context menu and Cmd/Ctrl+Shift+V to the timeline. It retains the existing
dock, inspector and controls. The 270 px menu accommodates the command and
shortcut without clipping at a 1280 × 720 viewport. This is an SVG-workspace
extension, not a claim of exact parity with Figma's paste behavior. SVGator's
official [copy/paste tutorial](https://www.svgator.com/tutorials/add-delete-duplicate-keyframes)
provides the reference for reusing keys on the same property of another element.

Manual menu verification copied Core's three Scale X keys onto the circle in
an isolated orbit example. Source and destination tracks remain independent;
the circle retains its own center and the pasted keys stay selected. Proof:
`.local/svg-animation/paste-element-workspace.png`. Browser tests additionally
verify both shortcuts, native SVG output, undo/redo, reopening, collisions,
ambiguous source selections, and read-only protection. All 34 SVG browser cases
and 26 model/controller cases pass; changed-code lint has zero errors and one
existing navigation warning. The editor build passes.

This pass is local pending merge and is not in Windows alpha.16. Cross-element
morph and motion-path copying remain unsupported. No TT design-system gap is
closed by this pass.

Merge update, 2026-10-31: animation reuse was merged in PR #42. Its earlier
paragraph records the local checkpoint; it remains outside Windows alpha.16.

### SVG keyframe reversal — 2026-10-31

Rechecked live native Figma Motion in Capwah Components before implementation.
The 1800 × 1003 logical view retains the 200 px full-width timeline and 241 px
right inspector. The file has no animation tracks and reports a saving connection
issue; selected-key reversal behavior could not be inspected there. No document
content was edited. Capture: `.local/svg-animation/figma-reverse-reference.png`.

The separate SVG workspace adds **Reverse keyframes** to its existing shared
dark context menu, between paste and delete actions. At 1280 × 720, the menu
fits within the viewport and retains the same width, rows and typography. The
timeline dock and right inspector are unchanged. This is a working SVG extension,
not a claim of exact Figma action parity. SVGator's official
[reversal tutorial](https://www.svgator.com/tutorials/how-to-reverse-a-sequence-of-keyframes)
is the workflow reference.

Manual inspection reversed the Satellite rotation in an isolated orbit example:
the start value became 360 degrees, and the first segment changed from Ease in
to Ease out. Proofs: `.local/svg-animation/reverse-menu.png` and
`reverse-workspace.png`. Automated checks cover mirrored easing, staggered tracks,
morph/path values, atomic rejection, selection, undo/redo, exported playback,
reopening and read-only gates. This pass is local pending merge and is not in
Windows alpha.16. No TT design-system gap is closed by it.

Verification: all 36 SVG browser cases and 31 model/controller cases pass.
Changed-code lint has zero errors or warnings; the editor build and diff checks
pass.

Merge update, 2026-10-31: keyframe reversal was merged in PR #43. Its earlier
paragraph records the local checkpoint. Windows alpha.17 release preparation
includes animation reuse and reversal; see [Desktop](DESKTOP.md) for package
availability and platform verification limits.

Release update, 2026-10-31: PR #44 merged and Windows v0.1.1-alpha.17 was
published with animation reuse and reversal. The preceding paragraph records
its preparation checkpoint.

### SVG keyframe duplication — 2026-10-31

Rechecked live native Figma Motion in Capwah Components before implementation.
The 1800 × 1003 logical view retains the 200 px dock, 241 px right inspector,
and existing dark controls. Its Edit menu lists Duplicate, disabled with the
current empty selection. The file has no animation tracks and reports a saving
connection issue, so selected-key duplication could not be verified in Figma.
No document content was edited. Layout capture:
`.local/svg-animation/figma-duplicate-reference.png`.

The separate SVG workspace adds **Duplicate keyframes** and Cmd/Ctrl+D to the
existing timeline context menu. It keeps the shared 270 px dark menu, 32 px rows,
typography, dock and inspector. The menu fits the inspected 1280 × 720 viewport.
The workflow follows SVGator's official
[duplication tutorial](https://www.svgator.com/tutorials/add-delete-duplicate-keyframes):
the earliest selected key is duplicated at the playhead with relative timing.
This is an SVG extension, not a claim of exact Figma selected-key parity.

Manual verification duplicated the Satellite rotation from 0–3000 ms to
3500–6500 ms in an isolated orbit example. The two new keys remain selected and
the original keys remain intact. Proofs: `.local/svg-animation/duplicate-menu.png`
and `duplicate-workspace.png`. This pass is local pending merge and is not in
Windows alpha.17. No TT design-system gap is closed by this pass.

Verification: all 38 SVG browser cases and 31 model/controller cases pass.
Changed-code lint has zero errors or warnings; the editor build and diff checks
pass. Coverage includes clipboard preservation, undo/redo, export, persistence,
atomic rejection and read-only protection.

Merge update, 2026-10-31: keyframe duplication was merged in PR #45. The preceding
paragraph records its local checkpoint. It remains a source update and is not
included in the public Windows alpha.17 download.

### SVG keyframe snapping — 2026-10-31

Rechecked live native Figma Motion in Capwah Components before implementation.
The 1800 × 1003 logical view retains the 200 px dock, 241 px right inspector and
existing dark controls. The file still has no animation tracks and reports a
saving connection issue; no document content was edited. Layout capture:
`.local/svg-animation/figma-snapping-reference.png`. Selected-key snapping could
not be inspected in that file, so its exact visual parity is unverified.

The gesture follows Figma's official
[keyframe guide](https://help.figma.com/hc/en-us/articles/41307938657559-Add-select-and-delete-keyframes):
set the playhead, then Shift-drag one or more selected keys to align with the
playhead or other keyframes. Ordinary dragging remains free. The SVG workspace
retains its existing dock and inspector, with a dashed blue alignment guide
using the shared accent color. The guide is an SVG extension, not a claim of
exact Figma selected-key visual parity. It spans the tracks without covering
the ruler or labels. Snapping also supports animation endpoints, a 100 ms grid
fallback and Alt bypass, while preserving group spacing and avoiding collisions.

Automated interaction screenshots were visually inspected at 1440 × 1000:
`.local/svg-animation/snapping-playhead.png` shows a two-key group moved so the
grabbed key aligns with the original 413 ms playhead; `snapping-keyframes.png` shows a grabbed rotation
key aligned to the 1500 ms scale key in a zoomed and scrolled timeline. This pass
is local pending merge and is not in Windows alpha.17. No TT design-system gap
is closed by this pass.

Verification: all 40 SVG browser cases and 35 model/controller cases pass.
Changed-code lint has zero errors or warnings; the editor build and diff checks
pass. Coverage includes Shift held before grabbing an existing selection,
cross-track and playhead alignment, zoom tolerance, collision/range rejection,
ties, Alt bypass, free movement, grid fallback, Escape, undo/redo and persistence.

Merge update, 2026-10-31: keyframe snapping was merged in PR #46. Its earlier
paragraph records the local checkpoint. Windows alpha.18 release preparation
includes duplication and snapping; see [Desktop](DESKTOP.md) for package
availability and platform verification limits.

### SVG keyframe navigation — 2026-11-01

Re-inspected live Figma's **Capwah Components** Motion view before this pass.
At 1800 × 1003 logical pixels, it retains the 200 px full-width dock and 241 px
right inspector. The available file has no animation tracks or keyframes and
still reports a connection issue. No document was changed. Reference screenshot:
`.local/svg-animation/figma-navigation-reference.png`. Previous/next-keyframe
controls or shortcuts could not be verified in this state, so no exact Figma
navigation parity is claimed.

The SVG extension adds Previous/Next keyframe to the existing shared dark context
menu, with Alt/Option+Left/Right shortcuts. The dock, inspector, typography and
270 px menu with 32 px action rows are retained. It jumps between distinct times
across tracks, keeps the selection, pauses playback, and reveals the playhead
horizontally when zoomed. Read-only files support navigation. No TT design-system
gap is closed by this pass.

Verified the rendered menu at 1440 × 1000 and 1280 × 720, and manually exercised
both shortcuts, menu invocation and navigation with the menu open. Proofs:
`.local/svg-animation/navigation-menu.png`, `navigation-workspace.png` and
`navigation-zoom.png`. All 42 SVG browser cases passed; the four affected cases
passed again after the final menu-shortcut change. Final local checks: 36 SVG
model/controller cases, two shared menu geometry cases, zero lint errors or
warnings, editor build and diff check. Local pending merge; not shipped in
Windows alpha.18.

Merge update, 2026-11-01: keyframe navigation was merged in PR #48 at
`e7495026d7ec677c34789e5a0e80b2df67b4fd72`. The preceding paragraph records
its local checkpoint. Local main matched the tested source tree and no automatic
CI ran. Windows alpha.18 still does not include navigation.

### SVG Pause-button repair — 2026-11-01

Re-inspected the live Figma Motion dock before this repair. The same empty
Capwah Components file shows Play in the 200 px dock and still reports a
connection issue; no document content was changed. Reference:
`.local/svg-animation/figma-pause-reference.png`. The repair preserves the
existing control's dimensions, placement and icons, and updates its tooltip to
match Play/Pause. Playback-state visual parity with a populated Figma timeline
remains unverified.

Reproduced the user's Pause click failing in the local preview. The button's
icon was replaced on every frame, losing a click held across those frames.
Keeping the icon mounted until playback changes state repairs the control.
The new regression test failed before the fix, then all 43 SVG browser cases
passed with the fix. Coverage includes holding the mouse down for 150 ms,
frozen time and artwork, resume, repeated mouse clicks, keyboard activation,
Go to start and unchanged saved content. Lint has zero errors or warnings;
editor build and diff checks pass. Manual proof:
`.local/svg-animation/pause-workspace.png` (paused at 1624 ms), with automated
proof in `pause-control.png`. Local pending merge; not in Windows alpha.18.
No TT design-system gap is closed by this repair.

Merge update, 2026-11-01: the Pause repair merged in PR #49 at
`c41fc90285c90384ed29ad8958cd00a89e848927`. The prior paragraph records the
local checkpoint. Main matched the tested tree, with no automatic CI runs.

Release preparation, 2026-11-01: Windows alpha.19 packages navigation and the
Pause repair. The product site uses the actual navigation-menu screenshot and
describes pause/resume. Application layout and controls are unchanged in this
packaging pass. See [Desktop](DESKTOP.md) and the release notes for availability
and verification scope; the earlier checkpoints remain historical evidence.


### 2026-11-01 — SVG canvas stretching and rotation handles (local source)

Inspected the live **Capwah Components** file in native Figma, Motion mode,
selecting Rectangle 1 from Layers without changing the document. At 100% zoom,
its 38 × 38 rectangle has a thin blue selection outline, four white square
corner handles with blue borders (approximately 7 logical pixels), and a small
blue dimensions badge below the box. Transform properties remain in the right
inspector and Motion remains a full-width dock. The native coordinate-input
surface was unavailable; selection through the accessibility layer succeeded.
No live resize/rotation gesture or exact cursor parity is claimed. Reference:
`.local/svg-animation/figma-transform-handles.png`.

Figma's official [alignment, rotation, position and dimensions guide](https://help.figma.com/hc/en-us/articles/360039956914-Adjust-alignment-rotation-position-and-dimensions)
confirms edge/corner resizing, rotation outside the corners, and Shift constraints;
its [vector editing guide](https://help.figma.com/hc/en-us/articles/360039957634-Edit-vector-layers)
confirms center resizing with Alt/Option and 15° rotation increments with Shift.

The SVG animator now uses a 1px accent outline, four 7px white square corner
handles, full-edge stretch targets, outside-corner rotation targets/cursor, and
an 11px size label below the box. Hit targets and glyphs retain their screen size
at canvas zoom. Keyboard focus has a visible outline. A gesture previews existing
transform properties and commits one undo step at the playhead; Shift constrains,
Alt/Option centers scaling, and Escape cancels. Read-only and editing-lease states
are enforced. Imported rotated/skewed geometry uses bounds in the animation's
parent axes, so exact oriented-box parity for arbitrary SVGs is not claimed.

All 51 SVG browser cases and 36 model/controller cases pass; editor build and
changed-code lint pass (the pre-existing Next.js navigation rule is inapplicable
to this standalone editor and excluded for lint). Screenshots inspected:
`.local/svg-animation/transform-workspace.png`, `transform-resize.png`,
`transform-rotation.png`. No TT gap is marked resolved by this separate animator
feature. Handles are local source work after the published Windows alpha.19.

PR #50's alpha.19 release is now published and its website deployed, with source
and packaged tests recorded in `docs/SVG_ANIMATION.md`. It includes PRs #48/#49;
it does not include the canvas handles above.

## SVG Pen and vector editing — live reference 2026-11-01

Inspected native Figma's Capwah Components file in Design mode, the Creation tools
menu, selected Pen, and Edit object on Rectangle 1. No artwork edits were made;
exited vector editing afterward. Capture: `.local/svg-pen/figma-vector.png`,
3600 × 2006 physical pixels at 2× (1800 × 1003 CSS pixels).

Observed: Pen/Pencil share Creation tools; Pen uses the nib icon and blue selected
background. The bottom toolbelt is about 48 CSS px tall, with 32px tool buttons,
8px inset and rounded dark surface. Vector editing adds a compact secondary
floating strip above it with Move, Lasso, Paint, Bend, Cut, Erase, More and Close.
Canvas anchors are small white circles with blue strokes; selected geometry and
handle lines are blue. The inspector contains Position and Mirroring, followed
by normal Fill/Stroke sections. No separate right-side Pen palette exists in this
reference; that placement and synchronized paints are the owner's explicit
extension in the roadmap proposal.

The SVG implementation reuses the current bottom toolbelt's dark surface,
32px buttons, 8px padding, 12px corners and shadow for its 240px movable palette.
It uses the same nib path for its icon and cursor, six-pixel circular anchors,
blue geometry, and shared color/input controls. The existing SVG bottom toolbelt
retains its one-pixel border (50px total height); the screenshot is not an
exhaustive same-state pixel-parity certification. Figma's vector networks, lasso,
paint regions, handle mirroring and full Cut/Erase semantics are still separate
work. The new palette exposes only the supported path operations.

Browser evidence covers creation, continuation, anchor/handle editing, palette
movement and paint synchronization. The result capture at the reference’s
1800 × 1003 CSS viewport is `.local/svg-pen/verified-reference-size.png`; geometry
assertions verify the 240px palette, 32px buttons and #2c2c2c surface. See
[SVG Animation](SVG_ANIMATION.md).

## SVG object movement and import — live reference 2026-11-01

After unlock, inspected the native Capwah Components file in Design mode with
Rectangle 1 selected: 38×38, X −164, Y 94, blue outline, small square handles and
dimensions label, with position controls in the right inspector. The File menu
offers Place image/video; no Add/Replace choice was present in the inspected
menu. The read-only Share modal provides the chrome reference: approximately
480 logical pixels wide, 40px header, 16px content inset and 12px corners on the
dark surface. Captures: `.local/svg-editing/figma-selection.png`,
`figma-file-menu.png`, and `figma-modal.png` (3600×2006 physical at 2×).

Automatic approval review rejected a body-drag trial because it would modify the
live Figma document. No edit was performed; continued with read-only inspection.
The Figma drag gesture itself is not certified. No sharing settings were saved.

PixlPrfct body movement retains the existing selection/inspector chrome and
updates the animator's X/Y tracks. Add/Replace is an explicit PixlPrfct workflow
extension. Its modal uses the measured header/width/inset, shared custom dropdown
and dark palette. Browser assertions check outer padding, actual edge-to-content
inset, title size, header height, width, surface color and absence of a visible
native select. Rendered screenshots were inspected and a shared-padding override
was corrected. Full Figma visual/workflow parity is not claimed.

## SVG Pencil — live reference 2026-11-01

Inspected native Figma's Creation tools menu and active Pencil in Capwah
Components. Capture: `.local/svg-pencil/figma-pencil.png`, 3600×2006 physical
pixels at 2×. Pencil uses Shift+P and a blue selected 32px bottom-toolbelt button;
the toolbelt retains its 8px inset and dark rounded surface. The right inspector
shows Stroke, a 24px color/opacity row, Weight 2, and three end-cap buttons with
Round selected. A visible hint says “Hold Shift to draw straight lines.” The
inspector is approximately 240 logical pixels wide with 16px content insets.

The first accessibility click had a delayed state update; a subsequent coordinate
click unintentionally created a line. It was immediately undone, and the next
screenshot confirmed both the line and its Vector 1 layer were gone. No reference
artwork changes were retained. No further drawing trials were performed.

No adjustable smoothing control was visible in this Pencil state. PixlPrfct's
0–100% smoothing field is the requested roadmap extension in the existing movable
palette, using the shared 24px input. The implementation retains shared toolbelt
icons, dark styling, round stroke ends and Shift constraint. Exact icon/gesture
parity with all Figma Pencil states is not certified.

Rendered comparison: `.local/svg-pencil/verified.png` at 1800×1003 was inspected.
Browser assertions confirm the 240px palette, 32px buttons, 24px smoothing input
and #2c2c2c surface. The full-width timeline and right animation inspector remain
in place. All six Pencil interaction cases and the full 77-case SVG browser
regression suite pass.

## SVG split/join — live reference 2026-11-01

Inspected native Figma's Vector menu and entered vector editing on the existing
Rectangle 1 in Capwah Components. No artwork edits were made. The menu exposes
Join Selection, Smooth Join Selection, Delete and Heal Selection, Split Vector,
Simplify Vector and Offset Vector. These commands were disabled without an
eligible selection; their complete behaviors were not exercised.

The in-object toolbar is a second bottom strip, approximately 40 logical pixels
high, with an 8px inset, 32px buttons and 12px outer corners on a dark surface.
Visible controls: Move, Lasso, Paint, Bend, Cut (scissors), Erase, More and Close.
More exposes Shape builder and Variable width. The right inspector retains
Position, a Mirroring control (No mirroring, Mirror angle, Mirror angle and
length), Fill and Stroke. The read-only capture is
`.local/svg-topology/figma-vector-toolbar.png`.

PixlPrfct adds scissors and endpoint-link actions to the owner-requested movable
palette using the existing 32px controls and dark theme. Its split operation is
at a selected anchor; joining is limited to endpoints within one SVG element.
This is not full Figma Cut/Erase, vector-network or mirroring parity. The visible
Finish path label, open-path guidance and accessible trash actions address the
owner's live-preview feedback. The full-width timeline and right animation
inspector remain in place. Rendered result: `.local/svg-topology/verified.png`.

## Stage selection, open Pen strokes and independent panels — 2026-11-01

Inspected native Figma in Capwah Components before this batch. Closed vector
editing, clicked Rectangle 2 on the canvas and verified the selected layer and
right inspector updated (X −650, Y 371, 38×38). Inspected Creation → Pen and its
blue selected state, then returned to Move. No artwork was edited. Screenshot:
`.local/svg-stage/figma-selection.png` (3600×2006 physical pixels at 2×).

Figma's [vector-network guide](https://help.figma.com/hc/en-us/articles/360040450213-Vector-networks)
also documents Escape leaving a Pen path open. PixlPrfct now paints the actual
stroke while drawing, previews the next segment and finishes an open path with
Escape, Enter, Finish path, or a switch to Select. The explicit Discard action
cancels it. Escape during an active drag still cancels that gesture.

The owner explicitly requested independent windows outside PixlPrfct for panels,
relaxing fixed placement for this extension. Every SVG inspector section,
Elements, Timeline and Pen tools can detach. Existing dark controls are retained;
this extension is not represented as a Figma or Illustrator facsimile. Design's
separate inspector integration remains on the roadmap. Native window behavior is
validated separately from browser popups and visual matching.

Verification: eight panel browser workflows and isolated Electron native-window
acceptance pass. Reviewed Transform, Pen tools and Timeline window screenshots;
the time ruler refits when resized. Evidence is in `.local/svg-stage/` and the
[SVG guide](SVG_ANIMATION.md#2026-11-01--live-strokes-stage-selection-and-separate-panels-local-source).


## 2026-11-01 — Panel workspace continuation

Inspected live Figma again before changing Design panels: Capwah Components,
Rectangle 2 selected; 3600×2006 screenshot at 2×, approximately 241 logical px
right inspector and 377 px left sidebar. Position, Layout, Appearance, Fill,
Stroke, Effects and Export use the existing dark interface; the lower toolbelt
contains Move, frame/shape, Pen, type and mode controls. Existing components and
styles are retained in the panel portals. The independent-window behavior,
right-docked SVG Pen palette, and 48 px SVG icon rail are explicit owner extensions.
They are not described as verified Figma/Illustrator parity. See
[panel delivery](DETACHABLE_PANELS.md) for local verification and remaining scope.


## SVG gradient extension reference — 2026-11-01

Inspected live Figma Capwah Components, Rectangle 4 → Primary Button paint →
Custom. Captured `.local/design-panels/figma-gradient-reference.png` (3600×2006
physical at 2×). The existing linear gradient shows a 240 logical px picker,
40 px tab header, 24 px paint mode actions, a Linear selector with Flip and
Rotate actions, 32 px ramp, Stops heading/add, and percentage/color/delete rows.
The gradient has on-canvas handles; object Rotation remains in Position.
Inspection changed selection and opened the picker only; no paint was edited.

SVG Animation uses the shared picker glyphs, custom dropdowns, number/color
inputs and dark palette. Independent gradient keyframes and parent icon flyouts
are requested product extensions, not a claim of Figma's animation or Adobe UI
parity. On-canvas gradient handles in SVG Animation remain separate future work.

Re-inspected the live Capwah Components panel chrome before the final icon
refinement (2026-11-01). The owner explicitly requires controls to depict their
next action: left/right/bottom collapse and expand glyphs now point in opposite
directions toward the destination state. These icon docks remain an extension.

Parent icon audit (2026-11-01): inspected live Capwah Components again with
Rectangle 4 selected before changing compact panel controls. Figma retains its
241 px dark inspector, icon actions and lower toolbelt. The confirmed owner
extension keeps child sections in the parent and gives all parent tear-outs
matching window/dock icons. Compact return/save actions reuse the shared glyphs,
fields and tooltips; sidebar tooltip placement is adjusted to preserve hit areas.

Top-toggle follow-up (2026-11-01): re-inspected live Capwah Components with
Rectangle 4 selected. The owner explicitly places the left drawer logo first,
then the collapse/expand toggle in both states, above document/project actions.
This dock ordering extends the reference; existing dark controls and the
next-action glyphs are retained.

Inline-header refinement (2026-11-01): re-inspected the same live Figma file.
The owner's updated extension places SVG's expanded toggle beside its logo and
Design's beside the document-title dropdown, retaining Design's single existing
navigation logo. Compact docks retain their top controls.

SVG branding refinement (2026-11-02): inspected live Capwah Components before
updating the sidebar. The reference retains a compact dark file header, dropdown
and top toggle (377 px left sidebar, 241 px inspector). Per the owner's branding
extension, “SVG Animator” now sits beside the PixlPrfct logo in the existing
40 px header, with an 8 px gap. The redundant “SVG Animation” row and motion
icon are removed; the 48 px compact rail hides the brand text. Verified expanded
and collapsed states live; two focused Elements tear-out/flyout browser checks
pass. Screenshot: `.local/svg-branding/after.png`. Local source only.

Arbitrary anchor insertion (2026-11-02): inspected live Capwah Components and
entered vector-edit mode. The accessible Vector inspector exposes Position,
Mirroring (none, angle, angle and length), Corner radius, Fill and Stroke; the
vector toolbelt exposes Move, Lasso, Paint, Bend, Cut, Erase and More. No deliberate
geometry or paint edit was made. This batch reuses the existing SVG node glyphs,
palette and dark styling, and the Design editor's double-click segment-insertion
gesture. The new guidance uses the existing 10 px palette caption. Exact Figma
insertion-gesture parity was not verified. Curve preservation and the rendered
result are verified separately in the SVG drawing tests.

Current-frame SVG export (2026-11-02): inspected the live Capwah Components
Export section after leaving vector-edit mode. At the observed 1800 × 1003
logical window size, the inspector remains 241 px wide; Export uses compact
24 px control rows, approximately 16 px side insets, a format dropdown, an
outlined export button and a separate Preview disclosure on the dark surface.
This delivery adds one option to SVG Animator's existing shared custom export
dropdown and a time caption; no new panel or native select is introduced.
The current-frame option is a PixlPrfct extension, not a claim that the SVG export
dialog exactly matches Figma's inspector. Browser preview/download geometry is
verified in `svg-animation-static-frame.spec.mjs`; local screenshot:
`.local/static-frame/current-frame.png`.

Reduced-motion SVG export (2026-11-02): re-inspected live Capwah Components with
the Export inspector open before this change. The reference still uses the
241 px dark inspector, compact 24 px fields, format dropdown, export button and
Preview disclosure at the observed 1800 × 1003 logical window size. This feature
extends PixlPrfct's existing export dialog with a preference caption and a short
explanatory paragraph using existing styles. No new panel or native select was
introduced. Rendered evidence: `.local/reduced-motion/preview.png`. This verifies
the bounded extension; it does not certify complete Figma interface parity.

## Handle mirroring and the bottom toolbar — 2026-11-02 (local source)

Inspected live Figma's vector-edit UI in the Capwah Components file before
implementation. At 1800 × 1003 logical pixels, the right inspector is about
241 px wide. Its Mirroring label precedes a 184 × 24 px three-option segmented
control: No mirroring, Mirror angle, and Mirror angle and length. The glyphs
occupy 24 px boxes; the group is #383838 and the selected segment is #2c2c2c with
an approximately #444 border. It sits above Corner radius. The bottom toolbelt
remains visible and expanded. Reference: `.local/svg-mirroring/figma-reference.png`.

The SVG base-path inspector now uses those measured dimensions, labels and dark
states. Angle mode keeps the opposite handle length; symmetric mode mirrors both
angle and length. See [Figma's vector-edit guidance](https://help.figma.com/hc/en-us/articles/360039957634-Edit-vector-layers)
and [HandleMirroring definitions](https://developers.figma.com/docs/plugins/api/HandleMirroring/).
Pointer/keyboard input, undo, saved reopening, transformed geometry and detached
Inspector behavior pass five focused browser scenarios. The measured local
control is 184 × 24 px. Result: `.local/svg-mirroring/inspector.png`.

The owner's explicit bottom-toolbar requirement removes collapse from Drawing
tools in both editors, including older saved layouts; detach/dock remains.
Both migration cases and existing panel workflows pass. Visible preview:
`.local/svg-mirroring/live-preview.png`. These are bounded visual and functional
checks, not certification of complete Figma vector-edit parity. Corner mirroring,
open endpoints, vector networks and multi-node editing are not implemented by
this batch. Source/browser preview only; no new release is claimed.

## Toolbar movement and dropdown triggers — 2026-11-02 (local correction)

Inspected live Figma's main toolbar and opened Creation tools. The bottom bar
retains its dark rounded container. Tool buttons measure approximately 32 × 32 px
with 24 px icon frames; adjacent dropdown targets are about 16 × 32 px, with a
small downward chevron (roughly 6 × 3 px). The arrow stays neutral when the main
tool is selected; hover/open uses a dark gray fill instead of the tool's blue
selection. Reference: `.local/toolbelt-drag/figma-dropdown.png`.

Design's existing custom split controls now use these dimensions and states,
retaining keyboard access and tool selection. Dropdown menus follow the toolbar
and choose space above or below. The owner's explicit requested extension adds
an in-editor drag grip to the main toolbar in Design and SVG Animator, removes
its pop-out action and excludes it from saved window restoration. This is not a
claim that Figma itself supports the same placement behavior. Screenshots:
`.local/toolbelt-drag/dropdown.png` and `live-preview.png`. Local only, not shipped;
complete toolbar/menu pixel parity remains unverified.

## Multiple selected vector anchors — 2026-11-02

Inspected live Figma's Rectangle 4 in vector-edit mode. Shift-click added the
second anchor and Shift-clicking it again removed it. Two selected nodes displayed
solid blue circular centers with white borders (approximately 8 px diameter at
100%); unselected anchors remained hollow. The right inspector showed Mixed for
X and a shared Y value. Captured `.local/roadmap-pr/figma-multi-anchor.png`.

SVG base-path Direct Selection now uses additive/toggle selection and the same
blue/white selected-point treatment. Existing dark inspector/palette controls are
retained. This batch implements group movement, not Figma's entire vector toolbar,
alignment, mixed-coordinate inspector, lasso or bulk operations. Local rendered
proof: `.local/roadmap-pr/multi-anchor.png`; exact overall parity remains open.

## Joining vectors — 2026-11-02

Inspected live Figma vector-edit mode and its Actions search. The results expose
Join selection (Cmd+J) and Smooth join selection (Shift+Cmd+J), in 32 px action
rows inside the dark Actions surface. The vector canvas retains circular endpoint
markers and the existing dark vector toolbelt. Reference screenshot:
`.local/svg-path-joining/figma-join-reference.png`; no user artwork was changed.

PixlPrfct extends its existing Join endpoints workflow to other SVG path elements.
It reuses the current 32 px palette button and circular 3 px-radius anchor glyphs
with 8 px hit radii; target endpoints are pointer- and keyboard-accessible. No new
panel, dropdown or native select was introduced. This verifies the inspected
command and reused vector treatment, not full equivalence to Figma's selection,
smooth-join, shortcut or multi-object workflow. Local rendered evidence:
`.local/svg-path-joining/targets.png` and `joined.png`.


## 2026-11-02 — Vector marquee selection

Inspected live Figma desktop in Capwah Components with Rectangle 4 in vector edit
mode. Dragging a box from blank canvas around the two top anchors selected both,
kept vector edit mode active, and showed X as Mixed with a shared Y. The selected
circles are blue with white borders (about 8 CSS px across); unselected circles
remain white with blue borders (about 6 CSS px). No artwork was edited.
Reference: `.local/svg-marquee/figma-anchor-selection.png`.

PixlPrfct uses the existing anchor glyphs and selection accent, adding a 1px box
with the same 15% accent fill as its timeline marquee. The native capture API
observed the result after release, so the transient rectangle's exact opacity and
Shift-marquee semantics were not independently measured; do not claim pixel or
interaction parity for those details. Local Shift-box extends selection, with
Shift-click retained for toggling. Implementation evidence:
`.local/svg-marquee/marquee.png` and `live-preview.png`. Lasso remains open.


## 2026-11-02 — Selected-anchor operations

Inspected live Figma desktop with the two top anchors of Rectangle 4 selected in
Capwah Components. The Vector inspector retains the existing alignment, position
and Mirroring layout; X reads Mixed and the shared Y reads 248. Selected anchors
keep their blue fill and white border. The native Vector menu exposes Join
Selection, Smooth Join Selection and Delete and Heal Selection, with Split Vector
disabled for this selection. The bottom More popover contains Shape builder and
Variable width. These observations do not establish that Smooth Join is the same
operation as smoothing individual anchors. No destructive reference action was
executed. Screenshot: `.local/svg-bulk-anchors/figma-selected-anchors.png`.

PixlPrfct extends the already implemented Smooth/Corner/Delete controls to group
selection without changing their layout or icons. Labels become plural; current
single-anchor geometry semantics are retained, with atomic validation and one
Undo for the group. This is functional progress, not a claim of equivalent vector
networks, deletion/healing algorithms, menus or full pixel parity. Evidence:
`.local/svg-bulk-anchors/smoothed.png` and `live-preview.png`.


## 2026-11-02 — Vector Lasso control

Inspected live Figma desktop in Capwah Components with Rectangle 4 in vector edit
mode. Lasso follows Move in the vector toolbar. From the 2× rendered screenshot,
the control measures approximately 62 × 24 CSS px, with a 4px radius, 16px dashed
loop icon and 12px label. The selected control uses a blue fill and white icon/text.
Activating it keeps vector edit mode active. A straight non-area trace cleared the
anchor selection, disabled X/Y and left Lasso active, without changing artwork.
Reference: `.local/svg-lasso/figma-lasso-control.png`.

The native capture API supports straight drags only, so a complete freeform
reference loop, its transient fill/outline and Shift semantics were not verified.
PixlPrfct adds this measured control immediately after Direct Selection in its
existing Pen tools. The loop uses a 1px accent outline and the existing 15% accent
selection fill; Shift extends, matching the local box-selection convention.
Those transient details and the wider Pen tools layout are not certified pixel
parity. Evidence: `.local/svg-lasso/{tracing,live-preview}.png`.


## 2026-11-02 — Mirroring with an anchor group

Read-only inspection of live Figma desktop in Capwah Components selected the two
top anchors of Rectangle 4 with the Move vector tool. The right Vector inspector
retains the 184 × 24 CSS px, three-segment Mirroring row beneath Position, with
No mirroring outlined and the two other icons muted. X reads Mixed and Y is 248.
The multi-anchor layout does not introduce a new panel or dropdown. Reference:
`.local/svg-bulk-mirroring/figma-group-controls.png`.

Automatic approval review rejected clicking Mirror angle on this reference
artwork because it may change persisted vector state. No reference mode was
changed. Group geometry, handling of straight corners, and mixed-mode appearance
remain unverified; do not claim full interaction or pixel parity for them.
PixlPrfct retains its existing measured inspector control and curved-interior
anchor boundary, extending the local geometry semantics atomically to groups.
Its mixed state shows no selected segment and exposes an accessible description.
Local screenshots: `.local/svg-bulk-mirroring/{mixed,symmetric,live-preview}.png`.


## 2026-11-02 — Bulk midpoint insertion reference boundary

Read-only inspection of live Figma desktop in Capwah Components found the Vector
menu’s Join Selection, Smooth Join Selection, Delete and Heal Selection, Split
Vector, Simplify Vector and Offset Vector commands. No equivalent bulk midpoint
command appeared in this menu or the visible vector toolbar. No geometry command
was executed on the reference artwork. The rendered toolbar retains Move, Lasso,
Paint, Bend, Cut, Erase and More; its Move/Lasso controls are approximately 62 ×
24 CSS px at the 2× capture scale. The Mirroring row remains 184 × 24 CSS px.
Screenshot: `.local/svg-bulk-insertion/figma-vector-controls.png`.

PixlPrfct extends its existing midpoint action without changing layout, dimensions
or icon; the accessible label/tooltip becomes plural for a group. This is an
additional tool capability; equivalent bulk subdivision semantics and complete
reference pixel parity remain unverified. Local evidence:
`.local/svg-bulk-insertion/{inserted,live-preview}.png`.


## 2026-11-02 — Whole-subpath removal reference boundary

Read-only inspection of live Figma desktop in Capwah Components, Rectangle 4 in
vector-edit mode, confirmed the existing Move/Lasso/Paint/Bend/Cut/Erase/More
vector toolbar and Edit > Delete menu entry. At 2× capture scale, the toolbar is
approximately 529 × 40 CSS px with 24px-high inner controls; the Mirroring row
remains approximately 184 × 24 CSS px. Screenshot:
`.local/svg-subpath-removal/figma-vector-reference.png`.

No reference artwork was deleted or changed. Subpath-removal geometry and final-
anchor semantics therefore remain unverified against Figma. Pxl Prfct extends its
existing Delete control/keyboard action, retaining dimensions/icons and adding a
short selection hint. No new panel, dropdown or toolbar arrangement is introduced.
This verifies the local implementation, not full Figma workflow/pixel parity.


## 2026-11-02 — Smoothing existing paths reference boundary

Read-only live Figma inspection in Capwah Components confirmed More exposes Shape
builder and Variable width. Its dark menu measures approximately 190 × 64 CSS px
at 2× capture, with 24px action rows and 12px labels. The Vector menu exposes
Simplify Vector separately from Smooth Join Selection. No reference geometry
command was executed. `.local/svg-path-smoothing/figma-reference.png` records the
existing vector toolbar and right inspector after dismissing the menus.

Figma's [Simplify a vector path](https://help.figma.com/hc/en-us/articles/33792593975575-Simplify-a-vector-path)
documentation describes an adjustable slider that reduces points. That slider's
live appearance/interaction and underlying algorithm have not been verified.
Pxl Prfct's bounded smoothing feature reuses its shared 24px number field and
existing Path inspector styling with an explicit Smooth path action. It extends
the existing Pencil reduction policy to existing open/closed artwork; it is not
a verified facsimile of Figma's Simplify slider or an interactive smoothing brush.
The wider reference-parity gap remains open. Local evidence:
`.local/svg-path-smoothing/{smoothed,live-preview}.png`.


## 2026-11-02 — Multiple object selection

Live Figma object selection was inspected in the native app. The reference shows
individual and aggregate blue 1px outlines, approximately 7px white corner handles
with blue edges, 24px selected layer rows within a 32px pitch, and an “N selected”
heading in a 240px right inspector with 16px inset and 24px fields. Mixed position,
dimension, alignment and paint controls remain visible for multiple objects.
Shift layer ranges and Command-click toggles were exercised. Official gesture
semantics were also checked against [Select layers and objects](https://help.figma.com/hc/en-us/articles/360040449873-Select-layers-and-objects).
Reference geometry was restored after inspection and checked against its original
coordinates. Private reference evidence: `.local/svg-object-selection/figma-restored.png`.

The local bounded step reuses the existing layer rows, inspector typography and
blue selection accent. It adds individual/aggregate outlines, the count heading,
Shift-click, box/Shift extension, Command/Ctrl deep box, layer ranges/toggles and
Select All. Shift-click is distinguished from constrained single-object dragging.
Selection remains separate from saved artwork and edit history.

This does not certify full Figma parity: group resize/rotate handles, alignment,
mixed property editing and group paints are not implemented. No inactive lookalike
controls are presented as working features. Box selection intersects transformed
geometry bounds, not exact clipped/masked painted regions. The current single-
object inspector returns when one object is selected. Local preview:
`.local/svg-object-selection/live-preview.png`; six browser cases and four model
tests cover the implemented selection workflow. Batch object editing, duplication
and grouping remain explicit roadmap work. Local only, not alpha.21.


## 2026-11-02 — SVG object duplication

Read-only native Figma inspection in Capwah Components confirmed **Duplicate ⌘D**
in the Edit menu. At 2× capture, the Edit submenu is approximately 190 CSS px
wide; the layer context menu is approximately 200 CSS px wide. Both use 24px rows,
12px labels, about 8px outer padding and 16px text inset. The context surface is
#1e1e1e with a 12px corner radius, white labels and muted shortcut text; focused
rows use blue. Private evidence:
`.local/svg-duplication/{figma-edit-menu,figma-context-menu}.png`.

No reference artwork was duplicated or moved. Figma's official
[Copy and paste objects](https://help.figma.com/hc/en-us/articles/4409078832791-Copy-and-paste-objects)
documentation confirms Command/Ctrl+D and same-position ordinary object copies;
top-level frame spacing, Alt/Option-drag and repeated transformations are separate
behaviors. Only the ordinary same-position command is implemented in this step.

The SVG action uses the shared custom menu, measured compact dimensions and dark
palette, with Duplicate and its platform shortcut. The inspected Figma context
menu did not contain Duplicate: placing it there in SVG Animation is an explicit
quick-access extension, not a claim of identical command organization. No new
inspector panel or inactive controls were added. Geometry/animation correctness
is locally tested; complete Figma workflow/pixel parity remains open.


## 2026-11-02 — SVG sibling grouping

Read-only native Figma inspection in Capwah Components confirmed **Group selection
⌘G** in the layer context menu for a single selected rectangle. The Object menu
also exposes Group selection and disables Ungroup selection for that non-group.
The context surface remains approximately 200 CSS px wide, with 24px rows, 12px
labels, 8px outer padding, 16px text inset, 12px corners and the #1e1e1e dark
surface observed for duplication. Private reference capture:
`.local/svg-grouping/figma-context.png`. No grouping command or artwork mutation
was performed; the selected rectangle's restored X/Y coordinates were unchanged.

Figma's official [frames and groups guide](https://help.figma.com/hc/en-us/articles/360039832054-The-difference-between-frames-and-groups)
confirms Group/Ungroup shortcuts, group selection, double-click child access and
combined child bounds. Its [Ungroup API documentation](https://developers.figma.com/docs/plugins/api/properties/figma-ungroup/)
describes removing the wrapper, moving children to its parent and replacing the
selected group with its children. Structural editing on the live reference file
was not exercised, so appearance preservation is verified against local SVG
fixtures rather than claimed as complete Figma behavior parity.

The implementation uses the existing shared custom context menu with measured
compact rows and platform shortcuts. No new panel or native select is introduced.
Group-first clicks, Command/Ctrl deep clicks, double-click child access, child
selection after Ungroup and existing group controls work locally. Same-parent
Group and neutral structural Ungroup are the verified scope; transformed, styled,
animated or referenced wrappers remain guarded. General reparenting and complete
Figma workflow/pixel parity remain open. Local source only, not alpha.21.


## 2026-11-11 — Prototype tab, grid track handles and Trash, inspected live

Inspected in a scratch draft ("PixlPrfct parity scratch (trash test)") in the
live Figma web app at a 1513 × 784 viewport, dark theme. The file holds two
frames, a button, tall content and a 3 × 2 grid auto-layout frame. It was moved
to Trash to read the Trash menu and dialogs, then restored; nothing was
permanently deleted and no other file was touched.

### Trash (file browser)

- A file card's menu ends with **Move to trash**. Choosing it opens a dialog
  titled **Move file to trash**: "You're about to move the file **Name** to
  trash." / "You can always restore it later from the **Trash** section."
  Buttons, right-aligned: **Cancel** (outlined) and **Move file to trash** (blue).
- In Trash the card reads "Trashed by you just now" and its menu is
  **Duplicate to drafts**, a divider, **Restore**, **Permanently delete**.
- **Permanently delete** opens **Permanently delete file**: "You're about to
  permanently delete the file **Name**. You won't be able to restore it."
  Buttons: **Cancel** and a red **Permanently delete**.
- Both dialogs are 320 px wide and about 143 px tall: a 40 px title bar with
  a close ✕ and a divider, the message, a divider, and a 40 px footer with
  24 px buttons. Text is 11 px. (An earlier note here said 268 px; that was read
  from a screenshot scaled to 84%. Sizes are now taken from the page's own layout.) Restoring shows a toast "File restored · Show in Drafts".

PixlPrfct now matches the wording (with "project" for "file" on the Projects
page), the title bar, close button, dividers, 320 px width, 40 px header,
24 px buttons, the blue move button and the red delete button, and asks before
moving to Trash. Still different: there is no **Duplicate to drafts**; the
card does not say who trashed it or when; there is no "restored" toast link;
body spacing is close but not measured to the pixel.

### Prototype tab

- With a layer selected the tab shows **Interactions** with a **+**, then
  **Scroll behavior**. For a frame: **Overflow** with No scrolling,
  Horizontal, Vertical, Both directions. For a child: **Position** with
  Scroll with parent, Fixed (stay in place), Sticky (stop at top edge).
  A frame also shows **Flow starting point** above Interactions.
- **+** adds an interaction row shown as a chip, "Click ⊘ None" and then
  "Click → Screen B", and opens a floating **Interaction** panel beside the
  sidebar with **Trigger** and **Action** rows.
- Trigger menu: None | On click, On drag, While hovering, While pressing,
  Key/Gamepad | Mouse enter, Mouse leave, Mouse down, Mouse up | After delay.
- Action menu: None | Navigate to, Change to, Back, Scroll to, Open link |
  Set variable, Set variable mode, Conditional | Open overlay, Swap overlay,
  Close overlay | Play/Pause animation, Set playhead.
- After a destination is chosen: **Destination**, **Animation** (Instant,
  Dissolve, Smart animate | Move in, Move out, Push, Slide in, Slide out),
  then **Easing** (Ease out by default) and **Duration** (300ms) with a small
  animated preview, and a collapsed **State** section.
- The **+** in the Interaction panel's title bar opens the action menu to add
  another action to the same trigger. With two or more actions the panel widens
  to two columns: the trigger and an ordered action list ("Navigate to Screen B",
  "Set variable") with **+** and **−** below on the left, and the selected
  action's fields on the right.
- **Set variable** shows **Target** (a searchable variable picker with
  "Add new") and **Value**.
- **Conditional** is an action of its own and always shows the two-column
  panel, even as the only action. The list shows a block: an **if** row
  (branch icon, "if", then the committed test as a variable chip, a pink
  operator and the value, for example `if [Count] > 3`), an indented
  "Add action" (tooltip "Add nested action"), an **else** row and its own
  "Add action". Once a side has an action its "Add action" row goes away;
  with an inner action selected the **+** below the list adds to that side.
  The inner action menu is the normal one without Conditional, so
  conditionals do not nest. The right column shows **Action: Conditional**,
  a **Condition** label and a full-width "Write condition" field.
- Focusing the field opens an expression popover: "if | Write condition", an
  "All libraries" filter with **+**, and variables grouped by collection with
  their current value. Typing filters, Return inserts the highlighted
  variable as a chip, and the list then offers **Equal to ==, Not equal to
  !=, Greater than >, Greater than or equal to >=, Less than <, Less than or
  equal to <=**. Operators and literals can also be typed; clicking outside
  commits.
- Measured: block 182 px wide inside the 199 px column, radius 5, background
  #383838 at 50%; the if row solid #383838 with the top corners rounded; rows
  24 px high, 8 px apart; the selected block takes the blue selection tint.

Measured from the page's own layout (CSS px): the Interaction panel is 240
wide, or 440 with an action list (a 199 px list column and a 241 px settings
column); 13 px corner radius; background #2c2c2c; a 40 px title bar with an
11 px / 550 title and 24 px icon buttons; rows of 24 px controls on an 8 px
rhythm with 12 px / 16 px section padding; 64 px labels at 70% white; controls
137 px wide with a 1 px #444 border and 5 px radius. The panel sits 2 px left of
the sidebar, about level with the interaction's chip. A chip is 24 px high and
shows a **−** to its right on hover.

PixlPrfct now matches (rebuilt 2026-11-11): one chip per interaction with
"Click → Screen B" text and a − on hover; **+** adds a "Click → None"
interaction with its panel open; the floating Interaction panel with these
sizes, title bar, **+** action menu and close button; the Trigger, Action,
Destination, Animation, Easing, Duration order and names; the two-column
action list with **+** and **−** once there are two or more actions; the
section title Scroll behavior with Overflow and Position.

Still different:

- The Conditional action, its if/else block and the written condition field
  match in outline (added 2026-11-11): the field shows the chip, pink operator
  and value; its popover lists variables by collection with their values, then
  the six comparisons by name and symbol, takes a typed value, and commits on
  Return or on leaving. Popover sizes (about 257 px wide, 24 px rows) were read
  from screenshots, not the page layout. Not matched: the "All libraries"
  filter and **+** (new variable) row, variable type icons in the list,
  and/or, and comparing one variable with another. Figma lists matching
  variables while a value is typed; PixlPrfct lists nothing there because the
  value must be a literal.
  The older "Run: Always / Only when" setting on single actions remains as a
  PixlPrfct extra. The chip of a conditional-only interaction reads
  "Click → Conditional"; Figma's text there was not observed.
  The if row uses the existing shuffle icon; Figma's branch glyph needs adding
  to the separately maintained icon font.
- With an Interaction panel open, canvas shortcuts such as undo now work as in
  Figma, except while focus is inside the panel itself.
- Set variable uses Variable / Operation / Value fields rather than Target and
  Value with Figma's searchable picker.
- A chip with several actions shows the first action and "+N"; what Figma
  shows there was not observed. Whether Figma keeps the − visible on the open
  chip, and its exact chip padding, were read from a screenshot only.
- A new interaction's Destination defaults to another frame; Figma starts at None.
- Duration is a plain number field, not "300ms" with an icon. Dropdowns have
  no leading icons. There is no animation preview and no State section.
- Flow starting point sits below Scroll behavior rather than above Interactions,
  and a Present prototype button remains in the tab.
- The panel does not drag, and stays where it opens.
- Missing triggers: While hovering, While pressing, Key/Gamepad. Missing
  actions: Change to, Scroll to, Open link, Set variable mode, Play/Pause
  animation, Set playhead. Missing position: Sticky. Missing animations:
  Move in, Move out, Push, Slide in/out (PixlPrfct has Slide left/right/up/down).

### Grid auto-layout track handles

Re-inspected on 2026-11-11 at 100% zoom, with sizes converted to CSS px
(screenshots are scaled to 84%; the sidebar was read from the page layout).

- With a grid frame selected, hovering a cell shows a light-blue pill with a
  white edge centred over that cell's column and another beside its row. Pills
  are 22 × 10 px (10 × 22 for rows) and sit 34 px outside the frame.
- Hovering a pill turns it into a blue chip, 16 px high and 55 px wide for
  "1fr": a grip (three bars), the track size in white, and a chevron. Row chips
  are also horizontal and extend away from the frame.
- Clicking any part of the chip selects the track: a 2 px blue outline around
  the whole column or row, the chip stays, and the frame outline becomes dashed.
- Shift-click adds further tracks; neighbouring selected tracks share one outline.
- Dragging a chip reorders the track, and a multi-track selection moves together.
- Clicking the chevron of an already selected track opens a menu: **Fixed
  width (154.67)**, **Hug contents**, **Fill container (1fr)** with a check on
  the current one; the size text becomes editable.
- While tracks are selected the sidebar shows a **Grid** panel under the
  Design / Prototype tabs: a 13 px / 550 title with a 24 px close button, then
  **Columns** and **Rows** (11 px / 550) each with a 24 px **+**. Rows are 24 px
  controls 32 px apart: a 16 px track number at 40% white, a 76 px sizing menu
  (Fill), a 76 px value field with its own menu (1fr), and a 24 px **−** on
  selected rows. Selected rows are highlighted and their controls outlined in blue.

PixlPrfct now matches (rebuilt 2026-11-11): pills for the hovered cell's
column and row at those sizes and offsets, chips on hover and for selected
tracks, click / Shift / Ctrl-or-Command selection, the shared 2 px outline,
drag to reorder including several tracks, the chevron sizing menu with those
three entries, and the sidebar Grid panel with those row sizes. It works for
any selected grid frame, no longer only in "Edit spacing on canvas".

Still different:

- The chevron menu marks the current entry with a "✓" in its label rather
  than a check column, and has no icons.
- The size text in a chip cannot be edited in place; edit it in the Grid panel.
- The value field in the Grid panel is a plain text field, without Figma's
  attached menu. The sizing menu offers Fixed, Hug and Fill, plus the track's
  current mode if it is one of PixlPrfct's others (percent, em, auto, min/max content).
- The frame outline does not become dashed while a track is selected, and
  selected tracks get a light tint as well as the outline.
- After the selected track is removed, PixlPrfct keeps the panel open on the
  neighbouring track. What Figma does there was not observed.
- Chip colours and the exact grip and chevron shapes were matched by eye.
- Handles are not shown for a grid nested inside a rotated parent any
  differently from before; rotation was not checked.

Slots and set labels were inspected later the same day; see the section below.

## Slots and set labels — live web app, 2026-11-11

Inspected in the Figma web app at 100% in a scratch file: a two-variant set, a
component with an inner frame, and an instance of it.

Observed:

- **Convert to slot** (⇧⌘S, in the frame's context menu) converts at once and
  creates a property named after the frame. No chooser appeared.
- A slot is magenta on the canvas: outline, a light pink tint, a pink size
  pill, and a dotted pink outline around its component while it is selected.
  Its layer row is pink with a square-plus glyph. In an instance the slot shows
  the tint and a pink **+** in the middle; the instance panel lists
  "Content [Default]".
- The component's **Properties** list shows a filled 24 px chip: square-plus
  glyph, the name, then "· 1 item". On hover the chip narrows and a settings
  button and **−** appear. Clicking the name renames it in place. **+** opens
  "Create property": Variant, Text, Boolean, Instance swap, Slot.
- **Edit slot property** is a 304 px popover with a 40 px title bar. It has no
  Save button; edits apply as they are made. **Name** sits beside a 136×24
  field. **Description** is a 270×112 rich-text box ("How to use this slot")
  with a row of 24 px tools under the text, 30 px apart: Bold, Italic,
  Strikethrough, Heading, Bulleted list, Numbered list, Link, Code, Code
  block. **Settings**: Minimum layers and Maximum layers (120 px fields with
  steppers, "None"), then checkboxes 36 px apart: "Flag non-preferred
  instances", "By default, display empty slot", "By default, fill items on
  slot's counter axis" (disabled here, with an info icon). Last row:
  "Preferred instances", a "Learn more" link and **+**.
- Set and component labels are 11 px Inter in the component purple, with the
  glyph flush with the frame's left edge, a 4 px gap, and the text centred
  about 13.5 px above the boundary. "Parity Button" measured 67 px wide; Inter
  gives 68 px at 11 px and 74 px at 12 px. The 12 px figure recorded on
  2026-10-30 came from the desktop app and is superseded for the web app.
  A selected set shows a "2 Variants" pill and a **+** below it.

PixlPrfct now matches: the dialog title, the Name row, the description box
with the nine tools underneath in Figma's order, the limit fields on the right,
the "Flag non-preferred instances" wording, the property chip with its count
and hover-only edit and remove buttons, and 11 px canvas labels 25 px above
the frame. Strikethrough (`~~text~~`), headings (`# `) and code blocks
(fenced) were added to the stored description format to back the new tools.

Still different:

- Editing an existing slot property now matches in behaviour: a floating
  panel 2 px left of the properties panel, no Save button, each change applied
  as it is made (name on Return or leaving the field, description on leaving
  it, limits and checkboxes on change), and the description edited directly as
  formatted text. Clicking elsewhere or Escape closes it. Creating a property
  still uses a modal with a **Create property** button; Figma's create flow
  was not inspected. "Apply to all N variants" remains as a PixlPrfct extra.
- The link tool asks for the address in a field under the text. Figma's link
  entry was not inspected.
- The limit fields are plain number inputs without Figma's stepper arrows, and
  there is no "Learn more" link or info icon.
- "· N items" counts the layers bound to the property. What Figma counts
  there was not confirmed beyond the single case seen.
- Clicking the chip opens the dialog; Figma renames in place.
- Convert to slot still offers a choice of property; the pink tint, size pill
  and dotted component outline on the canvas, the instance **+** button, and
  the "N Variants" pill were not compared against PixlPrfct in this pass.

## Presence and share links — 2026-11-30

Inspected live Figma in Chrome (dark theme, 1800 × 902 CSS px viewport, file
"PixlPrfct parity scratch (trash test)") and measured PixlPrfct alpha.23 source
at the same viewport on the team server. Screenshots and measurements are in
`.local/figma-compare-2026-11-30/`. No Figma sharing setting was changed: the
Share settings page and its dropdown were opened, then cancelled.

**Not observable with one account.** Figma shows only your own avatar, even with
the same file open in a second tab by the same account. Other people's avatars
and their order, follow mode (frame, label, stop control) and Spotlight can't be
compared without a second Figma account. PixlPrfct's follow pill and 3 px frame
remain unverified.

Presence in the header:

| | Figma | PixlPrfct |
| --- | --- | --- |
| Location | Right panel's top row: y 12 in a 48 px row at the top of the window | Same row, but below PixlPrfct's 32 px Inspector title bar (y 44) |
| Own avatar | 24 px photo (one-letter fallback) inside a 51 × 24 "Multiplayer tools" button, overlapped by a 28 px round chevron (#383838, 2 px #2c2c2c border) | 24 px circle with two-letter initials, 10 px text, 1 px #2c2c2c border; no chevron |
| Order | Only self observable | Others first, self last |

People popover:

| | Figma | PixlPrfct |
| --- | --- | --- |
| Size and position | 224 px wide, 88 px tall for one person; centred under the avatar button, 8 px below | 224 px wide; left-aligned to the avatars, 8 px below |
| Surface | #1e1e1e, 13 px radius, no border | #2c2c2c, 12 px radius, 1 px #444 border (the stylesheet's #1e1e1e is overridden) |
| Insets | 8 px outer plus 4/8 px rows: 16 px sides, 12 px top and bottom | 16 px all round |
| Rows | 24 px avatar and name, 11/16 px, weight 450, white; "(You)" | 8 px coloured dot and name, 11 px, weight 400, #b3b3b3; Follow text button |
| Actions | Spotlight me (156 × 24, #0c8ce9, 5 px radius) and an audio button | None; Spotlight and audio are not implemented |

Share button: Figma is 54.5 × 32 with a 5 px radius, #0c8ce9 and 11 px text.
PixlPrfct is 57.4 × 32 with a 6 px radius, #0d99ff and 12 px text at weight 550.

Share dialog:

| | Figma | PixlPrfct |
| --- | --- | --- |
| Frame | 480 px, 13 px radius, #2c2c2c, no border (hairline inset and shadow) | 480 px, 12 px radius, #2c2c2c, 1 px #444 border |
| Header | 40 px; "Share this file", 11/16 px, weight 550; blue Copy link (#7cc4f8) with link icon; close | 40 px; "Share" plus the file name, 12 px, weight 700; grey Copy link; close |
| Body order | Invite field and Invite, Who has access, link-access row, people | Sign-in note, Link sharing card, Who has access, workspace and editing-mode rows, people, Save access and Done footer |
| Type | 11 px throughout | 12 px |
| People rows | About 32 px, role as plain text | 48 px with custom dropdowns |
| Second card | Publish to Community, Copy Dev Mode link, Copy prototype link, Get embed code, Move to folder | None |

Link sharing structure:

- **Figma:** link access is a row in Who has access ("Anyone · can view ›"). It
  opens a Share settings page with a back arrow and 40 px header. The page has a
  Who can access dropdown (People invited to file, the team, Anyone; 32 px, 1 px
  #444 border), helper text, What can they do (View or Edit), Additional security
  (Password required), Advanced (Viewers can copy, save, and export), and a
  Cancel / Save footer with Save disabled until something changes. Copy link in
  the header copies the file's address. Figma doesn't show the link itself or
  offer to replace it.
- **PixlPrfct:** a separate bordered Link sharing card (8 px radius, 12 px
  padding) shows the link in a 28 px field with Copy share link, Replace link and
  Turn off link buttons, and Joined by link below. This is a PixlPrfct-specific
  panel in place of Figma's row and settings page.

Presence and share links work, but they don't match Figma. The differences are
tracked as B46 and B47 in `TT-Design-System-Gaps.md`.

### Follow-up: fixes — 2026-11-30 (release branch, local)

Re-measured at the same 1800 × 902 viewport after the changes in `0c64c5b`.
Measurements and screenshots are `pixl-measure-after.json` and `pixl-*-after.png`
in `.local/figma-compare-2026-11-30/`.

| Surface | Now matches Figma | Still different |
| --- | --- | --- |
| Header avatars | One-letter avatars; your own avatar with the 28 px chevron (#383838, 2 px #2c2c2c border) 21 px in and 2 px up; Share button 32 px tall, 5 px radius, 11 px label at weight 450 | The group sits 32 px lower because of PixlPrfct's Inspector title bar. The accent is #0d99ff, not Figma's #0c8ce9. Others' order is unverified |
| People popover | 224 px, #1e1e1e, 13 px radius, 8 px outer and 4/8 px inner insets; 32 px rows, 24 px avatar, white 11/16 px names; centred 8 px below the avatar; Spotlight me 24 px tall with a 5 px radius | No audio button, so Spotlight me fills the row (192 px, not 156 px). Others are listed after the actions; Figma's order with others present is unverified |
| Share dialog | 480 px, 13 px radius, Figma's elevation without a border; 40 px header with "Share this file" at 16 px (11/16 px, weight 550) and a blue Copy link; Who has access label; 36 px link-access row with the icon at 12 px and text at 44 px; 32 px people rows; changes apply when chosen | No invite field and no second card (Publish to Community, Dev Mode and prototype links, embed). Workspace members and Editing mode rows are PixlPrfct's |
| Share settings | Back, title at 40 px (weight 500), close; Who can access as a 32 px custom dropdown (1 px #444, 5 px radius); helper text; What can they do with 16 px radios 24 px apart; 40 px footer with Cancel and Save ending 8 px from the edge, Save disabled until something changes | Options are "Only workspace members" and "Anyone with the link"; Edit is disabled because link guests can only view. No password or advanced options. The link field, Replace and Joined by link are PixlPrfct additions |

Spotlight me is implemented: everyone else in the file follows the person
spotlighting until they stop it. Someone who stops, or follows someone else,
stays out until the next spotlight. The leader sees "You are spotlighting" with
Stop. Figma's spotlight banners and follow mode still haven't been compared; that
needs a second Figma account.

These two surfaces override the app-wide dialog and control rules, whose 28 px
controls, 6 px and 12 px radii, 14 px titles and 16 px dialog padding differ from
Figma here. The other dialogs still use those app-wide values.

## Boolean operations and Flatten (live Figma, checked 2026-12-22)

- The selection header has a Boolean button with an arrow menu: Union (Option Shift U),
  Subtract (Option Shift S), Intersect (Option Shift I), Exclude (Option Shift E) and
  Flatten (Option Shift F). It also works with one layer selected.
- The new layer is named after the operation and keeps its original layers inside.
  Its bounds are the bounds of the result.
- Union, Intersect and Exclude take the top layer's fill. Subtract takes the bottom
  layer's fill. Strokes are dropped. An unfilled line contributes its stroke color and
  its thickness.
- Choosing another operation on an existing Boolean layer switches and renames it,
  and keeps its paint.
- Flatten replaces the selection with one vector and keeps the layer's name.
- The right-click menu showed Flatten, but not the four Boolean operations.

PixlPrfct follows this, with these differences: text is refused, the four operations
also appear in the right-click menu, and a compound vector cannot be split at an anchor.

## Use as mask (live Figma, checked 2026-12-22)

- Shortcut Control Command M, a header button that stays pressed for a mask, and the
  right-click menu. The bottom selected layer becomes the mask in a new "Mask group",
  and the mask stays selected. One layer on its own is wrapped the same way.
- The mask shows a Mask section: Alpha (use transparency), Vector (use shape outlines)
  and Luminance (use brightness). Its row in Layers has a mask icon and a "Mask" tag.
- A mask applies to the siblings above it, up to the next mask. A second mask starts
  a new run. The group's bounds come from its masks, not from the masked layers.
- Hiding the mask shows the layers unmasked. Removing it leaves the group and its name.
  Using the command again on a layer already in that group masks in place.
- Clicking the empty part of the mask selects the group. Clicking a masked-away part
  of a layer selects nothing.

PixlPrfct follows this. Differences: a layer directly on the page cannot be a mask, so
ungrouping a mask group on the page removes the mask, and layers inside a Boolean layer
cannot be masks. The small arrow between a mask and its layers is not drawn. How Figma
handles those page and Boolean cases was not checked.

## Flip, rotate, Outline stroke and Alt-drag (live Figma, checked 2026-12-30)

- Rotate 90° right, Flip horizontal and Flip vertical sit beside the Rotation field, for
  one layer or several. They act on the selection as a whole, around the center of its box.
- A flip mirrors everything, including text glyphs, a frame's children and an auto layout
  frame's order. Figma keeps it as a transform, so a layer flipped horizontally reads 180°.
- Outline stroke (Command Option O) on a filled shape leaves the fill under its own name
  and adds "<name> (Stroke)" above it, with both selected. A line becomes one vector,
  "<name> (Stroke)". The new vectors have a fill and no stroke.
- Alt-drag could not be driven by the browser automation used for this check, so its
  behavior is from general knowledge of Figma, not observed here.

PixlPrfct follows this, with these differences: a flip is stored as mirrored geometry, so
the Rotation field does not change to 180°; after Outline stroke the fill layer stays a
rectangle or ellipse instead of becoming a vector; flipping a main component also flips its
instances; and instances with contents, form controls, and grid or wrapping layouts cannot
be flipped. A `.fig` import still ignores a flip stored in the file.

## Styling part of a text layer (live Figma, checked 2026-12-30)

- With words selected in a text layer, Command B and Command U restyle only those words,
  and the Typography section shows the selection's values ("Bold").
- With the whole layer selected, a value that differs reads "Mixed". Command B then makes
  the whole layer bold and replaces the partial weights; underlines stay.
- Setting a selected word to 24px and red changed only that word. With the whole layer
  selected, size then reads "Mixed" and the Fill section reads "Click + to replace mixed
  content". The + button gives every word the layer's own color, and sizes stay mixed.
- A larger word makes its own line taller, and every word on the line shares one baseline.
- Type settings holds Alignment (with Justify), Decoration (none, underline, strikethrough),
  Case, Vertical trim, List style, Paragraph spacing, Truncate text and Wrap style.
- The link button in the Text header opens a small "Type or paste URL" field above the
  text. The linked text is underlined.
- Command Shift 8 turned the whole layer into a bulleted list, indenting it by 18px at 12px.

PixlPrfct differs in four ways. A line is as tall as CSS makes it, so exports match the
canvas; Figma's came out 4px shorter (50px, not 54px, for a 24px word among 12px text at
150%). A selected word takes one solid color at the layer's fill opacity. Italic has its own Style row in Type settings, where Figma
lists italics as font styles; and an instance's words cannot be restyled, following the
existing rule that instance appearance is edited in the main component.
