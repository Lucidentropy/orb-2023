# Ice Ridge (Starsiege: Tribes map)

A description of the Ice Ridge map from Starsiege: Tribes (1998), for rebuilding it in another game or engine. The values come from the game's own mission, terrain and model files. Lengths are in meters and angles in radians unless noted.

Sections: 1 Overview, 2 Coordinates, 3 Environment, 4 Objects, 5 Buildings, 6 Shapes, 7 Textures, 8 Files and formats, 9 Terrain. The last line is "End of map."; if it is missing, this copy was cut short.

## 1. Overview

- Map id: `iceridge`
- Mission type: Capture the Flag, CTF
- Score limit: 10
- World: ice (palette `ice.day`)
- Play area: x -350 to 450, y -200 to 600
- Preview: https://clanorb.com/tribes?map=iceridge

Briefing from the game:

> Mission Type: Capture the Flag
>
> Planet: Zeta Hercules XI
>
> Weather: Foggy
>
> Time of Day: Morning
>
> Number of Teams: 2
>
> Briefing: The Blood Eagle and Diamond Sword battle each other for control of Zeta Hercules XI, a cold, inhospitable world, even by Starwolf standards. Each team must capture the other's flag and successfully bring it back to their base. The first team with 10 captures shall be the victor!

Named places:

| Place | Team | Position x, y, z |
| --- | --- | --- |
| Blood Eagle base | Blood Eagle | 118, -34, 87 |
| Diamond Sword base | Diamond Sword | -81, 414, 100 |

## 2. Coordinates

- Right-handed, z up: x is east, y is north, z is height. 1 unit is 1 m.
- Rotations are `rx, ry, rz`. A point `v` of a model lands at `position + Rz(rz) · Rx(rx) · Ry(ry) · v`, each a standard right-handed rotation matrix.
- For a y-up engine, use `(x, z, -y)`. The building vertices in `interiors.bin` are already stored that way.
- Scale reference: a player in light armor is 2.2 m tall, runs at 11 m/s and jets forward at up to 22 m/s.

## 3. Environment

- Direction to the sun: (0, 0.017, 1), azimuth 0° clockwise from north, 89° above the horizon.
- Sunlight RGB (0 to 1): 0.6, 0.6, 0.6
- Ambient light RGB (0 to 1): 0.4, 0.4, 0.4
- Haze: starts at 150 m and is solid at 350 m, the view distance. Colour #dee0e0.
- Sky: no texture, a solid #dee0e0.
- Weather: none.
- Gravity: (0, 0, -20) m/s².

## 4. Objects

Everything the mission places. "Team" is the side that owns it at the start; "none" is neutral or capturable. "Group" is the mission folder it sits in: objects that share one, such as a tower, its switch and its turrets, belong together.

### Buildings and rocks (21)

"Model" is listed in section 5.

| Model | Name | Team | Group | Position x, y, z | Rotation rx, ry, rz |
| --- | --- | --- | --- | --- | --- |
| lookout2 | lookout21 | Blood Eagle | Main Base | 0.6, 65.21, 155.25 | 0, 0, -0.0026 |
| SWlcargo1 | SWlcargo11 | Blood Eagle | Main Base | -16.88, 65.36, 156.22 | 0, 0, 3.1213 |
| SWlcargo1 | - | Blood Eagle | Main Base | -11.68, 64.99, 156.22 | 0, 0, -0.0265 |
| srock1 | srock11 | Blood Eagle | Main Base | 60.22, -8.34, 75.84 | 0, 0, 2.4843 |
| srock5lg | srock5lg1 | Blood Eagle | Main Base | 36.18, -83.55, 88.65 | 0, 0, 2.8725 |
| srock3lg | srock3lg1 | Blood Eagle | Main Base | 79.91, 206.68, 79.64 | 0, 0, 0 |
| srock4 | srock41 | Blood Eagle | Main Base | 85.45, 211.42, 82.79 | 0, 0, 0 |
| srock5lg | srock5lg1 | Blood Eagle | Main Base | 58.15, 208.77, 74.52 | 0, 0, 2.2822 |
| srock5 | srock51 | Blood Eagle | Main Base | 56.24, 200.04, 79.38 | 0, 0, 0 |
| srock2 | srock21 | Blood Eagle | Main Base | 63.44, 201.56, 79.39 | 0, 0, 0 |
| BEScargo1 | BEscargo11 | Blood Eagle | Main Base | 118.13, -34.82, 86.68 | 0, 0, 0.02 |
| bunker4 | bunker41 | Blood Eagle | Main Base | 204.76, 20.73, 90.47 | 0, 0, -0.14 |
| tank9 | tank91 | Blood Eagle | Main Base | 119.21, -42.88, 40.68 | 0, 0, 1.6199 |
| bunker4 | bunker41 | Diamond Sword | Main Base | -98.44, 304.7, 97.52 | 0, 0, 1.3998 |
| observation | observation1 | Diamond Sword | Main Base | 195.07, 154.03, 136.72 | 0, 0, 0 |
| srock3lg | srock3lg1 | Diamond Sword | Main Base | 2.26, 401.6, 94.87 | 0, 0, 0 |
| srock4 | srock41 | Diamond Sword | Main Base | 1.94, 403.96, 94.86 | 0, 0, 0 |
| DSScargo1 | DSscargo11 | Diamond Sword | Main Base | -81.09, 415.15, 99.35 | 0, 0, 0.26 |
| erampost | erampost1 | Diamond Sword | Main Base | 50.56, 333.9, 99.58 | 0, 0, -2.0199 |
| DSLCargo2 | DSlcargo21 | Diamond Sword | Main Base | 68.58, 359.82, 109.11 | 0, 0, -0.6 |
| tank9 | tank91 | Diamond Sword | Main Base | -83.16, 422.14, 53.35 | 0, 0, -1.2799 |

### Equipment, turrets and items (31)

"Type" is described in section 6.

| Type | Name | Team | Group | Position x, y, z | Rotation rx, ry, rz |
| --- | --- | --- | --- | --- | --- |
| Generator | Main Generator | Blood Eagle | Main Base | 107.18, -16.42, 54.43 | 0, 0, 0.2738 |
| plasmaTurret | Hilltop Plasma Turret | Blood Eagle | Main Base | -14.35, 64.76, 158.8 | 0, 0, -0.0368 |
| ELFturret | Base ELF Turret #1 | Blood Eagle | Main Base | 137.13, -35.71, 88.68 | 0, 0, 0.0597 |
| ELFturret | Base ELF Turret #2 | Blood Eagle | Main Base | 100.86, -36.25, 88.68 | 0, 0, 0 |
| InventoryStation | Inventory #1 | Blood Eagle | Main Base | 123.6, -11.85, 53.43 | 0, 0, 0.0484 |
| MediumPulseSensor | Pulse Sensor | Blood Eagle | Main Base | 21.05, 65.41, 163.24 | 0, 0, 0 |
| InventoryStation | Inventory #2 | Blood Eagle | Main Base | 125.38, -51.84, 53.43 | 0, 0, -3.0715 |
| AmmoStation | Ammo Station | Blood Eagle | Main Base | 119.59, -53.74, 71.93 | 0, 0, -3.0999 |
| Flag | flag | Blood Eagle | - | 118.04, -34.82, 87.7 | 0, 0, 2.6199 |
| RepairPatch | RepairPatch1 | Blood Eagle | Guns&Ammo | 125.08, -52.11, 71.93 | 0, 0, 0 |
| RepairPatch | RepairPatch1 | Blood Eagle | Guns&Ammo | 113.17, -52.54, 71.93 | 0, 0, 0 |
| PlasmaGun | PlasmaGun1 | Blood Eagle | Guns&Ammo | 204.67, 19.75, 92.45 | 0, 0, -1.6199 |
| PlasmaAmmo | PlasmaAmmo1 | Blood Eagle | Guns&Ammo | 207.27, 21.94, 91.55 | 0, 0, -1.6199 |
| PlasmaAmmo | PlasmaAmmo1 | Blood Eagle | Guns&Ammo | 202.61, 22.23, 91.55 | 0, 0, -1.6199 |
| RepairPack | RepairPack1 | Blood Eagle | Guns&Ammo | 118.41, -43.37, 88.48 | 0, 0, 0 |
| RepairKit | RepairKit1 | Blood Eagle | Guns&Ammo | 84.96, 212.28, 84.79 | 0, 0, 0 |
| Flag | flag | Diamond Sword | - | -81.07, 414.88, 100.36 | 0, 0, 2.8684 |
| Generator | Main Generator | Diamond Sword | Main Base | -66.19, 399.26, 67.1 | 0, 0, -2.5575 |
| ELFturret | Base ELF Turret #1 | Diamond Sword | Main Base | -63.74, 419.82, 101.34 | 0, 0, -2.8698 |
| ELFturret | Base ELF Turret #2 | Diamond Sword | Main Base | -98.72, 411.5, 101.34 | 0, 0, -2.9399 |
| InventoryStation | Inventory #1 | Diamond Sword | Main Base | -79.96, 390.79, 66.1 | 0, 0, -2.8613 |
| MediumPulseSensor | Pulse Sensor | Diamond Sword | Main Base | 49.31, 331.75, 115.42 | 0, 0, -0.44 |
| PlasmaTurret | Hilltop Plasma Turret | Diamond Sword | Main Base | 68.69, 359.82, 113.61 | 0, 0, -2.1799 |
| AmmoStation | Ammo Station | Diamond Sword | Main Base | -85.99, 432.46, 84.63 | 0, 0, 0.3 |
| InventoryStation | Inventory #2 | Diamond Sword | Main Base | -91.76, 430.1, 66.1 | 0, 0, 0.3017 |
| PlasmaGun | PlasmaGun2 | Diamond Sword | Guns&Ammo | -100.09, 305.03, 99.42 | 0, 0, 0 |
| PlasmaAmmo | PlasmaAmmo1 | Diamond Sword | Guns&Ammo | -98.01, 302.85, 98.72 | 0, 0, 0 |
| PlasmaAmmo | PlasmaAmmo1 | Diamond Sword | Guns&Ammo | -97.39, 306.39, 98.92 | 0, 0, 0 |
| RepairPatch | RepairPatch1 | Diamond Sword | Guns&Ammo | -90.43, 429.53, 84.6 | 0, 0, 0 |
| RepairPatch | RepairPatch1 | Diamond Sword | Guns&Ammo | -79.62, 432.17, 84.6 | 0, 0, 0 |
| RepairPack | RepairPack1 | Diamond Sword | Guns&Ammo | -77.53, 402.41, 100.94 | 0, 0, 0 |

### Spawn points (70)

By team and group. Each is (x, y, z, heading rz).

- Blood Eagle, DropPoints / Start: (118.8, -28.4, 53.4, -1.5) (118.2, -21.6, 53.4, -1.54) (130.7, -21.3, 53.4, 1.6) (131, -27.1, 53.4, 1.58) (131.1, -38.3, 53.4, 1.62) (131, -44, 53.4, 1.58) (119.1, -44.1, 53.4, -1.46) (118.7, -36.7, 53.4, -1.5) (107.6, -14.3, 64.9, -1.48) (125.3, -42.4, 71.9, 3.06) (119.2, -43, 71.9, -3.1) (113.2, -43, 71.9, -3.04) (113.4, -51.8, 86.7, -3.12) (117.5, -51.9, 86.7, -3.12) (121.3, -51.9, 86.7, -3.1) (124.9, -51.7, 86.7, -3.02)
- Blood Eagle, DropPoints / Random: (46.8, -18, 81.5, 0) (202.7, 10.9, 91.8, 2.02) (16.3, 66.5, 163.3, -2.69) (118.8, -28.4, 53.4, -1.5) (118.2, -21.6, 53.4, -1.54) (130.7, -21.3, 53.4, 1.6) (131, -27.1, 53.4, 1.58) (131.1, -38.3, 53.4, 1.62) (131, -44, 53.4, 1.58) (119.1, -44.1, 53.4, -1.46) (118.7, -36.7, 53.4, -1.5) (107.6, -14.3, 64.9, -1.48) (125.3, -42.4, 71.9, 3.06) (119.2, -43, 71.9, -3.1) (113.2, -43, 71.9, -3.04) (113.4, -51.8, 86.7, -3.12) (117.5, -51.9, 86.7, -3.12) (121.3, -51.9, 86.7, -3.1) (124.9, -51.7, 86.7, -3.02)
- Diamond Sword, DropPoints / Start: (-88.9, 398.3, 66.1, -1.28) (-90.2, 403.3, 66.1, -1.28) (-92.9, 413.9, 66.1, -1.28) (-94.2, 419.2, 66.1, -1.28) (-78.6, 407.8, 66.1, 1.86) (-77.5, 402.6, 66.1, 1.76) (-85.6, 421.5, 66.1, 1.86) (-84.2, 416.6, 66.1, 1.82) (-65.2, 397.2, 77.6, 1.8) (-77.2, 422.3, 84.6, 0.28) (-82.6, 420.4, 84.6, 0.28) (-88, 419, 84.6, 0.28) (-86.3, 399, 99.4, -2.96) (-81, 400.3, 99.4, -2.92) (-75.3, 402.1, 99.4, -2.78) (-68.4, 404.4, 99.4, -2.88)
- Diamond Sword, DropPoints / Random: (9.5, 411.6, 99.6, 1.33) (-110.6, 301.6, 99.1, -1.14) (51.2, 335.4, 115.8, -2.24) (-88.9, 398.3, 66.1, -1.28) (-90.2, 403.3, 66.1, -1.28) (-92.9, 413.9, 66.1, -1.28) (-94.2, 419.2, 66.1, -1.28) (-78.6, 407.8, 66.1, 1.86) (-77.5, 402.6, 66.1, 1.76) (-85.6, 421.5, 66.1, 1.86) (-84.2, 416.6, 66.1, 1.82) (-65.2, 397.2, 77.6, 1.8) (-77.2, 422.3, 84.6, 0.28) (-82.6, 420.4, 84.6, 0.28) (-88, 419, 84.6, 0.28) (-86.3, 399, 99.4, -2.96) (-81, 400.3, 99.4, -2.92) (-75.3, 402.1, 99.4, -2.78) (-68.4, 404.4, 99.4, -2.88)

### Viewpoints (6)

The mission's observer cameras, for comparing a rebuild with the original.

| Camera | Position x, y, z | Pitch (negative looks down) | Heading rz |
| --- | --- | --- | --- |
| Diamond Sword Camera 1 | 11.91, 363.03, 123.48 | -0.418 | 1.454 |
| Midfield Camera 1 | -100.58, 428, 73.56 | -0.384 | -2.098 |
| Diamond Sword Camera 2 | 47.53, 376.94, 125.78 | -0.196 | -2.844 |
| Blood Eagle Camera 1 | -20.27, 49.01, 172.6 | -0.366 | -0.592 |
| Midfield Camera 2 | 207.65, 54.35, 119.9 | -0.502 | 2.499 |
| Midfield Camera 3 | 135.51, -53.43, 62.22 | -0.382 | 0.759 |

## 5. Buildings

Sizes are in the model's own axes before its rotation. Textures are listed with their layer in `interiors.png` and the area they cover, largest first. The full geometry, inside and out, is in `interiors.bin` (section 8).

| Model | Placed | Size x × y × z | Min corner | Max corner | Triangles | Textures (layer, m²) |
| --- | --- | --- | --- | --- | --- | --- |
| lookout2 | 1 | 23.5 × 8 × 10.5 | 0, -4, -2.5 | 23.5, 4, 8 | 76 | dropeagle6.bmp (1, 200), greyrib.bmp (0, 158), ivent.bmp (2, 44) |
| SWlcargo1 | 2 | 5.1 × 3.5 × 2.5 | -2.8, -1.6, 0 | 2.4, 1.9, 2.5 | 132 | ext_grey.bmp (8, 45), base.emblem1.bmp (5, 8), base.emblem3.bmp (6, 6), base.emblem5.bmp (3, 6), rock.bmp (7, 4), special_shield.bmp (4, 2) |
| srock1 | 1 | 4 × 4 × 3.5 | -2, -2, -1 | 2, 2, 2.5 | 126 | ixxff.bmp (10, 22), idddd2.bmp (9, 17), ixxdd.bmp (12, 16), ixxxx1.bmp (13, 12), ifxxx.bmp (11, 1) |
| srock5lg | 2 | 10.8 × 6 × 9 | -1, -3, -0.5 | 9.7, 3, 8.5 | 144 | idfxx.bmp (14, 164), idddd2.bmp (9, 92), ixxxx2.bmp (16, 33), idddd1.bmp (15, 29) |
| srock3lg | 2 | 5 × 3.1 × 7.2 | -2.5, -1.7, -1.4 | 2.5, 1.4, 5.7 | 191 | idfxx.bmp (14, 37), idddd2.bmp (9, 33), ifddd.bmp (17, 9), idxxx.bmp (18, 7), ixxxx.bmp (19, 6), ifxxx.bmp (11, 5), ixxxx2.bmp (16, 3) |
| srock4 | 2 | 4 × 4 × 5 | -2, -2, -3 | 2, 2, 2 | 135 | idfxx.bmp (14, 36), idddd1.bmp (15, 16), idddd2.bmp (9, 10), ixxff.bmp (10, 10), ixxxx2.bmp (16, 7) |
| srock5 | 1 | 6 × 6 × 4.5 | -3, -3, -2 | 3, 3, 2.5 | 162 | idfxx.bmp (14, 56), idddd2.bmp (9, 40), ixxxx2.bmp (16, 20), idddd1.bmp (15, 14), ixxxx1.bmp (13, 4) |
| srock2 | 1 | 5 × 4.9 × 4.6 | -2.6, -2.4, 0 | 2.5, 2.5, 4.6 | 64 | ixxff.bmp (10, 42), idfff.bmp (20, 35), ixfff.bmp (21, 13), ixxxx3.bmp (22, 11) |
| BEScargo1 | 1 | 1.9 × 2 × 1 | -1, -1, 0 | 0.9, 1, 1 | 188 | dropeagle6.bmp (1, 18), dropeagle3.bmp (23, 1) |
| bunker4 | 2 | 20 × 20 × 10 | -10, -10, -1 | 10, 10, 9 | 240 | ext_grey2.bmp (29, 555), ext_stone6.bmp (26, 393), hdisplay_yellow.bmp (31, 380), base.emblem2.bmp (30, 64), base_cold.bmp (32, 35), base_metal.bmp (27, 32), base_rock.bmp (25, 30), metal_64b.bmp (28, 27), light_dark.bmp (24, 4) |
| tank9 | 2 | 66 × 40 × 48 | -16, -20, 0 | 50, 20, 48 | 1686 | base_rock.bmp (25, 7670), ext_grey9.bmp (33, 6894), base_steel.bmp (34, 1484), ivent.bmp (2, 1148), ext_grey2.bmp (29, 1056), base.emblem2.bmp (30, 709), cold_ft.bmp (38, 680), ds_ablative.bmp (35, 587), light_dark.bmp (24, 426), ext_grey3.bmp (40, 395), dropwolf4.bmp (37, 353), iltvent.bmp (42, 128), igrate.bmp (41, 62), dark_ft.bmp (39, 18), iltconcrete.bmp (36, 7) |
| observation | 1 | 16 × 16.1 × 26.1 | -8, -8.1, -2.6 | 8, 8, 23.5 | 294 | base_steel.bmp (34, 534), ext_grey2.bmp (29, 251), carpet_strait.bmp (43, 36), special_shield.bmp (4, 4), carpet_cap.bmp (44, 2) |
| DSScargo1 | 1 | 1.9 × 2 × 1 | -1, -1, 0 | 0.9, 1, 1 | 188 | ext_grey3.bmp (40, 11), base_steel.bmp (34, 5), ext_grey.bmp (8, 2), base.emblem3.bmp (6, 1) |
| erampost | 1 | 23.5 × 10 × 8.8 | -18.5, -5, 7.5 | 5, 5, 16.3 | 136 | cold_ft.bmp (38, 81), cold_32b.bmp (48, 76), cold_wt.bmp (46, 75), ext_stone7.bmp (49, 64), ext_grey3.bmp (40, 40), cold_16b.bmp (45, 24), light_cold.bmp (47, 15) |
| DSLCargo2 | 1 | 6 × 8 × 4 | -3, -4, 0.5 | 3, 4, 4.5 | 143 | sworddrop3.bmp (52, 110), sworddrop4.bmp (51, 50), sworddrop2.bmp (50, 28), light_dark.bmp (24, 7) |

## 6. Shapes

What each object type in section 4 is. Sizes are at rest, before rotation. The geometry is in `shapes.bin` (section 8) under the shape name; a dash means that file does not have it.

| Type | What it is | Shape | Size x × y × z | Textures (layer) |
| --- | --- | --- | --- | --- |
| Generator | Main generator; the equipment it powers stops working when it is destroyed | generator | 2.6 × 3.5 × 3 | pwrgenr1.bmp (2), pglite00.bmp (25), blite04.bmp (26), blue_blink0.bmp (20) |
| PlasmaTurret | Turret that fires plasma | hellfiregun | 2.2 × 4.4 × 4.2 | redbrown_tex.bmp (0), pwrgenr1.bmp (2), amoncmd.bmp (4), hacgun.bmp (3), launcher.bmp (1) |
| ELFturret | Turret with a short-range electric beam | chainturret | 2.2 × 2.3 × 1.8 | scorp1.bmp (6), base_tex.bmp (5), tech_plate.bmp (12) |
| InventoryStation | Station where players change armor, weapons and packs | inventory_sta | 5.2 × 1.8 × 3.6 | amoncmd.bmp (4), amocmd00.bmp (35), sat_up.bmp (42), invtpnl1.bmp (41), red_blink0.bmp (36), blue_blink0.bmp (20) |
| MediumPulseSensor | Medium sensor that reveals enemies in range | sensor_pulse_med | 3.7 × 2.1 × 4.8 | tekpanel.bmp (9), radar.bmp (13), supply.bmp (11), cylinder_tex.bmp (10) |
| AmmoStation | Station that refills ammo | ammounit | 4.4 × 1.7 × 2.4 | amoncmd.bmp (4), amocmd00.bmp (35), redbrown_tex.bmp (0), amun01.bmp (34), red_blink0.bmp (36), blue_blink0.bmp (20) |
| Flag | A flag, at its home position | flag-beagle, flag-dsword | 0.9 × 0.1 × 2 | beagle.flag.bmp (107), rgb:26,26,26 (106) |
| RepairPatch | Small health pickup | armorpatch | 0.3 × 0.3 × 0.5 | armorkit.bmp (77) |
| PlasmaGun | Plasma gun pickup | - | - | - |
| PlasmaAmmo | Plasma gun ammo pickup | - | - | - |
| RepairPack | Backpack with a repair gun, for fixing equipment and players | armorpack | 0.4 × 0.2 × 0.5 | armorpack.bmp (75), rlight00.bmp (74), rlite03.bmp (76) |
| RepairKit | Health pickup | armorkit | 0.2 × 0.3 × 0.7 | armorkit.bmp (77) |

## 7. Textures

Colours are the mean of each texture, for picking or generating replacements without the images.

### Ground tiles (79)

Image: https://clanorb.com/images/tribes/maps/iceridge/tiles.png. Cells are 64 × 64 px, 16 to a row, numbered from 0 at the top left. One tile covers one 8 × 8 m square.

