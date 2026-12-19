# Raindance (Starsiege: Tribes map)

A description of the Raindance map from Starsiege: Tribes (1998), for rebuilding it in another game or engine. The values come from the game's own mission, terrain and model files. Lengths are in meters and angles in radians unless noted.

Sections: 1 Overview, 2 Coordinates, 3 Environment, 4 Objects, 5 Buildings, 6 Shapes, 7 Textures, 8 Files and formats, 9 Terrain. The last line is "End of map."; if it is missing, this copy was cut short.

## 1. Overview

- Map id: `raindance`
- Mission type: Capture the Flag, CTF
- Score limit: 8
- World: lush (palette `lush.day`)
- Play area: x -700 to 150, y -100 to 800
- Preview: https://clanorb.com/tribes?map=raindance

Briefing from the game:

> Mission Type: Capture the Flag
>
> Planet: Tombaugh V
>
> Weather: Raining
>
> Time of Day: Midday
>
> Number of Teams: 2
>
> Briefing: The Blood Eagle and Diamond Sword battle each other on the verdant world of Tawa Mangahela. Each team must grab the other's flag and successfully bring it back to their base, touching it to their own flag to capture. The flags are located next to each base in a flag tower. Each team is equipped with a vehicle replicator as well. The first team with eight captures shall be the victor!

Named places:

| Place | Team | Position x, y, z |
| --- | --- | --- |
| Blood Eagle Base | Blood Eagle | -256, 24, 19 |
| Diamond Sword base | Diamond Sword | -344, 611, 26 |

## 2. Coordinates

- Right-handed, z up: x is east, y is north, z is height. 1 unit is 1 m.
- Rotations are `rx, ry, rz`. A point `v` of a model lands at `position + Rz(rz) · Rx(rx) · Ry(ry) · v`, each a standard right-handed rotation matrix.
- For a y-up engine, use `(x, z, -y)`. The building vertices in `interiors.bin` are already stored that way.
- Scale reference: a player in light armor is 2.2 m tall, runs at 11 m/s and jets forward at up to 22 m/s.

## 3. Environment

- Direction to the sun: (-0.588, 0, 0.809), azimuth -90° clockwise from north, 54° above the horizon.
- Sunlight RGB (0 to 1): 0.6, 0.6, 0.6
- Ambient light RGB (0 to 1): 0.4, 0.4, 0.4
- Haze: starts at 200 m and is solid at 450 m, the view distance. Colour #c2c2c2.
- Sky: https://clanorb.com/images/tribes/worlds/lush/sky.png, a band of 8 panels around the viewer. The bottom row (#c2c2c2) sits on the horizon and the top row (#a2bac2) at 36.9° up, filling the sky above it. Each panel covers 22.5°, so the band goes around twice. Panel 1 (from 0) starts at north and they run clockwise.
- Weather: rain, intensity 1 (0 to 1), wind (-0.22, 0.15, -75) in x, y, z.
- Gravity: (0, 0, -20) m/s².

## 4. Objects

Everything the mission places. "Team" is the side that owns it at the start; "none" is neutral or capturable. "Group" is the mission folder it sits in: objects that share one, such as a tower, its switch and its turrets, belong together.

### Buildings and rocks (32)

"Model" is listed in section 5.

| Model | Name | Team | Group | Position x, y, z | Rotation rx, ry, rz |
| --- | --- | --- | --- | --- | --- |
| esmall2 | esmall21 | Blood Eagle | Buildings / Generator Base | -256, 24, 19 | 0, 0, 3.1414 |
| BETower2 | BETower21 | Blood Eagle | Buildings / Flag Base | -221.81, 14.99, 15.67 | 0, 0, 0 |
| iobservation | iobservation1 | Blood Eagle | Buildings / Other | -446.77, 63.2, 63.33 | 0, 0, -0.0524 |
| cube | - | Blood Eagle | Buildings / Other | -324.16, 127, 36.48 | 0, 0, 0 |
| bunker4 | bunker41 | Blood Eagle | Buildings / Other | -289.32, 29.67, 13.94 | 0, 0, 0 |
| bunker4 | bunker41 | Blood Eagle | Buildings / Other | -289.67, 13.6, 22.31 | 0, 0, 1.5401 |
| esmall2 | esmall21 | Diamond Sword | Buildings / Station Base | -344, 611.4, 26.44 | 0, 0, 0 |
| cube | cube1 | Diamond Sword | Buildings / Station Base | -328.33, 642.07, 35 | 0, 0, 0.0349 |
| cube | cube1 | Diamond Sword | Buildings / Station Base | -328.53, 645.78, 34 | 0, 0, 0.2792 |
| cube | cube1 | Diamond Sword | Buildings / Station Base | -362.34, 648.35, 28.97 | 0, 0, 0 |
| cube | cube1 | Diamond Sword | Buildings / Station Base | -332.18, 653.26, 33 | 0, 0, -0.9599 |
| cube | cube1 | Diamond Sword | Buildings / Station Base | -334.64, 654.89, 32 | 0, 0, -0.5934 |
| cube | cube1 | Diamond Sword | Buildings / Station Base | -364.93, 643.19, 26.74 | 0, 0, 0 |
| cube | cube1 | Diamond Sword | Buildings / Station Base | -357.75, 654.94, 27.08 | 0, 0, 0 |
| cube | cube1 | Diamond Sword | Buildings / Station Base | -362.32, 653.97, 30.02 | 0, 0, 0 |
| cube | cube1 | Diamond Sword | Buildings / Station Base | -332.03, 653.38, 31.18 | 0, 0, 1.2041 |
| BETower2 | BETower21 | Diamond Sword | Buildings | -379.02, 648.39, 29.77 | 0, 0, 3.123 |
| bunker4 | bunker41 | Diamond Sword | Buildings | -305.57, 644.69, 39.04 | 0, 0, -2.5089 |
| swsfloatingpad2 | SWSfloatingpad21 | Diamond Sword | Powered Items | -285.9, 618.67, 19.15 | 0, 0, 0 |
| expbridge | expbridge1 | none | Bridge & Miscellany | -291.56, 296.68, 41 | 0, 0, -0.2792 |
| mis_ob1 | mis_ob11 | none | Bridge & Miscellany | -443.1, 445.53, 60.65 | 0, 0, 0 |
| mis_ob2 | mis_ob21 | none | Bridge & Miscellany | -317.95, 493.7, 25.05 | 0, 0, 0 |
| mis_ob3 | mis_ob31 | none | Bridge & Miscellany | -190.88, 327.46, 74.09 | 0, 0, 0 |
| lrock3 | lrock31 | none | Rocks | -330.63, 149.94, 39.51 | 0.3316, 1.0819, -0.492 |
| lrock6 | lrock61 | none | Rocks | -298.94, 406.55, 46.98 | -0.7155, 0.3141, -1.5135 |
| lrock1 | lrock11 | none | Rocks | -299.3, 189.77, 51.54 | 0, 0, 0 |
| lrock4 | lrock41 | none | Rocks | -442.64, 379.9, 41.92 | 1.1515, 1.9719, -2.7819 |
| lrock5 | lrock51 | none | Rocks | -255.88, 569.57, 32.39 | 1.3088, 2.4956, -1.7626 |
| lrock4 | lrock41 | none | Rocks | -267.55, 441.39, 45.66 | 0, 0, 0.7939 |
| lrock4 | lrock41 | none | Rocks | -433.66, 291.07, 37.92 | 1.1597, 1.5797, -0.5409 |
| DSSfloatingPad | DSSfloatingpad1 | none | - | -221.71, 15.29, 21.12 | 0, 0, 0 |
| DSSfloatingPad | DSSfloatingpad1 | none | - | -379.11, 648.67, 35.13 | 0, 0, 0 |

### Equipment, turrets and items (26)

"Type" is described in section 6.

| Type | Name | Team | Group | Position x, y, z | Rotation rx, ry, rz |
| --- | --- | --- | --- | --- | --- |
| flag | Blood Eagle Flag | Blood Eagle | - | -221.81, 21.8, 38.71 | 0, 0, -2.3451 |
| PlasmaTurret | Bridge Plasma Turret | Blood Eagle | Powered | -258.32, 190.09, 55.5 | 0, 0, 0.2838 |
| PulseSensor | Base Pulse Sensor | Blood Eagle | Powered | -266.02, -7.78, 34.63 | 0, 0, 0 |
| Generator | Main Generator | Blood Eagle | Powered | -256.23, -7.94, 13.75 | 0, 0, -1.5076 |
| AmmoStation | Ammo Station | Blood Eagle | Powered | -263.58, -7.76, 18 | 0, 0, 1.5685 |
| InventoryStation | Inventory Station | Blood Eagle | Powered | -248.3, -7.71, 18 | 0, 0, -1.5772 |
| vehiclePad | Vehicle Pad | Blood Eagle | Powered | -289.07, 29.97, 22.51 | 0, 0, 0 |
| RocketTurret | Rocket Turret | Blood Eagle | Powered | -320.75, 130.92, 43.68 | 0, 0, 1.5761 |
| PlasmaTurret | Base Plasma Turret | Blood Eagle | Powered | -243.82, 21.33, 35 | 0, 0, 0 |
| CommandStation | Command Station | Blood Eagle | Powered | -255.98, -13.97, 28 | 0, 0, -3.113 |
| VehicleStation | Vehicle Station | Blood Eagle | Powered | -289.69, 16.77, 23.42 | 0, 0, 0 |
| RepairPack | RepairPack1 | Blood Eagle | - | -255.41, -7.91, 8.34 | 0, 0, 0 |
| ForceField | ForceField1 | Blood Eagle | - | -255.55, 18.77, 24.6 | 1.5676, 0, 0 |
| flag | Diamond Sword Flag | Diamond Sword | - | -379.16, 640.78, 52.82 | 0, 0, 0.0086 |
| PulseSensor | Base Pulse Sensor | Diamond Sword | Powered Items | -331.03, 632.5, 42.44 | 0, 0, 0 |
| PlasmaTurret | Bridge Plasma Turret | Diamond Sword | Powered Items | -317.67, 385.24, 52.92 | 0, 0, -2.7915 |
| Generator | Main Generator | Diamond Sword | Powered Items | -344.14, 643.88, 21.1 | 0, 0, -2.8442 |
| AmmoStation | Ammo Station | Diamond Sword | Powered Items | -351.56, 643.09, 25.44 | 0, 0, 1.5906 |
| InventoryStation | Inventory Station | Diamond Sword | Powered Items | -337.48, 643.14, 25.44 | 0, 0, -1.6144 |
| RocketTurret | Rocket Turret | Diamond Sword | Powered Items | -318.08, 494.07, 37.05 | 0, 0, 0 |
| PlasmaTurret | Base Plasma Turret | Diamond Sword | Powered Items | -356.13, 614.43, 42.44 | 0, 0, 3.1414 |
| CommandStation | Command Station | Diamond Sword | Powered Items | -343.96, 649.59, 35.44 | 0, 0, 0 |
| VehicleStation | Vehicle Station | Diamond Sword | Powered Items | -303.83, 642.15, 40.35 | 0, 0, -2.5045 |
| vehiclePad | Vehicle Pad | Diamond Sword | Powered Items | -285.72, 618.7, 35.15 | 0.0595, 0.0077, -2.3704 |
| RepairPack | RepairPack1 | Diamond Sword | - | -344.09, 644, 16.14 | 0, 0, 0 |
| ForceField | ForceField1 | Diamond Sword | - | -344.23, 622.53, 32.24 | 1.5675, 0, 0 |

### Spawn points (51)

By team and group. Each is (x, y, z, heading rz).

- Blood Eagle, DropPoints / start: (-256.5, -10.4, 35.8, 0) (-263.4, 8.8, 35.2, 0) (-259.1, 8.9, 35.6, 0) (-253.4, 9, 35.2, 0) (-253.3, 2.4, 36, 0) (-257.4, 2.3, 35.4, 0) (-262.3, 2.2, 35.8, 0) (-265.1, -3.7, 35.2, 0) (-260.4, -3.3, 35.4, 0) (-255.8, -3.2, 35, 0) (-248.6, -3.1, 35, 0) (-250.8, -8.7, 35.4, 0) (-253.3, -10.6, 35.2, 0) (-260.8, -10.8, 36, 0) (-264.9, -14.9, 35.6, 0) (-259.7, -17.7, 35.8, 0) (-255.8, -17.7, 35.2, 0)
- Blood Eagle, DropPoints / Random: (-196.1, 111.7, 38.5, 0) (-236.3, -57.4, 41.4, 0.57) (-368.4, 76.5, 34.4, -0.79) (-349.5, 38, 28.5, 0) (-317.7, -23.4, 29.1, 0) (-293.6, 127.8, 42, 0) (-278.7, 60.6, 26.4, 0)
- Diamond Sword, DropPoints / start: (-344.9, 641.7, 43, -3.06) (-338.8, 636.5, 42.8, -3.14) (-345.8, 636.4, 42.6, -3.08) (-349.9, 637.3, 42.8, 2.94) (-355.9, 635.2, 42.6, 3.12) (-351.7, 629.3, 43, -3.08) (-348, 629, 42.6, 3.04) (-344.6, 628.8, 42.6, -3.1) (-339.5, 628.4, 42.6, 3.12) (-336, 628.2, 43.2, 3.02) (-335.1, 640.4, 42.6, -3.08) (-330.7, 641, 42.6, -3.12) (-339, 651.2, 43, 3.04) (-343.9, 651.6, 42.8, 3.1) (-349.6, 652, 43, 2.98) (-354.7, 646.4, 42.6, -2.98) (-350.8, 645.9, 42.8, -3.08) (-346.6, 645.8, 42.6, -2.94) (-341.7, 645.5, 42.6, -2.88)
- Diamond Sword, DropPoints / Random: (-400.7, 561.5, 55.3, -2.62) (-392.1, 696.3, 41.7, -2.64) (-200.4, 499, 22, 2.32) (-282.6, 572.3, 26.4, 0) (-258.5, 627.1, 41.4, 2.32) (-315.8, 426.3, 49, 0) (-262.9, 552.1, 34.4, 0) (-336.9, 635, 42.4, 0)

### Viewpoints (7)

The mission's observer cameras, for comparing a rebuild with the original.

| Camera | Position x, y, z | Pitch (negative looks down) | Heading rz |
| --- | --- | --- | --- |
| Blood Eagle Camera 1 | -176.68, 22.11, 69.81 | -0.432 | 1.136 |
| Midfield Camera 1 | -217.72, 264.4, 90.37 | -0.472 | 1.188 |
| Diamond Sword Camera 1 | -417.43, 592.88, 77.93 | -0.468 | -1.237 |
| Blood Eagle Camera 2 | -264.5, -3.13, 32.12 | -0.744 | -2.126 |
| Diamond Sword Camera 2 | -336.94, 635.26, 39.57 | -0.65 | 0.619 |
| Midfield Camera 2 | -445.33, 444.01, 85.17 | -0.412 | -1.349 |
| Midfield Camera 3 | -447.42, 62.59, 94.09 | -0.462 | -1.067 |

## 5. Buildings

Sizes are in the model's own axes before its rotation. Textures are listed with their layer in `interiors.png` and the area they cover, largest first. The full geometry, inside and out, is in `interiors.bin` (section 8).

| Model | Placed | Size x × y × z | Min corner | Max corner | Triangles | Textures (layer, m²) |
| --- | --- | --- | --- | --- | --- | --- |
| esmall2 | 2 | 32 × 80 × 28 | -16, -32, -12 | 16, 48, 16 | 2281 | ext_grey9.bmp (13, 3985), ext_grey.bmp (7, 3048), warm_wt.bmp (6, 2257), base_rock.bmp (0, 1386), idkmetalstrip.bmp (3, 738), carpet_base.bmp (20, 317), ext_grey2.bmp (21, 301), iltmetal.bmp (18, 180), ext_iron.bmp (5, 155), base.emblem2.bmp (16, 100), base_warm.bmp (4, 96), ext_grey3.bmp (22, 87), light_warm.bmp (1, 66), special_metal.bmp (17, 64), base.emblem1.bmp (8, 32), warm_32b.bmp (12, 30), special_warm.bmp (19, 24), special_interface.bmp (9, 16), ext_iron2.bmp (10, 16), cold_ft.bmp (11, 14), metal_16b.bmp (2, 12), ext_grey6.bmp (15, 12), light_dark.bmp (14, 8) |
| BETower2 | 2 | 20 × 20 × 44 | -10, -10, 0 | 10, 10, 44 | 924 | ext_grey2.bmp (21, 1666), base_gold.bmp (31, 914), ext_grey.bmp (7, 828), greyrib.bmp (32, 361), base.emblem2.bmp (16, 161), ext_iron.bmp (5, 147), base.emblem1.bmp (8, 123), redvent.bmp (23, 81), base.emblem4.bmp (37, 74), redylight.bmp (34, 64), base_warm.bmp (4, 44), base_rock.bmp (0, 39), ext_stone6.bmp (33, 30), ext_iron3.bmp (35, 28), redrib.bmp (24, 20), light_copper.bmp (28, 16), special_shield.bmp (36, 13), light_warm.bmp (1, 7), droppheonix5.bmp (29, 4), ivent.bmp (30, 4), droppheonix2.bmp (25, 3), ext_iron2.bmp (10, 3), base_marble.bmp (27, 2), base_metal.bmp (26, 1) |
| iobservation | 1 | 4 × 4 × 25 | -2, -2, 0 | 2, 2, 25 | 108 | ext_grey2.bmp (21, 261), ext_grey.bmp (7, 33), base.emblem3.bmp (38, 32), light_dark.bmp (14, 16), cold_64b.bmp (39, 16) |
| cube | 10 | 7.5 × 7.5 × 7 | 0, 0, 0 | 7.5, 7.5, 7 | 32 | ext_grey9.bmp (13, 178), ext_grey.bmp (7, 56), ext_grey3.bmp (22, 25) |
| bunker4 | 3 | 20 × 20 × 10 | -10, -10, -1 | 10, 10, 9 | 240 | ext_grey2.bmp (21, 555), ext_stone6.bmp (33, 393), hdisplay_yellow.bmp (41, 380), base.emblem2.bmp (16, 64), base_cold.bmp (42, 35), base_metal.bmp (26, 32), base_rock.bmp (0, 30), metal_64b.bmp (40, 27), light_dark.bmp (14, 4) |
| swsfloatingpad2 | 1 | 10 × 10 × 1.8 | -5, -5, 14.3 | 5, 5, 16 | 68 | special_metal.bmp (17, 64), metal_64b.bmp (40, 44), metal_32b.bmp (44, 40), metal_16b.bmp (2, 40), cold_wt.bmp (43, 17), cold_16b.bmp (45, 10), cold_64b.bmp (39, 5) |
| expbridge | 1 | 16 × 128 × 22.5 | -8, -64, 0 | 8, 64, 22.5 | 796 | ext_iron.bmp (5, 4852), ext_grey.bmp (7, 2048), warm_wt.bmp (6, 1850), ext_iron2.bmp (10, 954), warm_32b.bmp (12, 80), base_warm.bmp (4, 64), warm_ft.bmp (46, 39) |
| mis_ob1 | 1 | 4 × 4 × 16 | -2, -2, 0 | 2, 2, 16 | 88 | ext_grey3.bmp (22, 256), cold_64b.bmp (39, 9), ext_grey2.bmp (21, 6) |
| mis_ob2 | 1 | 16 × 16 × 12 | -8, -8, 0 | 8, 8, 12 | 136 | ext_grey9.bmp (13, 555), ext_grey3.bmp (22, 465), ext_iron5.bmp (47, 22) |
| mis_ob3 | 1 | 10 × 10 × 8 | -5, -5, 0 | 5, 5, 8 | 72 | ext_grey9.bmp (13, 206), ext_grey3.bmp (22, 105), base_rock.bmp (0, 4) |
| lrock3 | 1 | 10 × 9 × 6.9 | -5, -5, -1 | 5, 4, 5.9 | 24 | lrrrr1.bmp (49, 105), lrrrr.bmp (50, 103), lrrrr2.bmp (48, 93) |
| lrock6 | 1 | 4.7 × 3.8 × 4.9 | -2.6, -1.9, 0.1 | 2.2, 1.9, 5 | 94 | lrrrr2.bmp (48, 41), lrrrr.bmp (50, 28), lrrrr1.bmp (49, 17) |
| lrock1 | 1 | 4 × 4 × 3.5 | -2, -2, -1 | 2, 2, 2.5 | 126 | lrrrr1.bmp (49, 38), lrrrr.bmp (50, 27), lrrrr2.bmp (48, 2) |
| lrock4 | 3 | 8 × 8 × 8 | -4, -4, 0 | 4, 4, 8 | 66 | lrrrr2.bmp (48, 136), lrrrr.bmp (50, 86), lrrrr1.bmp (49, 69) |
| lrock5 | 1 | 4.6 × 4.5 × 3.4 | -2.2, -2.3, 0 | 2.4, 2.2, 3.4 | 106 | lrrrr2.bmp (48, 35), lrrrr.bmp (50, 17), lrrrr1.bmp (49, 8) |
| DSSfloatingPad | 2 | 12.8 × 13.8 × 1.5 | -6.4, -6.9, 16 | 6.4, 6.9, 17.5 | 172 | sworddrop3.bmp (51, 165), sworddrop1.bmp (52, 124), droppheonix2.bmp (25, 17), light_cold.bmp (53, 16), cold_16b.bmp (45, 14), light_dark.bmp (14, 9) |

## 6. Shapes

What each object type in section 4 is. Sizes are at rest, before rotation. The geometry is in `shapes.bin` (section 8) under the shape name; a dash means that file does not have it.

| Type | What it is | Shape | Size x × y × z | Textures (layer) |
| --- | --- | --- | --- | --- |
| flag | A flag, at its home position | flag-beagle, flag-dsword | 0.9 × 0.1 × 2 | beagle.flag.bmp (107), rgb:26,26,26 (106) |
| PlasmaTurret | Turret that fires plasma | hellfiregun | 2.2 × 4.4 × 4.2 | redbrown_tex.bmp (0), pwrgenr1.bmp (2), amoncmd.bmp (4), hacgun.bmp (3), launcher.bmp (1) |
| PulseSensor | Large rotating radar dish that reveals enemies in range | radar | 5 × 2.3 × 8.7 | radar.bmp (13), tekpanel.bmp (9), tech_plate.bmp (12), base_tex.bmp (5), supply.bmp (11), cylinder_tex.bmp (10) |
| Generator | Main generator; the equipment it powers stops working when it is destroyed | generator | 2.6 × 3.5 × 3 | pwrgenr1.bmp (2), pglite00.bmp (25), blite04.bmp (26), blue_blink0.bmp (20) |
| AmmoStation | Station that refills ammo | ammounit | 4.4 × 1.7 × 2.4 | amoncmd.bmp (4), amocmd00.bmp (35), redbrown_tex.bmp (0), amun01.bmp (34), red_blink0.bmp (36), blue_blink0.bmp (20) |
| InventoryStation | Station where players change armor, weapons and packs | inventory_sta | 5.2 × 1.8 × 3.6 | amoncmd.bmp (4), amocmd00.bmp (35), sat_up.bmp (42), invtpnl1.bmp (41), red_blink0.bmp (36), blue_blink0.bmp (20) |
| vehiclePad | Pad where bought vehicles appear | vehi_pur_poles | 12 × 6.3 × 3.1 | pwrgenr1.bmp (2), supply.bmp (11), padfloor.bmp (99), elevator1.bmp (90), amocmd00.bmp (35), amoncmd.bmp (4), red_blink0.bmp (36) |
| RocketTurret | Turret that fires missiles | missileturret | 3.1 × 4.3 × 5.7 | base_tex.bmp (5), missleturret.bmp (97), shinny_tech.bmp (96), scorp1.bmp (6), tech_plate.bmp (12) |
| CommandStation | Station with the commander map, for giving orders and controlling turrets | cmdpnl | 1.5 × 0.5 × 1.9 | amoncmd.bmp (4), cmdlite01.bmp (43), cmdpnl01.bmp (44), amocmd00.bmp (35), pwrgenr1.bmp (2), grn_blink0.bmp (45), blue_blink0.bmp (20) |
| VehicleStation | Station where players buy vehicles | vehi_pur_pnl | 2.7 × 1.1 × 1.4 | amoncmd.bmp (4), control.bmp (98), cmdlite01.bmp (43), amocmd00.bmp (35), red_blink0.bmp (36), blue_blink0.bmp (20) |
| RepairPack | Backpack with a repair gun, for fixing equipment and players | armorpack | 0.4 × 0.2 × 0.5 | armorpack.bmp (75), rlight00.bmp (74), rlite03.bmp (76) |
| ForceField | Fixed force field, drawn additively (see-through glow) | forcefield | 12 × 0.2 × 6 | forcefield.bmp (100) |

## 7. Textures

Colours are the mean of each texture, for picking or generating replacements without the images.

### Ground tiles (104)

Image: https://clanorb.com/images/tribes/maps/raindance/tiles.png. Cells are 64 × 64 px, 16 to a row, numbered from 0 at the top left. One tile covers one 8 × 8 m square.

