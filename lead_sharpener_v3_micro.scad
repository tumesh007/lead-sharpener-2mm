// ============================================================================
// 2.0 mm Mechanical Pencil Lead Sharpener — Micro Edition (v3.1)
// Parallel companion to v2.3 Standard (18.0 x 20.0 x 28.0 mm, labelled)
// Model envelope: 11.5 x 12.0 x 26.0 mm (prints 26.0 x 12.0 x 11.5 mm spine-down)
// Hardware:       23.1 x 6.2 x 0.6 mm single-bevel blade (DOMS / Nataraj standard)
//                 M2 x 6.6 mm screw (1.4 mm head, 5.2 mm shank)
//
// VERIFIED CONFIGURATION (physically printed & tested):
//   - Bambu Lab A1 Mini (0.4 mm nozzle), PLA, 0.08 mm layer height
//   - print_orientation="spine_down", bore_shape="round", guide_bore_d=2.55,
//     exit_hole_clear=0.60, bevel="single", bite=0.10, blade_l=23.5,
//     blade_w=6.4, screw_pilot_d=1.55
//   - Result: clean print, snug blade fit, firm M2 bite, 2.0 mm lead sharpens
//     cleanly to ~0.3 mm.
//
// UNTESTED / UNPRINTED OPTIONS:
//   - double-bevel, bite=0.05/0.15, bore_shape="teardrop" (2.35 mm),
//     print_orientation="vertical" (2.35 mm), PETG, cross-brand blade variance,
//     and long-term PLA creep / dust-channel packing.
//
// No spine name engraving on v3.1 Micro: spine sits flat on Z=0 in spine_down
// and 0.60 mm engraving reduces the 2.018 mm minimum pilot rim backing wall
// (single, bite=0.10) to 1.418 mm. Use v2.3 Standard for custom spine text.
// ============================================================================

$fn = 64;

// --- 1. PRINT ORIENTATION & HORIZONTAL-BORE CONTROLS ---
// "spine_down" = -X spine flat on Z=0 (pocket/slot open upward; no supports)
// "vertical"   = Z=0 entry funnel flat on build plate (use guide_bore_d = 2.35, exit_hole_clear = 0.40)
print_orientation = "spine_down"; // "spine_down" (verified) or "vertical" (untested)
bore_shape        = "round";      // "round" (verified spine_down) or "teardrop" (untested 45-deg roof on +X)

// --- 2. MEASURED BLADE & SCREW PARAMETERS ---
blade_l           = 23.5;         // 23.1 mm + 0.4 mm end clearance (verified on tested blade)
blade_w           = 6.4;          // 6.2 mm + 0.2 mm locating fit (verified on tested blade)
blade_t           = 0.65;         // 0.60 mm + 0.05 mm clearance
hole_from_sharp   = 3.7;          // Hole center from cutting edge (mm)
hole_from_end     = 11.25;        // Hole center from entry-side end (mm)
screw_pilot_d     = 1.55;         // Verified firm M2 grip in PLA (0.08 mm spine_down); untested in PETG
screw_pilot_dep   = 5.2;          // 4.6 mm thread engagement + 0.6 mm bottom clearance

// Inspect blade edge under strong light: facets on one face = "single"
// (mount flat face on seat, bevel facing out); facets on both faces = "double".
bevel             = "single";     // Verified default for standard DOMS / Nataraj blades
bite              = 0.10;         // Verified radial cut depth (mm); 0.05 / 0.15 are untested
blade_actual_t    = 0.60;         // Measured steel thickness (mm)

// --- 3. LEAD CHANNEL & CONE PARAMETERS ---
// 2.55 mm round verified in PLA spine_down (0.08 mm); use 2.35 mm for vertical or teardrop (untested)
guide_bore_d      = 2.55;
funnel_h          = 0.8;          // Entry chamfer height (mm)
collar_h          = 1.5;          // Short straight guide collar (mm)
exit_hole_d       = 0.5;          // Target cone apex diameter (mm)
exit_hole_clear   = 0.60;         // 1.10 mm dust-exit channel (use 0.40 -> 0.90 mm for vertical)
cone_half_angle   = 10.0;         // 10 deg half-angle (~5.813 mm cone at 2.55 mm bore)
cone_length       = ((guide_bore_d / 2) - (exit_hole_d / 2)) / tan(cone_half_angle);

// Derived after parameters so OpenSCAD 2021.01 evaluates without undef warnings
blade_edge_drop   = bite + (bevel == "double" ? (blade_actual_t / 2) / cos(cone_half_angle) : 0);
assert(bevel == "double" || bevel == "single", "bevel must be \"double\" or \"single\"");
assert(print_orientation == "vertical" || print_orientation == "spine_down",
       "print_orientation must be \"vertical\" or \"spine_down\"");
assert(bore_shape == "round" || bore_shape == "teardrop",
       "bore_shape must be \"round\" or \"teardrop\"");