| Tile | Bitmap | Colour | Share of the ground |
| --- | --- | --- | --- |
| 0 | idddd2.bmp | #dfe7ed | 5.23% |
| 1 | idddd1.bmp | #dde5eb | 5.03% |
| 2 | idddd.bmp | #dee7ec | 4.68% |
| 3 | iffff4.bmp | #e2eaef | 5.49% |
| 4 | iffff3.bmp | #e2eaef | 5.34% |
| 5 | iffff2.bmp | #dfe6eb | 5.42% |
| 6 | iffff.bmp | #e0e7ec | 5.05% |
| 7 | iddff.bmp | #dde5eb | 3.51% |
| 8 | idfff.bmp | #dee5eb | 1.56% |
| 9 | ifddd.bmp | #dde5eb | 2.7% |
| 10 | iyyyy7.bmp | #585045 | 0.47% |
| 11 | iyyyy6.bmp | #595145 | 0.34% |
| 12 | iyyyy5.bmp | #595246 | 0.32% |
| 13 | iyyyy4.bmp | #554d42 | 0.34% |
| 14 | iyyyy3.bmp | #554c40 | 2.56% |
| 15 | iyyyy2.bmp | #554c41 | 2.55% |
| 16 | iyyyy1.bmp | #544c40 | 2.5% |
| 17 | iyyyy.bmp | #534b40 | 2.24% |
| 18 | ixxxx3.bmp | #b4b5b2 | 2.99% |
| 19 | ixxxx2.bmp | #a6a5a0 | 3.11% |
| 20 | ixxxx1.bmp | #adadaa | 3.08% |
| 21 | ixxxx.bmp | #a8a7a3 | 2.68% |
| 22 | idfxx.bmp | #c2c6c7 | 0.05% |
| 23 | idxxx.bmp | #acaca9 | 3.68% |
| 24 | ifxxx.bmp | #acaca9 | 0.94% |
| 25 | ixddd.bmp | #d3dadf | 1.94% |
| 26 | ixdff.bmp | #ced3d6 | 0.15% |
| 27 | ixfdd.bmp | #cdd2d6 | 0.02% |
| 28 | ixfff.bmp | #d5dbdf | 1.12% |
| 29 | ixxdd.bmp | #c2c6c7 | 2.91% |
| 30 | ixxff.bmp | #c3c6c7 | 1.25% |
| 31 | iiiii3.bmp | #d0dddf | 0.05% |
| 32 | iiiii2.bmp | #cddade | 0.04% |
| 33 | iiiii1.bmp | #cbd8db | 0.07% |
| 34 | iiiii.bmp | #c9d6da | 0.05% |
| 35 | idfii.bmp | #d3dde2 | 0.01% |
| 36 | idiii.bmp | #cad7db | 0.02% |
| 37 | idxii.bmp | #c3cbcd | <0.01% |
| 38 | ifiii.bmp | #cbd7db | 0.33% |
| 39 | ifxii.bmp | #c4cbcd | 0.01% |
| 40 | iiddd.bmp | #dae3e9 | <0.01% |
| 41 | iidff.bmp | #d8e1e6 | 0.03% |
| 42 | iidxx.bmp | #bbbebe | 0.01% |
| 43 | iifdd.bmp | #d7e0e6 | <0.01% |
| 44 | iifff.bmp | #dce4e9 | 0.39% |
| 45 | iifxx.bmp | #bdc1c2 | <0.01% |
| 46 | iiidd.bmp | #d6e0e5 | 0.02% |
| 47 | iiiff.bmp | #d4dde2 | 0.32% |
| 48 | iiixx.bmp | #b8bebe | <0.01% |
| 49 | iixff.bmp | #cad0d2 | 0.01% |
| 50 | ixiii.bmp | #c2cdd0 | <0.01% |
| 51 | idfyy.bmp | #989895 | 0.11% |
| 52 | idiyy.bmp | #929390 | 0.01% |
| 53 | idxyy.bmp | #88857f | 0.89% |
| 54 | idyyy.bmp | #655f56 | 4% |
| 55 | ifiyy.bmp | #929390 | 0.01% |
| 56 | ifxyy.bmp | #888680 | 0.14% |
| 57 | ifyyy.bmp | #665f56 | 0.4% |
| 58 | iiyyy.bmp | #645e55 | <0.01% |
| 59 | ixyyy.bmp | #615a50 | 0.49% |
| 60 | iyddd.bmp | #c6cbcf | 3.92% |
| 61 | iydff.bmp | #bbbfc0 | 0.26% |
| 62 | iydii.bmp | #b0b6b7 | <0.01% |
| 63 | iydxx.bmp | #9f9f9c | 0.78% |
| 64 | iyfdd.bmp | #babec0 | 0.1% |
| 65 | iyfff.bmp | #c8cccf | 0.67% |
| 66 | iyfii.bmp | #b1b7b7 | <0.01% |
| 67 | iyfxx.bmp | #a09f9c | 0.11% |
| 68 | iyidd.bmp | #b6bbbc | <0.01% |
| 69 | iyiff.bmp | #b7bbbc | 0.01% |
| 70 | iyiii.bmp | #b4bebf | <0.01% |
| 71 | iyxdd.bmp | #abacab | 0.09% |
| 72 | iyxff.bmp | #acadab | 0.12% |
| 73 | iyxii.bmp | #a1a5a3 | <0.01% |
| 74 | iyxxx.bmp | #9b9993 | 0.49% |
| 75 | iyydd.bmp | #989895 | 5.08% |
| 76 | iyyff.bmp | #989895 | 0.68% |
| 77 | iyyii.bmp | #8e908c | <0.01% |
| 78 | iyyxx.bmp | #7e7972 | 0.98% |

### Building textures (53)

Image: https://clanorb.com/images/tribes/maps/iceridge/interiors.png. Cells are 256 × 256 px, 8 to a row, numbered from 0 at the top left. Smaller bitmaps are stretched to fill their cell.

| Layer | Bitmap | Colour |
| --- | --- | --- |
| 0 | greyrib.bmp | #474747 |
| 1 | dropeagle6.bmp | #7b7d7d |
| 2 | ivent.bmp | #4a4846 |
| 3 | base.emblem5.bmp | #464646 |
| 4 | special_shield.bmp | #3a909f |
| 5 | base.emblem1.bmp | #494949 |
| 6 | base.emblem3.bmp | #494949 |
| 7 | rock.bmp | #272528 |
| 8 | ext_grey.bmp | #6a726a |
| 9 | idddd2.bmp | #dfe8ee |
| 10 | ixxff.bmp | #c3c6c7 |
| 11 | ifxxx.bmp | #acada9 |
| 12 | ixxdd.bmp | #c2c6c7 |
| 13 | ixxxx1.bmp | #aeaeaa |
| 14 | idfxx.bmp | #c3c6c7 |
| 15 | idddd1.bmp | #dde5eb |
| 16 | ixxxx2.bmp | #a6a5a1 |
| 17 | ifddd.bmp | #dde6eb |
| 18 | idxxx.bmp | #acaca9 |
| 19 | ixxxx.bmp | #a8a7a3 |
| 20 | idfff.bmp | #dee5eb |
| 21 | ixfff.bmp | #d6dbdf |
| 22 | ixxxx3.bmp | #b4b5b2 |
| 23 | dropeagle3.bmp | #876262 |
| 24 | light_dark.bmp | #c5bcaf |
| 25 | base_rock.bmp | #4e4e50 |
| 26 | ext_stone6.bmp | #9a9f9f |
| 27 | base_metal.bmp | #7d818a |
| 28 | metal_64b.bmp | #6b727d |
| 29 | ext_grey2.bmp | #6d6d6d |
| 30 | base.emblem2.bmp | #494949 |
| 31 | hdisplay_yellow.bmp | #242523 |
| 32 | base_cold.bmp | #657495 |
| 33 | ext_grey9.bmp | #636363 |
| 34 | base_steel.bmp | #6e6e6e |
| 35 | ds_ablative.bmp | #383937 |
| 36 | iltconcrete.bmp | #6e6e6e |
| 37 | dropwolf4.bmp | #5b4f43 |
| 38 | cold_ft.bmp | #586276 |
| 39 | dark_ft.bmp | #757779 |
| 40 | ext_grey3.bmp | #4d4d4d |
| 41 | igrate.bmp | #3f3d3c |
| 42 | iltvent.bmp | #5b5a5a |
| 43 | carpet_strait.bmp | #424653 |
| 44 | carpet_cap.bmp | #404855 |
| 45 | cold_16b.bmp | #324558 |
| 46 | cold_wt.bmp | #434650 |
| 47 | light_cold.bmp | #415c6c |
| 48 | cold_32b.bmp | #424a5a |
| 49 | ext_stone7.bmp | #919597 |
| 50 | sworddrop2.bmp | #4c4631 |
| 51 | sworddrop4.bmp | #413d34 |
| 52 | sworddrop3.bmp | #303646 |

## 8. Files and formats

All binary files are little-endian. They hold the exact building geometry, textures and baked light, which are too large to print here.

- **Terrain**, https://clanorb.com/data/tribes/maps/iceridge/terrain.bin: 327680 bytes, no header. Four arrays follow one another, each with one entry per square in rows of 256 (index = j × 256 + i):
  1. uint16 height of the square's south-west corner: meters = 15.44 + value / 65535 × 143.92
  2. uint8 baked light at that corner; multiply the tile colour by value / 255
  3. uint8 tile number
  4. uint8 flags: bits 0 to 2 turn the tile (0 to 7 are the letters `a` to `h` in section 9); any of bits 3 to 5 set means a hole
- **Ground tiles**, https://clanorb.com/images/tribes/maps/iceridge/tiles.png
- **Buildings**, https://clanorb.com/data/tribes/maps/iceridge/interiors.bin: a uint32 JSON length, that many bytes of JSON, padding to a multiple of 4 bytes, then all vertices, then all triangle indices as uint32.
  - A vertex is 12 float32: position x, y, z (y up: game x, height, minus game y); texture u, v; texture layer; normal x, y, z; an unused -1; lightmap x, y in pixels (-1, -1 for none).
  - `models[name]` gives `vertex`, `vertices`, `index` and `indices` (firsts and counts). Indices count from the model's own first vertex.
  - `placements` lists every building and every shape that `shapes.bin` has: `pos` (game x, y, z), `rot` (rz), optional `tilt` ([rx, ry]) and `light`.
  - u and v are in whole textures and repeat. v = 0 is the top of the image.
- **Building textures**, https://clanorb.com/images/tribes/maps/iceridge/interiors.png
- **Building lightmaps**, https://clanorb.com/images/tribes/maps/iceridge/lightmaps.png: multiply the texture by the lightmap at pixel (lightmap x, lightmap y + the placement's `light`).
- **Shapes**, https://clanorb.com/data/tribes/base/shapes.bin: the same layout as the buildings file and shared by every map, but vertices are in game axes (z up) and relative to a part. The tenth float is the part's number in `shapes[name].nodes`. Rotate by the node's quaternion `rot` (x, y, z, w), add its `pos`, then do the same with each `parent` until it is -1.
- **Shape textures** in this map's palette, https://clanorb.com/images/tribes/base/shapes/ice.day.png: 256 × 256 px cells, 8 to a row.

This Node script (18 or later, no packages, saved as `.mjs`) downloads the files and writes `iceridge.obj`: one terrain block and every building in place, in game axes (z up). Materials are named `tile_<number>` and `layer_<number>` after the tables in section 7, and each expects its own cell of the image as a repeating texture.

```js
import { writeFileSync } from 'node:fs';
const get = async (url) => (await fetch(url)).arrayBuffer();
const lines = [];
let count = 0;
const face = (material, points, uvs) => {
	lines.push(`usemtl ${material}`);
	points.forEach((p, k) => lines.push(`v ${p.join(' ')}`, `vt ${uvs[k][0]} ${1 - uvs[k][1]}`));
	lines.push(`f ${points.map((_, k) => `${count + k + 1}/${count + k + 1}`).join(' ')}`);
	count += points.length;
};

const SIZE = 256, ORIGIN = -3072, AREA = SIZE * SIZE;
const ground = await get('https://clanorb.com/data/tribes/maps/iceridge/terrain.bin');
const heights = new Uint16Array(ground, 0, AREA);
const tiles = new Uint8Array(ground, AREA * 3, AREA);
const flags = new Uint8Array(ground, AREA * 4, AREA);
const corner = (i, j) => [
	ORIGIN + i * 8,
	ORIGIN + j * 8,
	15.44 + (heights[(j % SIZE) * SIZE + (i % SIZE)] / 65535) * 143.92
];
const turns = [
	(s, t) => [s, 1 - t], (s, t) => [1 - t, 1 - s], (s, t) => [1 - s, 1 - t], (s, t) => [t, 1 - s],
	(s, t) => [s, t], (s, t) => [1 - t, s], (s, t) => [1 - s, t], (s, t) => [t, s]
];
const square = [[0, 0], [1, 0], [1, 1], [0, 1]];
lines.push('o terrain');
for (let j = 0; j < SIZE; j++)
	for (let i = 0; i < SIZE; i++) {
		const k = j * SIZE + i;
		if (flags[k] & 0x38) continue;
		face(
			`tile_${tiles[k]}`,
			square.map(([s, t]) => corner(i + s, j + t)),
			square.map(([s, t]) => turns[flags[k] & 7](s, t))
		);
	}

const file = await get('https://clanorb.com/data/tribes/maps/iceridge/interiors.bin');
const length = new DataView(file).getUint32(0, true);
const { models, placements } = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, length)));
const start = Math.ceil((4 + length) / 4) * 4;
const total = Object.values(models).reduce((n, m) => n + m.vertices, 0);
const vertices = new Float32Array(file, start, total * 12);
const indices = new Uint32Array(file, start + total * 48);
const spin = (a, b, angle) => [
	a * Math.cos(angle) - b * Math.sin(angle),
	a * Math.sin(angle) + b * Math.cos(angle)
];
placements.forEach(({ model, pos, rot, tilt = [0, 0] }, n) => {
	const m = models[model];
	if (!m) return; // A shape from shapes.bin.
	lines.push(`o ${model}_${n}`);
	for (let i = m.index; i < m.index + m.indices; i += 3) {
		const at = [0, 1, 2].map((k) => (m.vertex + indices[i + k]) * 12);
		face(
			`layer_${vertices[at[0] + 5]}`,
			at.map((v) => {
				let [x, y, z] = [vertices[v], -vertices[v + 2], vertices[v + 1]];
				[z, x] = spin(z, x, tilt[1]);
				[y, z] = spin(y, z, tilt[0]);
				[x, y] = spin(x, y, rot);
				return [x + pos[0], y + pos[1], z + pos[2]];
			}),
			at.map((v) => [vertices[v + 3], vertices[v + 4]])
		);
	}
});
writeFileSync('iceridge.obj', lines.join('\n'));
```

## 9. Terrain

- The ground is a grid of 256 × 256 squares of 8 m. Corner (i, j) is at x = -3072 + 8i, y = -3072 + 8j.
- The block repeats every 2048 m in both directions without end, so wrap i and j into 0 to 255.
- Heights run from 15.44 to 159.36 m and are linear between corners.
- There are no holes.

In the grids below, each row starts with its y and columns run west to east under their x. Rows run south to north down the page.

### Heights of the whole block, every 32 m

In whole meters.

