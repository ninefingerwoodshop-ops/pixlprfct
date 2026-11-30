# Beta exit criteria

Drafted 2026-11-14; gate status updated 2026-11-30. **Draft for the owner's
decision; not yet adopted.** The current release candidate is `0.1.1-alpha.23`,
built from `main` plus the Figma presence and Share fixes at `00824bc` (local
build, not yet published). This page defines
what "beta" promises and the evidence required before the alpha label is dropped.
The status column records evidence; it does not adopt this page or declare beta.

## What beta promises

A designer can do routine component-based screen work in PixlPrfct and trust that
the saved result is preserved:

- Local projects with version-aware saves, recovery and `.pixl` export/import.
- Frames, auto layout and grid; pages; components, variants and slots.
- Text, color and effect styles; variables; solid and gradient paints; effects.
- Figma `.fig` import as a file snapshot.
- Prototypes, the SVG Animator and path editing as implemented in the release
  candidate.
- PNG, SVG and PDF (page-image) export.
- The macOS desktop app and the browser editor. The Windows desktop app joins
  beta when it is signed.
- Local MCP agent editing.
- Self-hosted team workspaces, each team running its own infrastructure.

## What beta does not promise

Stated in the release notes and on the site, not hidden:

- Complete Figma visual and workflow parity.
- Masks, Boolean operations, advanced corner smoothing and slices.
- Rich text and links; nested instance-swap overrides.
- CRDT-grade real-time collaboration (the self-hosted "Edit together" merge is
  the supported team mode).
- Live Figma account or URL sync.
- Vector PDF export.
- Windows automatic updates.

Whether any item above is a beta blocker is decided by pilot evidence, not by
this list.

## Gates

| # | Gate | Passing evidence | Status 2026-11-30 |
| --- | --- | --- | --- |
| 1 | Scope statement | This page adopted by the owner; README and site carry the same limits | Draft |
| 2 | Release candidate | One build containing everything on `main`; full gates in [RELEASE_ACCEPTANCE.md](RELEASE_ACCEPTANCE.md) recorded against the installed build | Partly passed: alpha.23 source gates pass and the signed build is installed on this Mac. Presence (#90) and share links (#91) were compared with Figma and mostly fixed; smaller differences stay open as B46 and B47, and follow mode needs a second Figma account. The sleep probe was skipped (gate 3) |
| 3 | Reliability | `npm run test:sleep` passes with a real OS sleep/wake (B23); 727-layer latency re-measured on the candidate against the 100 ms p95 gate (B33); automated CI runs tests on every PR | Partly passed: CI runs build, unit tests, lint and types on every PR (#95; the browser suite runs by hand); latency 57.6 ms p95 on the rebuilt alpha.23. Real sleep/wake skipped by owner decision (2026-11-30); B23 stays open |
| 4 | Human pilot | 3-5 designers named and working on copies of real files under [PILOT_PLAN.md](PILOT_PLAN.md). The beta period is the pilot; its expansion criteria gate leaving beta, not entering it | Not started |
| 5 | Distribution | Notarized Mac build passes `scripts/desktop/release-check.mjs` and is run interactively on real hardware; the local-only browser editor is published at a permanent public address. Windows stays a labelled preview until it is signed or Store-signed (owner decision, 2026-11-15) | Partly passed: alpha.23 is notarized, passes the release check, and is installed and launched on this Apple silicon Mac (Intel untested; not yet published). Browser editor address not chosen |

Gate 5 (signing) is firm. A beta that shows an unknown-publisher warning is not
offered. Beta therefore launches on macOS and in the browser first; the unsigned
Windows installer keeps its preview label and is not described as beta.

Owner decision, 2026-11-30: the real OS sleep/wake test is skipped, because this
Mac can't be put to sleep for it. Beta may proceed without it. A dropped
connection after sleep (B23) remains a known risk. So far it is covered only by
simulated sleep/reconnect tests and a 40-minute idle test without OS sleep
(2026-10-30). The pilot should report any connection lost after sleep.

## Open decisions

- Adopt, change or reject the gates above.
- Pilot participant list (the pilot plan does not authorize invitations).
- B33: the remaining per-edit cost is local persistence. Reducing it changes the
  save or recovery format. Re-measured on alpha.23 at 48.9 ms p95, within the
  100 ms gate; whether to change persistence before beta is still open.
- The permanent public address of the browser editor. Projects are stored per
  origin in each visitor's browser, so changing the address later orphans them.
- Beta version scheme (for example `0.2.0-beta.1`). The desktop app identifier is
  effectively fixed as `app.pixlprfct.desktop`: alpha.22 was the first signed
  distribution, and changing it now would make macOS treat beta as a new app.
