# 2.0 mm Mechanical Pencil Lead Sharpener (Vertical-Print Precision v2.2)

Parametric OpenSCAD design + **browser-based STL name customizer** custom-fitted to a harvested wedge-sharpener blade (`23.1 × 6.2 × 0.6 mm`, `2.7 mm` off-center hole) and an `M2 × 6.6 mm` screw (`1.4 mm` head, `5.2 mm` shank).

## Live Name Customizer (GitHub Pages)
Customize the engraved or raised name, bevel type, and radial bite directly in your browser (100% local WASM via `manifold-3d` + `opentype.js` + `three.js` — no backend, instant watertight binary STL & `.scad` export):

**https://tumesh007.github.io/lead-sharpener-2mm/**

Supports:
- Any custom name (default: **`Shivansh`**)
- **`bevel`**: **Double-Bevel** (facets on both faces) or **Single-Bevel** (facet on one face; mount flat face on seat)
- **`bite`**: **`0.05` / `0.10` (default) / `0.15` mm** radial cut depth per turn, with exact formula-derived `blade_edge_drop`
- **Engraved (debossed)** or **Raised (embossed)**
- Placement on **Back Spine (`-X`, 13×28 mm)**, **Flat Side (`-Y`, 11×28 mm)**, or **Both**
- **Vertical ↑**, **Vertical ↓**, or **Horizontal →** orientation
- **Liberation Sans Bold**, **Liberation Sans Narrow Bold**, and **Liberation Mono Bold**
- Auto-fit sizing and live minimum screw-wall thickness readout

## Pre-rendered STL Variants (`Shivansh` Engraved on `-X` Spine, `bite = 0.10 mm`)
- `stl/lead_sharpener_2mm_double_bevel.stl` — `bevel="double"`, `bite=0.10` (`blade_edge_drop = 0.405 mm`).
- `stl/lead_sharpener_2mm_single_bevel.stl` — `bevel="single"`, `bite=0.10` (`blade_edge_drop = 0.100 mm`).

## What Changed in v2.2
- **Explicit bevel & bite formula:** Replaced magic-number `blade_edge_drop` with `bevel`, `bite`, `blade_actual_t = 0.60`, `blade_edge_drop = bite + (bevel == "double" ? (blade_actual_t / 2) / cos(cone_half_angle) : 0)`, and an `assert()` guard rejecting invalid `bevel` values. Declared after `cone_half_angle` so OpenSCAD 2021.01 evaluates cleanly with `--hardwarnings`.
- **Restored `+Y` blunt-edge retaining wall:** Trimmed the open-top access cutout from `blade_w + shaving_slot_w + 5` to `blade_w + shaving_slot_w` (leaves a `3.6 mm` solid wall at `y >= 6.4 mm`; check `6.2 mm` blade fit in the `6.4 mm` slot for FDM shrinkage).
- **Flagged untested screw pilot:** Marked `screw_pilot_d = 1.55` as untested (assumes M2 self-tapping screw).
- **Web customizer updated:** Exposes `bite` (`0.05` / `0.10` / `0.15 mm`), loads all 6 OpenSCAD-rendered base STLs (`docs/models/base_<bevel>_bite<xxx>.stl`), and flags `double` + `bite=0.15` (`2.46 mm` blank / `1.86 mm` engraved rear wall).
- **Strict `render.sh`:** Added `--hardwarnings` to fail on any OpenSCAD warning or `undef`.

## Known Limitations (Unchanged in v2.2)
- Blade length (`23.1 mm`) exceeds the cone (`4.68 mm`) and crosses the `0.9 mm` dust-exit channel past `z ≈ 6.98 mm` (reaching the axis near `z ≈ 7.55–8.11 mm`), leaving no hard depth stop.
- `screw_pilot_d = 1.55 mm` is untested on real hardware.

## Local Rendering
```bash
chmod +x render.sh
./render.sh
```
Override parameters via environment variables:
```bash
BITE="0.10" LABEL_TEXT="Shivansh" LABEL_STYLE="emboss" LABEL_FACE="side" ./render.sh
```

## Recommended Print Settings (Bambu Lab A1 Mini / 0.4 mm Nozzle)
- **Orientation:** Flat on `Z = 0` (lead entry funnel down, bore vertical)
- **Layer Height:** `0.08 mm` – `0.12 mm`
- **Wall Loops:** `4`
- **Infill:** `25%` Gyroid
- **Supports:** None
- **Material:** PETG or PLA+

## Bundled Third-Party Components
- `docs/vendor/manifold.js` & `manifold.wasm` (`manifold-3d` 3.0.1, Apache-2.0)
- `docs/vendor/three.module.min.js` & `OrbitControls.js` (`three` 0.170.0, MIT)
- `docs/vendor/opentype.module.js` (`opentype.js` 1.3.4, MIT)
- `docs/fonts/Liberation*.ttf` (Liberation Fonts, SIL Open Font License 1.1)