```
y\x -3072 -3040 -3008 -2976 -2944 -2912 -2880 -2848 -2816 -2784 -2752 -2720 -2688 -2656 -2624 -2592 -2560 -2528 -2496 -2464 -2432 -2400 -2368 -2336 -2304 -2272 -2240 -2208 -2176 -2144 -2112 -2080 -2048 -2016 -1984 -1952 -1920 -1888 -1856 -1824 -1792 -1760 -1728 -1696 -1664 -1632 -1600 -1568 -1536 -1504 -1472 -1440 -1408 -1376 -1344 -1312 -1280 -1248 -1216 -1184 -1152 -1120 -1088 -1056
-3072: 116 90 71 54 45 67 95 142 148 109 62 45 45 42 79 110 116 90 71 54 45 67 95 142 148 109 62 45 45 42 79 110 116 90 71 54 45 67 95 142 148 109 62 45 45 42 79 110 116 90 71 54 45 67 95 142 148 109 62 45 45 42 79 110
-3040: 139 101 62 39 30 62 92 139 149 104 67 62 62 69 105 136 139 101 62 39 30 62 92 139 149 104 67 62 62 69 105 136 139 101 62 39 30 62 92 139 149 104 67 62 62 69 105 136 139 101 62 39 30 62 92 139 149 104 67 62 62 69 105 136
-3008: 158 108 56 22 20 60 93 130 133 80 48 48 52 65 118 156 159 108 56 22 20 60 93 130 133 80 48 48 52 65 118 156 159 108 56 22 20 60 93 130 133 80 48 48 52 65 118 156 159 108 56 22 20 60 93 130 133 80 48 48 52 65 118 156
-2976: 139 104 38 32 32 60 107 111 99 69 58 57 55 73 134 141 141 104 38 32 32 60 107 111 99 69 58 57 55 73 134 141 141 104 38 32 32 60 107 111 99 69 58 57 55 73 134 141 141 104 38 32 32 60 107 111 99 69 58 57 55 73 134 141
-2944: 125 87 36 34 45 84 137 137 90 45 37 37 44 74 132 147 129 87 36 34 45 84 137 137 90 45 37 37 44 74 132 147 129 87 36 34 45 84 137 137 90 45 37 37 44 74 132 147 129 87 36 34 45 84 137 137 90 45 37 37 44 74 132 147
-2912: 117 89 66 61 58 103 145 130 73 40 31 31 56 104 144 148 120 89 66 61 58 103 145 130 73 40 31 31 56 104 144 148 120 89 66 61 58 103 145 130 73 40 31 31 56 104 144 148 120 89 66 61 58 103 145 130 73 40 31 31 56 104 144 148
-2880: 104 95 81 78 78 119 124 112 55 22 22 54 74 121 128 135 108 95 81 78 78 119 124 112 55 22 22 54 74 121 128 135 108 95 81 78 78 119 124 112 55 22 22 54 74 121 128 135 108 95 81 78 78 119 124 112 55 22 22 54 74 121 128 135
-2848: 97 70 70 82 108 136 143 107 43 17 19 55 93 140 144 116 101 70 70 82 108 136 143 107 43 17 19 55 93 140 144 116 101 70 70 82 108 136 143 107 43 17 19 55 93 140 144 116 101 70 70 82 108 136 143 107 43 17 19 55 93 140 144 116
-2816: 53 51 64 80 113 137 129 75 44 27 41 74 123 134 136 95 57 51 64 80 113 137 129 75 44 27 41 74 123 134 136 95 57 51 64 80 113 137 129 75 44 27 41 74 123 134 136 95 57 51 64 80 113 137 129 75 44 27 41 74 123 134 136 95
-2784: 32 51 75 98 110 109 96 67 45 44 67 91 96 101 102 57 35 51 75 98 110 109 96 67 45 44 67 91 96 101 102 57 35 51 75 98 110 109 96 67 45 44 67 91 96 101 102 57 35 51 75 98 110 109 96 67 45 44 67 91 96 101 102 57
-2752: 50 84 92 103 109 84 77 77 74 77 83 81 100 99 87 54 49 84 92 103 109 84 77 77 74 77 83 81 100 99 87 54 49 84 92 103 109 84 77 77 74 77 83 81 100 99 87 54 49 84 92 103 109 84 77 77 74 77 83 81 100 99 87 54
-2720: 80 103 114 100 91 71 71 82 97 112 96 87 92 61 57 68 77 103 114 100 91 71 71 82 97 112 96 87 92 61 57 68 77 103 114 100 91 71 71 82 97 112 96 87 92 61 57 68 77 103 114 100 91 71 71 82 97 112 96 87 92 61 57 68
-2688: 90 118 113 103 63 55 65 93 126 138 117 87 76 54 56 67 87 118 113 103 63 55 65 93 126 138 117 87 76 54 56 67 87 118 113 103 63 55 65 93 126 138 117 87 76 54 56 67 87 118 113 103 63 55 65 93 126 138 117 87 76 54 56 67
-2656: 94 98 98 73 51 50 73 95 124 126 104 79 71 50 57 67 91 98 98 73 51 50 73 95 124 126 104 79 71 50 57 67 91 98 98 73 51 50 73 95 124 126 104 79 71 50 57 67 91 98 98 73 51 50 73 95 124 126 104 79 71 50 57 67
-2624: 81 81 70 50 46 60 81 107 136 126 82 72 66 61 61 63 78 81 70 50 46 60 81 107 136 126 82 72 66 61 61 63 78 81 70 50 46 60 81 107 136 126 82 72 66 61 61 63 78 81 70 50 46 60 81 107 136 126 82 72 66 61 61 63
-2592: 83 83 64 44 44 72 84 128 134 113 65 54 49 44 55 73 80 81 64 44 44 72 84 128 134 113 65 54 49 44 55 73 80 81 64 44 44 72 84 128 134 113 65 54 49 44 55 73 80 81 64 44 44 72 84 128 134 113 65 54 49 44 55 73
-2560: 116 93 74 57 48 64 92 139 146 113 65 49 48 42 76 107 114 93 74 57 48 64 92 139 146 113 65 49 48 42 76 107 114 93 74 57 48 64 92 139 146 113 65 49 48 42 76 107 114 93 74 57 48 64 92 139 146 113 65 49 48 42 76 107
-2528: 139 101 62 39 30 62 92 139 149 104 67 62 62 69 105 136 139 101 62 39 30 62 92 139 149 104 67 62 62 69 105 136 139 101 62 39 30 62 92 139 149 104 67 62 62 69 105 136 139 101 62 39 30 62 92 139 149 104 67 62 62 69 105 136
-2496: 158 108 56 22 20 60 93 130 133 80 48 48 52 65 118 156 159 108 56 22 20 60 93 130 133 80 48 48 52 65 118 156 159 108 56 22 20 60 93 130 133 80 48 48 52 65 118 156 159 108 56 22 20 60 93 130 133 80 48 48 52 65 118 156
-2464: 139 104 38 32 32 60 107 111 99 69 58 57 55 73 134 141 141 104 38 32 32 60 107 111 99 69 58 57 55 73 134 141 141 104 38 32 32 60 107 111 99 69 58 57 55 73 134 141 141 104 38 32 32 60 107 111 99 69 58 57 55 73 134 141
-2432: 125 87 36 34 45 84 137 137 90 45 37 37 44 74 132 147 129 87 36 34 45 84 137 137 90 45 37 37 44 74 132 147 129 87 36 34 45 84 137 137 90 45 37 37 44 74 132 147 129 87 36 34 45 84 137 137 90 45 37 37 44 74 132 147
-2400: 117 89 66 61 58 103 145 130 73 40 31 31 56 104 144 148 120 89 66 61 58 103 145 130 73 40 31 31 56 104 144 148 120 89 66 61 58 103 145 130 73 40 31 31 56 104 144 148 120 89 66 61 58 103 145 130 73 40 31 31 56 104 144 148
-2368: 104 95 81 78 78 119 124 112 55 22 22 54 74 121 128 135 108 95 81 78 78 119 124 112 55 22 22 54 74 121 128 135 108 95 81 78 78 119 124 112 55 22 22 54 74 121 128 135 108 95 81 78 78 119 124 112 55 22 22 54 74 121 128 135
-2336: 97 70 70 82 108 136 143 107 43 17 19 55 93 140 144 116 101 70 70 82 108 136 143 107 43 17 19 55 93 140 144 116 101 70 70 82 108 136 143 107 43 17 19 55 93 140 144 116 101 70 70 82 108 136 143 107 43 17 19 55 93 140 144 116
-2304: 53 51 64 80 113 137 129 75 44 27 41 74 123 134 136 95 57 51 64 80 113 137 129 75 44 27 41 74 123 134 136 95 57 51 64 80 113 137 129 75 44 27 41 74 123 134 136 95 57 51 64 80 113 137 129 75 44 27 41 74 123 134 136 95
-2272: 32 51 75 98 110 109 96 67 45 44 67 91 96 101 102 57 35 51 75 98 110 109 96 67 45 44 67 91 96 101 102 57 35 51 75 98 110 109 96 67 45 44 67 91 96 101 102 57 35 51 75 98 110 109 96 67 45 44 67 91 96 101 102 57
-2240: 50 84 92 103 109 84 77 77 74 77 83 81 100 99 87 54 49 84 92 103 109 84 77 77 74 77 83 81 100 99 87 54 49 84 92 103 109 84 77 77 74 77 83 81 100 99 87 54 49 84 92 103 109 84 77 77 74 77 83 81 100 99 87 54
-2208: 80 103 114 100 91 71 71 82 97 112 96 87 92 61 57 68 77 103 114 100 91 71 71 82 97 112 96 87 92 61 57 68 77 103 114 100 91 71 71 82 97 112 96 87 92 61 57 68 77 103 114 100 91 71 71 82 97 112 96 87 92 61 57 68
-2176: 90 118 113 103 63 55 65 93 126 138 117 87 76 54 56 67 87 118 113 103 63 55 65 93 126 138 117 87 76 54 56 67 87 118 113 103 63 55 65 93 126 138 117 87 76 54 56 67 87 118 113 103 63 55 65 93 126 138 117 87 76 54 56 67
-2144: 94 98 98 73 51 50 73 95 124 126 104 79 71 50 57 67 91 98 98 73 51 50 73 95 124 126 104 79 71 50 57 67 91 98 98 73 51 50 73 95 124 126 104 79 71 50 57 67 91 98 98 73 51 50 73 95 124 126 104 79 71 50 57 67
-2112: 81 81 70 50 46 60 81 107 136 126 82 72 66 61 61 63 78 81 70 50 46 60 81 107 136 126 82 72 66 61 61 63 78 81 70 51 46 60 80 108 134 124 82 72 66 61 61 63 78 81 70 50 46 60 81 107 136 126 82 72 66 61 61 63
-2080: 83 83 64 44 44 72 84 128 134 113 65 54 49 44 55 73 80 81 64 44 44 72 84 128 134 113 65 54 49 44 55 73 80 81 64 46 47 72 85 112 130 113 65 54 49 44 55 73 80 81 64 44 44 72 84 128 134 113 65 54 49 44 55 73
-2048: 116 93 74 57 48 64 92 139 146 113 65 49 48 42 76 107 114 93 74 57 48 64 92 139 146 113 65 49 48 42 76 107 114 93 74 57 47 64 87 100 122 111 65 49 48 42 76 107 114 93 74 57 48 64 92 139 146 113 65 49 48 42 76 107
-2016: 139 101 62 39 30 62 92 139 149 104 67 62 62 69 105 136 139 101 62 39 30 62 92 139 149 104 67 62 62 69 105 136 139 101 62 39 33 61 90 102 128 102 67 62 62 69 105 136 139 101 62 39 30 62 92 139 149 104 67 62 62 69 105 136
-1984: 158 108 56 22 20 60 93 130 133 80 48 48 52 65 118 156 159 108 56 22 20 60 93 130 133 80 48 48 52 65 118 155 158 108 56 22 20 60 93 126 126 80 48 48 52 65 118 156 159 108 56 22 20 60 93 130 133 80 48 48 52 65 118 156
-1952: 139 104 38 32 32 60 107 111 99 69 58 57 55 73 134 141 141 104 38 32 32 60 107 111 99 69 58 57 55 73 134 141 141 104 38 32 32 60 106 122 99 69 58 57 55 73 134 141 141 104 38 32 32 60 107 111 99 69 58 57 55 73 134 141
-1920: 125 87 36 34 45 84 137 137 90 45 37 37 44 74 132 147 129 87 36 34 45 84 137 137 90 45 37 37 44 74 132 147 129 87 36 34 45 84 137 137 90 45 37 37 44 74 132 147 129 87 36 34 45 84 137 137 90 45 37 37 44 74 132 147
-1888: 117 89 66 61 58 103 145 130 73 40 31 31 56 104 144 148 120 89 66 61 58 103 145 130 73 40 31 31 56 104 144 148 120 89 66 61 58 103 145 130 73 40 31 31 56 104 144 148 120 89 66 61 58 103 145 130 73 40 31 31 56 104 144 148
-1856: 104 95 81 78 78 119 124 112 55 22 22 54 74 121 128 135 108 95 81 78 78 119 124 112 55 22 22 54 74 121 128 135 108 95 81 78 78 119 124 112 55 22 22 54 74 121 128 135 108 95 81 78 78 119 124 112 55 22 22 54 74 121 128 135
-1824: 97 70 70 82 108 136 143 107 43 17 19 55 93 140 144 116 101 70 70 82 108 136 143 107 43 17 19 55 93 140 144 120 101 70 70 82 108 136 143 107 43 17 19 55 93 140 144 116 101 70 70 82 108 136 143 107 43 17 19 55 93 140 144 116
-1792: 53 51 64 80 113 137 129 75 44 27 41 74 123 134 136 95 57 51 64 80 113 137 129 75 44 27 41 74 123 134 136 95 57 51 64 80 113 137 129 75 44 27 41 74 123 134 136 95 57 51 64 80 113 137 129 75 44 27 41 74 123 134 136 95
-1760: 32 51 75 98 110 109 96 67 45 44 67 91 96 101 102 57 35 51 75 98 110 109 96 67 45 44 67 91 96 101 101 57 35 51 75 98 110 109 96 67 45 44 67 91 96 101 102 57 35 51 75 98 110 109 96 67 45 44 67 91 96 101 102 57
-1728: 50 84 92 103 109 84 77 77 74 77 83 81 100 99 87 54 49 84 92 103 109 84 77 77 74 77 83 81 98 98 94 54 49 84 92 103 109 84 77 77 74 77 83 81 100 99 87 54 49 84 92 103 109 84 77 77 74 77 83 81 100 99 87 54
-1696: 80 103 114 100 91 71 71 82 97 112 96 87 92 61 57 68 77 103 114 100 91 71 71 82 97 112 96 87 90 67 62 68 77 103 111 100 91 71 71 82 97 112 96 87 92 61 57 68 77 103 114 100 91 71 71 82 97 112 96 87 92 61 57 68
-1664: 90 118 113 103 63 55 65 93 126 138 117 87 76 54 56 67 87 118 113 103 63 55 65 93 126 138 117 89 76 58 58 67 87 118 113 103 63 55 65 93 126 138 117 87 76 54 56 67 87 118 113 103 63 55 65 93 126 138 117 87 76 54 56 67
-1632: 94 98 98 73 51 50 73 95 124 126 104 79 71 50 57 67 91 98 98 73 51 50 73 95 124 126 104 79 71 54 57 67 91 98 98 73 51 50 73 95 124 126 104 79 71 50 57 67 91 98 98 73 51 50 73 95 124 126 104 79 71 50 57 67
-1600: 81 81 70 50 46 60 81 107 136 126 82 72 66 61 61 63 78 81 70 50 46 60 81 107 136 126 82 72 66 60 59 63 78 81 70 50 46 60 81 107 136 126 82 72 66 61 61 63 78 81 70 50 46 60 81 107 136 126 82 72 66 61 61 63
-1568: 83 83 64 44 44 72 84 128 134 113 65 54 49 44 55 73 80 81 64 44 44 72 84 128 134 113 65 54 49 44 55 73 80 81 64 44 44 72 84 128 134 113 65 54 49 44 55 73 80 81 64 44 44 72 84 128 134 113 65 54 49 44 55 73
-1536: 116 93 74 57 48 64 92 139 146 113 65 49 48 42 76 107 114 93 74 57 48 64 92 139 146 113 65 49 48 42 76 107 114 93 74 57 48 64 92 139 146 113 65 49 48 42 76 107 114 93 74 57 48 64 92 139 146 113 65 49 48 42 76 107
-1504: 139 101 62 39 30 62 92 139 149 104 67 62 62 69 105 136 139 101 62 39 30 62 92 139 149 104 67 62 62 69 105 136 139 101 62 39 30 62 92 139 149 104 67 62 62 69 105 136 139 101 62 39 30 62 92 139 149 104 67 62 62 69 105 136
-1472: 158 108 56 22 20 60 93 130 133 80 48 48 52 65 118 156 159 108 56 22 20 60 93 130 133 80 48 48 52 65 118 156 159 108 56 22 20 60 93 130 133 80 48 48 52 65 118 156 159 108 56 22 20 60 93 130 133 80 48 48 52 65 118 156
-1440: 139 104 38 32 32 60 107 111 99 69 58 57 55 73 134 141 141 104 38 32 32 60 107 111 99 69 58 57 55 73 134 141 141 104 38 32 32 60 107 111 99 69 58 57 55 73 134 141 141 104 38 32 32 60 107 111 99 69 58 57 55 73 134 141
-1408: 125 87 36 34 45 84 137 137 90 45 37 37 44 74 132 147 129 87 36 34 45 84 137 137 90 45 37 37 44 74 132 147 129 87 36 34 45 84 137 137 90 45 37 37 44 74 132 147 129 87 36 34 45 84 137 137 90 45 37 37 44 74 132 147
-1376: 117 89 66 61 58 103 145 130 73 40 31 31 56 104 144 148 120 89 66 61 58 103 145 130 73 40 31 31 56 104 144 148 120 89 66 61 58 103 145 130 73 40 31 31 56 104 144 148 120 89 66 61 58 103 145 130 73 40 31 31 56 104 144 148
-1344: 104 95 81 78 78 119 124 112 55 22 22 54 74 121 128 135 108 95 81 78 78 119 124 112 55 22 22 54 74 121 128 135 108 95 81 78 78 119 124 112 55 22 22 54 74 121 128 135 108 95 81 78 78 119 124 112 55 22 22 54 74 121 128 135
-1312: 97 70 70 82 108 136 143 107 43 17 19 55 93 140 144 116 101 70 70 82 108 136 143 107 43 17 19 55 93 140 144 116 101 70 70 82 108 136 143 107 43 17 19 55 93 140 144 116 101 70 70 82 108 136 143 107 43 17 19 55 93 140 144 116
-1280: 53 51 64 80 113 137 129 75 44 27 41 74 123 134 136 95 57 51 64 80 113 137 129 75 44 27 41 74 123 134 136 95 57 51 64 80 113 137 129 75 44 27 41 74 123 134 136 95 57 51 64 80 113 137 129 75 44 27 41 74 123 134 136 95
-1248: 32 51 75 98 110 109 96 67 45 44 67 91 96 101 102 57 35 51 75 98 110 109 96 67 45 44 67 91 96 101 102 57 35 51 75 98 110 109 96 67 45 44 67 91 96 101 102 57 35 51 75 98 110 109 96 67 45 44 67 91 96 101 102 57
-1216: 50 84 92 103 109 84 77 77 74 77 83 81 100 99 87 54 49 84 92 103 109 84 77 77 74 77 83 81 100 99 87 54 49 84 92 103 109 84 77 77 74 77 83 81 100 99 87 54 49 84 92 103 109 84 77 77 74 77 83 81 100 99 87 54
-1184: 80 103 114 100 91 71 71 82 97 112 96 87 92 61 57 68 77 103 114 100 91 71 71 82 97 112 96 87 92 61 57 68 77 103 114 100 91 71 71 82 97 112 96 87 92 61 57 68 77 103 114 100 91 71 71 82 97 112 96 87 92 61 57 68
-1152: 90 118 113 103 63 55 65 93 126 138 117 87 76 54 56 67 87 118 113 103 63 55 65 93 126 138 117 87 76 54 56 67 87 118 113 103 63 55 65 93 126 138 117 87 76 54 56 67 87 118 113 103 63 55 65 93 126 138 117 87 76 54 56 67
-1120: 94 98 98 73 51 50 73 95 124 126 104 79 71 50 57 67 91 98 98 73 51 50 73 95 124 126 104 79 71 50 57 67 91 98 98 73 51 50 73 95 124 126 104 79 71 50 57 67 91 98 98 73 51 50 73 95 124 126 104 79 71 50 57 67
-1088: 81 81 70 50 46 60 81 107 136 126 82 72 66 61 61 63 78 81 70 50 46 60 81 107 136 126 82 72 66 61 61 63 78 81 70 50 46 60 81 107 136 126 82 72 66 61 61 63 78 81 70 50 46 60 81 107 136 126 82 72 66 61 61 63
-1056: 83 83 64 44 44 72 84 128 134 113 65 54 49 44 55 73 80 81 64 44 44 72 84 128 134 113 65 54 49 44 55 73 80 81 64 44 44 72 84 128 134 113 65 54 49 44 55 73 80 81 64 44 44 72 84 128 134 113 65 54 49 44 55 73
```

### Heights of the play area, every 8 m

Full detail, in decimeters (234 is 23.4 m).

