// ============================================================================
// 2.0 mm Mechanical Pencil Lead Sharpener (Vertical-Print Precision Edition v2.2)
// Custom-fitted to: 23.1 x 6.2 x 0.6 mm blade | 2.7 mm off-center hole
//                   M2 x 6.6 mm screw (1.4 mm head, 5.2 mm shank)
// v2.2 audit fixes:
//   - Explicit `bevel`, `bite`, and `blade_actual_t` parameters with assertion
//     (replaces magic-number `blade_edge_drop`)
//   - Restored +Y blunt-edge retaining wall on open-top access cutout
//   - Inline note flagging `screw_pilot_d = 1.55` as untested
// Preserved / known limitation:
//   - Blade (23.1 mm) crosses 0.9 mm dust-exit channel past z ~ 6.98 mm
//     (reaches lead axis at z ~ 7.55-8.11 mm); no hard depth stop added.
// ============================================================================

$fn = 64;

// --- 1. MEASURED BLADE & SCREW PARAMETERS ---
blade_l          = 23.3;  // 23.1 mm + 0.2 mm tight locating fit
blade_w          = 6.4;   // 6.2 mm + 0.2 mm tight locating fit
blade_t          = 0.65;  // 0.6 mm + 0.05 mm clearance
hole_from_sharp  = 3.7;   // Hole center distance from cutting edge (mm)
hole_from_end    = 11.25; // Hole center distance from entry-side end (mm)
screw_pilot_d    = 1.55;  // UNTESTED: assumes M2 self-tapping screw in PETG/PLA; verify thread fit before final print
screw_pilot_dep  = 5.2;   // 4.6 mm thread engagement + 0.6 mm bottom clearance

// Inspect blade edge under strong light: facets on both faces = "double";
// facets on one face = "single" (mount flat face on seat). Wrong setting = gouge or no cut.
bevel           = "double"; // "double" or "single"
bite            = 0.10;     // radial cut depth per turn (mm); test 0.05 / 0.10 / 0.15
blade_actual_t  = 0.60;     // measured steel thickness (mm)
// --- 2. LEAD CHANNEL & CONE PARAMETERS ---
guide_bore_d     = 2.15;  // Straight entry bore (mm)
funnel_h         = 0.8;   // Bottom entry chamfer height (mm)
collar_h         = 1.5;   // Short straight guide collar (mm)
exit_hole_d      = 0.5;   // Graphite dust exit pinhole (mm)
cone_half_angle  = 10.0;  // 10 deg half-angle (20 deg included) -> ~4.68 mm cone
cone_length      = ((guide_bore_d / 2) - (exit_hole_d / 2)) / tan(cone_half_angle);

// Derived after cone_half_angle so OpenSCAD 2021.01 evaluates without undef warnings
blade_edge_drop  = bite + (bevel == "double" ? (blade_actual_t / 2) / cos(cone_half_angle) : 0);
assert(bevel == "double" || bevel == "single", "bevel must be \"double\" or \"single\"");

// --- 3. BODY PARAMETERS (Vertical Print: Z = 0 is Lead Entry Face) ---
body_x           = 18.0;  // Thickness front-to-back (mm)
body_y           = 20.0;  // Width side-to-side (mm)
body_h           = 28.0;  // Total height to house 23.3 mm blade cleanly (mm)
corner_r         = 3.5;   // Ergonomic corner radius (mm)
shaving_slot_w   = 2.5;   // Chip clearance slot width in front of edge (mm)

// --- 4. CUSTOM NAME LABEL PARAMETERS ---
label_text        = "Shivansh";                 // Empty string "" disables text
label_font        = "Liberation Sans:style=Bold";
label_size        = 4.3;                        // OpenSCAD size (~25.5 mm span for "Shivansh")
label_depth       = 0.6;                        // Engrave/emboss depth in mm
label_style       = "engrave";                  // "engrave" or "emboss"
label_face        = "spine";                    // "spine" (-X, 13x28 mm), "side" (-Y, 11x28 mm), "both", or "none"
label_orientation = "vertical_up";              // "vertical_up", "vertical_down", or "horizontal"

z_cone_start     = funnel_h + collar_h; // 2.3 mm from entry face

// ============================================================================
// MODULES
// ============================================================================

