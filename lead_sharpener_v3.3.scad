// ============================================================================
// 2.0 mm Mechanical Pencil Lead Sharpener — Micro Edition (v3.3)
// v3.3: screw hole centred in the blade hole (+0.35 mm); 0.5 mm screw lead-in counterbore
// v3.2: restores the engraved name label (recessed, auto-fit) on top of v3.1
// v3.1: horizontal print orientation ("spine_down") + enlarged bore option
// Envelope:  11.5 x 12.0 x 26.0 mm (prints 26.0 x 12.0 x 11.5 mm spine-down)
// Hardware:  23.1 x 6.2 x 0.6 mm single-bevel blade (DOMS / Nataraj standard)
//            M2 x 6.6 mm screw (1.4 mm head, 5.2 mm shank)
// ============================================================================

$fn = 64;

// --- 1. PRINT ORIENTATION & HORIZONTAL-BORE CONTROLS ---
// "spine_down" = -X spine flat on Z=0 (pocket/slot open upward; no supports)
// "vertical"   = Z=0 entry funnel flat on build plate (recommended; use 2.35 bore)
print_orientation = "spine_down"; // "spine_down" or "vertical"
bore_shape        = "round";      // "round" (requested) or "teardrop" (45° roof on +X)

// --- 2. MEASURED BLADE & SCREW PARAMETERS ---
blade_l           = 23.5;         // 23.1 mm + 0.4 mm end clearance
blade_w           = 6.4;          // 6.2 mm + 0.2 mm locating fit
blade_t           = 0.65;         // 0.60 mm + 0.05 mm clearance
hole_from_sharp   = 3.7;          // Hole center from cutting edge (mm)
hole_from_end     = 11.60;        // v3.3: was 11.25 (+0.35); larger = toward dust-exit end (mm)
screw_pilot_d     = 1.55;         // M2 screw pilot in PLA/PETG
screw_pilot_dep   = 5.2;          // 4.6 mm thread engagement + 0.6 mm clearance
screw_lead_h      = 0.5;          // v3.3: depth of the lead-in counterbore below the blade seat
screw_lead_d      = 2.2;          // v3.3: counterbore dia (test 2.1 / 2.2 / 2.3)

// Inspect blade edge under strong light: facets on one face = "single"
// (mount flat face on seat, bevel facing out); facets on both faces = "double".
bevel             = "single";     // Default for standard DOMS / Nataraj blades
bite              = 0.10;         // Radial cut depth from nominal wall (mm); try 0.15 if shallow
blade_actual_t    = 0.60;         // Measured steel thickness (mm)

// --- 3. LEAD CHANNEL & CONE PARAMETERS ---
// 2.55 mm = +0.20 mm bump for horizontal droop experiment (use 2.35 mm for vertical)
guide_bore_d      = 2.55;
funnel_h          = 0.8;          // Entry chamfer height (mm)
collar_h          = 1.5;          // Short straight guide collar (mm)
exit_hole_d       = 0.5;          // Tip target cone apex diameter (mm)
exit_hole_clear   = 0.60;         // 1.10 mm dust-exit channel (0.40 -> 0.90 mm for vertical)
cone_half_angle   = 10.0;         // 10 deg half-angle (~5.81 mm cone at 2.55 mm bore)
cone_length       = ((guide_bore_d / 2) - (exit_hole_d / 2)) / tan(cone_half_angle);

// Derived after parameters so OpenSCAD 2021.01 evaluates without undef warnings
blade_edge_drop   = bite + (bevel == "double" ? (blade_actual_t / 2) / cos(cone_half_angle) : 0);
assert(bevel == "double" || bevel == "single", "bevel must be \"double\" or \"single\"");
assert(print_orientation == "vertical" || print_orientation == "spine_down",
       "print_orientation must be \"vertical\" or \"spine_down\"");
assert(bore_shape == "round" || bore_shape == "teardrop",
       "bore_shape must be \"round\" or \"teardrop\"");

