#!/usr/bin/env bash
set -euo pipefail

mkdir -p stl/v3_micro docs/models/v3_micro

OPENSCAD_CMD="openscad"
if ! command -v openscad >/dev/null 2>&1; then
    if flatpak list 2>/dev/null | grep -qi org.openscad.OpenSCAD; then
        OPENSCAD_CMD="flatpak run org.openscad.OpenSCAD"
    else
        echo "ERROR: openscad not found (native or Flatpak)."
        exit 1
    fi
fi

echo "Using: $OPENSCAD_CMD"

# 1. Render all 6 v3.1 Micro spine_down STLs (guide_bore_d=2.55, round, exit_hole_clear=0.60)
for bevel in single double; do
    for bite in 0.05 0.10 0.15; do
        tag="${bite/./}"
        out="docs/models/v3_micro/micro_${bevel}_bite${tag}.stl"
        echo "Rendering $out ..."
        $OPENSCAD_CMD --hardwarnings --export-format binstl \
            -D 'print_orientation="spine_down"' \
            -D 'bore_shape="round"' \
            -D 'guide_bore_d=2.55' \
            -D 'exit_hole_clear=0.60' \
            -D "bevel=\"${bevel}\"" \
            -D "bite=${bite}" \
            -o "$out" \
            lead_sharpener_v3_micro.scad
    done
done

# 2. Copy default bite=0.10 spine_down builds into stl/v3_micro/ for direct downloads
cp docs/models/v3_micro/micro_single_bite010.stl stl/v3_micro/lead_sharpener_2mm_v3.1_micro_single_spine_down.stl
cp docs/models/v3_micro/micro_double_bite010.stl stl/v3_micro/lead_sharpener_2mm_v3.1_micro_double_spine_down.stl

# 3. Render 2 untested fallback single-bevel STLs (teardrop 2.35 spine_down & vertical 2.35)
echo "Rendering teardrop fallback STL (untested physically) ..."
$OPENSCAD_CMD --hardwarnings --export-format binstl \
    -D 'print_orientation="spine_down"' \
    -D 'bore_shape="teardrop"' \
    -D 'guide_bore_d=2.35' \
    -D 'exit_hole_clear=0.60' \
    -D 'bevel="single"' \
    -D 'bite=0.10' \
    -o "stl/v3_micro/lead_sharpener_2mm_v3.1_micro_single_teardrop_2.35.stl" \
    lead_sharpener_v3_micro.scad

echo "Rendering vertical fallback STL (untested physically) ..."
$OPENSCAD_CMD --hardwarnings --export-format binstl \
    -D 'print_orientation="vertical"' \
    -D 'bore_shape="round"' \
    -D 'guide_bore_d=2.35' \
    -D 'exit_hole_clear=0.40' \
    -D 'bevel="single"' \
    -D 'bite=0.10' \
    -o "stl/v3_micro/lead_sharpener_2mm_v3.1_micro_single_vertical_2.35.stl" \
    lead_sharpener_v3_micro.scad

echo "All v3.1 Micro STLs rendered cleanly."
ls -lh docs/models/v3_micro/*.stl stl/v3_micro/*.stl
