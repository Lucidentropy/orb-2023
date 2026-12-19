# Sulfurious (Starsiege: Tribes map)

A description of the Sulfurious map from Starsiege: Tribes (1998), for rebuilding it in another game or engine. The values come from the game's own mission, terrain and model files. Lengths are in meters and angles in radians unless noted.

Sections: 1 Overview, 2 Coordinates, 3 Environment, 4 Objects, 5 Buildings, 6 Shapes, 7 Textures, 8 Files and formats, 9 Terrain. The last line is "End of map."; if it is missing, this copy was cut short.

## 1. Overview

- Map id: `sulfurious`
- Mission type: Open Call, CTF
- Score limit: 10
- World: mud (palette `mud.day`)
- Play area: x -256 to 256, y -262 to 262
- Preview: https://clanorb.com/tribes?map=sulfurious

Briefing from the game:

> Mission Type: Capture the Flag
>
> Planet: Vagustus III
>
> Weather: Gaseous
>
> Time of Day: Afternoon
>
> Number of Teams: 2
>
> Description: Recent tectonic activity in the region has caused this once-lush area between the Diamond Sword and Blood Eagle tribes' outposts to become geothermally active. Hot sulfur and other noxious volcanic minerals are venting through the many geysers being formed. The lake between the two bases has completely evaporated, leaving a dry mud and ash riverbed and the thick ash atmosphere has limited visibility to only several hundred metres.
>
> Briefing: Each team must grab the other's flag and bring it back to your base to capture it for 1 point.
>
> The first team to reach 8 points shall be the victor and claim this hazardous region for its own.
>
> Map By: |MX3| DOX
>
> Version. 1.0

Named places:

| Place | Team | Position x, y, z |
| --- | --- | --- |
| Children of the Phoenix Outpost | none | 19.92, -135.09, 40.01 |
| Starwolf Outpost | none | -52.25, 127.88, 38.08 |

## 2. Coordinates

- Right-handed, z up: x is east, y is north, z is height. 1 unit is 1 m.
- Rotations are `rx, ry, rz`. A point `v` of a model lands at `position + Rz(rz) · Rx(rx) · Ry(ry) · v`, each a standard right-handed rotation matrix.
- For a y-up engine, use `(x, z, -y)`. The building vertices in `interiors.bin` are already stored that way.
- Scale reference: a player in light armor is 2.2 m tall, runs at 11 m/s and jets forward at up to 22 m/s.

## 3. Environment

- Direction to the sun: (-0.321, -0.383, 0.866), azimuth 220° clockwise from north, 60° above the horizon.
- Sunlight RGB (0 to 1): 0.4, 0.4, 0.4
- Ambient light RGB (0 to 1): 0.2, 0.2, 0.2
- Haze: starts at 200 m and is solid at 400 m, the view distance. Colour #b6825d.
- Sky: https://clanorb.com/images/tribes/worlds/mud/mudsky_day.png, a band of 16 panels around the viewer. The bottom row (#b6825d) sits on the horizon and the top row (#c6b679) at 19.3° up, filling the sky above it. Each panel covers 22.5°, so the band goes around once. Panel 0 (from 0) starts at north and they run clockwise.
- Weather: none.
- Gravity: (0, 0, -20) m/s².

## 4. Objects

Everything the mission places. "Team" is the side that owns it at the start; "none" is neutral or capturable. "Group" is the mission folder it sits in: objects that share one, such as a tower, its switch and its turrets, belong together.

### Buildings and rocks (13)

"Model" is listed in section 5.

| Model | Name | Team | Group | Position x, y, z | Rotation rx, ry, rz |
| --- | --- | --- | --- | --- | --- |
| ampipecon | ampipecon1 | Blood Eagle | - | 35.55, -197.96, 27.06 | 0, 0, -3.1227 |
| logo3 | logo31 | Blood Eagle | - | 34.76, -180.32, 37.95 | 0, 0, -3.1227 |
| logo2 | logo21 | Blood Eagle | - | 36.01, -212.19, 43.29 | 0, 0, 0.02 |
| COPScargo1 | COPscargo11 | Blood Eagle | - | 1.61, -163.7, 34.27 | 0.249, 2.0556, -0.1292 |
| COPLCargo2 | COPlcargo21 | Blood Eagle | - | 6.93, -163.75, 33.27 | 0, 0, 1.3595 |
| COPLCargo1 | COPlcargo11 | Blood Eagle | - | 2.89, -173.45, 33.82 | 0, 0, -0.7599 |
| ampipecon | ampipecon1 | Diamond Sword | - | -53.51, 193.38, 30.66 | 0, 0, 0 |
| logo3 | logo31 | Diamond Sword | - | -53.44, 175.27, 41.63 | 0, 0, 0 |
| logo2 | logo21 | Diamond Sword | - | -53.36, 206.93, 46.9 | 0, 0, -3.1394 |
| COPLCargo2 | COPlcargo21 | Diamond Sword | - | -72.59, 154, 32.94 | 0, 0, 0 |
| COPLCargo2 | COPlcargo21 | Diamond Sword | - | -84.77, 157.4, 32.91 | 0, 0, 2.2595 |
| COPScargo3 | COPscargo31 | Diamond Sword | - | -76.46, 151.38, 34.63 | 0.3103, 0.9973, -3.1257 |
| EXPBRIDGE | expbridge1 | none | - | -29.96, 4.53, 35.96 | 0, 0, 0.2399 |

### Equipment, turrets and items (39)

"Type" is described in section 6.

| Type | Name | Team | Group | Position x, y, z | Rotation rx, ry, rz |
| --- | --- | --- | --- | --- | --- |
| ELFTurret | ELF Turret 1 | Blood Eagle | - | 45.26, -206.41, 51.9 | 0, 0, 0.05 |
| ELFTurret | ELF Turret 2 | Blood Eagle | - | 26.42, -206.75, 51.78 | 0, 0, -0.02 |
| FlagStand | Stand1 | Blood Eagle | - | 35.49, -196.18, 52.63 | 0, 0, 1.5794 |
| Generator | Generator 1 | Blood Eagle | - | 25.93, -194.13, 33.06 | 0, 0, 1.5794 |
| Generator | Generator 2 | Blood Eagle | - | 44.91, -193.8, 33.04 | 0, 0, 1.5994 |
| InventoryStation | Inventory station 1 | Blood Eagle | - | 35.5, -194.26, 33.3 | 0, 0, 0.02 |
| InventoryStation | Inventory station 2 | Blood Eagle | - | 35.77, -206.89, 44.76 | 0, 0, -3.1226 |
| RepairPack | RepairPack1 | Blood Eagle | - | 33.15, -204.5, 33.56 | 0, 0, -0.4 |
| RepairPack | RepairPack1 | Blood Eagle | - | 38.19, -204.41, 33.69 | 0, 0, -0.32 |
| flag | flag1 | Blood Eagle | - | 35.48, -196.25, 52.67 | 0, 0, 0 |
| InventoryStation | InventoryStation1 | Diamond Sword | - | -53.44, 202.13, 48.38 | 0, 0, 0 |
| ELFTurret | ELF Turret 1 | Diamond Sword | - | -63.02, 201.9, 55.34 | 0, 0, -3.1027 |
| ELFTurret | ELF Turret 2 | Diamond Sword | - | -44.01, 202.13, 55.39 | 0, 0, 3.1394 |
| Generator | Generator 1 | Diamond Sword | - | -43.93, 189.33, 36.6 | 0, 0, -1.5994 |
| Generator | Generator 2 | Diamond Sword | - | -62.93, 189.21, 36.6 | 0, 0, -1.5594 |
| FlagStand | Stand1 | Diamond Sword | - | -53.4, 191.25, 56.16 | 0, 0, 0 |
| InventoryStation | InventoryStation1 | Diamond Sword | - | -53.54, 189.64, 36.96 | 0, 0, -3.1227 |
| RepairPack | RepairPack1 | Diamond Sword | - | -50.96, 199.67, 37.16 | 0, 0, 0 |
| RepairPack | RepairPack1 | Diamond Sword | - | -56, 199.88, 37.16 | 0, 0, 0 |
| flag | flag1 | Diamond Sword | - | -53.46, 191.16, 56.23 | 0, 0, 0 |
| SteamOnGrass2 | GrassVent1 | none | Vents | -98.53, 237.75, 45.42 | -0.0599, 0.0904, -1.4932 |
| SteamOnMud2 | MudVent1 | none | Vents | -16.25, -204.17, 47.63 | 0.1233, 0.5691, 1.208 |
| SteamOnMud | MudVent1 | none | Vents | -33.64, -147.56, 31.47 | 0, 0, 0 |
| SteamOnGrass | GrassVent1 | none | Vents | 120.91, -182.71, 47.95 | 0.1853, -0.4886, -0.8336 |
| SteamOnMud | MudVent1 | none | Vents | 9.92, -117.57, 38.63 | -0.2386, -0.1892, 1.1848 |
| SteamOnMud2 | MudVent1 | none | Vents | -101.93, 135.54, 37 | -0.2246, -0.1029, -1.0839 |
| SteamOnMud | MudVent1 | none | Vents | -24.42, 143.38, 46.95 | -0.0961, -0.5752, -0.7466 |
| SteamOnGrass2 | GrassVent1 | none | Vents | -104.06, 71.13, 40.59 | 0, 0, 0 |
| SteamOnMud | MudVent1 | none | Vents | 3.64, 177.38, 51.3 | 0, -0.4999, -0.6999 |
| SteamOnGrass2 | GrassVent1 | none | Vents | -104.75, -112.13, 41.23 | 0, 0, -1.0196 |
| SteamOnMud | MudVent1 | none | Vents | -159.2, 34.8, 45.61 | 0, 0, 0 |
| SteamOnGrass2 | GrassVent1 | none | Vents | -271.77, 65.02, 31.02 | 0, 0, 0 |
| SteamOnGrass2 | GrassVent1 | none | Vents | -226.88, -140.27, 44.93 | -0.4778, -0.0472, 2.4481 |
| SteamOnMud | MudVent1 | none | Vents | 98.37, 63.53, 50.24 | 0, -0.38, 1.0797 |
| SteamOnMud2 | MudVent1 | none | Vents | -151.05, -183.89, 39.48 | 0.2568, -0.193, -2.1746 |
| SteamOnGrass | GrassVent1 | none | Vents | 166.13, -94.99, 67.88 | 0, 0, 1.3597 |
| SteamOnGrass2 | GrassVent1 | none | Vents | 72.65, 157.22, 61.01 | 0, 0, 0 |
| SteamOnMud2 | MudVent1 | none | Vents | -225.57, 203.88, 52.27 | -0.4655, -0.3594, -0.2061 |
| SteamOnGrass2 | GrassVent1 | none | Vents | -183.96, -106.63, 37.34 | 0, 0, -1.1797 |

### Elevators and doors (8)

Each moves between its path points. Elevators start at the first point. Doors are open at the first point and closed at the last.