// --- 4. ASYMMETRIC MICRO ENVELOPE (11.5 x 12.0 x 26.0 mm) ---
x_min             = -8.0;         // >= 2.15 mm behind pilot bottom on single + 0.10 (2.55 bore)
x_max             =  3.5;         // 1.625 mm front wall at entry funnel (2.55 bore)
y_min             = -4.0;         // 2.125 mm wall at funnel & clears 2.5 mm shaving slot
y_max             =  8.0;         // 1.60 mm retaining wall behind blunt edge
body_h            = 26.0;         // Shrouds top of 23.5 mm tilted blade (25.26 mm)
corner_r          =  2.0;         // Vertical corner rounding radius (mm)
shaving_slot_w    =  2.5;         // Chip clearance slot width in front of edge (mm)

z_cone_start      = funnel_h + collar_h; // 2.3 mm from entry face

// --- 5. ENGRAVED NAME LABEL (recessed) ---
label_text        = "Shivansh";   // "" disables the label
label_font        = "Liberation Sans:style=Bold";
label_size        = 4.0;          // max letter size (mm); shrinks to fit label_max_len
label_max_len     = 22.0;         // longest text run (mm) on the 26 mm body
label_depth       = 0.5;          // recess depth (mm); keeps >= 0.9 mm wall behind it
label_face        = "side";       // "side" (-Y), "back" (+Y), "spine" (-X; bed face if spine_down), "none"
label_width_k     = 0.80;         // text width per char / size: 0.80 mixed case, 0.95 ALL CAPS
label_size_eff    = (len(label_text) > 0)
                    ? min(label_size, label_max_len / (len(label_text) * label_width_k))
                    : label_size;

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

            // C2. Counterbore: seats the self-tapping screw and keeps its burr 0.5 mm below the blade seat
            translate([-screw_lead_h, hole_from_sharp, hole_from_end - 0.3])
                rotate([0, 90, 0])
                    cylinder(h = screw_lead_h + 0.01, d = screw_lead_d);

            // D. Shavings relief slot directly in front of cutting edge (-Y side)
            translate([-1.2, -shaving_slot_w, -0.3])
                cube([15.0, shaving_slot_w + 0.2, cone_length + 2.5]);
        }
}

module label_solid() {
    translate([0, 0, -label_depth])
        linear_extrude(height = label_depth + 0.2)
            text(label_text, size = label_size_eff, font = label_font,
                 halign = "center", valign = "center");
}

// text axes (u = baseline, v = letter-up, w = outward face normal) -> model axes
module on_face(u, v, w, o) {
    multmatrix([[u[0], v[0], w[0], o[0]],
                [u[1], v[1], w[1], o[1]],
                [u[2], v[2], w[2], o[2]],
                [0, 0, 0, 1]]) children();
}

module label_cut() {
    if (len(label_text) > 0 && label_face != "none" && label_depth > 0) {
        sd     = (print_orientation == "spine_down");
        band_x = ((x_min + corner_r) + (x_max - corner_r)) / 2;
        band_y = ((y_min + corner_r) + (y_max - corner_r)) / 2;
        mid_z  = body_h / 2;
        if (label_face == "side")
            on_face(sd ? [0, 0, -1] : [0, 0, 1], sd ? [1, 0, 0] : [-1, 0, 0], [0, -1, 0],
                    [band_x, y_min, mid_z]) label_solid();
        if (label_face == "back")
            on_face([0, 0, 1], [1, 0, 0], [0, 1, 0], [band_x, y_max, mid_z]) label_solid();
        if (label_face == "spine")
            on_face([0, 0, 1], [0, 1, 0], [-1, 0, 0], [x_min, band_y, mid_z]) label_solid();
    }
}

module sharpener_v3() {
    difference() {
        micro_body();
        vertical_lead_channel();
        blade_seat_and_slot();
        label_cut();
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
