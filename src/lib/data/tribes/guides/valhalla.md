# Valhalla (Starsiege: Tribes map)

A description of the Valhalla map from Starsiege: Tribes (1998), for rebuilding it in another game or engine. The values come from the game's own mission, terrain and model files. Lengths are in meters and angles in radians unless noted.

Sections: 1 Overview, 2 Coordinates, 3 Environment, 4 Objects, 5 Buildings, 6 Shapes, 7 Textures, 8 Files and formats, 9 Terrain. The last line is "End of map."; if it is missing, this copy was cut short.

## 1. Overview

- Map id: `valhalla`
- Mission type: Capture and Hold, C&H
- Score limit: 300
- World: ice (palette `ice.day`)
- Play area: x -141 to 559, y -685 to 15
- Preview: https://clanorb.com/tribes?map=valhalla

Briefing from the game:

> Mission Type: Capture and Hold
>
> Planet: Ymir
>
> Weather: Clear
>
> Time of Day: Day
>
> Number of Teams: 2
>
> Briefing: On the snowy crags of Ymir do the Blood Eagle and Diamond Sword battle. Three towers are hidden within the icy spires near each team's dropship. Each team must find and control these locations to gain points. The first team to reach 300 is the victor!

Named places:

| Place | Team | Position x, y, z |
| --- | --- | --- |
| Blood Eagle base | Blood Eagle | 172, -655, 76 |
| Diamond Sword base | Diamond Sword | 335, -66, 32 |
| C Tower | none | 262, -385, 85 |
| E Tower | none | 484, -386, 82 |
| W Tower | none | 21, -229, 48 |

## 2. Coordinates

- Right-handed, z up: x is east, y is north, z is height. 1 unit is 1 m.
- Rotations are `rx, ry, rz`. A point `v` of a model lands at `position + Rz(rz) · Rx(rx) · Ry(ry) · v`, each a standard right-handed rotation matrix.
- For a y-up engine, use `(x, z, -y)`. The building vertices in `interiors.bin` are already stored that way.
- Scale reference: a player in light armor is 2.2 m tall, runs at 11 m/s and jets forward at up to 22 m/s.

## 3. Environment

- Direction to the sun: (-0.577, -0.577, 0.577), azimuth -135° clockwise from north, 35.3° above the horizon.
- Sunlight RGB (0 to 1): 0.5, 0.5, 0.5
- Ambient light RGB (0 to 1): 0.4, 0.4, 0.4
- Haze: starts at 150 m and is solid at 275 m, the view distance. Colour #d6e1e8.
- Sky: no texture, a solid #d6e1e8.
- Weather: snow, intensity 1 (0 to 1), wind (0.2, 0.3, -35) in x, y, z.
- Gravity: (0, 0, -20) m/s².

## 4. Objects

Everything the mission places. "Team" is the side that owns it at the start; "none" is neutral or capturable. "Group" is the mission folder it sits in: objects that share one, such as a tower, its switch and its turrets, belong together.

### Buildings and rocks (5)

"Model" is listed in section 5.

| Model | Name | Team | Group | Position x, y, z | Rotation rx, ry, rz |
| --- | --- | --- | --- | --- | --- |
| GBEdrop | gbedrop1 | Blood Eagle | - | 172.44, -655.93, 76.86 | 0, 0, -2.9399 |
| GDSdrop | gdsdrop1 | Diamond Sword | - | 335.76, -66.6, 32.81 | 0, 0, 3.1231 |
| BETower1 | BETower11 | none | towers / Tower1 | 262.28, -385.65, 80.82 | 0, 0, -1.6715 |
| BETower1 | BETower11 | none | towers / Tower2 | 484.64, -386.47, 76.78 | 0, 0, -1.582 |
| BETower1 | BETower11 | none | towers / Tower3 | 21.4, -229.13, 43.08 | 0, 0, 1.057 |

### Equipment, turrets and items (47)

"Type" is described in section 6.

| Type | Name | Team | Group | Position x, y, z | Rotation rx, ry, rz |
| --- | --- | --- | --- | --- | --- |
| AmmoStation | Base Ammo #1 | Blood Eagle | DropPoints | 151.79, -651.39, 86.09 | 0, 0, 1.0599 |
| AmmoStation | Base Ammo #2 | Blood Eagle | DropPoints | 191.7, -643.18, 86.11 | 0, 0, -0.52 |
| InventoryStation | Base Inventory #1 | Blood Eagle | DropPoints | 183.32, -673.84, 83.86 | 0, 0, -2.9598 |
| InventoryStation | Base Inventory #2 | Blood Eagle | DropPoints | 174.66, -675.76, 83.86 | 0, 0, -2.9199 |
| InventoryStation | Base Inventory #3 | Blood Eagle | DropPoints | 184.76, -660.46, 91.61 | 0, 0, -1.3799 |
| InventoryStation | Base Inventory #4 | Blood Eagle | DropPoints | 186.77, -670.63, 91.55 | 0, 0, -1.3799 |
| HOnePanel | DisplayH11 | Blood Eagle | DropPoints | 185.89, -660.07, 93.62 | 0, 0, -1.3599 |
| VOnePanel | DisplayV11 | Blood Eagle | DropPoints | 185.86, -660.08, 96.14 | 0.0196, -1.577, -1.3598 |
| VOnePanel | DisplayV11 | Blood Eagle | DropPoints | 186.27, -662.04, 96.15 | 0, -1.5709, -1.3592 |
| CommandStation | Base Command | Blood Eagle | DropPoints | 169.25, -657.82, 91.61 | 0, 0, 0.2 |
| plasmaTurret | Base Plasma Turret #1 | Blood Eagle | - | 130.77, -590.05, 77.56 | 0, 0, 0.3368 |
| plasmaTurret | Base Plasma Turret #2 | Blood Eagle | - | 148.06, -636.84, 96.7 | 0.0062, 0.0156, 0.1614 |
| IndoorTurret | Base Indoor Turret | Blood Eagle | - | 171.25, -650.03, 91.11 | 0, -3.1415, 0.22 |
| MediumPulseSensor | Base Pulse Sensor | Blood Eagle | - | 171.32, -651.24, 96.86 | 0, 0, 0.18 |
| RepairPack | RepairPack1 | Blood Eagle | - | 170.5, -668.4, 92.41 | 0, 0, 0 |
| VTwoPanel | DisplayV21 | Blood Eagle | Panels | 187.99, -670.37, 96.09 | 0, -1.5707, -1.3399 |
| VTwoPanel | DisplayV21 | Blood Eagle | Panels | 188.4, -672.33, 96.12 | 0, -1.5707, -1.3599 |
| BluePanel | BluePanel1 | Blood Eagle | Panels | 187.92, -670.41, 93.62 | 0, 0, -1.3599 |
| plasmaTurret | Base Plasma Turret #1 | Diamond Sword | - | 305.39, -96.35, 36.76 | 0, 0, 2.7236 |
| plasmaTurret | Base Plasma Turret #2 | Diamond Sword | - | 327.57, -74.37, 64.61 | 0, 0, 3.0967 |
| AmmoStation | Base Ammo #1 | Diamond Sword | - | 321.63, -71.27, 40.26 | 0, 0, 2.2999 |
| AmmoStation | Base Ammo #2 | Diamond Sword | - | 349.88, -72.06, 40.2 | 0, 0, -2.3599 |
| InventoryStation | Base Inventory #1 | Diamond Sword | - | 321.79, -66.73, 46.81 | 0, 0, 3.1231 |
| InventoryStation | Base Inventory #2 | Diamond Sword | - | 321.88, -58.21, 46.81 | 0, 0, 0 |
| InventoryStation | Base Inventory #3 | Diamond Sword | - | 349.94, -58.79, 46.81 | 0, 0, -0.04 |
| CommandStation | Base Command | Diamond Sword | - | 349.38, -67.56, 46.81 | 0, 0, 3.0999 |
| IndoorTurret | Base Indoor Turret | Diamond Sword | - | 335.66, -70.55, 44.31 | 0, 3.1415, 3.1031 |
| MediumPulseSensor | Base Pulse Sensor | Diamond Sword | - | 344.44, -75.63, 64.81 | 0, 0, 3.1231 |
| RepairPack | RepairPack1 | Diamond Sword | - | 335.21, -84.56, 48.61 | 0, 0, 0 |
| Generator | Generator | none | - | 245.78, -368.57, 59.76 | 0, 0, 0 |
| TowerSwitch | the Central Tower | none | towers / Tower1 | 262.38, -385.64, 85.83 | 0, 0, -1.7199 |
| ELFturret | Central Elf Turret | none | towers / Tower1 | 280, -398.5, 96.74 | 0, 0, 0 |
| plasmaTurret | Central Plasma Turret #2 | none | towers / Tower1 | 272.42, -348.25, 114.11 | 0, 0, 2.7813 |
| plasmaTurret | Central Plasma Turret #1 | none | towers / Tower1 | 226.94, -400.65, 89.22 | 0, 0, 1.4503 |
| PulseSensor | Central Pulse Sensor #2 | none | towers / Tower1 | 245.4, -407.61, 92.36 | 0, 0, 0 |
| PulseSensor | Central Pulse Sensor #1 | none | towers / Tower1 | 245.44, -354.29, 90.54 | 0, 0, 0 |
| AmmoStation | Central Ammo | none | towers / Tower1 | 282.95, -383.86, 94.36 | 0, 0, -2.0651 |
| TowerSwitch | the East Tower | none | towers / Tower2 | 484.6, -386.54, 82.42 | 0, 0, 1.4399 |
| plasmaTurret | East Plasma Turret | none | towers / Tower2 | 440.66, -351.88, 84.12 | 0, 0, 2.3599 |
| rocketTurret | East Rocket Turret | none | towers / Tower2 | 466.88, -423.91, 112.53 | 0, 0, 0 |
| PulseSensor | East Pulse Sensor | none | towers / Tower2 | 431.03, -392.52, 78.48 | 0, 0, 0 |
| AmmoStation | East Ammo | none | towers / Tower2 | 502.07, -393.45, 84.96 | 0, 0, -2.4999 |
| TowerSwitch | the West Tower | none | towers / Tower3 | 21.4, -229.13, 48.09 | 0, 0, 1.0799 |
| PulseSensor | West Pulse Sensor | none | towers / Tower3 | 57.81, -243, 60.94 | 0, 0, 0 |
| plasmaTurret | West Plasma Turret #1 | none | towers / Tower3 | 80.77, -192.36, 73.69 | 0, 0, 3.0908 |
| plasmaTurret | West Plasma Turret #2 | none | towers / Tower3 | 72.9, -292.53, 70.74 | 0, 0, -0.52 |
| AmmoStation | West Ammo | none | towers / Tower3 | 18.93, -199.78, 43.21 | 0, 0, 0.2 |

### Spawn points (47)

By team and group. Each is (x, y, z, heading rz).

- Blood Eagle, DropPoints / Start: (183.1, -662.6, 84.3, -2.96) (170.7, -664.5, 84.3, -2.92) (178.3, -670.7, 84.3, 0.2) (194.5, -666.6, 84.3, 0.18) (189.9, -647.2, 86.7, 1.8) (153.8, -654.6, 86.7, -1.34) (159.8, -676.7, 91.8, 0.24) (173.3, -674.7, 92, 0.18) (177.8, -673.9, 91.8, 0.2) (181.4, -673.1, 91.8, 0.2) (170, -661, 92, -2.94) (174.3, -663.2, 92, -2.94) (179, -662.9, 92.2, -2.98) (157.5, -666.3, 90.4, 0.12) (173.5, -651.5, 87.1, 0.2) (169.8, -652.3, 86.5, 0.2)
- Blood Eagle, DropPoints / Random: (175.3, -674, 92.2, 0.2) (179, -662.9, 91.8, -2.98) (157.5, -666.3, 89.8, 0.12) (173.5, -651.5, 86.5, 0.2) (169.8, -652.3, 86.3, 0.2)
- Diamond Sword, DropPoints / Start: (347.7, -69, 40.5, 1.56) (323.8, -68.4, 40.9, -1.6) (335.7, -68.3, 40.7, 3.12) (351.1, -84.3, 48, 0) (347.6, -84.3, 48.4, 0) (320, -82.8, 48, 0) (323.3, -83, 48, 0) (337.6, -82.5, 48, 0) (333.6, -82.5, 48, 0) (321.4, -64.9, 47, -1.6) (321.4, -60.5, 47.2, -1.56) (351.3, -61.2, 47.2, 1.56) (351.1, -65.3, 47.2, 1.56) (340.9, -63.5, 47, 0) (335.7, -65.4, 47, 0) (330.8, -63.4, 47.2, 0)
- Diamond Sword, DropPoints / Random: (335.8, -68.4, 47.1, 0) (351.1, -65.3, 47, 1.56) (340.9, -63.5, 47.6, 0) (335.7, -65.4, 47.2, 0) (330.8, -63.4, 47.8, 0)
- none, towers / Tower1 / DropPoints: (273.2, -406.6, 95.1, 0.99) (225.7, -462.8, 82.3, 0) (210.9, -376.2, 79.5, -1.41)
- none, towers / Tower2 / DropPoints: (454.4, -385, 72.9, 1.18)
- none, towers / Tower3 / DropPoints: (-15, -217, 61.8, -1.7)

### Viewpoints (5)

The mission's observer cameras, for comparing a rebuild with the original.

| Camera | Position x, y, z | Pitch (negative looks down) | Heading rz |
| --- | --- | --- | --- |
| Blood Eagle Camera 1 | 177.98, -592.39, 103.71 | 0 | 2.756 |
| Diamond Sword Camera 1 | 313.99, -123.73, 61.4 | 0 | -0.84 |
| Midfield Camera 1 | 180.81, -375.54, 99.18 | 0 | -1.7 |
| Midfield Camera 2 | 400.88, -356.25, 98.86 | 0 | -1.94 |
| Midfield Camera 3 | 67.46, -291.82, 70.64 | 0 | 0.28 |

## 5. Buildings

Sizes are in the model's own axes before its rotation. Textures are listed with their layer in `interiors.png` and the area they cover, largest first. The full geometry, inside and out, is in `interiors.bin` (section 8).

| Model | Placed | Size x × y × z | Min corner | Max corner | Triangles | Textures (layer, m²) |
| --- | --- | --- | --- | --- | --- | --- |
| GBEdrop | 1 | 54 × 57.5 × 23.3 | -27, -32.3, 1.5 | 27, 25.3, 24.8 | 3584 | dropeagle6.bmp (30, 3206), dropeagle4.bmp (28, 2385), dark_ft.bmp (12, 1275), dropeagle2.bmp (37, 862), ext_grey3.bmp (20, 625), idkmetalstrip.bmp (17, 536), dropeagle3.bmp (26, 390), dropeagle7.bmp (31, 343), metal_64b.bmp (25, 328), metal_16b.bmp (24, 328), ext_grey5.bmp (39, 326), ext_grey9.bmp (16, 283), base_cold.bmp (7, 176), base_rock.bmp (18, 168), metal_wt.bmp (11, 168), dropeagle1.bmp (29, 166), ivent.bmp (22, 152), cold_16b.bmp (4, 149), base_steel.bmp (36, 143), cold_32b.bmp (6, 142), idkwindow2.bmp (23, 108), dropeagle5.bmp (38, 105), light_dark.bmp (14, 104), cold_wt.bmp (10, 97), cold_64b.bmp (13, 92), light_cold.bmp (5, 69), dark_32b.bmp (19, 64), igrate.bmp (8, 61), idkvent.bmp (2, 53), iltwindow1.bmp (21, 52), icoil.bmp (3, 51), special_shield.bmp (9, 38), idkwindow1.bmp (0, 34), itube.bmp (1, 23), metal_32b.bmp (15, 18), steel_16b.bmp (27, 9), dsply_had.bmp (33, 8), hdisplay_blue.bmp (35, 8), dsply_vad.bmp (32, 4), dsply_vbd.bmp (34, 4) |
| GDSdrop | 1 | 80 × 52 × 34 | -40, -28, -2 | 40, 24, 32 | 3108 | ds_ablative.bmp (51, 3439), sworddrop3.bmp (46, 2466), ds_bottom.bmp (52, 1557), ext_grey2.bmp (42, 1399), ext_grey3.bmp (20, 806), base.emblem9.bmp (41, 523), ext_grey9.bmp (16, 518), warm_wt.bmp (49, 354), sworddrop5.bmp (47, 301), idkwindow1.bmp (0, 282), ivent.bmp (22, 265), plainemb9.bmp (48, 218), metal_16b.bmp (24, 212), iltwindow1.bmp (21, 175), idkvent.bmp (2, 160), base_rock.bmp (18, 130), cold_16b.bmp (4, 112), idkmetalstrip.bmp (17, 108), itube.bmp (1, 108), special_warm.bmp (50, 91), igrate.bmp (8, 86), sworddrop2.bmp (44, 77), sworddrop1.bmp (45, 46), light_cold.bmp (5, 36), light_dark.bmp (14, 34), cold_32b.bmp (6, 32), light_warm.bmp (43, 28), special_shield.bmp (9, 18), steel_16b.bmp (27, 15), base_steel.bmp (36, 12), sworddrop4.bmp (40, 7) |
| BETower1 | 3 | 24 × 24 × 56 | -12, -12, 0 | 12, 12, 56 | 898 | ext_grey2.bmp (42, 1073), base_marble.bmp (56, 912), ext_grey9.bmp (16, 673), idkwindow1.bmp (0, 593), ext_grey.bmp (61, 576), base_warm.bmp (55, 538), ext_stone6.bmp (58, 129), ext_iron.bmp (60, 68), base.emblem1.bmp (54, 32), dark_wt.bmp (59, 24), warm_ft.bmp (57, 23), base.emblem3.bmp (53, 8), light_warm.bmp (43, 6) |

## 6. Shapes

What each object type in section 4 is. Sizes are at rest, before rotation. The geometry is in `shapes.bin` (section 8) under the shape name; a dash means that file does not have it.

| Type | What it is | Shape | Size x × y × z | Textures (layer) |
| --- | --- | --- | --- | --- |
| AmmoStation | Station that refills ammo | ammounit | 4.4 × 1.7 × 2.4 | amoncmd.bmp (4), amocmd00.bmp (35), redbrown_tex.bmp (0), amun01.bmp (34), red_blink0.bmp (36), blue_blink0.bmp (20) |
| InventoryStation | Station where players change armor, weapons and packs | inventory_sta | 5.2 × 1.8 × 3.6 | amoncmd.bmp (4), amocmd00.bmp (35), sat_up.bmp (42), invtpnl1.bmp (41), red_blink0.bmp (36), blue_blink0.bmp (20) |
| HOnePanel | Wide wall display, decoration | dsply_h1 | 4 × 0.2 × 2 | dsply_ha.bmp (56) |
| VOnePanel | Tall wall display, decoration | dsply_v1 | 1 × 0.2 × 2 | dsply_va3.bmp (50) |
| CommandStation | Station with the commander map, for giving orders and controlling turrets | cmdpnl | 1.5 × 0.5 × 1.9 | amoncmd.bmp (4), cmdlite01.bmp (43), cmdpnl01.bmp (44), amocmd00.bmp (35), pwrgenr1.bmp (2), grn_blink0.bmp (45), blue_blink0.bmp (20) |
| plasmaTurret | Turret that fires plasma | hellfiregun | 2.2 × 4.4 × 4.2 | redbrown_tex.bmp (0), pwrgenr1.bmp (2), amoncmd.bmp (4), hacgun.bmp (3), launcher.bmp (1) |
| IndoorTurret | Small turret mounted inside a base | indoorgun | 1 × 1 × 1.5 | id_flrgun.bmp (7) |
| MediumPulseSensor | Medium sensor that reveals enemies in range | sensor_pulse_med | 3.7 × 2.1 × 4.8 | tekpanel.bmp (9), radar.bmp (13), supply.bmp (11), cylinder_tex.bmp (10) |
| RepairPack | Backpack with a repair gun, for fixing equipment and players | armorpack | 0.4 × 0.2 × 0.5 | armorpack.bmp (75), rlight00.bmp (74), rlite03.bmp (76) |
| VTwoPanel | Tall wall display, decoration | dsply_v2 | 1 × 0.2 × 2 | dsply_vb1.bmp (54) |
| BluePanel | Wall display, decoration | panel_blue | 4 × 0.2 × 2 | display_blue.bmp (62) |
| Generator | Main generator; the equipment it powers stops working when it is destroyed | generator | 2.6 × 3.5 × 3 | pwrgenr1.bmp (2), pglite00.bmp (25), blite04.bmp (26), blue_blink0.bmp (20) |
| TowerSwitch | Switch a player touches to capture the place for their team | tower | 1 × 1 × 2.1 | ext_grey10.bmp (66), base.flag.bmp (72), light00.bmp (67) |
| ELFturret | Turret with a short-range electric beam | chainturret | 2.2 × 2.3 × 1.8 | scorp1.bmp (6), base_tex.bmp (5), tech_plate.bmp (12) |
| PulseSensor | Large rotating radar dish that reveals enemies in range | radar | 5 × 2.3 × 8.7 | radar.bmp (13), tekpanel.bmp (9), tech_plate.bmp (12), base_tex.bmp (5), supply.bmp (11), cylinder_tex.bmp (10) |
| rocketTurret | Turret that fires missiles | missileturret | 3.1 × 4.3 × 5.7 | base_tex.bmp (5), missleturret.bmp (97), shinny_tech.bmp (96), scorp1.bmp (6), tech_plate.bmp (12) |

