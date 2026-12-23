// Screw-hole test coupon for v3.3. 1 / 2 / 3 dots = counterbore 2.1 / 2.2 / 2.3 mm
$fn = 64;
dia = [2.1, 2.2, 2.3];
difference() {
    cube([18, 9, 6]);
    for (i = [0:2]) {
        x = 3.5 + 5.5 * i;
        translate([x, 3.5, 6 - 5.2]) cylinder(h = 5.3, d = 1.55);          // pilot
        translate([x, 3.5, 6 - 0.5]) cylinder(h = 0.6, d = dia[i]);        // lead-in
        for (k = [0:i]) translate([x - 0.8 * i + 1.6 * k, 7.2, 5.4]) cylinder(h = 0.7, d = 1.0);
    }
}