| Type | Name | Team | Group | Path: (position) / (rotation) of each point |
| --- | --- | --- | --- | --- |
| DoorDiagonal | Roof Shutter 3 | Blood Eagle | Roof 3 | (43.33, -187.75, 50.49) / (0, 0, -3.1288) → (43.29, -185.38, 48.07) / (0, 0, -3.1293) |
| DoorForceField5x5 | Rear Forcefield | Blood Eagle | Rear Forcefield | (35.73, -207.26, 37.59) / (0, 0, 0.02) → (35.73, -207.26, 32.59) / (0, 0, 0.02) |
| DoorDiagonal | Roof Shutter 1 | Blood Eagle | roof 1 | (27.31, -188.03, 50.5) / (0, 0, -3.1292) → (27.3, -185.64, 48.07) / (0, 0, -3.1294) |
| DoorDiagonal | Roof Shutter 2 | Blood Eagle | Roof 2 | (35.23, -187.92, 50.49) / (0, 0, -3.129) → (35.29, -185.5, 48.07) / (0, 0, -3.1293) |
| DoorForceField5x5 | Forcefield | Diamond Sword | Backdoor Forcefield | (-53.76, 202.63, 41.24) / (0, 0, 0) → (-53.76, 202.63, 36.24) / (0, 0, 0) |
| DoorDiagonal | Roof Shutter 1 | Diamond Sword | roof 1 | (-45.5, 183.76, 54.5) / (0, 0, 0) → (-45.5, 180.88, 51.65) / (0, 0, 0) |
| DoorDiagonal | Roof Shutter 2 | Diamond Sword | Roof 2 | (-53.5, 183.66, 54.49) / (0, 0, 0) → (-53.5, 180.88, 51.65) / (0, 0, 0) |
| DoorDiagonal | Roof Shutter 3 | Diamond Sword | Roof 3 | (-61.5, 183.66, 54.49) / (0, 0, 0) → (-61.5, 180.88, 51.65) / (0, 0, 0) |

### Spawn points (60)

By team and group. Each is (x, y, z, heading rz).

- Blood Eagle, DropPoints / start: (26.7, -192.3, 52.1, 0.04) (43.4, -192, 52.1, -0.04) (35.4, -193.2, 52.5, 0) (31.4, -208.3, 52.1, 0.02) (39.3, -208.2, 52.1, -0.04) (35.5, -208, 52.1, 0.02) (43.8, -202.8, 52.1, 0) (27.5, -203.5, 52.1, 0.04) (41, -198.2, 52.1, -0.04) (29.4, -198.3, 52.1, 0.04) (86.1, -205.5, 46.4, 0.04) (90.4, -210.1, 49.7, -0.08) (96, -207.9, 54, -0.2) (93.6, -202.4, 50.4, 0.1) (102.7, -206.7, 55.4, -0.04) (98.7, -200.8, 51.2, -0.08)
- Blood Eagle, DropPoints / Random: (43.4, -192, 52.1, -0.04) (26.7, -192.3, 52.1, 0.04) (39.3, -208.2, 52.1, -0.04) (27.5, -203.5, 52.1, 0.04) (31.5, -208.3, 52.1, 0.02) (83.6, -214.9, 46.2, 0.04) (43.8, -202.8, 52.1, 0) (-5.9, -159.2, 33.8, -0.14) (45.5, -198.8, 33.6, 1.6) (25.4, -198.9, 33.6, -1.5) (27.3, -198.5, 44.6, 0.06) (43.4, -198.1, 44.6, -0.06) (83.7, -162.7, 46, 0.74) (8.1, -221.2, 40.3, 0.02)
- Diamond Sword, DropPoints / start: (-61.4, 187.1, 55.7, -3.14) (-53.3, 188.7, 56.3, -3.1) (-45.1, 187.2, 55.7, 3.08) (-47.5, 191.9, 55.7, 3.06) (-59.4, 192.1, 55.7, -3.14) (-61.4, 197.9, 55.7, -3.12) (-45.4, 198, 55.7, 3.12) (-53.7, 202.9, 55.7, 3.12) (-58, 202.9, 55.7, -3.1) (-49.2, 202.9, 55.7, 3.08) (2.3, 207.8, 48, 2.74) (-0.5, 211.1, 47.8, 2.64) (-3.7, 214.9, 47.6, 2.62) (6.2, 218.6, 50.5, 2.76) (3.3, 221.9, 50.4, 2.64) (-0.1, 225, 51, 2.64)
- Diamond Sword, DropPoints / Random: (-61.5, 187.1, 55.7, -3.14) (-45.1, 187.2, 55.7, 3.08) (3.3, 221.9, 50.4, 2.64) (-47.5, 191.9, 55.7, 3.06) (-61.4, 197.9, 55.7, -3.12) (-0.5, 211.1, 47.8, 2.64) (-45.4, 198, 55.7, 3.12) (-86.1, 211.4, 38.5, 2.88) (-113.1, 158.4, 40.7, -3.04) (-37.5, 159.9, 39.7, 2.96) (-43.6, 193.6, 37.2, 1.58) (-63.5, 193.6, 37.2, -1.56) (-61.5, 193.4, 48.2, 3.06) (-45.6, 193.4, 48.2, -3.1)

### Viewpoints (7)

The mission's observer cameras, for comparing a rebuild with the original.

| Camera | Position x, y, z | Pitch (negative looks down) | Heading rz |
| --- | --- | --- | --- |
| Diamond Sword Camera 1 | -106.28, 113.69, 51.94 | -0.2 | -0.96 |
| Blood Eagle Camera 1 | 61.72, -116.9, 62.61 | -0.2 | 2.42 |
| Blood Eagle Camera 2 | 46.71, -200.44, 39.02 | -0.2 | 1.12 |
| Diamond Sword Camera 2 | -42.23, 196.64, 42.94 | -0.2 | 2.18 |
| Diamond Sword Camera 3 | -69.74, 216.67, 68.33 | -0.3 | -2.763 |
| Blood Eagle Camera 3 | 26.08, -224.46, 62.8 | -0.4 | -0.3 |
| Midfield Camera 1 | -9.79, -5.21, 48.8 | -0.03 | 0.74 |

## 5. Buildings

Sizes are in the model's own axes before its rotation. Textures are listed with their layer in `interiors.png` and the area they cover, largest first. The full geometry, inside and out, is in `interiors.bin` (section 8).

| Model | Placed | Size x × y × z | Min corner | Max corner | Triangles | Textures (layer, m²) |
| --- | --- | --- | --- | --- | --- | --- |
| ampipecon | 2 | 33 × 35 × 26 | -16.5, -17.5, 0 | 16.5, 17.5, 26 | 3480 | base_steel.bmp (0, 1937), imp_wall2.bmp (26, 1199), ext_grey3.bmp (25, 929), idkmetalstrip.bmp (2, 769), idkmetal.bmp (5, 669), metal_ft.bmp (4, 666), redylight.bmp (21, 470), cold_32b.bmp (9, 308), cold_wt.bmp (3, 290), idkvent.bmp (7, 262), light_metal.bmp (11, 230), light_dark.bmp (1, 118), redrib.bmp (22, 117), iltwindow1.bmp (6, 112), metal_64b.bmp (18, 96), redvent.bmp (27, 96), carpet_base.bmp (8, 92), ivent.bmp (23, 85), special_metal.bmp (13, 80), carpet_cap.bmp (19, 72), carpet_strait.bmp (20, 65), imp_wall1.bmp (14, 54), special_shield.bmp (12, 42), itube.bmp (24, 18), cold_16b.bmp (10, 18), dropeagle1.bmp (16, 15), base_gold.bmp (17, 13), metal_32b.bmp (15, 9), hdisplay_vertical.bmp (31, 8), display_weapons.bmp (30, 6), display_comm.bmp (29, 6), display_command.bmp (32, 4), display_status.bmp (33, 2), display_defense.bmp (28, 1) |
| logo3 | 2 | 4 × 2 × 8 | -2, 0, 0 | 2, 2, 8 | 12 | base_rock.bmp (34, 80), base.emblem3.bmp (35, 32) |
| logo2 | 2 | 8 × 2 × 8 | -4, 0, 0 | 4, 2, 8 | 12 | base_rock.bmp (34, 128), base.emblem2.bmp (36, 64) |
| COPScargo1 | 1 | 1.9 × 2 × 1 | -1, -1, 0 | 0.9, 1, 1 | 188 | droppheonix4.bmp (37, 18), warm_32b.bmp (38, 0) |
| COPLCargo2 | 3 | 6 × 8 × 4 | -3, -4, 0.5 | 3, 4, 4.5 | 92 | droppheonix3.bmp (40, 108), droppheonix2.bmp (39, 80), light_dark.bmp (1, 7) |
| COPLCargo1 | 1 | 4.9 × 3.5 × 2.5 | -2.6, -1.6, 0 | 2.3, 1.9, 2.5 | 132 | ext_grey.bmp (45, 44), base.emblem1.bmp (42, 8), base.emblem5.bmp (43, 8), base.emblem4.bmp (41, 5), rock.bmp (44, 3), special_shield.bmp (12, 2) |
| COPScargo3 | 1 | 4 × 3 × 1.5 | -2, -1.5, 0 | 2, 1.5, 1.5 | 60 | droppheonix3.bmp (40, 37), droppheonix2.bmp (39, 4), dropeagle4.bmp (46, 3) |
| EXPBRIDGE | 1 | 16 × 128 × 22.5 | -8, -64, 0 | 8, 64, 22.5 | 796 | ext_iron.bmp (48, 4852), ext_grey.bmp (45, 2048), warm_wt.bmp (47, 1850), ext_iron2.bmp (51, 954), warm_32b.bmp (38, 80), base_warm.bmp (50, 64), warm_ft.bmp (49, 39) |

## 6. Shapes

What each object type in section 4 is. Sizes are at rest, before rotation. The geometry is in `shapes.bin` (section 8) under the shape name; a dash means that file does not have it.

| Type | What it is | Shape | Size x × y × z | Textures (layer) |
| --- | --- | --- | --- | --- |
| DoorDiagonal | Sliding door, cut diagonally | door_4x4_diagonal | 4 × 5 × 4 | reddish_wall.bmp (17), metal_strip.bmp (16) |
| ELFTurret | Turret with a short-range electric beam | chainturret | 2.2 × 2.3 × 1.8 | scorp1.bmp (6), base_tex.bmp (5), tech_plate.bmp (12) |
| FlagStand | Stand a flag rests on | flagstand | 1.7 × 1.7 × 0.2 | turbase.bmp (15) |
| DoorForceField5x5 | Force field door, 5 × 5 m | forcefield_5x5 | 5 × 0.5 × 5 | forcefield.bmp (100) |
| Generator | Main generator; the equipment it powers stops working when it is destroyed | generator | 2.6 × 3.5 × 3 | pwrgenr1.bmp (2), pglite00.bmp (25), blite04.bmp (26), blue_blink0.bmp (20) |
| InventoryStation | Station where players change armor, weapons and packs | inventory_sta | 5.2 × 1.8 × 3.6 | amoncmd.bmp (4), amocmd00.bmp (35), sat_up.bmp (42), invtpnl1.bmp (41), red_blink0.bmp (36), blue_blink0.bmp (20) |
| RepairPack | Backpack with a repair gun, for fixing equipment and players | armorpack | 0.4 × 0.2 × 0.5 | armorpack.bmp (75), rlight00.bmp (74), rlite03.bmp (76) |
| flag | A flag, at its home position | flag-beagle, flag-dsword | 0.9 × 0.1 × 2 | beagle.flag.bmp (107), rgb:26,26,26 (106) |
| SteamOnGrass2 | Steam rising from the ground | - | - | - |
| SteamOnMud2 | Steam rising from the ground | - | - | - |
| SteamOnMud | Steam rising from the ground | - | - | - |
| SteamOnGrass | Steam rising from the ground | - | - | - |

## 7. Textures

Colours are the mean of each texture, for picking or generating replacements without the images.

### Ground tiles (139)

Image: https://clanorb.com/images/tribes/maps/sulfurious/tiles.png. Cells are 64 × 64 px, 16 to a row, numbered from 0 at the top left. One tile covers one 8 × 8 m square.