## 7. Textures

Colours are the mean of each texture, for picking or generating replacements without the images.

### Ground tiles (81)

Image: https://clanorb.com/images/tribes/maps/valhalla/tiles.png. Cells are 64 × 64 px, 16 to a row, numbered from 0 at the top left. One tile covers one 8 × 8 m square.

| Tile | Bitmap | Colour | Share of the ground |
| --- | --- | --- | --- |
| 0 | idddd2.bmp | #dfe7ed | 9.06% |
| 1 | idddd1.bmp | #dde5eb | 8.74% |
| 2 | idddd.bmp | #dee7ec | 7.98% |
| 3 | iffff4.bmp | #e2eaef | 1.45% |
| 4 | iffff3.bmp | #e2eaef | 1.32% |
| 5 | iffff2.bmp | #dfe6eb | 1.41% |
| 6 | iffff.bmp | #e0e7ec | 1.26% |
| 7 | iddff.bmp | #dde5eb | 2.68% |
| 8 | idfff.bmp | #dee5eb | 1.33% |
| 9 | ifddd.bmp | #dde5eb | 2.58% |
| 10 | iyyyy7.bmp | #585045 | 0.8% |
| 11 | iyyyy6.bmp | #595145 | 0.57% |
| 12 | iyyyy5.bmp | #595246 | 0.61% |
| 13 | iyyyy4.bmp | #554d42 | 0.58% |
| 14 | iyyyy3.bmp | #554c40 | 4.37% |
| 15 | iyyyy2.bmp | #554c41 | 4.29% |
| 16 | iyyyy1.bmp | #544c40 | 4.37% |
| 17 | iyyyy.bmp | #534b40 | 3.93% |
| 18 | ixxxx3.bmp | #b4b5b2 | 0.63% |
| 19 | ixxxx2.bmp | #a6a5a0 | 0.58% |
| 20 | ixxxx1.bmp | #adadaa | 0.52% |
| 21 | ixxxx.bmp | #a8a7a3 | 0.58% |
| 22 | idfxx.bmp | #c2c6c7 | 0.05% |
| 23 | idxxx.bmp | #acaca9 | 0.93% |
| 24 | ifxxx.bmp | #acaca9 | 0.04% |
| 25 | ixddd.bmp | #d3dadf | 1.05% |
| 26 | ixdff.bmp | #ced3d6 | 0.04% |
| 27 | ixfdd.bmp | #cdd2d6 | 0.02% |
| 28 | ixfff.bmp | #d5dbdf | 0.05% |
| 29 | ixxdd.bmp | #c2c6c7 | 0.97% |
| 30 | ixxff.bmp | #c3c6c7 | 0.04% |
| 31 | iiiii3.bmp | #d0dddf | 0.05% |
| 32 | iiiii2.bmp | #cddade | 0.05% |
| 33 | iiiii1.bmp | #cbd8db | 0.06% |
| 34 | iiiii.bmp | #c9d6da | 0.07% |
| 35 | idfii.bmp | #d3dde2 | 0.03% |
| 36 | idiii.bmp | #cad7db | 0.09% |
| 37 | idxii.bmp | #c3cbcd | <0.01% |
| 38 | ifiii.bmp | #cbd7db | 0.06% |
| 39 | ifxii.bmp | #c4cbcd | <0.01% |
| 40 | iiddd.bmp | #dae3e9 | 0.06% |
| 41 | iidff.bmp | #d8e1e6 | 0.01% |
| 42 | iidxx.bmp | #bbbebe | 0.01% |
| 43 | iifdd.bmp | #d7e0e6 | 0.03% |
| 44 | iifff.bmp | #dce4e9 | 0.04% |
| 45 | iifxx.bmp | #bdc1c2 | <0.01% |
| 46 | iiidd.bmp | #d6e0e5 | 0.05% |
| 47 | iiiff.bmp | #d4dde2 | 0.04% |
| 48 | iiixx.bmp | #b8bebe | 0.02% |
| 49 | iixdd.bmp | #c9cfd2 | <0.01% |
| 50 | iixff.bmp | #cad0d2 | <0.01% |
| 51 | iixxx.bmp | #ababa8 | 0.01% |
| 52 | ixiii.bmp | #c2cdd0 | 0.02% |
| 53 | idfyy.bmp | #989895 | 0.3% |
| 54 | idiyy.bmp | #929390 | 0.02% |
| 55 | idxyy.bmp | #88857f | 0.58% |
| 56 | idyyy.bmp | #655f56 | 10.22% |
| 57 | ifxyy.bmp | #888680 | <0.01% |
| 58 | ifyyy.bmp | #665f56 | 0.02% |
| 59 | iixyy.bmp | #84827c | <0.01% |
| 60 | iiyyy.bmp | #645e55 | 0.01% |
| 61 | ixyyy.bmp | #615a50 | 0.44% |
| 62 | iyddd.bmp | #c6cbcf | 10.46% |
| 63 | iydff.bmp | #bbbfc0 | 0.25% |
| 64 | iydii.bmp | #b0b6b7 | 0.01% |
| 65 | iydxx.bmp | #9f9f9c | 0.45% |
| 66 | iyfdd.bmp | #babec0 | 0.09% |
| 67 | iyfff.bmp | #c8cccf | 0.08% |
| 68 | iyfii.bmp | #b1b7b7 | <0.01% |
| 69 | iyfxx.bmp | #a09f9c | <0.01% |
| 70 | iyidd.bmp | #b6bbbc | 0.01% |
| 71 | iyiff.bmp | #b7bbbc | <0.01% |
| 72 | iyiii.bmp | #b4bebf | 0.02% |
| 73 | iyxdd.bmp | #abacab | 0.14% |
| 74 | iyxff.bmp | #acadab | <0.01% |
| 75 | iyxii.bmp | #a1a5a3 | <0.01% |
| 76 | iyxxx.bmp | #9b9993 | 0.4% |
| 77 | iyydd.bmp | #989895 | 12.39% |
| 78 | iyyff.bmp | #989895 | 0.03% |
| 79 | iyyii.bmp | #8e908c | 0.03% |
| 80 | iyyxx.bmp | #7e7972 | 0.51% |

### Building textures (62)

Image: https://clanorb.com/images/tribes/maps/valhalla/interiors.png. Cells are 256 × 256 px, 8 to a row, numbered from 0 at the top left. Smaller bitmaps are stretched to fill their cell.

| Layer | Bitmap | Colour |
| --- | --- | --- |
| 0 | idkwindow1.bmp | #262524 |
| 1 | itube.bmp | #403d38 |
| 2 | idkvent.bmp | #2d2d2d |
| 3 | icoil.bmp | #3a302d |
| 4 | cold_16b.bmp | #324558 |
| 5 | light_cold.bmp | #415c6c |
| 6 | cold_32b.bmp | #424a5a |
| 7 | base_cold.bmp | #657495 |
| 8 | igrate.bmp | #3f3d3c |
| 9 | special_shield.bmp | #3a909f |
| 10 | cold_wt.bmp | #434650 |
| 11 | metal_wt.bmp | #30394a |
| 12 | dark_ft.bmp | #757779 |
| 13 | cold_64b.bmp | #3d4756 |
| 14 | light_dark.bmp | #c5bcaf |
| 15 | metal_32b.bmp | #646b78 |
| 16 | ext_grey9.bmp | #636363 |
| 17 | idkmetalstrip.bmp | #383636 |
| 18 | base_rock.bmp | #4e4e50 |
| 19 | dark_32b.bmp | #6b6d70 |
| 20 | ext_grey3.bmp | #4d4d4d |
| 21 | iltwindow1.bmp | #3f3c3a |
| 22 | ivent.bmp | #4a4846 |
| 23 | idkwindow2.bmp | #2b2a29 |
| 24 | metal_16b.bmp | #626773 |
| 25 | metal_64b.bmp | #6b727d |
| 26 | dropeagle3.bmp | #876262 |
| 27 | steel_16b.bmp | #846a18 |
| 28 | dropeagle4.bmp | #58504f |
| 29 | dropeagle1.bmp | #595755 |
| 30 | dropeagle6.bmp | #7b7d7d |
| 31 | dropeagle7.bmp | #7d7e7e |
| 32 | dsply_vad.bmp | #222122 |
| 33 | dsply_had.bmp | #16304c |
| 34 | dsply_vbd.bmp | #3c2b44 |
| 35 | hdisplay_blue.bmp | #222637 |
| 36 | base_steel.bmp | #6e6e6e |
| 37 | dropeagle2.bmp | #747372 |
| 38 | dropeagle5.bmp | #7a7b7b |
| 39 | ext_grey5.bmp | #545554 |
| 40 | sworddrop4.bmp | #413d34 |
| 41 | base.emblem9.bmp | #3a3939 |
| 42 | ext_grey2.bmp | #6d6d6d |
| 43 | light_warm.bmp | #857873 |
| 44 | sworddrop2.bmp | #4c4631 |
| 45 | sworddrop1.bmp | #393834 |
| 46 | sworddrop3.bmp | #303646 |
| 47 | sworddrop5.bmp | #282523 |
| 48 | plainemb9.bmp | #3a3939 |
| 49 | warm_wt.bmp | #655858 |
| 50 | special_warm.bmp | #5f5655 |
| 51 | ds_ablative.bmp | #383937 |
| 52 | ds_bottom.bmp | #404240 |
| 53 | base.emblem3.bmp | #494949 |
| 54 | base.emblem1.bmp | #494949 |
| 55 | base_warm.bmp | #6e5e5f |
| 56 | base_marble.bmp | #b5aea4 |
| 57 | warm_ft.bmp | #646262 |
| 58 | ext_stone6.bmp | #9a9f9f |
| 59 | dark_wt.bmp | #787a7c |
| 60 | ext_iron.bmp | #6f5f5f |
| 61 | ext_grey.bmp | #6a726a |

## 8. Files and formats

All binary files are little-endian. They hold the exact building geometry, textures and baked light, which are too large to print here.

- **Terrain**, https://clanorb.com/data/tribes/maps/valhalla/terrain.bin: 327680 bytes, no header. Four arrays follow one another, each with one entry per square in rows of 256 (index = j × 256 + i):
  1. uint16 height of the square's south-west corner: meters = 0.7 + value / 65535 × 148.4
  2. uint8 baked light at that corner; multiply the tile colour by value / 255
  3. uint8 tile number
  4. uint8 flags: bits 0 to 2 turn the tile (0 to 7 are the letters `a` to `h` in section 9); any of bits 3 to 5 set means a hole
- **Ground tiles**, https://clanorb.com/images/tribes/maps/valhalla/tiles.png
- **Buildings**, https://clanorb.com/data/tribes/maps/valhalla/interiors.bin: a uint32 JSON length, that many bytes of JSON, padding to a multiple of 4 bytes, then all vertices, then all triangle indices as uint32.
  - A vertex is 12 float32: position x, y, z (y up: game x, height, minus game y); texture u, v; texture layer; normal x, y, z; an unused -1; lightmap x, y in pixels (-1, -1 for none).
  - `models[name]` gives `vertex`, `vertices`, `index` and `indices` (firsts and counts). Indices count from the model's own first vertex.
  - `placements` lists every building and every shape that `shapes.bin` has: `pos` (game x, y, z), `rot` (rz), optional `tilt` ([rx, ry]) and `light`.
  - u and v are in whole textures and repeat. v = 0 is the top of the image.
- **Building textures**, https://clanorb.com/images/tribes/maps/valhalla/interiors.png
- **Building lightmaps**, https://clanorb.com/images/tribes/maps/valhalla/lightmaps.png: multiply the texture by the lightmap at pixel (lightmap x, lightmap y + the placement's `light`).
- **Shapes**, https://clanorb.com/data/tribes/base/shapes.bin: the same layout as the buildings file and shared by every map, but vertices are in game axes (z up) and relative to a part. The tenth float is the part's number in `shapes[name].nodes`. Rotate by the node's quaternion `rot` (x, y, z, w), add its `pos`, then do the same with each `parent` until it is -1.
- **Shape textures** in this map's palette, https://clanorb.com/images/tribes/base/shapes/ice.day.png: 256 × 256 px cells, 8 to a row.

