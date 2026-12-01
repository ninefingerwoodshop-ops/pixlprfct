# Product interface requirements

PixlPrfct must offer every tool and workflow Figma has, plus PixlPrfct's own tools. This is a standing product requirement. The interface should feel familiar to someone who uses Figma, but it does not need to match Figma pixel for pixel (owner decision, 2026-11-30, replacing the earlier pixel-perfect requirement).

- Tool coverage comes first. Prioritize missing Figma tools and workflows over visual differences, and don't open work only to match exact dimensions, radii, spacing or colors.
- Before implementing or changing an equivalent tool, check how it works in live Figma: what it does, its options, states and interactions, and roughly where it lives. Match that behavior and place it where a Figma user would look for it.
- Do not substitute invented panels or simplified workflows for a Figma tool. In particular, Motion uses a full-width docked timeline with tracks and a time ruler; animation properties belong in the right inspector.
- Implement working controls; do not represent placeholders as finished functionality or claim a tool is complete without verification.
- Additional PixlPrfct tools (such as the SVG Animator, Motion, MCP agent editing and self-hosted teams) extend this foundation without redesigning the familiar interface.
- Use the application's shared custom dropdown and input components. Do not introduce browser-native visible select menus.
- Use the Figma-style dark palette throughout the application, including projects, account/setup, editor chrome, dialogs and popovers. Keep document paint colors independent of the interface theme.
- Use the PixlPrfct logo and branding rather than Figma's branding.

See `docs/FIGMA_UI_REFERENCE.md` for recorded Figma observations.

# Running gap tally

Keep `docs/TT-Design-System-Gaps.md` current when working its reported gaps.
Preserve completed entries: check/strike them through and append a dated resolution
with verification evidence. Distinguish local fixes from shipped changes and
workarounds from full resolution. Reconcile incoming versions without dropping
new or unresolved items. TerritoryIQ code and design-file work remain tracked
separately from PixlPrfct fixes unless the user expands the scope.
