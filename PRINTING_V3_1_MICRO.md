# Printing, Name Label & Assembly Guide — v3.1 Micro Edition

- **Model Envelope:** `11.5 × 12.0 × 26.0 mm` (~2.9 g PLA estimate — update from Bambu Studio slice readout)
- **Print Orientation & Bounding Box:** `spine_down` default (`26.0 × 12.0 × 11.5 mm` on plate) — `-X` spine sits flat on `Z = 0`, blade pocket and shaving slot face straight upward
- **Hardware:** Salvaged standard single-bevel blade (`23.1 × 6.2 × 0.6 mm`, off-center `2.7 mm` hole `3.7 mm` from sharp edge, `11.25 mm` from entry-side end — DOMS / Nataraj style) + original `M2 × 6.6 mm` screw (`1.4 mm` head, `5.2 mm` shank)
- **Companion Editions:** `v2.3 Standard` (`18.0 × 20.0 × 28.0 mm`, vertical `2.35 mm` bore) stays in parallel for a larger grip and browser-customized name labels. `v3.2 Micro Labelled` restores a recessed default `"Shivansh"` side label; it is CAD/mesh checked but has not been physically tested.

## Test Status Matrix
| Variant / Setting | Status | Notes |
| :--- | :--- | :--- |
| `v3.1 Micro` `spine_down`, `round`, `2.55 mm` bore, `single`, `bite=0.10`, `1.55 mm` pilot | **Physically verified** | Bambu Lab A1 Mini (`0.4 mm` nozzle), PLA, `0.08 mm` layer height — snug blade fit, firm M2 bite, sharpens `2.0 mm` lead to `~0.3 mm` |
| `double`-bevel STLs | **Untested** | CAD/mesh check only |
| `bite = 0.05` / `0.15 mm` STLs | **Untested** | CAD/mesh check only |
| `teardrop_2.35` fallback (`spine_down`) | **Untested** | CAD/mesh check only |
| `vertical_2.35` fallback (`Z = 0` funnel down) | **Untested** | CAD/mesh check only |
| PETG filament | **Untested** | Shrinkage and screw-boss grip differ from PLA |
| Other DOMS / Nataraj blade batches | **Untested** | Stamping offsets can vary ~0.2–0.5 mm across brands/batches |
| Long-term durability | **Untested** | PLA screw-boss creep over weeks and `1.10 mm` dust-channel packing after repeated sharpens |
| `v2.3 Standard` vertical `2.35 mm` bore | **Untested** | Earlier `v2.2` test printed `2.15 mm` and was manually drilled |

## Why Name Engraving Is Omitted on v3.1 Micro
- In `spine_down` orientation, the flat `-X` spine sits directly on the Textured PEI Plate (`Z = 0`), turning recessed spine text into messy first-layer bridging.
- True minimum rear backing behind the tilted pilot rim (`0.775 × sin(10°) = 0.135 mm` offset included) is **`2.018 mm`** on `single`, `bite = 0.10` (`2.609 mm` behind the actual `4.6 mm` screw tip), and **`1.663 mm`** on `double`, `bite = 0.15`. Engraving `0.60 mm` deep reduces those to **`1.418 mm`** / **`1.063 mm`**, raising split risk when driving a self-tapping screw.
- The `+Y` retaining wall is only `1.60 mm` thick (4 wall loops) — engraving `0.60 mm` there drops it to `1.00 mm`.
- **Want custom text?** Use the parallel **v2.3 Standard** browser customizer or edit the **v3.2 Micro** OpenSCAD source (`lead_sharpener_v3.2.scad`). The v3.2 engraved model is not yet physically tested.

## Verified Bambu Studio Settings — `spine_down` (0.4 mm Nozzle, PLA, A1 Mini)
Base preset: **`0.08mm Extra Fine @BBL A1M`** (~143 layers across `11.5 mm`; typically ~12–18 min depending on cooling slowdown).