This Node script (18 or later, no packages, saved as `.mjs`) downloads the files and writes `valhalla.obj`: one terrain block and every building in place, in game axes (z up). Materials are named `tile_<number>` and `layer_<number>` after the tables in section 7, and each expects its own cell of the image as a repeating texture.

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
const ground = await get('https://clanorb.com/data/tribes/maps/valhalla/terrain.bin');
const heights = new Uint16Array(ground, 0, AREA);
const tiles = new Uint8Array(ground, AREA * 3, AREA);
const flags = new Uint8Array(ground, AREA * 4, AREA);
const corner = (i, j) => [
	ORIGIN + i * 8,
	ORIGIN + j * 8,
	0.7 + (heights[(j % SIZE) * SIZE + (i % SIZE)] / 65535) * 148.4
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

const file = await get('https://clanorb.com/data/tribes/maps/valhalla/interiors.bin');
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
writeFileSync('valhalla.obj', lines.join('\n'));
```

## 9. Terrain

- The ground is a grid of 256 × 256 squares of 8 m. Corner (i, j) is at x = -3072 + 8i, y = -3072 + 8j.
- The block repeats every 2048 m in both directions without end, so wrap i and j into 0 to 255.
- Heights run from 0.7 to 149.1 m and are linear between corners.
- There are no holes.

In the grids below, each row starts with its y and columns run west to east under their x. Rows run south to north down the page.

### Heights of the whole block, every 32 m

In whole meters.

```
y\x -3072 -3040 -3008 -2976 -2944 -2912 -2880 -2848 -2816 -2784 -2752 -2720 -2688 -2656 -2624 -2592 -2560 -2528 -2496 -2464 -2432 -2400 -2368 -2336 -2304 -2272 -2240 -2208 -2176 -2144 -2112 -2080 -2048 -2016 -1984 -1952 -1920 -1888 -1856 -1824 -1792 -1760 -1728 -1696 -1664 -1632 -1600 -1568 -1536 -1504 -1472 -1440 -1408 -1376 -1344 -1312 -1280 -1248 -1216 -1184 -1152 -1120 -1088 -1056
-3072: 74 64 39 47 51 83 60 67 73 40 22 49 46 43 58 75 74 64 39 47 51 83 60 67 73 40 22 49 46 43 58 75 74 64 39 47 51 83 60 67 73 40 22 49 46 43 58 75 74 64 39 47 51 83 60 67 73 40 22 49 46 43 58 75
-3040: 68 25 5 5 32 68 66 89 89 53 44 35 21 38 88 82 68 25 5 5 32 68 66 89 89 53 44 35 21 38 88 82 68 25 5 5 32 68 66 89 89 53 44 35 21 38 88 82 68 25 5 5 32 68 66 89 89 53 44 35 21 38 88 82
-3008: 61 25 6 26 42 66 80 76 98 88 51 46 21 49 83 95 62 25 6 26 42 66 80 76 98 88 51 46 21 49 83 95 62 25 6 26 42 66 80 76 98 88 51 46 21 49 83 95 62 25 6 26 42 66 80 76 98 88 51 46 21 49 83 95
-2976: 71 46 51 64 70 69 53 80 101 90 73 35 12 61 95 106 72 46 51 64 70 69 53 80 101 90 73 35 12 61 95 106 72 46 51 64 70 69 53 80 101 90 73 35 12 61 95 106 72 46 51 64 70 69 53 80 101 90 73 35 12 61 95 106
-2944: 101 76 84 91 79 73 81 80 83 96 80 34 20 73 73 79 100 76 84 91 79 73 81 80 83 96 80 34 20 73 73 79 100 76 84 91 79 73 81 80 83 96 80 34 20 73 73 79 100 76 84 91 79 73 81 80 83 96 80 34 20 73 73 79
-2912: 114 91 96 91 86 75 75 71 96 103 80 30 36 66 83 103 115 91 96 91 86 75 75 71 96 103 80 30 36 66 83 103 115 91 96 91 86 75 75 71 96 103 80 30 36 66 83 103 115 91 96 91 86 75 75 71 96 103 80 30 36 66 83 103
-2880: 122 97 86 78 56 70 64 89 111 99 43 26 22 71 115 126 123 97 86 78 56 70 64 89 111 99 43 26 22 71 115 126 123 97 86 78 56 70 64 89 111 99 43 26 22 71 115 126 123 97 86 78 56 70 64 89 111 99 43 26 22 71 115 126
-2848: 111 66 67 60 40 63 84 84 88 96 51 38 48 94 126 132 112 66 67 60 40 63 84 84 88 96 51 38 48 94 126 132 112 66 67 60 40 63 84 84 88 96 51 38 48 94 126 132 112 66 67 60 40 63 84 84 88 96 51 38 48 94 126 132
-2816: 63 48 49 34 51 82 90 85 90 63 51 66 70 75 90 84 64 48 49 34 51 82 90 85 90 63 51 66 70 75 90 84 64 48 49 34 51 82 90 85 90 63 51 66 70 75 90 84 64 48 49 34 51 82 90 85 90 63 51 66 70 75 90 84
-2784: 62 45 69 46 59 84 85 74 64 58 66 81 55 37 52 51 61 45 69 46 59 84 85 74 64 58 66 81 55 37 52 51 61 45 69 46 59 84 85 74 64 58 66 81 55 37 52 51 61 45 69 46 59 84 85 74 64 58 66 81 55 37 52 51
-2752: 58 54 65 67 48 68 80 56 63 65 95 67 40 30 51 43 59 54 65 67 48 68 80 56 63 65 95 67 40 30 51 43 59 54 65 67 48 68 80 56 63 65 95 67 40 30 51 43 59 54 65 67 48 68 80 56 63 65 95 67 40 30 51 43
-2720: 62 67 67 48 31 41 63 64 69 68 69 54 50 56 71 58 62 67 67 48 31 41 63 64 69 68 69 54 50 56 71 58 62 67 67 48 31 41 63 64 69 68 69 54 50 56 71 58 62 67 67 48 31 41 63 64 69 68 69 54 50 56 71 58
-2688: 78 73 57 34 47 74 72 66 50 38 51 50 55 81 95 79 77 73 57 34 47 74 72 66 50 38 51 50 55 81 95 79 77 73 57 34 47 74 72 66 50 38 51 50 55 81 95 79 77 73 57 34 47 74 72 66 50 38 51 50 55 81 95 79
-2656: 96 74 76 60 68 69 80 50 34 29 39 44 50 99 128 105 95 74 76 60 68 69 80 50 34 29 39 44 50 99 128 105 95 74 76 60 68 69 80 50 34 29 39 44 50 99 128 105 95 74 76 60 68 69 80 50 34 29 39 44 50 99 128 105
-2624: 96 87 87 65 79 95 97 72 32 19 20 13 41 87 109 83 95 87 87 65 79 95 97 72 32 19 20 13 41 87 109 83 95 87 87 65 79 95 97 72 32 19 20 13 41 87 109 83 95 87 87 65 79 95 97 72 32 19 20 13 41 87 109 83
-2592: 70 88 77 68 68 108 80 51 41 24 9 47 50 68 65 63 70 88 77 68 68 108 80 51 41 24 9 47 50 68 65 63 70 88 77 68 69 108 80 51 41 24 9 47 50 68 65 63 70 88 77 68 68 108 80 51 41 24 9 47 50 68 65 63
-2560: 74 65 40 47 50 82 61 66 73 40 22 49 47 43 58 76 73 65 40 47 50 82 61 66 73 40 22 49 47 43 58 76 73 65 40 47 55 75 61 66 73 40 22 49 47 43 58 76 73 65 40 47 50 82 61 66 73 40 22 49 47 43 58 76
-2528: 68 25 5 5 32 68 66 89 89 53 44 35 21 38 88 82 68 25 5 5 32 68 66 89 89 53 44 35 21 38 88 82 68 25 5 5 32 68 66 89 89 53 44 35 21 38 88 82 68 25 5 5 32 68 66 89 89 53 44 35 21 38 88 82
-2496: 61 25 6 26 42 66 80 76 98 88 51 46 21 49 83 95 62 25 6 26 42 66 80 76 98 88 51 46 21 49 83 95 62 25 6 26 42 66 80 76 98 88 51 46 21 49 83 95 62 25 6 26 42 66 80 76 98 88 51 46 21 49 83 95
-2464: 71 46 51 64 70 69 53 80 101 90 73 35 12 61 95 106 72 46 51 64 70 69 53 80 101 90 73 35 12 61 95 106 72 46 51 64 70 69 53 80 100 90 73 35 12 61 95 106 72 46 51 64 70 69 53 80 101 90 73 35 12 61 95 106
-2432: 101 76 84 91 79 73 81 80 83 96 80 34 20 73 73 79 100 76 84 91 79 73 81 80 83 96 80 34 20 73 73 79 100 76 84 91 79 73 81 81 83 96 72 39 20 73 73 79 100 76 84 91 79 73 81 80 83 96 80 34 20 73 73 79
-2400: 114 91 96 91 86 75 75 71 96 103 80 30 36 66 83 103 115 91 96 91 86 75 75 71 96 103 80 30 36 66 83 103 115 91 96 91 86 75 75 71 96 103 80 30 36 63 83 103 115 91 96 91 86 75 75 71 96 103 80 30 36 66 83 103
-2368: 122 97 86 78 56 70 64 89 111 99 43 26 22 71 115 126 123 97 86 78 56 70 64 89 111 99 43 26 22 71 115 126 123 97 86 78 56 70 64 89 111 99 43 26 29 71 115 126 123 97 86 78 56 70 64 89 111 99 43 26 22 71 115 126
-2336: 111 66 67 60 40 63 84 84 88 96 51 38 48 94 126 132 112 66 67 60 40 63 84 84 88 96 51 38 48 94 126 132 112 66 67 60 40 63 84 84 88 96 51 38 48 94 126 132 112 66 67 60 40 63 84 84 88 96 51 38 48 94 126 132
-2304: 63 48 49 34 51 82 90 85 90 63 51 66 70 75 90 84 64 48 49 34 51 82 90 85 90 63 51 66 70 75 90 84 64 48 49 36 51 82 90 84 90 63 51 66 70 75 90 84 70 48 49 34 51 82 90 85 90 63 51 66 70 75 90 84
-2272: 62 45 69 46 59 84 85 74 64 58 66 81 55 37 52 51 61 45 69 46 59 84 85 74 64 58 66 81 55 37 52 51 58 46 69 46 59 84 85 74 64 59 66 81 55 37 51 51 61 45 69 46 59 84 85 74 64 58 66 81 55 37 52 51
-2240: 58 54 65 67 48 68 80 56 63 65 95 67 40 30 51 43 59 54 65 67 48 68 80 56 63 65 95 67 40 30 51 44 59 54 65 67 48 68 80 56 63 65 95 67 39 30 52 43 59 54 65 67 48 68 80 56 63 65 95 67 40 30 51 43
-2208: 62 67 67 48 31 41 63 64 69 68 69 54 50 56 71 58 62 67 67 48 31 41 63 64 69 68 69 54 50 56 71 58 62 67 67 48 31 41 63 64 69 68 69 54 50 56 71 58 62 67 67 48 31 41 63 64 69 68 69 54 50 56 71 58
-2176: 78 73 57 34 47 74 72 66 50 38 51 50 55 81 95 79 77 73 57 34 47 74 72 66 50 38 51 50 55 81 95 79 77 73 57 34 47 74 72 66 50 39 51 50 55 81 95 79 77 73 57 34 47 74 72 66 50 38 51 50 55 81 95 79
-2144: 96 74 76 60 68 69 80 50 34 29 39 44 50 99 128 105 95 74 76 60 68 69 80 50 34 29 39 44 50 99 128 105 95 74 76 60 68 69 80 50 34 29 39 44 50 99 128 105 95 74 76 60 68 69 80 50 34 29 39 44 50 99 128 105
-2112: 96 87 87 65 79 95 97 72 32 19 20 13 41 87 109 83 95 87 87 65 79 95 97 72 32 19 20 13 41 87 109 83 95 87 87 65 79 95 97 72 32 19 20 13 41 87 109 83 95 87 87 65 79 95 97 72 32 19 20 13 41 87 109 83
-2080: 70 88 77 68 68 108 80 51 41 24 9 47 50 68 65 63 70 88 77 68 68 108 80 51 41 24 9 47 50 68 65 63 70 88 77 68 68 108 80 51 41 24 9 47 50 68 65 63 70 88 77 68 68 108 80 51 41 24 9 47 50 68 65 63
-2048: 74 65 40 47 50 82 61 66 73 40 22 49 47 43 58 76 73 65 40 47 50 82 61 66 73 40 22 49 47 43 58 76 73 65 40 47 50 82 61 66 73 40 22 49 47 43 58 76 73 65 40 47 50 82 61 66 73 40 22 49 47 43 58 76
-2016: 68 25 5 5 32 68 66 89 89 53 44 35 21 38 88 82 68 25 5 5 32 68 66 89 89 53 44 35 21 38 88 82 68 25 5 5 32 68 66 89 89 53 44 35 21 38 88 82 68 25 5 5 32 68 66 89 89 53 44 35 21 38 88 82
-1984: 61 25 6 26 42 66 80 76 98 88 51 46 21 49 83 95 62 25 6 26 42 66 80 76 98 88 51 46 21 49 83 95 62 25 6 26 42 66 80 76 98 88 51 46 21 49 83 95 62 25 6 26 42 66 80 76 98 88 51 46 21 49 83 95
-1952: 71 46 51 64 70 69 53 80 101 90 73 35 12 61 95 106 72 46 51 64 70 69 53 80 101 90 73 35 12 61 95 106 72 46 51 64 70 69 53 80 101 90 73 35 12 61 95 106 72 46 51 64 70 69 53 80 101 90 73 35 12 61 95 106
-1920: 101 76 84 91 79 73 81 80 83 96 80 34 20 73 73 79 100 76 84 91 79 73 81 80 83 96 80 34 20 73 73 79 100 76 84 91 79 73 81 80 83 96 80 34 20 73 73 79 100 76 84 91 79 73 81 80 83 96 80 34 20 73 73 79
-1888: 114 91 96 91 86 75 75 71 96 103 80 30 36 66 83 103 115 91 96 91 86 75 75 71 96 103 80 30 36 66 83 103 115 91 96 91 86 75 75 71 96 103 80 30 36 66 83 103 115 91 96 91 86 75 75 71 96 103 80 30 36 66 83 103
-1856: 122 97 86 78 56 70 64 89 111 99 43 26 22 71 115 126 123 97 86 78 56 70 64 89 111 99 43 26 22 71 115 126 123 97 86 78 56 70 64 89 111 99 43 26 22 71 115 126 123 97 86 78 56 70 64 89 111 99 43 26 22 71 115 126
-1824: 111 66 67 60 40 63 84 84 88 96 51 38 48 94 126 132 112 66 67 60 40 63 84 84 88 96 51 38 48 94 126 132 112 66 67 60 40 63 84 84 88 96 51 38 48 94 126 132 112 66 67 60 40 63 84 84 88 96 51 38 48 94 126 132
-1792: 63 48 49 34 51 82 90 85 90 63 51 66 70 75 90 84 64 48 49 34 51 82 90 85 90 63 51 66 70 75 90 84 64 48 49 34 51 82 90 85 90 63 51 66 70 75 90 84 64 48 49 34 51 82 90 85 90 63 51 66 70 75 90 84
-1760: 62 45 69 46 59 84 85 74 64 58 66 81 55 37 52 51 61 45 69 46 59 84 85 74 64 58 66 81 55 37 52 51 61 45 69 46 59 84 85 74 64 58 66 81 55 37 52 51 61 45 69 46 59 84 85 74 64 58 66 81 55 37 52 51
-1728: 58 54 65 67 48 68 80 56 63 65 95 67 40 30 51 43 59 54 65 67 48 68 80 56 63 65 95 67 40 30 51 43 59 54 65 67 48 68 80 56 63 65 95 67 40 30 51 43 59 54 65 67 48 68 80 56 63 65 95 67 40 30 51 43
-1696: 62 67 67 48 31 41 63 64 69 68 69 54 50 56 71 58 62 67 67 48 31 41 63 64 69 68 69 54 50 56 71 58 62 67 67 48 31 41 63 64 69 68 69 54 50 56 71 58 62 67 67 48 31 41 63 64 69 68 69 54 50 56 71 58
-1664: 78 73 57 34 47 74 72 66 50 38 51 50 55 81 95 79 77 73 57 34 47 74 72 66 50 38 51 50 55 81 95 79 77 73 57 34 47 74 72 66 50 38 51 50 55 81 95 79 77 73 57 34 47 74 72 66 50 38 51 50 55 81 95 79
-1632: 96 74 76 60 68 69 80 50 34 29 39 44 50 99 128 105 95 74 76 60 68 69 80 50 34 29 39 44 50 99 128 105 95 74 76 60 68 69 80 50 34 29 39 44 50 99 128 105 95 74 76 60 68 69 80 50 34 29 39 44 50 99 128 105
-1600: 96 87 87 65 79 95 97 72 32 19 20 13 41 87 109 83 95 87 87 65 79 95 97 72 32 19 20 13 41 87 109 83 95 87 87 65 79 95 97 72 32 19 20 13 41 87 109 83 95 87 87 65 79 95 97 72 32 19 20 13 41 87 109 83
-1568: 70 88 77 68 68 108 80 51 41 24 9 47 50 68 65 63 70 88 77 68 68 108 80 51 41 24 9 47 50 68 65 63 70 88 77 68 68 108 80 51 41 24 9 47 50 68 65 63 70 88 77 68 68 108 80 51 41 24 9 47 50 68 65 63
-1536: 74 65 40 47 50 82 61 66 73 40 22 49 47 43 58 76 73 65 40 47 50 82 61 66 73 40 22 49 47 43 58 76 73 65 40 47 50 82 61 66 73 40 22 49 47 43 58 76 73 65 40 47 50 82 61 66 73 40 22 49 47 43 58 76
-1504: 68 25 5 5 32 68 66 89 89 53 44 35 21 38 88 82 68 25 5 5 32 68 66 89 89 53 44 35 21 38 88 82 68 25 5 5 32 68 66 89 89 53 44 35 21 38 88 82 68 25 5 5 32 68 66 89 89 53 44 35 21 38 88 82
-1472: 61 25 6 26 42 66 80 76 98 88 51 46 21 49 83 95 62 25 6 26 42 66 80 76 98 88 51 46 21 49 83 95 62 25 6 26 42 66 80 76 98 88 51 46 21 49 83 95 62 25 6 26 42 66 80 76 98 88 51 46 21 49 83 95
-1440: 71 46 51 64 70 69 53 80 101 90 73 35 12 61 95 106 72 46 51 64 70 69 53 80 101 90 73 35 12 61 95 106 72 46 51 64 70 69 53 80 101 90 73 35 12 61 95 106 72 46 51 64 70 69 53 80 101 90 73 35 12 61 95 106
-1408: 101 76 84 91 79 73 81 80 83 96 80 34 20 73 73 79 100 76 84 91 79 73 81 80 83 96 80 34 20 73 73 79 100 76 84 91 79 73 81 80 83 96 80 34 20 73 73 79 100 76 84 91 79 73 81 80 83 96 80 34 20 73 73 79
-1376: 114 91 96 91 86 75 75 71 96 103 80 30 36 66 83 103 115 91 96 91 86 75 75 71 96 103 80 30 36 66 83 103 115 91 96 91 86 75 75 71 96 103 80 30 36 66 83 103 115 91 96 91 86 75 75 71 96 103 80 30 36 66 83 103
-1344: 122 97 86 78 56 70 64 89 111 99 43 26 22 71 115 126 123 97 86 78 56 70 64 89 111 99 43 26 22 71 115 126 123 97 86 78 56 70 64 89 111 99 43 26 22 71 115 126 123 97 86 78 56 70 64 89 111 99 43 26 22 71 115 126
-1312: 111 66 67 60 40 63 84 84 88 96 51 38 48 94 126 132 112 66 67 60 40 63 84 84 88 96 51 38 48 94 126 132 112 66 67 60 40 63 84 84 88 96 51 38 48 94 126 132 112 66 67 60 40 63 84 84 88 96 51 38 48 94 126 132
-1280: 63 48 49 34 51 82 90 85 90 63 51 66 70 75 90 84 64 48 49 34 51 82 90 85 90 63 51 66 70 75 90 84 64 48 49 34 51 82 90 85 90 63 51 66 70 75 90 84 64 48 49 34 51 82 90 85 90 63 51 66 70 75 90 84
-1248: 62 45 69 46 59 84 85 74 64 58 66 81 55 37 52 51 61 45 69 46 59 84 85 74 64 58 66 81 55 37 52 51 61 45 69 46 59 84 85 74 64 58 66 81 55 37 52 51 61 45 69 46 59 84 85 74 64 58 66 81 55 37 52 51
-1216: 58 54 65 67 48 68 80 56 63 65 95 67 40 30 51 43 59 54 65 67 48 68 80 56 63 65 95 67 40 30 51 43 59 54 65 67 48 68 80 56 63 65 95 67 40 30 51 43 59 54 65 67 48 68 80 56 63 65 95 67 40 30 51 43
-1184: 62 67 67 48 31 41 63 64 69 68 69 54 50 56 71 58 62 67 67 48 31 41 63 64 69 68 69 54 50 56 71 58 62 67 67 48 31 41 63 64 69 68 69 54 50 56 71 58 62 67 67 48 31 41 63 64 69 68 69 54 50 56 71 58
-1152: 78 73 57 34 47 74 72 66 50 38 51 50 55 81 95 79 77 73 57 34 47 74 72 66 50 38 51 50 55 81 95 79 77 73 57 34 47 74 72 66 50 38 51 50 55 81 95 79 77 73 57 34 47 74 72 66 50 38 51 50 55 81 95 79
-1120: 96 74 76 60 68 69 80 50 34 29 39 44 50 99 128 105 95 74 76 60 68 69 80 50 34 29 39 44 50 99 128 105 95 74 76 60 68 69 80 50 34 29 39 44 50 99 128 105 95 74 76 60 68 69 80 50 34 29 39 44 50 99 128 105
-1088: 96 87 87 65 79 95 97 72 32 19 20 13 41 87 109 83 95 87 87 65 79 95 97 72 32 19 20 13 41 87 109 83 95 87 87 65 79 95 97 72 32 19 20 13 41 87 109 83 95 87 87 65 79 95 97 72 32 19 20 13 41 87 109 83
-1056: 70 88 77 68 68 108 80 51 41 24 9 47 50 68 65 63 70 88 77 68 68 108 80 51 41 24 9 47 50 68 65 63 70 88 77 68 68 108 80 51 41 24 9 47 50 68 65 63 70 88 77 68 68 108 80 51 41 24 9 47 50 68 65 63
```

### Heights of the play area, every 8 m

Full detail, in decimeters (234 is 23.4 m).

```
y\x -144 -136 -128 -120 -112 -104 -96 -88 -80 -72 -64 -56 -48 -40 -32 -24 -16 -8 0 8 16 24 32 40 48 56 64 72 80 88 96 104 112 120 128 136 144 152 160 168 176 184 192 200 208 216 224 232 240 248 256 264 272 280 288 296 304 312 320 328 336 344 352 360 368 376 384 392 400 408 416 424 432 440 448 456 464 472 480 488 496 504 512 520 528 536 544 552 560
-688: 394 398 397 397 406 417 425 426 495 619 654 571 488 486 523 607 648 640 619 567 546 514 599 633 651 676 695 734 698 637 599 510 426 343 334 386 462 530 548 573 665 701 687 661 621 551 510 546 611 656 691 657 583 583 635 688 761 777 815 815 753 680 564 418 394 398 397 397 406 417 425 426 495 619 654 571 488 486 523 607 648 640 619 567 546 514 599 633 651
-680: 440 443 442 484 511 511 488 488 580 695 695 624 558 487 545 563 577 610 633 662 568 545 637 695 696 722 722 670 600 555 544 458 375 319 307 366 477 484 484 530 628 663 643 620 559 516 561 629 687 680 680 647 646 597 637 713 730 761 761 747 706 604 516 440 440 443 442 484 511 511 488 488 580 695 695 624 558 487 545 563 577 610 633 662 568 545 637 695 696
-672: 481 480 502 511 565 562 562 573 650 681 708 689 605 542 583 557 573 627 622 636 579 597 667 709 709 710 667 594 528 484 477 434 359 301 310 385 464 451 412 492 588 621 634 623 591 620 644 690 760 724 687 728 702 676 676 670 729 734 687 674 610 553 544 518 481 480 502 511 565 562 562 573 650 681 708 689 605 542 583 557 573 627 622 636 579 597 667 709 709
-664: 503 536 549 569 569 544 603 667 753 777 777 723 626 600 593 593 642 642 642 642 639 639 699 709 753 731 683 586 498 436 391 391 392 373 358 393 456 448 441 487 569 598 581 577 609 658 732 792 808 713 673 684 692 667 644 640 663 671 594 577 577 558 535 510 503 536 549 569 569 544 603 667 753 777 777 723 626 600 593 593 642 642 642 642 639 639 699 709 753
-656: 521 521 555 557 537 537 682 761 870 919 875 814 726 628 628 640 679 666 669 666 679 678 685 690 709 701 645 579 487 422 354 350 386 388 401 446 446 453 535 569 600 622 598 598 644 685 758 796 769 723 678 687 679 608 550 527 537 552 543 543 548 548 511 499 521 521 555 557 537 537 682 761 870 919 875 814 726 628 628 640 679 666 669 666 679 678 685 690 709
-648: 495 483 520 580 590 653 762 812 919 977 944 838 740 704 704 718 740 709 737 702 714 714 695 652 646 634 594 533 456 416 339 333 333 392 454 503 535 592 634 655 655 668 668 668 663 685 701 701 619 619 613 622 585 510 452 452 452 488 488 538 553 547 503 459 495 483 520 580 590 653 762 812 919 977 944 838 740 704 704 718 740 709 737 702 714 714 695 652 646
-640: 510 497 546 604 649 739 812 857 918 949 949 879 848 817 790 790 804 760 774 739 739 743 733 686 663 627 574 481 477 421 339 320 320 374 471 574 653 738 738 765 757 721 721 756 752 690 663 570 574 548 505 472 439 437 381 346 362 451 513 515 518 529 496 492 510 497 546 604 649 739 812 857 918 949 949 879 848 817 790 790 804 760 774 739 739 743 733 686 663
-632: 517 484 537 610 685 768 829 904 915 917 983 948 943 918 903 864 848 809 809 757 697 697 718 719 688 646 569 502 461 408 361 369 381 409 511 646 739 805 813 789 781 776 776 776 721 654 526 481 481 437 392 348 316 334 309 270 354 387 481 485 491 491 491 520 517 484 537 610 685 768 829 904 915 917 983 948 943 918 903 864 848 809 809 757 697 697 718 719 688
-624: 438 387 445 542 708 824 880 953 949 952 1008 1026 1026 1019 982 906 859 838 840 823 731 649 645 655 655 647 571 559 513 432 429 445 493 533 636 683 713 747 748 748 815 820 808 752 648 612 532 502 467 402 307 278 227 227 236 264 304 364 438 464 449 415 453 519 438 387 445 542 708 824 880 953 949 952 1008 1026 1026 1019 982 906 859 838 840 823 731 649 645 655 655
-616: 426 426 439 565 745 888 973 1014 1008 1091 1137 1156 1156 1102 1031 899 843 843 885 885 836 761 680 633 664 700 666 612 612 571 551 540 575 615 642 694 683 678 707 707 803 826 796 742 647 586 547 528 467 405 337 313 305 279 279 309 333 389 405 431 429 429 436 448 426 426 439 565 745 888 973 1014 1008 1091 1137 1156 1156 1102 1031 899 843 843 885 885 836 761 680 633 664
-608: 392 462 503 598 759 878 986 1075 1153 1236 1280 1262 1219 1150 1046 922 874 872 948 934 876 818 741 686 735 791 760 680 684 657 604 585 597 646 678 692 657 657 693 794 847 847 798 705 622 507 504 508 478 368 343 343 384 343 285 338 359 368 390 398 424 440 437 392 392 462 503 598 759 878 986 1075 1153 1236 1280 1262 1219 1150 1046 922 874 872 948 934 876 818 741 686 735
-600: 305 379 487 600 750 907 1040 1147 1240 1308 1336 1287 1201 1142 1075 1007 979 960 980 980 920 847 798 777 783 805 805 779 766 654 551 539 566 643 727 728 672 672 704 804 889 889 839 756 628 514 498 517 517 434 376 338 352 309 262 307 336 374 394 394 395 395 382 335 305 379 487 600 750 907 1040 1147 1240 1308 1336 1287 1201 1142 1075 1007 979 960 980 980 920 847 798 777 783
-592: 290 341 456 569 683 881 1064 1171 1265 1321 1321 1257 1134 1071 1071 1067 1029 995 995 996 943 912 878 865 864 854 836 812 744 645 536 524 572 672 767 781 758 739 780 898 951 951 912 811 648 597 580 570 536 469 413 364 313 286 286 280 316 316 310 318 318 344 353 308 290 341 456 569 683 881 1064 1171 1265 1321 1321 1257 1134 1071 1071 1067 1029 995 995 996 943 912 878 865 864
-584: 287 366 446 538 660 838 977 1136 1229 1237 1237 1188 1066 960 946 981 982 982 964 960 911 911 904 867 867 891 869 782 699 666 594 580 628 740 783 785 762 790 938 1045 1054 1019 947 835 719 695 691 643 583 468 366 334 291 291 249 249 259 275 251 234 234 234 254 282 287 366 446 538 660 838 977 1136 1229 1237 1237 1188 1066 960 946 981 982 982 964 960 911 911 904 867 867
-576: 331 364 411 518 658 792 874 988 1091 1130 1092 1017 961 886 830 852 917 932 952 896 854 877 869 869 872 876 874 824 727 685 652 656 722 774 786 814 814 820 946 1074 1080 1001 966 927 812 773 716 636 597 472 323 305 271 245 192 160 160 196 196 137 131 131 133 233 331 364 411 518 658 792 874 988 1091 1130 1092 1017 961 886 830 852 917 932 952 896 854 877 869 869 872
-568: 339 372 418 484 576 747 795 817 899 970 970 900 832 777 747 785 875 923 857 849 865 865 876 926 934 903 853 803 719 657 648 695 760 798 810 821 868 877 1002 1084 1053 1000 1000 924 856 770 653 584 543 430 332 242 211 224 172 101 106 130 125 99 99 133 146 250 339 372 418 484 576 747 795 817 899 970 970 900 832 777 747 785 875 923 857 849 865 865 876 926 934
-560: 373 419 482 539 615 684 702 717 784 799 805 801 738 695 689 741 773 803 791 772 796 863 956 1023 1005 894 847 779 708 692 673 703 748 788 788 894 966 1007 1066 1095 1061 991 911 807 750 666 578 505 418 362 331 271 257 249 179 102 100 109 109 143 158 211 247 326 373 419 482 539 615 684 702 717 784 799 805 801 738 695 689 741 773 803 791 772 796 863 956 1023 1005
-552: 444 452 508 603 641 648 693 725 747 723 703 669 639 639 668 684 749 751 725 718 718 818 928 993 1004 928 844 754 707 670 629 673 730 761 760 835 949 1042 1078 1088 1060 956 826 696 632 599 513 439 349 345 351 346 336 324 226 140 89 84 105 202 268 299 380 420 444 452 508 603 641 648 693 725 747 723 703 669 639 639 668 684 749 751 725 718 718 818 928 993 1004
-544: 500 500 502 557 566 634 682 722 648 648 648 626 591 596 635 705 705 715 704 705 726 780 878 916 929 878 775 714 693 670 676 711 717 698 689 759 919 1031 1081 1079 1023 929 801 640 528 528 514 440 396 412 412 431 431 377 239 174 107 87 94 168 286 364 466 480 500 500 502 557 566 634 682 722 648 648 648 626 591 596 635 705 705 715 704 705 726 780 878 916 929
-536: 488 488 511 519 536 591 648 647 600 585 594 615 578 578 657 694 713 716 690 680 690 768 816 846 809 729 666 635 639 664 680 705 696 703 698 715 846 988 1009 1023 1001 875 791 644 514 472 486 468 469 486 486 502 502 377 273 172 106 105 115 183 344 447 472 488 488 488 511 519 536 591 648 647 600 585 594 615 578 578 657 694 713 716 690 680 690 768 816 846 809
-528: 509 516 502 476 511 541 566 587 587 587 587 608 608 608 653 680 705 705 659 640 727 761 762 793 714 609 560 557 573 590 595 600 632 675 686 682 713 893 958 963 947 839 701 590 484 450 448 529 618 679 663 592 556 445 332 235 124 124 159 275 368 446 477 515 509 516 502 476 511 541 566 587 587 587 587 608 608 608 653 680 705 705 659 640 727 761 762 793 714
-520: 500 500 500 434 434 479 500 531 554 556 576 632 683 687 702 708 691 688 681 681 728 728 712 699 617 523 500 488 489 498 511 509 529 571 615 650 667 723 846 907 899 740 648 570 534 521 508 618 663 706 730 667 585 476 349 292 193 156 184 325 398 434 468 515 500 500 500 434 434 479 500 531 554 556 576 632 683 687 702 708 691 688 681 681 728 728 712 699 617
-512: 479 480 469 407 378 383 427 497 527 546 578 635 700 766 757 735 681 669 735 735 726 709 647 546 449 408 399 379 385 438 466 445 427 466 547 614 671 697 749 809 786 684 610 592 612 640 662 708 708 699 727 719 631 536 404 307 285 217 217 336 370 436 487 487 479 480 469 407 378 383 427 497 527 546 578 635 700 766 757 735 681 669 735 735 726 709 647 546 449
-504: 467 453 393 340 307 333 410 476 546 606 615 669 730 796 771 745 710 710 724 744 689 662 553 395 307 298 285 285 299 342 385 362 362 406 468 526 639 698 717 732 698 668 646 646 723 761 842 846 812 712 687 721 666 571 493 400 338 290 290 342 364 441 476 481 467 453 393 340 307 333 410 476 546 606 615 669 730 796 771 745 710 710 724 744 689 662 553 395 307
-496: 417 369 302 265 263 327 426 511 595 658 658 720 765 773 786 786 775 751 782 741 643 570 428 281 195 151 182 229 230 244 244 244 293 339 400 466 596 673 685 685 659 659 658 695 796 882 888 893 893 808 745 729 672 575 504 458 435 384 369 406 406 438 438 417 417 369 302 265 263 327 426 511 595 658 658 720 765 773 786 786 775 751 782 741 643 570 428 281 195
-488: 321 258 220 272 272 355 448 519 647 718 786 799 790 775 776 805 805 826 785 662 565 452 336 234 133 91 56 110 162 148 90 165 249 297 326 473 600 642 636 625 611 614 643 708 813 912 912 917 965 919 837 741 694 587 504 449 445 420 420 403 388 390 390 338 321 258 220 272 272 355 448 519 647 718 786 799 790 775 776 805 805 826 785 662 565 452 336 234 133
-480: 215 215 212 252 318 318 381 507 651 791 883 867 862 835 819 819 814 820 683 600 499 390 252 206 136 119 53 53 53 36 51 124 189 277 323 441 575 617 678 678 642 642 661 697 749 878 886 886 936 930 886 817 740 628 532 463 439 434 439 442 466 438 354 253 215 215 212 252 318 318 381 507 651 791 883 867 862 835 819 819 814 820 683 600 499 390 252 206 136
-472: 181 187 183 183 273 294 373 455 576 791 856 885 909 897 856 856 800 783 599 531 438 384 217 134 132 91 90 90 76 76 85 124 200 328 350 440 562 644 705 756 739 693 690 690 720 778 824 836 885 931 929 875 798 722 615 543 460 460 489 491 491 453 363 212 181 187 183 183 273 294 373 455 576 791 856 885 909 897 856 856 800 783 599 531 438 384 217 134 132
-464: 207 211 167 137 213 330 386 433 561 728 781 881 930 930 870 809 786 715 620 533 445 346 242 163 74 51 72 72 99 129 140 174 263 345 363 461 558 656 741 760 791 773 714 710 705 740 807 822 913 939 961 935 876 760 678 568 494 492 477 435 440 412 337 274 207 211 167 137 213 330 386 433 561 728 781 881 930 930 870 809 786 715 620 533 445 346 242 163 74
-456: 267 199 127 127 220 353 431 505 641 729 783 856 956 974 887 791 791 692 645 525 419 334 294 168 72 19 47 92 123 165 209 233 319 368 403 452 517 632 723 790 844 844 796 759 743 743 760 821 910 970 970 946 881 832 732 626 530 514 481 481 464 437 386 338 267 199 127 127 220 353 431 505 641 729 783 856 956 974 887 791 791 692 645 525 419 334 294 168 72
-448: 276 243 207 199 253 366 487 584 702 777 830 903 972 1014 952 836 836 762 618 471 359 259 252 158 62 7 59 165 214 232 263 312 366 389 415 479 517 584 662 733 791 831 802 782 758 722 758 850 918 984 978 911 911 927 876 756 623 548 507 507 511 491 460 372 276 243 207 199 253 366 487 584 702 777 830 903 972 1014 952 836 836 762 618 471 359 259 252 158 62
-440: 284 193 201 221 271 432 539 694 785 856 941 992 1059 1087 1030 917 909 787 662 546 424 310 224 142 106 106 141 244 330 348 383 413 452 489 514 574 574 622 643 669 733 748 726 800 764 774 830 896 948 964 975 975 969 978 969 878 757 648 598 568 476 476 486 396 284 193 201 221 271 432 539 694 785 856 941 992 1059 1087 1030 917 909 787 662 546 424 310 224 142 106
-432: 248 144 141 147 314 451 554 714 825 932 1030 1065 1122 1140 1072 1007 927 805 650 546 423 298 213 221 241 275 275 331 383 458 498 498 517 586 630 663 663 657 651 650 650 650 650 664 803 834 881 931 969 965 991 1007 1003 985 985 936 853 739 657 589 523 469 469 350 248 144 141 147 314 451 554 714 825 932 1030 1065 1122 1140 1072 1007 927 805 650 546 423 298 213 221 241
-424: 159 130 101 117 303 456 560 702 830 908 1026 1059 1120 1145 1117 1019 915 808 692 585 447 398 306 328 372 423 423 432 482 564 572 569 599 677 712 756 743 720 661 621 598 535 535 614 711 771 862 900 937 949 1003 1030 1043 1010 971 944 856 770 714 663 616 525 422 278 159 130 101 117 303 456 560 702 830 908 1026 1059 1120 1145 1117 1019 915 808 692 585 447 398 306 328 372
-416: 143 107 118 178 300 445 613 736 841 883 946 1002 1102 1102 1061 994 936 785 718 644 547 492 463 452 452 514 514 533 605 653 640 603 628 673 695 740 735 756 689 661 608 530 530 570 621 711 796 851 895 960 997 1001 1014 935 902 894 830 769 735 681 587 475 346 242 143 107 118 178 300 445 613 736 841 883 946 1002 1102 1102 1061 994 936 785 718 644 547 492 463 452 452
-408: 127 76 101 185 299 468 618 746 857 857 893 920 974 994 994 962 897 791 706 683 622 585 574 574 564 635 627 627 668 712 667 661 661 696 704 732 744 768 719 686 651 621 578 605 637 718 852 885 894 961 954 946 935 917 892 870 792 776 757 708 591 431 331 274 127 76 101 185 299 468 618 746 857 857 893 920 974 994 994 962 897 791 706 683 622 585 574 574 564
-400: 135 103 103 252 379 546 638 766 831 819 797 808 808 847 942 942 866 794 785 751 716 701 676 662 690 723 723 741 744 744 733 714 689 701 727 798 812 812 791 735 712 700 664 712 718 797 882 917 894 895 895 895 946 968 920 905 793 784 732 662 595 404 310 263 135 103 103 252 379 546 638 766 821 816 805 809 817 858 942 942 866 794 785 751 716 701 676 662 690
-392: 154 79 156 341 425 581 698 790 801 770 711 697 697 755 825 842 849 847 915 880 804 754 716 736 773 789 790 823 805 777 821 790 727 726 707 751 767 767 752 752 752 746 746 770 774 821 851 860 845 846 865 884 942 963 963 932 921 791 707 661 565 491 332 208 154 79 156 341 425 581 698 790 795 771 735 719 717 767 825 842 849 847 915 880 804 754 716 736 773
-384: 171 136 201 334 475 655 731 777 777 745 731 699 731 771 785 846 886 891 1002 971 835 777 757 767 781 819 842 863 856 852 913 904 781 768 792 775 727 727 727 762 769 794 812 811 789 790 807 823 822 829 830 847 907 938 961 969 991 901 719 629 561 486 394 262 171 136 201 334 475 655 731 776 772 751 729 714 731 771 785 846 886 891 1002 971 835 777 757 767 781
-376: 235 181 228 342 499 690 776 776 766 725 725 725 795 811 811 899 968 968 1043 997 864 795 795 805 816 832 856 912 935 953 986 951 893 838 841 826 764 760 758 758 828 882 859 825 781 777 812 817 802 820 820 823 882 948 998 1045 1000 888 816 633 538 461 403 315 235 181 240 354 499 690 772 775 760 740 727 735 795 811 811 899 968 968 1043 997 864 795 795 805 816
-368: 291 268 303 424 501 650 746 746 759 759 709 728 791 832 937 954 1007 1045 1079 1018 912 876 854 854 854 854 906 966 1002 1002 1035 948 904 956 944 870 810 818 818 813 843 907 853 810 800 783 773 784 787 823 852 881 944 1027 1035 1035 972 912 822 724 601 467 390 330 291 268 359 418 467 650 746 746 749 740 718 738 791 832 937 954 1007 1045 1079 1018 912 876 854 854 854
-360: 302 310 392 421 447 571 690 699 761 791 751 760 766 857 1001 1072 1091 1090 1090 1036 998 935 901 886 861 889 976 1027 1020 978 977 952 920 944 944 870 809 805 799 772 799 805 762 749 737 736 730 749 821 884 905 955 1030 1097 1022 972 946 897 834 761 646 509 358 311 302 310 372 421 471 551 658 699 760 786 762 766 766 857 1001 1072 1091 1090 1090 1036 998 935 901 886 861
-352: 284 321 363 462 516 575 665 696 798 849 829 823 815 869 1033 1161 1222 1164 1147 1051 1051 962 911 884 879 932 960 994 976 947 910 812 791 852 856 831 771 723 752 752 762 749 749 743 693 680 713 777 914 948 964 1049 1135 1111 1027 989 936 911 799 670 579 412 297 255 272 297 363 462 516 551 635 696 798 849 829 823 815 869 1033 1161 1222 1164 1147 1051 1051 962 907 879 879
-344: 210 242 315 463 517 561 664 737 820 821 821 821 847 921 1069 1213 1237 1206 1162 1140 1083 997 958 936 936 971 917 943 943 940 868 747 724 754 755 755 742 742 742 736 716 679 731 728 707 713 790 869 944 1007 1075 1109 1165 1148 1041 978 917 847 738 608 505 375 293 210 233 272 315 463 517 561 664 737 820 821 821 821 847 921 1069 1213 1237 1206 1162 1140 1083 997 959 936 936
-336: 183 197 308 424 453 514 646 734 801 823 857 866 922 996 1093 1186 1236 1209 1201 1156 1068 1014 970 958 962 958 902 902 915 915 841 782 738 738 723 655 655 695 695 695 690 660 680 694 744 824 871 897 920 1003 1116 1185 1221 1198 1084 954 821 725 640 501 421 329 235 192 209 243 305 401 469 514 646 734 801 823 857 866 922 996 1093 1186 1236 1209 1201 1156 1067 1015 972 960 963
-328: 159 156 206 355 457 537 687 801 888 958 1016 1021 1044 1113 1154 1227 1242 1242 1242 1187 1070 1005 946 952 970 938 873 864 893 893 821 752 718 716 662 578 578 611 681 692 692 674 653 694 756 845 884 908 966 1019 1126 1220 1255 1218 1076 906 763 638 526 409 335 296 227 190 210 243 302 393 457 537 687 801 888 958 1016 1021 1044 1113 1154 1227 1242 1242 1242 1187 1068 1005 927 950 977
-320: 188 188 219 347 516 649 715 837 960 1064 1150 1162 1212 1262 1262 1272 1272 1262 1227 1167 1070 1007 967 952 951 928 857 829 848 848 784 710 646 595 560 540 540 601 699 738 734 645 638 709 799 829 887 935 957 973 1107 1206 1242 1184 985 842 707 548 427 347 271 271 255 186 211 252 295 411 516 649 715 837 960 1064 1150 1162 1212 1262 1262 1272 1272 1262 1231 1175 1068 1004 967 951 951
-312: 252 277 341 466 602 728 818 920 1055 1164 1225 1284 1321 1336 1299 1284 1265 1229 1184 1098 1047 1013 972 946 928 858 797 766 770 770 714 629 564 514 481 490 524 592 663 716 713 687 687 757 809 851 875 892 933 941 1062 1089 1089 1066 959 849 693 542 403 344 267 245 216 202 236 282 348 472 602 728 818 920 1055 1164 1225 1284 1321 1336 1299 1284 1265 1229 1186 1094 1052 1019 975 953 931
-304: 264 269 357 528 659 771 889 980 1119 1198 1289 1368 1416 1417 1355 1315 1253 1206 1153 1034 951 951 931 879 822 773 728 724 751 746 713 633 541 454 441 441 465 541 610 705 734 738 790 825 848 848 848 859 872 872 970 980 1010 1022 980 856 753 570 445 357 258 246 244 245 260 291 357 528 659 771 889 980 1119 1198 1289 1368 1416 1417 1355 1315 1253 1206 1157 1027 951 951 937 885 829
-296: 271 271 375 508 707 818 920 986 1071 1217 1314 1375 1478 1491 1364 1290 1237 1199 1121 1056 959 895 815 700 682 672 677 712 737 725 705 619 533 452 395 395 408 467 600 718 781 793 829 856 872 876 837 804 807 840 906 955 1019 1033 1002 861 715 569 505 408 346 329 305 291 291 329 375 508 707 818 920 986 1071 1217 1314 1375 1478 1491 1364 1290 1237 1199 1118 1060 959 895 820 691 666
-288: 342 358 476 614 749 906 942 998 1041 1144 1262 1356 1460 1460 1318 1253 1203 1164 1121 1037 890 802 665 595 609 616 665 702 706 671 599 575 499 411 395 396 417 522 628 671 778 830 839 894 914 914 838 779 779 819 879 936 1057 1050 959 870 703 569 510 431 431 392 375 342 342 358 476 614 749 906 942 998 1041 1144 1262 1356 1460 1460 1318 1253 1203 1164 1121 1037 883 802 656 587 608
-280: 436 495 606 736 821 910 939 978 1005 1058 1145 1253 1333 1338 1276 1177 1091 1091 1081 982 844 762 605 544 574 608 637 647 623 549 540 445 406 370 373 389 471 565 630 683 771 845 900 931 935 863 797 779 806 821 882 952 994 991 860 789 673 570 542 470 425 425 436 423 436 495 606 736 821 910 939 978 1005 1058 1145 1253 1333 1338 1276 1177 1091 1091 1081 982 836 775 598 538 574
-272: 527 570 669 775 878 887 895 902 902 957 1054 1130 1200 1202 1125 1063 1035 995 962 891 814 663 553 510 531 589 587 584 574 486 469 410 374 380 415 460 575 650 674 723 789 878 925 917 917 846 821 808 822 823 904 932 924 901 797 721 608 544 544 522 479 499 549 527 527 570 669 775 878 887 895 902 902 957 1054 1130 1200 1202 1125 1063 1035 995 962 891 814 663 538 491 531
-264: 573 615 680 775 827 829 829 829 825 875 961 1015 1015 1008 973 954 954 939 822 788 717 599 501 481 502 518 519 493 498 449 407 378 363 396 454 524 623 677 713 762 851 886 927 900 882 873 855 836 825 875 953 932 870 790 678 627 571 507 525 534 573 584 598 563 573 615 680 775 827 829 829 829 825 875 961 1015 1015 1008 973 954 954 939 822 788 717 599 465 465 502
-256: 655 641 701 721 723 753 753 764 774 837 895 879 862 865 843 843 791 791 638 638 601 542 483 472 478 492 491 489 479 418 365 332 330 400 506 567 671 709 817 823 845 877 899 895 867 844 840 832 828 828 902 902 875 756 635 585 547 519 509 563 642 651 662 662 655 641 701 721 723 753 753 764 774 837 895 879 862 865 843 843 791 791 695 652 596 552 479 470 464
-248: 691 690 697 637 638 632 617 645 685 705 761 753 752 752 734 699 647 605 530 530 514 484 492 491 515 568 574 556 504 442 381 343 336 399 496 595 689 765 808 836 877 899 899 899 862 799 793 766 739 746 832 881 864 749 623 562 533 520 517 578 670 689 698 713 691 690 697 637 638 632 617 645 685 705 761 753 752 752 734 699 647 605 584 559 509 456 493 489 500
-240: 665 664 649 592 592 541 516 526 598 640 690 689 641 641 607 561 557 542 521 505 481 468 485 535 585 629 652 605 573 502 432 399 366 383 461 557 673 752 807 845 916 963 963 944 888 825 765 705 716 750 822 861 820 743 632 568 548 551 557 638 693 756 766 727 665 664 649 592 592 541 516 526 598 640 690 689 641 641 621 599 587 572 542 525 472 457 485 535 582
-232: 694 666 610 539 522 478 427 425 442 539 591 590 571 546 546 520 505 531 541 516 471 450 469 555 630 658 675 627 607 531 418 431 407 407 494 609 688 792 809 840 924 956 956 932 878 828 750 701 707 715 722 696 681 681 607 569 560 585 591 673 718 756 793 765 694 666 610 539 522 478 427 425 442 539 591 590 571 546 549 537 548 557 553 518 462 447 469 555 638
-224: 724 640 554 536 493 416 372 354 369 474 518 518 517 512 512 500 516 554 575 524 471 449 465 544 612 662 687 615 560 478 460 487 467 491 588 650 755 817 841 846 854 855 855 860 850 806 740 734 699 646 638 600 604 593 587 574 593 637 660 673 759 776 810 796 724 640 554 536 493 416 372 354 369 474 510 519 534 531 510 493 514 555 612 533 435 400 452 543 609
-216: 732 566 458 458 387 315 315 315 344 426 456 460 533 535 541 555 581 590 596 528 472 460 492 556 617 664 687 598 545 477 495 527 527 558 586 668 806 820 820 833 800 789 776 786 802 802 781 719 665 625 621 583 571 571 585 594 653 718 791 787 785 785 819 819 732 566 458 458 387 315 315 315 344 426 466 499 514 523 543 558 583 590 632 537 458 450 492 557 616
-208: 722 564 407 374 300 264 236 285 358 454 468 474 493 506 531 548 576 621 603 509 447 445 489 560 605 660 683 631 589 525 528 531 554 554 601 686 748 780 820 831 809 766 734 734 728 732 688 678 636 600 599 590 580 561 591 620 715 793 856 906 861 822 822 789 722 564 407 374 339 292 278 310 358 454 468 474 488 505 537 551 576 621 641 503 423 423 485 567 605
-200: 617 513 444 384 297 233 219 289 402 483 491 494 494 479 478 513 563 637 586 480 428 440 490 538 599 631 657 620 668 674 566 557 545 515 570 627 700 721 743 797 797 792 792 749 675 600 582 604 632 620 591 602 601 602 648 688 769 876 928 941 906 789 750 693 617 513 444 384 328 285 287 341 402 483 491 494 494 479 473 502 563 637 604 449 380 405 484 532 600
-192: 535 431 403 327 311 299 295 367 425 486 512 537 511 442 438 540 627 661 588 486 444 468 545 549 577 594 650 713 743 736 671 548 471 471 481 581 629 632 676 717 785 851 801 698 617 574 556 564 614 623 626 633 638 640 653 708 786 876 949 947 882 762 670 613 535 431 389 352 311 299 295 367 425 486 516 521 492 466 433 540 627 661 587 469 392 451 545 549 575
-184: 442 393 353 324 322 314 356 396 454 506 550 558 521 465 471 596 696 679 616 541 497 500 558 575 604 609 650 718 736 724 664 534 445 411 411 464 535 571 602 660 772 829 766 671 623 592 504 518 583 632 664 632 618 615 650 727 810 846 897 897 822 748 630 521 442 393 376 362 322 314 356 396 454 506 559 545 496 479 468 598 696 679 626 545 482 482 558 575 604
-176: 394 398 397 397 406 417 425 426 495 619 654 571 488 486 523 607 648 640 619 567 546 514 599 633 651 675 690 710 698 637 599 510 426 343 334 386 462 530 548 573 665 701 687 661 621 551 510 546 611 656 691 657 616 608 635 688 761 777 815 815 753 680 561 479 394 398 397 397 406 417 425 426 495 619 654 571 488 486 523 607 648 640 619 567 546 514 599 633 651
-168: 440 443 442 484 511 511 488 488 580 695 695 624 558 487 545 563 577 610 633 662 568 545 637 695 696 719 700 661 600 555 544 458 375 319 307 366 477 484 484 530 628 663 643 620 559 516 561 629 687 680 680 647 643 627 637 713 730 761 761 747 706 604 537 494 440 443 442 484 511 511 488 488 580 695 695 624 558 487 545 563 577 610 633 662 568 545 637 695 696
-160: 481 480 502 511 565 562 562 573 650 681 708 689 605 542 583 557 573 627 622 636 579 597 667 709 709 710 667 594 528 484 477 434 359 301 310 385 464 451 412 492 588 621 634 623 591 620 644 690 760 724 687 728 694 671 676 670 729 734 687 674 610 553 544 518 481 480 502 511 565 562 562 573 650 681 708 689 605 542 583 557 573 627 622 636 579 597 667 709 709
-152: 503 536 549 569 569 544 603 667 753 777 777 723 626 600 593 593 642 642 642 642 639 639 699 709 753 731 683 586 498 436 391 391 392 373 358 393 456 448 441 487 569 598 581 577 609 658 732 792 808 713 673 684 688 662 644 640 663 671 594 577 577 558 535 510 503 536 549 569 569 544 603 667 753 777 777 723 626 600 593 593 642 642 642 642 639 639 699 709 753
-144: 521 521 555 557 537 537 682 761 870 919 875 814 726 628 628 640 679 666 669 666 679 678 685 690 709 701 645 579 487 422 354 350 386 388 401 446 446 453 535 569 600 622 598 598 644 685 758 796 769 723 678 687 679 608 555 535 537 552 543 543 555 546 523 514 521 521 555 557 537 537 682 761 870 919 875 814 726 628 628 640 679 666 669 666 679 678 685 690 709
-136: 495 483 520 580 590 653 762 812 919 977 944 838 740 704 704 718 740 709 737 702 714 714 695 652 646 634 594 533 456 416 339 333 333 392 454 503 535 592 634 655 655 668 668 668 663 685 701 701 619 619 613 622 585 510 462 450 452 488 488 538 540 532 518 505 495 483 520 580 590 653 762 812 919 977 944 838 740 704 704 718 740 709 737 702 714 714 695 652 646
-128: 510 497 546 604 649 739 812 857 918 949 949 879 848 817 790 790 804 760 774 739 739 743 733 686 663 627 574 481 477 421 339 320 320 374 471 574 653 738 738 765 757 721 721 756 752 690 663 570 574 548 505 472 439 437 386 360 362 451 513 515 519 526 502 494 507 499 546 604 649 739 812 857 918 949 949 879 848 817 790 790 804 760 774 739 739 743 733 686 663
-120: 517 484 537 610 685 768 829 904 915 917 983 948 943 918 903 864 848 809 809 757 697 697 718 719 688 646 569 502 461 408 361 369 381 409 511 646 739 805 813 789 781 776 776 776 721 654 526 481 481 437 392 348 316 334 310 299 354 387 481 485 490 489 489 502 509 485 537 610 685 768 829 904 915 917 983 948 943 918 903 864 848 809 809 757 697 697 718 719 688
-112: 438 387 445 542 708 824 880 953 949 952 1008 1026 1026 1019 982 906 859 838 840 823 731 649 645 655 655 647 571 559 513 432 429 445 493 533 636 683 713 747 748 748 815 820 808 752 648 612 532 502 467 402 307 278 227 227 246 270 304 364 438 464 450 429 458 485 444 409 445 542 708 824 880 953 949 952 1008 1026 1026 1019 982 906 859 838 840 823 731 649 645 655 655
-104: 426 426 439 565 745 888 973 1014 1008 1091 1137 1156 1156 1102 1031 899 843 843 885 885 836 761 680 633 664 700 666 612 612 571 551 540 575 615 642 694 683 678 707 707 803 826 796 742 647 586 547 528 467 405 337 313 305 279 279 308 333 389 405 431 431 431 440 442 426 428 439 565 745 888 973 1014 1008 1091 1137 1156 1156 1102 1031 899 843 843 885 885 836 761 680 633 664
-96: 392 462 503 598 759 878 986 1075 1153 1236 1280 1262 1219 1150 1046 922 874 872 948 934 876 818 741 686 735 791 760 680 684 657 604 585 597 646 678 678 657 657 693 794 847 847 798 705 622 507 504 508 478 368 343 343 384 343 285 338 359 368 390 398 424 440 437 392 392 462 503 598 759 878 986 1075 1153 1236 1280 1262 1219 1150 1046 922 874 872 948 934 876 818 741 686 735
-88: 305 379 487 600 750 907 1040 1147 1240 1308 1336 1287 1201 1142 1075 1007 979 960 980 980 920 847 798 777 783 805 805 779 766 654 551 539 566 629 727 728 672 672 704 804 889 889 839 756 628 514 498 517 517 434 376 338 352 309 262 307 336 374 394 394 395 395 382 335 305 379 487 600 750 907 1040 1147 1240 1308 1336 1287 1201 1142 1075 1007 979 960 980 980 920 847 798 777 783
-80: 290 341 456 569 683 881 1064 1171 1265 1321 1321 1257 1134 1071 1071 1067 1029 995 995 996 943 912 878 865 864 854 836 812 744 645 524 524 550 672 767 781 758 739 780 898 951 951 912 811 648 597 580 570 536 469 413 364 313 286 286 280 316 316 310 318 318 344 353 308 290 341 456 569 683 881 1064 1171 1265 1321 1321 1257 1134 1071 1071 1067 1029 995 995 996 943 912 878 865 864
-72: 287 366 446 538 660 838 977 1136 1229 1237 1237 1188 1066 960 946 981 982 982 964 960 911 911 904 867 867 891 869 782 699 666 594 580 580 712 783 785 762 790 938 1045 1054 1019 947 835 719 695 691 643 583 468 366 334 291 291 249 249 259 275 251 234 234 234 254 282 287 366 446 538 660 838 977 1136 1229 1237 1237 1188 1066 960 946 981 982 982 964 960 911 911 904 867 867
-64: 331 364 411 518 658 792 874 988 1091 1130 1092 1017 961 886 830 852 917 932 952 896 854 877 869 869 872 876 874 824 727 685 652 626 660 774 786 814 814 820 946 1074 1080 1001 966 927 812 773 716 636 597 472 323 305 271 245 192 160 160 196 196 137 131 131 133 233 331 364 411 518 658 792 874 988 1091 1130 1092 1017 961 886 830 852 917 932 952 896 854 877 869 869 872
-56: 339 372 418 484 576 747 795 817 899 970 970 900 832 777 747 785 875 923 857 849 865 865 876 926 934 903 853 803 719 657 648 695 760 798 798 869 868 877 1002 1084 1053 1000 1000 924 856 770 653 584 543 430 332 242 211 224 172 101 106 130 125 99 99 133 146 250 339 372 418 484 576 747 795 817 899 970 970 900 832 777 747 785 875 923 857 849 865 865 876 926 934
-48: 373 419 482 539 615 684 702 717 784 799 805 801 738 695 689 741 773 803 791 772 796 863 956 1023 1005 894 847 779 708 692 673 703 748 806 826 894 966 1007 1066 1095 1061 991 911 807 750 666 578 505 418 362 331 271 257 249 179 102 100 109 109 143 158 211 247 326 373 419 482 539 615 684 702 717 784 799 805 801 738 695 689 741 773 803 791 772 796 863 956 1023 1005
-40: 444 452 508 603 641 648 693 725 747 723 703 669 639 639 668 684 749 751 725 718 718 818 928 993 1004 928 844 754 707 670 629 673 730 759 796 833 949 1042 1078 1088 1060 956 826 696 632 599 513 439 349 345 351 346 336 324 226 140 89 84 105 202 268 299 380 420 444 452 508 603 641 648 693 725 747 723 703 669 639 639 668 684 749 751 725 718 718 818 928 993 1004
-32: 500 500 502 557 566 634 682 722 648 648 648 626 591 596 635 705 705 715 704 705 726 780 878 916 929 878 775 714 693 670 676 711 719 692 680 754 919 1031 1081 1079 1023 929 801 640 528 528 514 440 396 412 412 431 431 377 239 174 107 87 94 168 286 364 466 480 500 500 502 557 566 634 682 722 648 648 648 626 591 596 635 705 705 715 704 705 726 780 878 916 929
-24: 488 488 511 519 536 591 648 647 600 585 594 615 578 578 657 694 713 716 690 680 690 768 816 846 809 729 666 635 639 664 680 705 697 660 631 680 846 988 1009 1023 1001 875 791 644 514 472 486 468 469 486 486 502 502 377 273 172 106 105 115 183 344 447 472 488 488 488 511 519 536 591 648 647 600 585 594 615 578 578 657 694 713 716 690 680 690 768 816 846 809
-16: 509 516 502 476 511 541 566 587 587 587 587 608 608 608 653 680 705 705 659 640 727 761 762 793 714 609 560 557 573 590 595 600 637 637 602 608 741 898 958 963 947 839 701 590 484 450 448 529 618 679 663 592 556 445 332 235 124 124 159 275 368 446 477 515 509 516 502 476 511 541 566 587 587 587 587 608 608 608 653 680 705 705 659 640 727 761 762 793 714
-8: 500 500 500 434 434 479 500 531 554 556 576 632 683 687 702 708 691 688 681 681 728 728 712 699 617 523 500 488 489 498 511 509 523 525 544 581 709 814 860 921 899 740 648 570 534 521 508 618 663 706 730 667 585 476 349 292 193 156 184 325 398 434 468 515 500 500 500 434 434 479 500 531 554 556 576 632 683 687 702 708 691 688 681 681 728 728 712 699 617
0: 479 480 469 407 378 383 427 497 527 546 578 635 700 766 757 735 681 669 735 735 726 709 647 546 449 408 399 379 385 438 466 445 427 466 502 556 691 797 823 823 786 684 610 592 612 640 662 708 708 699 727 719 631 536 404 307 285 217 217 336 370 436 487 487 479 480 469 407 378 383 427 497 527 546 578 635 700 766 757 735 681 669 735 735 726 709 647 546 449
8: 467 453 393 340 307 333 410 476 546 606 615 669 730 796 771 745 710 710 724 744 689 662 553 395 307 298 285 285 299 342 385 362 362 406 468 520 613 723 731 746 698 668 646 646 723 761 842 846 812 712 687 721 666 571 493 400 338 290 290 342 364 441 476 481 467 453 393 340 307 333 410 476 546 606 615 669 730 796 771 745 710 710 724 744 689 662 553 395 307
16: 417 369 302 265 263 327 426 511 595 658 658 720 765 773 786 786 775 751 782 741 643 570 428 281 195 151 182 229 230 244 244 244 293 339 400 463 595 685 685 685 659 659 658 695 796 882 888 893 893 808 745 729 672 575 504 458 435 384 369 406 406 438 438 417 417 369 302 265 263 327 426 511 595 658 658 720 765 773 786 786 775 751 782 741 643 570 428 281 195
```

### Ground tiles of the play area

One entry per square, whose south-west corner is the given x and y: the tile number from section 7, then a letter for how the tile is turned, or `-` for a hole. With s running east and t north across the square (0 to 1), sample the tile at u, v (0 to 1, v down the image):

`a` u=s, v=1-t; `b` u=1-t, v=1-s; `c` u=1-s, v=1-t; `d` u=t, v=1-s; `e` u=s, v=t; `f` u=1-t, v=s; `g` u=1-s, v=t; `h` u=t, v=s.

```
y\x -144 -136 -128 -120 -112 -104 -96 -88 -80 -72 -64 -56 -48 -40 -32 -24 -16 -8 0 8 16 24 32 40 48 56 64 72 80 88 96 104 112 120 128 136 144 152 160 168 176 184 192 200 208 216 224 232 240 248 256 264 272 280 288 296 304 312 320 328 336 344 352 360 368 376 384 392 400 408 416 424 432 440 448 456 464 472 480 488 496 504 512 520 528 536 544 552 560
-688: 1a 0c 62d 62e 1d 0c 77b 17e 16a 56b 56a 56d 62a 0f 62d 62e 0a 1c 62d 77e 62e 77b 77f 0a 0e 0f 62b 56e 55d 23e 18d 18f 23b 23a 19f 21c 18b 76d 61a 15a 56b 77e 77e 62e 2a 62b 56e 56d 62a 2b 0c 1c 2e 2a 62d 62e 1f 1d 77b 14b 12f 15d 56b 62e 2d 25d 29e 25e 0c 25d 55f 14g 14d 56b 56a 56d 62a 2a 62d 62e 0f 0c 62d 77e 62e 77b 77f 2b 2c
-680: 2a 2b 1f 2b 2f 62b 56e 16c 17b 77f 77b 16g 77f 0c 1d 2b 0c 2c 2g 2f 2e 62d 62e 0a 1f 0b 77b 15f 80f 19c 20a 20a 22d 22h 21b 19f 23b 23a 80b 16e 77f 0e 1a 1e 62b 56e 16e 16d 77f 1b 2d 1b 2g 1a 0a 2d 1g 62b 56e 14d 15b 56b 62e 1b 0a 0e 2a 1b 2d 62b 56e 15c 14c 77f 77b 14b 77f 0c 1b 1d 1g 2d 1a 2b 2b 62d 62e 2a 0e
-672: 1g 2g 2g 0e 2b 77b 14f 16c 15f 56d 56e 14a 56d 62a 2a 1e 0c 9b 9a 0g 1b 0c 0e 0f 1e 0b 77b 14f 61d 65a 29e 29e 27e 22f 19d 21b 23d 23e 80b 56b 62e 2c 0b 1d 62d 56a 56b 77e 62e 2b 1d 0b 2b 2d 62b 77a 77a 56e 56b 77e 77e 62e 1f 1f 0e 0c 1c 0g 1b 77b 15g 17a 13g 56d 56e 14e 56d 62a 1c 2f 1e 9b 9a 2f 1g 0c 2f 2f 2g
-664: 2d 2c 0a 0a 62b 56e 16a 17f 12a 16c 17c 15a 56b 62e 2d 0c 1b 9d 9e 0f 0b 0b 1e 0c 2d 62b 56e 61b 55c 62e 9b 7e 9a 25d 23a 76b 80a 80a 61e 56d 62a 1a 1d 0c 2c 62d 62e 62b 77a 62a 0e 62b 77a 77a 56e 14e 10c 14e 77f 9b 9a 2c 1g 2g 2g 1e 1c 0e 62b 56e 17e 13c 10f 16g 15a 17a 56b 62e 0c 1c 0f 9d 9e 1e 1c 0b 0e 0b 2a
-656: 2e 1b 2a 62b 56e 16a 16d 16a 56b 77e 56a 15g 56d 77a 77a 62a 2b 2d 1c 0d 0e 2d 2c 1b 2a 77b 16b 80f 29f 0d 7f 5c 7b 62b 55e 61e 16c 13b 15d 10c 77f 1b 0c 1c 1c 62b 77a 56e 17b 56d 77a 56e 14e 61b 80e 80e 61a 56b 62e 7f 7b 0d 2b 0f 1g 2d 2d 62b 56e 14d 14e 15a 56b 77e 56a 14e 56d 77a 77a 62a 1e 1d 2d 1f 1a 1b 2a 2f 1e
-648: 2f 1a 2g 77b 14f 16c 56b 77e 62e 1g 77b 17d 11e 14b 14f 77f 2d 1c 1a 0g 0c 0f 2e 1f 2b 62d 77e 73e 25e 0f 7f 8b 9e 77b 16g 17g 12b 17g 61b 55c 62e 1e 0c 0c 62b 56e 15b 61b 61a 61b 80e 80e 80e 76e 23b 29e 73g 62e 2f 9d 9e 1c 2b 2f 2b 0f 0d 77b 17c 17e 56b 77e 62e 0d 77b 15c 16b 10d 14d 77f 1a 2d 2g 0f 1a 1e 1e 0f 2c
-640: 0g 62b 77a 56e 10c 15c 77f 1a 0a 0e 77b 16f 17d 15c 15g 77f 2f 2g 2g 62b 62a 0g 1c 0a 1f 2a 0f 1c 1f 1d 9d 9e 62b 56e 14c 16d 56b 55a 76e 23d 25a 1c 1c 2f 77b 61b 80e 76e 76d 76e 23b 29e 29e 29e 25e 0b 2d 0a 2c 2c 2d 1e 2e 1f 25b 73c 77a 56e 17a 15d 77f 2e 1d 2e 77b 17c 16g 10c 17f 77f 0b 2g 2g 62b 62a 2e 1c 1c 2g
-632: 1e 77b 17a 17f 14b 14g 56d 77a 62a 0a 62d 77e 77e 56a 17d 77f 2c 2e 62b 56e 56d 62a 0g 1d 1f 62b 77a 77a 77a 77a 77a 77a 56e 17c 16g 56b 62e 25d 23a 18c 29f 1f 1c 62b 56e 61d 65a 29e 29e 29e 25e 9b 7e 7e 7e 9a 2e 0c 2d 0c 0e 0c 2c 1g 29b 76d 61a 16a 15b 16b 56d 77a 62a 0e 62d 77e 77e 56a 14d 77f 0g 2g 62b 56e 56d 62a 0g 0f 2d
-624: 2c 77b 14e 14e 14g 14a 56b 55a 65e 29a 29a 29a 29a 55h 14d 77f 2b 2e 77b 17g 14g 56d 62a 1b 62b 56e 15b 17e 10b 14d 14e 15e 16c 56b 77e 62e 1e 1a 25d 29e 25e 2f 62b 56e 56b 77e 62e 2c 0f 0c 9b 8e 5a 6g 5c 7b 2a 2c 1c 2g 9b 9a 1f 1e 29b 21a 76d 61a 14b 16a 56b 55a 65e 29a 29a 29a 29a 55h 14a 77f 1d 0c 77b 15g 16b 56d 62a 1e 62b
-616: 1d 77b 14f 16b 15g 10f 55d 23e 19b 19g 18e 21c 19c 65d 56a 77f 1c 1a 62d 56a 16g 16a 77f 62b 56e 16b 14b 14a 14c 56b 77e 77e 77e 62e 1f 2f 0a 2d 62b 77a 62a 62b 56e 15g 77f 1d 1f 0g 62b 70a 41f 8b 7a 8a 5d 8d 7e 7e 7e 7e 8e 7b 0d 0f 29b 18g 76b 61e 17a 15d 55d 23e 20c 21c 21e 18b 21g 65d 56a 77f 1c 2c 62d 56a 11b 10g 77f 62b 56e
-608: 1f 77b 15a 17c 15c 56b 65h 18g 19a 23b 23a 21f 19c 29f 77b 56d 62a 1b 0c 77b 16e 16a 56d 56e 56b 56a 56b 77e 56a 77f 1g 1d 62b 62a 0d 1b 2a 62b 56e 56b 62e 77b 16e 17d 77f 0d 1c 62b 56e 79f 35b 9e 0g 7f 3a 5e 4g 5d 8b 7a 7a 9e 2b 2f 29b 21b 80b 15f 15c 56b 65h 19d 18f 23b 23a 21b 18b 29f 77b 56d 62a 2f 2e 77b 16f 14b 56d 56e 56b
-600: 9a 77b 16g 15c 10d 56d 65f 20b 23b 25e 29b 21e 18d 29f 62d 77e 62e 25b 25a 62d 77e 77e 77e 77e 62e 62d 62e 0g 77b 77f 0c 62b 56e 77f 2c 0g 62b 56e 16g 56d 77a 56e 16g 17d 56d 77a 77a 56e 17a 79f 36d 43a 7e 8e 3e 6a 8b 7a 9e 1f 0d 1b 40b 46a 42f 18g 80b 16g 16d 56d 65f 20f 23b 25e 29b 20a 20c 29f 62d 77e 62e 25b 25a 62d 77e 77e 77e 77e 62e
-592: 7b 77b 16e 15a 14e 16f 80f 21b 23d 29a 23e 20f 76b 55g 77a 77a 62a 25d 25e 1b 0g 2g 1d 0f 0a 2b 62b 77a 56e 77f 62b 56e 17b 77f 1e 2g 77b 16b 17a 15g 56b 56a 15c 11a 15a 17b 15f 16e 17f 79f 34f 38d 44a 5b 3f 5f 8d 43c 46a 46a 46a 46a 36e 32a 52d 51a 80b 17d 17g 14b 80f 19a 23d 29a 23e 19a 76b 55g 77a 77a 62a 25d 25e 0c 2b 1c 0a 0f 0f
-584: 7b 77b 16c 17c 16f 15e 61d 80a 76a 21b 76b 80a 61e 14c 14e 17a 77f 2d 2a 1a 0c 1d 2d 2a 0a 1f 77b 61b 80e 65e 55h 17e 17g 77f 2g 0f 77b 16g 56b 77e 62e 77b 14g 14e 16c 12g 16f 17b 15c 79f 33d 32e 38d 44a 5b 44b 47a 38e 31f 31g 31d 38b 38a 32d 33a 52d 59f 14f 14a 14c 61d 80a 76a 20a 76b 80a 61e 16e 14a 16c 77f 1b 1f 2c 2e 2c 0g 2b 1b
-576: 9e 77b 17d 15f 17f 16c 16f 16e 61d 80a 61e 16f 14e 12e 12c 13g 56d 77a 77a 62a 2f 0f 1d 0d 2b 0d 73d 76e 23b 29e 73g 55a 80e 73h 62b 77a 56e 14f 77f 0d 2e 77b 17a 16a 17f 12d 14e 12g 17g 79f 32c 34e 32e 38d 47a 38e 34c 33f 38b 47e 47e 44e 44d 38a 31g 34g 79b 16f 17f 10g 14a 12f 61d 80a 61e 14a 15a 16c 17a 14f 56d 77a 77a 62a 2b 1e 1b 0e 0f
-568: 0d 77b 16e 17b 14b 56b 56a 16d 14d 15f 14g 16c 15g 56b 56a 16e 15g 14e 56b 62e 62b 77a 62a 0f 1g 62b 55e 76a 23d 29a 29a 23e 19d 23d 55h 16c 15e 12a 77f 1a 62b 56e 16c 14c 11g 17f 17b 14g 17g 54b 35a 47e 47e 38a 34f 31a 33c 34e 47f 5f 3g 6f 8b 43g 36a 33g 79b 17c 16c 56b 56a 12e 16e 16b 16a 15a 14e 56b 56a 15g 12d 14c 56b 62e 62b 77a 62a 0c 2c
-560: 2f 77b 56b 77e 77e 62e 62d 77e 77e 56a 14g 15d 56b 62e 62d 77e 77e 77e 62e 0b 77b 17b 77f 2b 62b 56e 56b 65h 20c 23b 23a 18f 18a 18c 76d 61a 56b 77e 62e 0f 77b 15g 10b 17a 17a 14b 17f 56b 77e 62e 9d 7a 7a 35f 32e 34a 33c 34b 47f 5f 28b 30a 22g 25a 46b 32f 64d 77e 77e 62e 62d 77e 77e 56a 16g 16b 56b 62e 62d 77e 77e 77e 62e 0f 77b 17f 77f 2f 62b
-552: 0g 62d 62e 2b 0b 2c 2d 2g 0b 62d 77e 77e 62e 1d 0b 0f 0e 2e 2f 1a 77b 14f 56d 77a 56e 10c 56d 65f 18g 23d 23e 20c 21e 18g 18c 80b 56d 62a 0c 62b 56e 15b 16g 16d 56b 55a 61a 55d 29a 29a 29a 25a 2f 43d 38a 33f 34c 32g 47f 8b 22f 20e 21g 29f 46b 33d 36d 40a 1a 1a 2f 0c 0e 62d 77e 77e 62e 2a 0c 2a 2c 0d 0e 2f 77b 14f 56d 77a 56e
-544: 7e 9a 0g 2f 62b 77a 62a 2g 0e 2a 2e 9b 9a 2c 1a 9b 9a 1e 1g 0d 77b 56b 56a 17a 15c 15g 14a 55b 29e 23a 18f 23b 23a 18a 18d 76d 61a 56d 62a 77b 16e 15a 61b 80e 65e 23e 80b 61d 76a 76b 80a 55g 73a 26f 44d 38a 34b 31g 47f 7b 29b 18e 18a 22d 35h 34e 34e 46f 62b 77a 62a 1e 0e 2e 2b 9b 9a 2b 1f 9b 9a 0b 2f 0f 77b 56b 56a 14d 14b
-536: 3a 7b 2a 0f 77b 56b 62e 1g 9b 9a 1g 9d 9e 0c 2d 7f 7b 0b 1g 2e 62d 62e 77b 17b 17b 16f 11b 55d 29a 23e 76b 55g 55e 76a 18e 18c 80b 17a 56d 56e 61b 80e 76e 18a 21a 76b 61e 14b 61d 61e 17g 17f 80f 24d 50c 38e 34c 31b 47f 7b 29b 18f 24b 28e 47b 33e 34d 36d 54h 56b 62e 2a 9b 9a 0f 9d 9e 0b 0d 7f 7b 1b 2a 1c 62d 62e 77b 14g 15c
-528: 5g 7b 2b 1e 77b 56d 62a 2g 9d 9e 1e 0g 0f 1e 0a 9d 9e 1a 0f 1a 1b 62b 56e 14e 14d 61b 80e 76e 18c 19e 76d 61a 16b 61d 76a 18e 69d 58a 56b 56a 80f 19f 20d 21d 21b 76d 61a 15b 56b 77e 56a 14g 61d 76a 45d 38a 33d 34g 47f 7b 25d 29e 26h 6f 44d 38a 32g 33b 79b 56d 62a 0b 7f 7b 2e 2e 0f 1d 1g 9d 9e 0g 1b 2g 0b 62b 56e 11b 15b
-520: 7a 9e 2g 2g 62d 56a 77f 0a 1e 1d 1d 1c 2b 0e 1c 0d 0d 2c 1g 0f 62b 56e 14d 14b 61b 76e 23b 29e 29e 29e 29e 55f 15e 17d 80f 76b 74f 67d 66h 73d 76e 76b 76a 76b 80a 80a 61e 16a 77f 2b 62d 56a 61b 76e 22b 35f 32c 33g 38d 43f 2d 0b 7f 8b 41c 38e 33f 36b 70g 56a 53d 7e 8e 7b 9b 9a 0b 1d 1e 0c 2c 2g 1a 2f 62b 56e 14f 14c 14b
-512: 0g 1a 2e 0d 0g 77b 56d 77a 62a 62b 77a 62a 1g 0f 1c 2c 1f 0f 1d 62b 56e 14c 12b 56b 73e 22a 26e 9a 0g 1c 0a 62d 56a 12a 80f 69d 67e 8b 9e 29b 76b 61e 61d 61e 16d 16f 14f 14c 56d 62a 0a 77b 61d 76a 29f 46b 34f 32a 31a 36d 46a 40a 9d 9e 40d 36a 33e 46f 9b 63g 67e 6b 3f 8d 8e 7b 0g 0a 1g 1b 2a 2g 2d 62b 56e 14f 17c 56b 77e
-504: 1b 0b 9b 7e 9a 77b 17e 17g 56d 56e 14e 77f 1f 1c 2e 2g 1d 1e 62b 56e 17f 61b 55c 62e 9b 8e 3c 8d 7e 7e 7e 7e 53h 14f 61d 57g 63a 9e 0b 25d 73g 77e 77e 56a 17e 56b 77e 56a 61b 65e 25a 62d 56a 80f 23d 42g 48e 52a 33g 34e 33g 36d 46a 40a 1c 46b 33c 35d 8e 6g 3g 4c 6a 3e 3d 8d 9a 1a 0a 0d 0f 2c 62b 56e 15c 17c 56b 62e 9b
-496: 2e 9b 8e 6e 7b 77b 17d 15c 16c 16f 10e 77f 1g 1a 0g 1e 1f 62b 56e 13c 61b 76e 22d 7e 8e 6d 4b 4d 5g 5c 5f 6b 67d 53c 56a 12g 77f 1e 1g 2b 2g 2e 1c 77b 56b 62e 1b 62d 65h 19a 65b 77a 56e 80f 21c 23b 23a 48b 31g 31a 32b 32d 31a 46f 0b 46b 34b 47f 28b 28a 4g 6f 5e 5f 3b 5d 7b 1d 1a 2c 0a 62b 56e 10d 15a 14g 53d 7e 8e
-488: 7e 8e 5b 6c 7b 77b 15a 14d 17g 56b 77e 62e 1d 1d 0a 0d 62b 56e 17c 17b 80f 23b 26h 4d 4d 4c 6c 3a 5b 6f 6g 5e 3a 7b 77b 12b 77f 1g 1e 0e 2b 0b 0g 77b 56d 62a 2g 2d 25d 23a 76d 80e 61a 80f 18b 23d 23e 42d 36a 33f 32b 32a 34f 36d 46a 36e 52b 45e 24e 24d 28a 5b 5c 4e 6g 8b 9e 1a 0f 2f 62b 56e 13g 17b 16c 56b 63h 5b 6g
-480: 6b 3c 5a 3b 8d 53h 13g 15c 14a 77f 2a 1a 1e 1g 0d 0e 77b 16d 14c 61b 76e 22d 8e 3d 5e 6f 5e 6f 3g 4f 5b 5d 3f 7b 77b 16d 56d 62a 2d 1c 2g 0f 0c 77b 16d 77f 1c 1c 1e 29b 21e 19g 76d 76e 19g 21c 21g 29f 43d 35c 46e 36a 34g 31f 31b 31b 48f 19e 18a 19e 24d 28a 6f 6d 6e 7b 2f 2d 0a 2e 77b 16b 15a 16f 56b 62e 7f 5b 4f
-472: 5e 5f 4g 5a 8b 66g 56a 15f 12d 77f 62b 62a 1a 62b 62a 1a 77b 16c 14f 61d 65a 26h 3e 4b 5c 4a 5g 3c 28b 30a 28a 4d 4b 7b 77b 12e 14c 77f 0f 2b 2a 0a 1a 62d 77e 62e 0g 2a 1e 25d 23a 20f 21c 21c 18c 18b 20b 29f 43b 43f 2b 43d 38a 31e 31f 32b 48f 21e 19b 20c 20g 30f 3d 5d 3a 7b 0f 62b 62a 1a 77b 17a 16a 11g 77f 9b 8e 3c 4g
-464: 5c 4f 4e 6f 7b 62b 56e 17a 15f 56d 56e 77f 2e 77b 77f 1e 77b 15d 14d 16f 77f 7f 6b 3d 4a 3d 6f 28b 24e 20b 30f 3b 8b 9e 77b 14b 14d 56d 77a 62a 0g 0d 2f 1d 2d 25b 25a 0f 2f 0b 29b 20a 21f 20d 21g 21c 20e 23d 42g 49h 0c 7f 50d 39c 38a 33e 52d 51a 18e 21a 21g 30f 4e 3g 4g 7b 2e 77b 77f 2f 66d 78e 78e 78e 66h 7f 3f 3a 4d
-456: 3a 5d 5e 5e 7b 77b 17d 15c 12f 15g 17g 56d 77a 56e 56d 77a 56e 15g 15e 12c 77f 7f 6d 5g 6f 6g 28b 24e 20a 21f 22b 7a 9e 62b 56e 12a 16g 16g 16f 56d 62a 0c 2g 1d 25b 23e 23d 25a 1f 0c 25d 23a 18b 19c 21e 21b 20a 19c 20f 29f 9b 8e 28d 28e 47b 34a 34b 48f 18d 19f 18a 30f 3c 3c 5g 63b 77a 56e 53d 66c 63f 3d 5d 5f 7b 7f 3f 3a 3b
-448: 5b 3a 6e 8b 9e 77b 10b 14c 17c 15b 13f 56b 77e 56a 14c 14c 15b 16b 15e 15a 77f 7f 6f 6c 5b 6f 30b 20b 23b 29e 25e 62b 77a 56e 15a 14d 56b 77e 77e 56a 56d 77a 62a 1g 25d 23a 21c 29f 0e 1a 2g 25d 29e 23a 19e 21e 21c 20d 21d 29f 7f 4b 5e 3b 47b 32b 52b 51e 19d 21b 24b 28e 6d 5g 67b 58e 56b 56a 58d 58e 78f 3f 4g 3g 7b 7f 5d 5d 6e
-440: 5g 6g 4c 7b 62b 56e 17g 14b 13f 14e 56b 62e 0b 62d 77e 56a 16a 14a 17a 17a 77f 7f 3b 5f 5f 28b 24e 76b 55g 77a 77a 56e 15b 17g 16f 16b 77f 1f 2b 77b 17c 17d 56d 77a 62a 25d 29e 25e 2b 0b 1b 0e 2g 25d 23a 19c 20d 20e 76b 55g 63f 5c 6g 5e 44d 38a 48f 19d 21e 20e 30f 3f 4g 67b 58e 61b 73h 62d 77e 56a 78f 5e 4b 5g 8d 8e 3a 5c 3c
-432: 4b 4a 5e 7b 77b 15c 16g 15d 14f 11g 77f 25b 25a 25b 25a 77b 14g 14a 17d 15f 56d 53e 63a 7a 7a 27g 65c 61e 15b 15g 56b 56a 15b 56b 77e 77e 62e 0f 0b 62d 77e 77e 56a 15g 56d 77a 62a 0b 0g 2c 25b 25a 0a 0f 25d 23a 20g 20c 69d 78e 67e 6a 3g 5b 4g 44d 50e 30e 24a 18f 22b 7a 7a 66g 77e 65h 29f 25b 25a 77b 78f 4a 5d 5d 3g 3e 3a 8b 7a
-424: 5e 4c 6g 7b 77b 17a 15a 14c 14g 14d 56d 55e 73f 29b 29f 77b 17c 15f 14d 16c 12a 16f 56d 77a 77a 77a 56e 16c 17d 56b 62e 62d 77e 62e 2a 0f 0a 25b 29a 25a 2e 1c 77b 14e 15d 14c 77f 0b 1b 1b 25d 25e 2b 2g 0d 27d 24a 24b 28e 5a 4a 6f 5c 44b 47a 44a 5g 3a 28d 30e 26e 66c 62a 2b 1d 25d 25e 25d 25e 62d 66e 8a 6a 6g 5b 3g 6c 8d 66c
-416: 4e 6d 3c 7b 77b 11f 15f 56b 77e 56a 10d 14d 56d 55e 55g 56e 10a 56b 56a 17g 17a 17e 13g 17g 15e 13f 16b 13d 56b 62e 0b 1c 2g 2d 0e 0c 1c 25d 23a 65b 77a 77a 56e 14b 15f 16e 77f 25b 25a 25b 25a 2d 1f 1g 2b 9d 27g 26h 6d 3a 6b 6d 3f 44d 47e 44e 3e 6d 4a 6g 67b 58e 77f 0b 0c 1b 62b 77a 62a 2e 0c 7f 6b 6d 5b 5a 3g 5b 78b
-408: 3b 3e 3a 63b 56e 17g 16f 77f 62b 56e 17a 16a 14f 17a 56b 77e 56a 56d 56e 17e 15e 14d 61b 80e 80e 61a 56b 77e 62e 2c 0d 1f 0c 1f 2a 1d 0a 1g 25d 73g 55a 61a 17c 17d 16b 16g 77f 29b 23d 23e 23d 25a 2e 2g 0a 9b 7e 8e 3g 4g 3f 5c 4g 5f 3e 6a 3f 4b 3b 28b 57h 14a 77f 0e 2b 62b 56e 17c 56d 77a 62a 7f 3b 67b 78a 67a 3f 67b 58e
-400: 4c 3d 8b 53f 16g 14g 16a 77f 62d 77e 77e 77e 56a 16e 77f 0f 77b 15a 15a 16b 56b 77e 73e 29e 29e 73g 62e 0e 0a 0b 1b 1g 0e 0a 1g 0c 2g 0a 2a 0f 25d 73g 77e 77e 77e 77e 62e 29b 21g 18b 19e 23d 29a 29a 73c 63f 5f 6c 3e 6a 6d 6c 3c 6e 4c 6c 3d 4b 4e 26d 55f 15b 77f 1e 2g 77b 16g 14b 10b 16e 77f 9d 63c 58e 56b 66e 7a 66g 77e
-392: 4e 3f 7b 77b 15d 16a 56b 62e 2b 0d 0b 0f 62d 77e 62e 1g 77b 16a 16e 15c 77f 1b 0f 2g 2b 1f 2g 1a 2c 2b 0e 2e 2f 0a 2f 2d 9b 7e 27c 29a 25a 1c 1g 0g 2g 2d 0g 25d 23a 21f 20f 18f 23b 29e 73g 63h 5b 3d 5g 4b 4d 5d 4g 5a 4b 4e 5a 8b 7a 9e 62d 56a 77f 0e 1g 77b 16b 17g 17e 17f 77f 0a 77b 13d 77f 1b 0a 0g 0b
-384: 4g 6g 7b 77b 14d 56b 62e 0c 1g 2f 2f 1g 62b 77a 77a 77a 56e 14g 12f 14g 77f 2e 2a 0b 25b 29a 25a 0f 0e 0f 0a 2f 0d 2a 0b 2c 9d 7a 22f 18b 23d 29a 25a 1c 9b 9a 0c 0g 29b 21e 18b 19b 29f 2a 0e 7f 5f 67b 74a 28a 5d 6a 6b 6g 4a 4a 3g 7b 1a 0e 1g 66d 66h 9b 9a 62d 56a 14f 14d 15g 77f 1g 77b 10b 77f 2c 0g 0g 0b
-376: 6a 8b 9e 77b 16a 56d 62a 2b 0g 2f 1d 1c 77b 17f 14g 17f 56b 77e 56a 17g 56d 62a 0g 2d 29b 24b 27h 0c 2a 2b 2a 2g 2a 0a 25b 25a 1e 1a 29b 19d 18b 21c 23d 25a 27b 22g 25a 0b 25d 23a 20f 76b 55g 62a 0f 7f 6d 74d 76e 24d 30a 30a 28a 6c 44b 44a 3d 8d 9a 0a 0e 9d 9e 9d 9e 2g 62d 77e 77e 56a 77f 0d 77b 15b 56d 62a 2a 0b 1d
-368: 8b 9e 62b 56e 10g 16c 77f 0e 1c 2g 1f 0c 77b 14e 61b 80e 65e 29a 55h 56b 56a 77f 0b 2f 25d 27e 9e 0d 40b 40a 2e 2b 1d 2g 25d 25e 1e 1e 25d 29e 29e 23a 23b 25e 25d 23a 65b 77a 77a 55e 80a 61e 56b 62e 1b 9d 26c 24e 21a 21c 20a 23b 27e 8a 44d 44e 6c 6g 26b 29a 25a 62b 77a 62a 0a 2f 2g 0f 25b 65g 65e 29a 55h 56b 56a 77f 2f 1a 0g
-360: 8d 9a 77b 56b 56a 15e 77f 1a 1g 2d 0f 2f 77b 56b 65h 18g 18c 18c 76d 73h 77b 77f 1c 2b 0c 0g 2c 2d 40d 40e 0b 1a 1e 0f 0f 2g 2g 1g 2d 0f 0b 25d 25e 0e 25b 23e 76d 61a 16a 14g 56b 55a 65e 29a 25a 1d 73b 80a 76a 18g 18b 29f 2c 43b 44a 5b 5b 3c 30b 19g 65b 56e 14c 56d 62a 1c 0b 0c 29b 18g 18a 20b 76d 73h 77b 77f 0b 2g 2d
-352: 6g 7b 77b 77f 77b 17f 56d 62a 1d 1d 1g 62b 56e 77f 29b 23b 29e 23a 21b 23d 55h 77f 1f 2b 1g 1e 1g 0b 1b 0d 0d 0c 1c 2b 2d 2b 2b 1b 2d 2g 0c 0d 2b 1g 73b 80a 80a 61e 56b 55a 65e 23e 20f 18d 65b 77a 56e 61b 76e 19a 18d 29f 9b 35h 47f 6c 67b 63a 27g 65c 61e 56b 53a 78e 63e 9a 0b 2g 29b 23b 29e 23a 19c 23d 55h 77f 0g 0f 1g
-344: 6d 7b 62d 62e 77b 15a 17c 56d 77a 77a 77a 56e 17b 55d 23e 23d 25a 25d 23a 19f 65d 62e 25b 29a 25a 0g 2g 0b 2b 1e 2e 1e 0f 1f 2e 2f 1g 2c 2g 1a 2a 0e 2a 2e 77b 15a 15c 56b 62e 29b 19c 19f 20b 21e 80b 16a 61b 76e 19b 19c 23b 25e 43b 38e 47f 4g 78b 53d 7e 63g 78e 63e 8e 4a 6d 8d 9a 25b 23e 23d 25a 25d 23a 21e 65d 62e 25b 29a 25a
-336: 5d 8d 9a 62b 56e 15f 15c 14a 16d 15b 56b 55a 80e 76e 19b 23b 25e 0c 29b 18f 29f 0a 29b 21d 29f 2e 0c 0c 0d 2e 0c 0c 1e 0g 0f 2a 1c 2g 2d 2e 0c 0f 2c 2f 62d 77e 77e 62e 0e 29b 20e 23b 23a 76b 61e 14b 80f 18e 20e 23b 25e 9b 35h 38b 44e 4e 67d 67e 3a 3d 6d 3a 4f 3g 8b 26c 22g 23e 21c 23b 25e 2a 29b 19b 29f 2a 29b 20f 22d
-328: 4d 8b 9e 77b 17f 16c 16d 14d 61b 80e 65e 23e 21b 19d 21f 23d 25a 25b 23e 20b 29f 1a 29b 23b 25e 0b 2f 0e 0e 1g 0g 1a 1c 40b 40a 0e 62b 62a 2a 1e 2b 25b 29a 25a 2c 1b 0c 2e 2d 29b 18c 23d 23e 80b 17d 15a 61d 76a 23b 25e 2e 43b 38e 38d 44a 3a 3e 6d 4d 5g 5a 3a 28b 30a 22g 23e 19b 20d 19g 23d 25a 25b 23e 18f 29f 0c 29b 23b 26h
-320: 3a 7b 62b 56e 14c 16a 16f 14d 80f 18b 19g 19c 21c 18c 23b 29e 25e 29b 18b 19b 29f 2c 25d 25e 62b 77a 62a 2g 1e 1d 0f 2e 40b 36e 36d 40a 77b 56d 62a 2a 25b 23e 76b 73f 2e 0d 1e 1f 62b 55e 76a 18f 21f 80b 15b 16e 16d 80f 29f 9b 7e 35h 33a 38b 44e 3b 5d 3g 6b 4a 4e 3f 30b 21a 19d 18f 19d 19g 23b 29e 25e 29b 21a 19a 29f 1c 29b 22d 8e
-312: 8b 9e 77b 15f 16d 16f 17c 61b 76e 18g 21d 18e 19e 20a 23d 25a 25b 23e 19f 76b 55g 77a 77a 77a 56e 17f 77f 1g 1b 2b 0d 0d 46b 33c 33b 36d 54h 17d 56d 62a 25d 29e 55f 77f 1e 2b 2g 2f 77b 15d 61d 65a 23a 80b 14g 14b 14d 61d 73f 43b 47a 38e 34b 47f 6f 6f 3e 5e 3d 6f 4c 3f 30b 19c 20b 20d 21d 21b 23d 25a 25b 23e 20f 76b 55g 66a 26g 28e 5d
-304: 7b 62b 56e 17g 17e 14f 17d 80f 18e 21e 21c 19b 19b 19f 18a 23d 23e 20e 23b 55f 17a 14f 15a 16b 15a 56b 62e 1a 1g 0g 1g 0f 40d 36a 32d 31c 79b 14e 14g 77f 0f 1g 62d 62e 2e 0b 1e 0a 77b 56b 56a 77f 29b 80b 17a 14d 15e 15b 54d 36e 31a 33g 33f 38d 41a 63c 67a 3g 4d 4g 6f 28b 24e 19f 20b 20d 21c 19f 21g 23d 23e 18d 23b 55f 58b 67e 3a 5e 3b
-296: 9e 77b 15d 15a 17d 15b 56b 65h 18e 18d 20b 18c 18e 21g 19a 20g 19d 21c 65b 56e 14f 17c 14f 56b 77e 62e 0f 2b 1f 0g 0g 0d 40b 36e 31e 72b 60e 61b 80e 73h 2c 0e 1f 1f 1d 0f 1f 2d 62d 62e 77b 55d 23e 80b 15c 16a 17a 56b 64h 31c 36b 36a 32f 34g 64b 56e 78f 6d 4d 4f 8b 22f 21a 20f 19d 21e 20e 20d 18d 18a 21g 20a 65b 56e 78f 5g 3b 6d 8b
-288: 77a 56e 17a 17d 16f 56b 62e 25d 23a 19c 21e 19g 21c 18b 18b 18d 18f 23b 55f 10a 10f 17a 56b 62e 0f 1g 0e 2e 0b 1f 2b 40b 36e 34d 31b 79b 14e 80f 21b 65b 62a 0g 2g 1e 0b 2g 0g 1a 2b 2f 77b 55b 65c 61e 15d 16e 14c 54d 36e 36b 40e 70b 72a 33c 79b 58b 67e 5c 6f 4b 7b 25d 23a 20a 18f 20d 20b 18a 20a 18b 19c 23b 55f 14b 78f 3e 3a 3a 8d
-280: 13d 14g 14b 11c 17c 55d 29a 29a 23e 19b 18b 19d 19b 20e 21c 20b 76b 55g 56e 17a 16f 16d 77f 2f 1a 2f 2g 1c 1f 2d 40b 36e 31e 32d 34g 79b 17f 61d 80a 61e 77f 2e 25b 25a 0c 0f 0d 1d 1e 0c 62d 62e 77b 16b 17a 17f 56b 64h 33g 46f 62b 56e 79f 33b 79b 78f 3b 6f 3f 6g 8d 7e 26g 30e 24a 24b 30e 30e 30e 24a 19g 22d 63g 78e 67e 3f 8b 8a 8b
-272: 56a 15b 11b 56b 55a 76e 20c 76b 80a 80a 65a 29e 65c 80a 80a 80a 61e 14b 13g 14e 61b 80e 73h 25b 25a 0e 2c 1f 2b 40b 36e 34c 33b 33e 72b 60e 15f 17a 16c 56b 62e 25b 23e 29f 1e 1e 0f 2c 0c 0a 2f 62b 56e 17f 16f 60b 64e 36e 36b 40e 77b 56b 64h 34e 79b 78f 4d 4c 4c 5e 4g 4d 6a 3a 28d 28e 5b 6e 5d 28d 30e 28e 5g 6e 3e 67b 66f 9d 9e
-264: 62d 77e 56a 56d 65f 18b 76b 61e 16c 16b 56d 77a 56e 61b 80e 61a 15d 61b 80e 80e 76e 21e 23d 23e 23d 29a 25a 0d 25b 42g 52a 38b 35c 64c 60e 10e 15g 56b 77e 62e 2g 29b 23b 25e 2b 2b 2b 0f 62b 77a 62a 77b 10b 11f 56b 64h 33f 36b 40e 1g 62d 62e 40d 36a 72d 68e 44a 3e 5a 4b 6b 3g 6c 4a 3g 3f 4e 3g 5g 4e 3d 5b 5b 6a 3e 63d 62e 0g 2c
-256: 2e 2c 73d 80e 76e 76b 61e 16e 16b 14g 15f 61b 80e 76e 18d 76d 80e 76e 18e 76b 80a 65a 29e 23a 21b 20d 23d 73c 65f 20d 48b 47f 7b 77b 14e 17d 56b 62e 2b 1e 2g 25d 25e 0f 0b 1c 0c 2c 77b 56b 62e 62d 56a 14g 77f 46b 33g 37d 73c 77a 62a 1a 1e 40d 36a 32c 38d 44a 6c 5e 4b 3e 4a 5a 4d 6d 3f 4b 5a 3e 3g 6e 6f 5b 8b 9e 1c 62b 77a
-248: 25b 29a 23e 23b 65c 61e 15c 61b 80e 80e 80e 76e 20c 18d 21f 21e 21d 20g 76b 61e 17b 56d 77a 55e 65a 29e 23a 80b 61d 80a 59g 71f 7b 77b 10d 10d 77f 0a 2f 0a 1b 25b 25a 0b 0c 0a 0c 2a 62d 62e 62b 77a 56e 15g 54d 36e 31a 48f 80b 16d 77f 1g 2e 0d 46b 32f 32c 47f 5f 4a 6e 4e 6e 3c 5a 5a 5c 5g 5b 8b 7a 8a 8b 7a 9e 0e 1e 77b 15b
-240: 23e 18g 23b 25e 77b 13b 16d 61d 76a 18e 19e 20b 21f 21d 21e 20d 23b 29e 55f 15b 17d 14d 15f 56b 62e 25b 23e 65d 56a 56b 77e 66e 9e 77b 17a 14d 77f 2g 1g 0d 0b 25d 25e 0d 1e 1c 2d 0f 25b 29a 65g 61a 10e 60b 72e 36b 37a 51e 80b 56b 62e 0a 2f 1d 70b 72a 34f 38d 44a 6f 4e 3d 5f 6c 6b 4b 8b 41c 47a 35g 40a 9d 9e 0c 0g 0b 62b 56e 56b
-232: 21a 76b 55g 77a 56e 56b 77e 56a 61d 65a 29e 29e 29e 29e 29e 29e 25e 0b 77b 14f 16e 16a 14e 77f 0a 29b 23b 25e 77b 77f 2f 1f 62b 56e 16c 15e 77f 0d 0g 0d 62b 77a 77a 62a 0d 2c 1f 2f 25d 29e 29e 73g 54a 72e 33a 37d 23e 76b 61e 77f 2a 0g 0g 62b 56e 60d 79a 72a 38d 41a 7a 8a 3b 5a 6a 5f 41b 36e 33c 32c 46f 2d 62b 62a 2g 2d 77b 17a 77f
-224: 76b 61e 14f 10e 56b 62e 9b 53h 56b 62e 0g 0a 9b 9a 2g 1a 0f 1b 77b 17d 14b 17g 56b 62e 25b 23e 29f 2f 62d 62e 0b 2b 62d 56a 14f 56b 62e 1g 0a 1a 62d 77e 77e 62e 1e 1a 2e 0f 2f 1b 1e 9b 35h 34g 52b 51e 19a 80b 16e 56d 62a 0g 0g 77b 10f 11f 17f 60d 72a 36d 43a 8e 8b 7a 7a 41c 38e 32d 33g 34f 46f 1a 77b 77f 0d 2a 73d 80e 73h
-216: 61e 15c 56b 77e 62e 9b 8e 63d 62e 2a 2g 0g 9d 9e 1f 2b 2d 1d 73d 80e 55c 77e 62e 1b 25d 29e 25e 62b 77a 77a 62a 9b 9a 77b 16b 56d 62a 2b 2f 0b 2c 2d 2d 62b 77a 77a 77a 62a 2a 9b 9a 43b 38e 52b 51e 76b 80a 61e 56b 77e 62e 1c 62b 56e 15a 14d 60b 79e 72e 33d 38d 44a 41b 46a 46a 36e 32b 32a 31d 32f 46f 62b 56e 77f 2e 2b 29b 20g 29f
-208: 61b 80e 73h 9b 7e 8e 8b 9e 1e 1f 0a 2e 1b 0g 62b 62a 0a 62b 65f 18e 23d 29a 25a 25b 25a 0g 1b 77b 16d 15g 55d 22e 22g 65g 61a 16f 56d 77a 62a 1c 2c 0b 62b 56e 16a 14f 56b 62e 9b 8e 41b 36e 36b 42h 76b 61e 17g 56b 62e 62b 77a 77a 56e 15f 14c 14f 54b 36a 34e 34c 31g 38d 38e 31d 31f 34a 34e 52b 48e 48e 49h 77b 16f 77f 2a 0f 25d 29e 25e
-200: 76e 76b 73f 7f 3c 8b 9e 0e 0c 2a 0f 2g 2c 2a 77b 56d 62a 77b 80f 20e 19d 18e 23d 23e 29f 1f 2d 62d 56a 16e 80f 19f 19d 20g 80b 14f 16a 16a 56d 77a 62a 62b 56e 15a 14a 56b 62e 0g 9d 7a 43g 35a 43h 25d 73g 56a 17g 77f 1g 77b 12a 16f 12e 14f 16d 15g 54d 36e 38b 35c 46e 36a 36b 36a 31c 34c 32d 48f 21b 76b 73f 77b 10c 77f 62b 77a 62a 0a 1e
-192: 21f 76d 65e 26f 8b 9e 0b 62b 77a 62a 2e 1g 1b 62b 56e 56b 62e 77b 80f 18d 18b 20a 20e 20a 29f 0e 0e 0g 62d 56a 80f 19c 20b 18b 80b 14g 11b 15b 16f 14d 56d 56e 15a 56b 77e 62e 0f 0g 2c 1b 1f 7f 8d 9a 62b 56e 15d 77f 62b 56e 15e 14c 16g 14a 56b 54a 72e 32b 47f 26b 29a 42g 49h 40d 36a 32c 34e 52d 48a 75g 70h 77b 17a 56d 56e 16b 77f 2g 1g
-184: 19d 18a 21e 24d 27f 1e 62b 56e 14f 56d 77a 62a 2f 62d 56a 77f 1f 62d 73e 29e 23a 18f 18f 21d 29f 1b 2b 62b 77a 56e 61d 76a 23b 23a 80b 17f 56b 56a 16a 17d 16f 15g 17g 77f 2f 2d 62b 62a 1e 0f 0g 7f 3a 7b 77b 56b 77e 62e 77b 14d 13e 17c 16b 14c 54d 36e 32a 31e 35b 22f 21a 76b 55g 77a 54e 72a 33g 33a 34d 36b 40e 62d 56a 14d 56b 56a 77f 1a 2c
-176: 29e 23a 21b 20a 23d 29a 55h 17e 15f 56b 56a 56d 62a 2e 62d 62e 0g 0e 2a 25b 23e 76b 65a 29e 25e 1e 62b 56e 14b 15e 16d 55b 25e 27d 57f 56b 62e 62d 56a 17d 56b 77e 77e 62e 2a 62b 56e 56d 62a 0g 2b 9d 7a 9e 62d 62e 1a 0f 77b 15e 16d 16a 56b 54a 72e 34a 32c 32c 46f 25d 65c 61e 14g 56b 56a 60d 64a 36a 33f 46f 2g 0g 62d 77e 62e 77b 77f 1c 2g
-168: 2e 25d 29e 29e 23a 20d 80b 17c 12b 77f 77b 15g 77f 1b 0f 1d 1e 1c 2f 25d 29e 73g 62e 1g 1e 1f 77b 10a 12e 56b 56a 77f 9b 8e 63d 62e 2f 2g 77b 14d 77f 1c 0e 1a 62b 56e 16c 12c 77f 0g 1e 0b 0d 2a 1d 2b 2d 62b 56e 14e 15f 56b 62e 46b 34c 32d 34f 36b 40e 62b 56e 17c 16a 77f 77b 14e 77f 40d 36a 46f 0g 1a 2g 1g 2b 62d 62e 1b 2c
-160: 2f 1b 2b 1g 25d 65c 61e 11d 11a 56d 56e 17g 56d 62a 0d 1g 2c 9b 9a 1a 1d 2d 2c 1b 1b 0f 77b 61b 80e 73h 62d 62e 9d 26c 22g 25a 0b 1f 77b 56b 62e 2e 0f 0d 62d 56a 56b 77e 62e 0b 2c 2a 0f 0f 62b 77a 77a 56e 56b 77e 77e 62e 0g 46b 31e 33d 36b 40e 0a 77b 17a 14f 12c 56d 56e 14d 56d 62a 40d 40e 1b 9b 9a 1b 0g 2e 0d 1d 1c
-152: 0c 0e 2a 1c 62b 56e 12c 14e 16f 14c 17b 16e 56b 62e 1g 0g 0d 9d 9e 1d 0e 1b 2c 2a 1d 1a 73d 76e 23b 25e 9b 7e 9a 25d 23a 65b 77a 77a 56e 56d 62a 1g 0e 1e 1d 62d 62e 62b 77a 62a 1c 62b 77a 77a 56e 15g 16f 15g 77f 9b 9a 9b 43c 36e 36b 36a 46f 2c 62b 56e 16d 15a 17c 16f 14a 14b 56b 62e 0c 0b 1a 9d 9e 2e 1f 2g 2a 2c 0a
-144: 1b 0g 1a 62b 56e 17a 14c 15f 56b 77e 56a 16d 56d 77a 77a 62a 0a 1g 0b 2f 1f 2c 0b 0d 0e 62b 55e 65a 25e 1g 7f 4a 7b 62b 55e 61e 15b 15d 16c 14b 77f 0e 2g 0d 2c 62b 77a 56e 17e 56d 77a 56e 14g 14c 15g 17g 15e 56b 62e 7f 8d 8e 47b 34e 46f 40d 40e 62b 56e 16f 14c 15b 56b 77e 56a 14e 56d 77a 77a 62a 0g 0a 2b 1e 2e 1b 0d 1f 1d
-136: 0d 0b 1d 77b 16e 14e 56b 77e 62e 1c 77b 17f 12f 16d 17a 77f 0e 0d 2c 2a 0d 1e 2a 2f 2d 62d 77e 62e 1d 1b 7f 28b 22g 55h 14d 14e 16g 16c 14a 56b 62e 0c 1c 0d 62b 56e 12c 15b 16b 14a 15e 15f 16c 56b 77e 77e 77e 62e 2g 7f 4e 44b 38e 31g 46f 2b 1b 77b 14f 15b 56b 77e 62e 0e 77b 16e 14g 11a 16g 77f 1b 1c 2d 2g 1b 1g 1d 0a 1e
-128: 0f 62b 77a 56e 14a 16e 77f 0e 2c 2b 77b 17a 17d 14b 14d 77f 2b 0c 0b 62b 62a 2f 0a 0e 1g 0f 1e 0d 0e 25b 22e 24e 76b 61e 17g 14b 56b 77e 77e 62e 2g 2e 0c 1f 77b 15a 13f 15a 14f 14d 56b 77e 77e 62e 1b 2d 0a 0a 2g 9d 7a 35f 34g 36b 40e 62b 77a 56e 12g 16e 77f 0f 1a 0e 77b 15f 17e 17e 17b 77f 0f 1b 1f 62b 62a 0d 1f 1a 1e
-120: 0c 77b 14a 13d 15a 17d 56d 77a 62a 0c 62d 77e 77e 56a 14d 77f 0g 0a 62b 56e 56d 62a 0g 2f 0b 62b 77a 77a 77a 55e 80a 80a 61e 14g 16a 56b 62e 2e 0d 1b 1f 2d 1d 62b 56e 15b 56b 77e 77e 77e 62e 9b 7e 7e 7e 9a 2a 2f 0c 40b 46a 36e 36b 40e 2c 77b 17g 16g 10c 17a 56d 77a 62a 0a 62d 77e 77e 56a 14c 77f 2c 0a 62b 56e 56d 62a 2f 2c 1g
-112: 0b 77b 16a 17a 16g 10d 56b 55a 65e 29a 29a 29a 29a 55h 12d 77f 0a 1b 77b 17c 14a 56d 62a 0f 62b 56e 13a 15g 17g 10b 14f 14f 15f 56b 77e 62e 0b 1e 1c 1e 2f 1f 62b 56e 56b 77e 62e 2g 0g 1b 9b 8e 6c 6b 5c 7b 0c 1f 0c 40d 35a 35c 40e 2c 2d 77b 16e 17c 13c 16c 56b 55a 65e 29a 29a 29a 29a 55h 15d 77f 2d 2c 77b 15g 10g 56d 62a 1a 62b
-104: 1e 77b 11f 12c 15b 15d 55d 23e 20e 21g 18d 19f 20d 65d 56a 77f 1b 1b 62d 56a 14f 10f 77f 62b 56e 15g 14g 16e 14g 56b 77e 77e 77e 62e 2g 0f 0a 1d 62b 77a 62a 62b 56e 14a 77f 1f 2f 2e 62b 62a 7f 8b 7a 8a 5f 8d 7e 7e 7e 7e 8e 7b 2b 0c 1b 77b 16e 11a 14b 14g 55d 23e 21e 20e 18g 18b 18a 65d 56a 77f 1f 1b 62d 56a 14e 16e 77f 62b 56e
-96: 0d 77b 16f 14b 16b 56b 65h 21e 21c 23b 23a 21c 21f 29f 77b 56d 62a 0e 2f 77b 14a 14b 56d 56e 56b 56a 56b 77e 56a 77f 2c 2b 62b 62a 1c 2e 1f 62b 56e 56b 62e 77b 15d 16e 77f 0d 1d 62b 56e 77f 9d 9e 2a 7f 5g 3f 5d 5f 8b 7a 7a 9e 1b 2e 25b 55h 16c 15e 16e 56b 65h 21c 20g 23b 23a 18g 18g 29f 77b 56d 62a 2e 1d 77b 16f 11d 56d 56e 56b
-88: 9a 77b 16c 16b 16b 56d 65f 20c 23b 25e 29b 20f 19b 29f 62d 77e 62e 25b 25a 62d 77e 77e 77e 77e 62e 62d 62e 2f 77b 77f 0f 62b 56e 77f 2b 2d 62b 56e 16a 56d 77a 56e 15e 15a 56d 77a 77a 56e 16e 77f 1c 9b 7e 8e 5g 5d 8b 7a 9e 2a 2a 0f 2c 9b 22h 80b 14a 14a 17e 56d 65f 18d 23b 25e 29b 21f 21b 29f 62d 77e 62e 25b 25a 62d 77e 77e 77e 77e 62e
-80: 7b 77b 17b 17c 14b 16g 80f 18a 23d 29a 23e 20c 76b 55g 77a 77a 62a 25d 25e 1f 2d 1d 0a 1e 1c 2g 62b 77a 56e 77f 0g 77b 15c 77f 1f 2b 77b 14b 17g 17e 56b 56a 14a 17a 15e 14g 10e 17f 14b 77f 0e 7f 5f 5b 3a 3c 8d 7e 7e 7e 7e 7e 7e 8e 30b 80b 10a 15a 13e 14g 80f 18e 23d 29a 23e 20e 76b 55g 77a 77a 62a 25d 25e 1c 2d 0a 2b 2f 2a
-72: 7b 77b 17c 17c 15e 17e 61d 80a 76a 18d 76b 80a 61e 10g 14e 10b 77f 1c 1d 0d 2a 1f 0b 2f 2a 1f 77b 56b 77e 62e 62b 56e 13e 77f 0b 0e 77b 14d 56b 77e 62e 77b 15f 12a 17c 16f 15f 14d 15c 77f 9b 8e 5f 3d 6g 3d 3c 3f 3e 3c 6e 4f 3b 3g 30b 76d 61a 16e 12a 17b 61d 80a 76a 20b 76b 80a 61e 16g 17f 17f 77f 0g 0a 1g 2g 2a 1e 1f 0f
-64: 9e 77b 11b 14f 14a 17d 13f 14b 61d 80a 61e 14f 15c 15c 15d 16e 56d 77a 77a 62a 1a 1d 1g 0e 0g 1c 62d 62e 0e 0f 62d 56a 56b 62e 62b 77a 56e 17c 77f 0c 1e 77b 15e 16d 14b 14f 16a 14d 17b 77f 7f 3f 3f 6g 3g 3a 6d 4a 3b 6f 6c 3f 6b 8b 27g 65c 61e 15e 17g 14b 15a 15b 61d 80a 61e 12e 16a 14e 17a 14d 56d 77a 77a 62a 1e 1d 0d 1f 2g
-56: 0f 77b 11d 17e 17a 56b 56a 17f 15e 15e 14f 15f 15f 56b 56a 14f 17f 17f 56b 62e 62b 77a 62a 1c 0f 62b 62a 2a 0d 0g 2g 62d 62e 0d 62d 56a 15d 16c 77f 1b 62b 56e 16g 17g 10b 14f 15f 16c 15b 77f 7f 3g 4d 3d 4f 6e 5g 4a 6f 6b 3e 4b 8b 9e 0b 77b 14e 15f 13c 56b 56a 10a 16f 17a 16c 16e 14e 56b 56a 14d 16c 16f 56b 62e 62b 77a 62a 2e 1d
-48: 2g 77b 56b 77e 77e 62e 62d 77e 77e 56a 17g 16d 56b 62e 62d 77e 77e 77e 62e 1b 77b 12d 77f 2a 62b 56e 77f 2g 2b 2b 2e 0e 0g 62b 77a 56e 56b 77e 62e 1f 77b 17e 17b 16c 15c 15c 15d 56b 77e 62e 9d 7a 7a 8a 5b 4f 3b 4b 4a 4a 8b 7a 9e 1b 0f 77b 56b 77e 77e 62e 62d 77e 77e 56a 17g 12b 56b 62e 62d 77e 77e 77e 62e 0a 77b 14e 77f 0f 62b
-40: 0g 62d 62e 1c 0g 2f 1d 0g 0b 62d 77e 77e 62e 0d 0e 2c 1d 0b 1e 2g 77b 14g 56d 77a 56e 17b 56d 62a 1g 0b 2f 1a 1b 77b 16c 15a 56d 62a 0c 62b 56e 15c 14g 14g 56b 77e 77e 62e 2d 2d 1c 1g 0a 7f 3f 4e 6a 5d 4a 8b 9e 1e 2b 1f 2f 62d 62e 2b 2g 1b 2b 0g 0g 62d 77e 77e 62e 1a 0g 2g 2g 1d 2e 0f 77b 12g 56d 77a 56e
-32: 7e 9a 2g 1f 62b 77a 62a 0f 0f 2e 2c 9b 9a 1g 0a 9b 9a 0f 1c 0a 77b 56b 56a 15d 15d 14e 11f 77f 1d 2a 1c 1b 0c 62d 56a 15c 15b 56d 62a 77b 15f 15d 15g 17b 77f 2d 62b 77a 77a 77a 77a 77a 77a 53e 67a 3g 4f 3a 4c 7b 0b 1c 9b 7e 7e 9a 0a 2g 62b 77a 62a 1f 2g 1e 1f 9b 9a 2f 1d 9b 9a 0f 1b 2g 77b 56b 56a 16d 10d
-24: 3e 7b 0f 2f 77b 56b 62e 1e 9b 9a 1a 9d 9e 2g 2c 7f 7b 1f 1e 0d 62d 62e 77b 17f 15b 15c 16e 56d 73a 73c 77a 77a 77a 62a 77b 14g 15c 15e 77f 77b 10a 15b 10a 17b 77f 62b 56e 15f 16g 15f 17a 16a 12c 56b 63h 5a 5f 3g 6c 7b 2a 1c 7f 3d 5g 7b 0d 0e 77b 56b 62e 0b 9b 9a 0e 9d 9e 2e 0g 7f 7b 1f 0a 1b 62d 62e 77b 14g 17b
-16: 6f 7b 1c 1d 77b 56d 62a 0d 9d 9e 0b 2b 0e 1e 0f 9d 9e 2b 1e 0e 0g 62b 56e 17f 16a 17b 61b 80e 76e 65d 56a 16a 17a 56d 56e 13a 17d 56b 62e 77b 14d 17b 14a 16e 56d 56e 16a 17e 56b 77e 56a 17a 10b 77f 7f 3c 4c 3f 4g 7b 2e 0b 7f 5a 4d 7b 0a 2c 77b 56d 62a 0b 9d 9e 1b 1c 2b 0a 1c 9d 9e 0c 0a 2b 1c 62b 56e 16d 16b
-8: 7a 9e 0d 0e 62d 56a 77f 1g 1f 1e 2b 2c 2b 0g 2c 2d 0f 2c 0b 2e 62b 56e 16c 61b 80e 80e 76e 23b 29e 25e 62d 77e 56a 16a 17f 10a 15d 56d 77a 56e 17e 17g 13c 15f 16e 14g 16e 10b 77f 2c 62d 56a 14g 56d 53e 67a 6c 4b 6c 7b 1b 2b 7f 8b 7a 9e 2f 1f 62d 56a 77f 2f 1b 0g 2b 0f 1g 0b 1g 1e 2b 2f 2b 2e 62b 56e 15g 15a 14c
0: 1c 1f 1a 1d 1f 77b 56d 77a 62a 62b 77a 62a 1g 2e 1b 2b 2d 0g 0d 62b 56e 14d 14b 80f 18b 20b 18b 29f 0e 0c 0a 1d 62d 56a 14c 15g 17f 56b 77e 77e 56a 56b 56a 17b 17a 15g 10b 15g 56d 62a 0d 77b 10a 15f 56b 66e 7a 7a 7a 9e 1a 2d 9d 9e 2c 1f 1b 1a 2c 77b 56d 77a 62a 62b 77a 62a 2g 2e 0g 1e 2c 1b 0g 62b 56e 17f 15f 56b 77e
8: 0f 2a 9b 7e 9a 77b 13c 14g 56d 56e 17f 77f 1a 2a 1d 0e 0g 0a 62b 56e 61b 80e 55c 65h 20e 19d 19e 22d 7e 7e 7e 7e 9a 77b 14g 16b 56b 62e 2b 2c 62d 62e 62d 56a 15c 56b 77e 56a 15f 56d 62a 62d 56a 14g 77f 1g 2e 1a 2a 0c 0b 2g 1g 1b 1e 1b 9b 7e 9a 77b 14b 16c 56d 56e 16f 77f 0b 2g 2f 2a 0c 0d 62b 56e 14c 16f 56b 62e 9b
16: 0b 9b 8e 4c 7b 77b 15f 15a 10f 16a 17c 77f 2d 2e 1b 2b 1f 62b 56e 15b 80f 76b 73f 27d 24a 21f 24b 28e 3c 5a 4e 5f 8d 53h 17g 10e 77f 2b 0a 1a 2d 0e 0e 77b 56b 62e 1e 62d 56a 14d 56d 77a 56e 14a 77f 1b 2f 1b 1f 2g 0f 2d 0b 0f 0a 9b 8e 6d 7b 77b 16e 14b 17b 10c 16e 77f 1f 1e 1b 1c 2a 62b 56e 14g 15d 17f 53d 7e 8e
```

End of map.