| Tile | Bitmap | Colour | Share of the ground |
| --- | --- | --- | --- |
| 0 | mdddd1.bmp | #6b5731 | 1.39% |
| 1 | mdddd2.bmp | #6b5730 | 1.03% |
| 2 | mdddd3.bmp | #6b5831 | 1.03% |
| 3 | mdddd4.bmp | #6b5731 | 0.93% |
| 4 | mdddd5.bmp | #6b5731 | 0.78% |
| 5 | mtttt1.bmp | #65573e | 1.05% |
| 6 | mtttt2.bmp | #63553c | 0.68% |
| 7 | mtttt3.bmp | #61533a | 0.81% |
| 8 | mtttt4.bmp | #64573d | 0.68% |
| 9 | mtttt5.bmp | #66583f | 0.51% |
| 10 | mssss1.bmp | #6b592f | 0.76% |
| 11 | mssss2.bmp | #6c5a30 | 0.66% |
| 12 | mssss3.bmp | #6c5a31 | 0.56% |
| 13 | mssss4.bmp | #69582f | 0.37% |
| 14 | mssss5.bmp | #6c5a31 | 0.61% |
| 15 | mssss6.bmp | #6c5a30 | 0.66% |
| 16 | mssss7.bmp | #6c5a30 | 0.54% |
| 17 | mssss8.bmp | #6b5930 | 0.51% |
| 18 | mssss9.bmp | #6b5930 | 0.73% |
| 19 | mllll1.bmp | #6c4f28 | 0.76% |
| 20 | mllll2.bmp | #6c5129 | 0.49% |
| 21 | mllll3.bmp | #6d4f28 | 0.88% |
| 22 | mllll4.bmp | #6c5129 | 0.71% |
| 23 | mllll5.bmp | #6c5028 | 0.56% |
| 24 | mddss1.bmp | #6b5830 | 0.9% |
| 25 | mddtt1.bmp | #675736 | 0.39% |
| 26 | mdsss1.bmp | #6c5a31 | 0.73% |
| 27 | mdttt1.bmp | #65573c | 0.49% |
| 28 | msddd1.bmp | #6b5730 | 0.66% |
| 29 | msstt1.bmp | #685837 | 0.17% |
| 30 | msttt1.bmp | #66573c | 0.27% |
| 31 | mtddd1.bmp | #6a5732 | 0.83% |
| 32 | mtddd.bmp | #695732 | 0.83% |
| 33 | mdsss.bmp | #6c5a31 | 0.66% |
| 34 | mddss.bmp | #6b5930 | 0.61% |
| 35 | mddtt.bmp | #665536 | 0.61% |
| 36 | mdttt.bmp | #645539 | 0.56% |
| 37 | msddd.bmp | #6b5730 | 0.76% |
| 38 | msstt.bmp | #665736 | 0.32% |
| 39 | msttt.bmp | #645539 | 0.22% |
| 40 | mtsss.bmp | #6b5932 | 0.24% |
| 41 | mtsss1.bmp | #6b5933 | 0.37% |
| 42 | mtlll1.bmp | #6b522c | 0.2% |
| 43 | mdtll1.bmp | #6a5430 | 0.07% |
| 44 | mtldd1.bmp | #695531 | 0.15% |
| 45 | mdlss1.bmp | #6b572e | 0.02% |
| 46 | mdsll1.bmp | #6c552c | 0.02% |
| 47 | msldd1.bmp | #6b562e | 0.02% |
| 48 | msltt1.bmp | #675534 | 0.12% |
| 49 | mstll1.bmp | #6a5430 | 0.07% |
| 50 | mtlll.bmp | #6b502b | 0.37% |
| 51 | mttll.bmp | #695230 | 0.34% |
| 52 | mlsss.bmp | #6c582f | 0.27% |
| 53 | mslll.bmp | #6d5129 | 0.02% |
| 54 | mssll.bmp | #6d542c | 0.12% |
| 55 | mddll.bmp | #6c532b | 0.71% |
| 56 | mdlll.bmp | #6c5129 | 0.37% |
| 57 | mdlll1.bmp | #6c512a | 0.46% |
| 58 | mlddd.bmp | #6b562e | 0.93% |
| 59 | msltt.bmp | #665333 | 0.05% |
| 60 | mtlss.bmp | #6a5630 | 0.02% |
| 61 | mlttt.bmp | #645338 | 0.44% |
| 62 | mddll1.bmp | #6b542c | 0.56% |
| 63 | mlddd1.bmp | #6b562e | 0.85% |
| 64 | mdltt.bmp | #665333 | 0.07% |
| 65 | mdtll.bmp | #6a522e | 0.1% |
| 66 | mtldd.bmp | #69542f | 0.1% |
| 67 | mdlss.bmp | #6b562d | 0.05% |
| 68 | mdsll.bmp | #6d542b | 0.02% |
| 69 | mdstt.bmp | #665636 | 0.17% |
| 70 | mdstt1.bmp | #685736 | 0.22% |
| 71 | mdtss.bmp | #695833 | 0.27% |
| 72 | mdtss1.bmp | #6a5834 | 0.07% |
| 73 | mstdd.bmp | #695733 | 0.12% |
| 74 | mstdd1.bmp | #695733 | 0.17% |
| 75 | mlttt1.bmp | #66563a | 0.42% |
| 76 | mdltt1.bmp | #675534 | 0.2% |
| 77 | mttll1.bmp | #685433 | 0.27% |
| 78 | mlsss1.bmp | #6c582f | 0.12% |
| 79 | mslll1.bmp | #6c522a | 0.07% |
| 80 | mssll1.bmp | #6c552d | 0.07% |
| 81 | mgggg1.bmp | #645437 | 4.22% |
| 82 | mgggg2.bmp | #635437 | 3.44% |
| 83 | mgggg3.bmp | #645434 | 4.27% |
| 84 | mgggg4.bmp | #655535 | 3.22% |
| 85 | msggg.bmp | #655433 | 1.32% |
| 86 | mgtss.bmp | #685733 | 0.27% |
| 87 | mstgg.bmp | #655535 | 0.39% |
| 88 | mdgtt.bmp | #645437 | 0.46% |
| 89 | mdtgg.bmp | #655435 | 0.39% |
| 90 | mgtdd.bmp | #675633 | 0.39% |
| 91 | mdgss.bmp | #6a5731 | 0.29% |
| 92 | mdsgg.bmp | #675632 | 0.49% |
| 93 | mgsdd.bmp | #6a5731 | 0.22% |
| 94 | mggtt.bmp | #635437 | 2.56% |
| 95 | mgttt.bmp | #63543a | 2.25% |
| 96 | mtggg.bmp | #635335 | 2.91% |
| 97 | mggss.bmp | #695731 | 1.54% |
| 98 | mgsss.bmp | #6b5931 | 1.44% |
| 99 | mgstt.bmp | #655637 | 0.29% |
| 100 | mddgg.bmp | #675532 | 1.59% |
| 101 | mdggg.bmp | #655433 | 1.71% |
| 102 | mgddd.bmp | #695631 | 1.15% |
| 103 | msggg1.bmp | #655535 | 1.1% |
| 104 | mgtss1.bmp | #685835 | 0.24% |
| 105 | mstgg1.bmp | #655636 | 0.32% |
| 106 | mdgtt1.bmp | #655638 | 0.32% |
| 107 | mdtgg1.bmp | #655536 | 0.59% |
| 108 | mgtdd1.bmp | #675635 | 0.29% |
| 109 | mdgss1.bmp | #6a5832 | 0.32% |
| 110 | mdsgg1.bmp | #675633 | 0.56% |
| 111 | mgsdd1.bmp | #695732 | 0.32% |
| 112 | mggtt1.bmp | #64553a | 2.88% |
| 113 | mgttt1.bmp | #64573d | 1.64% |
| 114 | mtggg1.bmp | #635438 | 3.64% |
| 115 | mggss1.bmp | #685734 | 1.46% |
| 116 | mgsss1.bmp | #6b5931 | 1.25% |
| 117 | mgstt1.bmp | #665738 | 0.44% |
| 118 | mddgg1.bmp | #675533 | 1.46% |
| 119 | mdggg1.bmp | #645436 | 1.42% |
| 120 | mgddd1.bmp | #695631 | 1.37% |
| 121 | mdgll.bmp | #6a522c | 0.15% |
| 122 | mdgll1.bmp | #69532e | 0.12% |
| 123 | mdlgg.bmp | #67522f | 0.24% |
| 124 | mdlgg1.bmp | #675331 | 0.42% |
| 125 | mggll.bmp | #69512d | 1.07% |
| 126 | mggll1.bmp | #685230 | 1.15% |
| 127 | mgldd.bmp | #69542e | 0.42% |
| 128 | mgldd1.bmp | #69542f | 0.2% |
| 129 | mglll.bmp | #6b502a | 0.61% |
| 130 | mglll1.bmp | #6b512b | 0.68% |
| 131 | mglss.bmp | #6a562e | 0.12% |
| 132 | mglss1.bmp | #6a5630 | 0.05% |
| 133 | mgsll.bmp | #6b532c | 0.07% |
| 134 | mgsll1.bmp | #6a542e | 0.1% |
| 135 | mlggg.bmp | #655231 | 1.81% |
| 136 | mlggg1.bmp | #655334 | 1.98% |
| 137 | mslgg.bmp | #67532f | 0.17% |
| 138 | mslgg1.bmp | #675431 | 0.22% |

### Building textures (52)

Image: https://clanorb.com/images/tribes/maps/sulfurious/interiors.png. Cells are 256 × 256 px, 8 to a row, numbered from 0 at the top left. Smaller bitmaps are stretched to fill their cell.

| Layer | Bitmap | Colour |
| --- | --- | --- |
| 0 | base_steel.bmp | #6e6e6e |
| 1 | light_dark.bmp | #c5bcaf |
| 2 | idkmetalstrip.bmp | #383636 |
| 3 | cold_wt.bmp | #434650 |
| 4 | metal_ft.bmp | #58616c |
| 5 | idkmetal.bmp | #434343 |
| 6 | iltwindow1.bmp | #3f3c3a |
| 7 | idkvent.bmp | #2d2d2d |
| 8 | carpet_base.bmp | #374e5f |
| 9 | cold_32b.bmp | #424a5a |
| 10 | cold_16b.bmp | #324558 |
| 11 | light_metal.bmp | #00f4fe |
| 12 | special_shield.bmp | #3a909f |
| 13 | special_metal.bmp | #50596c |
| 14 | imp_wall1.bmp | #4c3d3b |
| 15 | metal_32b.bmp | #646b78 |
| 16 | dropeagle1.bmp | #595755 |
| 17 | base_gold.bmp | #786752 |
| 18 | metal_64b.bmp | #6b727d |
| 19 | carpet_cap.bmp | #404855 |
| 20 | carpet_strait.bmp | #424653 |
| 21 | redylight.bmp | #7e6b37 |
| 22 | redrib.bmp | #5c4e41 |
| 23 | ivent.bmp | #4a4846 |
| 24 | itube.bmp | #403d38 |
| 25 | ext_grey3.bmp | #4d4d4d |
| 26 | imp_wall2.bmp | #574747 |
| 27 | redvent.bmp | #54483e |
| 28 | display_defense.bmp | #2f494e |
| 29 | display_comm.bmp | #233f3f |
| 30 | display_weapons.bmp | #1f2821 |
| 31 | hdisplay_vertical.bmp | #354c3a |
| 32 | display_command.bmp | #254443 |
| 33 | display_status.bmp | #273a36 |
| 34 | base_rock.bmp | #4e4e50 |
| 35 | base.emblem3.bmp | #494949 |
| 36 | base.emblem2.bmp | #494949 |
| 37 | droppheonix4.bmp | #4c4238 |
| 38 | warm_32b.bmp | #50878b |
| 39 | droppheonix2.bmp | #5b3e2b |
| 40 | droppheonix3.bmp | #5a422e |
| 41 | base.emblem4.bmp | #464645 |
| 42 | base.emblem1.bmp | #494949 |
| 43 | base.emblem5.bmp | #464646 |
| 44 | rock.bmp | #272528 |
| 45 | ext_grey.bmp | #6a726a |
| 46 | dropeagle4.bmp | #58504f |
| 47 | warm_wt.bmp | #655858 |
| 48 | ext_iron.bmp | #6f5f5f |
| 49 | warm_ft.bmp | #646262 |
| 50 | base_warm.bmp | #6e5e5f |
| 51 | ext_iron2.bmp | #665958 |