// --- 4. ASYMMETRIC MICRO ENVELOPE (11.5 x 12.0 x 26.0 mm) ---
// True minimum rear wall to tilted pilot rim (includes 0.775 * sin(10 deg) = 0.135 mm offset):
//   single (0.05/0.10/0.15): 2.068 / 2.018 / 1.968 mm (2.659 / 2.609 / 2.559 mm behind 4.6 mm screw tip)
//   double (0.05/0.10/0.15): 1.763 / 1.713 / 1.663 mm (2.354 / 2.304 / 2.254 mm behind 4.6 mm screw tip)
x_min             = -8.0;
x_max             =  3.5;         // 1.625 mm front wall at entry funnel (2.55 bore)
y_min             = -4.0;         // 2.125 mm wall at funnel & clears 2.5 mm shaving slot
y_max             =  8.0;         // 1.60 mm retaining wall behind blunt edge
body_h            = 26.0;         // Shrouds 23.5 mm tilted pocket (0.72 mm pocket lip)
corner_r          =  2.0;         // Vertical corner rounding radius (mm)
shaving_slot_w    =  2.5;         // Chip clearance slot width in front of edge (mm)

z_cone_start      = funnel_h + collar_h; // 2.3 mm from entry face

// ============================================================================
// MODULES
// ============================================================================

module bore_profile(d) {
    if (bore_shape == "teardrop") {
        // 45-deg tangent roof apex along +X (points straight UP in "spine_down")
        r = d / 2;
        hull() {
            circle(d = d);
            polygon([
                [r * cos(45),  r * sin(45)],
                [r * sqrt(2),  0],
                [r * cos(45), -r * sin(45)]
            ]);
        }
    } else {
        circle(d = d);
    }
}

module tapered_bore(h, d1, d2) {
    if (bore_shape == "teardrop") {
        hull() {
            linear_extrude(height = 0.01) bore_profile(d1);
            translate([0, 0, h - 0.01])
                linear_extrude(height = 0.01) bore_profile(d2);
        }
    } else {
        cylinder(h = h, d1 = d1, d2 = d2);
    }
}

module micro_body() {
    hull() {
        for (x = [x_min + corner_r, x_max - corner_r]) {
            for (y = [y_min + corner_r, y_max - corner_r]) {
                translate([x, y, 0])
                    cylinder(h = body_h, r = corner_r);
            }
        }
    }
}

module vertical_lead_channel() {
    // 1. Entry funnel at Z = 0
    translate([0, 0, -0.1])
        tapered_bore(funnel_h + 0.1, guide_bore_d + 1.2, guide_bore_d);

    // 2. Short straight guide collar
    translate([0, 0, funnel_h - 0.05])
        tapered_bore(collar_h + 0.1, guide_bore_d, guide_bore_d);

    // 3. 10-degree sharpening cone
    translate([0, 0, z_cone_start - 0.05])
        tapered_bore(cone_length + 0.1, guide_bore_d, exit_hole_d);

    // 4. Open dust exit channel to top face
    translate([0, 0, z_cone_start + cone_length - 0.05])
        tapered_bore(body_h - (z_cone_start + cone_length) + 1,
                     exit_hole_d + exit_hole_clear,
                     exit_hole_d + exit_hole_clear);
}

module blade_seat_and_slot() {
    translate([(guide_bore_d / 2) - blade_edge_drop, 0, z_cone_start])
        rotate([0, -cone_half_angle, 0]) {

            // A. Precision locating blade pocket (cutting edge at Y = 0, blade in +Y)
            translate([0, 0, -0.3])
                cube([blade_t + 0.1, blade_w, blade_l]);

            // B. Open front (+X) access cutout; preserves 1.60 mm +Y retaining wall
            translate([blade_t, -shaving_slot_w, -0.3])
                cube([15.0, blade_w + shaving_slot_w, body_h + 5]);

            // C. Off-center M2 screw pilot hole into -X solid plastic
            translate([-screw_pilot_dep, hole_from_sharp, hole_from_end - 0.3])
                rotate([0, 90, 0])
                    cylinder(h = screw_pilot_dep + 0.5, d = screw_pilot_d);

            // D. Shavings relief slot directly in front of cutting edge (-Y side)
            translate([-1.2, -shaving_slot_w, -0.3])
                cube([15.0, shaving_slot_w + 0.2, cone_length + 2.5]);
        }
}

module sharpener_v3() {
    difference() {
        micro_body();
        vertical_lead_channel();
        blade_seat_and_slot();
    }
}

// ============================================================================
// FINAL ASSEMBLY (Bed-oriented per print_orientation)
// ============================================================================
if (print_orientation == "spine_down") {
    // Rotates -X spine flat onto Z=0 inside positive X; Y stays [-4, 8], Z=[0, 11.5]
    translate([body_h, 0, -x_min])
        rotate([0, -90, 0])
            sharpener_v3();
} else {
    sharpener_v3();
}