```
y\x -352 -344 -336 -328 -320 -312 -304 -296 -288 -280 -272 -264 -256 -248 -240 -232 -224 -216 -208 -200 -192 -184 -176 -168 -160 -152 -144 -136 -128 -120 -112 -104 -96 -88 -80 -72 -64 -56 -48 -40 -32 -24 -16 -8 0 8 16 24 32 40 48 56 64 72 80 88 96 104 112 120 128 136 144 152 160 168 176 184 192 200 208 216 224 232 240 248 256 264 272 280 288 296 304 312 320 328 336 344 352 360 368 376 384 392 400 408 416 424 432 440 448 456
-200: 873 857 827 827 827 779 779 779 766 752 708 699 688 650 650 650 661 727 753 753 777 798 798 798 798 841 887 962 966 991 991 991 983 975 975 929 908 792 669 608 519 515 490 490 468 468 527 641 764 807 827 851 884 931 974 988 992 1035 1068 1070 1070 1070 991 941 873 857 827 827 827 779 779 779 766 752 708 699 688 650 650 650 661 727 753 753 777 798 798 798 798 841 887 962 966 991 991 991 983 975 975 929 908 792
-192: 842 822 781 769 769 769 772 772 772 772 759 759 741 733 733 733 775 811 827 827 827 819 806 806 806 842 878 949 1002 1015 1015 1015 988 980 969 924 870 758 667 594 542 507 493 493 493 532 613 714 836 865 876 909 923 974 1018 1018 1033 1061 1088 1088 1088 1038 941 896 842 822 781 769 769 769 772 772 772 772 759 759 741 733 733 733 775 811 827 827 827 819 806 806 806 842 878 949 1002 1015 1015 1015 988 980 969 924 870 758
-184: 808 778 732 726 726 726 747 754 788 788 772 749 749 772 774 827 872 872 881 881 851 824 799 799 799 824 870 938 995 970 970 936 894 860 858 808 787 787 698 639 599 550 527 527 552 624 712 808 899 941 960 964 981 981 1013 1020 1048 1055 1084 1084 1068 980 891 848 808 778 732 726 726 726 747 754 788 788 772 749 749 772 774 827 872 872 881 881 851 824 799 799 799 824 870 938 995 970 970 936 894 860 858 808 787 787
-176: 763 721 699 699 699 699 734 756 796 796 774 774 792 829 870 896 942 944 944 908 865 832 819 806 806 814 875 940 985 960 870 839 788 752 735 730 729 729 729 724 674 624 585 585 618 716 794 895 976 1008 1020 1025 1050 1050 1026 1026 1036 1054 1054 1054 1007 928 870 806 763 721 699 699 699 699 734 756 795 795 774 774 792 829 870 896 942 944 944 908 865 832 819 806 806 814 875 940 985 960 870 839 788 752 735 730 729 729
-168: 725 693 686 686 686 733 758 787 813 813 813 840 874 915 965 987 1023 1035 1029 957 904 882 839 835 832 851 901 904 941 926 819 734 691 665 642 642 642 644 684 695 695 649 649 649 707 794 862 921 993 1035 1081 1089 1098 1098 1091 1024 1024 1024 1024 1012 947 880 835 788 725 693 686 686 686 733 758 787 813 813 813 840 874 915 965 987 1023 1035 1029 957 904 882 839 835 832 851 901 904 941 926 819 734 691 665 642 642 642 644
-160: 708 692 692 692 711 753 776 787 818 825 854 901 969 1034 1079 1091 1123 1123 1110 1044 965 911 879 866 866 874 906 918 918 865 748 671 614 582 570 570 570 600 633 659 682 682 688 721 775 852 910 959 1029 1078 1122 1140 1140 1140 1135 1079 1003 1003 996 962 909 835 783 755 708 692 692 692 711 753 776 787 818 825 854 901 969 1034 1079 1091 1123 1123 1110 1044 965 911 879 866 866 874 906 918 918 865 748 671 614 582 570 570 570 600
-152: 648 648 648 654 713 755 786 808 818 900 920 976 1074 1112 1167 1190 1219 1200 1168 1094 1027 960 917 915 894 872 872 872 872 793 686 621 565 565 561 561 561 587 624 649 676 703 706 749 817 886 938 1011 1097 1097 1118 1127 1151 1151 1130 1063 1037 937 933 892 855 785 714 684 648 648 648 654 713 755 786 808 818 900 920 976 1074 1112 1167 1191 1219 1200 1168 1094 1027 960 917 915 894 872 872 872 872 793 686 621 565 565 561 561 561 587
-144: 609 609 616 659 722 759 775 818 837 909 1001 1069 1158 1204 1235 1275 1292 1284 1209 1154 1082 1019 978 929 899 888 857 857 857 746 646 582 537 537 537 537 537 567 632 666 679 700 739 777 836 915 973 1069 1143 1143 1143 1143 1143 1143 1105 1091 1055 966 857 842 809 734 642 615 609 609 616 659 722 759 775 818 837 908 1001 1069 1158 1204 1235 1275 1292 1284 1209 1154 1082 1019 978 929 899 888 857 857 857 746 646 582 537 537 537 537 537 567
-136: 588 588 588 625 680 723 806 862 893 975 1058 1129 1221 1259 1308 1317 1347 1330 1264 1196 1132 1061 990 931 892 869 859 817 801 692 658 583 528 528 528 533 533 607 655 661 684 694 735 818 866 935 1030 1086 1166 1166 1166 1146 1146 1127 1105 1072 1053 952 839 753 723 645 593 591 588 588 588 625 680 723 806 862 893 975 1058 1129 1221 1259 1308 1317 1347 1330 1264 1196 1132 1061 990 931 892 869 859 817 801 692 658 583 528 528 528 533 533 607
-128: 554 554 557 607 650 729 815 868 926 1019 1093 1168 1263 1321 1360 1379 1379 1357 1301 1242 1166 1070 984 915 866 865 844 813 762 716 692 607 543 530 530 530 561 617 654 670 670 690 733 802 874 971 1062 1120 1175 1180 1180 1175 1131 1115 1115 1066 1031 928 805 708 632 604 568 554 554 554 557 607 650 729 815 868 926 1019 1093 1168 1263 1321 1360 1379 1379 1357 1301 1242 1166 1070 984 915 866 865 844 813 762 716 692 607 543 530 530 530 561 617
-120: 554 554 554 582 638 719 802 878 948 1038 1119 1188 1256 1279 1328 1337 1343 1343 1289 1221 1165 1045 954 895 830 830 820 798 744 710 684 610 550 533 528 528 561 615 661 667 674 699 750 809 901 925 1019 1075 1145 1145 1145 1121 1111 1063 1058 1014 978 878 752 665 573 573 554 554 554 554 554 582 638 719 802 878 948 1038 1119 1188 1256 1279 1328 1337 1343 1343 1289 1221 1165 1045 954 895 830 830 820 798 744 710 684 610 550 533 528 528 561 615
-112: 543 543 543 583 651 721 811 880 960 1038 1137 1206 1256 1273 1279 1315 1331 1328 1254 1208 1141 1031 940 865 809 809 809 758 703 668 653 584 534 517 517 527 569 616 652 656 666 700 754 848 922 951 960 1043 1106 1106 1088 1068 1068 1031 973 959 924 829 715 613 530 530 530 531 543 543 543 583 651 721 811 880 960 1038 1137 1206 1256 1273 1279 1315 1331 1328 1254 1208 1141 1031 940 865 809 809 809 758 703 668 653 584 534 517 517 527 569 616
-104: 529 529 552 624 681 761 815 869 946 1031 1096 1195 1239 1268 1282 1282 1284 1269 1232 1156 1090 981 898 857 812 812 812 761 700 674 623 570 529 512 510 514 576 618 635 652 666 699 760 845 928 947 979 979 1046 1046 1046 1029 1019 991 947 864 839 735 647 602 510 510 510 510 529 529 552 624 681 761 815 869 946 1031 1096 1195 1239 1268 1282 1282 1284 1269 1232 1156 1090 981 898 857 812 812 812 761 700 674 623 570 529 512 510 514 576 618
-96: 501 528 578 646 733 796 841 887 949 1016 1077 1169 1239 1265 1269 1269 1262 1234 1187 1121 1035 945 875 822 793 793 793 765 712 662 610 567 503 499 499 508 567 594 639 663 666 703 765 838 915 959 982 984 984 984 984 984 984 955 899 826 732 646 581 535 506 494 494 494 501 528 578 646 733 796 841 887 949 1016 1077 1169 1239 1265 1269 1269 1262 1234 1187 1121 1035 945 875 822 793 793 793 765 712 662 610 567 503 499 499 508 567 594
-88: 504 547 585 663 738 814 871 915 975 1062 1142 1203 1256 1292 1308 1308 1292 1182 1145 1069 975 902 821 800 771 768 768 738 703 655 609 555 516 503 503 507 560 598 652 667 683 687 734 792 851 910 957 957 957 957 955 954 935 875 832 729 647 639 578 527 469 469 469 469 504 547 585 663 738 814 871 915 975 1062 1142 1203 1256 1292 1308 1308 1292 1182 1145 1069 975 902 821 800 771 768 768 738 703 655 609 555 516 503 503 507 560 598
-80: 528 561 614 671 738 824 890 961 1022 1112 1190 1225 1280 1299 1328 1328 1303 1202 1082 978 894 851 788 776 760 740 740 729 698 645 586 557 548 526 523 526 577 619 652 667 683 696 696 739 808 857 914 919 919 919 898 890 862 813 742 666 581 562 562 497 450 450 450 478 528 561 614 671 738 824 890 961 1022 1112 1190 1225 1280 1299 1328 1328 1303 1202 1082 978 894 851 788 776 760 740 740 729 698 645 586 557 548 526 523 526 577 619
-72: 561 593 635 700 769 838 917 967 1032 1136 1229 1282 1328 1342 1342 1333 1283 1183 1079 943 849 815 795 768 755 725 697 697 671 624 590 590 575 575 575 575 577 596 626 635 644 667 683 736 783 836 871 871 871 865 843 813 777 720 665 618 554 526 506 506 453 453 454 515 561 593 635 700 769 838 917 967 1032 1136 1229 1282 1328 1342 1342 1333 1283 1183 1079 943 849 815 795 768 755 725 697 697 671 624 590 590 575 575 575 575 577 596
-64: 597 629 680 735 810 868 928 997 1066 1170 1253 1316 1360 1360 1360 1306 1262 1170 1067 953 820 792 785 765 725 687 670 670 661 642 610 610 610 609 609 609 609 609 609 628 628 636 666 714 783 807 813 813 813 813 804 757 705 627 568 547 510 490 474 467 459 459 483 550 597 629 680 735 804 870 940 1006 1080 1165 1241 1299 1336 1346 1326 1295 1242 1159 1060 937 820 792 785 765 725 687 670 670 661 642 610 610 610 609 609 609 609 609
-56: 662 709 749 794 851 910 959 1029 1115 1209 1303 1356 1356 1345 1308 1260 1220 1145 1047 924 804 754 737 707 671 638 625 625 607 607 599 599 597 578 578 578 578 578 599 623 639 673 692 750 791 792 799 799 799 799 778 728 655 609 541 529 514 483 477 472 472 500 538 596 662 709 749 794 840 873 939 1007 1110 1189 1254 1305 1329 1322 1294 1261 1208 1131 1031 914 804 754 737 707 671 638 625 625 607 607 599 599 597 578 578 578 578 578
-48: 703 751 796 823 869 928 1007 1065 1142 1226 1329 1329 1329 1306 1269 1236 1184 1107 1010 883 770 715 672 646 640 598 576 575 566 559 559 559 559 555 555 555 555 555 609 628 667 691 735 753 777 777 780 780 780 780 774 703 628 573 537 533 501 465 467 468 478 508 571 647 703 751 796 823 857 879 931 1024 1129 1202 1260 1300 1320 1308 1277 1233 1179 1100 998 879 770 715 672 646 640 598 576 575 566 559 559 559 559 555 555 555 555 555
-40: 721 768 784 815 864 926 1022 1132 1200 1293 1345 1345 1345 1321 1270 1208 1166 1079 978 836 706 651 605 599 599 570 538 522 522 521 521 505 490 490 490 520 526 569 617 657 694 721 721 755 776 777 782 782 782 782 782 703 623 578 526 484 472 462 461 465 471 507 555 655 721 768 784 815 845 874 913 982 1130 1200 1250 1294 1320 1304 1264 1217 1150 1066 956 831 706 651 605 599 599 570 538 522 522 521 521 505 490 490 490 520 526 569
-32: 722 748 755 793 843 953 1059 1159 1280 1322 1343 1344 1344 1320 1264 1204 1125 1035 926 782 646 590 555 539 539 537 510 489 487 487 487 458 435 435 452 508 553 595 649 699 729 729 729 760 798 812 812 812 812 812 780 718 635 573 531 474 464 457 460 461 467 495 546 644 722 748 755 793 850 858 915 991 1117 1174 1225 1272 1298 1283 1260 1205 1131 1034 916 786 646 590 555 539 539 537 510 489 487 487 487 458 435 435 452 508 553 595
-24: 711 741 758 803 832 977 1088 1216 1336 1354 1384 1384 1388 1371 1289 1219 1136 1011 892 752 621 593 547 541 531 517 505 482 482 465 465 419 412 439 479 529 582 658 706 747 798 821 821 870 905 905 905 905 873 825 793 722 692 636 582 525 495 479 466 460 465 488 541 637 711 737 754 799 836 865 909 986 1082 1135 1174 1224 1250 1285 1274 1217 1132 1023 893 760 621 593 547 541 531 517 505 482 482 465 465 419 412 439 479 529 582 658
-16: 713 736 779 800 840 974 1129 1261 1370 1397 1404 1425 1428 1425 1334 1252 1168 1034 880 739 618 580 561 522 501 496 496 487 478 458 425 406 404 420 523 559 615 708 781 842 884 903 931 976 1001 1001 1001 973 885 828 790 770 730 685 619 576 534 508 478 469 467 493 529 631 713 732 771 792 857 876 915 976 1043 1083 1126 1181 1248 1270 1280 1226 1137 1013 884 755 618 580 561 522 501 496 496 487 478 458 425 406 404 420 523 559 615 708
-8: 688 701 750 839 869 1020 1171 1267 1389 1404 1441 1441 1449 1422 1322 1240 1157 1014 892 757 645 597 538 513 483 482 482 482 482 457 427 427 418 444 547 630 677 780 836 917 987 1011 1030 1040 1054 1054 1054 987 897 849 797 775 745 690 646 604 561 525 490 477 473 490 519 596 688 697 742 827 863 870 919 965 1006 1048 1095 1167 1224 1278 1273 1215 1123 1010 887 763 645 597 538 513 483 482 482 482 482 457 427 427 418 444 547 630 677 780
0: 642 682 741 820 919 1066 1193 1299 1385 1433 1459 1465 1465 1397 1295 1204 1126 1013 896 765 654 583 535 520 485 485 485 485 477 440 424 424 424 478 592 665 758 829 881 966 1071 1116 1140 1144 1144 1144 1100 1024 928 851 795 777 740 695 652 600 567 535 489 477 471 473 512 576 638 685 747 826 869 900 933 959 996 1034 1107 1172 1222 1264 1252 1198 1109 1001 884 767 654 583 535 520 485 485 485 485 477 440 424 424 424 478 592 665 758 829
8: 610 678 728 818 944 1070 1206 1303 1419 1435 1473 1473 1473 1396 1303 1220 1133 993 888 767 664 621 569 539 514 514 514 514 511 511 489 489 489 529 647 728 845 939 999 1078 1154 1188 1222 1222 1222 1177 1130 1045 963 872 805 777 680 633 602 560 551 502 461 461 454 458 502 560 617 668 751 843 886 908 919 946 974 1028 1088 1151 1251 1268 1249 1187 1097 988 875 768 664 621 569 539 514 514 514 514 511 511 489 489 489 529 647 728 845 939
16: 596 655 734 838 962 1090 1199 1325 1432 1459 1465 1481 1481 1420 1294 1217 1121 997 862 762 683 636 609 594 561 561 561 561 561 559 559 557 557 604 687 790 913 1016 1098 1186 1255 1279 1284 1286 1286 1245 1142 1070 979 897 836 728 641 578 534 534 516 475 454 428 416 434 491 552 606 666 759 855 898 900 912 932 969 1030 1099 1179 1268 1277 1244 1174 1077 967 863 767 683 636 609 594 561 561 561 561 561 559 559 557 557 604 687 790 913 1016
24: 602 671 725 840 954 1072 1203 1309 1425 1442 1482 1483 1488 1425 1295 1175 1069 939 826 752 683 646 623 623 599 599 599 599 586 586 586 596 608 685 750 859 972 1075 1176 1238 1316 1331 1350 1350 1350 1288 1190 1082 985 914 833 719 621 568 509 469 459 408 379 371 366 411 485 550 611 667 767 863 895 907 903 934 984 1051 1114 1201 1289 1281 1235 1153 1051 945 844 756 683 646 623 623 599 599 599 599 586 586 586 596 608 685 750 859 972 1075
32: 625 669 733 823 922 1062 1183 1300 1395 1446 1476 1487 1487 1420 1292 1174 1039 918 813 730 667 647 622 622 620 620 620 620 620 620 620 631 692 752 831 929 1049 1150 1231 1283 1355 1385 1395 1395 1395 1328 1221 1108 1015 925 855 750 625 557 508 445 386 338 309 312 329 395 480 551 613 672 760 853 902 898 905 948 1023 1088 1132 1221 1276 1260 1216 1124 1021 913 816 729 667 647 622 622 620 620 620 620 620 620 620 631 692 752 831 929 1049 1150
40: 621 674 729 823 897 1015 1146 1273 1405 1405 1439 1439 1439 1355 1228 1118 994 892 760 685 586 575 553 553 553 553 575 575 590 618 628 680 715 787 856 985 1095 1191 1282 1344 1440 1440 1456 1456 1443 1333 1236 1132 1025 927 848 733 636 527 478 417 346 325 286 290 316 386 468 546 612 670 756 852 889 922 932 991 1073 1144 1213 1240 1267 1235 1186 1087 980 873 771 679 586 575 553 553 553 553 575 575 590 618 628 680 715 787 856 985 1095 1191
48: 612 666 740 805 889 998 1126 1249 1392 1395 1395 1395 1395 1313 1181 1052 933 830 728 619 530 509 508 508 508 529 562 575 585 622 642 679 715 796 898 997 1117 1223 1308 1414 1494 1503 1503 1503 1493 1376 1274 1155 1050 927 825 737 629 520 430 364 318 293 288 284 298 365 452 535 603 669 754 852 924 947 1001 1061 1133 1204 1232 1254 1284 1227 1147 1041 930 820 722 628 530 509 508 508 508 529 562 575 585 622 642 679 715 796 898 997 1117 1223
56: 598 661 737 828 902 1021 1134 1220 1346 1352 1365 1365 1365 1253 1126 1001 878 758 653 592 493 481 481 481 498 504 530 537 555 591 597 639 690 787 883 1029 1146 1255 1360 1446 1535 1543 1549 1549 1549 1443 1330 1185 1072 939 841 700 602 483 378 312 268 240 235 235 263 338 431 518 595 666 764 852 940 974 1068 1140 1199 1247 1255 1262 1264 1191 1101 988 871 763 667 579 493 481 481 481 498 504 530 537 555 591 597 639 690 787 883 1029 1146 1255
64: 596 664 751 853 933 1037 1158 1241 1304 1327 1331 1331 1331 1190 1053 938 804 692 601 530 478 478 478 478 478 481 481 487 517 542 549 591 654 780 887 1023 1180 1286 1391 1487 1552 1576 1576 1576 1576 1482 1367 1211 1077 967 857 717 557 442 346 271 215 199 199 199 202 292 403 510 596 664 751 853 933 1037 1125 1188 1263 1282 1281 1272 1265 1173 1053 938 804 692 601 530 478 478 478 478 478 481 481 487 517 542 549 591 654 780 887 1023 1180 1286
72: 598 686 772 867 980 997 1110 1184 1276 1276 1281 1281 1265 1166 1019 916 791 681 580 518 502 502 502 502 502 502 502 502 510 545 553 606 689 832 949 1075 1218 1261 1367 1453 1537 1549 1549 1549 1549 1493 1349 1218 1089 964 855 704 532 477 371 305 219 219 219 219 219 290 400 498 598 686 772 867 980 1040 1131 1190 1249 1262 1261 1245 1215 1122 1019 916 791 681 580 518 502 502 502 502 502 502 502 502 510 545 553 606 689 832 949 1075 1218 1261
80: 594 687 800 914 1010 1038 1045 1149 1231 1233 1233 1233 1161 1080 1003 890 776 665 576 539 521 521 521 521 520 520 520 520 520 535 582 646 730 871 992 1145 1279 1313 1326 1433 1519 1524 1524 1524 1524 1465 1348 1233 1100 971 828 677 506 450 412 316 241 241 241 241 241 314 381 497 594 687 800 914 1006 1083 1145 1199 1231 1233 1233 1233 1161 1080 1003 890 776 665 576 539 521 521 521 521 520 520 520 520 520 535 582 646 730 871 992 1145 1279 1313
88: 598 696 805 945 1048 1067 1088 1088 1162 1162 1162 1153 1069 1009 936 858 745 645 595 579 565 565 565 557 557 557 539 539 539 549 576 642 736 867 1032 1173 1316 1340 1374 1374 1464 1464 1468 1468 1468 1400 1324 1207 1084 948 801 614 452 386 359 359 287 287 287 287 287 333 386 478 598 696 805 945 1042 1115 1172 1206 1217 1217 1162 1153 1069 1009 936 858 745 645 595 579 565 565 565 557 557 557 539 539 539 549 576 642 736 867 1032 1173 1316 1340
96: 599 693 796 938 1073 1104 1115 1115 1115 1115 1115 1063 991 929 848 759 690 634 597 581 581 581 581 581 571 553 553 553 553 556 593 649 725 880 1056 1206 1337 1382 1405 1410 1410 1411 1411 1411 1411 1354 1277 1157 1044 907 749 563 376 339 321 321 321 321 321 321 321 351 413 495 599 693 796 938 1063 1159 1196 1238 1225 1170 1115 1063 991 929 848 759 690 634 597 581 581 581 581 581 571 553 553 553 553 556 593 649 725 880 1056 1206 1337 1382
104: 627 761 860 998 1117 1178 1198 1198 1198 1126 1104 1042 960 885 793 714 601 586 540 533 533 533 533 533 533 533 525 525 539 546 578 645 726 880 1053 1203 1310 1377 1410 1410 1441 1441 1441 1437 1419 1316 1223 1103 991 864 698 511 343 336 309 309 309 309 309 309 353 402 470 556 627 761 860 998 1117 1189 1245 1250 1253 1181 1104 1042 960 885 793 714 601 586 540 533 533 533 533 533 533 533 525 525 539 546 578 645 726 880 1053 1203 1310 1377
112: 677 801 946 1054 1183 1234 1265 1265 1265 1199 1071 999 907 822 756 632 528 504 500 475 470 470 470 470 470 470 470 476 532 549 549 617 709 880 1052 1187 1301 1360 1397 1445 1471 1471 1424 1415 1388 1275 1181 1060 956 819 663 486 328 312 312 302 302 302 320 376 422 459 519 588 677 801 946 1054 1183 1234 1265 1265 1265 1199 1071 999 907 822 756 632 528 504 500 475 470 470 470 470 470 470 470 476 532 549 549 617 709 880 1052 1187 1301 1360
120: 744 877 991 1146 1285 1326 1327 1327 1327 1235 1137 1000 908 823 689 594 480 465 432 432 423 423 423 423 423 423 424 446 493 493 535 629 711 883 1069 1194 1313 1360 1419 1441 1478 1478 1453 1371 1341 1238 1137 1018 909 757 617 505 339 331 322 322 320 320 341 395 445 494 573 671 744 877 991 1146 1285 1326 1327 1327 1327 1235 1137 1000 908 823 689 594 480 465 432 432 423 423 423 423 423 423 424 446 493 493 535 629 711 883 1069 1194 1313 1360
128: 836 940 1064 1218 1373 1384 1384 1384 1374 1287 1179 1051 903 759 634 531 445 401 377 372 372 372 372 372 372 389 407 427 444 487 552 635 739 906 1071 1206 1322 1384 1428 1459 1470 1470 1458 1365 1291 1209 1106 977 868 729 586 466 361 342 342 335 335 335 347 405 454 529 624 739 836 940 1064 1218 1373 1384 1384 1384 1374 1287 1179 1051 903 759 634 531 445 401 377 372 372 372 372 372 372 389 407 427 444 487 552 635 739 906 1071 1206 1322 1384
136: 904 1013 1140 1300 1419 1419 1419 1405 1368 1267 1170 1032 853 749 615 519 420 392 356 356 345 345 345 345 345 352 392 393 441 560 613 707 801 978 1144 1273 1381 1381 1433 1454 1490 1490 1464 1364 1269 1186 1088 974 867 755 615 514 439 438 438 438 438 434 434 446 452 567 671 777 904 1013 1140 1300 1419 1419 1419 1405 1368 1267 1170 1032 853 749 615 519 420 392 356 356 345 345 345 345 345 352 392 393 441 560 613 707 801 978 1144 1273 1381 1381
144: 972 1096 1208 1338 1448 1448 1413 1386 1338 1229 1138 990 823 707 611 487 383 358 354 327 318 318 318 318 318 320 365 403 461 571 699 769 859 1028 1207 1324 1421 1431 1431 1467 1494 1494 1448 1358 1248 1156 1058 959 869 755 661 589 534 523 523 523 523 520 520 520 520 576 701 846 972 1096 1208 1338 1448 1448 1413 1386 1338 1229 1138 990 823 707 611 487 383 358 354 327 318 318 318 318 318 320 365 403 461 571 699 769 859 1028 1207 1324 1421 1431
152: 1011 1129 1254 1337 1436 1436 1431 1365 1307 1208 1105 942 764 660 558 495 381 365 329 329 314 314 314 314 314 319 385 454 506 619 719 857 952 1112 1237 1335 1440 1442 1462 1462 1478 1478 1435 1337 1229 1122 1022 963 881 784 708 659 607 586 576 576 576 572 551 551 551 610 735 876 1011 1129 1254 1337 1436 1436 1431 1365 1307 1208 1105 942 764 660 558 495 381 365 329 329 314 314 314 314 314 319 385 454 506 619 719 857 952 1112 1237 1335 1440 1442
160: 1032 1165 1279 1373 1446 1446 1437 1376 1296 1183 1051 898 726 614 521 449 396 348 321 314 314 314 314 314 314 348 426 504 563 651 759 888 1038 1169 1281 1373 1445 1475 1484 1484 1484 1471 1401 1313 1205 1095 1005 936 887 827 747 713 659 633 606 606 606 602 583 583 583 654 789 921 1032 1165 1279 1373 1446 1446 1437 1376 1296 1183 1051 898 725 614 521 449 396 348 321 314 314 314 314 314 314 348 426 504 563 651 759 888 1038 1169 1281 1373 1445 1475
168: 1093 1105 1229 1312 1416 1416 1396 1325 1284 1142 1020 857 677 572 470 407 324 324 304 304 304 304 304 304 371 402 449 538 616 720 817 976 1108 1124 1246 1328 1429 1429 1449 1449 1449 1440 1382 1284 1169 1083 983 924 894 839 769 745 698 688 643 643 643 643 630 630 630 688 813 955 1093 1105 1229 1312 1416 1416 1396 1325 1284 1142 1020 857 677 572 470 407 324 324 304 304 304 304 304 304 371 402 449 538 616 720 817 976 1108 1124 1246 1328 1429 1429
176: 1136 1159 1162 1276 1370 1370 1331 1299 1248 1116 965 814 643 530 434 342 268 268 268 268 268 286 292 367 432 475 496 574 653 767 901 1041 1162 1187 1194 1305 1398 1407 1407 1423 1413 1388 1335 1247 1150 1053 977 949 918 852 807 769 752 725 693 676 676 676 676 676 676 732 862 989 1136 1159 1162 1276 1370 1370 1331 1299 1248 1116 965 814 643 530 434 342 268 268 268 268 268 286 292 367 432 475 496 574 653 767 901 1041 1162 1187 1194 1305 1398 1407
184: 1174 1186 1211 1211 1301 1301 1297 1235 1193 1052 930 769 600 484 380 318 234 234 234 234 234 263 363 424 495 527 571 629 708 818 948 1064 1194 1210 1246 1246 1345 1345 1381 1381 1376 1358 1296 1206 1117 1029 1000 973 929 868 812 796 789 760 735 735 735 735 735 735 735 806 945 1034 1174 1186 1211 1211 1301 1301 1297 1235 1193 1052 930 769 600 484 380 318 234 234 234 234 234 263 363 424 495 527 571 629 708 818 948 1064 1194 1210 1246 1246 1345 1345
192: 1191 1226 1240 1240 1240 1240 1240 1192 1120 1008 877 726 554 441 348 275 221 217 217 217 217 323 414 475 535 569 623 673 742 869 1014 1120 1205 1251 1278 1284 1284 1316 1343 1350 1352 1320 1273 1166 1078 1045 1019 985 950 885 839 812 807 806 784 784 784 784 784 784 784 900 1022 1108 1191 1226 1240 1240 1240 1240 1240 1192 1120 1008 877 726 554 441 348 275 221 217 217 217 217 323 414 475 535 569 623 673 742 869 1014 1120 1205 1251 1278 1284 1284 1316
200: 1263 1268 1293 1293 1293 1263 1241 1180 1138 957 835 674 502 429 326 262 179 179 179 179 235 325 426 486 568 605 649 697 797 937 1073 1168 1256 1300 1336 1336 1340 1313 1331 1331 1319 1262 1228 1130 1083 1015 985 934 895 864 817 792 792 792 792 792 792 794 797 811 877 948 1073 1158 1263 1268 1293 1293 1293 1263 1241 1180 1138 957 835 674 502 429 326 262 179 179 179 179 235 325 426 486 568 605 649 697 797 937 1073 1168 1256 1300 1336 1336 1340 1331
208: 1316 1332 1332 1349 1351 1335 1218 1186 1135 955 772 619 451 377 322 229 155 155 155 164 239 340 420 511 582 629 656 756 874 1002 1112 1204 1286 1341 1375 1394 1394 1368 1296 1303 1295 1234 1161 1109 1076 1014 932 887 824 812 796 796 796 796 796 805 815 834 834 909 965 1045 1107 1221 1316 1332 1332 1349 1341 1298 1218 1186 1135 955 772 619 451 377 322 229 155 155 155 164 239 340 420 511 582 629 656 756 874 1002 1112 1204 1286 1341 1375 1394 1394 1394
216: 1348 1352 1385 1385 1389 1369 1282 1155 1114 932 737 591 430 367 282 237 154 154 154 154 220 302 410 493 574 611 666 782 911 1029 1168 1251 1332 1377 1377 1415 1423 1392 1362 1267 1240 1174 1155 1079 1035 963 900 809 776 754 754 754 754 754 789 802 812 833 880 963 1029 1100 1191 1243 1348 1352 1385 1385 1381 1345 1282 1155 1114 932 737 591 430 367 282 237 154 154 154 154 221 302 410 493 574 611 666 782 911 1029 1168 1251 1332 1377 1377 1415 1423 1420
224: 1363 1406 1428 1431 1431 1417 1321 1204 1067 902 717 561 425 331 258 202 169 164 164 164 186 284 392 472 551 617 701 806 932 1080 1207 1315 1403 1403 1403 1420 1438 1408 1381 1282 1203 1150 1126 1065 1010 933 843 762 703 703 703 703 703 755 799 818 818 854 911 1005 1079 1180 1261 1323 1363 1406 1428 1431 1431 1417 1321 1204 1067 902 717 561 425 331 258 202 169 164 164 164 186 284 392 472 551 617 701 806 932 1080 1207 1315 1403 1403 1403 1420 1438 1438
232: 1397 1397 1397 1397 1397 1367 1280 1154 1016 881 706 564 424 335 250 206 176 176 176 187 212 319 416 495 594 691 767 881 994 1150 1288 1386 1419 1419 1419 1424 1428 1377 1350 1241 1145 1060 1025 967 929 852 768 680 640 640 640 671 709 738 783 783 787 865 911 996 1095 1189 1281 1332 1397 1397 1397 1397 1397 1367 1280 1154 1016 881 706 564 424 335 250 206 176 176 176 187 212 319 416 495 594 691 767 881 994 1150 1288 1386 1419 1419 1419 1424 1428 1421
240: 1413 1413 1406 1406 1406 1325 1217 1091 943 817 710 556 423 338 260 221 201 201 211 226 260 371 463 553 661 747 854 956 1078 1225 1352 1389 1418 1418 1418 1418 1418 1355 1298 1205 1092 1007 902 874 826 759 672 608 565 565 631 675 699 739 758 780 781 848 935 1005 1094 1191 1283 1358 1413 1413 1406 1406 1406 1325 1217 1091 943 817 710 556 423 338 260 221 201 201 211 226 260 371 463 553 661 747 854 956 1078 1225 1352 1389 1418 1418 1418 1418 1418 1393
248: 1404 1404 1404 1359 1352 1266 1148 992 835 719 623 566 423 356 279 257 241 241 245 299 329 425 489 593 693 797 905 1031 1163 1280 1321 1358 1392 1392 1392 1392 1392 1320 1217 1135 1031 936 821 730 705 631 600 584 537 537 576 624 660 708 731 771 782 858 946 1020 1120 1214 1296 1338 1404 1404 1404 1359 1352 1266 1148 992 835 719 623 566 423 356 279 257 242 242 245 299 329 425 489 594 693 797 905 1031 1163 1280 1321 1358 1392 1392 1392 1392 1392 1320
256: 1374 1374 1374 1363 1295 1181 1061 910 747 641 555 488 442 370 318 287 274 274 300 357 406 464 534 629 743 864 975 1092 1228 1274 1300 1311 1345 1361 1361 1361 1361 1242 1118 1027 951 836 720 636 570 560 531 514 514 514 541 578 636 666 718 769 802 879 977 1041 1125 1218 1289 1342 1374 1374 1374 1363 1295 1181 1061 910 747 641 555 488 442 370 318 287 274 274 300 357 406 464 534 629 743 864 975 1092 1228 1274 1300 1311 1345 1361 1361 1361 1361 1242
264: 1318 1318 1318 1273 1200 1109 992 835 698 625 534 492 458 426 365 342 333 333 361 409 460 541 626 728 815 897 1009 1119 1183 1198 1219 1256 1286 1286 1286 1286 1263 1160 1030 947 840 731 616 541 484 484 484 484 484 518 573 613 647 692 733 791 844 916 1008 1078 1124 1130 1213 1255 1318 1318 1318 1273 1200 1109 992 835 698 625 534 492 458 426 365 342 333 333 361 409 460 541 626 728 815 897 1009 1119 1183 1198 1219 1256 1286 1286 1286 1286 1263 1160
272: 1242 1242 1230 1187 1124 1023 941 794 667 585 522 499 455 432 429 410 410 410 426 484 534 627 698 793 867 958 1030 1083 1120 1145 1148 1187 1207 1207 1207 1207 1184 1063 962 851 720 615 543 483 418 418 466 466 466 515 611 656 680 715 770 808 866 950 1036 1091 1126 1132 1132 1188 1242 1242 1230 1187 1124 1023 941 794 667 585 522 499 455 432 429 410 410 410 426 484 534 627 698 793 867 958 1030 1083 1120 1145 1148 1187 1207 1207 1207 1207 1184 1063
280: 1144 1144 1144 1107 1050 942 867 795 659 585 533 496 443 429 422 422 422 440 479 539 595 694 762 815 899 979 1004 1006 1042 1065 1091 1091 1092 1095 1109 1109 1109 996 910 776 635 540 487 436 372 372 403 479 479 558 625 687 726 751 789 867 934 1010 1050 1081 1110 1120 1122 1122 1144 1144 1144 1107 1050 942 867 795 659 585 533 496 443 429 422 422 422 440 479 539 595 694 762 815 899 979 1004 1006 1042 1065 1091 1091 1092 1095 1109 1109 1109 997
288: 1089 1080 1054 1016 965 901 815 732 670 619 567 519 453 433 433 433 436 464 511 579 667 745 802 866 910 941 960 960 960 975 1010 1010 1010 1012 1028 1032 1010 930 832 712 573 496 438 403 348 348 358 433 510 588 646 708 749 778 826 914 982 1018 1042 1073 1102 1102 1104 1104 1089 1080 1054 1016 965 901 815 732 670 619 567 519 453 433 433 433 436 464 511 579 667 745 802 866 910 941 960 960 960 975 1010 1010 1010 1012 1018 1018 1018 925
296: 998 981 979 941 941 876 801 729 715 687 634 557 526 507 499 499 499 536 573 655 729 749 797 850 852 901 926 926 943 949 973 973 973 973 986 988 945 866 776 665 537 532 464 420 363 363 393 487 579 642 690 742 775 824 881 949 963 1006 1039 1076 1076 1076 1076 1066 998 981 979 941 941 876 801 729 715 687 634 557 526 507 499 499 499 536 573 655 729 749 797 850 852 901 926 926 943 949 973 973 973 973 973 973 971 875
304: 924 897 891 891 891 846 763 759 735 716 677 636 614 586 579 579 579 606 659 727 774 785 816 816 816 853 916 931 950 966 966 966 966 966 972 954 907 821 743 648 543 523 502 441 395 395 452 571 671 725 758 793 824 863 921 955 969 1003 1055 1070 1070 1070 1062 983 924 897 891 891 891 846 763 759 735 716 677 636 615 586 579 579 579 606 659 727 774 785 816 816 816 853 916 931 950 966 966 966 966 966 966 957 925 819
312: 873 857 827 827 827 779 779 779 766 752 708 699 688 650 650 650 661 727 753 753 777 798 798 798 798 841 887 962 966 993 993 997 987 989 964 944 925 840 737 643 554 519 490 490 468 468 527 641 764 807 827 851 884 931 974 988 992 1035 1068 1070 1070 1070 991 941 873 857 827 827 827 779 779 779 766 752 708 699 688 650 650 650 661 727 753 753 777 798 798 798 798 841 887 962 966 991 991 991 983 975 975 929 908 792
320: 842 822 781 769 769 769 772 772 772 772 759 759 741 733 733 733 775 811 827 827 827 819 806 806 806 842 887 942 981 991 995 978 976 957 945 936 938 829 723 635 542 507 493 493 493 532 613 714 836 865 876 909 923 974 1018 1018 1033 1061 1088 1088 1088 1038 941 896 842 822 781 769 769 769 772 772 772 772 759 759 741 733 733 733 775 811 827 827 827 819 806 806 806 842 878 949 1002 1015 1015 1015 988 980 969 924 870 758
328: 808 778 732 726 726 726 747 754 788 788 772 749 749 772 774 827 872 872 881 881 851 824 799 799 799 824 881 933 969 974 944 916 892 874 842 868 841 804 726 661 599 550 527 527 552 624 712 808 899 941 960 964 981 981 1013 1020 1048 1055 1084 1084 1068 980 891 848 808 778 732 726 726 726 747 754 788 788 772 749 749 772 774 827 872 872 881 881 851 824 799 799 799 824 870 938 995 970 970 936 894 860 858 808 787 787
336: 763 721 699 699 699 699 734 756 796 796 774 774 792 829 870 896 942 944 944 908 865 832 819 806 806 814 875 918 952 930 879 836 803 777 750 749 729 729 714 684 660 611 585 585 618 716 794 895 976 1008 1020 1025 1050 1050 1026 1026 1036 1054 1054 1054 1007 928 870 806 763 721 699 699 699 699 734 756 795 795 774 774 792 829 870 896 942 944 944 908 865 832 819 806 806 814 875 940 985 960 870 839 788 752 735 730 729 729
344: 725 693 686 686 686 733 758 787 813 813 813 840 874 915 965 987 1023 1035 1029 957 904 882 839 835 832 851 885 910 920 878 817 759 720 695 672 666 642 644 672 672 671 653 649 649 707 794 862 921 993 1035 1055 1089 1084 1086 1063 1024 1024 1024 1024 1012 947 880 835 788 725 693 686 686 686 733 758 787 813 813 813 840 874 915 965 987 1023 1035 1029 957 904 882 839 835 832 851 901 904 941 926 819 734 691 665 642 642 642 644
352: 708 692 692 692 711 753 776 787 818 825 854 901 969 1034 1079 1091 1123 1123 1110 1044 965 911 879 866 867 874 887 892 899 841 760 691 674 659 646 637 624 629 633 659 682 682 688 721 775 852 910 959 1029 1078 1096 1107 1110 1107 1105 1049 1003 1003 996 962 909 835 783 755 708 692 692 692 711 753 776 787 818 825 854 901 969 1034 1079 1091 1123 1123 1110 1044 965 911 879 866 866 874 906 918 918 865 748 671 614 582 570 570 570 600
360: 648 648 648 654 713 755 786 808 818 900 920 976 1074 1112 1167 1190 1219 1200 1168 1094 1027 960 917 915 888 881 874 870 855 782 711 643 636 624 618 613 606 618 624 649 676 703 706 749 817 886 938 1011 1097 1097 1114 1123 1122 1113 1102 1060 1037 937 933 892 855 785 714 684 648 648 648 654 713 755 786 808 818 900 920 976 1074 1112 1167 1191 1219 1200 1168 1094 1027 960 917 915 894 872 872 872 872 793 686 621 565 565 561 561 561 587
368: 609 609 616 659 722 759 775 818 837 909 1001 1069 1158 1204 1235 1275 1292 1284 1209 1154 1082 1019 978 929 899 888 857 857 804 744 668 605 602 591 587 590 601 618 632 666 679 700 739 777 836 915 973 1069 1143 1143 1140 1142 1140 1124 1105 1091 1055 966 857 842 809 734 642 615 609 609 616 659 722 759 775 818 837 908 1001 1069 1158 1204 1235 1275 1292 1284 1209 1154 1082 1019 978 929 899 888 857 857 857 746 646 582 537 537 537 537 537 567
376: 588 588 588 625 680 723 806 862 893 975 1058 1129 1221 1259 1308 1317 1347 1330 1264 1196 1132 1061 990 931 892 899 889 847 783 726 666 601 588 573 565 569 591 619 655 661 684 694 735 818 866 935 1030 1086 1166 1166 1160 1154 1138 1121 1105 1072 1053 952 839 753 723 645 593 591 588 588 588 625 680 723 806 862 893 975 1058 1129 1221 1259 1308 1317 1347 1330 1264 1196 1132 1061 990 931 892 869 859 817 801 692 658 583 528 528 528 533 533 607
384: 554 554 557 607 650 729 815 868 926 1019 1093 1168 1263 1321 1360 1379 1379 1357 1301 1242 1166 1070 984 915 890 900 875 833 761 713 662 612 577 554 530 530 577 614 643 658 670 690 733 802 874 971 1062 1120 1175 1180 1180 1175 1131 1115 1115 1066 1031 928 805 708 632 604 568 554 554 554 557 607 650 729 815 868 926 1019 1093 1168 1263 1321 1360 1379 1379 1357 1301 1242 1166 1070 984 915 866 865 844 813 762 716 692 607 543 530 530 530 561 617
392: 554 554 554 582 638 719 802 878 948 1038 1119 1188 1256 1279 1328 1337 1343 1343 1289 1221 1165 1045 954 924 897 881 860 807 743 694 654 608 569 545 528 528 572 611 642 658 674 699 750 809 901 925 1019 1075 1145 1145 1145 1121 1111 1063 1058 1014 978 878 752 665 573 573 554 554 554 554 554 582 638 719 802 878 948 1038 1119 1188 1256 1279 1328 1337 1343 1343 1289 1221 1165 1045 954 895 830 830 820 798 744 710 684 610 550 533 528 528 561 615
400: 543 543 543 583 651 721 811 880 960 1038 1137 1206 1256 1273 1279 1315 1331 1328 1254 1208 1141 1031 940 894 872 865 836 791 703 668 638 599 560 541 531 531 570 609 652 656 666 700 754 848 922 951 960 1043 1106 1106 1088 1068 1068 1031 973 959 924 829 715 613 530 530 530 531 543 543 543 583 651 721 811 880 960 1038 1137 1206 1256 1273 1279 1315 1331 1328 1254 1208 1141 1031 940 865 809 809 809 758 703 668 653 584 534 517 517 527 569 616
408: 529 529 552 624 681 761 815 869 946 1031 1096 1195 1239 1268 1282 1282 1284 1269 1232 1156 1090 981 898 886 853 836 811 767 700 674 631 591 553 537 528 532 568 601 635 652 666 699 760 845 928 947 979 979 1046 1046 1046 1029 1019 991 947 864 839 735 647 602 510 510 510 510 529 529 552 624 681 761 815 869 946 1031 1096 1195 1239 1268 1282 1282 1284 1269 1232 1156 1090 981 898 857 812 812 812 761 700 674 623 570 529 512 510 514 576 618
416: 501 528 578 646 733 796 841 887 949 1016 1077 1169 1239 1265 1269 1269 1262 1234 1187 1121 1035 945 875 822 793 793 793 765 712 662 621 582 541 527 527 530 567 594 639 663 666 703 765 838 915 959 982 984 984 984 984 984 984 955 899 826 732 646 581 535 506 494 494 494 501 528 578 646 733 796 841 887 949 1016 1077 1169 1239 1265 1269 1269 1262 1234 1187 1121 1035 945 875 822 793 793 793 765 712 662 610 567 503 499 499 508 567 594
424: 504 547 585 663 738 814 871 915 975 1062 1142 1203 1256 1292 1308 1308 1292 1182 1145 1069 975 902 821 800 771 768 768 738 703 655 610 576 544 512 513 530 560 598 652 667 683 687 734 792 851 910 957 957 957 957 955 954 935 875 832 729 647 639 578 527 469 469 469 469 504 547 585 663 738 814 871 915 975 1062 1142 1203 1256 1292 1308 1308 1292 1182 1145 1069 975 902 821 800 771 768 768 738 703 655 609 555 516 503 503 507 560 598
432: 528 561 614 671 738 824 890 961 1022 1112 1190 1225 1280 1299 1328 1328 1303 1202 1082 978 894 851 788 776 760 740 740 729 698 645 586 570 558 547 545 557 578 606 652 667 683 696 696 739 808 857 914 919 919 919 898 890 862 813 742 666 581 562 562 497 450 450 450 478 528 561 614 671 738 824 890 961 1022 1112 1190 1225 1280 1299 1328 1328 1303 1202 1082 978 894 851 788 776 760 740 740 729 698 645 586 557 548 526 523 526 577 619
440: 561 593 635 700 769 838 917 967 1032 1136 1229 1282 1328 1342 1342 1333 1283 1183 1079 943 849 815 795 768 755 725 697 697 671 624 590 590 580 573 576 580 585 602 626 635 644 667 683 736 783 836 871 871 871 865 843 813 777 720 665 618 554 526 506 506 453 453 454 515 561 593 635 700 769 838 917 967 1032 1136 1229 1282 1328 1342 1342 1333 1283 1183 1079 943 849 815 795 768 755 725 697 697 671 624 590 590 575 575 575 575 577 596
448: 597 629 680 735 810 868 928 997 1066 1170 1253 1316 1360 1360 1360 1306 1262 1170 1067 953 820 792 785 765 725 687 670 670 661 642 610 610 598 590 582 586 588 593 609 628 628 636 666 714 783 807 813 813 813 813 804 757 705 627 568 547 505 487 466 459 459 459 483 550 597 629 680 735 810 868 928 997 1066 1170 1253 1316 1360 1360 1360 1306 1262 1170 1067 953 820 792 785 765 725 687 670 670 661 642 610 610 610 609 609 609 609 609
456: 662 709 749 794 851 910 959 1029 1115 1209 1303 1356 1356 1345 1308 1260 1220 1145 1047 924 804 754 737 707 671 638 625 625 607 607 599 599 583 577 572 573 573 580 599 623 639 673 692 750 791 792 799 799 799 799 778 728 655 609 541 529 515 493 484 480 480 500 538 596 662 709 749 794 851 910 959 1029 1115 1209 1303 1356 1356 1345 1308 1260 1220 1145 1047 924 804 754 737 707 671 638 625 625 607 607 599 599 597 578 578 578 578 578
464: 703 751 796 823 869 928 1007 1065 1142 1226 1329 1329 1329 1306 1269 1236 1184 1107 1010 883 770 715 672 646 640 598 576 575 566 559 559 559 559 555 555 555 555 555 609 628 667 691 735 753 777 777 780 780 780 780 774 703 628 573 537 533 508 487 485 485 485 518 571 647 703 751 796 823 869 928 1008 1065 1142 1226 1329 1329 1329 1306 1269 1236 1184 1107 1010 883 770 715 672 646 640 598 576 575 566 559 559 559 559 555 555 555 555 555
472: 721 768 784 815 864 926 1022 1132 1200 1293 1345 1345 1345 1321 1270 1208 1166 1079 978 836 706 651 605 599 599 570 538 522 522 521 521 505 490 490 490 520 526 569 617 657 694 721 721 755 776 777 782 782 782 782 782 703 623 578 526 484 483 460 460 460 460 481 555 655 721 768 784 815 864 926 1022 1132 1200 1293 1345 1345 1345 1321 1270 1208 1166 1079 978 836 706 651 605 599 599 570 538 522 522 521 521 505 490 490 490 520 526 569
480: 722 748 755 793 843 953 1059 1159 1280 1322 1343 1344 1344 1320 1264 1204 1125 1035 926 782 646 590 555 539 539 537 510 489 487 487 487 458 435 435 452 508 553 595 649 699 729 729 729 760 798 812 812 812 812 812 780 718 635 573 531 474 435 435 435 435 435 471 546 644 722 748 755 793 843 953 1059 1159 1280 1322 1343 1344 1344 1320 1264 1204 1125 1035 926 782 646 590 555 539 539 537 510 489 487 487 487 458 435 435 452 508 553 595
488: 711 741 758 803 832 977 1088 1216 1336 1354 1384 1384 1388 1371 1289 1219 1136 1011 892 752 621 593 547 541 531 517 505 482 482 465 465 419 412 439 479 529 582 658 706 747 798 821 821 870 905 905 905 905 873 825 793 722 692 636 582 525 474 458 450 450 450 464 541 637 711 741 758 803 832 977 1088 1216 1336 1354 1384 1384 1388 1371 1289 1219 1136 1011 892 752 621 593 547 541 531 517 505 482 482 465 465 419 412 439 479 529 582 658
496: 713 736 779 800 840 974 1129 1261 1370 1397 1404 1425 1428 1425 1334 1252 1168 1034 880 739 618 580 561 522 501 496 496 487 478 458 425 406 404 420 523 559 615 708 781 842 884 903 931 976 1001 1001 1001 973 885 828 790 770 730 685 619 576 534 508 463 451 451 451 529 631 713 736 779 800 840 974 1129 1261 1370 1397 1404 1425 1428 1425 1334 1252 1168 1034 880 739 618 580 561 522 501 496 496 487 478 458 425 406 404 420 523 559 615 708
504: 688 701 750 839 869 1020 1171 1267 1389 1404 1441 1441 1449 1422 1322 1240 1157 1014 892 757 645 597 538 513 483 482 482 482 482 457 427 427 418 444 547 630 677 780 836 917 987 1011 1030 1040 1054 1054 1054 987 897 849 797 775 745 690 646 604 561 525 486 469 469 469 519 596 688 701 750 839 869 1020 1171 1267 1389 1405 1441 1441 1449 1422 1322 1240 1157 1014 892 757 645 597 538 513 483 482 482 482 482 457 427 427 418 444 547 630 677 780
512: 642 682 741 820 919 1066 1193 1299 1385 1433 1459 1465 1465 1397 1295 1204 1126 1013 896 765 654 583 535 520 485 485 485 485 477 440 424 424 424 478 592 665 758 829 881 966 1071 1116 1140 1144 1144 1144 1100 1024 928 851 795 777 740 695 652 600 567 535 489 477 477 477 491 578 642 682 741 820 919 1066 1193 1299 1385 1433 1459 1465 1465 1397 1295 1204 1126 1013 896 765 654 583 535 520 485 485 485 485 477 440 424 424 424 478 592 665 758 829
520: 610 678 728 818 944 1070 1206 1303 1419 1435 1473 1473 1473 1396 1303 1220 1133 993 888 767 664 621 569 539 514 514 514 514 511 511 489 489 489 529 647 728 845 939 999 1078 1154 1188 1222 1222 1222 1177 1130 1045 963 872 805 777 680 633 602 560 551 502 461 461 461 461 479 554 610 678 728 818 944 1070 1206 1303 1419 1435 1473 1473 1473 1396 1303 1220 1133 993 888 767 664 621 569 539 514 514 514 514 511 511 489 489 489 529 647 728 845 939
528: 596 655 734 838 962 1090 1199 1325 1432 1459 1465 1481 1481 1420 1294 1217 1121 997 862 762 683 636 609 594 561 561 561 561 561 559 559 557 557 604 687 790 913 1016 1098 1186 1255 1279 1284 1286 1286 1245 1142 1070 979 897 836 728 641 578 534 534 516 475 454 428 422 428 485 550 596 655 734 838 962 1090 1199 1325 1432 1459 1465 1481 1481 1420 1294 1217 1121 997 862 762 683 636 609 594 561 561 561 561 561 559 559 557 557 604 687 790 913 1016
536: 602 671 725 840 954 1072 1203 1309 1425 1442 1482 1483 1488 1425 1295 1175 1069 939 826 752 683 646 623 623 599 599 599 599 586 586 586 596 608 685 750 859 972 1075 1176 1238 1316 1331 1350 1350 1350 1288 1190 1082 985 914 833 719 621 568 509 469 459 408 379 371 355 378 478 561 602 671 725 840 954 1072 1203 1309 1425 1442 1482 1483 1488 1425 1295 1175 1069 939 826 752 683 646 623 623 599 599 599 599 586 586 586 596 608 685 750 859 972 1075
544: 625 669 733 823 922 1062 1183 1300 1395 1446 1476 1487 1487 1420 1292 1174 1039 918 813 730 667 647 622 622 620 620 620 620 620 620 620 631 692 752 831 929 1049 1150 1231 1283 1355 1385 1395 1395 1395 1328 1221 1108 1015 925 855 750 625 557 508 445 386 338 309 300 300 364 477 560 625 669 733 823 922 1062 1183 1300 1395 1446 1476 1487 1487 1420 1292 1174 1039 918 813 730 667 647 622 622 620 620 620 620 620 620 620 631 692 752 831 929 1049 1150
552: 621 674 729 823 897 1015 1146 1273 1405 1405 1439 1439 1439 1355 1228 1118 994 892 760 685 586 575 553 553 553 553 575 575 590 618 628 680 715 787 856 985 1095 1191 1282 1344 1440 1440 1456 1456 1443 1333 1236 1132 1025 927 848 733 636 527 478 417 346 325 286 286 286 364 478 552 621 674 729 823 897 1015 1146 1273 1405 1405 1439 1439 1439 1355 1228 1118 994 892 760 685 586 575 553 553 553 553 575 575 590 618 628 680 715 787 856 985 1095 1191
560: 612 666 740 805 889 998 1126 1249 1392 1395 1395 1395 1395 1313 1181 1052 933 830 728 619 530 509 508 508 508 529 562 575 585 622 642 679 715 796 898 997 1117 1223 1308 1414 1501 1506 1506 1506 1493 1376 1274 1155 1050 927 825 737 629 520 430 364 318 293 288 284 284 356 455 544 612 666 740 805 889 998 1126 1249 1392 1395 1395 1395 1395 1313 1181 1052 933 830 728 619 530 509 508 508 508 529 562 575 585 622 642 679 715 796 898 997 1117 1223
568: 598 661 737 828 902 1021 1134 1220 1346 1352 1365 1365 1365 1253 1126 1001 878 758 653 592 493 481 481 481 498 504 530 537 555 591 597 639 690 787 883 1029 1146 1255 1360 1446 1543 1543 1555 1555 1555 1443 1330 1185 1072 939 841 700 602 483 378 312 268 240 235 235 235 320 433 530 598 661 737 828 902 1021 1134 1220 1346 1352 1365 1365 1365 1253 1126 1001 878 758 653 592 493 481 481 481 498 504 530 537 555 591 597 639 690 787 883 1029 1146 1255
576: 596 664 751 853 933 1037 1158 1241 1304 1327 1331 1331 1331 1190 1053 938 804 692 601 530 478 478 478 478 478 481 481 487 517 542 549 591 654 780 887 1023 1180 1286 1391 1487 1562 1589 1594 1594 1594 1482 1367 1211 1077 967 857 717 557 442 346 271 215 199 199 199 202 292 403 510 596 664 751 853 933 1037 1158 1241 1304 1327 1331 1331 1331 1190 1053 938 804 692 601 530 478 478 478 478 478 481 481 487 517 542 549 591 654 780 887 1023 1180 1286
584: 598 686 772 867 980 997 1110 1184 1276 1276 1281 1281 1265 1166 1019 916 791 681 580 518 502 502 502 502 502 502 502 502 510 545 553 606 689 832 949 1075 1218 1261 1367 1453 1549 1549 1560 1560 1560 1493 1349 1218 1089 964 855 704 532 477 371 305 219 219 219 219 219 290 400 498 598 686 772 867 980 997 1110 1184 1276 1276 1281 1281 1265 1166 1019 916 791 681 580 518 502 502 502 502 502 502 502 502 510 545 553 606 689 832 949 1075 1218 1261
592: 594 687 800 914 1010 1038 1045 1149 1231 1233 1233 1233 1161 1080 1003 890 776 665 576 539 521 521 521 521 520 520 520 520 520 535 582 646 730 871 992 1145 1279 1313 1326 1433 1519 1524 1524 1524 1524 1465 1348 1233 1100 971 828 677 506 450 412 316 241 241 241 241 241 314 381 497 594 687 800 914 1010 1038 1045 1149 1231 1233 1233 1233 1161 1080 1003 890 776 665 576 539 521 521 521 521 520 520 520 520 520 535 582 646 730 871 992 1145 1279 1313
600: 598 696 805 945 1048 1067 1088 1088 1162 1162 1162 1153 1069 1009 936 858 745 645 595 579 565 565 565 557 557 557 539 539 539 549 576 642 736 867 1032 1173 1316 1340 1374 1374 1464 1464 1468 1468 1468 1400 1324 1207 1084 948 801 614 452 386 359 359 287 287 287 287 287 333 386 478 598 696 805 945 1048 1067 1088 1088 1162 1162 1162 1153 1069 1009 936 858 745 645 595 579 565 565 565 557 557 557 539 539 539 549 576 642 736 867 1032 1173 1316 1340
```