## 8. Files and formats

All binary files are little-endian. They hold the exact building geometry, textures and baked light, which are too large to print here.

- **Terrain**, https://clanorb.com/data/tribes/maps/sulfurious/terrain.bin: 20480 bytes, no header. Four arrays follow one another, each with one entry per square in rows of 64 (index = j × 64 + i):
  1. uint16 height of the square's south-west corner: meters = 6.51 + value / 65535 × 69.14
  2. uint8 baked light at that corner; multiply the tile colour by value / 255
  3. uint8 tile number
  4. uint8 flags: bits 0 to 2 turn the tile (0 to 7 are the letters `a` to `h` in section 9); any of bits 3 to 5 set means a hole
- **Ground tiles**, https://clanorb.com/images/tribes/maps/sulfurious/tiles.png
- **Buildings**, https://clanorb.com/data/tribes/maps/sulfurious/interiors.bin: a uint32 JSON length, that many bytes of JSON, padding to a multiple of 4 bytes, then all vertices, then all triangle indices as uint32.
  - A vertex is 12 float32: position x, y, z (y up: game x, height, minus game y); texture u, v; texture layer; normal x, y, z; an unused -1; lightmap x, y in pixels (-1, -1 for none).
  - `models[name]` gives `vertex`, `vertices`, `index` and `indices` (firsts and counts). Indices count from the model's own first vertex.
  - `placements` lists every building and every shape that `shapes.bin` has: `pos` (game x, y, z), `rot` (rz), optional `tilt` ([rx, ry]) and `light`.
  - u and v are in whole textures and repeat. v = 0 is the top of the image.
- **Building textures**, https://clanorb.com/images/tribes/maps/sulfurious/interiors.png
- **Building lightmaps**, https://clanorb.com/images/tribes/maps/sulfurious/lightmaps.png: multiply the texture by the lightmap at pixel (lightmap x, lightmap y + the placement's `light`).
- **Shapes**, https://clanorb.com/data/tribes/base/shapes.bin: the same layout as the buildings file and shared by every map, but vertices are in game axes (z up) and relative to a part. The tenth float is the part's number in `shapes[name].nodes`. Rotate by the node's quaternion `rot` (x, y, z, w), add its `pos`, then do the same with each `parent` until it is -1.
- **Shape textures** in this map's palette, https://clanorb.com/images/tribes/base/shapes/mud.day.png: 256 × 256 px cells, 8 to a row.

This Node script (18 or later, no packages, saved as `.mjs`) downloads the files and writes `sulfurious.obj`: one terrain block and every building in place, in game axes (z up). Materials are named `tile_<number>` and `layer_<number>` after the tables in section 7, and each expects its own cell of the image as a repeating texture.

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

