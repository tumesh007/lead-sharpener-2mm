#!/usr/bin/env bash
set -euo pipefail

mkdir -p stl preview

echo "[1/3] Checking OpenSCAD..."
if ! command -v openscad >/dev/null 2>&1; then
    echo "ERROR: openscad is not installed. Install with: sudo apt update && sudo apt install -y openscad"
    exit 1
fi
openscad --version

echo "[2/3] Rendering Double-Bevel STL (blade_edge_drop=0.30)..."
openscad --backend=Manifold -D blade_edge_drop=0.30     -o stl/lead_sharpener_2mm_double_bevel.stl     lead_sharpener_v2_vertical.scad 2>/dev/null || openscad -D blade_edge_drop=0.30     -o stl/lead_sharpener_2mm_double_bevel.stl     lead_sharpener_v2_vertical.scad

echo "[3/3] Rendering Single-Bevel STL (blade_edge_drop=0.05)..."
openscad --backend=Manifold -D blade_edge_drop=0.05     -o stl/lead_sharpener_2mm_single_bevel.stl     lead_sharpener_v2_vertical.scad 2>/dev/null || openscad -D blade_edge_drop=0.05     -o stl/lead_sharpener_2mm_single_bevel.stl     lead_sharpener_v2_vertical.scad

echo "Verifying generated STL files..."
for f in stl/lead_sharpener_2mm_double_bevel.stl stl/lead_sharpener_2mm_single_bevel.stl; do
    if [ ! -s "$f" ]; then
        echo "ERROR: $f is missing or empty!"
        exit 1
    fi
    ls -lh "$f"
done

echo "Done! Local STL files saved in ./stl/"
