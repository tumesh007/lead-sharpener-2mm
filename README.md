# 2.0 mm Mechanical Pencil Lead Sharpener (Vertical-Print Precision v2)

Parametric OpenSCAD design custom-fitted to a harvested wedge-sharpener blade (`23.1 × 6.2 × 0.6 mm`, `2.7 mm` off-center hole) and an `M2 × 6.6 mm` screw (`1.4 mm` head, `5.2 mm` threaded shank).

## STL Variants
- `stl/lead_sharpener_2mm_double_bevel.stl` — Use if your blade is sharpened symmetrically on **both** faces (`blade_edge_drop = 0.30 mm`).
- `stl/lead_sharpener_2mm_single_bevel.stl` — Use if your blade is **chisel-ground** (one flat face mounted against the plastic seat, `blade_edge_drop = 0.05 mm`).

## Local Rendering
```bash
chmod +x render.sh
./render.sh
```

## Recommended Print Settings (Bambu Lab A1 Mini / 0.4 mm Nozzle)
- **Orientation:** Flat on `Z = 0` (lead entry funnel down, bore vertical)
- **Layer Height:** `0.08 mm` – `0.12 mm`
- **Wall Loops:** `4`
- **Infill:** `25%` Gyroid
- **Supports:** None
- **Material:** PETG or PLA+