| Tab / Menu | Setting | Value | Reason |
| :--- | :--- | :--- | :--- |
| **Filament** | Nozzle temp | `215°C` *(first & other)* | Slightly cooler than stock `220°C` to limit bore roof sag while keeping PLA layer bonding |
| **Filament** | Textured PEI Plate | `65°C` | Flat adhesion across `26.0 × 12.0 mm` spine |
| **Filament** | Part cooling fan | `100%` after layer `2` | Crisp horizontal bore arch and `1.10 mm` exit hole |
| **Quality** | Layer height / First layer | `0.08 mm` / `0.16 mm` | Keeps ~51 blade-seat steps (`0.08 mm`) smaller than `0.10 mm` bite |
| **Quality** | Seam position | `Aligned` | Keeps seam bumps out of random spots in the `2.55 mm` collar (paint off the blade seat if needed) |
| **Quality** | Wall generator | `Arachne` | Clean perimeters inside `1.60 mm` retaining wall & `1.63 mm` funnel wall |
| **Quality → Advanced** | Order of Walls | `Inner/outer` | Anchors overhangs before outer bore contours |
| **Quality → Advanced** | Precise wall *(Dev mode)* | Enabled *(Bambu Studio v2.3.0+)* | Cleaner slot/bore dimensions; leave off on v2.1–v2.2 with Arachne |
| **Quality** | X-Y hole compensation | `0.00 mm` | `guide_bore_d` is already set to `2.55 mm` |
| **Strength** | Wall loops | `4` | Solid perimeters around retaining wall & screw boss |
| **Strength** | Top / Bottom shell layers | `10` top / `9` bottom *(~`0.80 mm`)* | Prevents thin roofs that happen at 5–6 layers of `0.08 mm` |
| **Strength** | Sparse infill | `25%` `Gyroid` | Uniform backing behind the screw pilot |
| **Speed** | First / Outer / Inner wall | `40` / `50` / `80 mm/s` | Slow outer walls stabilize small horizontal arcs |
| **Speed** | Small perimeters | `50%` | Slows the `1.10 mm` dust channel & `1.55 mm` pilot |
| **Speed** | Slow down for overhangs | Enabled | Throttles speed over the bore roof |
| **Support** | Enable support | Off | Pocket and shavings slot face straight upward |
| **Others → Bed Adhesion** | Brim | `Outer brim only`, `3 mm`, `0.10 mm` gap | Light edge-lift insurance |

## Fallback Profiles (Untested Physically)
1. **`lead_sharpener_2mm_v3.1_micro_single_teardrop_2.35.stl`** (`bore_shape = "teardrop"`, `guide_bore_d = 2.35`, `spine_down`): 45° self-supporting roof apex pointing straight up. Slice with the same `0.08 mm` `spine_down` settings above.
2. **`lead_sharpener_2mm_v3.1_micro_single_vertical_2.35.stl`** (`print_orientation = "vertical"`, `guide_bore_d = 2.35`, `exit_hole_clear = 0.40`): Funnel flat on `Z = 0` (`11.5 × 12.0 × 26.0 mm`). Use **`0.12mm Fine @BBL A1M`**, `0.20 mm` first layer, `6` top / `5` bottom shells, `60 mm/s` outer wall, `Aligned` seam, and a **`6–8 mm` outer brim**. *(Faster hybrid option: Height range modifier `0.00–8.00 mm` at `0.12 mm`, `8.00–26.00 mm` at `0.20 mm`.)*

## Bench Assembly & Inspection
1. Let the build plate cool below ~35°C, peel the `3 mm` brim, and deburr the entry funnel rim.
2. Lightly scrape a flat utility blade along the angled plastic blade seat to smooth the `0.08 mm` stair-step ridges so the `0.60 mm` blade lies flush without rocking.
3. Dry-fit a `2.0 mm` lead before tightening hardware. Seat the **flat face** of the single-bevel blade directly against the plastic seat (bevel facing **outward** toward the screw head), with the **short end** (`11.25 mm` to hole center) toward the entry funnel.
4. Thread the M2 screw slowly (half-turn in, quarter-turn back to clear PLA chips) until snug. Do not over-torque.
5. After ~10 quick sharpens, inspect the `-X` spine behind the screw for stress whitening and tap out the `1.10 mm` exit hole to verify dust clears cleanly.
