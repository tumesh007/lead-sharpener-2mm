#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

mkdir -p stl/v3_micro docs/models/v3_3

if command -v openscad >/dev/null 2>&1; then
    OPENSCAD=(openscad)
elif command -v flatpak >/dev/null 2>&1 && flatpak info org.openscad.OpenSCAD >/dev/null 2>&1; then
    OPENSCAD=(flatpak run --filesystem="$SCRIPT_DIR" org.openscad.OpenSCAD)
    echo "Using Flatpak org.openscad.OpenSCAD"
else
    echo "ERROR: openscad not found (native or Flatpak)."
    exit 1
fi

"${OPENSCAD[@]}" --version

# 1. Render 6 blank base STLs (spine_down, guide_bore_d=2.55, hole_from_end=11.60, 2.2x0.5 counterbore)
for bevel in single double; do
    for bite in 0.05 0.10 0.15; do
        tag="${bite/./}"
        out="docs/models/v3_3/micro_v33_${bevel}_bite${tag}.stl"
        echo "Rendering $out ..."
        "${OPENSCAD[@]}" --hardwarnings --export-format binstl \
            -D 'print_orientation="spine_down"' \
            -D 'bore_shape="round"' \
            -D 'guide_bore_d=2.55' \
            -D 'exit_hole_clear=0.60' \
            -D "bevel=\"${bevel}\"" \
            -D "bite=${bite}" \
            -D 'label_text=""' \
            -D 'label_face="none"' \
            -o "$out" \
            lead_sharpener_v3.3.scad
    done
done

# 2. Render default labelled v3.3 STL (binary) and sync copy to docs/
echo "Rendering stl/v3_micro/lead_sharpener_v3.3_default_spine_down.stl ..."
"${OPENSCAD[@]}" --hardwarnings --export-format binstl \
    -o stl/v3_micro/lead_sharpener_v3.3_default_spine_down.stl \
    lead_sharpener_v3.3.scad
cp -f stl/v3_micro/lead_sharpener_v3.3_default_spine_down.stl docs/models/v3_3/lead_sharpener_v3.3_default_spine_down.stl

# 3. Render screw-hole counterbore test coupon STL (binary) and sync copy to docs/
echo "Rendering stl/v3_micro/screw_test_coupon.stl ..."
"${OPENSCAD[@]}" --hardwarnings --export-format binstl \
    -o stl/v3_micro/screw_test_coupon.stl \
    screw_test_coupon.scad
cp -f stl/v3_micro/screw_test_coupon.stl docs/models/v3_3/screw_test_coupon.stl

# 4. Keep docs/ copies of SCAD sources in sync
cp -f lead_sharpener_v3.3.scad docs/lead_sharpener_v3.3.scad
cp -f screw_test_coupon.scad docs/screw_test_coupon.scad

ls -lh docs/models/v3_3/*.stl stl/v3_micro/lead_sharpener_v3.3_default_spine_down.stl stl/v3_micro/screw_test_coupon.stl