const SIZE = 64, ORIGIN = -768, AREA = SIZE * SIZE;
const ground = await get('https://clanorb.com/data/tribes/maps/sulfurious/terrain.bin');
const heights = new Uint16Array(ground, 0, AREA);
const tiles = new Uint8Array(ground, AREA * 3, AREA);
const flags = new Uint8Array(ground, AREA * 4, AREA);
const corner = (i, j) => [
	ORIGIN + i * 8,
	ORIGIN + j * 8,
	6.51 + (heights[(j % SIZE) * SIZE + (i % SIZE)] / 65535) * 69.14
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

const file = await get('https://clanorb.com/data/tribes/maps/sulfurious/interiors.bin');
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
writeFileSync('sulfurious.obj', lines.join('\n'));
```

## 9. Terrain

- The ground is a grid of 64 × 64 squares of 8 m. Corner (i, j) is at x = -768 + 8i, y = -768 + 8j.
- The block repeats every 512 m in both directions without end, so wrap i and j into 0 to 63.
- Heights run from 6.51 to 75.65 m and are linear between corners.
- There are no holes.

In the grids below, each row starts with its y and columns run west to east under their x. Rows run south to north down the page.

### Heights of the whole block, every 8 m

Full detail, in decimeters (234 is 23.4 m).

```
y\x -768 -760 -752 -744 -736 -728 -720 -712 -704 -696 -688 -680 -672 -664 -656 -648 -640 -632 -624 -616 -608 -600 -592 -584 -576 -568 -560 -552 -544 -536 -528 -520 -512 -504 -496 -488 -480 -472 -464 -456 -448 -440 -432 -424 -416 -408 -400 -392 -384 -376 -368 -360 -352 -344 -336 -328 -320 -312 -304 -296 -288 -280 -272 -264
-768: 258 233 273 324 385 444 503 543 545 549 555 564 571 579 588 596 606 616 582 551 528 517 516 484 476 479 496 533 558 572 569 569 570 545 525 502 481 432 466 496 508 525 550 581 592 596 594 603 612 623 627 626 622 621 606 589 567 539 502 476 448 412 373 317
-760: 237 212 237 299 379 443 492 534 552 555 560 567 575 583 594 598 606 616 585 559 542 536 512 496 489 495 516 557 579 586 569 553 530 508 475 450 434 428 432 450 475 515 550 590 634 646 643 631 633 646 646 645 644 641 634 607 574 536 495 477 448 414 361 299
-752: 219 203 232 301 379 444 500 531 540 557 563 576 588 586 597 592 591 609 580 562 548 528 514 502 500 516 546 579 596 592 565 536 504 470 437 413 397 388 398 402 436 501 537 579 625 648 655 648 656 668 665 670 662 664 661 640 583 533 476 445 394 354 310 275
-744: 199 197 236 307 391 460 508 529 535 556 574 585 586 579 576 578 581 590 570 560 540 510 498 499 508 539 562 601 620 595 563 524 481 443 406 377 363 363 365 366 395 452 500 562 599 623 639 655 672 689 677 675 674 678 686 650 587 515 442 393 346 234 269 235
-736: 176 188 240 319 409 475 509 518 523 538 557 569 568 560 558 552 562 568 556 545 500 480 456 489 520 553 587 613 618 603 566 519 463 400 378 344 329 332 335 341 366 408 462 517 580 603 616 633 653 677 686 686 682 678 677 643 549 471 398 337 294 261 228 200
-728: 157 180 242 331 413 473 495 485 480 496 515 528 531 529 534 540 543 537 540 498 460 445 442 476 519 559 590 604 606 583 544 492 438 392 357 328 337 331 334 322 341 373 424 488 557 580 593 603 635 665 673 672 678 659 648 594 490 398 329 288 246 222 202 175
-720: 143 176 246 315 380 434 455 450 434 438 456 478 480 490 505 525 525 529 521 458 424 410 423 446 515 551 567 579 583 543 507 462 419 366 338 325 325 322 321 328 342 367 394 457 532 556 568 588 615 648 657 651 646 631 611 546 449 366 288 236 199 188 167 150
-712: 138 182 244 304 358 402 423 422 400 396 410 435 443 459 484 495 502 482 451 415 385 385 409 470 519 552 539 535 519 497 464 423 392 351 335 318 323 324 314 324 331 356 379 423 499 523 538 560 589 628 628 626 618 604 566 508 424 342 265 65 174 157 145 128
-704: 146 187 250 287 350 389 407 407 389 379 386 400 414 437 460 468 463 442 406 379 354 371 411 468 528 528 502 467 463 444 414 388 367 355 329 308 319 317 314 320 331 348 365 400 480 489 497 521 557 590 586 586 552 562 546 490 415 336 258 203 164 145 129 126
-696: 170 211 265 312 352 388 404 410 398 388 387 393 392 402 423 429 427 407 380 354 328 363 405 454 506 490 461 439 418 397 367 360 350 351 329 319 321 319 306 327 340 353 363 393 437 456 463 484 523 544 551 540 531 528 519 489 423 350 269 217 179 154 140 143
-688: 200 244 293 329 364 392 414 425 420 418 413 399 383 382 397 404 397 383 361 337 333 351 387 437 481 447 420 403 372 363 338 340 348 343 332 315 326 326 325 338 352 365 367 393 420 432 440 458 502 528 537 507 514 495 516 501 436 369 302 250 212 187 169 173
-680: 236 278 309 344 377 408 435 452 446 443 434 421 409 403 393 394 381 367 351 333 285 349 381 413 438 403 387 370 354 338 320 330 328 340 337 337 338 339 340 354 366 384 401 410 419 422 418 449 501 534 543 543 532 533 525 502 453 393 342 296 257 226 208 207
-672: 271 304 332 344 399 434 465 476 475 467 464 446 431 421 420 392 373 359 351 342 346 358 379 402 408 377 362 341 323 315 318 324 335 341 349 356 356 359 362 376 392 412 430 428 435 424 427 468 524 557 574 579 574 564 547 512 465 410 367 325 288 248 230 237
-664: 302 328 359 391 428 467 510 504 507 484 471 453 440 434 433 395 370 356 352 355 363 375 386 397 391 375 340 316 308 309 323 331 329 347 360 372 374 379 386 403 422 444 472 466 454 452 468 515 566 590 602 607 605 597 564 520 471 417 372 334 305 271 256 267
-656: 334 369 390 420 460 507 540 523 507 484 473 454 441 440 439 401 373 344 367 373 380 391 404 398 385 367 341 324 318 327 337 335 341 355 374 389 398 408 422 441 471 487 507 501 493 488 537 577 618 629 636 643 633 636 580 524 470 421 361 344 316 297 290 303
-648: 380 413 440 470 507 534 550 538 512 475 425 420 431 435 441 412 390 377 382 395 395 397 408 410 404 387 366 316 329 346 337 336 341 353 388 408 424 444 469 494 510 524 534 543 531 561 594 629 659 667 673 671 658 636 577 521 472 426 389 361 339 331 333 345
-640: 422 452 482 512 535 544 539 523 507 428 400 396 413 430 439 431 410 395 404 407 408 412 419 419 412 396 386 374 364 355 337 335 343 369 405 430 445 462 486 513 528 545 562 580 588 603 631 660 687 707 714 713 694 633 575 523 467 440 400 383 384 377 379 391
-632: 459 472 500 524 538 535 512 495 481 414 375 369 385 418 446 442 438 427 432 418 421 425 435 444 430 418 414 403 398 363 340 339 339 383 422 452 464 480 501 528 548 562 589 615 618 637 660 683 705 715 718 719 696 645 586 532 487 462 436 429 429 435 431 439
-624: 487 491 498 508 519 513 495 476 441 404 373 370 380 402 422 434 432 430 437 430 432 444 456 465 460 444 432 419 391 371 348 350 366 396 437 474 482 497 516 542 567 591 612 635 645 659 679 702 721 720 725 721 704 662 578 551 494 486 492 492 493 488 492 492
-616: 509 499 496 497 502 505 493 463 433 393 366 366 363 393 426 422 418 417 420 424 433 451 494 494 515 482 452 423 391 379 357 355 371 404 446 491 499 512 529 552 582 618 632 644 659 674 693 711 728 733 733 732 724 684 630 583 535 544 546 549 548 545 543 526
-608: 524 502 489 482 482 496 483 449 426 390 367 366 374 389 411 407 405 407 404 409 423 450 489 509 523 503 470 438 412 386 372 368 375 408 456 484 512 526 542 558 581 603 621 636 655 673 692 714 733 739 744 743 713 680 649 624 612 608 616 619 614 605 590 558
-600: 533 500 476 461 451 445 436 428 412 391 376 367 370 403 391 395 393 393 389 382 404 435 485 512 512 519 480 447 418 395 382 378 384 413 445 475 501 534 546 557 570 583 599 618 640 663 681 701 720 738 757 753 709 683 665 658 665 661 664 675 666 655 640 576
-592: 534 493 459 436 418 396 395 388 380 375 351 338 334 338 347 350 358 363 367 367 374 395 457 487 479 482 468 451 420 389 389 392 406 420 441 464 483 498 512 522 536 550 572 592 619 645 669 689 706 720 722 731 699 670 675 683 695 693 691 684 668 650 632 583
-584: 531 479 438 408 384 365 349 342 328 302 291 279 277 272 278 297 328 318 339 340 336 327 349 396 432 459 453 443 415 396 392 404 431 472 440 458 467 474 480 487 498 510 526 549 575 615 650 679 702 704 707 705 677 667 674 709 706 705 709 698 673 643 614 575
-576: 510 462 413 373 344 334 297 268 256 227 174 205 208 214 221 236 244 251 258 256 253 258 279 313 372 414 426 433 400 382 384 403 458 486 473 443 443 448 450 444 460 471 484 502 525 553 582 611 638 659 690 666 645 644 662 683 699 711 710 708 679 635 591 557
-568: 481 440 379 333 289 244 212 188 168 160 146 143 158 171 177 174 158 167 175 176 157 190 211 255 313 357 396 408 364 356 363 381 427 444 435 395 397 405 413 424 426 433 432 457 477 499 525 550 574 595 610 616 585 601 627 656 675 701 701 662 632 601 568 522
-560: 427 376 340 298 231 128 148 129 126 116 100 100 122 137 141 134 100 100 100 100 124 140 161 189 243 255 297 302 304 321 326 333 339 340 352 339 337 351 375 394 394 387 385 402 418 441 473 480 507 534 504 497 506 546 592 610 634 646 655 617 597 564 543 483
-552: 363 300 282 240 188 139 113 100 100 100 100 100 109 108 120 114 100 100 100 100 100 100 124 140 152 158 158 180 192 183 187 190 197 189 227 239 257 290 324 374 353 325 310 312 325 348 374 398 416 428 389 338 411 489 541 571 560 600 595 557 536 518 523 450
-544: 301 248 238 203 161 128 100 100 99 99 99 100 109 115 115 109 100 100 100 100 100 100 100 100 100 100 100 113 90 119 128 125 126 136 137 156 176 217 263 316 293 255 230 178 235 258 279 309 325 319 289 285 312 371 402 422 438 425 494 485 481 469 436 377
-536: 273 225 212 179 158 140 131 130 113 131 133 131 132 127 118 115 100 100 100 100 98 97 94 91 91 91 100 99 105 105 100 100 100 103 115 126 141 152 187 203 201 184 163 158 165 179 200 223 233 231 218 223 234 278 297 259 328 351 372 390 394 347 370 337
-528: 267 229 205 174 169 162 153 165 164 171 180 183 134 165 150 131 112 100 100 100 98 93 93 83 100 100 100 100 100 100 100 101 100 96 100 69 113 122 134 91 140 130 113 106 122 141 165 173 179 181 173 179 183 193 227 246 258 241 297 296 323 329 322 307
-520: 260 226 206 191 182 185 200 188 202 207 231 251 245 226 204 122 129 108 100 100 99 96 93 100 100 100 100 100 100 100 100 100 100 101 95 96 99 101 106 109 109 110 109 100 111 132 148 155 159 161 162 164 162 161 192 204 217 232 243 246 278 294 295 282
-512: 252 225 208 197 192 205 213 221 238 258 282 310 331 318 266 217 165 125 102 107 104 98 88 93 93 94 100 100 100 100 100 100 100 100 97 103 97 96 100 105 107 104 107 115 124 145 157 166 169 172 175 165 154 171 188 190 199 190 211 225 255 267 260 268
-504: 248 226 213 207 210 227 238 255 262 305 334 355 374 367 349 279 211 158 124 123 110 104 89 87 90 83 100 100 100 100 100 100 98 96 95 96 99 98 104 111 114 113 124 139 168 178 171 156 155 166 169 169 168 193 207 209 210 209 227 234 241 251 268 259
-496: 246 228 219 222 231 255 280 303 316 353 392 393 411 407 400 348 268 201 159 149 135 121 102 100 95 94 95 99 100 100 100 103 99 98 87 94 105 112 116 128 123 122 128 139 151 163 171 183 195 207 214 218 221 243 244 237 226 239 232 235 236 248 259 262
-488: 243 232 230 235 256 287 321 362 398 397 413 426 429 421 404 368 318 255 207 178 164 147 126 114 106 113 97 103 100 100 100 122 119 113 99 104 125 109 139 130 135 147 162 171 185 202 226 261 282 301 312 320 325 326 306 292 289 278 259 254 250 251 265 263
-480: 245 234 236 256 283 320 359 399 418 435 446 450 469 436 414 384 361 311 269 254 218 234 186 162 160 163 153 145 100 152 162 159 149 139 138 144 164 173 175 172 184 204 220 235 255 275 306 361 427 445 457 469 478 485 470 457 384 337 256 281 272 270 272 263
-472: 255 237 260 282 315 357 398 427 446 458 456 470 464 450 439 397 368 337 319 303 305 290 272 296 242 239 240 212 221 228 235 217 221 210 204 215 224 223 224 235 252 281 300 339 370 399 411 475 514 506 519 531 547 554 549 522 477 405 352 317 301 294 284 267
-464: 278 279 290 312 347 397 442 463 481 491 495 492 485 463 432 403 375 360 363 359 363 364 366 359 281 276 277 293 299 310 311 315 309 305 298 296 297 302 311 328 348 371 390 402 435 460 490 521 556 564 576 593 622 624 615 583 545 465 401 360 329 311 292 278
-456: 303 313 329 361 399 448 486 508 525 535 537 527 508 479 437 388 392 395 400 396 399 403 389 370 348 330 326 331 352 370 381 385 385 379 377 359 351 350 354 367 403 411 413 445 470 500 532 565 599 612 623 642 643 637 612 581 534 483 422 385 345 319 305 297
-448: 328 349 378 416 457 499 531 560 583 593 591 574 545 504 451 403 419 420 413 414 415 416 409 392 379 367 361 362 386 414 454 439 439 436 436 416 398 395 406 425 454 455 466 484 501 539 572 606 636 651 664 671 655 638 612 580 536 487 441 395 346 328 317 319
-440: 367 389 431 475 523 551 579 607 625 637 632 627 579 528 473 440 432 423 417 419 426 439 424 409 394 388 384 386 399 447 477 482 486 486 482 479 472 466 476 487 496 500 509 525 547 577 609 642 676 688 695 689 667 639 617 582 541 496 452 411 367 356 348 352
-432: 422 458 498 538 574 603 631 659 677 669 665 641 605 552 506 469 446 428 419 417 426 430 427 412 402 394 390 406 436 483 500 515 524 532 539 536 538 540 540 542 542 543 550 563 586 616 648 678 700 708 706 695 676 653 624 591 551 509 468 428 401 385 379 393
-424: 492 528 563 596 629 651 679 706 711 709 667 674 632 579 525 495 459 434 424 416 417 425 422 407 391 387 399 425 461 502 522 539 557 570 581 584 592 596 600 585 582 584 589 600 621 650 691 711 720 720 719 705 685 663 636 604 566 524 483 452 430 427 436 459
-416: 537 557 581 599 618 644 669 698 730 731 726 696 656 605 560 518 479 449 428 416 407 400 395 387 379 374 395 436 489 525 548 565 578 591 604 618 627 642 632 622 616 622 631 637 653 679 716 727 734 737 730 717 699 677 652 620 585 549 516 489 469 476 498 518
-408: 567 593 613 621 631 653 674 699 731 747 746 718 679 633 587 544 496 459 434 418 398 380 369 365 361 377 397 456 507 535 562 590 596 620 623 649 657 662 658 649 645 649 655 665 681 692 711 714 729 723 725 721 717 696 673 641 607 578 552 508 479 478 501 531
-400: 597 645 653 654 661 678 695 712 734 736 734 716 696 652 610 555 505 464 434 416 387 365 357 358 367 379 415 460 508 544 575 606 608 616 633 655 676 685 679 670 667 661 667 662 666 671 682 688 700 699 709 714 737 714 699 663 633 606 553 510 489 496 516 552
-392: 619 659 678 678 694 708 734 737 741 734 730 717 707 664 618 554 507 456 421 397 380 369 368 380 365 371 401 462 501 540 578 616 608 613 630 659 657 657 651 643 624 617 618 621 623 647 658 670 653 694 672 713 726 727 708 668 629 587 550 516 501 513 536 573
-384: 639 657 669 686 700 719 729 737 745 733 729 719 715 677 621 561 502 448 420 395 379 368 363 363 364 371 392 429 480 529 578 612 613 619 629 655 650 621 636 620 606 601 592 595 613 598 657 675 697 700 710 709 710 686 662 634 605 579 554 528 518 532 560 607
-376: 638 650 657 677 709 701 739 729 736 744 707 728 714 681 636 555 493 451 414 388 369 356 350 348 350 356 370 377 460 501 549 594 612 606 634 663 649 644 635 623 569 604 559 605 623 650 669 693 714 717 711 704 687 665 641 616 595 578 559 540 540 551 581 616
-368: 643 652 657 675 711 732 739 736 737 733 739 721 708 672 634 556 491 447 407 379 349 346 340 338 337 342 363 393 430 476 525 565 588 594 621 636 642 642 653 631 623 616 628 634 641 686 698 708 714 721 717 706 687 662 637 616 597 582 572 553 556 579 605 624
-360: 647 661 673 686 711 750 734 727 706 732 721 712 694 634 582 530 483 434 396 367 351 339 337 334 336 340 360 384 414 449 492 537 569 577 610 622 624 627 629 636 639 644 645 650 662 670 707 725 742 746 743 729 708 676 649 623 619 591 568 562 574 591 608 628
-352: 669 677 690 694 717 730 668 700 713 714 713 679 643 588 547 499 453 414 375 353 348 339 341 343 345 350 359 379 403 432 467 509 546 582 599 608 607 608 610 622 618 621 629 627 632 643 659 683 701 706 700 698 687 648 626 616 613 593 587 585 593 604 625 648
-344: 669 679 686 700 678 658 656 661 681 695 691 628 575 536 498 469 432 396 363 367 361 357 353 351 352 354 360 370 391 418 449 489 530 586 579 589 588 587 586 584 573 571 569 582 588 598 612 633 656 665 670 666 657 628 611 604 602 609 594 590 607 627 642 656
-336: 666 684 676 688 651 643 639 641 644 646 621 571 528 446 463 444 433 420 401 389 380 370 366 358 356 359 357 357 367 406 434 458 510 541 553 561 568 568 559 544 502 528 532 541 549 556 555 585 610 627 640 637 624 598 581 586 589 593 594 602 617 639 654 674
-328: 658 656 654 660 632 624 620 611 614 604 527 532 499 470 453 437 432 430 416 413 393 383 373 362 358 355 355 354 371 398 420 452 486 510 522 527 527 523 509 502 494 492 493 511 517 521 527 540 561 585 606 612 582 564 557 558 574 576 585 602 623 642 658 658
-320: 646 625 621 624 620 604 601 596 587 577 540 512 492 481 460 438 433 428 416 409 401 390 377 362 354 355 350 359 374 397 417 445 472 492 498 499 486 489 479 469 461 455 472 494 496 496 477 497 519 552 573 584 547 519 516 516 529 552 560 577 609 650 654 656
-312: 568 534 546 557 573 587 588 578 566 551 527 507 497 483 469 451 432 413 397 410 408 397 364 361 360 359 359 364 390 404 420 430 470 485 486 482 475 467 458 449 445 442 465 494 510 503 481 456 503 534 554 565 532 500 490 468 494 504 528 534 554 576 587 583
-304: 483 482 487 503 521 535 541 540 542 539 532 517 508 503 501 484 467 442 415 405 394 383 373 370 368 366 369 381 400 407 431 455 473 486 483 475 464 452 442 435 435 441 468 505 532 544 487 466 497 506 512 515 503 492 481 478 474 478 497 490 501 513 519 515
-296: 423 431 443 459 482 501 511 517 529 536 540 541 537 549 533 525 509 492 441 408 388 384 383 384 384 385 386 397 417 433 448 446 493 497 491 478 461 439 427 426 431 443 472 503 531 547 516 489 487 495 502 492 486 435 485 488 484 476 472 468 464 460 460 452
-288: 393 391 407 426 453 478 498 501 528 535 539 541 544 554 558 570 544 525 471 433 408 399 391 401 403 403 404 417 438 454 469 482 501 512 502 491 474 455 440 435 430 454 481 508 531 543 514 499 446 503 510 497 491 491 497 498 499 475 465 440 440 432 418 406
-280: 357 340 372 398 431 466 497 519 527 536 540 544 540 560 571 575 567 551 507 467 440 430 421 423 423 424 426 434 466 480 490 508 519 522 514 500 486 471 438 447 451 471 495 520 541 527 518 511 513 533 534 527 521 519 523 526 524 489 470 449 431 415 396 375
-272: 327 320 338 373 415 464 507 528 532 538 544 549 556 567 581 591 588 573 547 507 478 460 453 450 443 443 450 468 503 518 530 538 539 545 522 513 494 490 470 465 471 488 512 538 549 536 531 530 545 574 577 570 558 552 552 554 550 513 480 452 429 408 388 357
-264: 286 266 303 337 398 456 504 534 538 542 548 557 566 576 586 591 593 593 572 534 508 491 475 468 461 462 475 498 525 556 569 570 556 544 526 507 489 492 480 483 486 507 532 559 568 558 555 563 587 608 611 611 607 605 592 575 556 533 494 462 435 409 383 341
```

### Ground tiles of the whole block

One entry per square, whose south-west corner is the given x and y: the tile number from section 7, then a letter for how the tile is turned, or `-` for a hole. With s running east and t north across the square (0 to 1), sample the tile at u, v (0 to 1, v down the image):

`a` u=s, v=1-t; `b` u=1-t, v=1-s; `c` u=1-s, v=1-t; `d` u=t, v=1-s; `e` u=s, v=t; `f` u=1-t, v=s; `g` u=1-s, v=t; `h` u=t, v=s.

```
y\x -768 -760 -752 -744 -736 -728 -720 -712 -704 -696 -688 -680 -672 -664 -656 -648 -640 -632 -624 -616 -608 -600 -592 -584 -576 -568 -560 -552 -544 -536 -528 -520 -512 -504 -496 -488 -480 -472 -464 -456 -448 -440 -432 -424 -416 -408 -400 -392 -384 -376 -368 -360 -352 -344 -336 -328 -320 -312 -304 -296 -288 -280 -272 -264
-768: 85b 91g 37a 66d 61a 8b 112b 135d 135e 96b 112e 95e 94b 84b 82a 84g 82d 82g 83d 81c 81a 83b 84e 81c 83b 83g 83g 84a 83a 84a 82f 84f 115f 98d 104e 41e 98b 111f 2a 1b 44d 75a 5b 6g 7g 88d 123e 129a 121d 119e 84c 81f 135b 126e 126e 125e 130e 21e 23d 125b 82d 135d 125a 136e
-760: 116e 33b 28e 63d 76f 5g 113d 96a 83f 112f 75b 61a 94b 81d 84e 81d 136b 126e 138c 85a 82d 84a 81c 83a 83d 82f 81d 82b 81e 83b 81a 84b 85d 98a 98b 97a 85e 100b 2b 1g 44b 61e 95b 112a 112a 114e 82e 136d 136e 114b 112e 114a 126f 23b 19g 21a 22b 23e 21a 122b 100a 100a 100a 110a
-752: 13g 34b 102b 120a 35f 5a 113b 96e 84f 94f 51f 43b 107f 83a 81d 84e 136d 126a 137g 85e 82a 136b 135a 84e 81d 83b 84a 84g 136b 135a 81f 84g 81b 103d 85e 103b 97e 93h 32b 32a 25f 5d 112b 81b 82e 81e 82f 84c 81e 94f 6a 112b 136d 129a 22a 19g 23b 129b 125a 128f 0c 4a 3g 34f
-744: 116a 24b 100f 118b 66d 61a 94b 81a 81a 94f 41a 18b 101e 82f 82g 81e 83a 81e 81b 83e 84d 135d 136e 96b 96a 84b 135b 135a 135d 136e 82d 82d 84b 83g 83d 115f 98b 92g 88h 70d 70h 113b 114e 81d 83b 135b 135a 103b 85a 94f 5c 95d 114a 126f 79b 79a 129b 136e 84a 118b 1b 1b 102b 92e
-736: 116e 34b 118f 118b 55f 43b 107f 82a 81e 114d 97a 85e 82b 96b 112e 96a 81e 96b 96a 82g 96b 94e 94e 95e 113d 114a 135d 136e 84f 101b 101a 81f 83d 81d 82g 97f 98d 103a 112f 117b 105e 114e 82c 114b 96a 135d 135e 138d 78a 17a 112a 95a 112b 135d 131f 80f 125b 83b 84g 101d 93a 34e 91e 115e
-728: 10a 34b 102d 102e 55f 122d 101e 83c 84c 81f 81g 81b 84b 96d 94a 96e 83f 112f 95d 114a 114d 95a 9e 113b 113a 95d 112e 96a 101b 120e 100f 85b 97e 85a 82a 85d 116a 98d 99h 112b 114b 114a 81e 112f 113d 112e 105c 131e 41b 87h 81a 112f 95d 114a 115f 80f 126b 101b 118a 92a 98e 10a 14e 15f
-720: 18c 24b 0a 1f 127b 135e 84e 84e 84d 81a 81e 136b 135a 83f 82f 81e 83b 114d 94a 114e 83g 94f 95b 114e 112f 7f 7c 112b 100b 3d 93d 116e 52b 138h 83d 82e 85d 97a 117f 95d 113e 117d 97e 117h 95b 117a 40e 11e 38f 99d 85a 96d 95a 95d 117e 49h 121b 102e 120b 110e 98a 10f 11b 16e
-712: 11a 34b 0b 3c 127d 135a 83b 81e 83c 81e 135b 130e 125b 83c 135b 136a 84d 82g 84c 96b 96a 114d 96e 83d 94f 95b 95a 113d 108h 37b 26e 17c 52d 132g 115e 85a 96b 112e 95e 5d 9g 38b 10b 86b 96e 97f 52b 78a 71b 72f 104d 96a 114d 95a 8e 51f 55b 63b 124h 83a 97f 98b 116a 10a
-704: 17d 91d 100e 120a 63d 127g 101a 83e 84c 84g 136d 126a 135e 81c 136d 135e 81c 114b 114a 112f 95d 114a 81a 96b 95e 112b 96d 94a 90f 111b 115a 116a 26b 24a 26a 86d 95e 30b 38a 30a 113b 87g 115a 85e 84e 85d 133f 80b 91d 110e 99f 94b 84c 96d 95a 75d 44f 58d 124f 83c 97f 98d 116e 14g
-696: 14a 97b 82c 123d 127c 120a 100f 81b 82d 83g 83e 83f 83e 136b 136a 96b 96a 96d 96e 114d 112a 96e 83c 112f 95b 114e 84c 81e 119d 101e 83e 110b 28e 37b 33e 29f 30b 41e 98b 87e 114e 84e 96b 112e 114a 82c 126f 79d 54e 96a 94f 94b 101b 101a 112f 6g 27d 31a 100f 82g 97f 10g 12a 15e
-688: 18a 115b 82g 126f 122b 120e 118f 96b 112e 114a 81c 84f 81e 136d 136e 114d 114e 82f 96b 112e 114a 83e 96b 113e 112b 119b 100a 110a 103a 84e 81c 100b 37b 33e 16e 41d 40e 26b 110f 81g 84a 81g 94f 95b 96e 82g 114b 51a 61e 94b 112f 88b 120e 100f 112f 5b 95b 90f 118f 83e 85d 86a 40a 16c
-680: 97a 85e 81e 123b 58e 58b 124h 96d 112a 114e 83a 114b 94e 112e 94e 94e 112e 114a 114d 112a 96e 81f 94f 5e 95d 106g 31a 28d 92f 82d 83f 118b 111b 98a 13b 18e 41b 70g 107h 84b 83a 84a 114d 114e 85b 105a 113e 8a 113b 114e 89b 31e 31b 88e 113e 95b 114e 100b 120d 119a 96b 95e 117b 115a
-672: 82b 81a 101b 102e 58b 56e 129d 126e 125e 136a 81g 114d 94a 112a 94a 94a 112a 96e 81d 81e 81e 114b 113e 7d 5f 6c 36d 73c 110h 83c 119b 102e 118f 92b 34a 71a 30e 113b 96e 82b 114b 112e 114a 81e 105d 30e 113b 94a 114e 119b 102e 0a 32d 36a 6b 94b 81c 118b 4a 100f 114d 112a 114e 81d
-664: 83a 101b 120e 2f 55f 19f 22g 22a 130b 136e 82a 83c 114b 114a 83b 114b 94e 112e 94e 114a 83b 96d 112a 95a 7g 8f 5b 29b 109b 118a 102e 3e 90d 88g 25e 36e 113b 96e 81a 84f 105b 30a 113d 112e 95e 113b 114e 82b 83f 100b 2a 2e 0f 44d 75a 112b 81c 119d 102a 100f 101b 100a 101a 81b
-656: 100a 102e 2a 58b 56e 21g 23b 129b 136e 82c 84e 83b 94f 113d 114a 94f 95b 94a 94a 114e 84e 83g 96b 95e 5g 7a 8g 99b 110g 120a 1c 3d 73b 69c 36a 8e 112b 96b 96a 81c 85d 117f 7c 9c 9b 94b 119b 100a 100a 120e 0e 2b 32b 76e 75e 94b 83c 82f 124d 124h 119d 102a 120d 118a
-648: 128c 127a 62e 57e 19a 21b 19e 134d 85a 82g 82b 83g 112f 8g 112b 96d 114e 84e 84b 85b 85a 114b 113e 7d 8a 5g 8d 94b 84c 118b 2d 2c 28d 37e 25f 7e 113d 95e 95d 94e 114a 112f 5a 5a 27b 90g 120e 63b 58a 63b 62e 62e 65e 61a 95b 114e 82c 82g 135d 135e 83g 124d 55e 62e
-640: 129d 130e 21b 21g 21c 21d 50b 48g 117g 112e 94e 112e 113e 5d 95d 112e 114a 83g 81c 138d 54e 113e 7a 6b 7g 7b 39b 87f 101b 120e 4c 3b 28b 111c 107e 94a 112a 94a 113a 8e 95d 113e 36b 35a 32e 31b 31a 63d 58e 58d 57a 21d 22f 51b 94b 83c 81e 82d 83d 81d 82g 136d 130a 23d
-632: 20b 42b 77a 77a 51a 77a 61e 61b 51e 51e 75a 8c 6d 5e 113b 112a 114e 135b 125e 129e 77b 9b 8a 7a 5b 5e 38b 97b 100b 0f 120b 111a 33e 97b 82g 81c 82b 82f 112f 27b 35a 35a 31e 37b 34e 71e 71g 37a 2a 0d 58d 56a 22b 77b 95d 112e 114a 114b 112e 96a 96b 105c 134h 19d
-624: 22b 50d 75a 5c 5b 6a 9g 61d 50a 21e 51b 7g 6c 113b 96e 84g 82b 135d 130a 20e 129b 94a 94a 94a 94a 99a 40e 98d 93h 120b 119e 97f 26b 110f 81a 84d 82g 84g 89b 31e 28b 24e 34e 33e 14c 10c 14a 24b 3a 58b 63a 62f 23a 50d 51e 76c 107f 114d 94a 114e 114d 87g 98a 12d
-616: 50a 23e 42d 75a 5c 6g 5e 9e 61d 51a 61e 113b 94a 96e 81b 83a 81g 84a 136d 125a 135e 84d 114b 112e 96a 115f 13c 26b 37e 118f 85b 98e 91d 119e 83c 82b 81d 114b 90h 120b 91h 40b 41a 11b 17e 12a 14g 24b 1f 58d 58e 62f 19d 21a 19c 62b 120d 123a 126e 126e 126e 135a 86a 59e
-608: 77f 20b 42b 75e 7e 6a 8g 5a 9f 95b 94a 114e 114b 112e 114a 82d 81e 81g 82a 83g 81f 81a 114d 88c 107f 103d 97a 93f 28b 110h 115f 10e 98d 92c 118a 119a 83a 114d 89g 119e 115f 40d 40e 18c 18g 12f 11a 26d 37a 4g 2b 55f 57b 57a 19g 56d 63a 62f 22b 23a 22c 121b 106f 9g
-600: 50e 42b 75e 6g 9a 113b 113a 5f 95b 114e 136b 135a 94f 6d 94b 82e 84e 84a 81c 81b 81a 81a 81e 119d 101e 82e 103b 109g 26e 98d 98e 16e 11c 24b 0a 102d 119a 81d 85b 85a 105d 38e 41a 10g 11c 11a 15d 13b 67d 55e 55e 56e 62b 58d 55a 55a 63e 55f 19c 21f 19a 65d 36e 75b
-592: 42b 75e 95b 94a 94a 114e 96d 94a 96e 83b 136d 136e 94f 95b 96e 83g 82g 81c 103b 97e 110c 118a 100a 119a 101b 110a 98e 26b 24a 26a 11g 18b 116b 110g 100e 120a 102d 100a 111e 110f 94f 8c 117b 115a 98a 17a 17a 78b 53e 21c 22a 23d 57d 55e 55e 63a 58b 56e 21g 50b 77a 61e 75b 50e
-584: 75e 95b 114e 101b 89a 114a 84e 83f 81f 84b 83a 84g 114d 96e 81c 83g 114b 114a 97f 33b 28e 28b 37a 111d 109g 26e 26b 28e 2f 74d 104c 115a 85e 83g 82g 118b 0e 120b 118e 119e 114d 95a 94b 82g 85d 116a 13c 54f 22c 20e 21d 20g 20c 20b 22d 56d 56e 21g 23c 51b 30b 48a 50e 50b
-576: 95b 114e 82g 100b 108b 114e 135b 135a 83c 83g 82e 81g 84d 82g 96b 114a 114d 96e 110b 28e 120b 91h 26d 33e 26b 34a 28e 3d 3e 32d 108g 118a 101a 83c 81c 110d 37a 102d 100a 118a 101a 96d 96e 82f 83g 85d 116a 52d 46c 62a 55a 121a 125a 130a 22c 22g 21g 130b 121c 76f 48d 52a 10b 75e
-568: 107f 119b 119a 119d 101e 84g 135d 135e 83e 82e 81b 84f 114b 112e 95e 112b 81f 103b 109g 34e 110h 92b 24a 91a 92g 108a 35e 25e 32a 0f 102b 100e 101e 119b 100a 111e 37e 28b 34e 37a 100f 82g 82a 81e 85b 115e 98e 12a 91d 100e 120a 100f 81a 135d 130a 19a 19c 125b 107d 27e 61d 29e 27b 25a
-560: 118f 119d 101e 81a 96b 96a 81b 83a 82f 103b 115e 103a 114d 94a 112a 96e 85b 98e 98b 97a 103e 101d 100e 101e 83d 114d 106c 88a 89g 100e 101e 84a 81d 118b 31b 35e 35e 70e 71c 37e 108d 112e 114a 114b 86h 41b 104c 116a 116d 85a 101d 101e 83b 84a 136d 126a 125a 135e 96d 99a 39a 36b 32e 4c
-552: 100f 84e 83c 84c 114d 114e 83f 85b 97e 116e 98b 103e 81b 82d 85b 115e 98e 18f 116d 103a 82c 81g 82a 82c 83b 81b 119d 101e 85b 103a 82a 84f 81d 101d 107e 117a 69c 35a 32e 31b 27e 39b 87f 114d 105g 117f 112b 103d 116a 116d 85a 83c 83g 84a 83d 82e 83e 83a 81e 92b 73e 32e 4c 0c
-544: 101e 83e 85b 103a 84g 136b 138c 98e 116b 97a 103e 114b 114a 82c 97f 13a 12f 10f 14f 116d 97e 97e 97e 115e 97e 115e 115e 97e 98e 115b 84a 82c 83f 82c 82b 97f 109d 100e 120a 31d 69a 41e 115b 81e 81d 112f 95d 114a 97f 10a 115b 81g 82c 136b 135a 83g 81e 81c 101b 120e 2e 3b 3a 120b
-536: 103b 97e 98e 115b 103b 132e 52e 116b 103e 84b 81b 94f 94b 101b 93e 33a 14g 14g 18d 10e 17f 12f 18c 10c 15e 12c 12a 18b 18f 98d 115e 115e 97e 115e 103a 103d 103e 84d 92d 24e 33e 116b 85e 81a 83d 114d 117a 104g 116e 12c 116d 115e 85a 135d 135e 84f 83g 136b 128h 28b 24e 28a 102b 119e
-528: 98e 98b 98a 116d 116e 78b 54e 138h 82a 84d 114b 113e 94b 119d 120a 24f 17f 10a 11f 17b 11g 11d 116b 98a 13d 11f 11a 14a 18a 116b 116a 10c 15b 18g 116d 97e 97e 115e 98e 13a 18d 98d 97e 97e 97e 115e 116e 15a 10g 18d 13a 18f 116d 115e 103a 83b 82b 136d 124g 92e 116a 34b 93d 97e
-520: 15c 116d 116e 98b 97a 137e 130a 130d 125e 136a 114d 88c 90g 101a 101d 110e 97a 115a 98a 12c 17d 15d 116d 98e 16g 15d 15g 13d 10c 115b 115f 17a 16c 18c 116b 116a 14g 14b 18d 14c 14d 17a 16f 10c 15f 16b 14f 12c 14f 14c 17d 10e 13g 14c 98d 97e 115e 115e 137a 137c 98e 33d 26e 14e
-512: 11d 12f 78b 138h 81e 83f 126f 42b 42a 129d 126e 127h 3e 100f 83c 84e 82a 83d 103d 115a 98a 10f 10g 14e 15a 11c 11d 15g 16b 98d 98e 13e 12b 98b 85e 97f 15b 17b 12f 11b 26b 26a 15d 10b 12e 15g 33b 24a 34a 34a 33a 10d 10d 10f 17c 11f 15b 14b 52d 52e 18b 14f 11a 15d
-504: 11b 116b 138e 135e 83d 81g 125f 50d 42e 20a 21e 57d 66c 89h 83g 84a 83e 84f 83c 81b 103d 97a 97a 115a 115a 116a 10a 18e 16g 98b 115a 97a 97a 85e 85b 98e 33b 24a 24a 34a 37e 111b 97a 115a 97a 109c 28e 120b 118e 100e 92e 115a 97a 116a 18g 16f 15c 17c 13d 11c 12d 12d 15b 15d
-496: 98b 103e 81f 81e 83g 136b 129e 23g 19a 130b 126a 134a 59f 112b 84f 81e 83c 119b 123a 124c 92a 115e 103a 84a 82b 97f 17c 116b 115a 85e 82a 83c 119b 119a 103d 97a 92g 118e 118e 102a 32b 88e 107c 107a 94e 90h 31b 89h 101b 118a 92a 103a 83b 103d 116a 116b 97a 116a 13c 16g 18e 17g 18c 12b
-488: 115b 82b 84d 84a 83c 125f 23g 21b 22a 125b 103b 116e 86b 114e 83f 84c 101b 102e 58d 63e 28d 91a 103e 83e 101b 93e 24a 110f 83e 101b 100a 101a 101d 101e 119b 119a 84e 81g 83b 100b 25f 27b 31e 32d 25a 31e 108b 96e 100b 31b 71h 98d 105a 112e 99e 87h 83c 137d 52a 14f 10b 11e 18d 15d
-480: 85e 82c 81c 81e 82e 135d 129a 20b 20b 125b 115f 16c 116d 87a 107c 118a 120e 1c 3d 2g 120b 101e 83a 81b 101d 102a 3g 120d 118a 120e 3f 102d 101a 83f 100b 90d 94e 94e 94e 106g 27e 36d 32a 4f 2g 37b 110h 82f 89d 36e 99b 115a 105e 94a 112a 96e 81f 136d 137g 97a 116a 14c 17e 98b
-472: 81g 81c 83g 83g 83c 81a 126f 19a 20g 125b 85d 97a 98a 71b 32e 4c 1f 0g 0b 4a 102d 101a 101b 118a 123a 127h 0e 4a 1e 2e 4b 102b 119e 101b 120e 90b 95a 8d 9b 8e 5e 36b 31e 0f 120b 92e 85e 119b 88f 95b 96e 82g 82b 82c 119b 100a 118a 123a 135a 81c 85d 115a 86a 87h
-464: 81f 82b 136b 135a 84a 82g 136d 130a 20d 125b 83c 82d 115f 109d 120a 102b 100e 118e 102a 1c 102b 101e 119d 102a 58d 58e 2e 3c 2c 0c 120b 119e 119b 120e 102b 119e 89b 25a 27a 5d 27b 31e 32b 74c 109e 110c 118a 120e 90b 114e 84a 114b 94e 96a 119d 118e 100e 124e 136e 82c 83a 83g 96d 114e
-456: 83d 81f 135d 136e 84f 84c 84a 136d 125a 136e 135b 135a 85d 85e 101d 119e 82a 83b 123d 63a 118f 84a 84e 101d 120a 31b 32a 63b 63a 3c 118f 83b 101d 120a 118f 84c 118b 0b 35f 7d 36d 35e 36e 29b 16f 34b 0e 1c 102d 100a 119a 96d 95a 95d 96a 83f 81e 81f 81c 82f 103b 138a 124c 101a
-448: 94e 114a 83a 81d 82d 84g 83d 84g 81d 83c 136d 136e 83d 82d 81f 83c 136b 126e 130e 65d 88e 114a 84a 81f 119d 106h 25b 58d 58e 58b 124h 103b 115e 111h 102d 100a 120e 1c 31d 25a 35a 27a 6c 70b 71a 69g 32a 2b 4c 0d 100f 81a 96d 95a 112b 83e 84d 83d 82g 81f 97f 60b 64g 88e
-440: 5g 112b 84b 84g 136b 135a 82c 81c 83a 84e 83d 114b 114a 82d 82g 81a 126f 130b 129a 77b 39b 87f 103b 85a 83f 114d 89g 120a 0g 63d 124f 137d 54e 47h 2g 1g 2c 4a 0b 0e 4a 31d 88a 108f 25f 36b 31e 0d 2b 102b 101e 83d 81g 94f 95d 114a 82d 81c 81c 82d 85d 105e 95a 6g
-432: 112a 96e 84a 135b 130e 125b 81g 136b 126e 136a 83g 112f 94b 81d 84g 82g 136d 136e 96b 61e 48d 52a 13c 87h 96b 89c 100a 120e 3f 2f 102d 127e 43a 76g 35e 35e 32a 0c 1f 0f 1d 2c 100f 101d 89e 108f 4b 3c 3f 100f 96b 96a 84c 96d 95a 112b 82f 83d 81f 82e 83b 83d 114d 94a
-424: 83a 82g 81g 126f 19g 126b 135b 130e 22e 126b 96b 95e 112b 83c 84b 114b 114a 114b 95e 7e 61d 29e 113b 114e 114d 90f 1g 2g 2f 3a 0g 2b 35f 9g 5e 8c 27d 35e 25e 90c 108a 25e 107h 81g 81f 119d 120a 1a 1f 102d 88f 95d 96a 96b 113e 113d 96a 84e 84g 82e 82f 81g 81f 82d
-416: 114a 135b 126e 130e 21a 126b 125f 20g 23g 125b 112f 113b 114e 82a 96b 113e 95d 95e 113b 112a 112a 113a 113d 96a 83g 92d 24e 24e 111c 118e 100e 100e 89e 113a 9b 5b 8b 7d 113b 96e 114d 113a 88b 118a 101a 83f 119d 120a 0g 120b 107e 113a 95d 113e 9e 113b 114e 82g 114b 112e 112e 94e 112e 112e
-408: 96e 125f 20f 129b 125a 135e 126f 22e 56b 124f 94f 112b 114b 112e 95e 9c 27b 70a 87f 85b 103a 114d 113a 117d 115e 116e 98b 86a 87h 83b 101b 107a 96a 94f 8e 95b 112a 94a 96e 119b 118a 108e 31e 0g 120d 119a 81e 101d 100e 119e 83f 96d 94a 112a 94a 114e 81a 82e 114d 95a 5d 6e 8b 95b
-400: 136b 130e 22b 126b 81c 135b 129e 21f 65d 107h 114d 96e 114d 95a 7f 36b 31e 24f 98d 98e 116d 115e 117h 38b 98b 97a 85e 94f 95d 114a 118b 25f 113d 95e 7c 88b 92a 110c 100a 102e 0e 32b 44a 63a 4f 100f 83c 84g 84c 136b 126e 126e 125e 126e 135a 81g 81c 96b 94e 95e 6c 8g 9c 94b
-392: 126f 23e 21f 129d 126e 130e 21e 50b 61e 94b 82e 81g 114b 95e 36b 31e 0d 37d 24a 33a 11g 14c 86b 104f 115b 96b 114a 94f 7b 94b 100b 31d 27a 5g 30b 71g 26e 26d 34e 28a 2a 32d 44e 58e 0c 127d 126e 126e 125e 129e 23c 22a 19c 23f 125b 136b 135a 96d 94a 112a 112a 94a 112a 114e
-384: 129e 19a 19g 23a 23g 50b 77a 61e 95b 114e 83f 114b 95e 113b 107g 118e 118e 118e 102a 37d 33a 18c 97b 115f 104d 113e 112b 87b 39a 95d 88g 32a 32d 70a 40e 26b 33a 26b 26a 34b 3c 3b 4b 2c 2g 58d 55a 56a 21d 23e 22d 21f 23d 23g 126b 136d 135e 81g 136b 126e 135a 81f 136b 125e
-376: 22b 22e 22a 19d 50b 61e 8e 6d 94b 83f 83g 112f 95b 96e 119b 119a 82e 84f 119d 120a 24f 26b 93g 109f 72b 69a 86g 98e 40d 30a 8f 36d 31a 74d 38e 70g 69e 73h 37d 37e 1d 1g 58b 58a 1e 3c 58b 57e 19a 21b 20d 57b 55a 62a 127g 101a 82c 83g 136d 125a 136e 81d 126f 21d
-368: 22b 19c 19d 21a 50d 51e 51e 75a 95d 94e 112e 113e 112b 82g 119d 101e 101b 101a 82g 118b 28d 28e 102b 109h 26d 33e 16b 17b 15c 71b 36a 8b 27d 27e 6g 113b 95a 27d 35e 32a 0a 1d 63d 58e 0b 4a 63d 57a 56b 62a 62a 63e 3c 4d 0b 120d 100a 118a 124a 126e 136a 136b 130e 19c
-360: 20a 19e 22e 20a 19a 57b 55a 76f 7c 5a 5a 7g 94b 84f 83f 84c 107d 107h 83e 118b 1a 2e 111d 116e 11b 17e 16d 16f 16g 24b 90b 112a 112a 113a 7f 94b 96d 88c 35a 31e 63b 63a 0a 4g 3e 0a 1f 62f 57d 62e 55e 62e 63a 3f 2b 0e 1e 1a 58d 62a 128g 128e 57a 21d
-352: 57a 20c 21a 21a 21c 62b 1b 31d 76a 77e 48c 38a 87f 83e 119b 107a 113e 94b 83d 100b 3b 28b 26e 10a 12g 33b 109a 115a 109c 37e 102d 92a 103a 114d 94a 114e 81b 118b 2e 1f 58d 63e 3f 2a 2e 1a 1b 55f 23d 130b 126a 126a 128f 1b 1b 1c 4a 3f 0c 1c 0a 0d 58d 62a
-344: 63d 55a 55a 55a 56a 57d 62e 63a 127b 133a 52e 98b 103e 81a 100b 74b 29a 105f 84g 118b 28b 26e 18d 11d 18b 24b 111d 92c 102e 1e 4f 24f 98d 85a 84d 83d 96b 106g 32a 4c 58b 58a 4g 1e 4a 2c 2c 127b 125a 135e 83d 83g 118b 4d 63b 58a 3f 63b 55e 63a 0d 0c 2f 3e
-336: 63b 55e 62e 63a 62f 22a 21f 122d 101e 97f 41b 99g 114a 82c 89d 71h 40b 99g 114a 118b 34f 12g 98b 104a 38e 74h 24f 33d 37a 0b 3a 74d 41a 115b 96b 89c 90e 25a 32e 37b 67e 45g 24e 37a 58b 58a 2f 118f 84c 83d 83f 81e 101d 120a 55f 57d 127c 122h 129b 123g 127a 127c 102a 2f
-328: 56e 19b 22f 55b 62f 21f 129b 135e 84a 115f 41d 117c 96e 114b 95e 39d 30e 7b 106b 120e 24f 15c 115b 112f 27b 32e 24f 11g 34b 0g 1c 35f 99b 103e 94f 35b 32b 35e 32a 24f 10b 18e 15f 24b 63d 58e 4e 118f 82g 84f 82e 83c 82f 101d 124e 125a 135e 135d 136e 82c 125f 126b 119d 128a
-320: 55a 55a 55a 63e 58d 56a 126b 81b 136b 134e 131c 103e 114b 113e 7b 6d 113b 94a 107g 118e 91h 16c 91b 108e 32e 37b 26e 33b 37e 32b 35e 36e 95d 114a 112f 35b 35f 8b 70d 33e 12b 18e 33b 28e 1a 120b 120a 100f 84g 114b 94e 94e 96a 81g 114b 96a 81c 81c 83b 82d 136d 136e 83c 124b
-312: 4g 2f 2e 3b 37b 68h 129d 136a 135d 126a 135e 96b 95e 6a 113b 95a 99d 97e 103a 83b 110b 33a 33d 24e 24e 26e 26b 28e 32b 36e 9b 5b 5b 95d 113e 106d 89e 106c 72f 10f 33b 34a 37e 4b 4a 118f 119d 101e 83b 112f 5d 7a 112b 84c 94f 112b 82b 84g 84a 136b 135a 136b 125e 127h
-304: 102a 0c 1b 3a 24f 131b 125a 135e 84b 83b 84a 112f 95b 112a 96e 96d 86f 16a 131d 136a 118b 37d 24a 34a 34a 24a 37e 32b 27e 95b 113a 95b 95a 6e 5a 95d 114a 119d 109h 16d 34b 3f 0d 63b 58a 102d 119a 81a 96b 95e 9c 9d 112b 83g 112f 112b 81b 81d 84e 135d 136e 136d 125a 123g
-296: 128h 0f 3e 4e 74d 87h 81g 83c 82b 81e 84e 96d 114e 84b 82d 82d 103d 104a 49h 121b 120e 0g 0c 3f 0a 102b 118e 88h 113b 96e 114d 96e 105b 38a 39a 8a 117d 97e 116e 33b 28e 1c 31b 64e 76g 32a 120d 119a 96d 95a 6g 6g 112b 83g 112f 113d 114a 136b 135a 82b 83b 83e 136b 125e
-288: 57d 58a 0f 31b 36e 112b 81f 82g 83a 84c 81e 82c 84g 84b 135b 135a 114b 95e 77f 56d 127c 120a 0e 31b 108c 119e 83g 107b 90g 119a 81g 84d 97f 41b 39e 30b 41e 15d 33b 28e 4e 32b 36e 95b 112a 107g 102a 102d 101a 112f 7g 7b 112b 82c 94f 95b 96e 126f 129d 135a 82a 82e 135d 130a
-280: 57b 63e 31b 27e 8f 94b 136b 136a 82g 82d 83c 82d 81g 83g 136d 136e 114d 117a 49f 20e 125b 107d 25e 36e 106b 100a 118a 102e 102b 101e 96b 96a 115f 38f 6f 29b 15e 26b 28e 0a 31b 36e 7b 113d 112e 112e 106g 31a 100f 94f 5b 5f 112b 81a 112f 94b 135b 129e 22g 130d 125e 126e 125e 130e
-272: 124g 120a 73b 39a 5c 94b 136d 136e 83g 82f 81b 83g 81e 83b 83d 83c 84f 103d 133f 129b 135e 112f 9e 6c 106d 118e 100e 100e 101e 96b 113e 112b 97f 104b 113a 38b 16a 24b 1c 0d 35f 6g 8c 7g 9g 75b 51e 66h 102d 106f 5g 95b 114e 96b 113e 112b 125f 19f 21b 130b 130a 19g 19a 129b
-264: 82d 118b 37d 69f 7c 113d 96a 135b 136a 84g 84g 96b 96a 84d 84d 82b 83e 81e 136d 136e 81b 96d 112a 94a 114e 84e 81a 84g 82b 114d 94a 96e 115f 97b 112f 38b 12e 24b 0e 0d 35f 5a 5f 6b 7a 64b 57a 57d 63a 90b 94a 96e 83g 96d 94a 114e 125f 22b 19d 125b 135d 130a 20g 125b
```

End of map.