| Tile | Bitmap | Colour | Share of the ground |
| --- | --- | --- | --- |
| 0 | lcccc.bmp | #69672f | 3.24% |
| 1 | lcccc1.bmp | #66652e | 2.97% |
| 2 | lcccc2.bmp | #6a6630 | 3.06% |
| 3 | lcccc3.bmp | #6c6832 | 3.11% |
| 4 | lcccc4.bmp | #726c37 | 2.77% |
| 5 | lccff.bmp | #8e7650 | 0.21% |
| 6 | lccnn.bmp | #7f7043 | 9.54% |
| 7 | lccrr.bmp | #655d34 | <0.01% |
| 8 | lcfff.bmp | #ae856b | 0.19% |
| 9 | lcfhh.bmp | #ac8768 | 0.01% |
| 10 | lcfnn.bmp | #967a56 | 0.05% |
| 11 | lcfrr.bmp | #7a6647 | <0.01% |
| 12 | lchhh.bmp | #bb9073 | 0.11% |
| 13 | lcnff.bmp | #9d7d5d | 0.08% |
| 14 | lcnhh.bmp | #a58362 | 0.02% |
| 15 | lcnnn.bmp | #957a56 | 8.34% |
| 16 | lcrff.bmp | #8e7354 | <0.01% |
| 17 | lfccc.bmp | #716a37 | 0.19% |
| 18 | lffff.bmp | #b78a72 | 0.25% |
| 19 | lffff2.bmp | #b68971 | 0.2% |
| 20 | lffff3.bmp | #b68971 | 0.23% |
| 21 | lffrr.bmp | #8c6e56 | 0.02% |
| 22 | lfhhh.bmp | #c3947a | 0.04% |
| 23 | lfncc.bmp | #877349 | 0.09% |
| 24 | lfnhh.bmp | #b78c71 | 0.01% |
| 25 | lfnnn.bmp | #9e7e5d | 0.21% |
| 26 | lfnrr.bmp | #856a50 | 0.01% |
| 27 | lfrnn.bmp | #927457 | <0.01% |
| 28 | lfrrr.bmp | #6c5a41 | 0.02% |
| 29 | lhccc.bmp | #736b38 | 0.08% |
| 30 | lhcff.bmp | #a1805f | 0.01% |
| 31 | lhcnn.bmp | #8b764d | 0.01% |
| 32 | lhfcc.bmp | #887649 | 0.01% |
| 33 | lhfff.bmp | #b88b73 | 0.03% |
| 34 | lhfnn.bmp | #a38261 | 0.01% |
| 35 | lhhcc.bmp | #8c784c | 0.06% |
| 36 | lhhff.bmp | #bc8e75 | 0.06% |
| 37 | lhhhh.bmp | #c5957b | 0.06% |
| 38 | lhhhh1.bmp | #c3947a | 0.06% |
| 39 | lhhhh2.bmp | #c29379 | 0.07% |
| 40 | lhhhh3.bmp | #c6967c | 0.06% |
| 41 | lhhhh4.bmp | #c9987e | 0.06% |
| 42 | lhhnn.bmp | #ae8769 | 0.04% |
| 43 | lhncc.bmp | #8a754c | 0.02% |
| 44 | lhnff.bmp | #b2886e | 0.01% |
| 45 | lhnnn.bmp | #9f7f5e | 0.03% |
| 46 | lnccc.bmp | #6c6733 | 10.8% |
| 47 | lnfff.bmp | #b2876e | 0.2% |
| 48 | lnhhh.bmp | #be9176 | 0.04% |
| 49 | lnnff.bmp | #a48163 | 0.22% |
| 50 | lnnnn.bmp | #8d774f | 10.64% |
| 51 | lnnnn1.bmp | #9a7d5a | 10.3% |
| 52 | lnnnn2.bmp | #a07f5f | 10.29% |
| 53 | lnnnn3.bmp | #947c54 | 10.21% |
| 54 | lnnnn4.bmp | #9d7c5d | 9.13% |
| 55 | lnnrr.bmp | #7e684a | <0.01% |
| 56 | lnrrr.bmp | #68583d | <0.01% |
| 57 | lrccc.bmp | #63612e | <0.01% |
| 58 | lrfcc.bmp | #786841 | <0.01% |
| 59 | lrfff.bmp | #a88068 | 0.02% |
| 60 | lrncc.bmp | #71663c | <0.01% |
| 61 | lrnnn.bmp | #907554 | <0.01% |
| 62 | lrrrr.bmp | #63553b | 0.01% |
| 63 | lrrrr1.bmp | #66583e | 0.01% |
| 64 | lrrrr2.bmp | #65573d | <0.01% |
| 65 | lrrrr3.bmp | #61533a | <0.01% |
| 66 | lggcc.bmp | #79755f | 0.02% |
| 67 | lggcc1.bmp | #74704d | 0.02% |
| 68 | lcggg.bmp | #807d74 | 0.02% |
| 69 | lcggg1.bmp | #7f7e75 | 0.01% |
| 70 | lgccc.bmp | #706d45 | 0.03% |
| 71 | lgccc1.bmp | #706c43 | 0.03% |
| 72 | lgggg.bmp | #858584 | 0.03% |
| 73 | lpath2.bmp | #786c3a | 0.16% |
| 74 | lpath2a.bmp | #7c6e3c | 0.14% |
| 75 | lpath2b.bmp | #786b3a | 0.14% |
| 76 | lpath2c.bmp | #766b38 | 0.11% |
| 77 | lpath1.bmp | #746b38 | 0.89% |
| 78 | lpath4.bmp | #897143 | 0.17% |
| 79 | lpath4a.bmp | #887044 | 0.17% |
| 80 | lpath5.bmp | #b57956 | 0.04% |
| 81 | lpath5a.bmp | #b67956 | 0.03% |
| 82 | lpath5b.bmp | #b57855 | 0.02% |
| 83 | lpathcurve.bmp | #867042 | 0.05% |
| 84 | lpathcurve2.bmp | #8a7246 | 0.05% |
| 85 | lrrrr4.bmp | #63553b | 0.01% |
| 86 | lrrrr7.bmp | #63553b | <0.01% |
| 87 | lcrrr1.bmp | #64563a | <0.01% |
| 88 | lcrrr4.bmp | #635639 | <0.01% |
| 89 | lccrr1.bmp | #645d32 | <0.01% |
| 90 | lrrss.bmp | #6d5a41 | 0.01% |
| 91 | lrrss1.bmp | #6d5a41 | 0.01% |
| 92 | lssss.bmp | #896a53 | 0.01% |
| 93 | lssss1.bmp | #886b52 | 0.01% |
| 94 | lssss2.bmp | #7b634a | 0.01% |
| 95 | lssss3.bmp | #8f6f57 | 0.01% |
| 96 | lffss.bmp | #97755d | 0.05% |
| 97 | lfsss.bmp | #82674f | 0.02% |
| 98 | lsfff.bmp | #ac826a | 0.04% |
| 99 | lfrss.bmp | #82674f | 0.02% |
| 100 | lfsrr.bmp | #7d644c | 0.02% |
| 101 | lrsff.bmp | #927159 | 0.02% |
| 102 | lsrrr1.bmp | #65563c | <0.01% |
| 103 | lrrss2.bmp | #6c5a41 | <0.01% |

### Building textures (54)

Image: https://clanorb.com/images/tribes/maps/raindance/interiors.png. Cells are 256 × 256 px, 8 to a row, numbered from 0 at the top left. Smaller bitmaps are stretched to fill their cell.

| Layer | Bitmap | Colour |
| --- | --- | --- |
| 0 | base_rock.bmp | #4e4e50 |
| 1 | light_warm.bmp | #857873 |
| 2 | metal_16b.bmp | #626773 |
| 3 | idkmetalstrip.bmp | #383636 |
| 4 | base_warm.bmp | #6e5e5f |
| 5 | ext_iron.bmp | #6f5f5f |
| 6 | warm_wt.bmp | #655858 |
| 7 | ext_grey.bmp | #6a726a |
| 8 | base.emblem1.bmp | #494949 |
| 9 | special_interface.bmp | #5a4e4c |
| 10 | ext_iron2.bmp | #665958 |
| 11 | cold_ft.bmp | #586276 |
| 12 | warm_32b.bmp | #50878b |
| 13 | ext_grey9.bmp | #636363 |
| 14 | light_dark.bmp | #c5bcaf |
| 15 | ext_grey6.bmp | #636363 |
| 16 | base.emblem2.bmp | #494949 |
| 17 | special_metal.bmp | #50596c |
| 18 | iltmetal.bmp | #605f5e |
| 19 | special_warm.bmp | #5f5655 |
| 20 | carpet_base.bmp | #374e5f |
| 21 | ext_grey2.bmp | #6d6d6d |
| 22 | ext_grey3.bmp | #4d4d4d |
| 23 | redvent.bmp | #54483e |
| 24 | redrib.bmp | #5c4e41 |
| 25 | droppheonix2.bmp | #5b3e2b |
| 26 | base_metal.bmp | #7d818a |
| 27 | base_marble.bmp | #b5aea4 |
| 28 | light_copper.bmp | #90735a |
| 29 | droppheonix5.bmp | #7a5a47 |
| 30 | ivent.bmp | #4a4846 |
| 31 | base_gold.bmp | #786752 |
| 32 | greyrib.bmp | #474747 |
| 33 | ext_stone6.bmp | #9a9f9f |
| 34 | redylight.bmp | #7e6b37 |
| 35 | ext_iron3.bmp | #7c706c |
| 36 | special_shield.bmp | #3a909f |
| 37 | base.emblem4.bmp | #464645 |
| 38 | base.emblem3.bmp | #494949 |
| 39 | cold_64b.bmp | #3d4756 |
| 40 | metal_64b.bmp | #6b727d |
| 41 | hdisplay_yellow.bmp | #242523 |
| 42 | base_cold.bmp | #657495 |
| 43 | cold_wt.bmp | #434650 |
| 44 | metal_32b.bmp | #646b78 |
| 45 | cold_16b.bmp | #324558 |
| 46 | warm_ft.bmp | #646262 |
| 47 | ext_iron5.bmp | #70604e |
| 48 | lrrrr2.bmp | #65573d |
| 49 | lrrrr1.bmp | #67583f |
| 50 | lrrrr.bmp | #63553c |
| 51 | sworddrop3.bmp | #303646 |
| 52 | sworddrop1.bmp | #393834 |
| 53 | light_cold.bmp | #415c6c |

## 8. Files and formats

All binary files are little-endian. They hold the exact building geometry, textures and baked light, which are too large to print here.

- **Terrain**, https://clanorb.com/data/tribes/maps/raindance/terrain.bin: 327680 bytes, no header. Four arrays follow one another, each with one entry per square in rows of 256 (index = j × 256 + i):
  1. uint16 height of the square's south-west corner: meters = 6.64 + value / 65535 × 70.26
  2. uint8 baked light at that corner; multiply the tile colour by value / 255
  3. uint8 tile number
  4. uint8 flags: bits 0 to 2 turn the tile (0 to 7 are the letters `a` to `h` in section 9); any of bits 3 to 5 set means a hole
- **Ground tiles**, https://clanorb.com/images/tribes/maps/raindance/tiles.png
- **Buildings**, https://clanorb.com/data/tribes/maps/raindance/interiors.bin: a uint32 JSON length, that many bytes of JSON, padding to a multiple of 4 bytes, then all vertices, then all triangle indices as uint32.
  - A vertex is 12 float32: position x, y, z (y up: game x, height, minus game y); texture u, v; texture layer; normal x, y, z; an unused -1; lightmap x, y in pixels (-1, -1 for none).
  - `models[name]` gives `vertex`, `vertices`, `index` and `indices` (firsts and counts). Indices count from the model's own first vertex.
  - `placements` lists every building and every shape that `shapes.bin` has: `pos` (game x, y, z), `rot` (rz), optional `tilt` ([rx, ry]) and `light`.
  - u and v are in whole textures and repeat. v = 0 is the top of the image.
- **Building textures**, https://clanorb.com/images/tribes/maps/raindance/interiors.png
- **Building lightmaps**, https://clanorb.com/images/tribes/maps/raindance/lightmaps.png: multiply the texture by the lightmap at pixel (lightmap x, lightmap y + the placement's `light`).
- **Shapes**, https://clanorb.com/data/tribes/base/shapes.bin: the same layout as the buildings file and shared by every map, but vertices are in game axes (z up) and relative to a part. The tenth float is the part's number in `shapes[name].nodes`. Rotate by the node's quaternion `rot` (x, y, z, w), add its `pos`, then do the same with each `parent` until it is -1.
- **Shape textures** in this map's palette, https://clanorb.com/images/tribes/base/shapes/lush.day.png: 256 × 256 px cells, 8 to a row.

