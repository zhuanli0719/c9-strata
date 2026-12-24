# Strata · product register

Pure neutral dark charcoal hierarchy (`de-ai-ui` 4-step craft):
- L0 Canvas: `#0B0B0D`
- L1 Surface (`.panel`): `#141417` with subtle `rgba(255, 255, 255, 0.06)` hairline (no nested box-in-box borders)
- L2 Elevated / Well: `#1C1C21` (inputs, selects, huddle boxes, bias cards, HUDs, chips)
- L3 Hover: `#25252B`
- Concentric radii: `16px` panels → `10px` nested cards/maps → `8px` buttons/inputs/slots → `6px` badges/tags/avatars

Single product accent `--cyan: #009EE0` (text `#38BDF8`, `≤ 5%` visual area) reserved for primary CTA, active nav bar, active filter pills, and factor bars. Desaturated side semantics: Blue `#60A5FA` / Red `#F87171` / Amber `#EAB308` / Emerald `#34D399`. Typography uses `Plus Jakarta Sans` + `JetBrains Mono` with mandatory `tabular-nums lining-nums`. Desktop keeps both sides, the pool, and ranked actions aligned; charts use equal 3-column symmetric tracks (`repeat(3, minmax(0, 1fr))`). Below 1191px recommendations flow below the board. Persistent `56px` top rail preserves draft width.