module body_block() {
    hull() {
        for (x = [-body_x/2 + corner_r, body_x/2 - corner_r]) {
            for (y = [-body_y/2 + corner_r, body_y/2 - corner_r]) {
                translate([x, y, 0])
                    cylinder(h = body_h, r = corner_r);
            }
        }
    }
}

module vertical_lead_channel() {
    // 1. Entry funnel at Z = 0
    translate([0, 0, -0.1])
        cylinder(h = funnel_h + 0.1, d1 = guide_bore_d + 1.2, d2 = guide_bore_d);

    // 2. Short straight guide collar
    translate([0, 0, funnel_h - 0.05])
        cylinder(h = collar_h + 0.1, d = guide_bore_d);

    // 3. 10-degree sharpening cone
    translate([0, 0, z_cone_start - 0.05])
        cylinder(h = cone_length + 0.1, d1 = guide_bore_d, d2 = exit_hole_d);

    // 4. Dust exit channel to top face
    translate([0, 0, z_cone_start + cone_length - 0.05])
        cylinder(h = body_h - (z_cone_start + cone_length) + 1, d = exit_hole_d + 0.4);
}

module blade_seat_and_slot() {
    // Positioned at +X wall of cone start, lowered by blade_edge_drop
    // Rotated -cone_half_angle around Y so +Z tilts inward (-X) matching cone wall
    translate([(guide_bore_d / 2) - blade_edge_drop, 0, z_cone_start])
        rotate([0, -cone_half_angle, 0]) {

            // A. Precision locating blade pocket (cutting edge at Y = 0, blade in +Y)
            translate([0, 0, -0.3])
                cube([blade_t + 0.1, blade_w, blade_l]);

            // B. Open-top access cutout on +X side; keeps +Y blunt-edge retaining wall (y >= blade_w)
            translate([blade_t, -shaving_slot_w, -0.3])
                cube([body_x, blade_w + shaving_slot_w, body_h + 5]);

            // C. Off-center M2 screw pilot hole into -X solid plastic
            // Rear wall (no label): ~2.51 mm (double, bite=0.10) to ~2.87 mm (single, bite=0.05);
            // note double bevel with bite=0.15 reduces blank rear wall to ~2.46 mm.
            translate([-screw_pilot_dep, hole_from_sharp, hole_from_end - 0.3])
                rotate([0, 90, 0])
                    cylinder(h = screw_pilot_dep + 0.5, d = screw_pilot_d);

            // D. Shavings relief slot directly in front of cutting edge (-Y side)
            translate([-1.2, -shaving_slot_w, -0.3])
                cube([body_x, shaving_slot_w + 0.2, cone_length + 2.5]);
        }
}

module label_2d() {
    rot_z = (label_orientation == "vertical_up")   ? 90 :
            (label_orientation == "vertical_down") ? -90 : 0;
    rotate([0, 0, rot_z])
        text(
            label_text,
            size = label_size,
            font = label_font,
            halign = "center",
            valign = "center",
            $fn = 32
        );
}

module label_solid(for_cut = false) {
    if (len(label_text) > 0 && label_face != "none" && label_depth > 0) {
        ext_h = label_depth + 0.2;
        z_off = for_cut ? -label_depth : -0.2;

        if (label_face == "spine" || label_face == "both") {
            translate([-body_x/2, 0, body_h/2])
                rotate([90, 0, -90])
                    translate([0, 0, z_off])
                        linear_extrude(height = ext_h, convexity = 10)
                            label_2d();
        }

        if (label_face == "side" || label_face == "both") {
            translate([0, -body_y/2, body_h/2])
                rotate([90, 0, 0])
                    translate([0, 0, z_off])
                        linear_extrude(height = ext_h, convexity = 10)
                            label_2d();
        }
    }
}

// ============================================================================
// FINAL ASSEMBLY
// ============================================================================
module sharpener_core() {
    difference() {
        body_block();
        vertical_lead_channel();
        blade_seat_and_slot();
    }
}

if (len(label_text) > 0 && label_face != "none" && label_style == "emboss") {
    union() {
        sharpener_core();
        label_solid(for_cut = false);
    }
} else if (len(label_text) > 0 && label_face != "none" && label_style == "engrave") {
    difference() {
        sharpener_core();
        label_solid(for_cut = true);
    }
} else {
    sharpener_core();
}