### Ground tiles of the play area

One entry per square, whose south-west corner is the given x and y: the tile number from section 7, then a letter for how the tile is turned, or `-` for a hole. With s running east and t north across the square (0 to 1), sample the tile at u, v (0 to 1, v down the image):

`a` u=s, v=1-t; `b` u=1-t, v=1-s; `c` u=1-s, v=1-t; `d` u=t, v=1-s; `e` u=s, v=t; `f` u=1-t, v=s; `g` u=1-s, v=t; `h` u=t, v=s.

```
y\x -352 -344 -336 -328 -320 -312 -304 -296 -288 -280 -272 -264 -256 -248 -240 -232 -224 -216 -208 -200 -192 -184 -176 -168 -160 -152 -144 -136 -128 -120 -112 -104 -96 -88 -80 -72 -64 -56 -48 -40 -32 -24 -16 -8 0 8 16 24 32 40 48 56 64 72 80 88 96 104 112 120 128 136 144 152 160 168 176 184 192 200 208 216 224 232 240 248 256 264 272 280 288 296 304 312 320 328 336 344 352 360 368 376 384 392 400 408 416 424 432 440 448 456
-200: 1d 1f 0b 1e 1g 2a 9b 7e 9a 9d 7a 7a 7a 8a 3g 3c 5d 4e 5c 47b 34f 32f 48f 30f 3b 4f 28b 30a 30a 24e 19e 18a 19a 20f 19f 18a 21c 30f 4d 5c 6c 6b 3f 5c 6b 3a 3c 6c 4e 61d 63h 19c 18e 24d 30a 30a 24e 19f 67b 57e 12f 57b 65e 4g 3a 6d 5f 3e 5b 3c 4e 3b 4g 3a 5a 5c 3d 6c 6d 3d 5f 5b 5c 6g 5b 6e 6b 5f 4g 6a 4a 6d 8d 26g 30e 30e 28e 5d 5d 3d 4g 5e
-192: 60a 1d 0b 1f 1e 0g 9d 8a 8d 9a 2b 0a 0g 7f 4e 5c 5f 5e 3f 44d 47e 47e 45h 30f 3f 5d 28d 30e 24a 20g 19f 24b 30e 24a 21d 20b 19c 24d 30a 30a 28a 3e 4e 6f 4f 5e 6e 6f 4a 8d 26g 24a 19e 19e 24b 30e 24a 19f 74d 59a 13f 76f 3d 5a 3g 6a 4c 3f 4c 3d 3e 5g 4d 5d 6c 6c 3g 5f 3f 5b 6b 3f 3b 4d 5b 5d 5g 5d 5d 6a 5e 3f 5c 4f 6e 6g 4c 6g 3a 4b 6e 5g
-184: 60e 0f 1d 0g 1c 1g 0e 9d 8a 8d 7e 7e 7e 8e 5a 6g 6b 5f 5c 6g 4f 5a 28d 28e 4a 5f 3e 28b 24e 24b 30e 28e 3b 28d 30e 24a 19g 18f 21c 20b 30f 4d 3a 4a 5c 3f 6d 4c 3g 4g 5d 28d 30e 24a 24d 30a 24e 21g 74b 59e 57b 65e 6d 3e 4c 4c 4b 6c 3b 3b 3g 5e 3b 5f 4f 5d 4d 4e 4g 3g 4g 3f 3b 4e 6d 5a 3b 6a 6d 6d 6g 3d 5c 3a 4d 5e 4d 6d 6b 4b 5e 3d
-176: 0a 9b 7e 9a 0d 2a 1f 0b 9d 8a 4d 3d 3e 4a 5d 4e 6d 4e 5c 4c 5g 3d 5e 4d 6c 3d 3f 28d 30e 28e 5f 3f 6f 4b 3b 28d 30e 24a 19g 19a 24d 28a 4d 3a 3d 6f 3c 6g 4e 3d 6e 5a 5b 30b 20e 19f 24b 24a 78b 14d 76f 5c 5f 5c 4g 6e 3e 6f 6g 4g 3b 6b 6c 4g 5e 3d 6b 5b 3f 5g 3f 4g 6e 6f 5c 6d 6d 6e 5b 5f 6d 3d 6a 3f 65b 69a 44a 3d 4d 6d 6a 5b
-168: 1d 7f 8b 9e 0e 2c 2d 0b 0g 7f 4d 4f 3c 3f 5d 3b 3g 3c 4a 3a 5f 4a 4d 6e 5a 4g 4b 3g 3g 4d 4e 5d 5d 6b 3a 4d 6c 28d 30e 24a 18f 30f 6a 4d 3a 3b 4d 4e 6b 5d 4c 6e 6c 30b 19g 20a 30f 72b 59e 57b 65e 3f 44b 44a 44b 44a 5d 44b 47a 44a 5c 3g 4c 6b 5d 3f 6e 4d 6b 6a 6g 3a 4c 3b 3d 6c 4a 4e 6a 3f 3b 3g 5d 3c 69d 70e 47f 4e 3c 6e 3e 3d
-160: 2a 9d 9e 0a 0b 0f 0g 0c 60b 61f 6f 5g 5a 6e 3f 6b 3b 4f 6g 6d 5f 6a 4d 6d 5c 28b 28a 5c 3g 4f 3f 6e 3a 4f 5d 6e 6g 6e 5d 28d 24a 30f 5d 5g 6g 5b 3c 3b 3b 6c 6a 65b 76a 56e 74a 21f 24d 67g 56c 65e 4b 44b 38e 38d 38e 38d 44a 47b 32d 47f 3d 5g 6a 6f 3d 6b 6f 4g 6d 4g 5d 6b 4g 4d 4f 6a 3f 4b 5b 3d 6g 3c 6f 5d 47b 33a 47f 4b 3a 3f 4a 3f
-152: 0c 1c 2e 0e 2a 2b 0d 0c 75b 51b 26c 30a 30a 28a 5a 5a 3f 5a 6e 4a 4b 3c 6g 4g 6f 30b 30f 4g 5a 3a 6e 4b 5b 6f 4b 3e 6c 3a 6e 4c 28d 28e 4e 3a 5f 6g 4b 28b 30a 28a 65b 57e 14g 15g 78f 20a 18e 19e 30f 5f 4f 47b 38b 47e 47e 38a 47f 44d 38a 47f 6g 6d 5e 4b 5c 6e 3d 3d 5b 3g 6b 6b 3d 3e 3g 3e 5d 6d 3g 3d 5d 6d 4a 44b 38e 32c 47f 5g 5f 3d 6c 5e
-144: 1g 2f 2c 2c 2c 0b 2c 60b 54e 75f 29b 19c 18e 30f 6e 4g 6d 5d 6e 4b 3g 3f 6f 5g 3e 28d 28e 6c 4d 6e 6f 4f 5b 4b 6a 5c 4c 5e 5c 5d 3f 3d 6b 6d 6g 5g 28b 24e 18d 30f 76b 16e 16g 16e 56b 30e 30e 24a 30f 4a 4b 47b 47f 3d 44b 38e 47f 44b 38e 47f 5e 4e 5c 3d 3f 5f 3e 5g 6b 6f 4g 6a 4a 6e 4g 4g 6e 6c 6f 6d 4d 5d 6a 44d 47e 47e 44e 3g 4d 3a 6c 3a
-136: 7e 7e 7e 9a 60b 60a 1g 75b 16g 53d 23e 21a 20c 30f 3a 3e 6g 3e 6b 4f 5b 4e 5d 6c 5a 5g 5a 3b 5d 28b 28a 3d 3d 6f 6a 4c 3e 3c 3a 3a 6d 3d 3a 3b 4a 28b 24e 18b 21g 24d 56h 14f 14b 14g 76f 5b 4b 30b 30f 4e 44b 38e 47f 3a 47b 38b 44e 47b 38b 44e 3g 3f 3d 6c 3d 6c 5c 3f 4f 6d 5e 3b 3g 3e 3b 3e 3f 5f 6b 4d 6e 3f 3a 6g 3a 4g 5f 5f 5a 3c 6a 4a
-128: 4f 3e 6c 7b 75b 75f 2b 60d 75e 63h 19f 20e 23b 26h 4g 6g 6d 6f 4c 5a 5a 4d 3b 3e 3a 6c 4e 6d 4f 28d 28e 6e 4d 5g 4c 5d 3g 5f 4b 5a 5e 5f 6b 5c 5b 30b 18f 20f 21a 24b 56f 15f 57b 76e 65e 3f 4f 28d 28e 3a 47b 31f 47f 3c 47b 47f 44b 38e 47f 4b 5a 5g 5d 4d 3b 6f 3b 5a 4d 6a 5f 4d 5a 5d 3c 5b 3f 6b 5b 6g 5f 3b 6g 4d 6f 6e 4c 3g 4e 3a 3b 4g
-120: 3e 3d 5b 8d 61g 64h 1b 2c 2a 29b 20d 23b 25e 7f 4g 5e 4a 3g 4f 5b 6a 3g 6c 5c 5g 4d 4c 6b 5b 5b 3b 3c 4f 3b 5a 5a 4g 6c 3e 5e 4e 4c 5g 6f 6a 28d 30e 24a 18g 30f 76b 15c 76f 3a 5e 3g 3e 4b 3f 4e 47b 31g 38d 47a 38e 47f 47b 38b 44e 6d 3c 3c 4g 4c 3b 6e 3d 3g 6e 3e 3g 6b 5c 5a 6b 5a 3d 3d 3a 3e 5d 5b 6e 6e 4e 4g 3d 4e 3a 4e 3a 3c
-112: 8b 8a 6e 4b 6a 7b 0f 1a 0f 29b 18b 29f 25b 26f 6g 4g 6g 5a 3f 6d 5d 3b 6b 3e 3b 5e 4a 3a 4c 3f 6g 4d 6f 5g 5d 3b 5a 3b 4c 3g 6e 3a 3g 4b 4b 5d 4b 28d 30e 28e 65d 76e 65e 6f 5f 3d 4c 3f 5e 5f 47b 34a 32g 38b 47e 44e 44d 44e 5d 3b 6c 4e 4c 6e 3d 3f 6d 4g 6d 6d 3e 4c 4d 6g 3d 5d 5c 6b 3a 4d 3d 4d 6a 3b 5b 5d 3e 5g 4g 4b 5b 4c
-104: 9e 7f 4c 6g 5c 7b 2g 60b 60a 29b 20c 29f 25d 26h 6e 4b 6a 4b 6a 5d 3g 6f 6c 5f 3d 3f 5g 5d 3f 3f 5b 6c 3d 4c 6b 5b 5c 3f 3e 3f 6a 5f 4d 5d 65b 76a 76a 65a 4g 5e 3b 3d 3c 3b 4f 3b 6e 4a 44b 44a 47b 33b 38b 44e 4c 6c 3b 4a 3g 3e 5d 5f 3e 4f 3f 5g 5a 3g 6a 4b 4d 6b 5a 6g 3a 4f 6f 3b 5c 3c 5f 5f 44b 47a 44a 4a 4b 3f 3b 4g 5f 6b
-96: 1g 7f 4e 5e 4e 7b 60b 54e 53d 23e 18f 23d 25a 7f 6b 6g 3c 6g 5d 4d 5b 3f 5g 5b 6f 4c 3a 6b 3a 5d 6d 3d 4b 3a 3d 6e 3e 4c 5g 6b 4b 3e 3b 3a 76b 15a 16g 76f 4f 5b 6f 6b 4c 4d 5f 6e 4b 3g 47b 47f 44d 38a 47f 6c 3b 6g 4f 4b 3d 4b 5g 4c 5c 4f 3d 5d 4a 3c 3f 3f 3f 6g 6a 5f 5f 6a 3b 3e 4a 6c 3a 5c 47b 38b 44e 44b 44a 6c 3d 3b 6d 3e
-88: 7e 8e 3c 5a 5b 7b 60d 75e 63h 19f 21c 20e 29f 7f 4d 4d 6a 6f 5c 3e 6b 4a 3d 6f 3c 5a 4g 6b 4e 4e 5f 5g 44b 47a 44a 4f 4f 5a 5f 4a 6b 6a 6c 6c 76b 16a 57b 65e 5d 3c 6g 5e 3f 6g 5d 5c 5f 3b 44d 44e 44b 38e 47f 4e 6c 3g 5f 6b 5a 4g 6g 5e 5b 3c 6e 6d 4b 5e 6g 6g 6f 5f 3e 4f 3c 6f 5f 5c 4b 3g 4f 5a 44d 44e 44b 38e 38d 44a 4g 6e 4g 4g
-80: 4a 3b 4e 5d 6f 7b 1f 25b 23e 20d 18e 18e 29f 7f 4b 6e 5g 5d 3d 4d 3c 3g 6a 3d 3b 6d 6f 3b 6d 4a 5f 6f 47b 31e 47f 6b 3a 6f 5f 5e 3f 3b 4e 4c 65d 76e 65e 4e 4g 5d 3f 3c 3g 5b 5f 65b 76a 76a 76a 76a 55e 77a 69f 6g 3b 6a 4e 3d 4a 5d 5a 6b 3e 3f 5a 4b 3c 3f 6f 6b 3b 3a 6a 6b 4a 6e 4e 5c 5e 5g 44b 47a 47a 44a 44d 38a 38b 44e 5b 4d 6d 4g
-72: 4a 65b 76a 65a 6d 61b 60a 29b 20c 18f 21c 23b 25e 7f 5c 3e 4e 3a 6b 6a 4a 3e 6c 4b 6e 3g 5f 4e 4g 5g 44b 47a 38e 34e 38d 44a 4a 6g 3a 3f 4f 4c 3e 5g 5f 6b 6a 5e 5f 5c 5g 5d 3d 4g 65b 57e 10c 16a 15d 16d 16e 57b 65e 6f 5f 3g 3g 4g 5d 4c 5b 3d 6d 5f 5c 5d 3d 3d 5a 6d 4a 5b 3d 6a 5b 6d 4f 3a 44b 44a 47b 38b 47e 44e 5f 44d 44e 3c 5d 4c 5a 6a
-64: 3e 76b 14b 76f 6d 76b 75f 29b 19e 18c 23b 25e 1d 7f 4g 4g 3g 4a 6f 5b 5b 4c 3a 5g 4e 5g 4f 6e 3f 5d 47b 38b 47e 47e 47e 44e 4a 6b 4b 6e 5a 5d 4a 4b 6a 6c 4e 6b 4a 6c 6e 4c 6d 4b 76b 15f 11b 15d 15b 16e 14g 76f 4b 5d 5f 6g 6c 5f 5c 6g 3g 6b 3d 4f 5e 5f 3a 5f 3c 6a 4a 3g 6g 5f 5f 4b 3f 44b 38e 38d 38e 47f 44b 47a 44a 3d 4f 3c 3b 6g 6b 5e
-56: 61a 64g 75e 64e 7a 64g 60e 29b 18c 20e 23d 29a 25a 7f 3g 5e 3b 5c 4g 3g 5g 5e 4c 6e 5b 5d 3f 5c 44b 47a 38e 38d 47a 44a 6d 5f 3c 3c 6f 4c 6a 4e 4f 6b 5a 4d 3f 6g 5b 3b 4c 4c 65b 76a 57e 17d 17b 17f 14b 15f 14g 76f 4b 3c 5f 6d 5c 5e 6g 5g 3d 8b 8a 4a 6f 6g 3g 6a 3b 3e 5f 3d 5a 6e 5e 4e 3g 47b 34e 38b 47e 44e 47b 38b 44e 3g 3f 6f 6c 6f 3b 5e
-48: 60e 2d 1c 1a 60b 60a 25b 23e 19e 23b 23a 18g 29f 7f 3b 6b 5e 3b 5f 6c 4d 4f 3c 4f 5a 6f 44b 47a 38e 32f 38b 47e 38a 47f 3b 4d 4e 6e 3e 6g 3f 4d 6g 5d 3d 3f 5e 3a 3g 5b 3b 3c 76b 17c 17a 14b 17g 10b 14b 17b 15f 76f 3c 6g 4b 3a 5b 3a 3c 4c 3c 8d 8e 3f 4c 4g 3c 4a 5g 6c 3c 3f 6b 5b 3b 5c 3b 44d 47e 44e 5f 5a 47b 47f 4d 5c 3c 5d 5d 5e 6f 3g
-40: 0f 2e 1a 60b 54e 53d 23e 18f 20a 29f 29b 19f 23d 26f 6f 3d 6e 6d 4a 4g 3a 3a 4d 6f 4a 44b 38e 38b 38a 33b 38d 44a 44d 44e 3c 6g 6b 3a 6g 5e 4f 5c 6a 6f 28b 30a 28a 6c 5f 6g 4g 3f 65d 76e 57a 17f 15c 16e 17c 16a 17c 51b 8a 4b 4c 6a 4g 4b 5e 5e 5d 5g 5f 3f 6c 3e 5e 5f 4g 4d 5b 5f 6e 6a 4c 3e 4g 3c 5f 6f 3b 44b 38e 38d 44a 4g 3b 3g 3a 4b 4b 4c
-32: 2d 0b 1a 75b 14a 78f 20g 21d 18c 23d 23e 23b 29e 26h 4f 3g 5b 6d 3f 5g 5c 6b 6e 3f 44b 38e 38b 44e 47b 38b 47e 44e 6e 4d 6a 4d 5c 4f 5c 6f 4g 28b 30a 30a 24e 19f 24d 28a 5g 5e 65b 76a 65a 5f 76b 17e 14f 12f 14e 17c 54b 60e 27b 72c 61a 7a 26c 26a 7a 7a 7a 26c 30a 30a 30a 26a 26c 28a 6a 5c 3b 4c 5e 28b 28a 3a 6c 3c 4d 4e 6d 47b 38b 47e 44e 5d 6c 4e 3b 4g 6f 4g
-24: 1c 1f 0g 75b 15g 78f 18a 21a 23b 23a 18e 23d 71c 61f 4d 3c 3d 6g 3f 3g 3a 5g 4f 4c 47b 31d 38d 47a 38e 38d 44a 4c 4b 3e 3a 4d 4c 6f 5a 28b 30a 24e 24b 24a 24b 24a 19b 30f 6f 65b 57e 14g 76f 4g 76b 15e 17f 17c 11a 14f 75f 25b 23e 63d 60e 25b 23e 29f 0f 1f 0b 29b 19a 20c 18a 29f 25d 26h 6f 3e 5g 6b 3a 28d 28e 6e 5d 5a 44b 44a 44b 38e 47f 44b 47a 44a 6b 5c 4c 3c 6b 4c
-16: 0b 0e 60b 54e 15a 78f 24b 30e 26e 22h 24b 30e 72g 65e 4f 4d 5f 3e 6f 4f 3d 3a 5g 5c 44d 38a 32g 38b 47e 38a 47f 3e 5e 3e 6d 65b 65a 6a 3d 30b 21f 19g 24d 24e 24d 24e 19g 30f 3f 76b 10a 16a 76f 4e 65d 57a 14b 58b 58a 16g 75f 29b 74b 71f 0e 71b 63a 25e 0c 2e 2a 25d 29e 23a 20c 29f 25b 26f 6g 5b 4g 5c 6b 5b 6d 3b 5f 3e 47b 47f 47b 33b 38d 38e 38b 44e 6b 5e 4e 5c 3g 4c
-8: 2e 2f 75b 14e 54b 63h 30f 3d 28b 24e 24d 30a 28a 3d 6e 3a 4d 6a 3c 5a 5d 4f 3d 4b 3e 47b 31d 38d 44a 44d 44e 4a 5b 6c 5d 65d 65e 3b 6d 30b 20b 18c 19a 21g 18f 20d 18c 24d 28a 65d 76e 76e 65e 6f 6f 65d 76e 69e 69g 76e 64h 29b 74d 63e 29a 53h 75f 2b 2e 1a 0g 2d 1d 29b 21f 29f 29b 24d 28a 3b 4e 3f 4b 28b 30a 28a 6f 3f 47b 47f 47b 31f 32e 38b 44e 44b 44a 3d 4f 4e 4a 6b
0: 0e 60b 54e 11d 53d 23e 30f 28b 24e 24b 24a 24b 28e 4d 3e 4g 4f 4g 4f 3d 3f 3b 6a 6e 4c 47b 33g 34g 38d 44a 6d 4a 4e 6b 3d 5a 3a 4g 6g 30b 20a 19c 20e 18e 18b 24b 24a 18e 24d 30a 28a 5g 4g 5b 4f 6b 4f 8b 8a 6f 8d 26g 30e 24a 18c 78b 75f 1f 25b 29a 25a 2f 0a 29b 19c 29f 29b 19d 30f 6c 3f 3g 3b 30b 24b 28e 3c 5d 47b 47f 47b 34d 38b 44e 6f 44d 44e 3a 6e 5b 6b 3g
8: 0b 75b 14d 16d 78f 18g 24d 24e 19c 24d 24e 24d 28a 5f 4a 4c 5f 4c 3d 6g 5f 3b 5d 44b 47a 38e 31b 38b 47e 44e 5f 3f 5a 3f 5e 4d 3f 5d 3g 28d 24a 21d 18b 18f 20a 30f 30b 19g 21b 20a 30f 3g 5e 6c 6g 5f 5g 7b 9d 8a 4b 6e 4b 26d 23a 78b 75f 1f 29b 19e 29f 2a 0a 29b 21d 23d 23e 18f 30f 4f 6c 6a 5e 28d 28e 3e 4c 4c 47b 38d 38e 38b 44e 44b 44a 5g 6c 3g 5c 6f 3c 6e
16: 1c 75b 15c 14g 78f 19f 19c 20e 18e 19a 18a 21c 30f 6a 5a 3a 3f 4e 6e 5c 4g 3g 6e 47b 31d 33a 38b 44e 3g 5g 5a 5f 5a 4d 3f 4a 3e 4d 6e 5b 30b 20a 24b 24a 20f 30f 30b 24b 30e 24a 24d 30a 30a 28a 5f 3g 3g 8d 7e 8e 6a 5g 4d 8d 22h 78b 75f 1a 29b 21f 29f 1c 25b 23e 19c 23b 29e 23a 30f 6g 3a 5f 6e 4d 4a 5g 3g 3b 47b 38b 47e 44e 4a 44d 44e 5c 5a 5g 6c 6f 4a 5g
24: 2b 60d 54a 17c 53b 23a 20d 19f 21e 18d 21e 24b 28e 3b 5b 6a 3c 5f 6f 5e 6c 6a 3a 44d 38a 38b 44e 6g 4e 4c 3e 4c 65b 76a 76a 61a 26c 30a 30a 30a 24e 19d 22b 22f 18c 24d 24e 22b 61c 56e 78a 78a 74a 30f 4g 8b 8a 8b 41c 41a 8a 4g 8b 7a 27g 53f 75f 1c 29b 23b 25e 0d 29b 20e 19f 29f 1c 29b 30f 5e 5e 4e 5b 28b 28a 4g 5a 44b 38e 47f 44b 44a 5d 5a 44b 44a 4g 4b 5g 5f 6g 5a
32: 2f 1g 75b 17b 75f 29b 18c 24b 30e 30e 30e 28e 4g 5f 5c 3b 4g 3g 3f 6a 3b 4b 3e 44b 38e 38d 44a 3e 5a 6a 5f 3b 76b 59b 78e 63e 23e 20g 20a 19f 19g 18c 23d 23e 19f 20e 18d 29f 75b 16d 14g 15g 78f 67b 65a 7b 9d 9e 46b 46f 7f 3d 8d 9a 60b 54e 75f 1f 25d 25e 2d 25b 23e 20g 20d 29f 25b 23e 30f 5c 5f 28b 28a 30b 30f 5f 4f 47b 31b 38d 38e 47f 3g 5b 44d 44e 3d 6d 4e 4c 6f 6c
40: 7e 7e 61g 57a 75f 29b 18d 30f 28b 30a 30a 28a 3e 5d 5g 5c 6a 3b 6d 5e 3a 5a 44b 38e 38b 38a 38d 44a 3a 3d 6f 5d 76b 78f 19a 21g 21a 20a 20d 21d 18g 18f 20a 19a 21g 21g 18b 23d 53h 14b 17g 59b 74e 67d 65e 7b 9b 7e 35h 46f 7f 6f 3g 61b 54e 59b 71h 1d 60b 60a 25b 23e 21a 23b 29e 25e 29b 21g 30f 5f 4c 28d 28e 72b 56g 61a 41c 38e 34a 34g 33f 38d 41a 41c 47a 41a 7a 7a 7a 26c 30a 30a
48: 8b 8a 65b 57e 75f 29b 24b 28e 30b 24b 30e 28e 3f 6e 3f 3e 4a 6b 3e 3g 3d 6c 44d 38a 38d 38e 38b 44e 5e 3g 4b 4c 76b 78f 23b 23a 19e 18e 21b 21f 74b 78a 78a 78a 78a 74a 21f 18e 78b 16f 10b 78f 74b 72f 4g 8d 8e 44b 38e 35d 8e 5c 4d 61d 53a 74e 63b 75a 54e 53d 23e 24b 30e 26e 27c 27a 26g 30e 28e 3c 5b 3e 6a 65d 55a 62e 36e 32d 33g 38b 47e 47e 41e 41g 38a 35d 7e 7e 9a 29b 18g 21b
56: 51g 51e 57e 15b 75f 25d 26h 4d 30b 30f 28b 28a 5a 4f 5d 6e 6e 5g 4c 5f 4a 44b 47a 38e 33a 38b 44e 3a 3g 3c 3c 4c 76b 78f 29f 29b 18b 19g 19a 21a 78b 14b 17e 15a 14f 78f 18f 21c 78b 16a 16d 59d 59e 76f 44b 47a 47a 38e 38b 44e 5g 5d 65b 51g 53e 78a 59e 15b 54b 63h 21f 30f 6g 4a 30b 30f 28b 30a 28a 5f 5b 6d 28b 28a 44d 38a 34e 38b 38a 47f 3g 44b 44a 6f 44d 44e 4c 3d 7b 29b 19b 18f
64: 76e 76e 57a 11b 54d 68a 41f 4d 28d 28e 30b 30f 5f 5g 4g 6d 3e 6f 3f 6c 3c 44d 38a 32c 32a 47f 5g 3g 5c 5f 4g 65b 57e 78f 23d 23e 21b 20c 21d 18a 74d 59a 16e 16g 11d 78f 20d 20g 78b 16e 14g 57b 76e 65e 41d 36a 32f 31b 47f 3b 6f 8b 51f 16d 16e 15e 13a 15a 75f 29b 20a 30f 4b 6b 28d 28e 30b 24b 28e 5e 4f 3e 28d 28e 6g 44d 38a 38d 38e 47f 5d 44d 44e 4b 6f 3a 3f 6b 26b 23e 19b 21b
72: 65b 65a 76b 11f 59b 73h 39d 30a 28a 6f 28d 28e 3c 3f 3g 5e 5a 3c 3d 5g 5b 4f 47b 33c 31c 38d 47a 44a 3g 3f 65b 57e 17b 78f 18c 20b 20a 20a 18e 20a 21c 74d 78e 78e 78e 74e 20c 20b 78b 15d 15a 76f 8b 7a 9e 46b 31f 33b 47f 28b 26a 9e 75b 14b 17b 15f 14a 16d 52d 37e 42a 26h 3b 5g 5d 28b 24e 30f 3g 4g 6c 3g 4a 4e 6g 44b 38e 38b 47e 44e 5f 5e 44b 47a 44a 3b 5b 4d 30b 19a 20e 21g
80: 65d 65e 76b 15e 53b 37f 39b 24a 24d 30a 28a 5e 4f 3c 3c 6d 5c 3a 4e 5g 6g 44b 38e 31f 31a 31a 38b 44e 3b 6e 76b 14b 16d 78f 18c 19f 18b 20c 21f 18b 20c 20c 20a 19d 20a 19b 19g 18e 78b 15c 57b 65e 8d 9a 1e 46b 33a 31d 38d 45f 29f 0c 75b 16c 16c 17a 16d 54b 68e 36a 36d 41f 4e 4c 28b 24e 19d 30f 4c 5a 3b 3g 3d 5g 44b 38e 38b 44e 5c 5f 3b 44b 38e 38b 44e 3f 5d 4c 30b 18g 20d 18d
88: 3b 3c 65d 57a 53d 42g 49h 30b 20b 24b 28e 6f 6f 6d 6b 3b 3d 6f 4f 5c 6c 47b 33e 32d 38b 47e 44e 4c 5a 5g 76b 17c 59b 74e 21f 18b 23b 23a 20d 19g 18g 18f 19g 18b 19f 19b 18a 18b 67d 57a 76f 4b 3g 8d 7e 35h 32f 38b 47e 49e 27h 60b 54e 17a 17e 15b 15e 53d 29a 42g 37c 41h 4d 6e 30b 24b 30e 28e 5f 3f 6f 28b 28a 44b 38e 32e 47f 44b 44a 3b 5f 47b 38b 44e 6g 5g 4e 6b 30b 21b 23b 23a
96: 3c 3g 5b 72d 74e 24b 28e 28d 30e 28e 5e 6a 4g 5b 3a 3d 5b 5b 6f 6b 44b 38e 34b 38b 44e 4d 4a 4a 4b 5c 76b 17b 78f 24b 24a 18a 29f 29b 19d 21b 19c 18g 20d 20d 21c 20g 20c 74b 56g 57e 57d 69a 44a 6g 44b 38e 38b 44e 5b 4b 8d 51h 12a 12f 15c 15c 14b 78f 20c 23b 25e 7f 5f 3f 28d 28e 28b 30a 28a 6d 5d 28d 28e 44d 47e 47e 44e 47b 47f 44b 44a 47b 47f 44b 44a 5c 6b 5c 30b 20f 29f 29b
104: 6d 5d 4e 30b 24b 28e 28b 30a 28a 5b 3a 6f 6e 6c 6a 4g 5c 5g 6d 3f 47b 31d 31g 47f 3e 4f 4c 3c 3a 5b 65d 57a 78f 30f 30b 19g 29f 29b 20g 20e 19c 23b 29e 23a 20c 19a 20d 78b 57b 76e 76e 66h 38d 47a 38e 33g 38d 44a 3c 3c 4e 76b 15e 16d 16d 15e 59b 74e 19f 23d 25a 7f 6e 5e 4g 6b 28d 30e 28e 5c 3e 3f 4a 5a 44b 47a 47a 38e 47f 44d 44e 44d 44e 44d 44e 3d 5a 4c 28d 30e 26e 22h
112: 4a 4g 65b 67f 30f 3c 30b 24b 28e 6a 6g 6d 5a 3b 3g 6e 5f 6e 44b 47a 38e 34f 38b 44e 6d 5b 3c 5g 5f 6c 3a 76b 78f 30f 30b 19e 23d 23e 21g 18e 20c 29f 25b 23e 19e 19c 23b 53f 57d 76a 65a 41d 36a 38b 47e 47e 47e 44e 3e 3e 4f 76b 15g 10e 13g 15d 78f 20e 19g 21f 29f 27b 30a 30a 28a 28b 28a 3g 6f 6a 6b 3g 5g 6b 47b 34b 32g 33b 47f 3f 4e 4b 3g 5c 5e 4c 6a 6e 6d 4f 6a 26d
120: 6c 65b 57e 56b 28e 28b 24e 24d 28a 5e 5b 4a 4e 6g 3g 5b 5f 5f 47b 38b 47e 47e 44e 4a 3f 5e 6f 5d 3b 3c 65b 57e 59d 72f 30b 20g 21a 23b 23a 21g 20e 23d 23e 19f 20f 21f 63b 54e 57b 76e 65e 61b 52e 69f 44b 47a 44a 6f 3e 5d 65b 57e 11c 15c 15a 59b 74e 20e 19f 23b 25e 27d 30e 24a 30f 30b 24d 28a 4d 44b 47a 44a 44b 47a 38e 33b 34d 38b 44e 4e 5e 5c 6d 6g 4c 5e 3c 6e 4a 3a 6a 7b
128: 6e 76b 57b 65e 28b 24e 20g 19b 30f 3e 3g 3b 5e 5b 5a 4a 3b 44b 38e 47f 44b 47a 44a 3g 3e 6f 3b 3f 4f 6e 76b 15g 16e 76f 30b 18b 23b 25e 29b 19b 20c 20c 19g 19a 21c 20b 78b 57b 65e 3b 5f 65d 57a 76f 44d 47e 44e 4d 4d 65b 57e 17g 16a 14e 14b 78f 19a 21c 19e 23d 29a 22e 30a 24e 30f 28d 30e 28e 4d 49d 39c 44e 47b 38b 38a 38b 47e 44e 3c 3g 6d 3g 4c 6e 3c 6f 6a 4f 3f 4g 3e 26b
136: 65b 57e 76f 28b 24e 18d 18g 19g 30f 6b 4a 5b 5f 3d 4a 6a 6c 44d 47e 44e 44d 38a 38d 44a 3f 6f 4e 5b 4d 65b 57e 14d 14c 76f 30b 21a 23d 29a 23e 19b 18a 21b 20b 21a 20g 19a 78b 57d 65a 6c 3d 5a 65d 65e 4d 4e 4f 4c 3f 61d 54a 14b 16d 15d 59b 74e 19c 74b 74a 19d 18a 19e 24b 30e 28e 6d 28b 28a 6f 30b 45b 47a 38e 38d 38e 38d 44a 4b 4g 5c 4c 3f 4a 4c 4c 5g 3g 6g 5e 3f 3f 30b
144: 57e 57b 65e 30b 21g 19d 18d 24b 28e 3b 5g 6e 4g 4d 5c 4d 3g 44b 47a 47a 47a 38e 38b 44e 5e 5c 5b 6a 65b 57e 16e 16e 57b 65e 30b 18e 19g 19c 18a 18g 21d 21b 19f 19d 20e 23b 53f 14a 76f 3a 65b 65a 5f 4b 5c 5a 5e 5f 6b 7b 75b 14c 16b 17a 78f 18a 74b 59e 59d 74a 18c 24b 28e 28b 28a 6g 28d 28e 6c 28d 39f 38b 38a 33f 33b 33a 38d 44a 3a 6a 5f 6g 6e 4c 6b 5d 4b 5e 4e 6d 3f 30b
152: 56c 65e 65b 67f 20e 24b 24a 30f 4f 6f 6f 3c 5e 6e 4g 3d 44b 38e 34f 38b 38a 31c 47f 6e 5b 4b 5b 65b 57e 14c 15d 57b 65e 6f 30b 21b 19b 20d 19b 20e 18c 18d 18a 19g 20g 29f 60d 54a 76f 5f 65d 65e 6f 5g 3c 4e 6f 4c 8b 9e 75b 10c 16c 54b 63h 19c 74d 59a 59b 74e 18f 30f 28b 24e 30f 28b 30a 28a 3g 4c 47b 47f 47b 31f 31d 31d 38b 44e 4f 3f 4f 5g 4f 5f 5a 5d 3e 4g 5e 6g 3a 30b
160: 28e 65b 57e 78f 18b 24d 24e 30f 3e 3a 3c 6f 4b 3e 3f 44b 38e 33e 34f 38d 38e 34a 47f 3a 3c 6g 3d 76b 16d 16f 16f 76f 5b 28b 24e 19c 19c 20d 21c 19d 21b 19c 18c 24b 24a 22d 9a 64d 65e 5f 3c 4g 5g 5d 6c 3d 3b 3f 7b 0d 75b 15g 15b 54d 53e 74a 21d 74d 74e 21c 18g 30f 30b 24b 28e 30b 24b 28e 6f 5g 47b 38d 38e 33c 33c 34c 38d 44a 4d 4a 6c 4a 5b 5d 6g 4e 4b 4c 6g 3d 4c 28d
168: 72c 57e 57b 67h 20f 19d 24b 28e 5a 5b 5e 4g 6e 3d 5a 47b 33b 33a 32c 34c 33b 38b 44e 5e 6f 3f 65b 57e 15a 57b 57a 76f 3b 30b 20f 21g 20f 19g 20e 20g 24b 30e 30e 28e 30b 30f 7b 7f 8b 8a 4e 6b 4g 5a 3b 5f 5f 5f 7b 60b 54e 14b 15b 17a 15e 59d 74a 20c 23b 23a 18c 24d 24e 24d 28a 30b 30f 44b 47a 47a 38e 38b 38a 34e 38b 47e 47e 44e 6a 5e 3b 5g 6g 4b 5c 3b 3b 3e 6e 4g 4f 3d
176: 59e 59b 67e 24e 19e 19b 30f 3c 6g 3g 3a 6d 5d 3g 5a 47b 33e 32c 33e 38b 38a 47f 4c 4e 3e 3d 76b 57b 57a 57d 57e 76f 28b 24e 19d 18a 20a 20c 18b 24b 28e 5b 3c 3b 28d 28e 8d 8e 8d 8e 8b 8a 4g 8b 8a 5g 4g 8b 9e 75b 16b 14g 54b 54a 14c 10a 56b 24a 23d 23e 20g 21d 20a 24b 28e 28d 28e 47b 38b 38a 31g 38d 38e 38b 44e 4f 6f 4f 4f 4e 5a 3a 3d 4c 6d 4d 5f 5b 3g 6g 3a 3a
184: 57b 72e 67c 74a 18b 19b 30f 4f 3e 4d 4b 3b 6c 4f 6c 44d 38a 32b 33d 47f 44d 44e 4g 4b 6g 6e 76b 57d 57e 57b 56a 67e 24e 18d 19a 21d 23b 23a 24b 28e 6f 3b 4e 5e 5a 8b 8a 6g 65b 76a 51g 51e 76a 51g 61f 6g 5e 7b 1a 75b 17f 15g 53d 53h 15d 15e 76f 49b 48a 42a 23a 18d 24b 28e 5d 5d 3d 47b 38d 38e 32b 38b 38a 38d 44a 3b 3c 4g 3b 3a 6b 4b 3f 6d 6g 4e 4b 6d 6c 3d 3b 6a
192: 57d 72a 67g 74e 20b 24b 28e 5f 4c 3g 6a 4b 5c 6b 5e 3e 44d 38a 32g 47f 4f 4d 3d 6g 6f 65b 57e 15c 57b 65e 30b 18c 19e 21f 20a 18a 23d 23e 30f 6c 65b 76a 72a 28a 3b 7b 7f 8b 51f 13e 13a 14a 14a 14b 57d 65a 3f 7b 60b 54e 17g 57b 72e 56f 59b 53c 64e 43g 36a 46f 29b 19f 24d 72c 76a 76a 76a 66f 33c 33f 33b 38d 38e 38b 44e 3f 3c 5d 4e 5f 5c 5c 6f 3a 5b 4e 5d 6a 3g 5g 3e 4f
200: 59b 74e 20e 20d 18d 24d 28a 4a 3f 6d 4f 4g 5b 4a 44b 44a 44b 38e 38b 44e 5f 4g 3b 3d 65b 57e 16a 57b 65e 4g 30b 18g 19g 18b 21f 18a 23b 63c 56g 76a 57e 11d 59d 56g 76a 51g 61f 8d 51h 16g 15g 14f 13d 16a 15d 57d 61a 9e 75b 16e 57b 65e 28b 67g 74e 22d 7e 7e 35h 35d 22h 24b 30e 72g 76e 76e 76e 66h 34c 33f 33d 34e 34b 47f 6a 6d 4e 6c 4a 4e 6c 6a 4f 3a 3d 4c 6f 3b 4f 6g 4a 5a
208: 74e 24b 24a 24b 24a 20a 30f 5a 6b 5a 5d 8b 7a 41c 38e 38d 38e 38b 44e 5b 4f 8b 61c 61a 51f 14c 15g 57d 61a 26c 24e 18f 23b 23a 21a 20f 23d 63g 59a 14a 17d 16a 59b 53c 54a 17a 57d 65a 76b 16f 17f 11c 57b 76e 57a 57b 64h 60b 54e 54b 61h 28b 24e 21f 20b 30f 5f 3b 44d 44e 28d 28e 5c 3d 6a 4f 28b 39h 33d 33g 38b 47e 38a 38d 44a 6f 6f 5b 5f 6c 4e 6a 5f 6a 5f 4d 4f 4d 6f 3f 4d 5g
216: 20f 30f 30b 30f 30b 24b 28e 4d 4c 5a 4g 61b 60a 46b 32g 38b 47e 44e 5b 4d 8b 9e 75b 54d 54e 14d 15a 12g 53d 23e 18f 18c 23d 23e 18g 19g 21e 20e 74d 78e 56c 56a 74e 63b 54e 14b 57b 65e 65d 55a 55c 76e 65e 3c 65d 65e 8d 61g 76e 61e 8e 30b 20b 21c 21e 24d 30a 28a 4d 28b 30a 28a 4d 6g 3a 5g 49b 50e 34b 34d 47f 44b 38e 38b 44e 3d 3d 5e 3g 5a 6d 5d 5d 6b 3d 5b 4c 5d 4c 6a 4f 4e
224: 21f 24d 24e 30f 30b 30f 4g 3b 4e 3b 5c 76b 75f 40d 36a 38d 44a 6g 5e 3e 8d 64c 54e 14b 11f 16e 15g 14e 78f 19b 20b 21b 20d 20e 18a 21g 20b 19b 19e 18d 24d 24e 74b 59e 14a 17a 76f 4f 3a 44d 44e 4g 6d 5b 6b 6d 3g 4f 4d 6g 28b 24e 19b 21d 18c 21b 20a 30f 4g 30b 20g 30f 3c 6c 3d 4c 44d 47e 38a 31c 38d 38e 38b 44e 5a 4a 4d 6e 6f 6b 5a 3a 5a 6f 6d 3c 6a 4g 6a 5b 6g 5b
232: 78a 74a 18f 30f 30b 30f 3g 5f 5c 6f 5d 65d 61e 43c 36e 32d 47f 6a 5e 6d 4c 76b 14c 16b 15c 11f 15g 57b 72e 30e 30e 24a 20a 18e 20a 21c 24b 24a 24b 30e 24a 20g 67d 76e 76e 76e 65e 4c 4g 4c 4b 3g 6f 5f 6d 4c 3b 4c 5f 5g 30b 18g 18e 18g 24b 24a 20c 24d 28a 30b 20g 30f 28b 28a 5d 4b 44b 44a 47b 34b 34a 38b 44e 4a 6g 4f 4c 3g 5e 5e 4c 6f 3a 3c 4b 3c 4e 5g 4f 6a 6g 5d
240: 59a 78f 18d 30f 28d 28e 4f 4f 5d 3e 3g 3f 5g 44d 47e 47e 44e 4c 6c 3f 6g 76b 11g 16e 16g 57b 76e 65e 4a 28b 30a 24e 24b 24a 21c 18c 30f 30b 24d 28a 28d 24a 30f 3g 5a 3d 44b 44a 3b 3a 3b 6e 5b 3c 5a 4a 3c 5g 3e 5d 28d 24a 18d 20e 24d 24e 24b 24a 30f 30b 18e 30f 28d 28e 4a 4g 44d 44e 47b 34c 31f 47f 3g 5c 4a 4f 5b 3e 6f 6c 4a 3f 4d 4b 5c 4a 5e 4g 6d 3e 6d 4c
248: 78b 56b 24a 24d 28a 5g 5e 3f 4f 3b 6b 6b 6d 6a 4f 4a 4g 5d 4g 5a 6d 65d 57a 14e 57b 65e 4d 28b 30a 24e 18d 24b 28e 30b 24b 24a 24d 24e 18d 30f 3c 28d 28e 3d 44b 47a 38e 47f 4g 5g 4b 3f 3f 3f 6a 5g 3g 3f 4a 3e 5e 30b 19a 20f 19f 24b 28e 30b 24d 24e 24b 28e 3e 4f 6c 44b 47a 47a 38e 33d 38b 44e 6c 5e 3d 6f 6b 3c 4a 4c 5d 3e 5a 5c 3a 6c 4e 3g 4d 3c 6e 5g
256: 59e 76f 30b 21g 30f 5f 5f 6e 3d 8b 8a 5f 4c 3a 6a 5b 3d 6c 5d 6b 3c 5e 65d 76e 65e 5b 28b 24e 18g 24b 24a 24d 30a 24e 24d 24e 24b 30e 30e 28e 5b 3d 4f 44b 38e 33e 31c 47f 5b 3b 3g 5b 4f 5f 4b 28b 30a 28a 28b 30a 28a 30b 20d 21a 24b 28e 28b 24e 18b 18c 30f 6b 4b 3d 4c 47b 33e 31a 38b 47e 44e 4g 6c 5a 5d 3a 4g 4a 4a 3d 4g 5a 3d 6g 4e 6g 5a 3e 4g 4e 5e 4e
264: 57b 65e 30b 24b 28e 5c 4f 6a 4b 7b 7f 4f 6d 6b 6c 4e 4e 4g 4a 6c 5e 5c 3f 5a 6d 28b 24e 24b 24a 30f 30b 21b 19f 20f 18d 24b 28e 5d 4a 5a 5c 44b 47a 38e 33a 33g 33a 47f 3c 4b 3f 3d 5d 5g 5a 28d 24a 24d 24e 74b 72f 30b 19b 24b 28e 3g 28d 24a 19c 18d 30f 28b 30a 28a 4a 47b 34e 38b 44e 3a 5e 5d 6b 4d 5b 4e 3b 3d 6g 4f 4g 3d 6c 5f 4f 4c 3a 4e 3a 5e 3f 3b
272: 76f 28b 24e 30f 6d 4f 3e 4a 4f 7b 7f 5f 4d 6f 6b 4c 6d 3e 4b 4c 3f 3c 6a 4a 28b 24e 24b 28e 30b 24d 24e 21b 24b 24a 21a 30f 4e 4a 3a 3g 44b 38e 32g 33e 33a 38b 47e 44e 6d 4f 6b 28b 30a 30a 28a 28b 24e 19a 21d 74d 67e 24e 18e 30f 3f 3e 28b 24e 24b 30e 28e 30b 24b 28e 44b 38e 34b 47f 6e 4e 5a 5g 4e 5a 6b 6c 5d 6a 3e 4e 4f 6f 4e 4b 3a 5b 3e 5f 5a 4c 4f 3c
280: 56d 24e 24b 28e 4a 4f 5a 6c 3a 7b 7f 4f 5c 3c 5b 5b 6b 3e 4d 3b 6b 4f 28b 30a 24e 24b 28e 4c 28d 30e 30e 67c 56g 67f 19g 30f 5b 5d 6d 4b 47b 32b 31f 38b 47e 44e 3e 5f 6a 4b 28b 24e 74b 78a 56g 67f 74b 74a 19f 20g 21a 18e 24b 28e 5f 6g 30b 24b 28e 3d 4c 28d 28e 44b 38e 38b 47e 44e 3d 6d 3a 3d 4f 6d 3g 6e 5a 5f 5f 5a 3f 3d 6g 5e 4f 3b 6b 5c 5g 4b 5e 6d
288: 78f 24b 28e 6d 3e 3d 3g 5g 5b 7b 7f 6c 6a 5g 5a 3a 4a 4g 3f 3g 6e 28b 24e 24b 30e 28e 4b 6b 6a 4d 65b 57e 14d 59d 74a 24d 28a 4a 6g 5e 44d 47e 38a 38d 47a 44a 5g 4c 4c 4g 30b 24b 72g 57a 16b 59d 59e 59d 78a 74a 24b 30e 28e 5c 3a 3f 28d 28e 4g 4d 4b 5g 6g 44d 47e 44e 3c 5a 4d 6c 5c 4f 5b 3g 3c 4a 3c 6e 4f 5f 4g 4e 5f 3b 3f 6g 6f 4b 3e 3a 3b 3b
296: 67h 30f 5g 5e 3e 6a 4a 5g 6a 7b 7f 6g 3a 6g 4a 4f 3e 4d 4c 6e 28b 24e 24b 28e 3a 4f 6a 5g 5b 4d 76b 10d 17a 17d 78f 19e 30f 4g 5c 44b 47a 44a 47b 38b 47e 44e 4g 3b 3b 28b 24e 30f 65b 57e 14g 59b 78e 59a 15e 78f 30f 28b 30a 30a 30a 28a 28b 30a 28a 3b 5e 3f 5d 6a 6e 6c 3f 5g 4c 3a 4a 6c 3c 4b 3b 5b 6a 6g 5f 5d 4b 6d 5d 5a 5a 5e 3d 6c 6f 6f 4c 4b
304: 28d 28e 3f 3a 6e 6f 4a 5c 3e 7b 7f 5e 4a 5e 3b 4f 5b 3f 6c 4d 30b 24b 28e 3d 6g 4d 5e 4a 4d 6c 76b 17b 16e 16b 59d 74a 30f 28b 28a 44d 38a 38d 38e 47f 4d 3d 6f 3e 5b 30b 24b 28e 76b 17b 57b 67h 74b 59e 59b 74e 30f 30b 24b 30e 30e 28e 28d 24a 30f 5b 3b 6c 5g 5e 6b 4b 5a 5b 5e 5g 5g 5b 5g 3g 4d 4g 4d 3d 3f 3f 3g 4e 3a 4b 3a 5c 6a 6c 4e 4d 3b 3e
312: 28a 4a 5g 3e 4g 6b 6e 6a 5g 7b 7f 4a 5e 5f 3c 6d 3f 5f 6g 5a 28d 28e 6g 3c 4d 6a 3f 28b 30a 30a 67g 59a 14f 16a 14e 78f 24d 24e 30f 3b 47b 31f 38b 44e 3d 4g 4c 5g 5d 30b 24d 30a 56h 14g 57d 67f 78b 15g 78f 24b 28e 30b 30f 28b 30a 28a 5d 30b 24d 28a 4f 4b 4c 6a 5e 3d 3g 5a 6b 3d 6a 5g 4g 3e 3e 3b 5c 5f 6g 4b 6f 4f 4e 3c 6a 5d 6a 5g 4e 4b 6d 3c
320: 28e 4d 3b 6e 4f 6a 3c 4d 6g 7b 7f 65b 76a 72a 28a 3e 4g 6g 3e 4e 6c 5e 6c 28b 30a 28a 28b 24e 19f 20c 18d 74d 78e 78e 56c 67h 20e 20c 30f 5b 44d 47e 44e 6g 5b 6a 4f 6b 28b 24e 21d 20e 67d 76e 57a 59d 59e 57b 67h 30f 28b 24e 30f 28d 30e 28e 4e 30b 24b 28e 4d 5e 3g 5d 3f 6b 5g 6b 3a 4d 28b 28a 3c 3e 5d 6c 3f 3b 3g 6g 4b 5a 6a 6b 5f 4f 6d 3c 3d 5g 4a 5a
328: 6f 4c 5f 6f 5c 6c 4g 4c 6d 7b 7f 72d 78e 74e 24d 30a 30a 28a 4d 6a 4g 5d 6b 30b 19a 30f 30b 18b 24b 24a 19d 20e 19b 24b 28e 28d 30e 24a 24d 30a 30a 28a 5d 6f 28b 30a 30a 30a 24e 18a 19g 19f 30f 28b 56h 16a 16g 56d 24e 30f 30b 24b 28e 3c 28b 30a 28a 28d 28e 4c 3g 4e 5g 4b 6b 5g 5c 4b 6e 4c 28d 28e 5d 3e 5g 6d 6b 4g 6f 5a 4b 5d 4d 3d 3c 5g 5c 6d 6g 6f 5f 5a
336: 5d 4g 4b 4f 6a 5g 4d 6e 6c 61b 61f 30b 24b 30e 24a 20g 21a 24d 28a 6c 3e 4c 6d 30b 19f 24d 24e 18f 30f 28d 30e 30e 30e 28e 4e 4d 6c 28d 24a 21f 21e 30f 28b 28a 30b 18d 20f 20b 20g 20g 24b 30e 28e 30b 78b 14d 59b 74e 24b 28e 28d 28e 5g 3g 30b 24b 28e 3f 5a 6c 3b 6c 3d 3d 5c 4f 6g 4g 6b 5a 28b 30a 28a 4e 6g 5d 5e 5d 3a 4b 6a 6f 3g 3a 6e 4a 4f 4c 3e 5b 5d 5d
344: 4b 3b 6e 3b 3g 3a 3d 3f 5e 61d 61h 30b 30f 28b 24e 19a 20f 21a 30f 5g 4b 5g 5f 30b 19g 20e 19e 18a 30f 6g 6a 3c 6f 3b 3b 3g 4d 5c 28d 24a 20d 24d 24e 24d 24e 21c 21b 18a 19f 20g 30f 28b 28a 30b 74d 78e 74e 24b 28e 4b 5d 6f 28b 28a 30b 30f 6f 5g 4e 5g 6b 4f 6c 4f 3d 6c 4a 28b 30a 30a 24e 24b 28e 4d 6g 3d 5c 6g 6f 5e 5g 3g 4f 5e 6b 4g 5f 4e 6e 4a 5c 3f
352: 6g 3f 3b 6g 4g 4g 4c 65b 76a 64f 27b 24e 24d 24e 18b 18a 20a 21b 30f 6e 4c 3f 4e 28d 30e 24a 21d 24b 28e 4d 65b 76a 76a 65a 5c 3d 5g 3d 6g 28d 30e 30e 24a 20a 21e 20b 21c 18f 24b 24a 24d 24e 30f 28d 24a 24b 30e 28e 4g 5e 28b 28a 28d 28e 30b 30f 6g 6d 6f 5e 5d 6g 5b 3f 6c 5c 3c 30b 24b 24a 19d 30f 4c 6b 6e 4a 5b 3f 5g 5c 5d 4e 3b 3b 4b 4e 5d 6f 3f 6a 4d 6g
360: 5d 5b 4d 3d 4e 4c 65b 57e 15g 53d 23e 20g 20g 20f 24b 24a 20d 20b 24d 30a 28a 5d 5a 5e 3d 28d 30e 28e 8b 7a 51f 15c 17a 57d 76a 76a 65a 6d 3e 3b 6e 3d 28d 30e 24a 21g 24b 67c 72f 30b 18d 19d 30f 28b 24e 30f 28b 30a 28a 5e 30b 30f 3f 4f 28d 28e 3e 4a 5a 4e 6e 4a 3b 6g 4b 6d 5a 28d 28e 28d 30e 28e 3b 28b 30a 28a 5c 6g 4d 6a 3b 4b 5d 4g 3e 4a 3e 6b 5d 6c 3g 4d
368: 5c 6a 6d 6e 3a 4a 65d 76e 56a 74e 24b 24a 18f 20b 30f 30b 19c 19g 20b 20a 30f 5b 3f 3c 8b 7a 8a 5c 61b 75a 54e 15c 16b 17f 17b 15a 76f 3b 8b 7a 8a 4a 3g 6d 28d 24a 24d 56h 57d 56e 78a 74a 24d 24e 19d 30f 30b 24b 28e 3c 30b 24d 28a 5e 5g 3a 6b 4b 4a 3g 4a 5a 3d 5d 6d 6f 4g 6g 6g 4b 28b 30a 28a 28d 24a 30f 5e 6b 6e 4d 3c 6b 5f 4c 5b 5c 5d 3a 5g 6f 5b 3d
376: 3a 5g 4g 3e 6d 6f 4f 65b 67f 20e 24d 24e 21f 24b 28e 30b 18c 20c 20c 24b 28e 8b 7a 7a 9e 1e 64b 76a 57e 15g 15b 57b 57a 15e 15b 13d 76f 8b 9e 1c 7f 3f 4a 6g 3d 28d 30e 56f 10f 14a 14e 78f 20a 20a 18e 30f 28d 28e 3c 6d 30b 18a 24d 28a 5a 4g 3f 6c 4b 3b 5b 5a 5e 5d 3b 6f 65b 65a 4e 5c 30b 24b 28e 3a 30b 24d 30a 30a 28a 4d 4f 6c 6f 6e 6f 5e 6d 4b 6c 3b 3a 6d
384: 5d 6a 4e 4d 5a 65b 76a 57e 59d 74a 18f 24b 30e 28e 4c 30b 24b 24a 18d 24d 28a 7b 2g 0a 0f 2b 75b 15b 14d 14b 11b 57d 57e 14b 14b 16g 51b 9e 1c 0c 7f 5a 6e 65b 65a 6a 6f 65d 56a 78e 78e 74e 20g 24b 30e 28e 4b 3f 5d 6b 28d 30e 30e 28e 5d 5e 3a 6a 65b 61a 8a 3b 6c 6a 65b 76a 57e 76f 28b 28a 28d 28e 6f 6e 30b 19f 24b 30e 28e 5e 6d 4g 5c 5a 4e 6a 4g 6a 5c 4g 6f 6e
392: 6f 4a 4f 3b 6b 65d 76e 57a 59b 74e 19e 30f 28b 30a 28a 30b 30f 28d 24a 20g 30f 8d 7e 7e 7e 7e 61g 76e 57a 16a 16c 57b 76e 57a 14g 17d 75f 2c 1g 1e 7f 4d 65b 57e 57d 76a 65a 3a 28d 24a 19g 24b 30e 28e 5f 3g 3d 6d 6b 4f 5d 5e 5c 6c 5b 6c 3d 4f 65d 61e 8e 5d 5a 3d 72d 78e 59a 56d 24e 24d 28a 5d 6a 28b 24e 24b 28e 4b 5e 5f 3c 5d 6f 4g 6a 4f 4g 4b 5a 4f 6b 4c
400: 5f 6d 5g 3c 65b 65a 65b 57e 59d 74a 20a 22b 22f 18e 24d 24e 30f 4c 30b 24b 28e 5e 3g 5c 5e 4a 4c 6c 76b 16f 14g 76f 65b 57e 15e 14b 54d 60a 2c 9b 8e 6c 65d 57a 15a 16f 76f 3a 5g 30b 24b 28e 3f 5d 4d 3a 3f 28b 30a 28a 4d 3c 3g 5a 3d 3d 3c 6b 5b 3c 5e 5f 5g 4d 30b 24b 56f 78f 19a 21e 30f 6f 4f 30b 24b 28e 4d 5g 4g 3e 6d 3a 4d 6e 4e 3g 6c 3a 5b 4f 5a 3b
408: 4d 4a 6b 6d 65d 65e 76b 59b 56c 67h 20g 29f 29b 20g 20c 21g 24d 30a 24e 22b 8a 6c 6a 4c 4a 3e 4a 6c 65d 57a 17e 57d 57e 17e 14e 16g 57b 61e 7e 8e 6e 8b 61c 57e 16a 57b 65e 6g 6b 28d 28e 5a 3f 5g 6a 3f 5f 30b 24b 28e 6d 4f 4a 6c 4e 5e 3g 3f 6g 3a 6e 6d 6c 8b 27g 26h 65d 72e 24a 20a 30f 6e 4g 30b 30f 5g 5d 5e 3g 4c 4a 3b 6g 4c 5g 6f 6b 3d 3d 6c 3c 3e
416: 4a 3g 4a 65b 65a 4b 76b 59d 72f 30b 21b 23d 23e 20f 20e 18c 19f 21g 24b 26e 8e 5a 5f 5a 3e 3c 3b 4e 4d 76b 14c 14f 57b 57a 14d 57b 65e 5d 3d 5g 8b 9e 75b 57b 76e 65e 6e 3f 5e 6b 5d 4a 5f 6f 5b 3e 4c 28d 28e 5c 3a 5c 5e 4d 4a 6e 4e 6b 3b 3d 6g 4b 5f 61b 71a 22e 28a 28b 24e 24b 28e 65b 65a 28d 28e 4f 4a 6f 5b 3a 6a 5d 3e 5g 6a 3e 6c 6e 6g 4b 4e 3d
424: 6a 6a 4c 76b 76f 65b 57e 14g 56d 24e 18b 21f 19d 19a 19g 19f 18b 24b 28e 6g 3a 6c 5e 5d 6b 3g 6a 6c 5g 76b 15b 16b 57d 57e 17a 76f 5f 4d 5f 4g 8d 7e 51h 76f 5f 8b 8a 3a 3f 5b 3d 4f 3a 3b 4g 28b 30a 28a 6a 6c 6g 3a 4g 5f 3e 5a 4b 5d 4c 3a 3a 3g 65b 57e 78f 74b 72f 28d 24a 30f 5a 65d 65e 5a 3a 4d 6b 3c 5f 4e 5g 5c 6d 3g 4b 5c 4d 3g 3c 6c 5b 4g
432: 5g 5a 5f 65d 65e 76b 57b 56a 74e 18f 20e 19d 20c 20b 18d 19c 18b 30f 4f 65b 65a 4c 3b 5f 6c 5c 5b 4a 5b 76b 14g 16c 14g 16g 14c 57d 65a 3g 6b 5a 6e 5d 65d 65e 5g 7b 7f 6b 3a 6f 5d 6f 4f 3a 5a 28d 30e 28e 6e 5a 3b 6d 3e 4a 4a 5e 6a 3e 6e 5c 6b 65b 57e 59b 74e 74d 72h 4a 28d 28e 65b 65a 5d 4e 4g 5f 5a 3g 5a 5f 6a 3e 4b 4e 5a 6f 3b 4a 4g 4b 5e 5c
440: 5f 6a 6f 4a 65b 57e 56d 24e 24b 24a 20e 20f 20g 23b 23a 18d 21a 30f 6d 65d 65e 3a 6g 6c 4a 4e 5f 3g 6f 76b 15d 12d 15a 15b 14e 15c 76f 3a 3b 4a 3c 8b 7a 8a 4f 8d 8e 6d 6a 3c 6b 5d 28b 28a 3g 4f 6c 6d 5g 3b 3b 5e 6b 5b 3e 6b 3g 5d 4a 4b 4e 76b 57b 72e 24a 18c 67b 72a 28a 65b 57e 76f 4c 4g 6g 3d 5f 5b 4a 5e 4g 3a 3e 5g 3f 5a 5g 3g 3c 3e 4d 4c
448: 4b 3g 65b 76a 57e 13b 78f 24b 28e 30b 18b 20b 21d 23d 23e 21f 19e 22b 61c 76a 65a 4a 4b 6d 6d 5c 6f 6c 4a 76b 14c 57b 76e 76e 76e 76e 65e 3b 5a 6b 6f 8d 7e 8e 5e 3f 5b 3g 4d 6d 5g 6g 30b 30f 5c 5a 5d 4c 4g 3d 6d 5b 4g 3g 5e 3d 6c 3c 3f 3e 6d 76b 76f 4c 30b 74b 59e 78f 24d 56h 57b 65e 6f 6f 3g 4g 3a 6e 5a 6a 4f 5a 3b 5c 5f 4g 5a 5c 4e 5c 3a 3f
456: 6c 65b 57e 15a 14e 17e 78f 30f 3b 30b 21a 20f 21a 20a 21c 19d 19g 22d 61g 57a 76f 6b 4f 3d 6c 5d 3d 5a 5b 76b 17g 76f 6c 4b 3a 3a 3a 6c 3b 3a 6e 5b 5c 6e 6f 6g 5a 4e 5c 5d 4d 6f 28d 28e 3e 3b 3d 5c 4c 4g 5f 4f 5c 6f 3g 4f 5e 4d 5e 5a 6c 65d 65e 5f 72b 59e 57b 72e 67c 59e 76f 3a 5f 5f 4d 6c 5g 5d 4g 5g 3a 3c 4f 3d 6c 4c 6b 6f 5g 3d 4d 3f
464: 4d 76b 16f 16c 15e 57b 67h 24d 28a 30b 21g 19d 21b 23b 22a 24a 24b 28e 65b 57e 76f 6f 4a 4g 6a 4b 4d 6a 3c 65d 76e 65e 6b 6f 4d 3f 4d 6g 6g 6a 4g 4b 3e 8b 8a 4e 6a 5b 4f 5g 4b 3e 6g 4c 3c 6f 6f 3b 4d 4a 4c 4e 5b 5a 3d 6b 4f 3d 3b 4f 4f 28b 28a 6f 76b 59b 67e 28a 76b 14d 76f 5a 6d 3d 4b 4g 6d 4d 3a 4f 5c 3g 4f 5d 5e 3a 3d 3a 4f 5a 4f 5g
472: 65b 57e 57b 57a 12c 56d 24e 18f 30f 30b 21d 20c 19d 23d 22e 24e 30f 6b 65d 76e 65e 6f 3e 3c 6c 3d 3a 4d 3d 5c 5f 5b 4g 4f 6d 6e 6a 3f 3g 3g 3b 3d 5f 8d 8e 8b 7a 8a 4d 4f 5d 5e 3a 5a 4a 3f 6c 4e 6c 4b 3a 4a 5f 6g 5d 3c 4c 5e 4f 3c 6c 72b 72f 5d 65d 72e 30e 28e 76b 57b 65e 5g 3f 4a 5b 3a 3b 6d 3b 4g 6e 4f 6c 5g 5e 4d 4a 4c 4g 4d 4a 5c
480: 76b 57b 65e 76b 57b 67h 19c 24b 28e 26d 22a 30e 30e 30e 30e 30e 28e 4f 5e 6a 4c 4d 3c 5g 6c 6g 6e 6b 5f 4e 6a 4c 3b 4a 4d 4e 6d 3d 5c 5a 6e 4d 3d 5c 5g 8d 7e 8e 6g 4f 6a 6e 5b 6f 4b 6d 4f 6e 4e 3b 4g 5g 4f 6b 5d 5f 5b 6a 6b 5g 4g 72d 72h 28b 28a 4b 4e 65b 57e 76f 4f 5c 5f 6e 6e 6b 3g 6d 6b 5d 5g 6a 3c 5f 5g 6a 6g 3e 6f 3f 3e 3c
488: 57e 57d 76a 57e 56d 24e 19f 30f 5d 26b 26f 5e 6b 4e 5f 5a 3b 3b 6d 6g 3f 6f 4g 3d 5d 5d 6g 3g 3f 4d 5e 5c 5e 6g 3d 3g 3g 6d 4g 6e 5g 4g 65b 65a 5a 5f 5a 4f 6f 4f 3g 5b 3a 6a 4g 5e 4e 6g 6d 4f 6f 6f 4d 4f 6g 3e 3c 3d 5b 6c 65b 67f 67b 56e 56g 72a 30a 67g 56c 65e 3g 5d 3b 3g 4a 5a 5g 6f 6b 5a 5c 5d 5e 6b 5c 6g 6a 3d 4d 4d 3e 5f
496: 16g 17d 57b 76e 67h 21d 18c 30f 4f 30b 30f 5f 5f 4b 5g 6e 4a 5a 4e 4c 4c 4a 5a 5e 4e 5g 3f 6a 6c 5f 3e 4d 4c 3b 4d 4c 5a 4e 6d 5d 3e 5g 61d 61h 5f 28b 30a 28a 4c 4c 3a 6b 3f 4c 3e 3c 5g 3f 4f 3f 5e 5c 6e 5g 3d 3c 3g 6g 6c 6f 65d 67h 78b 59b 59a 56b 24a 74b 72f 4a 6d 6a 4f 5c 3a 6e 4b 3f 6d 4b 3b 5b 3c 4a 6a 6g 5e 4f 6a 4g 4g 5a
504: 54b 54a 57d 76a 56e 74a 19c 24d 30a 24e 30f 6e 6b 5f 6a 5a 5f 6e 5d 3f 4g 5a 5a 6d 6f 5a 3c 5b 6a 3f 5g 4c 3c 5a 6d 3b 4b 3d 6d 6d 4b 5g 8d 8e 3g 28d 24a 30f 3g 4g 4g 5c 4e 4f 4d 3g 3d 4f 6a 4d 5g 6d 5a 6b 6b 3e 6f 3d 3f 65b 76a 67f 74d 74e 74d 72h 30b 78b 76f 5c 5f 4a 5e 4c 5a 4e 5a 6f 4a 6g 3b 3a 5e 3b 3f 3d 4d 6e 3a 5b 5a 3b
512: 75f 75b 15f 15a 59b 74e 19g 21b 19g 20d 30f 4f 3a 4c 3a 4e 3c 6g 6g 4a 4b 5g 6f 3g 6g 4e 6d 6b 6e 6c 6b 3d 5d 6g 4e 6d 5b 3b 3d 4d 28b 28a 28b 28a 3g 3e 28d 28e 5f 3d 5b 5g 3c 6a 4f 4d 4b 5g 6d 4c 6f 5f 4f 6e 6c 6d 3g 3f 3e 76b 57b 67h 74b 78a 67a 28e 72b 59e 57d 76a 65a 3e 5c 4c 4c 3a 4c 4g 5e 6e 5d 4e 5g 4e 5b 6d 3f 6g 5b 6d 3b 4g
520: 54d 54e 14c 14c 78f 21g 19b 21c 19e 20d 30f 3a 3b 3b 6b 5g 3a 6e 6d 3b 4f 5b 5d 4b 5b 3d 3a 4c 5d 6d 6a 6c 5e 4d 3c 65b 76a 72a 30a 28a 28d 28e 30b 30f 3f 3c 28b 28a 3a 5c 6a 3e 5e 4b 5g 6e 4a 3e 5e 3b 4c 3b 4g 5b 6a 6a 4a 3a 4b 76b 76f 30b 74d 56c 65e 6f 76b 59b 59a 16a 76f 5g 4a 4g 4e 3b 6b 3e 4g 4b 4f 6a 6e 6b 3b 6b 5f 5d 6a 3g 5a 3b
528: 75e 54a 17b 17a 78f 20d 20a 19f 20e 21g 30f 4c 4f 6g 5b 6c 5g 6e 5g 3g 5g 3e 5g 5b 5e 3g 4f 6g 5g 4e 4b 6a 4a 6a 3b 76b 59b 74e 20f 30f 28b 30a 24e 30f 28b 28a 28d 28e 28b 28a 6f 6c 6g 3g 6a 6b 3b 4g 6f 6g 6e 3e 5f 3b 3c 5c 5c 5g 5g 76b 76f 30b 18d 67b 72a 28a 76b 78f 78b 57b 65e 4f 4a 4b 6f 3c 4c 4b 6g 3c 5d 4e 5a 6b 3f 5b 4a 5a 4f 6g 3b 6g
536: 1f 60d 54a 14f 53b 23a 19d 19d 20b 20c 30f 4f 5f 4a 6b 3c 4e 4d 6c 3e 5a 5d 4a 3d 4c 4b 4g 3d 6a 5a 3g 6d 3g 3d 65b 57e 78f 21f 20g 24d 24e 21c 18e 24d 24e 24d 28a 6a 30b 30f 6g 3e 4g 5d 6a 6e 3g 3e 6b 4d 5e 5c 5b 3g 4a 3e 3e 6a 5d 76b 57d 56e 74a 74d 74e 30f 76b 56b 56f 56d 28a 3e 5d 3g 6c 5e 3e 6b 3c 6a 4a 5f 3f 6b 3g 5c 3d 6c 6f 5a 4g 6b
544: 1g 1e 75b 16f 75f 29b 19f 19a 21f 21a 30f 3a 3g 6d 3b 5f 5e 4f 3f 5f 5g 4c 3e 5d 4e 6d 3f 3b 5e 5d 4b 5f 3e 6b 76b 59b 74e 18d 21d 18a 21c 21c 18g 21a 19g 19e 30f 5a 72b 56g 76a 76a 76a 76a 61a 41c 47a 47a 47a 44a 3c 4f 3e 5e 4g 8b 8a 5b 8b 51f 14g 59b 74e 19d 24b 28e 76b 76f 65d 72e 28e 6c 3b 4b 6f 5c 5a 4a 3d 5c 4f 5e 4d 3c 4a 4d 5b 3f 3e 3d 5f 6g
552: 2d 0d 75b 15f 75f 29b 21e 18g 23b 23a 30f 5f 4f 4b 3f 3d 5e 3c 6a 4f 4d 3e 6b 5g 5a 3d 6g 5e 4f 4c 3a 5g 4e 4a 76b 78f 21g 21a 19c 19b 18d 20b 20b 18f 19b 18d 24d 30a 67g 56c 76e 76e 57a 11e 52d 36e 34f 33f 34g 38d 44a 4d 4a 5a 4g 8d 8e 65b 64f 71d 59a 59d 74a 20a 24d 28a 65d 65e 4f 6f 6e 4b 5b 3e 5g 3g 3c 5d 5b 3c 6f 6a 5e 5c 4g 4b 5g 6b 3g 4g 5a 5b
560: 2b 60b 54e 13d 75f 29b 19d 18b 29f 29b 30f 5f 5d 5a 3e 6f 3e 6a 5b 6f 5a 3e 5e 3g 3b 5f 3g 5f 6b 6d 5d 4f 6f 5b 61d 63h 21b 20b 19c 20c 19e 20g 19f 20a 21d 20a 18a 18f 74b 56g 76a 76a 57e 58b 70e 31e 34g 33a 33d 38b 44e 5b 4f 6e 4f 6f 65b 57e 75f 29b 74d 59a 56b 30e 24a 30f 6c 65b 76a 65a 4c 3b 5c 3e 3e 6b 4f 6e 4d 5d 3e 3g 6a 5a 4e 4a 6b 5e 4f 6f 4a 5c
568: 75a 54e 15d 13f 75f 29b 20f 19a 29f 25d 26h 3f 5g 4c 5e 4g 4g 3c 5b 4e 6c 4b 6b 3c 6b 5f 5g 5c 3d 3f 4d 6e 6e 3g 7b 29b 20g 21b 21a 19d 18e 18c 20e 21f 21b 18g 20d 18d 74d 59a 10f 15f 15d 52b 36a 31f 33d 34d 32f 47f 8b 61c 65a 5a 6e 3a 65d 57a 75f 29b 21a 78b 76f 65b 56e 72f 5a 76b 57b 65e 6b 4b 5f 6f 3c 6c 6g 4d 4g 4g 4a 5f 3d 4f 3a 6b 4f 4f 6d 3g 6c 4c
576: 15f 13e 15a 16g 75f 29b 21f 20g 29f 2g 7f 4b 4f 4e 4g 6d 5f 4b 3g 3e 3f 3b 6f 6c 3g 6d 4f 6e 5e 5d 5f 4e 4a 5a 26b 23e 20g 19c 18c 20c 20c 20e 21g 21d 20b 19c 21b 18b 74b 59e 16g 16f 15f 75f 46b 33f 33e 31c 32g 47f 8d 61g 65e 5f 65b 65a 5a 76b 75f 29b 21a 78b 56d 67g 78e 72h 3a 65d 65e 3b 3d 3e 5a 4e 5e 4e 5a 6b 6a 4d 5a 5d 6c 5c 5b 4c 5e 3c 6a 5d 4c 3e
584: 17f 15g 16c 17d 75f 29b 21b 20d 29f 1f 7f 5c 3b 3d 3e 6a 5a 5e 3e 4g 6a 4e 4d 5b 6d 5d 3d 5d 6d 3a 3a 5d 3e 3a 30b 21g 21f 21c 19b 19c 18f 19e 18g 24b 24a 19d 24b 30e 72g 76e 76e 76e 76e 61e 41g 47e 47e 47e 47e 44e 6b 8b 61c 65a 65d 65e 5a 76b 75f 29b 74b 59e 78f 18d 74b 72f 5d 6b 6d 6d 5b 4b 4f 6c 6e 6g 6g 6b 5c 4f 5a 3d 4e 3g 5f 4b 6e 5f 6d 5e 5g 5b
592: 14g 17d 14f 54b 60e 25d 23a 18g 29f 25b 26f 3d 5a 3g 5b 3c 3g 6c 5c 5g 6c 3b 3b 6d 3a 6b 5c 6f 6b 6c 5d 4f 4c 3e 30b 18c 20c 21c 21d 21g 21g 20e 20e 24d 24e 20e 30f 28b 30a 28a 4d 6e 4e 3a 3c 6b 3a 3a 6c 4a 3e 7b 75b 76f 5a 65b 76a 57e 75f 25d 71g 53a 74e 20e 78b 76f 5e 4c 6e 4g 4e 4d 4d 5a 5b 4b 5c 4e 3g 4a 4e 3d 4d 5a 3a 6g 6c 6b 3f 5e 6a 4a
600: 15e 15g 15c 53d 29a 25a 25d 29e 25e 25d 26h 4g 3c 5e 4d 6e 3e 4d 3c 4a 6c 4d 6d 5f 6a 6c 3f 6b 4b 5g 5d 4e 5a 28b 24e 19f 20c 19d 19g 18f 24b 30e 24a 19d 20d 24b 28e 30b 24b 28e 6d 4e 3a 6e 6a 3g 5g 4e 4c 3d 6b 61b 54e 76f 65b 57e 14f 59b 63e 25a 1e 25d 22a 67c 59e 76f 3g 3f 5g 6g 5e 6c 5c 3c 5d 5c 3c 4b 5d 6d 6d 4b 3b 4e 5b 3f 6e 6a 6a 6d 6e 5c
```

End of map.
