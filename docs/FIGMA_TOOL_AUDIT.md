# Figma tool audit — 2026-11-30

The requirement (see `AGENTS.md`): PixlPrfct offers every tool Figma has, plus its
own. This audit lists Figma Design's tools and says, for each, whether PixlPrfct
has it.

**How it was done.**
- **Figma side:** read from live Figma in Chrome on 2026-11-30, in the file
  "PixlPrfct parity scratch (trash test)": every main-menu submenu, the right-click
  menu, the toolbar groups, Draw mode, Dev Mode, the Design and Prototype panels,
  the Share dialog and the left rail. Menus were opened, never run, and nothing in
  the file was changed.
- **PixlPrfct side:** an inventory of `main` taken from the code, not the docs, plus
  targeted code searches for every tool marked missing. It also counts the
  presence, Spotlight and Share changes on the alpha.23 branch (PR #97).
- **Limits:** this is a code and menu audit. Items marked Has were not each
  exercised by hand in the app.

**Status values:** **Has** (works), **Partial** (exists but limited; the gap is
named), **Missing**, **Out of scope** (another Figma product, or a choice already
made), **Not checked**.

## Beta priority list

The beta promise is routine component-based screen work. These are the missing or
partial tools a designer doing that work would reach for, most common first.

**Priority 1: everyday tools**
1. ~~**Boolean operations** (Union, Subtract, Intersect, Exclude) and **Flatten**.~~ Merged in #109 (2026-12-22). Text cannot be combined or flattened yet.
2. ~~**Masks** (Use as mask).~~ Merged in #109 (2026-12-22).
3. ~~**Outline stroke**.~~ Built 2026-12-30 on `feat/flip-rotate-altdrag-outline`; not yet merged. Text and frames are skipped.
4. ~~**Alt-drag to duplicate on the canvas.**~~ Built 2026-12-30 on the same branch; not yet merged.
5. ~~**Flip and rotate 90°/180° for every layer type.**~~ Built 2026-12-30 on the same branch; not yet merged. Flip is refused for
   component instances with contents, form controls, and grid or wrapping layouts.
6. **Rich text.** Started 2026-12-30 on `feat/rich-text`; not yet merged. Built: weight,
   italic, underline, strikethrough, size, font and solid color on part of a text layer.
   Still missing: lists, links, justified alignment.
7. **Find and replace** for text, plus Find next and previous.
8. **Selection colors** in the Design panel.
9. **Per-layer export settings:** several sizes and formats saved on a layer.
10. **Instance-swap component properties** and nested instance swapping.
11. **Prototype actions:** Open link, Scroll to, and Change to (interactive
    components). Triggers: key/gamepad, While hovering and While pressing.
12. **Shape options:** polygon point count, star points and ratio, ellipse arcs.

**Priority 2: common, but designers can work around them**
- Copy and paste properties; Select all with same fill, stroke, font and so on;
  Select matching layers; Select inverse.
- Copy as PNG, SVG and CSS from the canvas.
- Tidy up, Pack, Round to pixel.
- Rulers, pixel grid, Outline view, Pixel preview.
- Draw mode's Brush tool and brush styles. Today Draw mode only picks the Pencil.
- Corner smoothing.
- Vector: Simplify, Offset, Delete and heal, Smooth join.
- Measurement distances on Alt-hover between layers.
- Version history for local files (cloud files have it).
- Prototype: Move in, Move out and Push transitions, spring easing, overlay
  transitions beyond Instant/Dissolve, prototype device and background settings,
  copy flow link.
- Dev Mode: Ready for dev status, redlines, and code beyond CSS/HTML.
- Share: invite by email from the Share dialog, prototype and Dev Mode links,
  embed code, link password.
- Text: font size, weight, line height and letter spacing nudge shortcuts;
  paragraph spacing and indent.

**Priority 3: less common or larger projects**
- Branching.
- Audio in files.
- Spell check, right-to-left text.
- Full real-time co-editing. Today "Edit together" polls rather than streaming.
- Import from Sketch.
- Plugins and widgets (see Out of scope).

**Also found** (bugs or gaps in what exists, not missing tools):
- ~~The keyboard shortcuts dialog is out of date.~~ The missing shortcuts were added
  2026-12-30 on `feat/flip-rotate-altdrag-outline`; not yet merged.
- The Undo and Redo toolbar buttons are hidden, so they're reachable only by
  shortcut or menu.
- The Actions panel (⌘K) omits Section, Slice, Comment, Annotation, Measurement,
  Spec and Text on path.
- The top-bar Export button opens code export, not artwork export.

## Toolbar

| Figma tool | Status | PixlPrfct notes |
| --- | --- | --- |
| Move, Hand, Scale | Has | V, H, K; Scale % in the inspector |
| Frame (with presets) | Has | Phone, Tablet, Desktop, Presentation, Social, Paper presets |
| Section | Partial | A frame with a section role; no section-specific behavior |
| Slice | Partial | Draw and export slices; no Show slices view toggle |
| Rectangle, Line, Arrow | Has | |
| Ellipse | Partial | No arc, sweep or ratio |
| Polygon, Star | Partial | Fixed geometry; no point count or ratio; no shortcut |
| Image/video | Has | PNG, JPEG, WebP, SVG, MP4, WebM |
| Pen, Pencil | Has | Pencil smoothing |
| Text, Text on path | Has | |
| Code | Partial | Opens PixlPrfct's Behaviors (JavaScript interactions), not Figma's code layers |
| Spec | Not checked | PixlPrfct has a spec-note region; Figma's Spec wasn't compared |
| Comment | Partial | Canvas pins and team comment threads exist but are separate systems |
| Annotation | Has | |
| Measurement | Partial | Manual measure only; no Alt-hover distances |
| Actions (⌘K) | Partial | Command panel with fewer entries |
| Draw / Design / Dev Mode switch | Partial | Draw mode has no tools of its own |
| Draw mode: Brush | Missing | No brush tool or brush styles |

## File menu

| Figma tool | Status | PixlPrfct notes |
| --- | --- | --- |
| New design | Has | Also New SVG Animation document |
| New FigJam, Slides, Make, Spec, Buzz, Site | Out of scope | Other Figma products |
| Import from Sketch | Missing | `.fig`, `.pixl`, `.json` and SVG import exist |
| Place image/video | Has | |
| Duplicate file | Missing | Pages duplicate; whole files don't |
| Save local copy | Has | `.pixl` |
| Save to / Show version history | Partial | Cloud files only |
| Export | Has | SVG, PNG, JPEG, PDF; scales; ZIP batches |
| Export frames to PDF | Partial | Pages are images with a text layer, not vector |
| Create branch | Missing | |

## Edit menu

| Figma tool | Status | PixlPrfct notes |
| --- | --- | --- |
| Undo, Redo | Has | Toolbar buttons hidden |
| Copy as text / CSS / SVG / animated SVG / PNG | Partial | CSS copy in the layer CSS inspector and Dev Mode; no copy as PNG/SVG |
| Paste over selection, Paste to replace | Has | |
| Duplicate, Delete | Has | |
| Find, Find next, Find previous, Find and replace | Partial | Layer and page name search only; no text find or replace |
| Set default properties, Copy properties, Paste properties | Missing | |
| Pick color | Partial | Eyedropper inside the color picker, where the browser supports it |
| Select all | Partial | ⌘A selects siblings at the current level |
| Select matching layers, Select inverse | Missing | |
| Select all with same properties / fill / stroke / effect / text / font / instance / variant | Missing | |
| Select none | Has | Escape |

## View menu

| Figma tool | Status | PixlPrfct notes |
| --- | --- | --- |
| Layout guides | Has | Shift G |
| Pixel grid, Rulers, Outlines, Pixel preview | Missing | |
| Show slices, Frame outlines, Mask outlines | Missing | |
| Comments, Annotations visibility | Not checked | |
| Memory usage, Additional labels | Missing | Low priority |
| Minimize UI, Show/Hide UI | Partial | Panels collapse and dock; no single hide-UI toggle found |
| Multiplayer cursors toggle | Not checked | Cursors show; a toggle wasn't found |
| Switch to Draw / Dev Mode, Panels | Has | Plus Motion mode |
| Zoom in, out, to fit, to selection, to 100% | Has | |
| Previous/next page, previous/next frame | Missing | Tab moves between siblings |

## Object menu

| Figma tool | Status | PixlPrfct notes |
| --- | --- | --- |
| Frame selection, Group, Ungroup | Has | |
| Wrap in new section, Convert to section, Convert to frame | Missing | |
| Set as thumbnail | Missing | |
| Use as mask | Has | Alpha, Vector and Luminance; Ctrl Cmd M or Ctrl Alt M; kept in SVG, raster and web export and in Figma imports (branch, 2026-12-22). Not directly on a page: see the UI reference |
| Build this with code | Out of scope | Figma AI; PixlPrfct exports code and supports MCP agents instead |
| Add auto layout, hug and fill | Has | Flex and CSS grid |
| Suggest auto layout | Missing | |
| Remove all auto layout | Partial | Removes layout on the selection |
| Lock/unlock aspect ratio | Has | |
| Resize to fit | Not checked | Text Fit height exists |
| Create component | Has | |
| Slots: convert, wrap, reset | Has | |
| Reset instance, Detach instance, Go to main component | Has | |
| Push changes to main component | Partial | Pushes text and style overrides |
| Restore main component | Missing | |
| Bring to front / forward, Send backward / to back | Has | |
| Flip horizontal / vertical | Partial | Shift H / Shift V, for one layer or a selection. Refused for instances with contents, form controls, and grid or wrapping layouts (branch, 2026-12-30) |
| Rotate 180°, 90° left / right | Has | Any layer or selection, around the shared center (branch, 2026-12-30) |
| Flatten | Partial | Alt Shift F. Shapes and vectors, not text (branch, 2026-12-22) |
| Outline stroke | Partial | Ctrl/Cmd Alt O. Shapes, vectors, lines and arrows, also inside groups; not text or frames (branch, 2026-12-30) |
| Boolean groups: Union, Subtract, Intersect, Exclude | Partial | Editable originals, selection-header menu, Alt Shift U/S/I/E. Text is refused; Figma imports still arrive as flattened paths (branch, 2026-12-22) |
| Show/Hide, Lock/Unlock | Has | |
| Hide other layers | Missing | |
| Collapse layers | Has | |
| Remove fill, Remove stroke | Partial | Via the paint stack, not menu commands |
| Swap fill and stroke | Missing | |
| Remove interactions | Not checked | |
| Delete contents | Has | For slots |

## Text menu and typography

| Figma tool | Status | PixlPrfct notes |
| --- | --- | --- |
| Font family, weight, size, line height, letter spacing | Has | Google Fonts |
| Mixed styles in one text layer | Partial | Font, size, weight, italic, underline, strikethrough and one solid color. Not line height, letter spacing, case, color opacity, gradients, styles or variables (branch `feat/rich-text`, 2026-12-30; not merged) |
| Bold | Has | As font weight |
| Italic | Has | ⌘I or Type settings. Slanted by the browser; true italic font files aren't loaded (branch `feat/rich-text`, 2026-12-30; not merged) |
| Underline, Strikethrough | Has | ⌘U, ⌘⇧X or Type settings; not on text along a path (branch `feat/rich-text`, 2026-12-30; not merged) |
| Create link | Missing | |
| Bulleted and numbered lists, indentation | Missing | |
| Align left / center / right, top / middle / bottom | Has | |
| Justify | Missing | |
| Adjust: font size, weight, line height, letter spacing up/down | Missing | Shortcuts |
| Case: original, upper, lower | Has | Also Title case |
| Text direction: right to left | Missing | |
| Spell check | Missing | |
| Auto width, auto height, fixed size | Has | |
| Text styles | Has | |
| Paragraph spacing, OpenType features, truncation | Missing | |

## Arrange and Vector menus

| Figma tool | Status | PixlPrfct notes |
| --- | --- | --- |
| Align left / centers / right / top / middle / bottom | Has | |
| Distribute horizontal / vertical spacing | Has | |
| Distribute left / centers / right / top / middle / bottom | Not checked | |
| Tidy up, Pack horizontal / vertical, Round to pixel | Missing | |
| Join selection | Has | |
| Split vector | Has | Split at an anchor |
| Smooth join, Delete and heal | Missing | |
| Simplify vector | Partial | Whole-path smoothing in the SVG Animator only |
| Offset vector | Missing | |
| Edit anchors: smooth, corner, add, delete, nudge | Has | |

## Design panel

| Figma section | Status | PixlPrfct notes |
| --- | --- | --- |
| Position: alignment, X/Y, rotation | Has | |
| Layout and auto layout, including grid | Has | Richer CSS grid controls |
| Constraints | Has | |
| Appearance: opacity, corner radius, blend mode | Has | 18 blend modes |
| Corner smoothing | Missing | |
| Fill: solid, gradients, image, video | Has | Also pattern and shader paints, image adjustments |
| Stroke: weight, position, dashes, caps, joins, per-side | Has | Also arrow tips |
| Effects | Partial | Drop and inner shadow, layer and background blur, glassmorphism. Figma's newer effect types weren't compared, because listing them needs an effect added to the file |
| Selection colors | Missing | |
| Layout guide | Has | Columns, rows, grid, guide styles |
| Export settings on the layer | Partial | One Export artwork button; no saved per-layer settings |
| Styles: color, text, effect | Has | |
| Variables | Partial | Collections, modes, aliases and binding; no scopes or code syntax |

## Prototype

| Figma tool | Status | PixlPrfct notes |
| --- | --- | --- |
| Flow starting points | Partial | Name only; no description or copy flow link |
| Interactions panel and canvas connections | Has | |
| Triggers: click, drag, hover, press, after delay | Has | |
| Triggers: key/gamepad, While hovering, While pressing | Missing | |
| Actions: navigate, back, overlays, set variable, conditional | Has | |
| Actions: Open link, Scroll to, Change to | Missing | |
| Transitions: instant, dissolve, Smart animate, slide | Partial | Overlays only get Instant and Dissolve |
| Transitions: Move in/out, Push; spring easing | Missing | |
| Scroll behavior | Has | |
| Prototype settings: device, background | Partial | Device chrome is set per frame |
| Presentation player | Has | |
| Prototype with Agent | Out of scope | Figma AI |

## Dev Mode

| Figma tool | Status | PixlPrfct notes |
| --- | --- | --- |
| Inspect: size, CSS, HTML | Has | |
| Code in other languages (iOS, Android) | Missing | |
| Box model, redlines, spacing measurements | Missing | |
| Ready for development status | Missing | |
| Code Connect | Missing | |
| MCP | Has | PixlPrfct's MCP server edits the document |
| Export from Dev Mode | Has | Export project |
| Dev Mode plugins | Out of scope | Plugins |

## Collaboration and sharing

| Figma tool | Status | PixlPrfct notes |
| --- | --- | --- |
| Share dialog: who has access, link access, roles | Has | Self-hosted team workspaces |
| Invite by email from the Share dialog | Missing | Workspace invitations exist elsewhere |
| Link password; viewers can copy/export setting | Missing | |
| Copy prototype link, Copy Dev Mode link, embed code | Missing | |
| Move to folder | Not checked | |
| Comments: threads, replies, resolve, mentions | Has | |
| Comments pinned to canvas points | Partial | Team threads anchor to layers or pages |
| Presence avatars, cursors, follow | Has | |
| Spotlight me | Has | PR #97 |
| Audio | Missing | |
| Real-time co-editing | Partial | "Edit together" merges by polling |
| Version history | Partial | Cloud files only |
| Branching | Missing | |
| Libraries: publish, update, add | Has | |
| Notifications | Has | |
| Publish to Community | Out of scope | |

## Preferences

| Figma tool | Status | PixlPrfct notes |
| --- | --- | --- |
| Snap to objects and geometry | Has | Global settings |
| Snap to pixel grid | Missing | No pixel grid |
| Nudge amount | Not checked | Shift nudges 10 px |
| Theme | Out of scope | Dark theme by design |
| Other preferences: rename duplicated layers, highlight on hover, scroll-wheel zoom and so on | Not checked | Low priority |

## Out of scope or already decided

- **Other Figma products:** FigJam, Slides, Make, Sites, Buzz.
- **Figma AI:** Agents, Build this with code, Find similar designs, Prototype with
  Agent, Weave tools. PixlPrfct's equivalent route is MCP agent editing.
- **Plugins and widgets:** recorded as excluded at your request
  (`FIGMA_UI_REFERENCE.md`). Confirm this still holds under "all the tools Figma has".

## PixlPrfct's own tools

Tools PixlPrfct has beyond the Figma list above:
- **SVG Animator:** a separate animated-SVG workspace with keyframes, easing,
  morphing, motion paths, gradient animation and animated or reduced-motion export.
- **Motion mode:** a timeline with keyframes for position, scale, rotation, size,
  opacity and radius.
- **Code export:** HTML/CSS/JS, React, Vue, Angular, Rust (Leptos), and a CSS
  canvas mode that shows live browser layout.
- **Behaviors:** JavaScript interactions (fade, slide, accordion, tabs, modal,
  custom code) with a sandboxed preview.
- **Form controls:** 26 control types with states and validation.
- **Paints:** shader paints (mesh gradient, noise, waves, custom GLSL) and pattern
  paints.
- **Teams:** self-hosted workspaces, editing handoff, reviews with approve and
  request changes, and library releases with rollback.
- **Agents:** an MCP server for agent editing and installation setup.
- **Other:** icon library, device chrome per frame, local-first recovery, and
  `.fig` import.
