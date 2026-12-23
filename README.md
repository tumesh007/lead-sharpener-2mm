# 2.0 mm Mechanical Pencil Lead Sharpener (Vertical-Print Precision v2.3)

Parametric OpenSCAD design + **browser-based STL name customizer** custom-fitted to a harvested wedge-sharpener blade (`23.1 × 6.2 × 0.6 mm`, `2.7 mm` off-center hole) and an `M2 × 6.6 mm` screw (`1.4 mm` head, `5.2 mm` shank).

## Parallel Editions

The **v3.3 Micro** (latest), **v3.2 Micro Labelled**, **v3.1 Micro**, and **v2.3 Standard** designs are maintained side by side. v3.1 is the physically verified unlabelled spine-down design; v3.2 adds a recessed default name label; v3.3 centers the M2 screw hole (`+0.35 mm`) and adds a `2.2 × 0.5 mm` lead-in counterbore plus a screw test coupon; v2.3 retains the larger body.

| Edition | Model envelope | Print orientation | Guide bore / exit | Screw hole / counterbore | Name label | Test status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **v3.3 Micro** | `11.5 × 12 × 26 mm` | Spine-down by default | `2.55 mm` / `1.10 mm` | `11.60 mm` / `2.2 × 0.5 mm` | Recessed; default `Shivansh` on `-Y` side | CAD/mesh checked; not yet physically printed |
| **v3.2 Micro Labelled** | `11.5 × 12 × 26 mm` | Spine-down by default | `2.55 mm` / `1.10 mm` | `11.25 mm` / none | Recessed; default `Shivansh` on `-Y` side | CAD/mesh checked; labelled print not yet physically tested |
| **v3.1 Micro** | `11.5 × 12 × 26 mm` | Spine-down; print box `26 × 12 × 11.5 mm` | `2.55 mm` / `1.10 mm` | `11.25 mm` / none | Disabled | `single`, `bite=0.10`, round bore, PLA, A1 Mini, `0.08 mm` physically verified |
| **v2.3 Standard** | `18 × 20 × 28 mm` | Entry funnel down | `2.35 mm` / `0.90 mm` | `11.25 mm` / none | Customizable | `2.35 mm` bore build untested physically |

Use the [v3.1 Micro printing and assembly guide](PRINTING_V3_1_MICRO.md) for the verified unlabelled profile and setup. Its default direct-download STL is [`lead_sharpener_2mm_v3.1_micro_single_spine_down.stl`](stl/v3_micro/lead_sharpener_2mm_v3.1_micro_single_spine_down.stl); the full six-configuration web models are under `docs/models/v3_micro/` (v3.1/v3.2) and `docs/models/v3_3/` (v3.3). The v3.3 default is [`lead_sharpener_v3.3_default_spine_down.stl`](stl/v3_micro/lead_sharpener_v3.3_default_spine_down.stl) with editable [OpenSCAD source](lead_sharpener_v3.3.scad) and [`screw_test_coupon.stl`](stl/v3_micro/screw_test_coupon.stl).

Only the v3.1 Micro `single` / `bite=0.10` / round / `2.55 mm` configuration without engraving is physically verified. v3.3, the v3.2 label, all double-bevel, `bite=0.05` / `0.15`, fallback, v2.3 Standard `2.35 mm` bore, PETG, and other blade-batch options are not physically verified.

### v3.3 Micro

