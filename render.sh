#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

mkdir -p stl docs/models preview

echo "[1/4] Checking OpenSCAD..."
if command -v openscad >/dev/null 2>&1; then
    OPENSCAD=(openscad)
elif command -v flatpak >/dev/null 2>&1 && flatpak info org.openscad.OpenSCAD >/dev/null 2>&1; then
    OPENSCAD=(flatpak run --filesystem="$SCRIPT_DIR" org.openscad.OpenSCAD)
    echo "Using Flatpak org.openscad.OpenSCAD"
else
    echo "ERROR: openscad is not installed. Install with: sudo apt update && sudo apt install -y openscad"
    exit 1
fi
"${OPENSCAD[@]}" --version

LABEL_TEXT="${LABEL_TEXT:-Shivansh}"
LABEL_STYLE="${LABEL_STYLE:-engrave}"
LABEL_FACE="${LABEL_FACE:-spine}"
LABEL_ORIENTATION="${LABEL_ORIENTATION:-vertical_up}"
LABEL_SIZE="${LABEL_SIZE:-4.3}"
LABEL_DEPTH="${LABEL_DEPTH:-0.6}"

render_stl() {
    local out="$1"
    shift
    "${OPENSCAD[@]}" --backend=Manifold "$@" -o "$out" lead_sharpener_v2_vertical.scad 2>/dev/null || \
    "${OPENSCAD[@]}" "$@" -o "$out" lead_sharpener_v2_vertical.scad
}

echo "[2/4] Rendering personalized '${LABEL_TEXT}' STLs..."
render_stl "stl/lead_sharpener_2mm_double_bevel.stl" \
    -D blade_edge_drop=0.355 \
    -D "label_text=\"${LABEL_TEXT}\"" \
    -D "label_style=\"${LABEL_STYLE}\"" \
    -D "label_face=\"${LABEL_FACE}\"" \
    -D "label_orientation=\"${LABEL_ORIENTATION}\"" \
    -D "label_size=${LABEL_SIZE}" \
    -D "label_depth=${LABEL_DEPTH}"

render_stl "stl/lead_sharpener_2mm_single_bevel.stl" \
    -D blade_edge_drop=0.05 \
    -D "label_text=\"${LABEL_TEXT}\"" \
    -D "label_style=\"${LABEL_STYLE}\"" \
    -D "label_face=\"${LABEL_FACE}\"" \
    -D "label_orientation=\"${LABEL_ORIENTATION}\"" \
    -D "label_size=${LABEL_SIZE}" \
    -D "label_depth=${LABEL_DEPTH}"

echo "[3/4] Rendering blank base STLs for web customizer..."
render_stl "docs/models/base_double_bevel.stl" --export-format binstl \
    -D blade_edge_drop=0.355 -D 'label_text=""' -D 'label_face="none"'

render_stl "docs/models/base_single_bevel.stl" --export-format binstl \
    -D blade_edge_drop=0.05 -D 'label_text=""' -D 'label_face="none"'

cp -f lead_sharpener_v2_vertical.scad docs/lead_sharpener_v2_vertical.scad

echo "[4/4] Verifying generated STL files..."
for f in \
    stl/lead_sharpener_2mm_double_bevel.stl \
    stl/lead_sharpener_2mm_single_bevel.stl \
    docs/models/base_double_bevel.stl \
    docs/models/base_single_bevel.stl; do
    if [ ! -s "$f" ]; then
        echo "ERROR: $f is missing or empty!"
        exit 1
    fi
    ls -lh "$f"
done

echo "Done! STLs saved in ./stl/ and web base models in ./docs/models/"
