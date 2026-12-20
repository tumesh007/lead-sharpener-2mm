# 2.0 mm Mechanical Pencil Lead Sharpener (Vertical-Print Precision v2.1)

Parametric OpenSCAD design + **browser-based STL name customizer** custom-fitted to a harvested wedge-sharpener blade (`23.1 × 6.2 × 0.6 mm`, `2.7 mm` off-center hole) and an `M2 × 6.6 mm` screw (`1.4 mm` head, `5.2 mm` threaded shank).

## Live Name Customizer (GitHub Pages)
Customize the engraved or raised name directly in your browser (100% local WASM via `manifold-3d` + `opentype.js` + `three.js` — no backend, instant watertight binary STL & `.scad` export):

**https://tumesh007.github.io/lead-sharpener-2mm/**

Supports:
- Any custom name (default: **`Shivansh`**)
- **Double-bevel** (`0.355 mm` drop) & **Single-bevel** (`0.05 mm` drop)
- **Engraved (debossed)** or **Raised (embossed)**
- Placement on **Back Spine (`-X`, 13×28 mm)**, **Flat Side (`-Y`, 11×28 mm)**, or **Both**
- **Vertical ↑**, **Vertical ↓**, or **Horizontal →** orientation
- **Liberation Sans Bold**, **Liberation Sans Narrow Bold**, and **Liberation Mono Bold**
- Auto-fit sizing and live minimum screw-wall thickness readout

## Pre-rendered STL Variants (`Shivansh` Engraved on `-X` Spine)
- `stl/lead_sharpener_2mm_double_bevel.stl` — Symmetric double-bevel blade (`blade_edge_drop = 0.355 mm`, `0.05 mm` bite perpendicular to the `10°` cone wall).
- `stl/lead_sharpener_2mm_single_bevel.stl` — Chisel-ground / single-bevel blade (`blade_edge_drop = 0.05 mm`, flat back against plastic seat).

## What Changed in v2.1
- **Open-top blade access cutout:** Eliminated the unsupported `62 mm²` `80°`-overhang ceiling at `Z = 27.03–28.00 mm`.
- **Corrected double-bevel offset:** Changed default `blade_edge_drop` from `0.30 mm` (which landed `+0.005 mm` *outside* the cone wall) to `0.355 mm` (`~0.05 mm` bite matching single-bevel).
- **Customizable label parameters:** Added `label_text` (default `"Shivansh"`), `label_style`, `label_face`, `label_orientation`, `label_size`, `label_depth`, and `label_font`.
- **Flatpak OpenSCAD fallback:** `render.sh` now supports both native APT `openscad` and Flatpak `org.openscad.OpenSCAD`.

## Local Rendering
```bash
chmod +x render.sh
./render.sh
```
Override label parameters via environment variables:
```bash
LABEL_TEXT="Shivansh" LABEL_STYLE="emboss" LABEL_FACE="side" ./render.sh
```

## Recommended Print Settings (Bambu Lab A1 Mini / 0.4 mm Nozzle)
- **Orientation:** Flat on `Z = 0` (lead entry funnel down, bore vertical)
- **Layer Height:** `0.08 mm` – `0.12 mm`
- **Wall Loops:** `4`
- **Infill:** `25%` Gyroid
- **Supports:** None
- **Material:** PETG or PLA+

> Note: On the double-bevel variant, `0.6 mm` engraving on the `-X` spine leaves `~1.96 mm` (`~5` perimeters) solid wall behind the M2 screw pilot cylinder. Use the `-Y` side (`7.5 mm` solid wall) or raised style for deeper relief.

## Bundled Third-Party Components
- `docs/vendor/manifold.js` & `manifold.wasm` (`manifold-3d` 3.0.1, Apache-2.0)
- `docs/vendor/three.module.min.js` & `OrbitControls.js` (`three` 0.170.0, MIT)
- `docs/vendor/opentype.module.js` (`opentype.js` 1.3.4, MIT)
- `docs/fonts/Liberation*.ttf` (Liberation Fonts, SIL Open Font License 1.1)