- **Centered M2 screw hole (`hole_from_end = 11.60 mm`):** Moved `+0.35 mm` toward the dust-exit end from `11.25 mm` to center in the `2.7 mm` blade hole.
- **Lead-in counterbore (`screw_lead_d = 2.2 mm`, `screw_lead_h = 0.5 mm`):** Seats the screw upright by hand and keeps its burr below the blade seat (leaves `~4.1 mm` thread engagement).
- **Check v3.2 before printing:** On your v3.2 print, the screw must touch the blade-hole edge nearest the pencil entry funnel. If it touches the edge nearest the dust exit instead, set `hole_from_end = 10.90`.
- **Print the coupon first:** [`screw_test_coupon.stl`](stl/v3_micro/screw_test_coupon.stl) ([source](screw_test_coupon.scad)) — `1 / 2 / 3` dots = `2.1 / 2.2 / 2.3 mm` counterbore. Pick the size where the screw drops in upright and drives without lifting plastic, then set `screw_lead_d`.
- **CAD/mesh verification (`./render_v3_3.sh`, OpenSCAD 2021.01 `--hardwarnings`):** All 6 blank base STLs, default labelled STL (`2521.498 mm³`), and `screw_test_coupon.stl` (`936.914 mm³`) are watertight binary STLs with 1 connected component and 0 non-manifold edges. `(pilot + counterbore) ∩ channel = 0.000 mm³` across all 6 configs; minimum rear wall behind the tilted pilot rim is **`1.957 mm`** on `single` / `bite=0.10` (`1.603–2.007 mm` across all 6 configs).