This Node script (18 or later, no packages, saved as `.mjs`) downloads the files and writes `raindance.obj`: one terrain block and every building in place, in game axes (z up). Materials are named `tile_<number>` and `layer_<number>` after the tables in section 7, and each expects its own cell of the image as a repeating texture.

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
const ground = await get('https://clanorb.com/data/tribes/maps/raindance/terrain.bin');
const heights = new Uint16Array(ground, 0, AREA);
const tiles = new Uint8Array(ground, AREA * 3, AREA);
const flags = new Uint8Array(ground, AREA * 4, AREA);
const corner = (i, j) => [
	ORIGIN + i * 8,
	ORIGIN + j * 8,
	6.64 + (heights[(j % SIZE) * SIZE + (i % SIZE)] / 65535) * 70.26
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

const file = await get('https://clanorb.com/data/tribes/maps/raindance/interiors.bin');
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
writeFileSync('raindance.obj', lines.join('\n'));
```

## 9. Terrain

- The ground is a grid of 256 × 256 squares of 8 m. Corner (i, j) is at x = -3072 + 8i, y = -3072 + 8j.
- The block repeats every 2048 m in both directions without end, so wrap i and j into 0 to 255.
- Heights run from 6.64 to 76.9 m and are linear between corners.
- 37 squares are holes with no ground, where a building goes below the surface.

In the grids below, each row starts with its y and columns run west to east under their x. Rows run south to north down the page.

### Heights of the whole block, every 32 m

In whole meters.

```
y\x -3072 -3040 -3008 -2976 -2944 -2912 -2880 -2848 -2816 -2784 -2752 -2720 -2688 -2656 -2624 -2592 -2560 -2528 -2496 -2464 -2432 -2400 -2368 -2336 -2304 -2272 -2240 -2208 -2176 -2144 -2112 -2080 -2048 -2016 -1984 -1952 -1920 -1888 -1856 -1824 -1792 -1760 -1728 -1696 -1664 -1632 -1600 -1568 -1536 -1504 -1472 -1440 -1408 -1376 -1344 -1312 -1280 -1248 -1216 -1184 -1152 -1120 -1088 -1056
-3072: 37 42 47 49 39 35 22 28 15 22 30 34 40 55 54 47 37 42 47 49 39 35 22 28 15 22 30 34 40 55 54 47 37 42 47 49 39 35 22 28 15 22 30 34 40 55 54 47 37 42 47 49 39 35 22 28 15 22 30 34 40 55 54 47
-3040: 34 44 59 59 52 25 23 23 21 18 22 24 33 41 45 36 35 44 59 59 52 25 23 23 21 18 22 24 33 41 45 36 35 44 59 59 52 25 23 23 21 18 22 24 33 41 45 36 35 44 59 59 52 25 23 23 21 18 22 24 33 41 45 36
-3008: 23 39 65 66 44 31 33 24 33 33 35 32 34 30 29 28 25 39 65 66 44 31 33 24 33 33 35 32 34 30 29 28 25 39 65 66 44 31 33 24 33 33 35 32 34 30 29 28 25 39 65 66 44 31 33 24 33 33 35 32 34 30 29 28
-2976: 22 29 44 45 41 25 24 29 38 39 38 40 43 30 30 30 23 29 44 45 41 25 24 29 38 39 38 40 43 30 30 30 23 29 44 45 41 25 24 29 38 39 38 40 43 30 30 30 23 29 44 45 41 25 24 29 38 39 38 40 43 30 30 30
-2944: 20 20 28 30 38 31 38 38 43 39 27 31 33 39 35 34 21 20 28 30 38 31 38 38 43 39 27 31 33 39 35 34 21 20 28 30 38 31 38 38 43 39 27 31 33 39 35 34 21 20 28 30 38 31 38 38 43 39 27 31 33 39 35 34
-2912: 16 13 30 34 35 35 42 46 52 32 20 26 32 34 35 26 18 13 30 34 35 35 42 46 52 32 20 26 32 34 35 26 18 13 30 34 35 35 42 46 52 32 20 26 32 34 35 26 18 13 30 34 35 35 42 46 52 32 20 26 32 34 35 26
-2880: 17 20 28 30 45 46 46 56 56 31 13 23 33 29 27 12 15 20 28 30 45 46 46 56 56 31 13 23 33 29 27 12 15 20 28 30 45 46 46 56 56 31 13 23 33 29 27 12 15 20 28 30 45 46 46 56 56 31 13 23 33 29 27 12
-2848: 28 28 36 43 46 47 50 42 35 20 7 31 40 33 28 28 28 28 36 43 46 47 50 42 35 20 7 31 40 33 28 28 28 28 36 43 46 47 50 42 35 20 7 31 40 33 28 28 28 28 36 43 46 47 50 42 35 20 7 31 40 33 28 28
-2816: 30 30 30 40 41 35 36 20 16 11 11 39 46 33 36 32 31 31 31 40 41 35 36 20 16 11 11 39 46 33 36 32 31 31 31 40 41 35 36 20 16 11 11 39 46 33 36 32 31 31 31 40 41 35 36 20 16 11 11 39 46 33 36 32
-2784: 36 36 30 42 43 34 29 20 11 10 33 41 42 35 35 40 38 38 30 42 43 34 29 20 11 10 33 41 42 35 35 40 38 38 30 42 43 34 29 20 11 10 33 41 42 35 35 40 38 38 30 42 43 34 29 20 11 10 33 41 42 35 35 40
-2752: 30 23 26 33 29 23 17 16 14 26 53 49 49 48 45 43 32 23 26 33 29 23 17 16 14 26 53 49 49 48 45 43 32 23 26 33 29 23 17 16 14 26 53 49 49 48 45 43 32 23 26 33 29 23 17 16 14 26 53 49 49 48 45 43
-2720: 23 22 30 36 19 17 17 33 26 43 63 66 59 48 40 36 25 22 30 36 19 17 17 33 26 43 63 66 59 48 40 36 25 22 30 36 19 17 17 33 26 43 63 66 59 48 40 36 25 22 30 36 19 17 17 33 26 43 63 66 59 48 40 36
-2688: 34 38 40 45 33 28 41 49 44 49 53 48 45 41 33 26 33 38 40 45 33 28 41 49 44 49 53 48 45 41 33 26 33 38 40 45 33 28 41 49 44 49 53 48 45 41 33 26 33 38 40 45 33 28 41 49 44 49 53 48 45 41 33 26
-2656: 32 44 57 61 53 53 52 50 49 48 34 44 37 29 24 31 31 44 57 61 53 53 52 50 49 48 34 44 37 29 24 31 31 44 57 61 53 53 52 50 49 48 34 44 37 29 24 31 31 44 57 61 53 53 52 50 49 48 34 44 37 29 24 31
-2624: 33 44 46 52 55 53 41 48 46 45 37 39 37 38 37 26 32 44 46 52 55 53 41 48 46 45 37 39 37 38 37 26 32 44 46 52 55 53 41 48 46 45 37 39 37 38 37 26 32 44 46 52 55 53 41 48 46 45 37 39 37 38 37 26
-2592: 39 44 43 42 39 40 29 27 22 28 29 32 36 55 50 39 38 44 43 42 39 40 29 27 22 28 29 32 36 55 50 39 38 44 43 42 39 40 29 27 22 28 29 32 36 55 50 39 38 44 43 42 39 40 29 27 22 28 29 32 36 55 50 39
-2560: 37 41 46 48 40 36 23 27 17 20 29 33 38 54 55 48 38 41 46 48 40 36 23 27 17 20 29 33 38 54 55 48 38 41 46 48 40 36 23 27 17 20 29 33 38 54 55 48 38 41 46 48 40 36 23 27 17 20 29 33 38 54 55 48
-2528: 34 44 59 59 52 25 23 23 21 18 22 24 33 41 45 36 35 44 59 59 52 25 23 23 21 18 22 24 33 41 45 36 35 44 59 59 52 25 23 23 21 18 22 24 33 41 45 36 35 44 59 59 52 25 23 23 21 18 22 24 33 41 45 36
-2496: 23 39 65 66 44 31 33 24 33 33 35 32 34 30 29 28 25 39 65 66 44 31 33 24 33 33 35 32 34 30 29 28 25 39 65 66 44 31 33 24 33 33 35 32 34 30 29 28 25 39 65 66 44 31 33 24 33 33 35 32 34 30 29 28
-2464: 22 29 44 45 41 25 24 29 38 39 38 40 43 30 30 30 23 29 44 45 41 25 24 29 38 39 38 40 43 30 30 30 23 29 44 45 41 25 24 29 38 39 38 40 43 30 30 30 23 29 44 45 41 25 24 29 38 39 38 40 43 30 30 30
-2432: 20 20 28 30 38 31 38 38 43 39 27 31 33 39 35 34 21 20 28 30 38 31 38 38 43 39 27 31 33 39 35 34 21 20 28 30 38 31 38 38 43 39 27 31 33 39 35 34 21 20 28 30 38 31 38 38 43 39 27 31 33 39 35 34
-2400: 16 13 30 34 35 35 42 46 52 32 20 26 32 34 35 26 18 13 30 34 35 35 42 44 37 30 20 26 32 34 35 26 18 13 30 34 35 35 42 46 52 32 20 26 32 34 35 26 18 13 30 34 35 35 42 46 52 32 20 26 32 34 35 26
-2368: 17 20 28 30 45 46 46 56 56 31 13 23 33 29 27 12 15 20 28 30 45 46 46 34 28 18 13 23 33 29 27 12 15 20 28 30 45 46 46 56 56 31 13 23 33 29 27 12 15 20 28 30 45 46 46 56 56 31 13 23 33 29 27 12
-2336: 28 28 35 42 46 46 50 42 35 20 7 30 40 33 28 28 28 28 35 42 46 46 50 42 21 16 7 30 40 33 28 28 28 28 35 42 46 46 50 42 35 20 7 30 40 33 28 28 28 28 35 42 46 46 50 42 35 20 7 30 40 33 28 28
-2304: 30 30 30 40 41 35 36 20 16 11 11 39 46 33 36 32 31 31 31 40 41 35 36 20 16 11 11 39 46 33 36 32 31 31 31 40 41 35 36 20 16 11 11 39 46 33 36 32 31 31 31 40 41 35 36 20 16 11 11 39 46 33 36 32
-2272: 36 36 30 42 43 34 29 20 11 10 33 41 42 35 35 40 38 38 30 42 43 34 29 20 11 10 33 41 42 35 35 40 38 38 30 42 43 34 29 20 11 10 33 41 42 35 35 40 38 38 30 42 43 34 29 20 11 10 33 41 42 35 35 40
-2240: 30 23 26 33 29 23 17 16 14 26 53 49 49 48 45 43 32 23 26 33 29 23 17 16 14 26 53 49 49 48 45 43 32 23 26 33 29 23 17 16 14 26 53 49 49 48 45 43 32 23 26 33 29 23 17 16 14 26 53 49 49 48 45 43
-2208: 23 22 30 36 19 17 17 33 26 43 63 66 59 48 40 36 25 22 30 36 19 17 17 33 26 43 63 66 59 48 40 36 25 22 30 36 19 17 17 33 26 43 63 66 59 48 40 36 25 22 30 36 19 17 17 33 26 43 63 66 59 48 40 36
-2176: 34 38 40 45 33 28 41 49 44 49 53 48 45 41 33 26 33 38 40 45 33 28 41 49 44 49 53 48 45 41 33 26 33 38 40 45 33 28 41 49 44 49 53 48 45 41 33 26 33 38 40 45 33 28 41 49 44 49 53 48 45 41 33 26
-2144: 32 44 57 61 53 53 52 50 49 48 34 44 37 29 24 31 31 44 57 61 53 53 52 50 49 48 41 44 37 29 25 31 31 44 57 61 53 53 52 50 49 48 34 44 37 29 24 31 31 44 57 61 53 53 52 50 49 48 34 44 37 29 24 31
-2112: 33 44 46 52 55 53 41 48 46 45 37 39 37 38 37 26 32 44 46 52 55 53 41 48 46 45 37 39 35 29 26 27 32 44 46 52 55 53 41 48 46 45 37 39 37 38 37 26 32 44 46 52 55 53 41 48 46 45 37 39 37 38 37 26
-2080: 39 44 43 42 39 40 29 27 22 28 29 32 36 55 50 39 38 44 43 42 39 40 29 27 22 28 29 34 36 34 36 37 38 44 43 42 39 40 29 27 22 28 29 32 36 55 50 39 38 44 43 42 39 40 29 27 22 28 29 32 36 55 50 39
-2048: 37 41 46 48 40 36 23 27 17 20 29 33 38 54 55 48 38 41 46 48 40 36 23 23 19 21 32 34 42 40 43 41 38 41 46 48 40 36 23 27 17 20 29 33 38 54 55 48 38 41 46 48 40 36 23 27 17 20 29 33 38 54 55 48
-2016: 34 44 59 59 52 25 23 23 21 18 22 24 33 41 45 36 35 44 59 59 52 25 23 23 21 21 30 55 51 42 43 36 35 44 59 59 52 25 23 23 21 18 22 24 33 41 45 36 35 44 59 59 52 25 23 23 21 18 22 24 33 41 45 36
-1984: 23 39 65 66 44 31 33 24 33 33 35 32 34 30 29 28 25 39 65 66 44 31 22 24 33 36 43 62 53 35 29 28 25 39 65 66 44 31 33 24 33 33 35 32 34 30 29 28 25 39 65 66 44 31 33 24 33 33 35 32 34 30 29 28
-1952: 22 29 44 45 41 25 24 29 38 39 38 40 43 30 30 30 23 29 44 45 41 25 24 32 41 44 40 44 45 32 30 30 23 29 44 45 41 25 24 29 38 39 38 40 43 30 30 30 23 29 44 45 41 25 24 29 38 39 38 40 43 30 30 30
-1920: 20 20 28 30 38 31 38 38 43 39 27 31 33 39 35 34 21 20 28 30 38 31 38 41 48 41 27 31 33 39 35 34 21 20 28 30 38 31 38 38 43 39 27 31 33 39 35 34 21 20 28 30 38 31 38 38 43 39 27 31 33 39 35 34
-1888: 16 13 30 34 35 35 42 46 52 32 20 26 32 34 35 26 18 13 30 34 35 35 42 49 55 34 20 26 32 34 35 26 18 13 30 34 35 35 42 46 52 32 20 26 32 34 35 26 18 13 30 34 35 35 42 46 52 32 20 26 32 34 35 26
-1856: 17 20 28 30 45 46 46 56 56 31 13 23 33 29 27 12 15 20 28 27 56 42 46 56 56 31 13 23 33 29 27 12 15 20 28 30 45 46 46 56 56 31 13 23 33 29 27 12 15 20 28 30 45 46 46 56 56 31 13 23 33 29 27 12
-1824: 28 28 36 43 46 47 50 42 35 20 7 31 40 33 28 28 28 28 36 46 56 47 45 42 35 20 7 31 40 33 28 28 28 28 36 43 46 47 50 42 35 20 7 31 40 33 28 28 28 28 36 43 46 47 50 42 35 20 7 31 40 33 28 28
-1792: 30 30 30 40 41 35 36 20 16 11 11 39 46 33 36 32 31 31 31 40 41 35 36 20 16 11 11 39 46 33 36 32 31 31 31 40 41 35 36 20 16 11 11 39 46 33 36 32 31 31 31 40 41 35 36 20 16 11 11 39 46 33 36 32
-1760: 36 36 30 42 43 34 29 20 11 10 33 41 42 35 35 40 38 38 30 42 43 34 29 20 11 27 45 54 42 35 35 40 38 38 30 42 43 34 29 20 11 10 33 41 42 35 35 40 38 38 30 42 43 34 29 20 11 10 33 41 42 35 35 40
-1728: 30 23 26 33 29 23 17 16 14 26 53 49 49 48 45 43 32 23 26 33 29 23 17 16 19 38 76 64 49 48 45 43 32 23 26 33 29 23 17 16 14 26 53 49 49 48 45 43 32 23 26 33 29 23 17 16 14 26 53 49 49 48 45 43
-1696: 23 22 29 36 19 17 17 32 26 43 62 65 60 48 40 37 25 22 29 36 19 21 21 42 40 55 74 65 60 48 40 37 25 22 29 36 19 17 17 32 26 43 62 65 60 48 40 37 25 22 29 36 19 17 17 32 26 43 62 65 60 48 40 37
-1664: 34 38 40 44 33 28 41 48 44 49 52 48 45 41 34 27 32 38 40 44 33 32 52 53 54 51 63 63 45 41 34 27 32 38 40 44 33 28 41 48 44 49 52 48 45 41 34 27 32 38 40 44 33 28 41 48 44 49 52 48 45 41 34 27
-1632: 32 44 57 61 53 53 52 50 49 48 34 44 37 29 24 31 31 52 54 59 53 43 47 53 49 39 31 39 37 29 24 31 31 44 57 61 53 53 52 50 49 48 34 44 37 29 24 31 31 44 57 61 53 53 52 50 49 48 34 44 37 29 24 31
-1600: 33 44 46 52 55 53 41 48 46 45 37 39 37 38 37 26 32 53 62 61 55 43 41 48 46 37 20 31 37 38 37 26 32 44 46 52 55 53 41 48 46 45 37 39 37 38 37 26 32 44 46 52 55 53 41 48 46 45 37 39 37 38 37 26
-1568: 39 44 43 42 39 40 29 27 22 28 29 32 36 55 50 39 38 52 51 50 39 40 29 34 42 26 21 24 36 55 50 39 38 44 43 42 39 40 29 27 22 28 29 32 36 55 50 39 38 44 43 42 39 40 29 27 22 28 29 32 36 55 50 39
-1536: 37 41 46 48 40 36 23 27 17 20 29 33 38 54 55 48 38 41 46 48 40 36 23 33 44 28 22 33 38 54 55 48 38 41 46 48 40 36 23 27 17 20 29 33 38 54 55 48 38 41 46 48 40 36 23 27 17 20 29 33 38 54 55 48
-1504: 34 44 59 59 52 25 23 23 21 18 22 24 33 41 45 36 35 44 59 59 52 25 23 30 33 40 38 39 33 41 45 36 35 44 59 59 52 25 23 23 21 18 22 24 33 41 45 36 35 44 59 59 52 25 23 23 21 18 22 24 33 41 45 36
-1472: 23 39 65 66 44 31 33 24 33 33 35 32 34 30 29 28 25 39 65 66 44 31 33 24 33 48 61 48 34 30 29 28 25 39 65 66 44 31 33 24 33 33 35 32 34 30 29 28 25 39 65 66 44 31 33 24 33 33 35 32 34 30 29 28
-1440: 22 29 44 45 41 25 24 29 38 39 38 40 43 30 30 30 23 29 44 45 41 25 30 33 38 52 52 53 43 30 30 30 23 29 44 45 41 25 24 29 38 39 38 40 43 30 30 30 23 29 44 45 41 25 24 29 38 39 38 40 43 30 30 30
-1408: 20 20 28 30 38 31 38 38 43 39 27 31 33 39 35 34 21 20 28 30 38 31 38 38 41 38 28 32 33 39 35 34 21 20 28 30 38 31 38 38 43 39 27 31 33 39 35 34 21 20 28 30 38 31 38 38 43 39 27 31 33 39 35 34
-1376: 16 14 30 34 35 35 42 46 52 32 20 26 32 33 35 26 18 14 30 34 35 34 42 45 51 31 20 26 32 33 35 26 18 14 30 34 35 35 42 46 52 32 20 26 32 33 35 26 18 14 30 34 35 35 42 46 52 32 20 26 32 33 35 26
-1344: 17 20 28 30 45 46 46 56 56 31 13 23 33 29 27 12 15 20 28 30 45 46 46 56 56 31 13 23 33 29 27 12 15 20 28 30 45 46 46 56 56 31 13 23 33 29 27 12 15 20 28 30 45 46 46 56 56 31 13 23 33 29 27 12
-1312: 28 28 36 43 46 47 50 42 35 20 7 31 40 33 28 28 28 28 36 43 46 47 50 42 35 20 7 31 40 33 28 28 28 28 36 43 46 47 50 42 35 20 7 31 40 33 28 28 28 28 36 43 46 47 50 42 35 20 7 31 40 33 28 28
-1280: 30 30 30 40 41 35 36 20 16 11 11 39 46 33 36 32 31 31 31 40 41 35 36 22 16 11 11 39 46 33 36 32 31 31 31 40 41 35 36 20 16 11 11 39 46 33 36 32 31 31 31 40 41 35 36 20 16 11 11 39 46 33 36 32
-1248: 36 36 30 42 43 34 29 20 11 10 33 41 42 35 35 40 38 38 30 42 43 34 29 19 11 10 33 41 42 35 35 40 38 38 30 42 43 34 29 20 11 10 33 41 42 35 35 40 38 38 30 42 43 34 29 20 11 10 33 41 42 35 35 40
-1216: 30 23 26 33 29 23 17 16 14 26 53 49 49 48 45 43 32 23 26 33 29 24 18 17 14 26 53 49 49 48 45 43 32 23 26 33 29 23 17 16 14 26 53 49 49 48 45 43 32 23 26 33 29 23 17 16 14 26 53 49 49 48 45 43
-1184: 23 22 30 36 19 17 17 33 26 43 63 66 59 48 40 36 25 22 30 36 20 18 18 24 26 43 63 66 59 48 40 36 25 22 30 36 19 17 17 33 26 43 63 66 59 48 40 36 25 22 30 36 19 17 17 33 26 43 63 66 59 48 40 36
-1152: 34 38 40 45 33 28 41 49 44 49 53 48 45 41 33 26 33 38 40 45 33 25 29 38 42 49 53 48 45 41 33 26 33 38 40 45 33 28 41 49 44 49 53 48 45 41 33 26 33 38 40 45 33 28 41 49 44 49 53 48 45 41 33 26
-1120: 32 44 57 61 53 52 53 50 49 48 34 44 37 29 24 31 31 44 57 61 53 44 41 50 49 48 34 44 37 29 24 31 31 44 57 61 53 52 53 50 49 48 34 44 37 29 24 31 31 44 57 61 53 52 53 50 49 48 34 44 37 29 24 31
-1088: 33 44 46 52 55 53 41 48 46 45 37 39 37 38 37 26 32 44 46 52 55 53 40 48 46 45 37 39 37 38 37 26 32 44 46 52 55 53 41 48 46 45 37 39 37 38 37 26 32 44 46 52 55 53 41 48 46 45 37 39 37 38 37 26
-1056: 39 44 43 42 39 40 29 27 22 28 29 32 36 55 50 39 38 44 43 42 39 40 29 27 22 28 29 32 36 55 50 39 38 44 43 42 39 40 29 27 22 28 29 32 36 55 50 39 38 44 43 42 39 40 29 27 22 28 29 32 36 55 50 39
```

### Heights of the play area, every 8 m

Full detail, in decimeters (234 is 23.4 m).

```
y\x -704 -696 -688 -680 -672 -664 -656 -648 -640 -632 -624 -616 -608 -600 -592 -584 -576 -568 -560 -552 -544 -536 -528 -520 -512 -504 -496 -488 -480 -472 -464 -456 -448 -440 -432 -424 -416 -408 -400 -392 -384 -376 -368 -360 -352 -344 -336 -328 -320 -312 -304 -296 -288 -280 -272 -264 -256 -248 -240 -232 -224 -216 -208 -200 -192 -184 -176 -168 -160 -152 -144 -136 -128 -120 -112 -104 -96 -88 -80 -72 -64 -56 -48 -40 -32 -24 -16 -8 0 8 16 24 32 40 48 56 64 72 80 88 96 104 112 120 128 136 144 152
-104: 393 393 422 451 453 453 444 412 392 368 340 327 304 301 282 264 264 264 270 302 307 313 313 313 313 335 373 412 428 443 483 509 540 548 555 572 580 571 538 504 464 464 464 464 466 496 500 500 500 500 500 495 490 473 473 467 467 467 463 463 468 468 461 445 418 423 423 451 453 453 444 412 392 368 340 327 304 301 282 264 264 264 270 302 307 313 313 313 313 335 373 412 428 443 483 509 540 548 555 572 580 571 538 504 464 464 464 464
-96: 336 353 383 419 442 442 432 407 367 350 318 298 292 266 254 241 241 241 250 274 314 314 314 314 314 356 388 419 437 469 516 549 568 568 575 596 609 596 570 557 531 522 522 522 525 532 532 531 524 524 524 519 498 495 495 489 487 487 476 476 476 461 424 417 410 410 399 419 442 442 432 407 367 350 318 298 291 282 271 260 253 258 271 293 314 314 314 314 314 356 388 419 437 469 516 549 568 568 575 596 609 596 570 557 531 522 522 522
-88: 355 366 404 433 433 433 422 389 364 342 311 305 305 296 277 270 259 261 279 311 311 311 311 311 329 360 399 423 448 450 487 525 552 552 554 574 602 602 571 556 536 536 536 548 548 530 529 515 507 501 501 488 489 489 489 489 485 476 476 476 476 438 408 387 381 381 404 433 433 433 422 389 364 323 293 286 281 274 264 256 247 255 268 286 311 311 311 311 329 360 399 423 448 450 487 525 552 552 554 574 602 602 571 556 536 536 536 548
-80: 363 381 407 422 424 416 401 382 377 343 321 321 321 318 316 296 291 291 319 305 284 284 304 310 330 369 393 425 442 458 464 499 518 518 523 559 582 582 582 556 536 541 554 554 553 530 494 494 480 480 467 475 490 490 489 489 483 476 476 476 463 443 409 378 363 381 407 422 424 416 401 382 377 324 284 284 280 272 263 256 248 255 265 276 284 284 304 310 330 369 393 425 442 458 464 499 518 518 523 559 582 582 582 556 536 541 554 554
-72: 371 382 390 406 415 400 393 375 364 345 345 345 345 345 345 337 324 328 313 292 264 264 285 304 331 362 388 426 437 460 465 470 497 497 522 530 560 560 560 560 547 560 560 558 547 518 487 460 452 436 445 469 492 492 492 480 477 476 476 473 453 436 413 380 371 382 390 406 415 400 393 375 364 326 308 289 285 275 265 259 254 259 266 270 264 264 285 304 331 362 388 426 437 460 465 470 497 497 522 530 560 560 560 560 547 560 560 558
-64: 367 367 367 381 390 390 380 365 365 365 365 367 385 385 385 385 373 331 302 274 260 261 279 295 316 362 394 415 444 454 454 461 461 475 504 520 522 529 535 543 550 551 551 551 530 501 468 433 413 413 429 460 478 478 478 467 459 459 459 450 450 424 405 379 367 367 367 381 386 382 376 364 349 329 313 301 291 276 268 265 261 263 270 275 273 282 297 310 316 362 394 415 444 454 454 461 461 475 504 520 522 529 535 543 550 551 551 551
-56: 341 345 352 362 367 367 367 358 358 380 404 417 441 441 441 438 418 383 341 313 277 295 315 322 330 351 383 408 453 462 465 465 455 455 473 482 491 499 506 506 514 521 521 521 503 474 429 401 379 379 384 409 429 429 429 409 395 395 398 398 402 402 382 352 341 345 352 362 367 367 363 355 343 329 317 306 293 282 278 277 269 281 290 294 293 303 314 324 330 351 383 408 453 462 465 465 455 455 473 482 491 499 506 506 514 521 521 521
-48: 329 329 346 349 350 350 350 350 350 375 432 463 480 480 480 479 452 425 383 341 312 317 339 340 356 376 383 407 445 461 463 463 443 443 443 451 464 465 465 465 465 466 476 476 466 429 407 367 340 340 340 352 368 368 368 347 331 331 340 360 364 364 354 336 329 329 346 349 354 357 356 350 342 332 322 313 302 298 300 302 297 309 317 321 319 326 334 343 356 376 383 407 445 461 463 463 443 443 443 451 464 465 465 465 465 466 476 476
-40: 316 316 336 336 342 342 352 352 352 386 435 496 521 521 521 505 484 450 430 381 346 346 351 361 369 382 382 405 436 445 445 445 440 436 430 430 430 433 433 433 433 433 433 437 437 411 370 343 310 310 306 306 306 306 306 292 269 269 275 315 327 327 327 327 316 316 336 336 344 351 354 352 347 341 335 327 321 321 325 326 330 344 352 355 349 350 354 360 369 382 382 405 436 445 445 445 440 436 430 430 430 433 433 433 433 433 433 437
-32: 290 294 313 324 324 334 353 361 361 399 438 487 549 549 549 528 502 488 461 434 392 392 384 384 384 386 390 420 441 441 438 427 427 416 416 416 416 416 399 390 390 390 391 399 399 381 347 313 294 276 272 272 266 245 239 222 219 219 225 258 277 277 290 290 290 294 313 324 338 348 357 360 357 352 347 343 338 339 344 348 356 361 367 370 370 369 370 374 384 386 390 420 441 441 438 427 427 416 416 416 416 416 399 390 390 390 391 399
-24: 286 286 296 313 338 353 368 368 368 398 439 495 548 549 549 539 517 490 480 445 427 403 390 390 383 383 389 417 441 441 441 439 428 428 422 422 422 421 405 403 395 395 402 403 403 383 338 311 283 283 265 255 255 224 211 201 200 200 204 234 245 266 286 286 286 286 296 313 335 351 364 372 370 364 359 355 351 349 351 365 374 379 384 387 387 385 382 381 383 383 389 417 441 441 441 439 428 428 422 422 422 421 405 403 395 395 402 403
-16: 277 277 290 306 337 359 367 374 382 410 452 510 557 557 557 556 533 504 488 476 451 433 402 387 379 380 398 417 426 426 433 433 433 433 433 433 433 433 428 426 412 412 412 412 410 385 345 305 278 277 261 261 261 226 199 192 192 192 192 203 225 241 267 277 277 277 290 306 333 355 373 386 385 380 375 372 367 363 372 386 394 397 401 404 402 396 390 384 379 380 398 417 426 426 433 433 433 433 433 433 433 433 428 426 412 412 412 412
-8: 287 287 294 303 330 341 348 374 379 412 459 504 553 553 553 553 543 513 494 490 472 447 410 384 376 376 402 410 414 414 419 438 438 438 438 439 445 445 439 419 411 411 411 401 385 359 321 281 261 253 253 235 235 223 204 186 185 185 190 199 210 231 264 287 299 313 308 303 335 362 384 404 403 401 399 392 381 383 391 403 410 412 415 413 415 405 395 385 376 376 402 410 414 414 419 438 438 438 438 439 445 445 439 419 411 411 411 401
0: 288 293 311 318 327 328 342 356 385 417 464 509 540 551 551 551 551 528 516 491 480 443 421 394 381 381 390 405 406 406 417 443 456 456 470 470 479 464 438 411 399 399 394 373 362 330 284 251 232 232 232 234 230 245 221 199 192 192 192 197 210 233 260 285 324 346 353 337 342 372 397 430 424 423 423 410 399 393 400 413 431 424 420 418 411 401 391 384 381 381 390 405 406 406 417 443 456 456 470 470 479 464 438 411 399 399 394 373
8: 285 285 292 292 298 314 321 342 373 402 441 480 521 521 522 522 522 521 501 469 447 412 384 377 377 382 391 393 401 414 419 452 495 495 495 499 499 499 459 439 416 360 358 339 320 288 249 223 220 220 222 228 228 237 217 195 186 193 203 220 222 233 258 283 331 380 388 384 396 427 462 456 442 437 431 423 407 402 404 418 436 429 421 414 405 394 385 378 377 382 391 393 401 414 419 452 495 495 495 499 499 499 459 439 416 360 358 339
16: 268 270 270 270 270 285 314 336 372 394 405 453 487 492 492 497 498 498 473 452 428 386 358 358 358 375 394 399 411 429 435 479 537 537 537 537 537 529 493 464 448 382 331 305 293 254 228 218 218 218 218 221 221 221 203 197 191 198 206 218 204 227 241 268 309 368 416 433 457 493 493 474 462 450 439 429 416 409 413 422 438 430 420 407 396 384 375 367 358 375 394 399 411 429 435 479 537 537 537 537 537 529 493 464 448 382 331 305
24: 251 251 251 251 262 271 292 331 360 371 393 414 442 453 468 468 476 476 462 424 399 353 347 347 347 352 396 427 435 448 477 521 572 572 572 572 572 559 542 501 478 420 349 283 264 232 225 225 223 223 223 220 220 221 200 200 194 201 208 211 208 224 250 258 303 363 424 472 519 541 528 513 495 467 449 435 424 423 425 433 437 427 414 397 384 370 363 357 347 352 396 427 435 448 477 521 572 572 572 572 572 559 542 501 478 420 349 283
32: 220 223 241 241 241 251 274 310 332 355 364 381 408 430 438 446 446 446 437 408 363 350 350 350 350 350 383 407 444 481 504 541 591 595 595 595 595 595 583 561 524 443 375 306 251 251 237 232 232 232 232 229 226 217 213 206 206 213 220 219 212 224 245 277 300 369 444 514 546 567 572 551 509 487 455 439 425 420 422 419 431 423 409 384 363 350 350 350 350 350 383 407 444 481 504 541 591 595 595 595 595 595 583 561 524 443 375 306
40: 244 244 251 251 251 257 268 296 319 338 354 376 376 376 383 388 388 388 381 357 349 331 325 325 325 326 367 392 440 493 528 563 620 620 620 620 620 587 571 542 519 437 362 300 262 235 235 235 235 234 234 227 243 243 247 247 240 247 254 261 267 267 267 293 335 411 492 544 584 606 597 563 529 498 470 436 408 397 393 391 392 388 373 357 349 331 325 325 325 326 367 392 440 493 528 563 620 620 620 620 620 587 571 542 519 437 362 300
48: 270 270 277 277 277 277 277 293 322 335 361 361 361 357 357 357 357 357 336 324 317 307 307 307 307 307 340 377 424 476 542 596 636 638 638 638 638 606 543 527 498 437 361 312 277 250 227 227 227 227 225 234 235 239 251 251 251 258 264 271 278 285 291 321 370 452 518 567 608 619 609 568 532 508 471 425 386 370 363 359 358 349 337 329 317 307 307 307 307 307 340 377 424 476 542 596 636 638 638 638 638 606 543 527 498 437 361 312
56: 302 303 303 303 302 302 302 309 325 345 345 342 322 322 322 322 322 314 304 304 296 290 284 284 284 284 323 365 416 475 534 605 652 652 652 652 652 612 562 500 477 409 356 326 294 267 249 231 230 229 234 233 231 231 246 286 286 293 299 306 313 320 335 348 406 466 530 575 614 623 608 571 533 499 456 402 361 343 334 328 323 317 311 304 296 290 284 284 284 284 323 365 416 475 534 605 652 652 652 652 652 612 562 500 477 409 356 326
64: 351 351 345 329 323 323 323 331 340 340 325 304 298 298 293 293 293 293 284 280 280 272 272 266 246 267 314 346 393 451 523 595 653 660 660 660 660 625 570 514 445 396 361 327 307 280 256 245 215 236 239 245 243 243 256 300 333 341 348 355 361 377 387 398 427 462 538 590 616 631 619 590 530 491 443 389 348 324 313 307 293 293 284 280 280 272 272 266 246 267 314 346 393 451 523 595 653 660 660 660 660 625 570 514 445 396 361 327
72: 366 366 365 361 359 359 359 367 367 364 345 330 314 291 288 288 288 288 288 288 288 274 274 257 231 231 278 305 349 414 479 558 609 609 609 609 609 577 529 466 426 385 344 317 300 273 249 230 229 234 254 254 284 284 302 340 363 371 378 384 391 398 413 420 431 477 533 587 585 618 593 565 522 487 441 388 342 317 306 299 288 288 288 288 288 274 274 257 231 231 278 305 349 414 479 558 609 609 609 609 609 577 529 466 426 385 344 317
80: 378 378 378 378 377 377 383 395 395 395 349 333 312 295 293 293 292 291 291 291 291 280 274 243 226 226 235 272 323 381 453 511 556 556 556 556 554 518 470 445 417 369 336 309 295 268 241 241 240 246 252 279 307 312 338 365 383 398 405 411 418 425 432 425 445 483 547 543 541 577 581 562 511 477 435 384 338 317 305 297 292 291 291 291 291 280 274 243 226 226 235 272 323 381 453 511 556 556 556 556 554 518 470 445 417 369 336 309
88: 384 384 384 384 384 399 411 411 414 408 378 333 301 301 294 290 289 289 289 289 289 289 263 246 222 222 224 253 297 362 406 451 491 494 494 494 494 474 454 436 408 367 324 287 268 241 241 241 241 247 256 276 308 336 365 381 395 411 417 424 431 438 431 424 437 481 485 488 489 532 541 537 489 459 422 372 335 316 306 298 289 289 289 289 289 289 263 246 222 222 224 253 297 362 406 451 491 494 494 494 494 474 454 436 408 367 324 287
96: 376 376 376 379 403 422 427 432 432 428 390 353 302 302 302 296 296 296 297 304 304 287 263 239 229 229 230 252 287 310 348 387 437 450 450 450 450 450 450 437 411 375 325 280 250 249 238 238 240 247 260 286 323 357 381 402 411 418 425 432 441 434 428 411 403 407 410 417 440 454 455 452 446 438 405 366 318 313 309 299 296 296 297 304 304 287 263 239 229 229 230 252 287 310 348 387 437 450 450 450 450 450 450 437 411 375 325 280
104: 360 360 361 367 380 399 410 410 410 404 374 330 325 304 303 297 297 302 316 316 316 296 268 248 238 238 238 246 276 295 320 359 386 396 396 396 400 416 424 424 421 383 340 288 265 265 265 265 266 273 306 354 348 376 404 419 432 438 445 452 445 420 394 387 380 384 388 397 412 428 433 427 420 413 383 345 335 314 310 301 297 302 316 316 316 296 268 248 238 238 238 246 276 295 320 359 386 396 396 396 400 416 424 424 421 383 340 288
112: 330 330 340 363 373 384 384 384 384 382 342 342 342 341 309 309 309 323 323 323 320 293 280 263 232 232 232 232 252 281 297 324 344 344 344 344 353 376 413 413 413 387 339 296 267 267 289 289 302 314 358 388 400 388 417 436 443 450 456 448 436 398 357 350 343 347 360 384 393 403 403 397 391 386 354 350 349 348 316 313 309 323 323 323 320 293 280 263 232 232 232 232 252 281 297 324 344 344 344 344 353 376 413 413 413 387 339 296
120: 299 299 312 335 352 356 356 356 356 354 354 361 361 361 339 333 333 333 333 333 323 303 269 249 220 219 219 219 219 251 281 296 306 306 306 316 324 365 391 403 403 376 345 317 281 283 301 331 343 356 381 399 390 402 443 458 471 478 463 435 416 377 346 320 305 309 322 346 361 365 366 365 360 359 359 365 365 365 343 336 333 333 333 333 323 303 269 249 220 219 219 219 219 251 281 296 306 306 306 316 324 365 391 403 403 376 345 317
128: 272 272 272 284 314 318 318 318 331 349 373 390 391 391 366 362 345 345 344 343 343 306 262 241 208 203 203 203 203 225 248 270 279 279 279 281 301 334 353 372 377 377 352 324 311 311 321 352 385 391 398 403 408 424 455 476 483 476 468 446 414 375 351 317 272 272 272 284 314 318 318 318 331 349 373 390 391 391 366 362 345 345 344 343 343 306 262 241 208 203 203 203 203 225 248 270 279 279 279 281 301 334 353 372 377 377 352 324
136: 256 256 256 274 290 307 307 316 334 342 364 373 387 387 369 357 357 338 321 320 320 301 257 233 197 171 171 171 171 192 233 250 292 293 293 294 302 330 344 356 356 356 349 338 323 330 346 374 395 401 408 417 426 458 475 486 486 479 460 431 410 372 343 302 256 256 256 274 290 307 307 316 334 342 364 373 387 387 369 357 357 338 321 320 320 301 257 233 197 171 171 171 171 192 233 250 292 292 292 293 301 329 343 355 355 355 348 337
144: 227 227 243 252 276 287 312 317 336 343 343 359 367 367 361 361 361 354 316 316 314 288 247 222 184 163 157 153 153 161 203 257 300 301 302 302 308 320 346 346 347 347 347 347 347 347 353 375 388 399 424 435 459 487 501 506 506 482 439 423 392 364 322 282 227 227 243 252 276 287 312 317 336 343 343 359 367 367 361 361 361 354 316 316 314 288 247 222 184 163 157 153 153 162 203 257 300 300 300 300 306 318 344 344 345 345 345 345
152: 211 211 212 244 260 278 300 310 327 335 339 339 344 344 344 344 353 353 336 298 297 263 243 222 182 163 146 142 142 142 213 254 299 303 304 310 329 342 342 342 342 342 342 342 342 342 356 376 404 411 422 447 478 499 520 528 528 521 468 401 378 343 314 272 211 211 212 244 260 278 300 310 327 335 339 339 344 344 344 344 353 353 336 298 297 263 243 222 182 163 146 142 142 142 213 254 299 302 302 307 326 339 339 339 339 339 339 339
160: 201 201 201 225 264 293 308 322 325 335 335 335 335 335 345 354 354 354 337 306 259 238 220 192 177 153 143 135 135 149 213 264 301 311 312 318 342 348 355 355 355 355 355 355 355 354 354 386 418 430 440 458 490 518 532 546 546 538 478 409 344 323 287 248 201 201 201 225 264 293 308 322 325 335 335 335 335 335 345 354 354 354 337 306 259 238 220 192 177 153 143 135 135 149 213 264 301 310 310 315 338 344 351 351 351 351 351 351
168: 198 198 198 208 245 281 291 310 330 330 334 334 322 321 321 321 321 321 313 275 237 229 209 187 186 170 164 150 147 147 212 259 288 280 283 300 316 376 386 391 403 403 403 403 373 372 371 404 421 455 469 497 522 522 531 538 552 530 478 411 349 305 276 234 198 198 198 208 245 281 291 310 330 330 334 334 322 321 321 321 321 321 313 275 237 229 209 187 186 170 164 150 147 147 212 259 288 292 294 310 324 354 364 369 369 369 369 369
176: 181 181 181 194 237 268 285 305 338 338 338 326 307 304 304 301 301 287 276 245 201 200 200 198 198 192 178 176 172 172 204 247 277 268 273 282 305 364 418 441 454 459 462 431 401 400 399 398 425 456 489 520 539 539 540 540 545 530 463 409 341 303 252 223 181 181 181 194 237 268 285 305 338 338 338 326 307 304 304 301 301 287 276 245 201 200 200 198 198 192 178 176 172 172 204 247 277 280 296 303 325 356 383 389 389 395 397 397
184: 164 164 164 196 230 252 270 302 328 328 328 318 292 291 287 278 278 263 225 203 166 157 157 157 164 164 168 171 173 194 236 249 272 270 268 260 274 344 427 490 511 514 492 444 415 414 433 432 435 479 503 531 547 548 548 548 548 517 462 392 322 275 229 191 164 164 164 196 230 252 270 302 328 328 328 318 292 291 287 278 278 263 225 203 166 157 157 157 164 164 168 171 173 194 236 249 272 281 291 291 300 343 390 417 417 430 434 434
192: 134 134 150 185 234 256 269 293 332 332 332 326 292 281 281 272 266 227 177 140 116 116 128 148 153 161 183 183 197 225 253 273 280 271 275 266 272 348 432 508 556 547 517 471 424 443 462 461 460 489 505 538 561 561 561 561 556 506 448 385 311 253 208 165 134 134 150 185 234 256 269 293 332 332 332 326 292 281 281 272 266 227 177 140 116 116 128 148 153 161 183 183 197 225 253 273 280 282 298 298 298 343 383 423 450 460 460 460
200: 104 134 162 205 240 278 283 314 362 362 360 333 299 292 290 290 261 256 212 182 144 144 166 166 180 196 208 208 208 250 277 291 301 293 303 295 313 398 482 542 575 573 547 489 441 425 455 443 475 475 486 505 530 530 524 520 506 466 425 357 291 237 176 139 104 150 162 205 240 278 283 314 362 362 360 333 299 292 290 290 261 256 212 182 144 144 166 166 180 196 208 208 208 250 277 291 301 305 327 327 333 380 426 446 468 468 468 468
208: 92 112 187 215 257 274 306 348 380 380 364 336 323 323 310 291 258 254 254 220 190 190 190 196 218 226 226 226 226 257 284 302 305 305 317 329 360 450 526 559 576 577 570 515 451 446 441 459 474 477 474 473 482 482 482 482 466 422 392 329 262 207 152 115 92 134 187 215 257 274 306 348 380 380 364 336 323 323 310 291 258 254 254 220 190 190 190 196 218 226 226 226 226 257 284 302 305 316 340 348 370 419 453 468 469 469 469 469
216: 72 96 161 240 275 303 344 360 391 391 384 353 333 326 320 303 277 266 266 266 234 234 234 234 244 246 250 250 250 279 310 327 338 330 343 385 423 501 530 554 572 572 550 517 464 442 452 438 466 458 462 442 453 453 446 418 400 363 324 290 238 184 129 102 72 120 161 240 275 303 344 360 391 391 384 353 333 326 320 303 277 266 266 266 234 234 234 234 244 246 250 250 250 279 310 327 338 341 352 376 406 447 462 463 471 471 471 471
224: 66 80 149 234 306 341 366 389 398 398 397 370 329 316 316 306 282 282 282 282 282 282 282 282 282 282 282 282 282 291 321 345 356 360 378 417 464 497 512 538 556 536 514 492 470 463 456 448 445 445 444 426 420 393 379 357 350 317 272 230 202 154 120 86 66 112 149 234 306 341 366 389 398 398 397 370 329 316 316 306 282 282 282 282 282 282 282 282 282 282 282 282 282 291 321 345 356 359 377 394 426 448 456 464 464 466 466 466
232: 72 107 174 265 335 357 387 403 403 403 395 361 319 319 319 318 316 316 316 316 315 315 314 314 310 310 310 310 310 310 313 331 331 360 371 417 430 471 483 512 529 529 507 485 463 450 441 434 443 419 417 392 353 341 321 306 288 274 227 191 166 166 134 107 72 127 192 265 335 357 387 403 403 403 395 361 319 319 319 318 316 316 316 316 315 315 314 314 310 310 310 310 310 310 313 331 331 359 369 394 405 422 431 439 460 460 460 460
240: 88 132 213 291 354 383 396 414 416 416 403 351 313 313 313 313 313 313 313 313 313 313 313 313 298 298 298 298 298 298 298 312 315 352 382 397 399 421 456 481 497 497 497 462 430 427 425 399 416 411 413 363 295 279 271 249 239 221 193 160 140 140 140 117 88 144 213 291 354 383 396 414 416 416 403 351 313 313 313 313 313 313 313 313 313 313 313 313 298 298 298 298 298 298 298 312 315 351 380 395 397 397 410 435 451 451 451 438
248: 110 162 245 299 372 400 425 436 437 437 404 357 313 313 313 326 343 343 343 339 318 314 314 313 304 304 304 304 304 304 304 306 307 346 367 396 396 419 419 425 448 448 448 422 385 385 384 360 374 375 374 312 244 227 224 208 194 170 151 146 122 122 122 122 110 162 245 299 372 400 425 436 437 437 404 357 313 313 313 326 343 343 343 339 318 314 314 313 304 304 304 304 304 304 304 306 307 345 366 395 395 396 396 402 425 425 425 399
256: 109 168 256 330 391 421 439 448 458 458 421 378 330 330 330 330 363 363 363 356 319 319 311 311 311 311 311 311 311 311 311 311 311 341 364 388 397 397 397 397 412 412 412 378 350 350 350 350 356 352 321 269 202 193 195 181 162 142 121 110 109 109 109 109 109 182 256 330 391 421 439 448 458 458 421 378 330 330 330 330 363 363 363 356 319 319 311 311 311 311 311 311 311 311 311 311 311 341 364 388 397 397 397 397 412 412 412 378
264: 154 188 270 337 411 425 435 444 444 444 411 370 344 340 340 340 353 388 388 387 350 337 333 333 333 333 333 333 333 333 333 333 333 333 368 384 405 423 423 423 423 423 410 361 339 339 339 339 340 334 307 245 214 203 197 180 157 176 157 152 152 152 152 152 194 219 300 367 442 455 465 475 444 444 411 370 344 340 340 340 353 388 388 387 350 337 333 333 333 333 333 333 333 333 333 333 333 333 368 384 405 423 423 423 423 423 410 361
272: 226 254 268 349 416 436 443 443 443 429 413 372 345 345 345 345 347 369 398 398 368 363 363 352 349 342 342 342 342 342 342 342 340 340 364 378 397 421 432 432 432 427 388 352 332 332 332 332 330 314 290 250 215 196 192 177 148 171 207 203 203 203 203 241 287 315 329 410 477 497 504 473 443 429 413 372 345 345 345 345 347 369 398 398 368 363 363 352 349 342 342 342 342 342 342 342 340 340 364 378 397 421 432 432 432 427 388 352
280: 286 307 334 348 422 435 438 438 438 418 395 374 340 340 340 340 340 363 381 407 400 400 386 368 361 355 355 355 355 355 355 336 327 327 347 386 403 434 434 434 434 406 375 358 344 344 329 322 307 286 256 239 202 190 161 159 137 153 190 234 234 234 269 326 377 399 425 439 513 527 499 468 438 418 395 374 340 340 340 340 340 363 381 407 400 400 386 368 361 355 355 355 355 355 355 336 327 327 347 386 403 434 434 434 434 406 375 358
288: 333 367 387 394 413 423 423 423 423 407 391 368 347 347 347 347 347 347 362 390 404 404 404 403 377 377 377 377 377 359 342 321 300 300 341 385 423 431 431 431 431 400 376 353 342 315 302 290 288 258 233 211 203 166 143 129 112 142 185 229 273 303 344 406 455 489 509 516 535 514 484 453 423 407 391 368 347 347 347 347 347 347 362 390 404 404 404 403 377 377 377 377 377 359 342 321 300 300 341 385 423 431 431 431 431 400 376 353
296: 383 390 418 431 431 431 431 431 431 431 427 394 365 365 365 365 365 365 379 405 414 414 412 393 376 365 365 365 345 345 328 316 289 291 333 380 416 416 416 416 399 361 330 327 327 302 285 271 268 236 194 178 178 178 148 132 109 153 197 242 304 379 436 487 535 543 570 584 553 523 492 462 431 431 427 394 365 365 365 365 365 365 379 405 414 414 412 393 376 365 365 365 345 345 328 316 289 291 333 380 416 416 416 416 399 361 330 327
304: 419 432 460 460 460 460 460 460 460 460 452 427 400 400 400 395 395 395 395 405 407 407 398 388 364 360 342 322 316 316 316 307 295 300 336 371 391 391 390 376 348 317 300 300 300 291 268 249 242 213 171 171 171 172 169 140 124 160 204 264 318 429 525 557 602 615 643 612 582 551 521 490 460 460 452 427 400 400 400 395 395 395 395 405 407 407 398 388 364 360 342 322 316 316 316 307 295 300 336 371 391 391 390 376 348 317 300 300
312: 472 492 492 491 469 469 469 469 469 469 469 469 431 431 431 419 415 415 415 415 415 415 404 365 348 323 295 279 279 274 274 274 274 304 326 343 371 371 371 329 309 288 278 265 259 256 246 222 209 173 161 161 161 168 174 158 143 179 225 290 360 463 568 661 685 705 675 643 591 561 530 500 469 469 469 469 431 431 431 419 415 415 415 415 415 415 404 365 348 323 295 279 279 274 274 274 274 304 326 343 371 371 371 329 309 288 278 265
320: 535 535 535 516 494 488 488 488 488 488 488 484 479 463 450 450 446 432 432 432 432 430 398 367 322 290 264 244 232 232 236 239 256 285 301 324 332 332 332 308 285 285 273 253 233 229 213 196 165 160 160 160 160 166 173 179 186 210 246 305 384 495 595 694 761 748 721 684 639 600 565 530 488 488 488 484 479 463 450 450 446 432 432 432 432 430 398 367 322 290 264 244 232 232 236 239 256 285 301 324 332 332 332 308 285 285 273 253
328: 563 568 568 567 549 541 541 541 541 529 509 505 493 470 469 465 447 434 414 414 414 407 383 344 289 289 272 259 242 242 242 242 254 274 291 307 327 327 327 313 271 264 262 246 211 194 184 163 164 220 210 227 243 250 256 263 253 267 307 347 441 540 646 738 769 752 730 697 656 615 575 537 541 529 509 505 493 470 469 465 447 434 414 414 414 407 383 344 289 289 272 259 242 242 242 242 254 274 292 308 327 327 327 313 271 255 254 237
336: 579 580 585 585 585 585 585 585 573 552 517 513 494 492 477 456 436 430 411 411 411 393 356 316 271 265 265 259 239 239 239 240 262 271 295 307 333 333 328 293 244 239 248 231 205 181 171 171 172 219 290 307 307 314 320 308 301 309 344 397 484 590 681 729 764 753 729 703 667 626 582 577 573 552 517 513 494 492 477 456 436 430 411 411 411 393 356 316 271 265 265 259 239 239 239 240 262 272 296 308 334 334 329 294 245 231 231 213
344: 607 611 624 624 624 624 616 608 592 565 543 508 496 482 458 434 414 414 400 396 396 356 327 298 255 255 250 248 225 225 231 268 269 286 310 328 337 337 301 253 211 214 223 232 200 188 184 185 185 245 319 361 380 390 381 372 346 375 406 436 512 623 678 719 756 748 729 697 665 624 616 603 592 565 543 508 496 482 458 434 414 414 400 396 396 356 327 298 255 255 250 248 225 225 231 268 269 287 311 329 338 338 302 254 212 206 206 206
352: 622 642 649 654 654 654 643 613 597 583 555 527 485 450 430 424 404 394 394 377 366 332 311 278 254 250 240 237 222 222 246 275 291 321 337 354 356 338 286 239 191 185 193 203 209 210 210 211 211 275 349 405 425 427 419 410 399 414 441 483 552 614 661 695 744 741 724 693 649 648 634 612 597 583 555 527 485 450 430 424 404 394 394 377 366 332 311 278 254 250 240 237 222 222 246 275 291 322 338 355 358 340 288 241 193 177 177 177
360: 616 623 637 637 637 632 605 568 558 542 520 486 471 432 402 388 370 358 356 354 345 344 317 288 260 260 260 260 260 260 267 289 316 338 376 385 388 366 307 259 205 210 211 219 229 258 258 260 303 353 413 467 465 448 443 456 450 473 503 533 556 598 652 690 736 736 719 683 675 657 636 600 558 542 520 486 471 432 402 388 370 358 356 354 345 344 317 288 260 260 260 260 260 260 267 289 316 339 377 386 390 368 309 261 208 203 195 194
368: 589 603 603 603 600 588 561 530 513 504 480 469 452 417 395 370 359 340 336 334 318 318 318 309 288 287 287 288 296 296 296 315 348 377 392 404 403 385 349 288 242 240 249 242 246 277 329 354 392 433 473 489 490 483 480 488 482 513 543 543 543 587 621 676 718 717 693 693 679 658 621 574 513 504 480 469 452 417 395 370 359 340 336 334 318 318 318 309 288 287 287 288 296 296 296 315 348 377 393 405 405 387 352 291 245 233 233 216
376: 556 557 557 557 536 528 528 514 475 459 441 439 423 408 398 373 355 329 304 304 284 284 284 312 312 312 312 333 345 346 355 356 369 399 417 423 421 400 363 330 276 281 271 276 273 305 372 429 467 500 511 517 515 513 520 521 517 547 545 532 532 565 602 645 686 676 685 677 664 639 600 542 475 459 441 439 423 408 398 373 355 329 304 304 284 284 284 312 312 312 312 333 345 346 355 355 366 401 420 425 425 403 365 334 280 275 256 250
384: 523 522 505 487 483 483 483 476 454 429 418 416 410 407 389 371 340 308 288 270 265 265 265 287 324 325 339 354 382 399 402 400 403 417 429 439 441 431 393 363 328 313 308 305 315 359 416 473 524 530 530 536 532 541 548 546 539 523 512 509 510 542 576 614 628 644 649 642 627 601 563 514 454 429 418 416 410 407 389 371 340 308 288 270 265 265 265 287 324 325 339 354 382 399 402 402 402 418 430 442 442 436 395 367 332 307 293 280
392: 494 494 492 481 469 458 458 456 444 418 397 387 367 358 350 326 308 308 298 287 287 287 287 310 319 362 370 403 434 409 419 421 436 434 447 457 483 470 433 402 376 343 333 337 341 362 427 484 518 536 532 531 535 541 548 542 535 514 489 479 477 509 543 574 571 585 593 588 572 550 520 483 444 418 397 387 367 358 350 326 308 308 298 287 287 287 287 310 319 340 348 382 412 415 424 424 443 463 481 487 494 478 439 410 379 371 351 346
400: 441 441 470 470 470 467 447 442 423 401 381 351 335 311 300 290 290 290 299 299 299 299 307 307 307 351 411 436 463 449 436 457 475 471 469 493 519 516 483 455 413 386 362 371 380 395 432 470 501 515 527 530 530 527 531 526 518 484 462 443 444 476 506 490 487 503 517 519 510 497 479 453 423 401 381 351 335 311 300 290 290 290 299 299 299 299 307 307 307 330 368 393 425 435 435 468 493 512 516 531 532 532 497 463 416 414 414 413
408: 393 393 422 451 453 453 444 412 392 368 340 327 304 301 282 264 264 264 270 302 307 313 313 313 313 356 416 474 490 484 491 499 513 508 513 535 563 556 525 497 461 436 413 399 402 427 441 463 485 498 514 538 536 523 511 502 487 454 424 405 408 436 431 394 394 411 431 443 446 443 436 419 392 368 340 327 304 301 282 264 264 264 270 302 307 313 313 313 313 335 373 412 428 443 483 509 540 548 555 572 580 571 538 504 464 464 464 464
416: 336 353 383 419 442 442 432 407 367 350 318 298 292 266 254 241 241 241 250 274 314 314 314 314 314 378 431 483 516 524 537 542 545 542 548 570 590 580 557 548 527 495 459 438 428 431 437 451 469 484 500 518 533 526 520 507 489 465 435 414 394 377 342 293 312 332 357 378 391 398 399 389 367 350 318 298 292 266 254 241 241 241 250 274 314 314 314 314 314 356 388 419 437 469 516 549 568 568 575 596 609 596 570 557 531 522 522 522
424: 355 366 404 433 433 433 422 389 364 342 311 305 305 296 277 270 259 261 279 311 311 311 311 311 329 382 442 487 526 532 541 556 567 557 558 580 604 588 562 549 533 484 462 448 437 420 420 434 457 469 481 496 515 516 507 498 485 456 435 414 391 337 305 267 272 287 312 337 356 369 375 373 364 342 311 305 305 296 277 270 259 261 279 311 311 311 311 311 329 360 399 423 448 450 487 525 552 552 554 574 602 602 571 556 536 536 536 548
432: 363 381 407 422 424 416 401 382 377 343 321 321 321 318 316 296 291 291 319 305 284 284 304 310 330 390 436 488 524 537 548 572 585 572 567 586 608 592 571 550 534 491 465 453 439 411 396 414 444 449 442 472 509 509 508 499 483 455 434 413 379 338 286 254 251 264 287 314 336 351 360 366 377 343 321 321 321 318 316 296 291 291 319 305 284 284 304 310 330 369 393 425 442 458 464 499 518 518 523 559 582 582 582 556 536 541 554 554
440: 371 382 390 406 415 400 393 375 364 345 345 345 345 345 345 337 324 328 313 292 264 264 285 304 331 384 431 489 522 544 567 592 609 597 594 594 614 596 576 556 544 509 482 459 437 411 398 405 427 429 433 457 501 501 501 489 476 455 434 409 370 332 288 236 231 244 267 296 320 337 348 355 364 345 345 345 345 345 345 337 324 328 313 292 264 264 285 304 331 362 388 426 437 460 465 470 497 497 522 530 560 560 560 560 547 560 560 558
448: 367 367 367 381 390 390 380 365 365 365 365 367 385 385 385 385 373 331 302 274 260 261 279 295 316 383 437 480 527 558 582 607 621 618 618 615 606 591 576 561 546 524 491 463 435 415 403 401 408 414 429 460 478 478 478 467 459 438 417 389 367 320 281 234 201 222 243 277 307 327 338 345 365 365 365 367 385 385 385 385 373 331 302 274 260 261 279 295 316 362 394 415 444 454 454 461 461 475 504 520 522 529 535 543 550 551 551 551
456: 341 345 352 362 367 367 367 358 358 380 404 417 441 441 441 438 418 383 341 313 277 295 315 322 330 372 426 474 533 567 591 607 604 602 599 589 577 563 548 528 512 495 468 446 424 400 383 377 380 391 401 425 446 480 478 460 447 426 407 383 338 313 274 223 195 199 227 259 284 305 325 338 358 380 404 417 441 441 441 438 418 383 341 313 277 295 315 322 330 351 383 408 453 462 465 465 455 455 473 482 491 499 506 506 514 521 521 521
464: 329 329 346 349 350 350 350 350 350 375 432 463 480 480 480 479 452 425 383 341 312 317 339 340 356 398 426 472 530 567 589 590 573 572 570 560 549 530 509 487 466 441 431 425 412 385 361 346 345 357 373 386 402 435 458 449 436 413 392 361 317 293 262 228 204 204 221 245 267 288 309 329 350 375 432 463 480 480 480 479 452 425 383 341 312 317 339 340 356 376 383 407 445 461 463 463 443 443 443 451 464 465 465 465 465 466 476 476
472: 316 316 336 336 342 342 352 352 352 386 435 496 521 521 521 505 484 450 430 381 346 346 351 361 369 404 425 470 521 551 553 552 548 542 537 535 517 498 476 454 432 409 408 411 411 385 345 318 310 326 339 356 360 390 421 432 425 395 358 332 295 271 256 240 212 212 232 232 259 280 310 331 352 386 435 496 521 521 521 505 484 450 430 381 346 346 351 361 369 382 382 405 436 445 445 445 440 436 430 430 430 433 433 433 433 433 433 437
480: 290 294 313 324 324 334 353 361 361 399 438 487 549 549 549 528 502 488 461 434 392 392 384 384 384 408 433 484 525 527 524 514 513 503 503 503 501 481 444 414 392 391 391 399 399 381 347 313 294 292 307 323 336 354 386 407 416 380 334 304 265 247 240 223 207 211 230 241 241 272 312 340 361 399 438 487 549 549 549 528 502 488 461 434 392 392 384 384 384 386 390 420 441 441 438 427 427 416 416 416 416 416 399 390 390 390 391 399
488: 286 286 296 313 338 353 368 368 368 398 439 495 548 549 549 539 517 490 480 445 427 403 390 390 383 404 432 480 504 505 505 503 492 492 487 487 486 484 449 424 396 395 402 403 403 383 338 311 283 299 299 307 327 381 407 423 425 398 358 315 260 238 237 221 204 204 214 230 276 291 327 347 368 398 439 495 548 549 549 539 517 490 480 445 427 403 390 390 383 383 389 417 441 441 441 439 428 428 422 422 422 421 405 403 395 395 402 403
496: 277 277 290 306 337 359 367 374 382 410 452 510 557 557 557 556 533 504 488 476 451 433 402 387 379 401 441 460 469 469 476 476 476 476 476 476 476 476 471 448 412 412 412 412 410 385 345 305 278 293 295 310 330 386 429 440 438 413 376 320 261 234 220 212 196 196 209 245 295 317 325 353 382 410 452 510 557 557 557 556 533 504 488 476 451 433 402 387 379 380 398 417 426 426 433 433 433 433 433 433 433 433 428 426 412 412 412 412
504: 287 287 294 303 330 341 348 374 379 412 459 504 553 553 553 553 543 513 494 490 472 447 410 384 376 397 424 431 435 435 440 459 459 459 459 461 467 467 460 441 411 411 411 401 385 359 321 281 261 269 285 303 325 392 420 446 444 414 370 320 267 245 236 221 206 206 234 262 309 320 328 353 379 412 459 504 553 553 553 553 543 513 494 490 472 447 410 384 376 376 402 410 414 414 419 438 438 438 438 439 445 445 439 419 411 411 411 401
512: 288 293 311 318 327 328 342 356 385 417 464 509 540 551 551 551 551 528 516 491 480 443 421 394 381 381 390 405 406 406 417 443 456 456 470 470 479 464 438 411 399 399 394 373 362 330 284 251 232 248 267 301 332 382 405 435 444 414 368 320 282 265 253 237 215 233 271 298 327 328 342 356 385 417 464 509 540 551 551 551 551 528 516 491 480 443 421 394 381 381 390 405 406 406 417 443 456 456 470 470 479 464 438 411 399 399 394 373
520: 285 285 292 292 298 314 321 342 373 402 441 480 521 521 522 522 522 521 501 469 447 412 384 377 377 382 391 393 401 414 419 452 495 495 495 499 499 499 459 439 416 360 358 339 320 288 249 223 220 236 256 293 315 379 403 428 430 429 394 346 307 290 278 265 261 262 290 310 335 351 358 379 373 402 441 480 521 521 522 522 522 521 501 469 447 412 384 377 377 382 391 393 401 414 419 452 495 495 495 499 499 499 459 439 416 360 358 339
528: 268 270 270 270 270 285 314 336 372 394 405 453 487 492 492 497 498 498 473 452 428 386 358 358 358 375 394 399 411 429 435 479 537 537 537 537 537 529 493 464 448 382 331 305 293 254 228 218 218 234 251 270 287 352 393 398 400 422 419 380 337 317 305 304 302 305 305 325 345 359 388 373 372 394 405 453 487 492 492 497 498 498 473 452 428 386 358 358 358 375 394 399 411 429 435 479 537 537 537 537 537 529 493 464 448 382 331 305
536: 251 251 251 251 262 271 292 331 360 371 393 414 442 453 468 468 476 476 462 424 399 353 347 347 347 352 396 427 435 448 477 521 572 572 572 572 572 559 542 501 478 420 349 283 264 232 225 225 223 239 256 272 289 355 347 357 362 390 404 398 366 348 342 341 341 342 343 346 372 380 366 368 360 371 393 414 442 453 468 468 476 476 462 424 399 353 347 347 347 352 396 427 435 448 477 521 572 572 572 572 572 559 542 501 478 420 349 283
544: 220 223 241 241 241 251 274 310 332 355 364 381 408 430 438 446 446 446 437 408 363 350 350 350 350 350 383 407 444 481 504 541 591 595 595 595 595 595 583 561 524 443 375 306 251 251 237 232 232 248 265 281 298 300 309 317 331 360 383 397 399 391 385 381 375 376 389 389 388 364 348 347 332 355 364 381 408 430 438 446 446 446 437 408 363 350 350 350 350 350 383 407 444 481 504 541 591 595 595 595 595 595 583 561 524 443 375 306
552: 244 244 251 251 251 257 268 296 319 338 354 376 376 376 383 388 388 388 381 357 349 331 325 325 325 326 367 392 440 493 528 563 620 620 620 620 620 587 571 542 519 437 362 300 262 262 262 262 262 278 295 311 300 313 323 337 330 361 387 410 430 443 440 434 432 432 437 431 402 370 342 333 319 338 354 376 376 376 383 388 388 388 381 357 349 331 325 325 325 326 367 392 440 493 528 563 620 620 620 620 620 587 571 542 519 437 362 300
560: 270 270 277 277 277 277 277 293 322 335 361 361 361 357 357 357 357 357 336 324 317 307 307 307 307 307 340 377 424 476 542 596 636 638 638 638 638 606 543 527 498 437 361 312 277 277 281 281 281 297 314 299 276 290 311 311 312 351 385 412 438 470 491 495 495 494 487 461 426 389 352 330 322 335 361 361 361 357 357 357 357 357 336 324 317 307 307 307 307 307 340 377 424 476 542 596 636 638 638 638 638 606 543 527 498 437 361 312
568: 302 303 303 303 302 302 302 309 325 345 345 342 322 322 322 322 322 314 304 304 296 290 284 284 284 284 323 365 416 475 534 605 652 652 652 652 652 612 562 500 477 409 356 326 294 294 303 312 312 328 305 280 251 265 276 316 317 355 392 427 455 495 531 554 560 551 525 489 451 414 377 347 325 345 345 342 322 322 322 322 322 314 304 304 296 290 284 284 284 284 323 365 416 475 534 605 652 652 652 652 652 612 562 500 477 409 356 326
576: 351 351 345 329 323 323 323 331 340 340 325 304 298 298 293 293 293 293 284 280 280 272 272 266 246 267 314 346 393 451 523 595 653 660 660 660 660 625 570 514 445 396 361 327 307 307 310 326 326 322 291 273 241 241 254 300 333 372 409 446 483 525 564 596 609 593 559 517 475 436 397 368 340 340 325 304 298 298 293 293 293 293 284 280 280 272 272 266 246 267 314 346 393 451 523 595 653 660 660 660 660 625 570 514 445 396 361 327
584: 366 366 365 361 359 359 359 367 367 364 345 330 314 291 288 288 288 288 288 288 288 274 274 257 231 231 278 305 349 414 479 558 609 609 609 609 609 577 529 466 426 385 344 317 300 300 303 311 311 308 305 284 275 275 292 332 354 392 430 467 504 542 579 605 613 604 578 542 505 469 433 403 369 364 345 330 314 291 288 288 288 288 288 288 288 274 274 257 231 231 278 305 349 414 479 558 609 609 609 609 609 577 529 466 426 385 344 317
592: 378 378 378 378 377 377 383 395 395 395 349 333 312 295 293 293 292 291 291 291 291 280 274 243 226 226 235 272 323 381 453 511 556 556 556 556 554 518 470 445 417 369 336 309 295 295 293 297 301 302 295 292 290 293 320 348 365 410 448 484 521 554 579 591 595 593 580 555 523 489 458 431 397 392 349 333 312 295 293 293 292 291 291 291 291 280 274 243 226 226 235 272 323 381 453 511 556 556 556 556 554 518 470 445 417 369 336 309
600: 384 384 384 384 384 399 411 411 414 408 378 333 301 301 294 290 289 289 289 289 289 289 263 246 222 222 224 253 297 362 406 451 491 494 494 494 494 474 454 436 408 367 324 287 268 268 272 296 303 310 304 299 309 321 339 354 368 414 451 488 525 550 560 563 565 565 562 554 533 510 483 448 416 407 378 333 301 301 294 290 289 289 289 289 289 289 263 246 222 222 224 253 297 362 406 451 491 494 494 494 494 474 454 436 408 367 324 287
608: 376 376 376 379 403 422 427 432 432 428 390 353 302 302 302 296 296 296 297 304 304 287 263 239 229 229 230 252 287 310 348 387 437 450 450 450 450 450 450 437 411 375 325 280 250 249 256 282 302 314 316 318 334 342 344 367 375 413 450 488 522 525 523 521 522 522 523 526 532 527 498 465 431 423 390 353 302 302 302 296 296 296 297 304 304 287 263 239 229 229 230 252 287 310 348 387 437 450 450 450 450 450 450 437 411 375 325 280
616: 360 360 361 367 380 399 410 410 410 404 374 330 325 304 303 297 297 302 316 316 316 296 268 248 238 238 238 246 276 295 320 359 386 396 396 396 400 416 424 424 421 383 340 288 265 265 271 291 310 333 343 340 350 350 360 374 387 424 461 493 498 483 469 467 468 469 472 481 493 504 482 447 412 403 374 330 325 304 303 297 297 302 316 316 316 296 268 248 238 238 238 246 276 295 320 359 386 396 396 396 400 416 424 424 421 383 340 288
624: 330 330 340 363 373 384 384 384 384 382 342 342 342 341 309 309 309 323 323 323 320 293 280 263 232 232 232 232 252 281 297 324 344 344 344 344 353 376 413 413 413 387 339 296 267 267 286 303 319 350 369 354 347 342 362 383 389 426 463 463 458 432 406 403 404 405 415 434 446 456 452 421 386 380 342 342 342 341 309 309 309 323 323 323 320 293 280 263 232 232 232 232 252 281 297 324 344 344 344 344 353 376 413 413 413 387 339 296
632: 299 299 312 335 352 356 356 356 356 354 354 361 361 361 339 333 333 333 333 333 323 303 269 249 220 219 219 219 219 251 281 296 306 306 306 316 324 365 391 403 403 376 345 317 281 283 304 327 349 381 384 371 354 371 390 395 408 445 439 422 411 383 361 345 337 338 349 370 386 392 392 388 358 356 354 361 361 361 339 333 333 333 333 333 323 303 269 249 220 219 219 219 219 251 281 296 306 306 306 316 324 365 391 403 403 376 345 317
640: 272 272 272 284 314 318 318 318 331 349 373 390 391 391 366 362 345 345 344 343 343 306 262 241 208 203 203 203 203 225 248 270 279 279 279 281 301 334 353 372 377 377 352 324 311 311 321 352 385 382 380 378 376 379 401 413 411 413 414 401 379 351 334 308 277 275 279 289 315 322 322 323 333 350 373 390 391 391 366 362 345 345 344 343 343 306 262 241 208 203 203 203 203 225 248 270 279 279 279 281 301 334 353 372 377 377 352 324
648: 256 256 256 274 290 307 307 316 334 342 364 373 387 387 369 357 357 338 321 320 320 301 257 233 197 171 171 171 171 192 233 250 292 292 292 293 301 329 343 355 355 347 321 321 321 329 345 373 395 392 390 390 390 413 421 423 423 416 406 386 374 345 325 293 256 256 256 274 290 307 307 316 334 342 364 373 387 387 369 357 357 338 321 320 320 301 257 233 197 171 171 171 171 192 233 250 292 292 292 293 301 329 343 355 355 355 348 337
656: 227 227 243 252 276 287 312 317 336 343 343 359 367 367 361 361 361 354 316 316 314 288 247 222 184 163 157 153 153 161 203 257 300 300 300 300 306 318 344 347 349 349 336 332 332 337 351 374 388 390 406 408 423 442 447 452 452 428 385 378 356 337 304 273 227 227 243 252 276 287 312 317 336 343 343 359 367 367 361 361 361 354 316 316 314 288 247 222 184 163 157 153 153 162 203 257 300 300 300 300 306 318 344 344 345 345 345 345
664: 211 211 212 244 260 278 300 310 327 335 339 339 344 344 344 344 353 353 336 298 297 263 243 222 182 163 146 142 142 142 213 254 299 302 302 307 326 339 339 348 348 348 348 342 342 342 354 375 404 402 404 420 442 454 475 483 483 476 423 356 342 316 296 263 211 211 212 244 260 278 300 310 327 335 339 339 344 344 344 344 353 353 336 298 297 263 243 222 182 163 146 142 142 142 213 254 299 302 302 307 326 339 339 339 339 339 339 339
672: 203 203 203 223 262 291 306 320 323 334 334 334 334 334 343 352 352 352 339 307 261 240 222 193 179 154 145 136 136 147 211 262 299 308 308 313 337 342 349 355 355 355 355 355 335 335 351 383 416 419 420 429 452 480 494 508 508 504 444 375 310 297 271 241 203 203 203 223 262 291 306 320 323 334 334 334 334 334 343 352 352 352 339 307 261 240 222 193 179 154 145 136 136 147 211 262 299 308 308 313 337 342 349 349 349 349 349 349
680: 198 198 198 208 245 281 291 310 330 330 334 334 322 321 321 321 321 321 313 275 237 229 209 187 186 170 164 150 147 147 212 259 288 292 294 310 324 354 364 369 369 374 374 374 369 369 369 403 421 446 451 470 495 495 504 511 525 503 451 384 322 278 258 225 198 198 198 208 245 281 291 310 330 330 334 334 322 321 321 321 321 321 313 275 237 229 209 187 186 170 164 150 147 147 212 259 288 292 294 310 324 354 364 369 369 369 369 369
688: 181 181 181 194 237 268 285 305 338 338 338 326 307 304 304 301 301 287 276 245 201 200 200 198 198 192 178 176 172 172 204 247 277 280 296 303 325 356 383 389 389 403 407 407 399 398 398 398 425 447 471 504 522 522 522 522 527 512 445 391 323 285 234 214 181 181 181 194 237 268 285 305 338 338 338 326 307 304 304 301 301 287 276 245 201 200 200 198 198 192 178 176 172 172 204 247 277 280 296 303 325 356 383 389 389 395 397 397
696: 164 164 164 196 230 252 270 302 328 328 328 318 292 291 287 278 278 263 225 203 166 157 157 157 164 164 168 171 173 194 236 249 272 281 291 291 300 343 390 417 417 430 434 434 431 431 431 431 435 470 495 523 539 539 539 539 539 508 453 383 313 266 220 182 164 164 164 196 230 252 270 302 328 328 328 318 292 291 287 278 278 263 225 203 166 157 157 157 164 164 168 171 173 194 236 249 272 281 291 291 300 343 390 417 417 430 434 434
704: 134 134 150 185 234 256 269 293 332 332 332 326 292 281 281 272 266 227 177 140 116 116 128 148 153 161 183 183 197 225 253 273 280 282 298 298 298 343 383 423 450 460 460 460 460 460 460 460 460 489 505 540 561 561 561 561 556 506 448 385 311 253 208 165 134 134 150 185 234 256 269 293 332 332 332 326 292 281 281 272 266 227 177 140 116 116 128 148 153 161 183 183 197 225 253 273 280 282 298 298 298 343 383 423 450 460 460 460
712: 104 134 162 205 240 278 283 314 362 362 360 333 299 292 290 290 261 256 212 182 144 144 166 166 180 196 208 208 208 250 277 291 301 305 327 327 333 380 426 446 468 468 468 468 468 468 468 468 486 486 486 505 530 530 524 520 506 466 425 357 291 237 176 139 104 134 162 205 240 278 283 314 362 362 360 333 299 292 290 290 261 256 212 182 144 144 166 166 180 196 208 208 208 250 277 291 301 305 327 327 333 380 426 446 468 468 468 468
720: 92 112 187 215 257 274 306 348 380 380 364 336 323 323 310 291 258 254 254 220 190 190 190 196 218 226 226 226 226 257 284 302 305 316 340 348 370 419 453 468 469 469 469 469 469 469 469 485 496 496 472 472 482 482 482 482 466 422 392 329 262 207 152 115 92 112 187 215 257 274 306 348 380 380 364 336 323 323 310 291 258 254 254 220 190 190 190 196 218 226 226 226 226 257 284 302 305 316 340 348 370 419 453 468 469 469 469 469
728: 72 96 161 240 275 303 344 360 391 391 384 353 333 326 320 303 277 266 266 266 234 234 234 234 244 246 250 250 250 279 310 327 338 341 352 376 406 447 462 463 471 471 471 471 471 471 471 490 507 507 492 453 453 453 446 418 400 363 324 290 238 184 129 102 72 96 161 240 275 303 344 360 391 391 384 353 333 326 320 303 277 266 266 266 234 234 234 234 244 246 250 250 250 279 310 327 338 341 352 376 406 447 462 463 471 471 471 471
736: 66 80 149 234 306 341 366 389 398 398 397 370 329 316 316 306 282 282 282 282 282 282 282 282 282 282 282 282 282 291 321 345 356 359 377 394 426 448 456 464 464 466 466 466 466 466 466 483 503 503 499 452 420 393 379 357 350 317 272 230 202 154 120 86 66 80 149 234 306 341 366 389 398 398 397 370 329 316 316 306 282 282 282 282 282 282 282 282 282 282 282 282 282 291 321 345 356 359 377 394 426 448 456 464 464 466 466 466
744: 72 107 174 265 335 357 387 403 403 403 395 361 319 319 319 318 316 316 316 316 315 315 314 314 310 310 310 310 310 310 313 331 331 359 369 394 405 422 431 439 460 460 460 460 460 453 453 453 480 480 471 418 353 341 321 306 288 274 227 191 166 166 134 107 72 107 174 265 335 357 387 403 403 403 395 361 319 319 319 318 316 316 316 316 315 315 314 314 310 310 310 310 310 310 313 331 331 359 369 394 405 422 431 439 460 460 460 460
752: 88 132 213 291 354 383 396 414 416 416 403 351 313 313 313 313 313 313 313 313 313 313 313 313 298 298 298 298 298 298 298 312 315 351 380 395 397 397 410 435 451 451 451 438 428 425 425 425 446 446 425 369 295 279 271 249 239 221 193 160 140 140 140 117 88 132 213 291 354 383 396 414 416 416 403 351 313 313 313 313 313 313 313 313 313 313 313 313 298 298 298 298 298 298 298 312 315 351 380 395 397 397 410 435 451 451 451 438
760: 110 162 245 299 372 400 425 436 437 437 404 357 313 313 313 326 343 343 343 339 318 314 314 313 304 304 304 304 304 304 304 306 307 345 366 395 395 396 396 402 425 425 425 399 384 384 384 384 403 403 381 317 244 227 224 208 194 170 151 146 122 122 122 122 110 162 245 299 372 400 425 436 437 437 404 357 313 313 313 326 343 343 343 339 318 314 314 313 304 304 304 304 304 304 304 306 307 345 366 395 395 396 396 402 425 425 425 399
768: 109 168 256 330 391 421 439 448 458 458 421 378 330 330 330 330 363 363 363 356 319 319 311 311 311 311 311 311 311 311 311 311 311 341 364 388 397 397 397 397 412 412 412 378 350 350 350 350 358 358 318 268 216 202 193 179 157 138 120 109 109 109 109 109 109 168 256 330 391 421 439 448 458 458 421 378 330 330 330 330 363 363 363 356 319 319 311 311 311 311 311 311 311 311 311 311 311 341 364 388 397 397 397 397 412 412 412 378
776: 152 187 267 337 409 421 429 444 444 444 414 372 343 340 340 340 352 383 383 383 352 337 334 334 334 334 334 334 334 334 334 334 334 334 366 380 403 419 419 419 419 419 414 364 340 340 340 340 340 244 244 228 213 205 204 182 163 132 115 112 112 112 112 112 152 187 267 337 409 421 429 444 444 444 414 372 343 340 340 340 352 383 383 383 352 337 334 334 334 334 334 334 334 334 334 334 334 334 366 380 403 419 419 419 419 419 414 364
784: 225 253 267 348 415 435 441 441 441 429 414 373 346 346 346 346 346 369 398 398 369 363 363 353 349 343 343 343 343 343 343 342 340 340 363 377 396 420 431 431 431 428 389 353 333 333 333 333 333 246 243 222 205 187 177 166 149 128 120 116 116 116 116 165 225 253 267 348 415 435 441 441 441 429 414 373 346 346 346 346 346 369 398 398 369 363 363 353 349 343 343 343 343 343 343 342 340 340 363 377 396 420 431 431 431 428 389 353
792: 286 307 334 348 422 435 438 438 438 418 395 374 340 340 340 340 340 363 381 407 400 400 386 368 361 355 355 355 355 355 355 336 327 327 347 386 403 434 434 434 434 406 375 358 344 344 329 323 306 284 250 226 195 159 147 146 137 109 102 102 102 102 150 207 286 307 334 348 422 435 438 438 438 418 395 374 340 340 340 340 340 363 381 407 400 400 386 368 361 355 355 355 355 355 355 336 327 327 347 386 403 434 434 434 434 406 375 358
800: 333 367 387 394 413 423 423 423 423 407 391 368 347 347 347 347 347 347 362 390 404 404 404 403 377 377 377 377 377 359 342 321 300 300 341 385 423 431 431 431 431 400 376 353 342 315 302 290 290 258 233 211 186 150 121 121 112 98 97 97 97 124 195 270 333 367 387 394 413 423 423 423 423 407 391 368 347 347 347 347 347 347 362 390 404 404 404 403 377 377 377 377 377 359 342 321 300 300 341 385 423 431 431 431 431 400 376 353
```

### Ground tiles of the play area

One entry per square, whose south-west corner is the given x and y: the tile number from section 7, then a letter for how the tile is turned, or `-` for a hole. With s running east and t north across the square (0 to 1), sample the tile at u, v (0 to 1, v down the image):

`a` u=s, v=1-t; `b` u=1-t, v=1-s; `c` u=1-s, v=1-t; `d` u=t, v=1-s; `e` u=s, v=t; `f` u=1-t, v=s; `g` u=1-s, v=t; `h` u=t, v=s.

```
y\x -704 -696 -688 -680 -672 -664 -656 -648 -640 -632 -624 -616 -608 -600 -592 -584 -576 -568 -560 -552 -544 -536 -528 -520 -512 -504 -496 -488 -480 -472 -464 -456 -448 -440 -432 -424 -416 -408 -400 -392 -384 -376 -368 -360 -352 -344 -336 -328 -320 -312 -304 -296 -288 -280 -272 -264 -256 -248 -240 -232 -224 -216 -208 -200 -192 -184 -176 -168 -160 -152 -144 -136 -128 -120 -112 -104 -96 -88 -80 -72 -64 -56 -48 -40 -32 -24 -16 -8 0 8 16 24 32 40 48 56 64 72 80 88 96 104 112 120 128 136 144 152
-104: 53c 54b 54g 15b 46e 6f 53d 52f 52d 53f 50e 15b 46e 2b 4c 1c 4b 0d 0a 46d 15a 6b 1c 3g 46b 46a 0f 0a 46d 46e 4b 4g 2a 46d 6a 6a 15a 51b 54a 51a 54a 54d 52b 50f 51c 49f 19a 20a 19b 18a 13b 46e 3c 4f 4e 4d 0c 0c 3e 4a 6f 54c 54g 15b 6a 15a 52g 15b 46e 46b 46a 1e 46b 46a 46d 46e 1c 4b 46b 46a 46d 6a 46e 2c 1d 0f 6f 6b 1g 46d 46e 46b 15e 50e 52b 52a 15b 6a 6a 6a 15a 54e 53c 52b 51f 50f 54b 53d
-96: 53f 53a 53g 6b 46b 15e 50f 50e 15b 15a 15b 46e 1c 4e 46b 6e 46a 2g 4e 2b 6f 6b 0e 4g 46d 46e 3d 2g 46b 6e 6e 6e 6e 6e 6e 46a 46d 6a 6a 6a 6a 6a 6a 6a 15a 10b 8a 19f 20c 47b 10g 46a 46b 6e 6e 46a 46b 46a 2c 1g 6f 54g 52a 6b 3c 46d 6a 46e 0d 46d 46e 2a 46d 46e 46b 6e 6e 6e 15e 15d 6e 46a 46b 46a 4e 2a 46d 46e 4f 3c 46b 15e 54c 52d 54d 50d 15d 6e 6e 46a 46d 6a 6a 6a 6a 6a 6a 6a
-88: 54f 50g 54e 6b 6f 53d 15b 15a 6b 46d 46e 2c 46b 46a 46d 6a 46e 3g 2g 4f 46d 46e 0a 3g 0e 3d 17b 17a 46d 10a 25a 51e 52a 25b 25a 15d 46a 2a 17b 17a 2b 2b 0e 0g 6f 10d 8e 47b 47a 47d 25a 6b 6f 53f 15b 46e 46d 46e 3a 0f 6f 52c 50b 6b 2a 2b 0g 3b 46b 46a 4f 3a 46b 6e 15e 53b 50c 52b 51d 52b 52f 15d 15e 6b 4f 2c 2e 4c 4b 3d 46d 6a 15a 51b 52a 50c 54a 54f 50e 15d 46a 0e 4f 4f 1e 3f 2d 0g
-80: 50f 52f 50b 15d 15e 15b 46e 46d 46e 3g 0a 0d 46d 46e 2f 46b 6e 6e 46a 0b 3d 3a 1g 0e 17b 5e 8e 8d 5e 8e 49b 51f 50e 49f 47d 25a 10d 5e 8e 8d 17a 3b 0a 46b 15e 49f 19a 47d 47e 18b 49b 15d 15e 53b 15d 6e 6e 46a 0c 46b 15e 54b 15b 46e 0f 2c 3d 4e 46d 46e 46b 46a 6f 50d 52f 53b 52g 50f 54c 50g 51a 53a 51f 15d 46a 2c 2b 2g 4f 46b 6e 46a 46d 6a 15a 50c 51d 52f 53c 50a 15d 46a 1e 4d 0b 0g 3f 46b
-72: 51g 51d 52d 51e 53b 6b 46b 46a 46b 46a 2f 2d 46b 6e 6e 15e 53g 15b 46e 3d 4g 2a 0e 17b 8e 19f 18f 20c 19f 19f 47d 49e 25a 25d 47a 47d 47e 20d 20f 20g 8d 5e 5e 13e 49e 47e 18c 20e 20d 18g 47d 49e 49e 25a 53d 25b 49e 23f 46b 15e 51a 50a 15d 6e 46a 2e 1g 2f 4g 0c 46d 46e 6f 54a 50a 50a 51c 54d 51e 51a 51a 54a 53a 50a 15d 46a 3f 4e 1a 46d 15a 15d 46a 3g 46d 6a 15a 53a 51f 54f 53g 15d 46a 2a 0a 2d 46b 15e
-64: 54f 51a 53e 54b 50b 6b 46d 46e 46d 46e 46b 6e 15e 51f 53b 50f 54a 15d 46a 3a 3f 3b 17b 8e 19e 20e 20c 18e 20d 19b 20e 18c 47d 25a 49f 19e 19b 47b 47a 18f 19a 20g 18d 18f 19f 19g 20b 18d 18f 20b 20a 18c 19g 49b 15b 13f 18f 13d 15e 53c 53e 50d 50e 15b 46e 4a 3e 46b 46a 3e 46b 6e 15e 51a 50c 53d 51e 53e 52f 52d 51d 51d 52e 53g 53g 15d 46a 3b 1d 3d 6f 50d 6b 46b 46a 3d 46d 15a 50f 51f 54e 53f 15d 6e 6e 6e 15e 54e
-56: 50f 51b 52c 52g 50g 15d 46a 0c 46b 46a 6f 50a 50c 52c 52d 52f 54c 54f 15d 46a 0a 2g 5f 18g 19d 19e 19f 20e 20b 19d 20d 19g 20g 49b 25d 47a 18g 49b 25d 47a 20e 47b 47a 20a 20d 18c 20d 19d 47b 47a 20b 18c 47b 25e 10d 8e 47b 25e 54a 54d 51a 50a 50a 6b 46b 46a 3e 6f 6b 0b 6f 51b 51d 50a 51e 51a 54c 50g 53e 52b 50g 52a 51d 51c 53f 50c 15d 46a 1b 0a 46d 15a 6b 46d 46e 0b 3b 46d 15a 52a 52d 53e 54e 52d 53c 50b 52a 51a
-48: 54e 50b 50d 52a 15b 6a 46e 4c 46d 46e 6f 51e 50d 54a 51g 54a 54b 54f 25b 13g 5e 5e 8e 18b 19c 18a 20b 20a 18f 18b 18d 20f 8b 23e 15a 25d 49a 25e 53b 49f 47b 25e 25d 49a 49a 49a 49a 49a 25e 49f 20e 20a 47d 25a 10b 5a 23e 6a 6a 15a 51a 51f 15b 46e 6f 6b 1a 46d 46e 2d 6f 51g 51d 50a 54d 50f 53e 52g 53f 54d 52c 50a 50d 52c 53f 54e 15b 46e 2c 3c 3g 6f 6b 1f 3e 46b 46a 0f 46d 6a 6a 6a 6a 15a 15b 6a 15a 15b
-40: 15b 15a 15b 6a 46e 2a 4c 2e 46b 6e 15e 54d 15b 6a 15a 51e 52f 54b 25d 47a 18a 18f 20d 19f 18a 19e 19b 18a 19e 18c 19g 20f 5b 3g 6f 51e 54f 52a 50c 25d 25e 52a 50g 53a 53g 51a 15b 15a 15b 23g 8a 8b 5a 23e 46e 2e 3e 1b 3d 6f 15b 15a 15d 46a 46d 46e 2d 1d 0d 1g 6f 53d 54a 51f 51d 54a 53e 52g 52c 52d 50a 52d 52b 54f 53e 51g 6b 0a 3f 2c 0d 6f 15d 46a 3b 46d 46e 4f 4f 3g 4a 4e 0c 46d 46e 0f 46d 46e
-32: 46e 46d 46e 0f 3f 0c 2a 46b 15e 53b 53g 54g 6b 4e 6f 53e 54g 51c 50d 49f 19b 20d 18f 20e 18e 18e 8b 5a 5a 5a 13a 13c 17e 4g 46d 6a 6a 6a 15a 52b 25b 10c 6a 15a 52e 52b 6b 46d 46e 1a 17d 17e 2b 0g 3a 0a 46b 46a 2g 46d 46e 46d 6a 46e 4g 4b 0c 1d 2d 3f 6f 52c 53d 50d 51b 54g 51e 52c 53b 50a 52c 50d 53b 50a 51a 51a 15d 46a 1c 4e 4g 46d 15a 15d 6e 46a 3b 2b 4e 2g 4f 1e 2e 0b 3a 1e 2e 4e
-24: 46a 1b 3c 1d 0c 0c 4a 46d 15a 50a 54a 53d 6b 0c 46d 15a 54b 54c 54f 25d 47a 18f 18e 20f 18f 20d 5b 1d 0b 0g 46d 46e 3c 0a 1a 1c 4b 3b 6f 53f 10b 17e 1c 6f 51d 51e 15d 6e 46a 2f 1g 1c 4a 2b - - - - 2a 3f 4e 3a 2b 3g 0g 3c 4e 0d 2a 2a 6f 53a 50d 50b 50d 54b 50g 50g 50g 50a 52b 53b 50c 52f 50c 15b 6a 46e 4a 0c 0d 3b 46d 6a 6a 46e 3c 3d 1e 0d 0g 0f 3f 0d 46b 46a 0b 46b
-16: 46e 0a 0d 0c 4a 2d 46b 46a 46d 15a 50b 15b 46e 46b 46a 46d 15a 15b 15a 50e 49f 20f 19d 18d 19g 20d 5b 0c 3f 1f 2e 1e 2c 3d 1b 0e 0g 1f 46d 6a 46e 46b 6e 15e 52d 54c 53g 15b 46e 3g 0c 1a 46b 6e - - - - 1a 0b 0e 2g 4f 4e 4f 3d 4c 46b 46a 0f 6f 54c 50e 54c 52b 50e 51c 54c 54b 50g 54e 15b 6a 6a 6a 46e 0g 4b 1e 1f 46b 46a 1f 3f 2b 2b 0a 2b 3d 0g 2g 1g 3g 4e 46d 46e 0e 6f
-8: 46a 0d 2b 3e 46b 46a 46d 46e 2c 6f 53e 15d 46a 46d 46e 3g 6f 15d 15e 52b 25d 47a 20d 8b 5a 5a 17e 1e 0a 46b 6e 6e 6e 6e 6e 6e 6e 6e 46a 46b 46a 6f 53b 54c 52d 53c 51d 6b 0g 46b 46a 2d 46d 15a - - - - 2a 3d 0d 0d 4a 1d 46b 46a 1e 46d 46e 46b 15e 52a 50b 52c 54a 51c 15b 15a 53f 15b 6a 46e 4f 3b 3g 0e 46b 46a 4d 4f 46d 46e 4e 46b 6e 46a 3e 0d 4g 0e 4e 4f 4a 1g 3d 1g 0d 46d
0: 46e 3c 1b 3g 46d 46e 2b 3a 1f 6f 50b 51e 15d 6e 6e 46a 6f 50e 53e 52g 50e 10b 5a 17e 0c 0g 4d 46b 46a 6f 50a 50g 51e 52f 52c 25b 49e 25a 15d 15e 6b 46d 15a 52e 15b 6a 6a 46e 2c 46d 46e 46b 6e 15e - - - - 0g 0d 3c 2d 3d 0g 46d 46e 0c 46b 46a 46d 15a 53f 15b 15a 53b 53b 6b 46d 15a 6b 3d 0g 3d 4a 1g 3g 46d 46e 0a 46b 46a 46b 46a 6f 50b 6b 3g 46b 6e 6e 6e 6e 6e 6e 46a 1c 3c 1e
8: 46b 46a 0f 0b 3a 2c 0b 3f 2g 6f 54g 54d 54a 54a 50c 15d 15e 53d 52b 54d 54g 6b 0e 2d 1d 1e 0d 6f 15d 15e 53c 53c 52e 53g 15b 23g 8a 47d 49e 25a 15d 6e 15e 15b 46e 77f 75e 73e 74e 76e 77b 46d 6a 15a - - - - 3d 1a 0d 46b 46a 4a 3g 4f 4f 6f 15d 46a 6f 51e 15d 15e 51f 15b 46e 0f 46d 46e 2c 4c 46b 46a 46b 46a 1f 2a 0d 6f 15d 15e 15d 15e 54g 15d 6e 15e 51f 52e 50e 50c 53a 53f 15d 46a 1c 46b
16: 46d 46e 2e 2g 1g 46b 46a 2f 46b 15e 51e 51b 52d 53g 52e 53c 51e 51c 51c 51c 52b 6b 3c 1d 3b 2f 46b 15e 52g 52f 50e 53g 50f 15b 46e 46b 10e 47a 18f 49b 50c 53g 51d 6b 77f 78b 78e 73a 73a 79d 78a 76e 77b 46d 46e 77c 77a 0a 77f 77b 46b 15e 6b 46b 6e 46a 1e 46d 6a 46e 46d 15a 52f 54e 15b 46e 46b 46a 1b 1f 0g 3f 46d 46e 6f 6b 3c 0c 3b 6f 52f 52c 50c 52e 53g 50c 50a 53g 53c 53d 50f 50e 54g 51d 50g 6b 1c 46d
24: 0g 2e 1f 4f 1a 46d 46e 4d 46d 6a 6a 6a 15a 53f 51e 51e 51d 50b 15b 6a 6a 46e 46b 46a 4g 46b 15e 54d 50a 54a 54b 53b 15b 46e 2a 6f 54b 49f 18e 49b 52g 53c 15b 46e 73f 79e 77a 46b 46a 77c 75a 78d 75b 3e 77f 74e 75e 77b 77c 77a 46d 6a 46e 46d 6a 46e 1d 3f 4b 2a 2a 46d 6a 6a 46e 46b 15e 15d 6e 6e 6e 46a 4b 3d 46d 46e 0f 2d 46b 15e 52f 53f 52e 50f 52d 50f 15b 6a 6a 15a 53e 54e 52b 50f 54g 15d 46a 4f
32: 2b 3f 2b 1d 0b 3b 1a 1f 46b 46a 46b 46a 46d 6a 6a 6a 6a 6a 46e 3b 3b 1g 46d 46e 1e 6f 53d 50b 54c 52d 50a 51c 6b 3d 2f 46d 15a 25d 49a 25e 54c 50d 6b 77f 84e 77a 46b 15e 15d 6e 46a 75f 76b 4d 75f 81g 82d 74b 3f 4b 3a 3a 3d 1e 1d 4f 2d 0f 4b 46b 46a 0b 3e 3b 4g 6f 52f 52f 51e 51f 15b 46e 4f 46b 46a 2d 3e 3b 46d 15a 51e 50c 50e 51e 50g 52a 6b 4g 4b 46d 15a 50b 51f 51g 52a 51a 6b 46b
40: 2b 0d 1c 3a 0f 2e 0e 1f 46d 46e 46d 46e 0c 0d 3b 4d 2e 3f 0b 2e 0f 2c 0d 1b 2e 6f 54d 54e 52a 51b 53g 51e 6b 0e 4d 46b 15e 53d 51g 53d 51f 51c 6b 74f 73b 3e 46d 6a 6a 15a 6b 74f 78a 74e 78b 81e 78e 77a 1g 1c 4g 1a 1a 2e 0g 3a 4c 2f 1f 46d 46e 0e 4g 2c 2a 6f 52e 50e 15b 6a 46e 0g 1g 46d 46e 0a 2c 2c 4g 6f 50g 53d 54d 50e 53f 51d 6b 2e 3d 46b 15e 52d 51f 53a 53d 53f 6b 46d
48: 0f 0d 2g 0b 4d 0b 4a 4b 1g 2a 0b 0a 0e 2e 0a 1c 2f 3e 0c 1g 1c 1d 0g 4b 0c 6f 51b 53a 54d 52c 50a 50f 6b 3a 4d 46d 6a 6a 6a 6a 15a 15b 46e 73f 74b 1a 4a 4c 1e 46d 46e 76f 79e 75a 76a 78d 78a 77b 4d 1b 3c 3c 3c 0f 2c 4f 0d 0e 0c 4a 1c 1a 0c 2f 0d 46d 6a 6a 46e 1c 1a 4b 2b 0e 1f 2d 1b 3g 2d 6f 54a 51f 52e 54d 50f 51f 6b 3d 3c 46d 15a 52c 54f 50b 52g 53g 6b 2e
56: 6e 46a 3b 46b 46a 46b 46a 3f 3f 3g 2e 4f 4d 3b 3b 2e 3e 2a 3g 0b 1b 3d 0f 2a 1d 46d 15a 52c 51f 54e 50e 51a 6b 1a 0d 46b 46a 4e 4b 0g 6f 6b 77f 84e 77a 1c 3c 1e 46b 46a 77f 84b 77a 71b 71a 77c 78d 74b 4f 4f 4g 4f 2d 1a 3b 0a 1a 3d 1e 1f 0b 1e 1d 2e 2b 0c 0e 3b 1e 4f 4f 0b 4b 1f 4g 46b 6e 46a 4b 6f 50e 52c 50a 50a 50d 54e 6b 3f 1e 46b 15e 51f 53f 52e 51g 52a 6b 0g
64: 53a 15d 46a 46d 46e 6f 6b 2b 4f 3f 2g 1c 2c 2e 2g 3c 46b 46a 3b 4e 3c 4b 1c 1f 4b 2a 6f 53b 50f 50f 50a 54f 15d 6e 46a 6f 6b 1c 0c 3d 46d 46e 76f 75b 1b 3e 1b 4g 46d 46e 76f 73b 70b 68e 69d 70a 77c 84d 73e 74e 74e 77b 3f 0e 3b 0c 4b 1e 0g 3e 3d 46b 46a 46b 6e 6e 46a 2g 4a 0d 3a 3e 4g 3f 3f 46d 6a 46e 1e 46d 15a 50a 50c 51b 53a 51a 15d 6e 6e 15e 53a 51e 53d 51d 51c 15b 46e 3d
72: 53d 15b 46e 1f 2e 46d 46e 46b 46a 2d 0f 1e 3f 2a 2f 46b 15e 6b 1g 0c 0e 3d 2b 0e 4e 2c 46d 15a 53d 52b 51c 50d 50a 15b 46e 46d 46e 0g 3a 2e 1f 3d 73f 74b 2f 0f 0f 4b 0e 1g 73f 73b 67b 72g 72a 67f 77f 79b 78e 76a 79d 78a 77b 46b 46a 2a 0a 0b 4b 2g 3e 46d 46e 6f 51g 15b 46e 3f 4a 0d 3e 4d 46b 6e 46a 2g 46b 46a 1g 4d 6f 54g 50c 50g 54e 53c 52c 53g 54c 54b 54f 51e 52b 54c 54g 15d 46a 4a
80: 50g 6b 3g 2g 46b 46a 3g 46d 46e 0g 0e 1f 0b 4g 3g 6f 51a 15d 6e 6e 6e 6e 6e 46a 0a 3g 3b 46d 6a 15a 51d 54g 53g 6b 3d 3g 4a 1f 1e 0a 3c 77f 79b 74b 2g 0b 0e 4d 4g 3d 73f 73b 71d 68a 68b 70e 73f 78e 77a 0e 77c 79d 75b 46d 46e 0d 3g 4f 1d 1a 2c 2f 1a 46d 6a 46e 1d 0b 46b 46a 2f 3g 46d 6a 46e 1b 6f 6b 1e 1f 6f 51e 54g 50b 52b 50f 50f 50a 54f 51b 52a 54c 53b 51g 51b 50c 6b 2e
88: 15b 46e 46b 46a 46d 46e 2b 4c 2c 0a 2d 2a 0c 3c 0d 6f 53a 25b 49e 49e 25a 53g 52f 6b 2b 0e 2f 3g 3b 46d 15a 15b 6a 46e 0f 4g 0c 1a 0d 4g 2e 74f 79e 83d 77b 0e 0f 77f 73e 77b 75f 79a 77b 70d 71e 77f 84b 77a 3g 1a 3e 76f 79a 77b 1c 4e 3e 0c 4a 2b 2g 2a 0b 0g 4f 0c 2b 46b 15e 15d 46a 46b 46a 0d 46b 46a 46d 46e 0b 3f 6f 54d 52a 52e 53g 53a 51c 54e 53f 53e 51b 51d 52d 53b 52e 51d 6b 3c
96: 46e 2e 46d 46e 2a 1g 2e 0g 1a 46b 6e 46a 2f 17b 5e 13e 49e 47e 20f 18g 47d 25a 54a 15d 46a 1a 2a 0g 46b 46a 46d 46e 3a 2d 1d 4g 2d 1c 1f 1d 3c 75f 75b 73f 79a 77b 77f 79b 82c 79a 83e 79d 78a 76e 75e 78b 75b 2a 0e 3d 3g 77c 79d 73b 2f 4e 4b 1d 2d 0a 1c 0g 1g 1b 1a 46b 6e 15e 50b 51d 6b 46d 46e 1g 46d 46e 3g 1b 2f 2g 46d 15a 50f 50c 52d 54f 51a 50d 51f 54b 51c 50g 15b 15a 50g 54f 6b 0c
104: 2a 3c 2b 46b 46a 0g 0f 1d 0c 6f 15b 46e 4f 5f 18f 18a 20e 47b 47a 18g 20e 49b 51c 52d 6b 1b 1c 4f 46d 46e 46b 46a 3c 4c 3a 4a 3b 3g 4a 77f 74e 83c 77a 77c 79d 78a 78b 82g 78e 73a 77a 77c 76a 76a 73a 76a 77a 4g 2e 1b 46b 46a 73f 73b 1e 3e 0e 0c 0g 0c 2a 3b 4a 4a 0g 6f 50b 52d 51b 54a 15d 6e 6e 6e 6e 46a 2f 2d 1e 4c 3e 6f 53g 51g 53g 50c 50e 50d 52d 54a 54e 53e 15d 15e 50b 53f 15d 46a
112: 46a 1b 0a 46d 46e 2b 1f 2a 3c 6f 6b 46b 46a 5f 18e 19d 18f 49b 25d 47a 19c 47d 25a 52c 15d 6e 46a 0a 2g 46b 15e 6b 0b 2d 4d 4e 0c 1b 77f 78b 78e 77a 2e 77f 79b 79e 74a 75a 77a 4g 1a 2d 4c 3c 2f 4d 0b 1c 0d 1d 6f 6b 77c 83f 73e 73e 77b 0d 4c 3f 2e 0e 1b 2e 4b 46d 15a 50d 51d 53g 54e 52c 50g 53f 51c 15d 6e 6e 46a 1e 0a 46d 15a 53c 15b 6a 6a 6a 6a 15a 51g 52c 54e 52d 53g 15b 6a 46e
120: 46e 1g 3b 1b 0e 2e 2g 46b 6e 15e 15d 15e 6b 5f 19a 20f 18c 47d 25a 49f 19d 20e 49b 52e 50b 53e 15d 43c 29a 46d 6a 46e 4a 3c 0d 3e 4e 77f 78b 79e 77a 0d 4d 75f 78e 77a 2g 0d 4e 3e 4c 0f 46b 6e 23c 23a 46a 4a 0b 0f 46d 46e 4e 77c 76a 75a 84f 73e 77b 3g 4f 3d 1a 2b 3f 3c 6f 52a 54f 52d 53e 54a 53c 52g 52b 50f 53f 51d 6b 2d 2b 3d 46d 6a 46e 2f 46b 6e 46a 46d 15a 54g 53b 51f 54e 6b 2e 4e
128: 0g 46b 6e 46a 46b 46a 0a 46d 15a 54g 50c 15b 46e 17d 5a 8a 19f 19e 49b 25d 49a 49a 25e 52e 52e 50c 50d 31d 29e 0a 0f 46b 46a 2e 3f 2g 77f 84c 78d 76b 0c 4g 77f 84b 77a 3a 4e 2d 46b 6e 23c 5e 13e 25a 49f 47d 13g 17a 0d 4e 1c 0a 2b 4g 3d 2g 77c 78d 78a 77b 4f 1e 4e 3d 0d 4b 6f 51e 52g 52f 54d 51e 50d 51g 52c 52b 53f 15b 46e 3f 2c 0g 0e 46b 46a 3g 46d 6a 46e 3f 46d 6a 6a 6a 15a 6b 0e 4c
136: 2a 46d 6a 46e 6f 15d 46a 1a 46d 6a 6a 46e 0f 1c 2f 5f 19b 47b 25e 54f 52d 25b 49e 25a 51e 51b 15b 46e 3e 4b 4f 6f 15d 6e 46a 77f 79b 75b 77c 83f 74e 77b 74f 74b 3d 1c 0f 2e 6f 25b 47e 47b 49a 25e 25d 49a 47a 8d 17a 46b 6e 46a 2g 2a 0f 2c 4c 77c 78d 78a 77b 2d 2g 1b 1g 1g 6f 52a 51f 51b 53c 52b 54g 54e 50g 53b 51a 6b 4a 0a 0e 3e 1e 6f 6b 1a 2g 46b 46a 0c 1g 3g 46b 46a 46d 46e 3e 4g
144: 46b 6e 6e 6e 15e 15b 46e 0e 4d 46b 46a 1e 0e 4b 3c 5f 18b 47d 49e 25a 52g 25d 49a 25e 54a 53f 6b 4c 0d 2g 2e 6f 15b 6a 46e 73f 82g 73b 2f 77c 73a 84f 79b 73b 0a 2f 0b 46b 15e 49f 47b 25e 54e 15b 6a 15a 10b 8a 8d 13e 25a 15d 46a 2e 0f 4g 4a 1e 77c 79d 79a 77b 3b 4d 2a 0c 6f 53a 50c 54a 51a 53g 51d 52d 51a 50f 15b 46e 3g 3a 1e 3g 4a 6f 15d 46a 3f 46d 46e 3a 1f 4c 46d 46e 0c 0f 46b 46a
152: 6f 51c 52a 51b 53b 6b 46b 46a 4d 46d 46e 1g 2b 1c 46b 10e 49a 49a 49a 25e 54b 51g 25b 25a 53g 15b 46e 2c 1a 46b 46a 46d 46e 1b 77f 79b 78e 77a 0d 2d 0d 77c 78d 75b 3d 4e 46b 15e 54b 25d 25e 50g 15b 46e 0e 46d 46e 5f 18a 18a 49b 51d 15d 6e 46a 4a 4e 1e 3d 77c 79d 79a 77b 0d 1e 46b 15e 53g 50e 53e 51c 51d 52a 53e 51a 53g 6b 46b 46a 1b 4a 4f 46b 15e 51f 15d 46a 2f 1f 1b 2d 2c 0e 4e 46b 46a 46d 46e
160: 46d 6a 6a 6a 6a 46e 46d 46e 46b 46a 3e 2b 46b 6e 15e 50e 25b 25a 50a 25b 25a 50f 49f 49b 54d 6b 4b 1e 46b 15e 6b 2g 0a 77f 78b 79e 77a 17b 23a 6e 6e 46a 75f 73b 0e 0b 6f 54e 15b 15a 51a 15b 46e 2a 4f 0f 0g 17d 13a 47a 49b 54c 51f 15b 46e 2b 3d 2f 3b 2b 77c 79d 74b 46b 46a 6f 15b 6a 15a 51a 52b 51f 50d 54e 50e 15b 46e 46d 46e 0e 3d 3a 46d 6a 15a 15b 46e 3g 0d 3g 3b 2g 1a 4c 46d 46e 0c 4e
168: 1a 0d 1e 3f 3f 1g 1c 4b 46d 46e 2a 2a 46d 6a 6a 6a 23g 10f 51b 49f 49b 50e 10b 23e 6a 46e 3c 0g 6f 15b 46e 4a 77f 84c 75a 77a 46b 13h 47d 49e 25a 6b 76f 76b 2a 0b 46d 6a 46e 46d 6a 46e 2g 0f 70b 70a 2a 0g 6f 49f 49b 51c 50d 6b 2a 3d 3g 46b 46a 0c 1b 73f 74b 46d 46e 46d 46e 4d 46d 6a 15a 52g 54c 15b 6a 46e 0e 1e 1e 4b 3c 3d 3d 0e 46d 46e 1d 4b 2g 3b 46b 46a 2b 1a 2d 46b 6e 6e
176: 46a 3c 1c 46b 6e 6e 6e 6e 46a 3g 4f 2c 4f 1e 3g 0g 3b 46d 15a 25d 25e 15b 46e 1d 2b 4c 0f 3b 46d 46e 2a 3d 75f 76b 77f 77b 6f 25d 47a 19d 49b 6b 76f 75b 3d 4f 2f 3g 4a 1a 2b 2b 2e 70b 68e 68d 71a 0c 6f 25d 25e 51f 51g 15d 46a 3g 2a 46d 46e 1b 2a 77c 84d 76e 76e 77b 1d 1d 3a 4c 46d 6a 6a 46e 0a 4a 4a 0d 2a 2d 0e 2f 3f 2e 4c 1e 0a 3f 2f 0d 6f 15d 46a 46b 6e 15e 53g 51a
184: 46e 0a 46b 15e 50c 54d 51b 51e 15d 46a 0d 3e 0c 1b 3d 0f 2e 2b 6f 51e 15b 46e 2c 1d 3a 3g 2d 3d 2d 46b 6e 46a 76f 73b 77c 77a 6f 25b 47e 47b 25e 6b 75f 75b 46b 6e 46a 46b 46a 4c 1e 0f 0b 71d 69a 72f 67f 46b 15e 52c 51d 52g 52d 15b 46e 3d 3c 0a 3f 46b 6e 46a 77c 75a 79d 78a 77b 1a 4c 1d 1f 2b 0a 3c 4f 2d 1g 0g 0b 4a 1d 2f 2g 2e 4e 3d 1f 3d 0b 46b 15e 15b 46e 6f 52g 15b 6a 6a
192: 2a 46b 15e 53e 54a 50d 51d 54d 54e 6b 1d 1b 1b 2e 0e 1b 1d 0g 46d 15a 6b 0f 46b 46a 0f 2d 1e 4e 2e 46d 6a 46e 74f 75b 46b 46a 23b 47e 47b 25e 52c 6b 73f 73b 46d 6a 46e 46d 46e 2e 3b 4e 4d 4d 71d 67e 70e 6f 51b 51b 52b 51d 54b 15d 6e 46a 2c 2c 1c 46d 15a 15d 6e 46a 77c 78d 75b 3f 4c 3e 1c 1e 4a 2g 3b 1b 2g 2g 46b 6e 46a 4d 2f 1c 0g 46b 46a 0e 46b 15e 51d 15d 6e 15e 15b 46e 46b 6e
200: 3g 6f 54f 53e 53f 51g 50a 52e 54f 6b 4f 2c 1b 0b 4f 0b 3g 1b 4c 6f 15d 6e 15e 6b 3g 1c 0a 4e 0f 1b 77f 74e 84c 77a 6f 15d 13h 47b 25e 50f 15b 46e 77c 84f 77b 4b 1c 4a 2b 0e 0c 2b 1b 46b 6e 6e 6e 15e 50d 51e 53b 51f 52a 51g 54e 15d 46a 1b 2c 2d 46d 15a 15b 46e 4c 73f 74b 1d 46b 46a 3e 4e 2d 4b 46b 6e 46a 3e 46d 6a 46e 46b 6e 6e 46a 46d 46e 1d 6f 52e 50f 51b 15b 6a 46e 46b 15e 54g
208: 3c 6f 50e 54g 51a 51d 52a 51b 51g 6b 1c 3g 4f 3e 3b 1e 0f 0b 0f 6f 53f 53d 54f 6b 1e 2d 77f 73e 75e 74e 78b 79e 77a 46b 15e 54a 25d 25e 50d 52c 15d 6e 46a 77c 83d 73e 73e 73e 77b 1g 2e 46b 6e 15e 53d 53f 50c 54g 53g 52a 53a 45b 42a 42a 42a 45a 6b 4d 2g 3f 0a 46d 46e 0f 4e 73f 73b 4d 46d 46e 2b 1d 1d 2a 46d 6a 46e 46b 46a 0b 0g 46d 6a 6a 46e 1a 46b 6e 15e 53a 51c 50g 6b 46b 6e 15e 51b 51d
216: 3b 6f 53g 54b 53a 53a 52c 52b 52a 6b 2a 0a 46b 6e 46a 0a 2g 3g 1g 46d 6a 6a 6a 46e 3b 77f 79b 80f 81b 80g 79e 77a 0a 46d 6a 6a 15a 52a 52c 53f 52f 50d 15d 46a 77c 73a 73a 79d 78a 74e 77b 6f 54e 51c 51f 54g 52f 53b 51a 50f 45b 48e 38c 22b 36e 34h 6b 3a 1b 3f 2c 2c 4e 4e 0e 74f 73b 3d 1c 46b 6e 46a 1b 1c 0b 2a 3b 46d 46e 0a 2d 4e 4b 1b 46b 6e 15e 52b 51c 51d 51b 15b 46e 46d 15a 51f 50a 15b
224: 2a 6f 52b 51d 51c 51g 51b 15b 6a 46e 4g 0g 46d 6a 46e 4b 0b 3e 1g 2e 4d 2a 4c 3d 4b 75f 81b 80c 80c 82b 75b 1d 1g 2f 3g 1b 6f 54a 51b 54d 52g 52g 50b 6b 3f 1d 2e 75f 82e 82a 74b 6f 50f 50d 52a 52f 50b 53d 25b 34c 48e 40f 41g 36f 20c 47d 13g 17a 4b 2b 1g 0e 1a 0d 1a 73f 78a 77b 1b 46d 15a 15d 46a 4d 0f 46b 46a 4d 1g 0c 0b 1g 3f 1e 46d 15a 51e 52e 54d 50g 53g 15d 6e 46a 46d 6a 6a 46e
232: 46b 15e 51d 54b 54d 52c 53f 6b 46b 46a 1d 46b 46a 2c 2e 1a 1a 0c 3b 3f 1c 2a 0a 0d 4b 75f 80e 80d 80e 80c 78a 77b 2c 1f 4g 0f 46d 15a 53d 54a 51d 53a 53d 15d 6e 46a 1b 77c 79d 79e 77a 6f 53c 54b 51a 53b 50a 50f 25d 24h 41f 41f 22b 33e 19a 18e 59b 11g 57a 4a 1e 1b 4a 2e 1f 74f 79e 77a 0a 3e 46d 6a 46e 1c 4d 46d 46e 46b 46a 3f 46b 46a 0c 46b 46a 6f 53g 54e 54a 15b 15a 51b 53c 15d 46a 46b 6e 6e
240: 6f 52a 51g 52e 51e 53c 51g 6b 46d 46e 1e 6f 15d 6e 46a 0b 0g 1d 2e 2b 0f 1e 4e 3f 0f 76f 82f 80d 80f 82f 81g 79a 77b 2d 2f 3a 3a 6f 53b 53f 52a 50g 51c 51c 52e 6b 1a 0f 77c 77a 4b 46d 6a 6a 6a 15a 45b 42a 42a 48e 39c 38d 36f 18g 18c 98b 100h 87b 57e 1a 2b 4d 0f 46b 46a 73f 76b 2a 2g 1c 0f 1g 3d 2c 2g 3g 2b 46d 46e 3g 46d 46e 46b 15e 15d 15e 50a 52c 54c 15d 15e 52c 51d 52e 6b 6f 50e 50e
248: 6f 53g 54c 54f 52f 52f 15b 46e 2f 46b 6e 15e 50g 51e 15d 6e 46a 2b 46b 46a 3c 2e 0c 1c 1f 77c 79d 78e 79d 80g 80e 78e 77a 4c 2d 4c 1e 46d 15a 50e 15b 15a 53f 54g 15b 46e 46b 6e 6e 46a 3c 4d 3g 3c 2f 46d 14f 37e 39f 37d 37a 40f 36f 18e 20g 96f 91b 88d 60a 6e 46a 3a 4g 6f 6b 73f 74b 3e 0g 0f 2c 1d 3e 3a 2f 3g 46b 46a 1b 3a 3e 2d 46d 6a 6a 6a 15a 53d 51g 53d 15b 6a 6a 6a 46e 6f 52b 51d
256: 15e 52a 54a 53f 51g 15b 46e 0c 4c 6f 51a 50g 52a 52e 51g 54e 6b 4d 46d 46e 3c 3g 4a 1b 0e 1b 77c 77a 75f 82e 80b 74b 1g 0a 1b 3c 0g 3b 6f 54f 15d 15e 53d 50a 15d 6e 15e 51g 54a 6b 4b 2e 2c 3a 0g 29b 12e 40c 38f 39e 40c 39b 36f 19d 20d 96f 91b 63f 55b 53f 6b 0a 1e 46d 46e 75f 74b 46b 46a 1f 46b 46a 3b 2b 1e 2g 46d 46e 2f 4g 4g 4e 4a 0b 1e 4f 6f 50c 54c 54f 15d 6e 6e 6e 6e 15e 52e 51c
264: 52e 50c 51b 51a 15b 46e 46b 46a 2e 6f 54g 50d 50b 54g 53a 53d 15d 6e 6e 46a 3b 3c 1f 2e 0e 2e 0f 0d 77c 79d 80g 79a 77b 0g 4d 2c 3b 2g 6f 15b 15a 52e 54d 53c 50e 50d 54c 51b 53b 15d 46a 3a 1f 4c 29b 12e 37a 38b 39b 38e 38b 22b 33e 20d 20d 98d 100f 85b 55b 54e 15d 46a 0g 4c 3a 74f 73b 6f 6b 1b 46d 46e 2d 3b 1g 46b 46a 2g 4c 1d 2a 1f 2f 0g 3e 4f 46d 15a 51b 54f 53g 52c 52c 15b 15a 51a 51e 53g
272: 52b 52d 53c 50b 6b 1g 46d 46e 0d 6f 54f 50f 53f 51c 50c 53e 53a 54g 54e 6b 0b 4d 2f 0f 3f 4d 1a 0e 2a 77c 79d 81g 73b 2b 2b 2a 0f 2e 6f 6b 6f 52e 51f 52a 15b 6a 15a 15b 6a 6a 46e 3b 17b 32c 12e 37f 38f 40e 22b 36e 36e 33e 18g 18b 20d 18d 59d 28a 56d 61a 53d 6b 0a 2c 1b 74f 73b 46d 46e 1c 3f 2g 0f 4d 2g 46d 46e 1c 1c 0f 4g 0f 46b 46a 2a 3e 3e 6f 54c 50e 53b 52c 51a 6b 6f 53a 53c 50d
280: 50c 52g 51b 50f 6b 46b 6e 46a 2d 46d 15a 50a 50c 50g 53c 54d 53b 51d 53c 6b 3c 2f 0e 2a 4e 1b 1c 2b 4c 2f 75f 81g 78a 77b 3d 4e 3d 2a 6f 15d 15e 51g 52b 52g 6b 0g 46d 46e 3f 1g 3e 3a 32b 22e 39c 39a 22b 36e 33e 19d 18d 20b 20e 98b 96e 96e 98a 59d 28a 26b 25a 6b 1g 4e 0a 77c 84f 77b 3d 4c 2g 2g 3a 2a 3c 4c 3b 3b 2d 1d 3e 4d 46d 46e 3c 4a 46b 15e 54a 52f 15b 6a 15a 15d 15e 51e 52g 52c
288: 51e 54d 51b 53e 15d 15e 15b 46e 46b 46a 6f 50d 51b 52e 50c 52e 54a 52a 52a 6b 2a 0g 2f 3d 2b 3b 4a 1g 1c 0f 77c 79d 80a 74b 2g 2b 3c 2d 6f 51e 15b 6a 6a 6a 46e 2g 3g 3b 46b 23c 23a 43c 12e 40f 41g 40a 36f 18f 98b 96e 98a 19f 20b 98d 99a 103a 101f 20g 101d 101h 47d 23f 46b 46a 1e 2c 75f 75b 1a 0g 0c 4c 4g 2g 2f 3a 1e 0a 4b 2f 3g 0a 2a 4c 1f 2d 46d 15a 51d 50b 15d 6e 15e 53d 54d 52f 52f 51a
296: 53g 51e 52e 53e 15b 6a 46e 0e 46d 46e 6f 53e 51a 53b 52f 53f 51b 52c 53d 15d 46a 1c 0g 0f 4e 1d 0e 4f 0e 46b 46a 73f 78e 77a 4a 0c 1d 0g 6f 15b 46e 17b 17a 4f 17b 5e 5e 17a 46d 13f 44b 48e 38e 38a 37f 39d 36f 20d 96f 97b 98e 20e 19g 59b 28e 102b 99g 96e 97e 97d 98a 13d 15e 15d 6e 46a 74f 74b 4e 1a 0b 3b 2e 3d 3e 0a 1c 3g 1b 1f 1g 0a 4g 46b 46a 1b 3b 6f 52d 50g 51c 52d 51e 51e 52d 53e 52f 50g
304: 52f 53f 53e 50b 6b 2c 4f 0f 3d 2f 46d 6a 6a 15a 15b 15a 52b 54c 53a 15b 46e 0g 3a 2d 2b 4g 0e 1d 1g 46d 46e 74f 73b 4g 4f 3d 1b 3c 46d 46e 17b 8e 5b 17b 8e 18g 18c 5b 29b 30f 36b 22b 36e 36e 36e 36e 33e 20d 96f 96b 19e 98b 96e 100h 85c 100b 96a 96a 99a 90a 101f 47d 10c 15a 54a 6b 77c 84a 75e 77b 3c 0e 1a 2c 4a 3b 0c 0f 0b 3c 2a 46b 46a 46d 46e 4g 46b 15e 51b 51a 50d 51f 52f 50b 54e 52f 52a 52c
312: 51b 52g 53a 54b 15d 6e 6e 46a 0g 46b 46a 4c 1e 46d 46e 46d 6a 6a 6a 46e 0f 3e 4b 0g 4f 2e 3g 2g 1f 77f 76e 78b 75b 1e 2f 2f 2b 0a 2g 1f 5f 18e 8d 8e 18b 19g 33b 9g 12e 24d 34g 34e 47a 20a 18d 18b 20a 18c 98d 98e 18f 96f 97b 101g 28a 21b 98b 96e 99e 100c 59e 19d 5b 46d 15a 6b 77f 78b 78e 77a 4d 4g 3b 2e 0d 2d 1g 46b 46a 2a 46b 15e 6b 3e 4e 2b 6f 53d 52a 53c 50d 52e 54e 52f 51g 50f 51b 45b
320: 15b 15a 54g 53g 51b 50d 52g 6b 4b 46d 46e 4e 3g 4d 4e 2d 2e 3c 0d 2b 3c 4c 0f 4d 0c 0b 0a 77f 73e 83e 74a 78d 78a 77b 0e 4b 4g 1a 17b 5e 8e 33b 36a 36a 36a 36a 22e 37f 48b 45e 50d 52e 25d 49a 49a 49a 47a 19e 20a 20b 20f 96f 96b 98b 99e 99g 97e 95e 94e 99d 21e 59a 5b 2g 46d 46e 76f 78e 77a 1e 3e 3c 0g 2c 0d 4f 4e 46d 46e 0a 6f 15b 46e 3f 3g 46b 15e 54g 54c 53a 54e 52a 52a 53d 53a 54a 51f 42b
328: 15d 15e 53a 52c 53g 15b 6a 46e 0c 3g 1c 1b 3c 46b 6e 6e 6e 6e 6e 46a 1f 2g 3d 1e 4d 2e 77f 79b 78e 77a 2f 77c 78d 75b 2g 2c 0f 2f 5f 20e 33b 22e 37g 37f 38c 41a 39b 12b 43e 15a 54g 53d 50b 50c 52b 52c 49f 19e 18f 98b 96e 97e 99d 100e 90a 91a 91a 103a 99c 101g 100a 101h 8d 17a 3d 77f 84b 77a 0e 1a 3c 0d 2b 1e 4e 4e 0b 0g 46b 46a 46d 46e 2f 46b 46a 6f 51b 51c 51a 54e 51b 51b 54d 53g 53f 45b 42a 48e
336: 50c 51f 15b 15a 15b 46e 46b 6e 6e 6e 6e 6e 6e 15e 50b 51a 50c 50d 52d 6b 4c 1c 0c 4g 77f 74e 78b 79e 77a 0e 3c 77f 79b 74b 2a 2d 3e 0e 32b 36a 22e 38a 37e 41a 38c 41a 12b 29e 46b 15e 50d 15b 6a 6a 6a 15a 25d 47a 19f 96f 92d 93d 103b 85b 65g 62a 63g 65e 100d 96e 97e 99d 59a 13d 46a 76f 73b 46b 46a 2a 2g 0d 3d 46b 46a 1c 0b 3a 46d 46e 1d 0d 46b 15e 6b 6f 51d 51g 52g 53e 52a 53d 53c 45b 42a 48e 40d 41d
344: 15b 6a 46e 46d 46e 46b 15e 50g 50d 52b 53b 53g 53f 50f 50b 50f 52d 53c 51b 6b 46b 46a 0g 77f 79b 79e 75a 77a 1a 3d 3c 75f 79e 77a 1f 2c 0b 1g 35b 41f 41b 41d 38g 39a 22b 36e 32h 4d 46d 6a 6a 46e 77f 76e 77b 6f 51d 25d 47a 98d 99a 99c 100f 28b 28a 86g 86a 63b 91f 94f 93b 90b 21b 13b 46e 73f 75b 46d 46e 4e 3e 46b 46a 46d 46e 3a 3b 0c 0b 0e 1b 46b 15e 15b 46e 6f 54c 53c 52a 51d 52g 50a 53g 42b 38a 12b 12a 38b
352: 6b 2a 3e 0e 46b 15e 54a 54a 54b 50f 52a 52b 50f 50g 51g 52e 52f 53b 54c 6b 6f 6b 77f 78b 79e 77a 0a 2g 4a 4d 4g 74f 76b 0f 4a 4b 3e 0b 29d 12a 41b 37d 41a 37e 36f 18b 5b 2e 1d 1e 4b 2g 75f 81c 73b 46d 6a 6a 23g 8a 59d 59e 21f 21b 21f 62d 63g 85e 91f 94f 92g 99b 59e 5b 2e 76f 76b 3a 46b 46a 0e 46d 46e 3g 4a 0a 4b 3f 1a 1c 2b 46d 6a 46e 46b 15e 53d 52b 54c 54d 53c 50g 50f 45d 48a 12d 12e 12b
360: 15d 6e 46a 0f 6f 52d 54a 53a 51a 50b 52a 54g 53f 51g 25b 25a 53f 50b 54c 6b 46d 46e 75f 78e 77a 2e 0c 3a 0e 0b 1f 76f 76b 0f 1d 2f 3e 0d 3d 32d 36e 36e 36e 36e 33e 19f 5b 3b 3d 0d 4d 0b 73f 81g 75b 1b 1b 0c 2c 5f 20a 18d 21f 28d 28e 85f 86b 62e 91f 97b 96a 98e 8b 17e 77f 83e 77a 3d 6f 15d 46a 46b 46a 0f 0a 3b 0b 1c 4b 4b 1f 3d 46b 6e 15e 50d 54a 52e 54e 53d 53g 52c 51b 52e 45d 42e 42e 31e
368: 52c 54c 6b 0b 46d 15a 52e 50g 25b 49e 25a 50b 50a 54e 49f 49b 51f 53g 15b 46e 0e 3f 75f 74b 2a 0c 3b 3d 0g 0e 77f 84b 77a 1e 2c 1c 0c 2f 2c 17d 5a 5a 8a 18g 19a 18c 5b 3g 1f 0a 0b 77f 78b 79e 77a 0d 3g 3e 2e 5f 18e 19c 59d 28a 63f 64b 85e 28b 101e 98e 18e 47b 23h 1f 75f 79a 77b 2e 46d 6a 46e 6f 6b 4g 0a 0e 0g 2b 4f 4f 46b 6e 15e 53b 52c 51a 51d 52c 54g 53e 52d 54f 51d 50a 51a 54c 50g 50a
376: 6a 6a 46e 0g 46b 15e 54c 53c 25d 47a 47d 25a 54e 52b 49f 49b 51g 50d 15d 6e 46a 2c 74f 74b 1g 3b 46b 46a 3e 77f 78b 76b 0c 3f 4a 1f 3d 1f 1b 3d 2d 17b 8e 19g 20d 47b 23h 0e 3f 0a 0b 74f 78e 77a 4e 1c 3g 4a 17b 8e 47b 49a 49a 27e 26c 21a 21a 59e 18c 19f 8b 23e 46e 77f 78b 79e 77a 0f 0a 1f 3e 46d 46e 3f 2g 3f 4c 3b 4d 1b 46d 6a 15a 53d 50f 54f 50c 50d 50d 54a 50g 53b 52c 52b 51e 51a 51d 54b
384: 46a 3c 0a 3b 46d 6a 15a 25b 49e 47e 20d 13b 6a 10a 47e 13b 15a 15b 6a 15a 6b 3f 73f 75b 2b 2d 46d 46e 77f 83b 76a 77a 0d 0f 3c 1c 4f 4b 0g 4a 1g 17d 5a 5a 5a 23e 46e 2e 4f 4a 2d 74f 75b 2f 1a 0a 3f 0d 5f 20c 49b 15b 6a 6a 13f 18f 20a 19f 20f 8b 17e 1f 3e 73f 78e 77a 4g 4f 2b 3d 0b 46b 46a 1f 1d 2e 1f 46b 46a 4a 0g 0e 6f 52f 53d 50e 51g 50c 52d 53a 50b 54a 54d 54b 53a 50c 51b 54c
392: 15d 46a 4d 0f 1a 3f 46d 23g 5a 5a 8a 5b 17b 8e 8b 17e 46d 46e 1d 46d 46e 77f 84c 77a 2e 2d 0e 77f 78b 75b 3e 3d 3d 4d 2c 0f 2g 0g 0c 2b 1c 0c 2b 2f 4f 0a 3e 3e 3b 4c 0f 74f 75b 4c 0a 1f 0d 4c 5f 47b 25e 6b 2a 17b 8e 20f 19c 18b 20a 5b 46b 46a 4b 75f 74b 0b 0c 1f 0g 0e 46b 15e 6b 0d 0c 1g 4e 46d 46e 3b 3f 2a 6f 52e 54d 53a 51f 51f 53e 50e 53f 53b 50b 52a 53e 53a 51c 53c
400: 54a 6b 3e 46b 46a 46b 46a 0e 4a 17b 8e 8d 8e 20e 5b 1g 3d 4f 3c 2c 3c 74f 74b 3a 4e 1d 2a 73f 78e 77a 2f 0b 4d 4g 3g 46b 46a 3e 3b 0e 3d 0f 2e 0b 70b 66a 70a 2e 46b 46a 2d 74f 75b 2d 3d 4e 0a 17b 8e 49b 15b 46e 1a 5f 18f 18e 19b 18a 18g 5b 46d 46e 0e 75f 73b 3c 4f 1b 46b 6e 15e 53g 6b 4f 2e 1c 4d 4g 4e 1c 4e 46b 15e 52e 50a 50a 50d 53g 54e 52b 54e 51c 54a 54c 51f 51g 51a 50a
408: 51c 15d 6e 15e 6b 46d 46e 1a 17b 8e 18g 18b 20a 20f 13d 46a 4c 1g 2d 1d 77f 83e 77a 3a 1a 0g 1d 73f 76b 0b 2c 2b 1a 0a 3g 6f 6b 46b 46a 0b 0a 2e 2g 70b 68e 72f 68d 71a 46d 46e 77f 83c 77a 1a 4e 4a 3f 5f 19c 47d 23f 0d 4b 17d 5a 8a 19c 20c 8b 17e 4f 77f 73e 83b 77a 1e 3g 1g 6f 15b 6a 6a 46e 4a 2d 3b 2g 4a 1c 0b 0c 46d 15a 53g 53d 52f 15b 6a 6a 6a 15a 50d 51a 51b 50e 54d 50b 50g
416: 50g 52e 52a 15b 46e 4f 0d 1c 5f 18a 8b 5a 5a 5a 23e 46e 46b 46a 3d 77f 79b 75b 4a 0a 0b 4b 4g 76f 79a 77b 1c 0b 3c 2e 46b 15e 6b 46d 46e 46b 6e 46a 4f 67b 72a 72c 68b 70e 2c 77f 78b 76b 2e 4c 2c 0g 3c 17d 8a 20a 8d 17a 0f 2g 0a 17d 8a 8b 17e 0b 77f 84b 76a 77a 4b 0d 4e 3b 46d 46e 1a 4e 0g 3c 46b 46a 3g 0f 3a 1g 1a 4a 6f 52e 50f 53b 15d 6e 6e 46a 46d 6a 6a 6a 6a 6a 6a 6a
424: 50f 50e 53c 6b 46b 6e 46a 1c 5f 8b 17e 4c 0d 4e 4g 3f 46d 46e 1d 73f 79e 77a 3e 0g 4d 0a 3f 77c 78d 74b 0e 2g 2c 2f 46d 6a 46e 3e 3a 6f 52b 15d 46a 71d 67e 67e 71e 3b 3b 73f 78e 77a 4e 2f 3g 3f 2f 4d 5f 18c 20d 8d 17a 2f 0b 1e 17d 17e 0a 4c 75f 73b 77f 77b 2e 1c 3e 3g 0e 3d 4c 0c 3e 0b 6f 6b 46b 46a 46b 46a 3e 2b 46d 15a 54f 53g 51d 51e 51b 15d 46a 2e 0a 0b 4e 2c 1b 4b
432: 53e 54d 50b 6b 46d 6a 46e 46b 10e 10g 6e 46a 3b 1b 4g 3f 46b 46a 2b 74f 79a 73e 77b 1b 4c 0b 2c 4f 76f 79a 77b 1f 1c 0f 2b 0g 4a 0a 2a 6f 53a 54e 6b 1b 0g 4d 1d 3d 2g 74f 73b 4a 4d 4d 2d 0f 1b 1b 17d 8a 8b 5a 17e 4f 3f 2d 1f 4g 0g 77f 83c 77a 77c 77a 46b 46a 1a 4b 4f 4g 0f 1e 2e 3a 46d 46e 46d 46e 46d 46e 0f 3a 3a 46d 15a 50c 50g 53b 50c 53d 15d 46a 2c 4e 0d 4b 0b 46b
440: 50a 50f 15b 46e 46b 46a 2f 46d 15a 53b 51c 15d 46a 0b 3e 0g 6f 15d 46a 77c 79d 81d 79a 77b 2a 2e 2d 4c 77c 78d 78a 77b 2c 1e 2f 2f 46b 46a 46b 15e 53g 50c 6b 0g 2g 2g 3e 2f 77f 83e 77a 2b 3f 0b 1f 4d 2e 2a 1a 17d 17e 3c 2f 3a 4b 1c 1f 2e 0e 73f 75b 46b 6e 46a 46d 46e 0d 1a 0a 2d 0c 2b 4e 0d 4f 1g 2c 4g 1g 4a 1a 0c 4g 3g 46d 6a 15a 54d 51b 52e 50b 15d 46a 3d 3c 1c 46b 15e
448: 52c 15b 46e 1f 46d 46e 0c 46b 15e 53f 53b 15b 46e 3b 0g 0f 6f 52b 15d 46a 77c 74a 76a 84f 73e 77b 0b 4d 4a 77c 75a 83a 77b 3e 46b 46a 46d 46e 6f 15b 6a 6a 46e 2f 1b 3d 77f 73e 83e 77a 2e 3b 1g 2d 4c 0c 4e 1d 46b 6e 6e 46a 2f 1e 4a 1g 77f 76e 75e 78b 74b 6f 50d 6b 0f 46b 46a 0g 4c 4b 0e 2a 0c 3d 3a 3f 3c 0c 1f 3d 2b 1c 2c 46b 46a 2f 6f 50d 54e 54a 53f 53f 15d 6e 6e 6e 15e 51f
456: 54b 6b 3g 0d 2a 0g 46b 15e 51a 52f 50e 6b 3d 4e 2b 4b 46d 15a 53a 15d 46a 1c 1g 77c 78d 78a 75e 73e 77b 4b 4f 77c 83a 77b 46d 46e 46b 6e 15e 6b 1d 3f 4b 4c 77f 74e 83c 75a 77a 3a 2g 3e 3d 0b 1g 1f 46b 6e 15e 15b 6a 46e 0c 77f 73e 74e 83c 76a 73a 76a 77a 6f 54g 6b 46b 15e 15d 46a 46b 46a 2g 3b 0f 4f 46b 46a 3e 0d 3a 4d 1b 1c 4b 46d 46e 0e 46d 15a 53f 51b 51e 54b 50e 52f 53c 51e 53d 53a
464: 52f 6b 4b 3g 1g 0d 46d 15a 53c 50d 15b 46e 1g 70b 66a 70a 3e 46d 15a 50c 15d 46a 3b 0c 77c 74a 75a 79d 78a 77b 0e 77f 83b 83a 77b 4a 6f 53f 54g 6b 2c 1g 0d 77f 84e 74a 77a 70b 66a 71a 3e 4e 0c 3a 4g 0e 6f 15b 6a 46e 0e 0g 77f 84b 76a 75a 77a 4e 77f 77b 46b 15e 50f 6b 6f 52g 50c 6b 46d 46e 0e 0b 2e 1c 46d 46e 3f 4b 1a 2e 1c 2a 0e 3b 0f 46b 46a 46d 15a 54a 50b 54d 52c 50d 54c 54g 52d 53c
472: 51a 6b 0g 4e 2a 46b 46a 46d 6a 6a 46e 70b 67a 69e 72e 67f 3g 1b 6f 50c 15b 46e 46b 6e 46a 2d 3f 77c 75a 84a 75e 79b 74b 77c 83d 77b 46d 6a 15a 6b 1f 1d 0g 75f 76b 1f 71b 69e 72e 66f 3e 1f 2b 4e 2c 3d 46d 46e 3f 2d 0c 3g 73f 74b 1d 3d 2a 1f 77c 77a 6f 15b 6a 46e 46d 15a 15b 46e 1a 2g 1f 3a 4a 2e 3g 2g 46b 46a 0a 2a 2c 4a 1g 0d 0d 46d 46e 4d 6f 15b 6a 15a 51g 51d 52e 50c 53c 53a
480: 50f 6b 1c 2d 2f 46d 46e 4c 2g 0e 3e 66b 68b 68a 72c 69d 71a 0c 46d 6a 46e 2g 46d 6a 46e 2c 1b 4g 1c 77c 74a 73a 77a 3d 77c 84d 73e 77b 46d 46e 3f 0g 4a 73f 75b 1a 66b 72c 72e 69d 71a 1e 4g 3a 0b 0b 1a 4a 0c 4c 77f 74e 84b 77a 0f 3d 0e 0f 2a 1g 46d 46e 3e 2a 0b 6f 6b 4a 46b 46a 3d 0b 0d 46b 46a 2f 46d 46e 1f 4c 3b 1b 46b 6e 6e 46a 1c 4e 46d 46e 4a 6f 53e 51a 15b 6a 6a 15a
488: 15a 6b 3b 2a 0e 2d 4d 1g 0a 0c 71b 69e 66f 66b 72e 72e 66f 3f 0f 46b 46a 3e 46b 6e 46a 3b 46b 6e 23c 58c 7e 89e 57a 0e 1d 77c 74a 84d 77b 0f 3g 2a 0b 76f 76b 1b 71d 67e 67e 67e 71e 4b 3d 46b 46a 0d 4g 2c 77f 74e 83e 74a 77a 4a 46b 46a 3f 2d 2e 0e 3b 3c 4f 1e 4g 6f 6b 1a 46d 46e 0f 4b 1a 6f 6b 46b 46a 4a 2g 46b 6e 46a 46d 6a 6a 46e 4a 4d 3c 3f 46b 15e 50a 15b 46e 46b 46a 6f
496: 6f 6b 3d 0d 0a 2d 3a 3g 3g 70b 68e 72c 66f 67b 72e 72e 67f 3a 0b 6f 6b 46b 15e 15b 46e 0b 23b 49e 47e 101d 90e 100c 16g 5e 5e 17a 4b 77c 84f 77b 1f 3g 77f 78b 75b 1a 2d 3f 0f 4g 0c 3g 1g 46d 46e 77f 75e 74e 83e 73a 77a 46b 46a 4e 46d 46e 1g 46b 6e 46a 2e 1d 2c 2e 3c 46d 46e 46b 46a 3d 1b 1b 0e 6f 6b 46d 46e 3a 3g 46d 15a 6b 2e 4b 0c 1c 0f 2e 0c 0e 6f 50f 52e 6b 46b 15e 15d 15e
504: 46d 46e 2b 4b 3b 0a 2g 0a 0f 71d 66e 67e 71e 66b 72g 68b 71e 3d 4c 46d 46e 46d 15a 15d 6e 23c 8e 19a 18d 96f 95c 97d 98a 18f 19g 8d 17a 2b 77c 83f 77b 77f 79b 81a 78a 77b 1a 0e 3a 0d 0f 1d 2b 3f 77f 83e 79d 78e 77a 46b 46a 46d 46e 0d 1c 4d 2d 46d 6a 46e 17b 23a 46a 2d 46b 6e 46a 46d 46e 2c 46b 6e 6e 15e 15d 6e 6e 46a 3d 2g 46d 46e 2f 46b 6e 6e 6e 6e 6e 6e 15e 54a 54d 15d 15e 50a 50f 53d
512: 2c 3a 0g 46b 46a 1b 1d 3g 4e 4b 3a 2g 2a 71d 67e 70e 3b 46b 6e 6e 46a 1a 46d 10a 49e 47e 98b 96e 98a 98d 97a 97b 98e 18f 19g 18e 5b 1c 4c 77c 83d 78b 82b 81a 80e 76b 4d 1a 1e 0b 46b 6e 46a 77f 78b 75b 77c 77a 0f 46d 46e 1f 4c 1e 1b 4g 4b 3b 4c 4g 5f 13b 46e 46b 15e 50e 15d 6e 6e 46a 6f 52b 54c 52b 50e 50c 15b 46e 0c 0a 1b 46b 46a 6f 50b 51c 51d 51d 53f 51c 51d 50g 52d 54a 52d 51c 52g 51a
520: 0a 4e 3a 46d 46e 3c 0a 4d 2g 0f 1f 3b 46b 46a 0a 2d 46b 15e 54c 51e 15d 6e 46a 23d 47a 20b 96f 93d 97d 96e 97e 96b 18e 19f 98b 98a 5b 1c 2f 1f 77c 74a 78d 80g 79e 77a 0f 3g 0e 3e 46d 6a 46e 76f 78e 77a 0c 1b 46b 46a 0a 1f 1a 0b 3a 1f 3d 3d 0f 17b 8e 8d 5e 10h 52c 50g 53b 53g 53e 15d 15e 51g 52a 51f 52e 53d 15d 46a 4f 0a 1b 6f 15d 15e 50f 53g 50c 53d 52e 54g 51e 54c 52b 52c 50g 50d 50b 54f
528: 4a 2f 3g 1a 3b 4e 4e 1g 2f 2c 1e 0e 6f 15d 46a 1a 6f 52e 54e 50e 54f 53a 6b 46d 23g 8a 98d 97a 92d 93c 94e 97d 96e 101c 100e 101f 8d 17a 0e 2f 0a 4g 76f 78e 77a 1b 2e 2e 1f 3e 2f 77f 73e 84e 77a 2b 2d 0g 46d 46e 0d 0d 2f 1e 2d 0e 2c 0f 4a 5f 20d 19b 20b 49b 53a 51c 53g 50f 52b 53d 54f 51f 52f 51f 52d 51b 54c 15d 6e 6e 6e 15e 53f 53f 52f 52b 51b 51a 52d 53c 52a 54d 51e 53c 51f 50e 51d 15b
536: 46a 0c 1b 2f 46b 46a 0g 0c 4c 2a 0g 1a 46d 15a 6b 4f 6f 52g 51e 52a 52a 51f 6b 17b 5e 8e 20e 96f 95c 95e 95g 92g 92f 99b 100a 99g 98a 5b 0c 0g 1c 4b 77c 83d 77b 1b 2b 3e 1d 1g 77f 83e 74a 77a 0e 1b 2f 0g 1a 3d 4g 4e 2f 0e 1b 3e 3e 1d 2d 5f 18a 18a 47b 25e 54e 51a 50f 52a 51b 51a 51e 52e 51b 54f 54g 51e 51f 15b 6a 15a 52f 50f 50a 54c 51g 50c 15b 6a 6a 15a 54c 53a 54f 54b 52e 50c 52d 6b
544: 46e 0e 46b 46a 46d 46e 3e 2f 2g 3e 4g 3e 46b 15e 6b 4e 46d 15a 50b 53a 52f 15b 46e 23d 13c 8a 18f 98d 96a 96a 96a 99a 91a 100g 100e 90a 101f 8d 17a 0d 2e 4f 3f 74f 73b 3a 0g 0g 3c 77f 84b 77a 1g 2f 4b 2c 3c 0b 0e 1f 0e 1e 3f 0e 1e 1e 3e 1f 17b 8e 19c 20g 49b 50b 53d 50g 52b 15b 15a 50b 15b 15a 15b 15a 15b 15a 53g 6b 0d 6f 50a 51c 53a 52g 53b 52e 6b 4f 4a 46d 15a 51f 52c 53c 54a 50c 54e 6b
552: 4c 4g 6f 15d 6e 6e 46a 4e 2c 2d 4g 0a 6f 15b 46e 2b 0g 6f 51b 15b 6a 46e 1d 6f 6b 23d 47a 18a 20e 19b 47b 26h 63c 65a 62g 28b 59e 18g 5b 0c 2b 1d 0g 76f 78a 77b 3b 4c 2c 74f 78a 77b 3a 2d 2e 2f 4d 2a 3g 0g 17b 5e 17a 3d 3d 0f 2a 0c 5f 20e 18d 47b 25e 50g 53b 15b 15a 6b 6f 51a 6b 6f 6b 46d 46e 6f 15b 46e 4d 6f 53e 54d 54c 52a 52f 50e 6b 4c 1e 46b 15e 54b 53e 54b 54e 53a 52b 6b
560: 6e 46a 46d 6a 15a 54d 15d 46a 0f 0f 1d 2e 46d 46e 46b 46a 3d 46d 6a 46e 0d 0e 0a 46d 46e 46d 13f 18a 19b 8b 10f 55f 62d 28b 21a 59e 19b 47b 23h 3a 2a 0b 4e 77c 78d 75b 1d 0b 77f 79b 79e 77a 1g 2g 0a 0f 0f 0f 3c 17b 8e 18e 8d 5e 5e 5e 17a 0b 17d 5a 5a 10f 15b 6a 15a 15d 15e 6b 46d 6a 46e 6f 6b 46b 46a 46d 46e 2g 46b 15e 51f 53d 50c 50c 50a 53c 6b 1c 2d 46d 15a 50c 53a 50g 50b 50b 15b 46e
568: 15a 6b 1a 0c 46d 6a 15a 6b 0e 3c 0f 2b 2a 4a 46d 46e 3f 1d 2a 4c 0f 0c 2e 1c 4a 46b 10e 49a 49a 23h 6f 61d 26c 59e 19b 47b 49a 25e 6b 0b 3f 2f 3d 0g 75f 79a 73e 74e 79b 79e 77a 3b 4a 3g 4e 1c 1c 1c 2a 17d 5a 5a 5a 8a 20g 18c 8d 23a 46a 1a 46b 15e 15d 6e 15e 15b 15a 6b 46b 6e 46a 46d 46e 6f 6b 46b 46a 2f 46d 15a 53d 54d 50d 50g 50e 51e 6b 4f 1f 46b 15e 52e 54d 50b 50f 54e 15d 46a
576: 46d 46e 3c 3a 46b 6e 15e 15d 6e 46a 2f 3d 3f 3g 0f 0e 4e 0e 0b 4b 1g 3b 0c 0d 1a 6f 54a 52g 51c 6b 6f 50g 49f 47b 49a 25e 52e 53e 6b 4f 4a 1c 1a 77f 78b 81e 80d 81f 78e 77a 0b 2g 1d 46b 6e 46a 17b 5e 5e 17a 0c 1c 2b 5f 8b 5a 13a 25e 6b 1d 46d 15a 50a 15b 6a 46e 46d 46e 46d 15a 15d 6e 46a 46d 46e 6f 15d 46a 0e 6f 53f 54f 54g 51d 54e 50e 15d 6e 6e 15e 50a 53b 50g 50a 53a 52a 15b 46e
584: 1d 4g 46b 46a 46d 6a 15a 50d 54e 15d 6e 46a 4d 2e 4g 3b 4d 46b 6e 46a 3a 4a 2g 1a 3b 6f 54a 52d 50g 15d 15e 50e 49f 47d 25a 52f 54a 52a 6b 3b 2d 0g 0c 74f 82g 81f 80f 80b 75b 3b 1e 2d 1b 6f 53e 6b 5f 19b 18c 5b 1a 3e 2d 17d 17e 0d 46d 6a 46e 1e 3a 6f 15b 46e 46b 46a 0d 4e 2d 6f 52g 51a 15d 6e 6e 15e 15b 46e 3b 46d 15a 52d 52d 52a 50a 53d 53e 52f 51d 53c 52d 50f 53b 52f 50f 51a 6b 0d
592: 0g 2g 6f 6b 3c 4d 6f 53d 52e 53f 54g 15d 46a 2e 4c 2g 0d 6f 15b 46e 46b 46a 0e 1c 1g 6f 52e 54e 51b 54a 53e 50c 25d 47a 47d 25a 52d 54c 15d 46a 1f 3a 1b 76f 80b 78e 73a 79d 76b 1g 0d 3a 46b 15e 53f 15d 13h 20d 19a 5b 1e 0e 2g 46b 6e 46a 0d 2a 2d 46b 6e 15e 6b 0a 46d 46e 46b 46a 2b 6f 51a 51a 50b 53f 50b 15b 46e 46b 6e 46a 6f 51b 53d 54d 50d 51f 50d 50b 50e 50b 53d 53e 54a 50g 52f 50b 6b 2d
600: 46a 3f 46d 46e 1d 0d 46d 6a 15a 50d 52d 53e 15d 46a 4g 4d 0g 46d 46e 0b 46d 46e 46b 46a 46b 15e 53c 50e 50e 53g 50a 51b 52a 49f 19d 49b 53d 52a 51d 6b 1a 1d 1b 77c 79d 74b 4g 77c 83a 77b 1b 1g 46d 6a 6a 15a 25d 49a 13c 17e 4c 2a 1c 46d 6a 46e 4a 1g 2b 46d 6a 6a 46e 1f 0d 1e 46d 46e 46b 15e 52g 54d 50c 50g 52c 15d 6e 15e 52f 6b 46d 15a 51b 54f 52f 53e 50c 50b 51f 50d 54b 52g 52b 51a 51f 15b 46e 3f
608: 6b 4a 3d 4f 0a 4c 46b 6e 15e 53f 51d 53f 51a 15d 46a 2c 0f 1a 2g 0c 2e 46b 15e 6b 46d 6a 15a 51a 54g 51g 53b 25b 49e 47e 20f 49b 50c 52f 15b 46e 2d 3f 3f 4b 77c 77a 2e 0a 77c 83a 77b 0b 3g 4a 3f 46d 6a 6a 46e 1b 2c 2c 3f 1d 0f 0d 4e 0g 0f 1b 1e 2g 3c 0e 4b 46b 6e 6e 15e 53d 51d 53f 53b 53f 50a 52a 53b 15b 6a 46e 1a 6f 50e 15b 6a 15a 15b 15a 15b 15a 52e 53f 15b 15a 54f 6b 0g 0g
616: 6b 4c 0a 2g 0d 3e 6f 52d 52f 50d 50g 53c 50f 52f 15d 46a 2b 1d 46b 46a 3f 46d 15a 6b 0e 0b 6f 53a 54e 54d 54a 49f 19a 19d 18c 49b 51b 52e 15d 6e 6e 6e 6e 6e - - 46b 6e 46a 77c 83d 77b 2f 1d 0f 1d 3f 0c 4e 2f 4f 2b 1b 4g 4b 0g 4c 1b 4c 3e 0d 0d 4e 1a 1e 6f 54a 50e 51c 52c 50c 50f 54a 51g 54f 51c 53c 6b 0d 2g 1c 46d 15a 6b 2b 46d 46e 46d 46e 46d 15a 53f 15d 15e 51d 6b 46b 46a
624: 46e 2b 2f 2e 46b 46a 6f 54g 50b 53g 51g 54f 51c 53c 15b 46e 4g 1e 46d 46e 46b 46a 46d 46e 3g 2g 6f 50b 53g 51g 50c 49f 19f 19e 47b 25e 50c 52e 53c 52g 53g 53g 54e - - - 46d 6a 46e 3c 74f 74b 3f 2e 2g 4e 0f 4g 0b 4d 0a 1a 2e 2a 3a 4f 3f 0e 2c 1d 0f 4a 1e 4a 0c 6f 53a 52c 50g 52f 50f 52c 52f 53g 50f 52b 53b 6b 2c 4a 3a 3d 46d 46e 46b 6e 6e 46a 46b 46a 46d 6a 15a 53b 15b 46e 46d 46e
632: 2c 4a 0g 2f 6f 6b 46d 15a 53a 52f 54g 51g 53f 50c 6b 3b 2a 4b 1a 0g 6f 15d 46a 3a 4f 4e 46d 15a 50e 50d 25b 47e 19g 20b 47d 25a 50d 54c 53c 54b 53d 50e 53d - - - - 77f 77b 77f 79b 79a 77b 1b 0c 2c 1e 0c 0g 1b 46b 6e 46a 4b 1e 3a 0f 0e 1f 46b 46a 3e 2e 46b 6e 15e 53b 52e 52g 53c 51d 53g 51c 51c 53e 54f 15b 46e 4c 1f 3c 3g 2a 1e 46d 15a 53f 6b 46d 46e 4d 4b 46d 6a 46e 46b 6e 46a
640: 0c 0a 4a 2e 46d 46e 3g 6f 52c 52d 50d 54d 53g 52e 15d 46a 1a 3f 0e 46b 15e 51a 15d 46a 0c 3c 1e 6f 53b 25b 47e 19d 20g 20e 18e 49b 54c 54e 53c 51d 50d 50f 54g - - - - 73f 79a 78b 81b 79e 77a 0e 0b 46b 6e 6e 6e 46a 46d 15a 15d 46a 1f 4g 1b 0b 3f 46d 46e 0e 46b 15e 51d 53f 50g 52g 51d 52f 50d 51e 50a 50b 53a 52e 6b 46b 46a 0a 1f 2e 0c 2a 0a 46d 6a 46e 46b 6e 46a 1f 46b 6e 46a 46d 15a 6b
648: 3c 0a 3d 2a 46b 46a 3a 46d 15a 53c 50f 50b 52a 52b 52d 6b 1c 2a 2d 46d 6a 15a 15b 46e 4e 3g 2e 46d 15a 49f 19a 18b 19d 18f 18a 47d 49e 25a 54e 50a 52c 52c 53g - - - - 76f 81g 81d 78e 77a 2g 2c 1g 6f 54b 51b 15b 46e 4b 6f 15b 46e 46b 6e 46a 2g 3e 4c 46b 46a 46d 15a 50a 52e 53a 51f 54d 54a 50a 52c 53f 51g 53f 15b 46e 6f 6b 3b 1c 2b 46b 46a 2g 1c 46b 46a 6f 50g 15d 6e 15e 53f 15d 46a 6f 6b
656: 0e 3b 3d 2d 6f 15d 46a 0b 46d 15a 51a 50b 50f 54b 53g 6b 4a 3f 0f 0a 2b 46d 46e 46b 46a 2f 4d 2e 6f 49f 18c 19a 18f 19c 20d 20c 18g 49b 50a 52g 54d 54a 54g 15d 46a 0a 1b 77c 74a 75a 77a 4g 17b 17a 0d 6f 52g 53f 15d 46a 4f 46d 46e 0a 46d 6a 46e 2b 1b 4b 46d 46e 2d 6f 54g 53g 52a 52f 51d 54a 51a 53d 52g 52g 51b 15d 46a 6f 6b 1d 1e 3g 46d 46e 3d 2f 6f 15d 15e 53e 50g 52a 50c 52e 54e 15d 15e 15d
664: 3b 0c 3f 4e 6f 15b 46e 3d 3e 46d 6a 6a 6a 6a 6a 46e 1g 2a 1b 0d 2d 46b 46a 46d 46e 4c 1b 2b 6f 25d 49a 47a 19f 20e 18c 18d 20e 13b 6a 15a 52e 50c 54e 15b 46e 3g 3d 0g 4g 17b 5e 5e 8e 13d 46a 46d 15a 50f 51g 6b 1b 4b 4d 0g 4f 0e 0g 2b 0c 4a 0f 4d 3f 46d 6a 6a 15a 52g 50a 52b 54d 52c 15b 15a 15b 6a 46e 6f 6b 1c 2f 77f 77b 1d 2g 3f 46d 6a 6a 15a 53a 15b 15a 15b 6a 15a 15b 6a
672: 2b 0g 46b 46a 46d 46e 46b 46a 0e 1a 3g 1a 2a 4g 3e 0c 1f 0c 4a 0b 4c 46d 46e 1f 4g 0a 2f 1e 6f 52b 52c 10b 8a 19e 8b 5a 5a 17e 3g 6f 53d 51f 54d 6b 4c 1e 2c 3b 1g 17d 8a 18d 19f 47d 23f 2f 6f 52b 52d 15d 46a 46b 6e 6e 46a 0g 4b 0b 1e 0b 46b 6e 46a 2b 2d 3e 6f 52f 51e 51e 53a 54f 6b 46d 46e 1g 46b 15e 6b 2c 2a 77c 77a 2e 1a 0f 1d 4b 1b 46d 6a 46e 6f 15d 46a 6f 15d 6e
680: 29b 29a 6f 6b 46b 46a 6f 15d 46a 1d 46b 6e 46a 2d 3d 3a 1c 4e 4g 3g 3b 2f 4c 3b 1c 1b 3c 0g 46d 6a 6a 46e 5f 18e 5b 4e 1a 2e 1b 6f 15b 6a 15a 6b 0d 0a 3b 0f 1d 0f 17d 8a 18g 8b 17e 3e 6f 15b 6a 6a 46e 6f 25b 49e 13g 17a 2b 1e 1b 2e 23b 49e 23f 0b 1b 0b 46d 15a 52b 51f 15b 6a 46e 46b 6e 46a 46d 6a 46e 3c 1c 1f 46b 46a 3d 0f 2a 46b 46a 4f 3e 46b 15e 54f 6b 46d 15a 53c
688: 35b 35f 6f 6b 6f 6b 46d 6a 46e 4c 46d 6a 46e 3a 1b 2c 1e 2g 0e 46b 46a 4f 0d 3b 4c 3d 4g 1a 1g 0c 17b 5e 8e 19a 5b 1a 1c 1f 3f 46d 46e 2d 6f 6b 0b 0c 1e 0f 0a 1f 2f 23d 13c 17e 1f 3g 6f 15d 6e 46a 3f 6f 49f 18b 18g 8d 23a 46a 1c 17b 8e 20f 8d 17a 1e 0c 2a 46d 6a 6a 46e 4e 3e 46d 6a 46e 3d 0g 3b 0c 3c 3a 46d 46e 2b 1g 46b 15e 15d 46a 2b 46d 6a 15a 6b 46b 15e 51c
696: 12e 35f 46d 46e 6f 15d 6e 6e 46a 1a 2f 3c 46b 46a 3d 3f 46b 46a 1g 46d 46e 4a 1b 4e 0g 3f 0b 3b 1d 17b 8e 19e 19f 47b 23h 3d 2a 4d 1c 0b 46b 46a 46d 46e 0g 3f 46b 6e 6e 6e 6e 15e 6b 1b 46b 6e 15e 15b 6a 46e 4a 23b 47e 20e 20b 18a 49b 6b 4e 5f 19b 20c 19a 5b 1f 0g 3g 3g 4f 1g 3a 0b 1b 4f 2g 4b 0d 2g 2c 4b 3d 2c 46b 46a 4e 4e 46d 15a 52a 15d 6e 6e 6e 15e 15d 15e 15b 6a
704: 39e 35f 2a 46b 15e 54f 52b 54c 6b 46b 46a 3d 46d 46e 46b 46a 46d 46e 46b 46a 4a 1a 0a 1f 46b 46a 0g 46b 46a 5f 18b 8b 5a 23e 46e 46b 46a 4c 1e 2f 46d 46e 46b 6e 46a 2c 46d 6a 6a 15a 51g 52g 15d 6e 15e 50d 53b 15d 6e 6e 6e 10e 47a 20e 19e 19g 49b 6b 3g 5f 18f 19b 47b 23h 3b 2d 1d 1e 3e 0g 0g 4e 0e 46b 46a 2g 4d 46b 6e 6e 6e 46a 46d 46e 46b 46a 2b 46d 15a 50d 52a 54f 51e 52c 15b 15a 15d 6e
712: 39f 35f 46b 15e 50b 54c 54a 54a 15d 15e 6b 1c 4f 0b 46d 46e 0a 3b 46d 46e 2d 46b 6e 46a 46d 46e 4c 23b 13g 8e 8b 17e 46b 46a 2e 46d 46e 2d 3g 2c 2d 3f 6f 50g 15d 46a 4e 2g 4c 6f 52b 50e 51d 52a 54d 53d 54d 52a 53b 54d 50f 54f 49f 20a 20c 18f 49b 15d 23c 8e 18f 47b 25e 6b 46b 46a 3g 4d 2e 1f 1e 46b 46a 6f 6b 0d 46b 15e 50f 53g 52d 15d 46a 2d 46d 46e 0c 46b 15e 51c 52a 52b 15b 6a 46e 6f 53e 52f
720: 39d 35f 6f 52d 53a 53d 50c 53g 15b 15a 15d 46a 1c 3a 1d 46b 6e 46a 46b 6e 6e 15e 54a 15d 6e 6e 46a 5f 19f 8b 17e 2b 46d 46e 46b 46a 46b 6e 46a 4e 0g 2c 6f 52g 52e 6b 4a 4g 2d 6f 54d 54g 52c 53d 53b 50b 52c 54a 15b 6a 15a 45b 24g 36a 36a 30a 10f 52b 49f 18g 47b 25e 51g 6b 46d 46e 46b 6e 46a 46b 46a 46d 46e 6f 15d 46a 6f 15b 15a 52e 52g 15b 46e 0e 1e 46b 46a 46d 15a 50f 52a 50e 6b 46b 6e 15e 54d 50g
728: 41g 35f 46d 15a 51f 52b 54e 50c 6b 46d 6a 46e 2b 3a 1f 46d 6a 46e 6f 53d 52a 50e 51f 52a 52b 54g 10d 8e 8b 17e 0f 46b 46a 0e 6f 6b 46d 6a 46e 1e 0f 0b 6f 15b 6a 46e 46b 6e 46a 6f 53c 50d 50f 15b 6a 15a 51c 15b 46e 0b 6f 34d 22a 40e 41a 35f 23b 49e 47e 47b 25e 50f 52a 15d 46a 46b 15e 50a 15d 15e 15d 6e 6e 15e 15b 46e 6f 6b 46d 6a 6a 46e 2g 4c 0e 6f 6b 46b 15e 52a 50c 15b 46e 46d 15a 50a 51d 15b
736: 12b 29e 46b 15e 53e 53d 53f 15b 46e 46b 46a 0g 0c 0g 0a 0g 46b 6e 15e 53e 50e 54e 54g 51f 50b 54c 25d 13c 17e 3a 1b 46d 46e 46b 15e 15d 6e 6e 6e 46a 0b 3g 46d 46e 4d 46b 15e 53c 15d 15e 50c 51a 53c 6b 46b 15e 15b 46e 1f 3c 23b 47e 36b 40f 12b 29e 5f 18d 18f 49b 54d 15b 6a 15a 6b 6f 52e 50e 52d 51f 51f 53f 54f 52e 15d 6e 15e 6b 2d 1g 0d 1c 3a 0b 3b 46d 46e 6f 50c 51e 54f 15d 6e 46a 46d 6a 6a 46e
744: 35f 4c 6f 54d 52e 52e 54c 6b 1f 46d 46e 3c 2b 2g 46b 46a 6f 51e 50d 50c 51a 52g 52d 50g 50d 54e 52b 15d 46a 2c 3g 4d 46b 15e 50d 15b 15a 51c 52b 15d 46a 4f 4c 0g 46b 15e 53g 51g 53d 51a 53c 54f 15b 46e 6f 15b 46e 4g 3b 29b 30f 8b 9f 39a 35f 46b 13h 18f 47b 25e 50e 6b 46b 15e 6b 6f 52a 50d 53f 54d 50b 51e 53d 50g 54g 54f 53a 15d 6e 6e 46a 4e 3d 1b 3g 46b 46a 6f 54f 15b 15a 53e 50c 15d 46a 46b 6e 6e
752: 35f 1d 46d 15a 50a 51a 51f 15d 6e 46a 2a 0e 1d 2a 6f 15d 15e 54g 52c 52c 54c 54e 52d 54g 54c 53e 53d 51e 6b 0f 46b 46a 6f 51g 53f 15d 15e 54c 54d 51d 6b 4d 1g 1c 6f 53g 50f 50f 53a 50b 53e 15b 46e 0c 46d 46e 3c 29b 35a 12e 22d 9g 12e 12b 29e 6f 49f 47b 25e 50b 51e 15d 15e 51c 6b 46d 15a 54d 51b 50f 51b 50e 54d 51c 50c 51b 50c 54g 51e 50f 15d 46a 1f 3a 4d 46d 46e 6f 51e 15d 15e 51b 54e 51a 6b 6f 53a 53b
760: 29e 3d 4a 6f 50c 54d 15b 6a 6a 46e 0f 2g 2e 0a 6f 54c 52c 50g 52a 53c 52c 51e 53a 54e 51c 54d 54e 50a 15d 46a 46d 46e 6f 54d 53a 50d 15b 6a 6a 6a 46e 46b 46a 4f 6f 53e 50f 50b 51e 50c 15b 46e 46b 46a 46b 6e 46a 35b 22b 22a 37a 37g 40b 35f 46b 15e 49f 49b 50d 52f 15b 6a 15a 50a 6b 2e 6f 53d 50g 54b 50c 50b 51e 51b 54b 52d 50b 52d 54d 54a 52d 6b 4e 46b 46a 4b 3c 6f 52e 52f 15b 6a 6a 6a 46e 6f 51b 53f
768: 0b 46b 6e 15e 53a 15b 46e 1f 46b 6e 6e 46a 2b 0b 46d 15a 50f 53d 52f 53b 54b 51g 52g 51f 54b 54g 52b 51c 15b 46e 4a 1f 46d 15a 50g 53a 15d 46a 4e 1g 46b 15e 15d 46a 46d 15a 50f 50c 53g 53d 6b 3b 46d 46e 46d 6a 46e 32d 33e 36b 40d 39f 12b 29e 6f 15b 23g 10f 51b 15b 46e 3b 6f 50f 6b 0g 46d 6a 15a 50b 53f 54a 53g 54e 50g 50c 51g 50f 54e 51a 54d 15d 46a 46d 46e 1e 4e 6f 54b 50d 15d 46a 3a 1c 46b 15e 53a 50b
776: 1a 6f 53b 53e 15b 46e 1f 3a 6f 15b 15a 6b 0f 2c 0c 6f 51e 54d 54e 54d 50b 52f 54c 54f 52d 53b 52a 15b 46e 1b 1d 46b 46a 6f 52a 54f 51d 6b 0e 1d 6f 53d 50b 6b 3f 6f 53f 52d 52g 51g 6b 46b 46a 2e 3e 4a 29b 30f 19a 33d 22a 12b 29e 0f 6f 6b 46b 15e 15b 46e 0a 4g 6f 54e 6b 2a 3b 1b 46d 15a 53c 53a 50b 52g 51e 52g 54a 54d 51e 52d 54f 15b 46e 1d 3f 3e 3e 6f 50g 51e 53c 6b 2e 3a 6f 52d 51f 50e
784: 46b 15e 53f 51e 6b 0d 3f 2b 6f 6b 46d 46e 0a 1e 46b 15e 51g 50a 53a 54e 51c 51e 53g 51c 50c 53e 53f 6b 4f 4b 4f 46d 46e 6f 52c 50g 53f 15d 6e 46a 6f 53g 15b 46e 3f 6f 51g 50f 50e 15b 46e 46d 46e 1a 4e 29b 12e 36f 18d 20g 30d 29e 0d 0g 46d 46e 6f 51g 6b 0d 2b 2c 6f 54d 15d 6e 6e 46a 3f 46d 6a 6a 6a 6a 6a 6a 15a 52b 53g 52e 15b 46e 1e 0d 2b 4g 1a 6f 52e 53f 51e 15d 6e 46a 6f 52f 51a 50d
792: 6f 51g 53d 52f 6b 46b 6e 46a 6f 6b 1d 0b 3a 0g 6f 51b 53f 51d 50c 15b 6a 15a 53b 51b 50a 50g 15b 46e 4d 1b 2g 46b 46a 6f 50d 54g 15b 6a 15a 15d 15e 15b 46e 3g 1c 46d 15a 54c 15b 46e 1b 17b 17a 29b 35a 12e 38c 36f 20g 19e 5b 3g 2a 1a 46b 6e 15e 54c 6b 46b 6e 46a 6f 52g 51a 51b 15b 46e 46b 46a 2b 46b 46a 0c 2b 3a 46d 6a 6a 6a 46e 2c 2e 0b 2f 3g 3f 6f 53a 53d 15b 6a 15a 15d 15e 50a 52c 51e
800: 6f 50b 50a 53f 15d 15e 15b 46e 6f 15d 6e 46a 2d 4b 6f 53b 50f 52d 54e 6b 46b 15e 50b 51a 50a 15b 46e 0d 46b 46a 4f 46d 46e 6f 52b 53g 15d 46a 46d 6a 6a 46e 1b 1b 1a 0e 46d 6a 46e 17b 5e 8e 8d 9h 38d 39a 22b 33e 19d 18e 5b 46b 46a 46b 15e 54c 53b 52d 15d 15e 15b 46e 6f 52f 52b 50b 15d 46a 6f 15d 46a 46d 46e 2f 46b 46a 46b 6e 46a 2d 2g 2f 4e 4b 3f 1f 46b 15e 52e 51g 15d 6e 15e 52a 51g 54b 53g 53b
```

End of map.