#### Technical Blueprint (`v3.3 Micro`, 1:1 True Scale on A4)
Generated with [Cota3D](https://mbmr3dworks.github.io/Cota3D/) from `lead_sharpener_v3.3_default_spine_down.stl` (`26.0 × 12.0 × 11.5 mm` spine-down print envelope, 300 DPI):

![Technical Blueprint — 2.0 mm Lead Sharpener v3.3 Micro (Cota3D)](preview/blueprint_v3.3_cota3d.png)

### v3.2 Micro Labelled

The v3.2 source restores a recessed label over the v3.1 Micro body. Defaults are `label_text="Shivansh"`, `label_face="side"` (`-Y`), `label_depth=0.5 mm`, `label_size=4.0`, and automatic size reduction to a `22 mm` text run. Set `label_text=""` to disable engraving; the resulting blank surface geometry matches the v3.1 single / `bite=0.10` model (`2537.194 mm³`). `label_face` also supports `back`, `spine`, and `none`; see the SCAD source for width-fit controls and caveats.

OpenSCAD 2021.01 `--hardwarnings` renders and mesh checks passed for the default labelled model and all six label-face/orientation combinations. At `1.4 mm` cutter depth, tested label cutters did not intersect the cone, blade-seat/slot, or screw pilot. These are CAD checks only: the labelled v3.2 print has not been physically tested. The supplied archive's STL is ASCII; the repository download is a binary STL rendered from its SCAD source.

#### Technical Blueprint (`v3.2 Micro Labelled`, 2:1 Scale on A4)
Generated with [Cota3D](https://mbmr3dworks.github.io/Cota3D/) from `lead_sharpener_v3.2_default_spine_down.stl` (`26.0 × 12.0 × 11.5 mm` spine-down print envelope, 300 DPI):

![Technical Blueprint — 2.0 mm Lead Sharpener v3.2 Micro (Cota3D)](preview/blueprint_v3.2_cota3d.png)

## Live Name Customizer (GitHub Pages)
Customize the **v3.3 Micro** (default), **v3.2 Micro Labelled**, **v3.1 Micro**, or **v2.3 Standard** directly in your browser (100% local WASM via `manifold-3d` + `opentype.js` + `three.js` — no backend, instant watertight binary STL & `.scad` export):

**https://tumesh007.github.io/lead-sharpener-2mm/**

Supports:
- Any custom name (default: **`Shivansh`**)
- **`bevel`**: **Single-Bevel** (default; standard DOMS / Nataraj blades — mount flat face on seat) or **Double-Bevel** (facets on both faces)
- **`bite`**: **`0.05` / `0.10` (default) / `0.15` mm** radial cut depth per turn, with exact formula-derived `blade_edge_drop`
- **Engraved (debossed)** or **Raised (embossed)**
- Placement on **Back Spine (`-X`, 13×28 mm)**, **Flat Side (`-Y`, 11×28 mm)**, or **Both**
- **Vertical ↑**, **Vertical ↓**, or **Horizontal →** orientation
- **Liberation Sans Bold**, **Liberation Sans Narrow Bold**, and **Liberation Mono Bold**
- Auto-fit sizing and live minimum screw-wall thickness readout

## Pre-rendered STL Variants (`Shivansh` Engraved on `-X` Spine, `bite = 0.10 mm`)
- `stl/lead_sharpener_2mm_single_bevel.stl` — **default**, `bevel="single"`, `bite=0.10` (`blade_edge_drop = 0.100 mm`).
- `stl/lead_sharpener_2mm_double_bevel.stl` — `bevel="double"`, `bite=0.10` (`blade_edge_drop = 0.405 mm`).

## What Changed in v2.3
- **Widened entry bore (`guide_bore_d = 2.35 mm`):** Increased from `2.15 mm` to compensate for `~0.20 mm` PLA vertical-hole shrinkage (targeting `~2.15 mm` printed bore). Extends `cone_length` from `~4.68 mm` to `~5.25 mm` and shifts the blade seat `+0.10 mm` outward.
- **Longer blade pocket (`blade_l = 23.5 mm`):** Increased from `23.3 mm` (`+0.4 mm` clearance over the `23.1 mm` blade) to relieve tight end-wall fit.
- **Default `bevel = "single"`:** Matches standard DOMS / Nataraj single-bevel sharpener blades (also set as the default in the web customizer).
- **Screw-wall margin:** Shifting the blade seat `+0.10 mm` outward raises the blank rear wall behind the M2 screw pilot above `2.50 mm` across all 6 configs (`2.56–2.97 mm` blank, `1.96–2.37 mm` with `0.60 mm` spine engraving).

## Earlier Changes (v2.2)
- Explicit `bevel`, `bite`, and `blade_actual_t = 0.60 mm` formula with `assert()` guard and OpenSCAD `--hardwarnings` rendering.
- Restored `+Y` blunt-edge retaining wall (`6.4 mm` slot width).
- Web customizer loads all 6 OpenSCAD-rendered binary base STLs (`docs/models/base_<bevel>_bite<xxx>.stl`).

## Known Limitations
- Blade length (`23.1 mm`) exceeds the cone (`5.25 mm`) and enters the `0.9 mm` dust-exit channel above `z ≈ 7.55 mm` (crossing the lead axis around `z ≈ 8.40 mm` for `single`, `bite=0.10`, and `z ≈ 6.67 mm` for `double`, `bite=0.10`); no hard depth stop added.
- `3mf/lead_sharpener_2mm_v2.2_A1Mini.3mf` is still from v2.2 — re-slice the v2.3 STL before printing.

## Local Rendering
```bash
chmod +x render.sh
./render.sh
```
Override parameters via environment variables:
```bash
BITE="0.10" LABEL_TEXT="Shivansh" LABEL_STYLE="emboss" LABEL_FACE="side" ./render.sh
```

Render the v3.1 Micro variants separately:
```bash
./render_v3.sh
```

The renderer uses OpenSCAD `--hardwarnings` for all six customizer models and four direct-download STLs. The existing `3mf/lead_sharpener_2mm_v2.2_A1Mini.3mf` is still built from v2.2; re-slice a fresh v3.1 Micro `.3mf` in Bambu Studio before printing the Micro edition.

Render the v3.3 Micro STLs and screw test coupon:
```bash
./render_v3_3.sh
```

Render the v3.2 default labelled STL as a binary mesh:
```bash
openscad --hardwarnings --export-format binstl -o stl/v3_micro/lead_sharpener_v3.2_default_spine_down.stl lead_sharpener_v3.2.scad
```

## Recommended Print Settings (PLA / 0.4 mm Nozzle)
- **Orientation:** Flat on `Z = 0` (lead entry funnel down, bore vertical)
- **Layer Height:** `0.12 mm`
- **Wall Loops:** `4`
- **Wall Generator:** `Arachne`
- **Outer Wall Speed:** `60 mm/s`
- **Brim:** `5 mm`
- **Supports:** `0%` (None)
- **Material:** PLA

## Bundled Third-Party Components
- `docs/vendor/manifold.js` & `manifold.wasm` (`manifold-3d` 3.0.1, Apache-2.0)
- `docs/vendor/three.module.min.js` & `OrbitControls.js` (`three` 0.170.0, MIT)
- `docs/vendor/opentype.module.js` (`opentype.js` 1.3.4, MIT)
- `docs/fonts/Liberation*.ttf` (Liberation Fonts, SIL Open Font License 1.1)
