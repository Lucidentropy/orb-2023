# No Quarter (Starsiege: Tribes map)

A description of the No Quarter map from Starsiege: Tribes (1998), for rebuilding it in another game or engine. The values come from the game's own mission, terrain and model files. Lengths are in meters and angles in radians unless noted.

Sections: 1 Overview, 2 Coordinates, 3 Environment, 4 Objects, 5 Buildings, 6 Shapes, 7 Textures, 8 Files and formats, 9 Terrain. The last line is "End of map."; if it is missing, this copy was cut short.

## 1. Overview

- Map id: `noquarter`
- Mission type: Defend and Destroy, D&D
- Score limit: 6
- World: alien (palette `alien.day`)
- Play area: x -600 to 140, y -475 to 265
- Preview: https://clanorb.com/tribes?map=noquarter

Briefing from the game:

> Mission Type: Defend & Destroy
>
> Planet: Priam III
>
> Weather: Clear
>
> Time of Day: Midday
>
> Number of Teams: 2
>
> Briefing: The Blood Eagle and Diamond Sword tribes are battling for survival on the remote planet of Priam III. The first tribe to destroy the other's generators will be the victor!

Named places:

| Place | Team | Position x, y, z |
| --- | --- | --- |
| NE Tower | none | -126, 2, 52 |
| SW Tower | none | -326, -253, 56 |
| Blood Eagle base | Blood Eagle | 46, -117, 70 |
| Diamond Sword base | Diamond Sword | -534, -132, 65 |

## 2. Coordinates

- Right-handed, z up: x is east, y is north, z is height. 1 unit is 1 m.
- Rotations are `rx, ry, rz`. A point `v` of a model lands at `position + Rz(rz) · Rx(rx) · Ry(ry) · v`, each a standard right-handed rotation matrix.
- For a y-up engine, use `(x, z, -y)`. The building vertices in `interiors.bin` are already stored that way.
- Scale reference: a player in light armor is 2.2 m tall, runs at 11 m/s and jets forward at up to 22 m/s.

## 3. Environment

- Direction to the sun: (0.734, 0.424, 0.53), azimuth 60° clockwise from north, 32° above the horizon.
- Sunlight RGB (0 to 1): 0.8, 0.8, 0.7
- Ambient light RGB (0 to 1): 0.3, 0.3, 0.3
- Haze: starts at 300 m and is solid at 650 m, the view distance. Colour #dbcaa3.
- Sky: https://clanorb.com/images/tribes/worlds/alien/aliensky_cloudyday.png, a band of 16 panels around the viewer. The bottom row (#dbcaa3) sits on the horizon and the top row (#201d20) at 36.9° up, filling the sky above it. Each panel covers 22.5°, so the band goes around once. Panel 0 (from 0) starts at north and they run clockwise.
- Weather: none.
- Gravity: (0, 0, -20) m/s².

## 4. Objects

Everything the mission places. "Team" is the side that owns it at the start; "none" is neutral or capturable. "Group" is the mission folder it sits in: objects that share one, such as a tower, its switch and its turrets, belong together.

### Buildings and rocks (10)

"Model" is listed in section 5.

| Model | Name | Team | Group | Position x, y, z | Rotation rx, ry, rz |
| --- | --- | --- | --- | --- | --- |
| tank5 | tank51 | none | Tower1 | -128.89, 5.28, 10.24 | 0, 0, 0.66 |
| tank5 | tank51 | none | Tower2 | -326.38, -253.73, 14.95 | 0, 0, 0.66 |
| tank3 | tank31 | Blood Eagle | - | 46.82, -117.16, 70.15 | 0, 0, -1.8199 |
| mis_ob3 | mis_ob31 | Blood Eagle | - | 80.18, -50.49, 64.79 | 0, 0, 0 |
| mis_ob3 | mis_ob31 | Blood Eagle | - | 114.38, -125.96, 70.78 | 0, 0, 0 |
| mis_ob3 | mis_ob31 | Blood Eagle | - | -37.2, -191.34, 46.95 | 0, 0, 0 |
| tank3 | tank31 | Diamond Sword | - | -534.15, -132.65, 65.3 | 0, 0, 1.4632 |
| mis_ob3 | mis_ob31 | Diamond Sword | - | -469.5, -230.72, 53.55 | 0, 0, 0 |
| mis_ob3 | mis_ob31 | Diamond Sword | - | -455.72, -46.12, 52.59 | 0, 0, 0 |
| mis_ob3 | mis_ob31 | Diamond Sword | - | -586.88, -135.89, 46.55 | 0, 0, 0 |

### Equipment, turrets and items (50)

"Type" is described in section 6.

| Type | Name | Team | Group | Position x, y, z | Rotation rx, ry, rz |
| --- | --- | --- | --- | --- | --- |
| TowerSwitch | the Northeast Tower | none | Tower1 | -126.67, 2.66, 52.24 | 0, 0, -1 |
| MortarTurret | NW Mortar #1 | none | Tower1 | -130.63, -5.36, 66.24 | 0, 0, 2.2231 |
| MortarTurret | NW Mortar #2 | none | Tower1 | -122.36, 11.05, 66.24 | 0, 0, 2.2431 |
| MediumPulseSensor | NW Pulse Sensor | none | Tower1 | -138, 0.26, 66.24 | 0, 0, -0.9 |
| Generator | NW Generator | none | Tower1 | -119.56, 3.46, 41.2 | 0, 0, 2.4999 |
| InventoryStation | NW Inventory #1 | none | Tower1 | -132.39, 12.71, 41.24 | 0, 0, 0.62 |
| InventoryStation | NW Inventory #2 | none | Tower1 | -119.56, 10.45, 41.3 | 0, 0, -0.96 |
| CommandStation | NW Command Station | none | Tower1 | -134.96, 0.9, 41.24 | 0, 0, 2.2431 |
| TowerSwitch | the Southwest Tower | none | Tower2 | -328.17, -251.08, 56.95 | 0, 0, -0.96 |
| MediumPulseSensor | SW Pulse Sensor | none | Tower2 | -316.77, -249.47, 70.95 | 0, 0, -0.88 |
| MortarTurret | SW Mortar #1 | none | Tower2 | -314.25, -255.2, 70.95 | 0, 0, -0.8768 |
| MortarTurret | SW Mortar #2 | none | Tower2 | -331.96, -259.1, 70.95 | 0, 0, -0.92 |
| Generator | SW Generator | none | Tower2 | -335.2, -251.55, 45.95 | 0, 0, 0.02 |
| InventoryStation | SW Inventory #1 | none | Tower2 | -330.3, -258.88, 45.95 | 0, 0, 2.2031 |
| InventoryStation | SW Inventory #2 | none | Tower2 | -328.02, -245.06, 45.95 | 0, 0, 0.62 |
| CommandStation | SW Command Station | none | Tower2 | -320.67, -242.55, 45.95 | 0, 0, -0.9368 |
| RocketTurret | Front Rocket Turret | Blood Eagle | - | 32.83, -111.6, 110.14 | 0, 0, 1.3199 |
| RocketTurret | Rear Rocket Turret | Blood Eagle | - | 61.73, -120.82, 110.55 | 0, 0, -1.8399 |
| PlasmaTurret | Plasma Turret #1 | Blood Eagle | - | 80.28, -50.44, 72.79 | 0, 0, 0 |
| PlasmaTurret | Plasma Turret #2 | Blood Eagle | - | 114.48, -125.91, 78.78 | 0, 0, 0 |
| PlasmaTurret | Plasma Turret #3 | Blood Eagle | - | -37.1, -191.29, 54.95 | 0, 0, 0 |
| MortarTurret | Mortar Turret | Blood Eagle | - | 45.73, -117.7, 111.02 | 0, 0, 1.3231 |
| MediumPulseSensor | Pulse Sensor | Blood Eagle | - | 36.72, -99.14, 110.14 | 0, 0, 1.2831 |
| Generator | Primary generator | Blood Eagle | - | 35.56, -104.17, 104.15 | 0, 0, 0 |
| Generator | Backup generator | Blood Eagle | - | 30.77, -123.59, 104.15 | 0, 0, 0 |
| AmmoStation | Ammo Station | Blood Eagle | - | 52.27, -120.37, 96.08 | 0, 0, -1.7999 |
| InventoryStation | Inventory Station #1 | Blood Eagle | - | 40.47, -128.35, 104.14 | 0, 0, 2.8831 |
| InventoryStation | Inventory Station #2 | Blood Eagle | - | 46.4, -103.83, 104.14 | 0, 0, -0.28 |
| CommandStation | Command Station #1 | Blood Eagle | - | 49.92, -126.1, 104.19 | 0, 0, -1.9 |
| CommandStation | Command Station #2 | Blood Eagle | - | 51.32, -121.22, 104.2 | 0, 0, -1.7599 |
| CommandStation | Command Station #3 | Blood Eagle | - | 52.68, -116.69, 104.19 | 0, 0, -1.7799 |
| IndoorTurret | Indoor Turret #1 | Blood Eagle | - | 37.87, -128.86, 96.15 | 0, 0, 2.9031 |
| IndoorTurret | Indoor Turret #2 | Blood Eagle | - | 44.04, -104.33, 96.15 | 0, 0, -0.16 |
| RocketTurret | Front Rocket Turret | Diamond Sword | - | -519.63, -134.87, 105.29 | 0, 0, -1.6399 |
| RocketTurret | Rear Rocket Turret | Diamond Sword | - | -549.75, -134.48, 105.89 | 0, 0, 1.4631 |
| PlasmaTurret | Plasma Turret #1 | Diamond Sword | - | -469.94, -230.16, 61.55 | 0, 0, 0 |
| PlasmaTurret | Plasma Turret #2 | Diamond Sword | - | -587.49, -136.74, 54.55 | 0, 0, 0 |
| MediumPulseSensor | Pulse Sensor | Diamond Sword | - | -520.32, -149.66, 105.29 | 0, 0, 1.4631 |
| MortarTurret | Mortar Turret | Diamond Sword | - | -535.31, -134.14, 106.22 | 0, 0, -1.6399 |
| IndoorTurret | Indoor Turret #1 | Diamond Sword | - | -530.36, -147.85, 91.3 | 0, 0, 0 |
| IndoorTurret | Indoor Turret #2 | Diamond Sword | - | -527.05, -119.9, 91.3 | 0, 0, 0 |
| Generator | Primary generator | Diamond Sword | - | -519.13, -124.38, 99.3 | 0, 0, -0.12 |
| Generator | Backup generator | Diamond Sword | - | -524.96, -143.89, 99.22 | 0, 0, -0.1 |
| AmmoStation | Ammo Station | Diamond Sword | - | -540.17, -135.31, 91.3 | 0, 0, 1.4831 |
| InventoryStation | Inventory Station #1 | Diamond Sword | - | -532.44, -145.64, 99.3 | 0, 0, 3.0031 |
| InventoryStation | Inventory Station #2 | Diamond Sword | - | -530.47, -120.02, 99.3 | 0, 0, -0.1 |
| CommandStation | Command Station #1 | Diamond Sword | - | -539.64, -133.27, 99.3 | 0, 0, 1.4799 |
| CommandStation | Command Station #2 | Diamond Sword | - | -539.23, -129.15, 99.3 | 0, 0, 1.4999 |
| CommandStation | Command Station #3 | Diamond Sword | - | -538.63, -123.97, 99.3 | 0, 0, 1.4599 |
| PlasmaTurret | Plasma Turret #3 | Diamond Sword | - | -455.61, -46.07, 60.59 | 0, 0, 0 |

### Spawn points (56)

By team and group. Each is (x, y, z, heading rz).

- none, Tower1 / DropPoints: (-115.6, 33.6, 31.1, 2.2) (-172.5, 51.5, 21, 2.2) (-186.4, -20.5, 42.5, 2.2)
- none, Tower2 / DropPoints: (-239.6, -275, 22.5, -1) (-324.8, -190.3, 58.5, -0.9) (-366.1, -327.2, 27.6, -0.98)
- Blood Eagle, DropPoints / Start: (34.7, -126.6, 110.5, 1.3) (42.2, -123.4, 110.7, 1.3) (43.2, -119, 110.3, 1.3) (44.3, -114.6, 110.9, 1.3) (45.4, -109.9, 111.3, 1.3) (46.9, -103.1, 110.3, 1.3) (51.9, -104.3, 110.5, 1.3) (50.9, -108.7, 110.3, 1.3) (50, -114.8, 110.3, 1.3) (48, -122.5, 111.3, 1.3) (35, -117.4, 110.5, 1.3) (38.1, -105.5, 110.5, 1.3) (54.9, -107.6, 110.3, 1.3) (57.2, -112, 110.3, 1.3) (56, -117.4, 110.3, 1.3) (54.7, -122.8, 110.9, 1.3) (53.2, -129.4, 110.3, 1.3)
- Blood Eagle, DropPoints / Random: (85.7, -87.2, 75.7, 1.3) (47.7, -66.5, 70, 1.48) (12.3, -206, 48.4, 1.58) (47.2, -128.1, 97.6, 1.32) (50.3, -107.8, 97.4, 1.3) (-28.7, -203, 47.4, 0.44) (54.6, -165.7, 79, 1.64) (64.5, -12.4, 56, 1.6)
- Diamond Sword, DropPoints / Start: (-530.4, -129.4, 105.7, -1.74) (-531.1, -135.9, 105.9, -1.74) (-532.2, -145.6, 105.9, -1.74) (-542.2, -144.5, 105.9, -1.74) (-541.4, -138, 106.7, -1.74) (-540.3, -128.2, 105.9, -1.74) (-539.6, -121.6, 105.9, -1.74) (-534.3, -122.2, 105.7, -1.74) (-534.7, -125.8, 105.7, -1.74) (-535.1, -129, 105.7, -1.74) (-536.3, -139.5, 106.5, -1.74) (-537.1, -146.5, 106.1, -1.74) (-536.7, -143, 105.5, -1.74) (-531.4, -140.5, 105.7, -1.74) (-529.1, -119.6, 106.3, -1.74) (-524.4, -127.1, 105.7, -1.74) (-526, -141.3, 105.7, -1.74)
- Diamond Sword, DropPoints / Random: (-551.6, -71.1, 61.8, -1.7) (-484.4, -38.3, 50.9, -1.74) (-510.7, -203.9, 57.4, -1.72) (-447, -244.8, 53.4, -0.82) (-491.5, -161.1, 81.1, -0.9) (-366.5, -115.6, 39.2, -1.94) (-533.6, -122.2, 91.9, -1.66) (-536.4, -144.5, 91.9, -1.72)

### Viewpoints (8)

The mission's observer cameras, for comparing a rebuild with the original.

| Camera | Position x, y, z | Pitch (negative looks down) | Heading rz |
| --- | --- | --- | --- |
| Blood Eagle Camera 1 | 91.24, -58.01, 117.56 | -0.346 | 2.035 |
| Blood Eagle Camera 2 | 49.36, -131.46, 109.53 | -0.542 | 0.538 |
| Midfield Camera 1 | -69.26, -166.78, 95.78 | -0.4 | -0.86 |
| Midfield Camera 2 | -307.96, -308.94, 60.21 | -0.14 | 0.514 |
| Diamond Sword Camera 1 | -581.68, -182, 109.9 | -0.388 | -1.185 |
| Diamond Sword Camera 2 | -541.62, -145.59, 104.59 | -0.278 | -0.854 |
| Midfield Camera 3 | -402.86, -37.48, 106.72 | -0.358 | 2.425 |
| Midfield Camera 4 | -151.11, 59.41, 60.07 | -0.15 | -2.612 |

## 5. Buildings

Sizes are in the model's own axes before its rotation. Textures are listed with their layer in `interiors.png` and the area they cover, largest first. The full geometry, inside and out, is in `interiors.bin` (section 8).

| Model | Placed | Size x × y × z | Min corner | Max corner | Triangles | Textures (layer, m²) |
| --- | --- | --- | --- | --- | --- | --- |
| tank5 | 2 | 25.5 × 23.5 × 56 | -12.8, -11.8, 0 | 12.8, 11.8, 56 | 1264 | iconcretebock.bmp (11, 4662), light_dark.bmp (2, 1228), base.emblem5.bmp (13, 920), icoil.bmp (4, 826), idkmetalstrip.bmp (5, 752), iltconcrete.bmp (14, 524), base_steel.bmp (0, 426), dark_ft.bmp (6, 338), idkmetal.bmp (7, 316), base_rock.bmp (10, 306), iltwindow1.bmp (1, 246), iltmetalstrip.bmp (3, 100), ext_iron8.bmp (8, 60), ivent.bmp (12, 38), base.emblem8.bmp (9, 23) |
| tank3 | 2 | 70 × 34 × 40 | -35, -17, 0 | 35, 17, 40 | 962 | iltconcrete.bmp (14, 6040), ext_grey9.bmp (15, 3697), iconcretebock.bmp (11, 2124), light_dark.bmp (2, 1393), base.emblem2.bmp (18, 1088), ext_grey2.bmp (17, 621), droppheonix5.bmp (16, 372), base_steel.bmp (0, 49) |
| mis_ob3 | 6 | 10 × 10 × 8 | -5, -5, 0 | 5, 5, 8 | 72 | ext_grey9.bmp (15, 206), ext_grey3.bmp (19, 105), base_rock.bmp (10, 4) |

## 6. Shapes

What each object type in section 4 is. Sizes are at rest, before rotation. The geometry is in `shapes.bin` (section 8) under the shape name; a dash means that file does not have it.

| Type | What it is | Shape | Size x × y × z | Textures (layer) |
| --- | --- | --- | --- | --- |
| TowerSwitch | Switch a player touches to capture the place for their team | tower | 1 × 1 × 2.1 | ext_grey10.bmp (66), base.flag.bmp (72), light00.bmp (67) |
| MortarTurret | Turret that lobs mortar rounds | mortar_turret | 2.2 × 2.9 × 3.5 | base_tex.bmp (5), id_flrgun.bmp (7), scorp1.bmp (6), mortar1.bmp (8) |
| MediumPulseSensor | Medium sensor that reveals enemies in range | sensor_pulse_med | 3.7 × 2.1 × 4.8 | tekpanel.bmp (9), radar.bmp (13), supply.bmp (11), cylinder_tex.bmp (10) |
| Generator | Main generator; the equipment it powers stops working when it is destroyed | generator | 2.6 × 3.5 × 3 | pwrgenr1.bmp (2), pglite00.bmp (25), blite04.bmp (26), blue_blink0.bmp (20) |
| InventoryStation | Station where players change armor, weapons and packs | inventory_sta | 5.2 × 1.8 × 3.6 | amoncmd.bmp (4), amocmd00.bmp (35), sat_up.bmp (42), invtpnl1.bmp (41), red_blink0.bmp (36), blue_blink0.bmp (20) |
| CommandStation | Station with the commander map, for giving orders and controlling turrets | cmdpnl | 1.5 × 0.5 × 1.9 | amoncmd.bmp (4), cmdlite01.bmp (43), cmdpnl01.bmp (44), amocmd00.bmp (35), pwrgenr1.bmp (2), grn_blink0.bmp (45), blue_blink0.bmp (20) |
| RocketTurret | Turret that fires missiles | missileturret | 3.1 × 4.3 × 5.7 | base_tex.bmp (5), missleturret.bmp (97), shinny_tech.bmp (96), scorp1.bmp (6), tech_plate.bmp (12) |
| PlasmaTurret | Turret that fires plasma | hellfiregun | 2.2 × 4.4 × 4.2 | redbrown_tex.bmp (0), pwrgenr1.bmp (2), amoncmd.bmp (4), hacgun.bmp (3), launcher.bmp (1) |
| AmmoStation | Station that refills ammo | ammounit | 4.4 × 1.7 × 2.4 | amoncmd.bmp (4), amocmd00.bmp (35), redbrown_tex.bmp (0), amun01.bmp (34), red_blink0.bmp (36), blue_blink0.bmp (20) |
| IndoorTurret | Small turret mounted inside a base | indoorgun | 1 × 1 × 1.5 | id_flrgun.bmp (7) |

## 7. Textures

Colours are the mean of each texture, for picking or generating replacements without the images.

### Ground tiles (49)

Image: https://clanorb.com/images/tribes/maps/noquarter/tiles.png. Cells are 64 × 64 px, 16 to a row, numbered from 0 at the top left. One tile covers one 8 × 8 m square.

| Tile | Bitmap | Colour | Share of the ground |
| --- | --- | --- | --- |
| 0 | acccc1.bmp | #e7ca8d | 0.08% |
| 1 | acccc2.bmp | #e8cb8d | 0.06% |
| 2 | acccc3.bmp | #e7cb8d | 0.07% |
| 3 | acccc4.bmp | #e7ca8d | 0.07% |
| 4 | acccc5.bmp | #e8cb8e | 0.06% |
| 5 | accdd.bmp | #d3bb86 | 0.8% |
| 6 | accgg.bmp | #918c5b | 0.16% |
| 7 | accrr.bmp | #e8cd97 | 0.01% |
| 8 | acddd.bmp | #cab583 | 1.64% |
| 9 | acdgg.bmp | #888557 | 0.59% |
| 10 | acdrr.bmp | #dfc693 | 0.02% |
| 11 | acgdd.bmp | #aea071 | 0.25% |
| 12 | acggg.bmp | #6a7045 | 0.1% |
| 13 | acrdd.bmp | #d4bc8a | 0.01% |
| 14 | acrgg.bmp | #918d5f | <0.01% |
| 15 | acrrr.bmp | #e9cf9b | 0.02% |
| 16 | adccc.bmp | #e1c58b | 0.37% |
| 17 | adddd.bmp | #c5b081 | 1.46% |
| 18 | adddd1.bmp | #c7b282 | 1.3% |
| 19 | adddd2.bmp | #c3af80 | 1.36% |
| 20 | adddd3.bmp | #c6b282 | 1.34% |
| 21 | adddd4.bmp | #c4b081 | 1.22% |
| 22 | addgg.bmp | #818055 | 10.58% |
| 23 | addrr.bmp | #d8c191 | 0.09% |
| 24 | adgcc.bmp | #bba975 | 0.16% |
| 25 | adggg.bmp | #646b42 | 10.38% |
| 26 | adgrr.bmp | #bcad7e | 0.06% |
| 27 | adrcc.bmp | #e1c68e | 0.02% |
| 28 | adrgg.bmp | #8b885c | 0.05% |
| 29 | adrrr.bmp | #e2ca98 | 0.17% |
| 30 | agccc.bmp | #d1ba80 | 0.07% |
| 31 | agddd.bmp | #b3a476 | 5.82% |
| 32 | agggg.bmp | #4e5c34 | 10.33% |
| 33 | agggg1.bmp | #515e36 | 9.56% |
| 34 | agggg2.bmp | #4d5b33 | 10.26% |
| 35 | agggg3.bmp | #516036 | 10.37% |
| 36 | agggg4.bmp | #536036 | 10.48% |
| 37 | agggg5.bmp | #4f5d34 | 9.15% |
| 38 | agrrr.bmp | #cfbc8c | 0.31% |
| 39 | arccc.bmp | #e7cb90 | 0.01% |
| 40 | arddd.bmp | #cab585 | 0.07% |
| 41 | argdd.bmp | #b8a87a | 0.02% |
| 42 | arggg.bmp | #676e45 | 0.21% |
| 43 | arrgg.bmp | #a79e71 | 0.21% |
| 44 | arrrr.bmp | #e9d09e | 0.14% |
| 45 | arrrr1.bmp | #e9d09e | 0.11% |
| 46 | arrrr2.bmp | #ead09f | 0.13% |
| 47 | arrrr3.bmp | #ead19f | 0.13% |
| 48 | arrrr4.bmp | #ead19f | 0.11% |

### Building textures (20)

Image: https://clanorb.com/images/tribes/maps/noquarter/interiors.png. Cells are 256 × 256 px, 8 to a row, numbered from 0 at the top left. Smaller bitmaps are stretched to fill their cell.

| Layer | Bitmap | Colour |
| --- | --- | --- |
| 0 | base_steel.bmp | #6e6e6e |
| 1 | iltwindow1.bmp | #3f3c3a |
| 2 | light_dark.bmp | #c5bcaf |
| 3 | iltmetalstrip.bmp | #525150 |
| 4 | icoil.bmp | #3a302d |
| 5 | idkmetalstrip.bmp | #383636 |
| 6 | dark_ft.bmp | #757779 |
| 7 | idkmetal.bmp | #434343 |
| 8 | ext_iron8.bmp | #848584 |
| 9 | base.emblem8.bmp | #757676 |
| 10 | base_rock.bmp | #4e4e50 |
| 11 | iconcretebock.bmp | #6a6a6a |
| 12 | ivent.bmp | #4a4846 |
| 13 | base.emblem5.bmp | #464646 |
| 14 | iltconcrete.bmp | #6e6e6e |
| 15 | ext_grey9.bmp | #636363 |
| 16 | droppheonix5.bmp | #7a5a47 |
| 17 | ext_grey2.bmp | #6d6d6d |
| 18 | base.emblem2.bmp | #494949 |
| 19 | ext_grey3.bmp | #4d4d4d |

## 8. Files and formats

All binary files are little-endian. They hold the exact building geometry, textures and baked light, which are too large to print here.

- **Terrain**, https://clanorb.com/data/tribes/maps/noquarter/terrain.bin: 327680 bytes, no header. Four arrays follow one another, each with one entry per square in rows of 256 (index = j × 256 + i):
  1. uint16 height of the square's south-west corner: meters = 0.18 + value / 65535 × 85.59
  2. uint8 baked light at that corner; multiply the tile colour by value / 255
  3. uint8 tile number
  4. uint8 flags: bits 0 to 2 turn the tile (0 to 7 are the letters `a` to `h` in section 9); any of bits 3 to 5 set means a hole
- **Ground tiles**, https://clanorb.com/images/tribes/maps/noquarter/tiles.png
- **Buildings**, https://clanorb.com/data/tribes/maps/noquarter/interiors.bin: a uint32 JSON length, that many bytes of JSON, padding to a multiple of 4 bytes, then all vertices, then all triangle indices as uint32.
  - A vertex is 12 float32: position x, y, z (y up: game x, height, minus game y); texture u, v; texture layer; normal x, y, z; an unused -1; lightmap x, y in pixels (-1, -1 for none).
  - `models[name]` gives `vertex`, `vertices`, `index` and `indices` (firsts and counts). Indices count from the model's own first vertex.
  - `placements` lists every building and every shape that `shapes.bin` has: `pos` (game x, y, z), `rot` (rz), optional `tilt` ([rx, ry]) and `light`.
  - u and v are in whole textures and repeat. v = 0 is the top of the image.
- **Building textures**, https://clanorb.com/images/tribes/maps/noquarter/interiors.png
- **Building lightmaps**, https://clanorb.com/images/tribes/maps/noquarter/lightmaps.png: multiply the texture by the lightmap at pixel (lightmap x, lightmap y + the placement's `light`).
- **Shapes**, https://clanorb.com/data/tribes/base/shapes.bin: the same layout as the buildings file and shared by every map, but vertices are in game axes (z up) and relative to a part. The tenth float is the part's number in `shapes[name].nodes`. Rotate by the node's quaternion `rot` (x, y, z, w), add its `pos`, then do the same with each `parent` until it is -1.
- **Shape textures** in this map's palette, https://clanorb.com/images/tribes/base/shapes/alien.day.png: 256 × 256 px cells, 8 to a row.

This Node script (18 or later, no packages, saved as `.mjs`) downloads the files and writes `noquarter.obj`: one terrain block and every building in place, in game axes (z up). Materials are named `tile_<number>` and `layer_<number>` after the tables in section 7, and each expects its own cell of the image as a repeating texture.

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
const ground = await get('https://clanorb.com/data/tribes/maps/noquarter/terrain.bin');
const heights = new Uint16Array(ground, 0, AREA);
const tiles = new Uint8Array(ground, AREA * 3, AREA);
const flags = new Uint8Array(ground, AREA * 4, AREA);
const corner = (i, j) => [
	ORIGIN + i * 8,
	ORIGIN + j * 8,
	0.18 + (heights[(j % SIZE) * SIZE + (i % SIZE)] / 65535) * 85.59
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

const file = await get('https://clanorb.com/data/tribes/maps/noquarter/interiors.bin');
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
writeFileSync('noquarter.obj', lines.join('\n'));
```

## 9. Terrain

- The ground is a grid of 256 × 256 squares of 8 m. Corner (i, j) is at x = -3072 + 8i, y = -3072 + 8j.
- The block repeats every 2048 m in both directions without end, so wrap i and j into 0 to 255.
- Heights run from 0.18 to 85.77 m and are linear between corners.
- There are no holes.

In the grids below, each row starts with its y and columns run west to east under their x. Rows run south to north down the page.

### Heights of the whole block, every 32 m

In whole meters.

```
y\x -3072 -3040 -3008 -2976 -2944 -2912 -2880 -2848 -2816 -2784 -2752 -2720 -2688 -2656 -2624 -2592 -2560 -2528 -2496 -2464 -2432 -2400 -2368 -2336 -2304 -2272 -2240 -2208 -2176 -2144 -2112 -2080 -2048 -2016 -1984 -1952 -1920 -1888 -1856 -1824 -1792 -1760 -1728 -1696 -1664 -1632 -1600 -1568 -1536 -1504 -1472 -1440 -1408 -1376 -1344 -1312 -1280 -1248 -1216 -1184 -1152 -1120 -1088 -1056
-3072: 33 44 46 38 44 45 50 48 45 41 46 28 12 14 21 26 33 44 46 38 44 45 50 48 45 41 46 28 12 14 21 26 33 44 46 38 44 45 50 48 45 41 46 28 12 14 21 26 33 44 46 38 44 45 50 48 45 41 46 28 12 14 21 26
-3040: 34 34 32 27 33 49 51 55 49 44 38 36 32 25 28 20 34 34 32 27 33 49 51 55 49 44 38 36 32 25 28 20 34 34 32 27 33 49 51 55 49 44 38 36 32 25 28 20 34 34 32 27 33 49 51 55 49 44 38 36 32 25 28 20
-3008: 21 20 19 21 24 49 39 38 44 37 35 35 40 38 25 18 21 20 19 21 24 49 39 38 44 37 35 35 40 38 25 18 21 20 19 21 24 49 39 38 44 37 35 35 40 38 25 18 21 20 19 21 24 49 39 38 44 37 35 35 40 38 25 18
-2976: 22 18 20 25 35 44 39 40 37 29 30 44 36 35 22 19 22 18 20 25 35 44 39 40 37 29 30 44 36 35 22 19 22 18 20 25 35 44 39 40 37 29 30 44 36 35 22 19 22 18 20 25 35 44 39 40 37 29 30 44 36 35 22 19
-2944: 22 19 12 21 27 33 33 34 30 32 37 36 27 26 19 20 22 19 12 21 27 33 33 34 30 32 37 36 27 26 19 20 22 19 12 21 27 33 33 34 30 32 37 36 27 26 19 20 22 19 12 21 27 33 33 34 30 32 37 36 27 26 19 20
-2912: 33 17 19 26 26 24 25 29 34 39 48 47 39 35 31 38 33 17 19 26 26 24 25 29 34 39 48 47 39 35 31 38 33 17 19 26 26 24 25 29 34 39 48 47 39 35 31 38 33 17 19 26 26 24 25 29 34 39 48 47 39 35 31 38
-2880: 41 34 33 32 26 15 21 29 39 42 46 50 54 51 52 47 41 34 33 32 26 15 21 29 39 42 46 50 54 51 52 47 41 34 33 32 26 15 21 29 39 42 46 50 54 51 52 47 41 34 33 32 26 15 21 29 39 42 46 50 54 51 52 47
-2848: 41 41 37 45 37 23 20 26 30 48 43 39 40 43 44 42 41 41 37 45 37 23 20 26 30 48 43 39 40 43 44 42 41 41 37 45 37 23 20 26 30 48 43 39 40 43 44 42 41 41 37 45 37 23 20 26 30 48 43 39 40 43 44 42
-2816: 35 38 38 41 29 28 36 30 27 35 39 45 37 41 41 38 35 38 38 41 29 28 36 30 27 35 39 45 37 41 41 38 35 38 38 41 29 28 36 30 27 35 39 45 37 41 41 38 35 38 38 41 29 28 36 30 27 35 39 45 37 41 41 38
-2784: 32 40 41 44 31 25 25 26 20 24 29 38 43 44 44 45 33 40 41 44 31 25 25 26 20 24 29 38 43 44 44 45 33 40 41 44 31 25 25 26 20 24 29 38 43 44 44 45 33 40 41 44 31 25 25 26 20 24 29 38 43 44 44 45
-2752: 42 48 54 40 34 30 28 23 15 12 17 28 35 44 44 43 42 48 54 40 34 30 28 23 15 12 17 28 35 44 44 43 42 48 54 40 34 30 28 23 15 12 17 28 35 44 44 43 42 48 54 40 34 30 28 23 15 12 17 28 35 44 44 43
-2720: 45 55 54 44 44 36 31 22 7 3 9 13 22 29 35 39 45 55 54 44 44 36 31 22 7 3 9 13 22 29 35 39 45 55 54 44 44 36 31 22 7 3 9 13 22 29 35 39 45 55 54 44 44 36 31 22 7 3 9 13 22 29 35 39
-2688: 48 55 51 44 48 42 40 22 7 9 9 9 10 20 23 32 47 54 50 46 48 42 38 23 7 9 9 9 10 20 23 32 47 55 51 44 48 42 40 22 7 9 9 9 10 20 23 32 47 55 51 44 48 42 40 22 7 9 9 9 10 20 23 32
-2656: 48 51 54 47 41 36 34 16 3 12 17 16 14 13 27 40 46 52 53 46 40 37 32 16 3 12 17 16 14 13 27 40 47 51 54 47 41 36 34 16 3 12 17 16 14 13 27 40 47 51 54 47 41 36 34 16 3 12 17 16 14 13 27 40
-2624: 41 45 54 46 37 35 21 20 20 19 15 13 12 14 18 29 41 45 52 45 38 34 23 20 20 19 15 13 12 14 18 29 41 45 54 46 37 35 21 20 20 19 15 13 12 14 18 29 41 45 54 46 37 35 21 20 20 19 15 13 12 14 18 29
-2592: 34 43 52 42 49 41 35 37 35 29 28 18 16 16 17 28 33 43 51 42 47 41 36 38 35 29 28 18 16 16 17 28 33 43 52 42 49 41 35 37 35 29 28 18 16 16 17 28 33 43 52 42 49 41 35 37 35 29 28 18 16 16 17 28
-2560: 33 44 46 39 43 44 49 48 45 41 46 29 17 16 21 26 35 43 45 37 41 44 48 48 45 44 44 30 13 15 21 26 33 44 46 39 43 44 49 48 45 41 46 29 13 15 21 26 33 44 46 39 43 44 49 48 45 41 46 29 13 15 21 26
-2528: 34 34 32 27 33 49 51 55 49 44 38 36 32 26 26 22 33 34 30 27 34 52 56 58 55 58 55 50 32 25 28 20 34 34 32 27 33 49 51 55 49 44 38 36 32 25 28 20 34 34 32 27 33 49 51 55 49 44 38 36 32 25 28 20
-2496: 21 20 19 21 24 49 39 38 44 37 35 36 39 38 24 20 24 22 21 22 28 52 49 50 54 59 63 53 40 38 25 18 21 20 19 21 24 49 39 38 44 37 35 35 40 38 25 18 21 20 19 21 24 49 39 38 44 37 35 35 40 38 25 18
-2464: 22 18 20 25 35 43 39 40 36 29 32 42 38 33 22 20 20 18 18 24 35 46 49 53 52 52 53 57 40 32 22 19 21 18 20 25 35 43 39 40 36 29 30 44 36 35 22 19 21 18 20 25 35 43 39 40 36 29 30 44 36 35 22 19
-2432: 22 19 12 21 27 33 33 34 30 32 36 37 30 28 20 21 22 19 13 20 30 38 43 49 48 48 47 43 31 28 20 21 21 19 12 21 29 32 33 34 30 32 37 37 27 26 19 20 21 19 12 21 27 33 33 34 30 32 37 37 27 26 19 20
-2400: 33 17 19 26 26 24 25 29 34 39 45 46 40 40 37 40 36 26 25 28 26 29 36 38 44 48 56 51 41 35 32 35 32 20 19 26 25 24 25 29 34 39 48 47 39 35 31 38 33 17 19 26 26 24 25 29 34 39 48 47 39 35 31 38
-2368: 41 34 33 32 26 15 21 29 39 43 46 50 51 53 58 56 51 44 43 38 28 23 28 33 37 47 57 56 52 49 50 48 41 34 33 32 26 16 20 30 39 43 46 50 54 51 52 47 41 34 33 32 26 15 21 29 39 42 46 50 54 51 52 47
-2336: 41 41 37 45 37 23 20 26 31 46 42 41 41 49 54 56 56 54 47 58 44 33 25 16 21 28 40 34 38 41 45 42 42 40 37 45 36 22 20 27 31 46 43 39 40 43 44 42 41 41 37 45 37 23 20 26 30 48 43 39 40 43 44 42
-2304: 35 38 38 41 29 28 33 30 28 35 38 44 37 47 49 53 54 53 50 53 48 36 28 19 10 19 23 33 32 38 40 38 36 40 40 41 29 28 34 32 27 35 39 45 37 41 41 38 35 38 38 41 29 28 36 30 27 35 39 45 37 41 41 38
-2272: 32 40 41 44 31 25 27 27 23 25 32 40 45 53 58 64 51 57 54 63 55 48 34 38 32 17 19 18 34 36 43 44 38 48 51 52 38 32 33 33 23 23 29 38 43 44 44 45 33 40 41 44 31 25 25 26 20 24 29 38 43 44 44 45
-2240: 42 48 53 40 34 30 28 23 15 14 20 30 39 55 64 64 59 64 66 55 55 60 51 56 52 31 15 21 27 40 44 48 49 61 70 58 49 44 42 30 16 12 18 27 35 44 44 43 42 48 53 40 34 30 28 22 15 12 17 28 35 44 44 43
-2208: 45 55 54 44 44 36 32 23 6 5 12 19 28 49 61 76 73 85 69 55 48 69 66 70 63 50 33 35 38 40 42 52 65 80 74 68 65 57 46 30 9 6 9 15 22 29 35 39 45 55 54 44 44 36 31 22 7 3 9 13 22 29 35 39
-2176: 48 55 51 44 48 42 39 22 7 10 13 14 18 39 55 64 83 82 64 44 36 48 65 68 73 63 56 52 50 44 39 57 82 83 70 69 75 64 52 31 10 9 11 9 10 20 23 32 47 55 51 44 48 42 40 22 7 9 9 9 10 20 23 32
-2144: 48 51 54 47 41 36 33 16 4 13 19 20 22 40 59 77 75 80 66 41 30 39 53 60 63 70 71 64 49 50 48 59 64 79 76 71 65 61 49 27 11 13 15 13 14 13 27 40 47 51 54 47 41 36 34 16 3 12 17 16 14 13 27 40
-2112: 41 45 54 46 37 35 22 20 20 21 19 16 17 33 49 56 54 58 60 43 29 31 44 45 49 58 64 64 54 53 51 50 45 60 73 67 60 56 44 32 20 19 15 13 12 14 18 29 41 45 54 46 37 35 21 20 20 19 15 13 12 14 18 29
-2080: 34 49 58 47 49 41 36 37 35 31 29 20 19 30 35 44 41 51 54 37 33 20 25 30 46 48 44 42 42 49 55 48 36 49 63 60 64 59 51 46 35 29 28 18 16 16 17 28 33 43 52 42 49 41 35 37 35 29 28 18 16 16 17 28
-2048: 33 50 58 44 43 44 49 48 45 41 43 29 16 17 22 28 35 44 45 32 29 20 16 28 34 36 37 26 21 35 50 43 35 40 48 47 56 56 56 52 45 41 46 29 13 15 21 26 33 44 46 39 43 44 49 48 45 41 46 29 13 15 21 26
-2016: 34 46 44 38 33 52 54 59 50 44 39 36 32 26 25 23 32 34 30 23 25 22 19 15 20 15 24 16 26 32 34 30 26 30 32 35 45 60 58 57 49 44 38 36 32 25 28 20 34 34 32 27 33 49 51 55 49 44 38 36 32 25 28 20
-1984: 21 26 31 27 24 52 45 42 43 37 35 36 38 37 24 19 24 21 21 21 27 31 27 20 11 12 13 19 26 28 26 15 19 20 23 26 34 56 47 42 44 37 35 35 40 38 25 18 21 20 19 21 24 49 39 38 44 37 35 35 40 38 25 18
-1952: 22 24 26 31 35 47 43 43 36 29 32 42 37 33 22 20 21 18 19 24 34 35 36 23 17 17 20 26 31 24 20 18 19 18 20 25 38 46 43 44 37 29 30 44 36 35 22 19 22 18 20 25 35 44 39 40 37 29 30 44 36 35 22 19
-1920: 22 19 12 21 27 33 33 34 30 32 36 36 30 28 20 21 21 18 11 20 29 32 33 33 27 30 36 36 30 27 19 21 21 19 12 19 29 32 33 34 30 32 37 36 27 26 19 20 22 19 12 21 27 33 33 34 30 32 37 36 27 26 19 20
-1888: 33 17 19 26 26 24 25 29 34 39 46 46 40 39 36 39 30 22 19 26 25 24 25 29 34 38 46 46 40 35 32 35 31 21 19 25 25 24 25 29 34 39 48 47 39 35 31 38 33 17 19 26 26 24 25 29 34 39 48 47 39 35 31 38
-1856: 41 34 33 32 26 15 21 29 39 43 46 51 54 54 60 51 41 34 33 32 26 17 20 29 39 42 46 50 54 51 52 47 40 34 32 33 26 16 21 29 39 42 46 50 54 51 52 47 41 34 33 32 26 15 21 29 39 42 46 50 54 51 52 47
-1824: 41 41 37 45 37 23 20 26 31 46 42 40 40 47 48 61 56 63 43 57 41 29 22 27 30 48 43 39 40 43 44 42 42 40 38 42 36 22 20 26 30 48 43 39 40 43 44 42 41 41 37 45 37 23 20 26 30 48 43 39 40 43 44 42
-1792: 35 38 38 41 29 28 36 30 27 35 38 44 37 41 41 53 65 59 51 53 41 34 36 30 27 35 39 45 37 41 39 38 35 38 39 40 29 28 36 30 27 35 39 45 37 41 41 38 35 38 38 41 29 28 36 30 27 35 39 45 37 41 41 38
-1760: 32 40 41 44 31 25 25 26 20 24 30 38 43 44 44 60 48 61 47 57 37 31 25 26 20 24 29 38 43 44 43 44 33 40 41 42 31 25 25 26 20 24 29 38 43 44 44 45 33 40 41 44 31 25 25 26 20 24 29 38 43 44 44 45
-1728: 42 48 54 40 34 30 28 23 15 12 17 28 35 44 44 43 42 48 54 40 34 30 28 23 15 12 17 28 35 44 44 43 42 48 52 41 34 30 28 23 15 12 17 28 35 44 44 43 42 48 54 40 34 30 28 23 15 12 17 28 35 44 44 43
-1696: 45 55 54 44 44 36 31 22 7 3 9 13 22 29 35 39 45 55 54 44 44 36 31 22 7 3 9 13 22 29 35 39 45 55 53 45 45 38 32 23 7 3 9 13 22 29 35 39 45 55 54 44 44 36 31 22 7 3 9 13 22 29 35 39
-1664: 48 55 51 44 48 42 40 22 7 9 9 9 10 20 23 32 47 55 51 44 48 42 40 22 7 9 9 9 10 20 23 32 47 55 51 44 48 42 40 22 7 9 9 9 10 20 23 32 47 55 51 44 48 42 40 22 7 9 9 9 10 20 23 32
-1632: 48 51 54 47 41 36 34 16 3 12 17 16 14 13 27 40 47 51 54 47 41 36 34 16 3 12 17 16 14 13 27 40 47 51 54 47 41 36 34 16 3 12 17 16 14 13 27 40 47 51 54 47 41 36 34 16 3 12 17 16 14 13 27 40
-1600: 41 45 54 46 37 35 21 20 20 19 15 13 12 14 18 29 41 45 54 46 37 35 21 20 20 19 15 13 12 14 18 29 41 45 54 46 37 35 21 20 20 19 15 13 12 14 18 29 41 45 54 46 37 35 21 20 20 19 15 13 12 14 18 29
-1568: 34 43 52 42 49 41 35 37 35 29 28 18 16 16 17 28 33 43 52 42 49 41 35 37 35 29 28 18 16 16 17 28 33 43 52 42 49 41 35 37 35 29 28 18 16 16 17 28 33 43 52 42 49 41 35 37 35 29 28 18 16 16 17 28
-1536: 33 44 46 39 43 44 49 48 45 41 46 29 13 15 21 26 33 44 46 39 43 44 49 48 45 41 46 29 13 15 21 26 33 44 46 39 43 44 49 48 45 41 46 29 13 15 21 26 33 44 46 39 43 44 49 48 45 41 46 29 13 15 21 26
-1504: 34 34 32 27 33 49 51 55 49 44 38 36 32 25 28 20 34 34 32 27 33 49 51 55 49 44 38 36 32 25 28 20 34 34 32 27 33 49 51 55 49 44 38 36 32 25 28 20 34 34 32 27 33 49 51 55 49 44 38 36 32 25 28 20
-1472: 21 20 19 21 24 49 39 38 44 37 35 35 40 38 25 18 21 20 19 21 24 49 39 38 44 37 35 35 40 38 25 18 21 20 19 21 24 49 39 38 44 37 35 35 40 38 25 18 21 20 19 21 24 49 39 38 44 37 35 35 40 38 25 18
-1440: 22 18 20 25 35 44 39 40 37 29 30 44 36 35 22 19 22 18 20 25 35 44 39 40 37 29 30 44 36 35 22 19 22 18 20 25 35 44 39 40 37 29 30 44 36 35 22 19 22 18 20 25 35 44 39 40 37 29 30 44 36 35 22 19
-1408: 22 19 12 21 27 33 33 34 30 32 37 36 27 26 19 20 22 19 12 21 27 33 33 34 30 32 37 36 27 26 19 20 22 19 12 21 27 33 33 34 30 32 37 36 27 26 19 20 22 19 12 21 27 33 33 34 30 32 37 36 27 26 19 20
-1376: 33 17 19 26 26 24 25 29 34 39 48 47 39 35 31 38 33 17 19 26 26 24 25 29 34 39 48 47 39 35 31 38 33 17 19 26 26 24 25 29 34 39 48 47 39 35 31 38 33 17 19 26 26 24 25 29 34 39 48 47 39 35 31 38
-1344: 41 34 33 32 26 15 21 29 39 42 46 50 54 51 52 47 41 34 33 32 26 15 21 29 39 42 46 50 54 51 52 47 41 34 33 32 26 15 21 29 39 42 46 50 54 51 52 47 41 34 33 32 26 15 21 29 39 42 46 50 54 51 52 47
-1312: 41 41 37 45 37 23 20 26 30 48 43 39 40 43 44 42 41 41 37 45 37 23 20 26 30 48 43 39 40 43 44 42 41 41 37 45 37 23 20 26 30 48 43 39 40 43 44 42 41 41 37 45 37 23 20 26 30 48 43 39 40 43 44 42
-1280: 35 38 38 41 29 28 36 30 27 35 39 45 37 41 41 38 35 38 38 41 29 28 36 30 27 35 39 45 37 41 41 38 35 38 38 41 29 28 36 30 27 35 39 45 37 41 41 38 35 38 38 41 29 28 36 30 27 35 39 45 37 41 41 38
-1248: 32 40 41 44 31 25 25 26 20 24 29 38 43 44 44 45 33 40 41 44 31 25 25 26 20 24 29 38 43 44 44 45 33 40 41 44 31 25 25 26 20 24 29 38 43 44 44 45 33 40 41 44 31 25 25 26 20 24 29 38 43 44 44 45
-1216: 42 48 54 40 34 30 28 23 15 12 17 28 35 44 44 43 42 48 54 40 34 30 28 23 15 12 17 28 35 44 44 43 42 48 54 40 34 30 28 23 15 12 17 28 35 44 44 43 42 48 54 40 34 30 28 23 15 12 17 28 35 44 44 43
-1184: 45 55 54 44 44 36 31 22 7 3 9 13 22 29 35 39 45 55 54 44 44 36 31 22 7 3 9 13 22 29 35 39 45 55 54 44 44 36 31 22 7 3 9 13 22 29 35 39 45 55 54 44 44 36 31 22 7 3 9 13 22 29 35 39
-1152: 48 55 51 44 48 42 40 22 7 9 9 9 10 20 23 32 47 55 51 44 48 42 40 22 7 9 9 9 10 20 23 32 47 55 51 44 48 42 40 22 7 9 9 9 10 20 23 32 47 55 51 44 48 42 40 22 7 9 9 9 10 20 23 32
-1120: 48 51 54 47 41 36 34 16 3 12 17 16 14 13 27 40 47 51 54 47 41 36 34 16 3 12 17 16 14 13 27 40 47 51 54 47 41 36 34 16 3 12 17 16 14 13 27 40 47 51 54 47 41 36 34 16 3 12 17 16 14 13 27 40
-1088: 41 45 54 46 37 35 21 20 20 19 15 13 12 14 18 29 41 45 54 46 37 35 21 20 20 19 15 13 12 14 18 29 41 45 54 46 37 35 21 20 20 19 15 13 12 14 18 29 41 45 54 46 37 35 21 20 20 19 15 13 12 14 18 29
-1056: 34 43 52 42 49 41 35 37 35 29 28 18 16 16 17 28 33 43 52 42 49 41 35 37 35 29 28 18 16 16 17 28 33 43 52 42 49 41 35 37 35 29 28 18 16 16 17 28 33 43 52 42 49 41 35 37 35 29 28 18 16 16 17 28
```

### Heights of the play area, every 8 m

Full detail, in decimeters (234 is 23.4 m).

```
y\x -600 -592 -584 -576 -568 -560 -552 -544 -536 -528 -520 -512 -504 -496 -488 -480 -472 -464 -456 -448 -440 -432 -424 -416 -408 -400 -392 -384 -376 -368 -360 -352 -344 -336 -328 -320 -312 -304 -296 -288 -280 -272 -264 -256 -248 -240 -232 -224 -216 -208 -200 -192 -184 -176 -168 -160 -152 -144 -136 -128 -120 -112 -104 -96 -88 -80 -72 -64 -56 -48 -40 -32 -24 -16 -8 0 8 16 24 32 40 48 56 64 72 80 88 96 104 112 120 128 136 144
-480: 257 257 261 263 245 230 217 224 250 283 312 326 339 357 348 339 342 336 323 300 278 266 268 270 270 279 303 339 390 439 485 519 539 549 552 559 548 543 560 578 586 572 558 554 556 560 565 577 586 585 571 550 541 537 528 500 459 416 360 321 307 307 267 254 253 260 260 280 272 227 213 203 233 279 314 337 340 354 376 345 344 350 330 319 283 243 241 267 255 250 273 331 381 430
-472: 289 281 275 263 247 232 220 223 244 281 304 309 311 307 300 297 295 287 270 258 250 253 259 262 260 265 289 323 377 434 486 523 543 548 546 546 532 528 538 548 557 556 552 552 554 555 568 590 607 612 600 587 577 564 541 504 469 418 373 346 350 359 326 281 278 278 274 278 258 241 211 203 230 278 320 320 320 333 299 278 288 288 284 264 247 209 233 276 276 250 267 303 372 418
-464: 318 299 277 254 236 223 219 221 242 277 292 275 266 266 265 261 248 235 230 232 238 246 251 249 245 251 273 306 362 425 480 520 539 541 535 530 510 504 507 515 531 541 543 547 547 550 569 596 619 632 632 631 610 574 534 499 470 421 382 340 375 386 381 349 318 304 281 255 240 240 228 220 224 278 303 289 262 262 266 260 253 236 210 201 221 221 246 258 266 247 247 290 343 402
-456: 341 310 277 245 220 205 202 208 237 268 265 247 239 240 238 228 219 212 213 220 228 235 236 232 231 238 263 294 353 416 474 514 531 531 522 505 489 485 490 499 516 524 535 542 542 547 567 594 617 631 645 649 620 570 531 510 475 435 403 379 412 386 370 370 345 316 281 235 201 198 214 218 224 281 299 239 218 224 236 230 202 195 194 194 228 255 257 250 227 221 244 258 313 394
-448: 357 325 281 243 209 188 186 200 225 243 243 238 232 227 222 217 213 209 207 206 217 223 222 217 214 222 247 283 345 413 475 518 532 529 515 493 485 489 491 498 505 521 538 544 542 538 558 587 607 621 638 633 614 580 550 529 495 454 420 401 400 390 384 376 355 322 283 247 201 162 167 185 216 259 259 210 214 208 209 199 198 191 190 192 218 236 236 209 198 198 232 243 286 375
-440: 372 332 282 238 201 182 182 197 219 232 236 232 224 216 210 207 204 200 199 200 207 215 218 214 214 225 257 293 351 414 472 510 523 522 515 505 500 499 497 502 519 537 545 544 540 542 568 581 588 604 606 617 611 593 577 552 520 473 430 405 395 392 389 382 361 324 282 245 203 133 133 160 196 250 241 227 225 221 205 207 213 213 213 201 200 208 208 179 174 193 225 275 324 392
-432: 374 328 275 233 203 186 187 200 215 226 230 225 215 206 200 197 193 190 191 195 207 220 225 225 229 245 275 310 361 415 465 498 510 512 512 519 517 513 514 524 534 532 530 537 540 554 567 573 581 579 585 595 602 599 591 573 544 494 437 403 389 385 385 379 355 317 275 235 192 153 162 186 207 238 242 240 227 210 181 194 207 218 196 181 197 202 226 223 201 201 228 304 339 366
-424: 353 312 268 232 208 195 194 202 212 219 223 215 205 197 192 188 183 181 184 191 207 223 229 235 247 266 295 329 373 418 458 482 491 494 501 515 517 517 525 535 528 522 523 531 542 551 558 562 552 550 557 565 577 592 589 587 559 510 443 401 380 370 366 357 335 301 261 222 194 174 174 204 219 219 240 235 235 185 168 168 176 176 156 176 211 236 267 255 255 260 277 320 360 381
-416: 316 285 246 224 209 201 200 205 209 210 211 204 196 191 187 181 175 173 177 185 202 213 223 237 256 278 308 346 384 422 451 463 469 476 485 494 501 508 525 534 530 520 516 522 531 540 547 525 511 509 512 527 549 568 578 573 561 520 446 396 363 346 335 325 306 276 247 223 217 195 186 193 212 210 213 214 214 183 180 180 173 161 168 197 203 226 245 245 268 302 314 346 385 393
-408: 280 253 229 212 205 203 204 205 202 200 197 194 191 189 185 178 170 167 169 175 187 199 214 233 255 279 309 348 388 421 438 442 449 461 471 480 486 496 513 527 524 519 516 521 525 533 516 493 481 477 485 499 523 536 547 557 553 521 449 382 342 319 304 294 277 254 227 194 217 217 207 201 217 202 202 199 196 166 182 183 163 143 146 171 189 215 205 211 250 293 318 347 406 408
-400: 254 236 220 206 203 204 204 201 198 194 192 194 195 194 189 179 169 162 160 161 169 186 204 224 245 268 299 341 381 408 416 422 432 444 455 468 470 480 497 509 517 521 522 521 521 508 492 487 482 475 475 489 501 510 518 526 528 492 425 357 320 297 283 271 258 242 215 180 180 203 206 206 205 180 173 173 175 160 198 187 164 135 142 172 175 180 210 221 245 275 306 346 383 421
-392: 248 239 215 204 202 205 205 205 204 200 198 203 208 208 199 185 169 156 147 143 150 169 193 212 228 250 281 322 361 385 395 401 410 423 436 449 455 463 482 496 506 511 513 514 497 480 479 486 481 472 478 483 481 482 481 478 466 431 365 332 308 291 280 269 257 238 213 182 184 215 215 198 189 189 178 188 185 182 182 186 173 162 135 146 149 149 202 215 233 247 272 311 366 397
-384: 267 246 227 201 199 209 212 215 220 210 206 223 233 230 214 192 170 151 141 133 146 164 184 202 221 243 271 298 343 371 379 375 383 401 418 432 439 452 471 488 490 490 487 479 470 461 471 477 473 476 481 471 465 459 445 426 405 372 332 313 303 295 289 276 263 242 218 198 193 208 211 211 213 203 197 212 224 228 213 188 164 140 125 124 112 119 181 214 214 217 230 285 323 345
-376: 297 275 262 234 228 231 233 242 244 236 240 258 263 251 229 203 178 159 147 139 153 171 191 208 225 243 266 288 318 336 347 352 362 378 396 408 408 428 450 458 459 459 454 448 444 451 461 469 476 477 469 472 464 450 427 404 382 361 339 325 326 337 330 307 283 261 246 224 214 218 220 229 230 221 223 236 254 250 220 186 159 136 117 73 74 120 168 180 166 195 219 272 305 322
-368: 332 319 298 279 267 270 274 285 290 282 289 296 290 273 247 217 194 176 168 162 178 197 215 229 239 250 264 278 296 310 321 331 343 358 374 393 399 402 419 429 437 435 432 433 439 449 469 484 483 472 481 494 481 460 437 417 402 387 358 340 354 369 359 330 307 294 272 252 241 245 249 260 265 257 259 269 272 251 226 193 165 149 122 77 77 128 151 173 184 206 237 270 294 293
-360: 366 349 335 319 318 330 342 351 341 332 337 332 318 297 265 236 217 202 201 201 217 236 250 256 258 260 264 269 278 287 298 311 326 341 359 378 384 393 396 409 412 410 417 429 444 456 472 486 480 493 513 529 517 502 479 464 451 426 380 367 377 382 366 344 329 312 297 282 281 293 305 314 303 295 293 296 285 261 232 190 170 164 149 125 142 172 192 233 233 225 241 263 269 258
-352: 385 383 378 371 382 405 416 404 389 373 365 362 349 324 290 263 247 238 240 246 263 277 285 283 278 271 267 261 263 268 278 292 307 322 338 358 372 385 389 381 383 390 413 435 448 456 467 476 498 513 537 560 561 554 540 514 500 468 429 408 399 390 374 353 338 334 327 323 333 355 367 354 339 323 313 321 302 278 237 200 186 180 181 190 226 230 258 264 260 237 240 247 242 232
-344: 421 422 427 433 449 466 467 451 430 403 398 396 383 357 326 303 288 281 286 293 307 315 315 309 297 284 272 258 252 252 260 271 286 301 317 337 353 367 372 375 370 382 411 438 449 457 464 483 504 519 548 581 597 595 575 558 540 503 476 447 425 413 393 370 367 364 365 372 387 404 405 389 368 342 332 334 323 301 258 228 215 208 213 222 239 266 298 296 270 248 244 243 230 214
-336: 469 473 487 497 504 511 508 492 463 438 436 434 420 395 368 349 337 331 334 339 345 345 341 331 315 296 278 258 245 239 241 250 263 281 298 318 331 343 356 370 372 379 406 429 442 456 472 490 509 528 556 592 603 600 586 572 552 537 513 482 457 443 425 416 412 406 417 427 430 437 434 418 389 364 358 356 352 325 293 268 255 249 254 266 286 301 296 306 288 286 257 245 220 198
-328: 523 535 548 554 551 546 543 525 508 490 484 472 454 431 411 397 387 381 379 382 379 371 362 351 333 308 288 263 246 235 232 235 247 266 284 305 312 318 338 359 367 380 385 406 419 448 467 486 504 527 556 582 586 582 575 569 561 550 530 501 480 470 463 460 454 454 463 463 462 463 456 440 418 399 389 384 374 347 321 309 299 290 292 306 326 315 316 311 309 290 270 246 215 192
-320: 551 568 583 579 578 576 569 557 541 525 514 506 490 467 450 442 435 424 418 425 416 394 383 377 359 316 300 277 260 245 233 230 236 249 267 283 290 297 315 334 349 359 363 373 399 431 451 471 492 515 538 566 566 562 548 558 555 547 531 516 491 487 484 488 494 492 497 498 488 487 484 477 455 434 416 409 395 372 351 339 338 326 319 329 329 319 319 321 321 291 290 256 226 195
-312: 546 569 589 590 592 591 586 576 562 548 538 533 518 503 492 479 465 447 430 424 440 436 425 435 396 338 304 308 296 277 258 248 245 250 264 264 255 261 273 288 299 308 317 332 331 362 396 424 443 460 468 496 525 506 506 505 499 487 473 479 465 461 463 469 479 488 496 507 508 507 499 485 470 450 431 422 408 393 383 368 355 337 325 325 331 336 336 368 338 289 267 276 257 229
-304: 530 555 578 583 588 591 588 579 570 561 554 551 544 533 517 496 479 455 441 423 467 492 487 492 452 403 371 357 337 313 290 271 259 257 250 249 238 227 231 237 244 256 270 286 288 300 354 389 405 407 434 458 458 461 465 449 437 430 439 440 432 435 438 445 455 467 484 502 504 499 488 479 463 444 433 428 421 411 394 372 355 336 329 318 361 376 378 402 371 336 315 306 295 263
-296: 516 537 554 564 571 576 575 572 570 566 561 560 554 541 528 519 503 483 467 452 478 511 538 547 525 468 428 402 377 350 322 297 280 258 247 243 230 212 193 189 198 210 227 243 249 285 313 343 351 376 400 439 432 413 394 389 386 401 406 410 407 415 417 424 433 448 463 476 480 476 468 453 440 436 431 424 418 405 392 383 371 360 355 348 370 395 413 436 428 380 351 341 327 283
-288: 505 516 530 540 548 553 557 561 564 563 561 564 553 547 548 545 533 514 493 470 492 534 559 580 559 514 475 440 410 380 351 325 292 269 254 246 226 199 170 156 161 172 190 208 233 265 286 276 305 330 363 399 364 374 354 336 358 377 376 380 384 389 394 409 422 428 441 450 449 445 434 421 419 429 425 415 404 398 401 402 399 391 381 370 384 420 436 448 438 405 378 361 328 294
-280: 491 508 517 520 525 533 541 549 554 555 556 559 553 561 556 552 547 536 517 503 502 518 525 554 568 537 506 467 432 401 374 337 307 285 269 258 227 191 165 146 133 140 158 180 199 226 239 248 250 288 317 353 311 345 318 320 336 349 343 349 347 357 380 402 410 421 429 430 425 418 406 397 404 409 399 398 392 401 402 405 412 414 406 405 393 401 397 420 421 407 388 356 329 303
-272: 492 505 506 505 510 518 529 538 544 547 548 548 563 561 549 547 553 545 526 516 514 512 509 533 564 551 521 479 443 414 375 344 318 299 284 270 231 197 170 147 128 119 129 144 145 161 197 216 233 239 269 293 280 292 295 317 333 329 323 322 323 346 380 397 410 418 418 416 406 399 392 388 390 382 373 375 390 393 390 398 418 421 415 418 407 395 382 397 423 398 382 352 319 288
-264: 484 491 491 496 498 505 519 530 537 540 541 545 559 554 542 543 549 540 517 497 507 523 525 541 546 530 524 481 446 404 369 342 321 303 290 272 240 210 185 162 141 123 111 103 99 136 170 196 219 227 229 265 252 266 297 322 334 327 309 316 322 357 382 393 402 401 405 403 394 390 388 385 380 366 364 362 379 384 384 398 414 417 409 396 396 405 400 404 403 378 364 322 290 270
-256: 475 477 490 492 483 485 511 527 536 536 531 542 560 558 534 529 546 539 506 498 509 516 523 531 527 516 501 483 454 422 388 358 336 316 296 275 255 229 207 185 162 138 117 100 111 137 163 187 209 221 221 231 232 256 290 334 348 336 306 317 337 362 379 382 393 375 396 399 394 390 386 384 379 367 359 361 376 384 386 400 414 416 407 403 412 410 409 410 396 376 348 289 256 247
-248: 479 484 496 506 507 509 518 534 549 549 542 529 550 569 543 521 545 544 507 501 539 536 539 543 559 550 531 503 481 448 413 384 360 336 311 283 285 274 258 239 214 188 159 151 131 145 163 182 200 208 214 213 218 237 271 313 334 332 306 333 332 350 361 369 367 367 375 398 396 392 389 388 381 365 352 360 373 381 392 410 427 431 425 426 430 426 422 417 402 385 354 306 294 285
-240: 498 502 508 522 536 540 544 558 570 560 523 497 517 533 530 529 553 555 517 508 536 563 563 563 582 589 552 525 501 473 440 411 384 357 328 294 306 314 306 289 265 235 221 210 183 159 168 181 190 201 207 210 209 226 248 280 294 308 326 348 343 340 350 353 371 371 374 403 405 404 403 402 389 366 355 358 366 381 403 431 451 453 449 449 449 444 444 439 429 409 374 327 327 290
-232: 517 519 525 545 565 577 586 598 602 564 520 498 498 498 525 550 576 576 527 519 548 576 609 603 612 596 574 541 518 494 470 441 413 385 354 314 327 342 349 337 311 296 279 265 234 202 174 174 182 187 197 199 202 213 224 234 262 301 326 354 347 344 346 358 371 372 373 413 420 424 427 421 401 380 364 362 370 391 423 457 477 480 475 475 478 482 488 485 470 440 399 355 347 308
-224: 530 538 554 576 596 614 628 635 618 575 533 509 496 498 532 572 599 597 557 543 574 603 623 632 614 592 569 551 538 522 499 477 451 424 388 344 356 371 383 381 373 355 335 318 282 245 204 171 168 172 179 187 185 207 202 181 227 271 309 336 344 350 353 357 353 371 395 429 437 445 446 436 417 394 378 377 387 412 446 480 499 507 509 513 520 531 531 515 494 460 419 377 355 336
-216: 553 566 584 602 620 640 657 644 615 573 542 536 526 525 547 575 589 589 584 571 607 626 624 603 627 598 578 562 560 548 530 511 495 464 423 378 390 403 410 426 430 414 394 373 330 280 237 194 157 157 164 177 183 186 179 180 183 249 297 325 339 350 370 381 369 395 427 446 453 458 455 447 429 407 397 401 415 440 470 497 519 536 550 554 572 574 553 527 502 471 432 390 390 389
-208: 573 588 604 619 635 654 654 638 610 571 545 548 557 557 566 575 579 594 599 604 635 638 611 579 592 610 565 566 569 566 554 544 526 498 457 414 425 431 451 465 473 470 453 426 371 320 270 223 180 145 147 155 162 162 174 173 173 219 276 302 324 358 387 411 405 416 440 458 460 460 462 456 440 425 421 431 448 472 497 522 549 575 590 611 620 606 575 540 511 479 447 415 402 402
-200: 575 593 613 632 650 650 644 634 618 587 567 579 593 593 596 596 601 633 647 634 649 631 596 561 569 562 569 563 574 579 579 570 553 527 495 446 455 476 494 506 514 516 507 471 419 363 312 262 214 172 139 133 134 157 179 176 175 202 229 275 317 358 383 403 410 422 441 456 459 465 466 465 457 449 449 459 480 506 536 560 588 621 643 655 653 634 596 559 525 498 478 462 430 430
-192: 567 588 614 641 649 649 649 645 637 620 601 592 605 622 642 642 648 675 681 663 651 625 589 554 541 535 547 549 578 598 610 599 588 565 539 512 521 539 556 563 564 557 541 521 467 415 364 313 263 216 176 147 164 185 203 212 220 236 245 268 305 349 382 397 411 427 438 443 457 469 477 481 481 479 478 492 522 555 585 610 641 667 685 701 692 665 622 580 547 524 506 486 442 433
-184: 558 584 607 636 657 668 671 671 671 663 646 630 661 681 704 711 711 714 714 682 656 622 585 552 543 543 540 551 595 637 643 641 635 628 589 559 575 594 604 606 615 600 579 548 521 474 428 364 310 254 208 195 195 217 237 251 263 268 267 292 311 345 374 395 413 422 430 450 457 474 489 498 503 507 512 535 571 610 645 674 693 710 717 727 719 692 647 609 583 563 545 540 499 499
-176: 549 570 596 629 666 694 709 713 713 707 688 664 700 736 766 783 770 756 729 691 656 618 582 553 551 539 514 536 603 646 668 676 686 666 627 602 622 642 648 645 649 641 604 575 553 536 481 417 357 294 258 242 242 250 274 293 301 300 299 320 335 351 378 401 410 413 425 442 458 476 496 512 523 534 545 575 615 662 703 730 749 747 745 744 735 701 670 643 623 601 589 588 575 565
-168: 534 555 584 618 667 711 737 746 746 740 725 706 727 771 803 833 833 786 745 694 652 613 578 557 544 512 486 513 571 629 667 700 702 682 648 638 657 675 684 677 677 653 627 601 586 562 530 464 400 348 307 286 285 296 309 326 330 332 331 349 363 378 391 402 403 407 416 430 453 477 498 520 539 559 578 614 655 693 737 778 789 780 760 747 730 706 681 668 656 639 626 620 621 606
-160: 519 545 576 611 666 719 753 765 765 760 749 735 749 771 808 852 852 806 746 693 649 609 581 549 514 481 458 480 535 600 662 693 700 689 671 662 681 697 703 700 691 671 652 627 614 590 557 503 455 402 357 333 330 341 349 347 358 361 361 379 393 409 412 400 400 399 405 418 443 472 498 522 552 582 613 650 680 723 766 801 808 795 774 742 723 703 688 684 686 672 663 650 671 665
-152: 504 533 565 604 646 702 746 756 758 753 747 756 774 812 826 843 843 814 760 694 647 612 572 533 496 466 444 458 511 578 630 665 686 694 682 675 693 708 712 706 709 703 686 669 654 634 581 537 514 463 418 383 378 380 381 384 382 390 390 411 428 434 427 412 391 384 389 403 430 462 494 527 561 602 644 684 718 756 789 814 820 812 782 749 728 711 699 706 705 703 709 721 719 668
-144: 479 509 543 590 636 677 718 738 741 741 767 788 802 839 846 847 835 814 753 685 644 597 551 509 474 445 422 436 488 534 573 616 656 675 678 678 696 708 700 700 718 721 716 704 692 653 613 565 546 522 472 438 424 417 418 420 422 419 423 449 455 451 439 417 389 367 373 384 416 453 492 533 577 623 675 724 761 790 811 822 823 805 769 748 729 715 709 711 716 726 739 763 745 695
-136: 449 482 523 565 613 650 665 689 704 749 789 833 844 851 851 837 804 767 708 665 616 567 520 479 445 417 394 409 440 471 508 554 598 634 653 666 686 688 682 693 711 724 726 727 700 678 639 592 578 551 525 493 475 468 465 464 467 467 461 482 478 469 449 420 391 370 359 366 408 452 497 545 596 650 708 764 794 812 823 822 806 757 722 714 716 707 702 704 716 733 746 759 756 689
-128: 425 460 504 551 595 629 642 645 696 750 792 831 846 852 848 820 776 734 686 637 582 531 483 440 409 386 361 359 372 398 436 481 530 579 625 651 666 667 666 676 699 714 724 728 726 703 673 629 613 592 573 556 544 536 525 518 517 517 512 505 508 496 471 437 407 387 386 389 430 476 524 572 621 671 729 815 827 835 839 829 790 721 716 697 694 690 688 691 706 732 753 751 726 689
-120: 421 461 511 561 605 642 636 663 685 759 794 824 843 858 852 818 772 727 676 626 561 513 468 428 397 371 346 338 348 374 411 457 506 556 592 642 658 668 669 681 695 706 716 736 747 739 706 674 659 645 630 609 607 591 572 558 553 542 530 509 514 512 483 450 425 408 405 411 452 499 546 591 632 672 716 771 827 846 846 814 778 735 708 699 688 684 684 691 706 732 739 730 705 675
-112: 429 472 522 576 621 661 680 686 727 761 781 800 820 840 841 829 787 735 677 630 567 507 463 421 384 356 331 321 330 353 389 433 482 518 563 611 635 652 663 668 676 682 692 715 743 748 726 703 694 687 671 658 650 636 610 591 576 557 523 497 512 511 496 471 452 434 430 437 478 523 565 602 634 661 688 716 776 822 826 820 798 759 720 709 700 695 694 696 708 717 716 704 679 656
-104: 437 481 531 586 630 688 709 735 748 771 766 768 783 800 817 817 794 746 691 643 580 520 461 413 375 342 316 308 318 340 372 413 446 488 528 570 598 625 638 639 642 646 657 679 704 720 722 717 714 707 696 689 679 662 641 616 596 560 517 486 499 509 501 490 474 458 455 463 501 540 575 603 625 642 657 666 720 747 781 787 799 783 745 732 719 714 710 708 701 694 691 679 659 641
-96: 439 483 531 587 647 704 745 768 775 774 759 748 752 766 786 796 786 746 702 657 597 536 471 411 367 329 301 299 313 334 364 386 422 459 498 534 564 590 604 602 604 604 614 632 656 680 693 701 715 719 717 707 700 685 662 645 612 575 527 495 507 517 517 504 500 490 489 482 514 546 572 591 606 617 628 644 678 708 745 791 796 785 773 756 748 740 730 708 686 669 662 651 642 630
-88: 431 475 522 575 630 679 716 734 737 736 725 719 721 734 750 765 765 737 705 666 610 545 483 425 366 323 294 297 313 335 348 374 403 437 474 510 536 553 558 558 564 567 572 587 639 664 676 682 715 729 718 712 733 719 700 674 652 615 570 518 528 539 528 522 526 531 511 491 516 539 557 569 577 584 594 615 648 674 714 760 794 789 785 774 772 759 734 708 680 653 636 636 639 632
-80: 415 458 503 551 598 639 667 680 681 681 674 667 667 678 691 711 717 708 691 663 608 548 490 435 376 317 289 296 313 321 339 360 386 418 454 491 508 513 510 515 527 527 533 548 598 644 647 653 694 707 698 696 719 733 708 689 670 645 583 534 547 544 531 525 543 535 517 491 510 526 536 542 544 545 546 555 582 612 645 711 751 764 773 782 780 756 728 702 670 636 618 627 642 633
-72: 393 435 477 520 559 590 609 617 617 617 612 599 595 603 621 642 656 659 659 639 592 538 486 435 379 323 288 290 293 307 322 341 367 399 433 468 476 475 470 482 490 493 503 515 562 595 618 624 647 656 659 658 686 693 701 686 674 633 588 543 544 541 526 531 533 528 508 486 502 511 514 513 510 503 492 470 483 530 579 639 687 723 757 765 755 732 708 685 653 621 609 623 629 617
-64: 367 409 451 489 522 545 557 558 558 558 556 539 530 543 564 580 599 608 610 603 566 521 475 426 374 325 291 285 277 282 293 315 342 375 415 444 451 452 451 452 460 468 472 487 521 553 575 582 599 600 595 636 641 643 643 635 622 597 566 541 546 545 541 533 537 530 514 505 509 513 508 500 489 474 460 447 464 501 546 596 641 678 709 730 731 709 688 668 645 614 595 604 606 597
-56: 349 387 422 456 489 511 523 524 524 519 505 483 492 518 541 557 575 585 580 575 544 503 457 410 362 319 290 279 265 253 259 274 304 338 376 399 400 406 412 423 434 444 453 495 520 542 556 558 574 578 579 592 601 596 591 585 576 560 544 536 547 560 549 547 551 554 532 522 523 520 508 494 474 451 433 418 438 473 516 562 604 641 669 685 690 683 669 647 624 598 587 594 595 585
-48: 339 369 395 421 452 481 498 500 500 487 464 437 456 496 516 527 549 567 567 562 530 486 439 393 350 317 309 292 262 240 231 236 264 295 327 350 353 359 374 389 403 414 452 491 510 527 532 532 552 564 535 540 541 544 534 527 521 513 507 510 537 544 542 542 559 558 544 536 533 524 510 489 461 432 411 393 415 449 491 534 575 611 641 663 674 670 651 631 608 591 596 605 601 585
-40: 331 352 368 384 410 443 468 474 473 457 431 402 435 474 492 507 531 554 564 553 516 469 421 378 343 335 332 313 277 239 220 204 226 250 274 295 302 314 327 346 362 402 442 477 493 500 503 507 532 515 486 487 481 478 477 467 463 462 463 468 492 508 510 521 539 548 541 540 537 528 510 483 452 421 399 375 398 432 471 512 551 586 618 650 659 649 632 618 603 603 623 628 618 602
-32: 318 332 340 347 368 398 426 441 441 436 421 411 433 470 494 507 526 543 560 541 499 448 401 373 356 348 345 329 290 248 221 197 196 209 228 246 257 273 288 299 345 387 425 459 468 471 476 484 478 461 436 441 432 423 416 419 415 415 417 417 447 469 481 494 524 542 550 547 545 536 511 481 450 421 394 363 385 417 453 491 528 562 594 625 628 613 600 596 601 623 645 645 635 617
-24: 293 304 309 311 324 349 378 401 416 421 421 423 443 475 500 506 515 526 540 524 479 428 383 367 356 350 348 332 295 254 222 191 180 176 191 209 223 239 251 292 322 362 399 427 434 438 445 452 455 440 420 415 400 385 374 372 379 375 375 378 411 441 451 476 515 550 552 552 553 536 508 479 452 422 394 369 388 417 451 469 505 538 567 596 594 575 566 572 593 624 641 643 632 614
-16: 260 274 279 279 285 303 330 357 382 403 406 406 422 454 477 494 504 519 530 506 458 408 378 360 348 342 340 325 290 253 222 194 170 161 165 182 196 209 249 287 314 336 371 398 404 406 410 417 422 421 407 398 380 361 345 335 333 337 332 334 372 397 412 444 500 532 545 547 543 524 495 471 444 416 390 371 388 416 430 447 481 511 538 569 560 544 536 546 567 596 615 620 609 597
-8: 221 241 248 248 250 260 284 311 339 366 378 375 398 429 444 460 472 497 515 483 433 400 369 347 334 328 327 312 282 252 226 198 173 155 157 159 170 211 246 282 307 329 348 376 378 376 378 387 395 398 397 390 370 346 322 301 287 281 285 283 313 342 362 405 455 498 519 525 520 501 477 453 428 403 382 366 385 396 410 426 456 483 505 527 522 511 505 510 530 557 580 587 583 575
0: 185 207 212 217 222 235 257 284 310 331 346 355 383 405 426 442 458 469 466 445 413 380 349 325 312 305 301 292 270 246 223 201 181 168 165 164 174 195 229 276 305 325 348 345 343 342 346 358 367 369 365 373 353 327 296 262 237 217 213 209 245 278 311 347 401 454 501 503 499 482 457 429 410 386 367 353 358 373 389 404 434 457 472 483 482 474 467 468 486 517 549 564 563 548
8: 174 188 192 202 210 223 244 272 296 315 329 341 370 395 418 430 442 445 431 408 375 341 311 295 285 282 280 274 259 240 221 203 188 178 173 168 166 178 206 245 253 282 303 308 305 303 305 316 320 318 328 337 324 299 270 238 221 205 201 219 247 275 304 330 387 437 467 474 470 460 430 403 385 369 345 324 348 362 376 387 410 426 435 439 435 428 424 431 449 474 502 527 538 544
16: 196 199 200 210 216 221 237 260 285 303 319 334 360 389 409 417 422 417 398 373 337 302 276 267 262 263 265 262 252 237 221 206 195 188 180 171 162 164 185 211 229 236 281 274 265 258 253 255 255 273 289 303 290 269 242 216 204 195 216 237 258 283 303 326 379 416 424 434 437 421 395 371 361 342 323 301 324 352 359 364 382 393 398 400 392 385 386 396 411 432 460 495 523 542
24: 231 231 231 234 230 225 229 245 268 291 313 331 354 377 387 386 387 381 361 337 300 269 247 245 244 248 255 260 252 239 224 213 203 196 188 179 164 158 164 181 195 224 244 239 224 208 197 194 211 234 253 265 255 235 213 191 184 206 228 253 272 290 309 329 362 375 384 389 381 368 346 334 324 311 294 280 298 318 335 334 348 357 360 361 353 349 357 369 382 401 432 472 509 541
32: 257 257 257 253 241 229 224 233 255 283 307 324 338 351 347 341 341 335 318 297 265 242 232 232 233 239 254 255 247 237 229 219 208 204 197 187 168 152 153 151 164 181 195 195 178 160 155 151 169 198 224 243 223 204 182 162 184 208 231 263 279 297 316 318 326 330 333 343 331 320 308 298 292 283 271 256 264 275 287 299 309 316 318 319 315 322 338 351 362 379 409 447 496 535
40: 285 280 273 259 244 230 223 229 249 278 297 309 309 308 302 297 294 286 270 257 239 231 229 228 227 234 251 251 244 241 239 232 225 211 209 197 176 160 154 143 140 149 154 152 140 129 131 135 156 179 201 221 199 176 156 163 174 199 227 265 287 309 310 317 333 329 325 320 303 291 276 269 269 263 253 240 241 248 256 264 270 274 278 280 289 306 324 337 344 357 382 424 472 519
48: 317 298 278 255 237 223 218 224 244 271 280 278 269 267 266 260 250 239 233 225 226 228 229 224 223 230 246 249 251 256 259 256 241 234 225 210 193 179 169 150 138 133 131 122 115 112 118 125 144 162 181 202 175 148 152 163 178 190 224 264 292 298 307 308 319 325 312 300 279 258 242 239 242 240 232 222 220 224 229 233 237 242 251 256 275 295 310 316 320 333 357 392 441 496
56: 341 312 279 249 224 208 204 213 236 258 261 254 245 242 239 231 222 216 215 209 220 227 227 218 216 223 243 258 269 280 286 280 271 260 248 235 219 206 194 178 156 139 124 108 101 100 108 118 132 146 159 170 147 149 158 176 192 206 227 265 275 289 295 294 301 300 297 280 247 220 204 202 209 212 210 205 204 206 209 213 218 226 236 243 262 278 286 288 292 307 328 361 412 475
64: 353 321 282 244 206 179 179 191 218 250 250 238 227 221 219 215 208 204 202 207 215 221 217 206 202 212 235 274 291 310 325 315 302 288 275 266 248 234 223 197 168 141 121 113 107 106 109 117 128 138 143 131 146 155 169 191 212 226 244 259 271 278 285 283 286 278 266 257 210 175 157 154 172 186 193 193 191 192 194 199 206 215 223 231 246 256 261 262 270 286 314 343 401 461
72: 362 326 282 241 199 163 160 176 206 238 238 233 225 214 208 206 204 201 197 199 205 211 210 205 202 213 241 285 299 316 329 328 318 309 299 290 275 256 237 206 172 145 125 119 114 111 110 119 128 138 144 142 144 167 193 217 238 248 257 278 272 283 292 293 296 284 268 242 210 178 162 158 172 184 190 193 191 187 189 197 207 212 214 222 231 242 250 253 261 280 314 349 402 453
80: 359 322 277 235 197 169 169 186 208 230 237 230 218 205 198 196 194 189 189 191 203 218 226 223 221 232 261 301 310 320 343 337 331 326 319 313 293 268 245 210 179 155 136 130 124 120 117 126 136 147 157 162 174 181 211 240 261 267 280 291 282 278 289 291 293 282 252 229 201 187 171 164 175 184 190 197 190 184 185 194 200 200 205 212 226 242 251 255 266 290 323 357 398 442
88: 342 306 266 229 201 182 182 196 212 219 230 222 209 196 190 187 182 179 183 192 208 227 237 239 247 264 290 322 324 342 355 346 343 340 337 330 305 276 247 218 190 169 151 146 140 135 130 139 149 162 174 185 201 215 223 255 277 296 298 303 288 278 271 272 277 255 231 215 193 182 181 171 178 183 188 195 186 180 184 189 189 189 195 206 223 240 248 258 276 302 335 371 406 436
96: 310 281 248 223 210 197 192 198 209 209 214 208 198 189 186 181 174 170 175 185 202 220 228 238 259 282 308 340 353 364 366 349 351 355 360 358 318 281 249 229 208 190 173 172 169 167 168 174 183 192 200 205 226 243 253 259 299 319 316 312 286 269 256 243 237 220 205 198 184 177 176 178 180 181 183 186 180 180 185 185 180 177 184 195 213 226 237 254 277 305 338 379 414 435
104: 279 255 230 205 205 206 205 205 207 202 201 196 189 187 184 177 168 163 168 176 191 201 214 232 257 283 313 343 358 365 353 343 348 356 361 349 321 288 262 247 230 215 199 199 197 198 200 207 215 223 228 228 252 267 277 300 316 337 333 312 279 258 242 230 213 204 197 197 188 185 184 183 181 180 180 178 177 183 185 181 172 169 173 182 195 208 224 245 270 298 332 379 409 433
112: 256 239 218 192 192 204 205 204 200 187 181 188 189 190 188 178 167 159 158 163 171 183 205 225 248 272 299 333 350 351 347 339 346 354 351 339 316 298 283 270 256 243 230 227 225 226 231 239 248 256 263 267 284 293 314 333 345 334 327 306 276 255 241 229 215 197 194 198 193 192 190 188 186 184 181 174 181 189 190 182 171 163 161 166 174 190 210 232 255 280 312 355 396 419
120: 253 237 217 190 190 204 208 201 197 191 185 196 202 203 195 181 165 152 145 141 144 167 192 212 228 248 276 313 327 341 339 331 339 338 337 332 314 308 307 296 285 274 263 253 249 252 259 269 280 289 299 310 315 331 342 352 354 337 302 301 281 267 256 245 232 214 198 199 195 197 198 197 196 192 188 186 199 206 201 186 169 153 145 144 149 163 193 219 235 253 279 320 363 381
128: 260 243 221 201 195 206 209 211 215 204 199 213 220 216 202 183 163 147 131 110 113 141 181 198 204 219 244 289 321 338 336 317 317 320 322 332 320 317 321 325 314 305 299 275 270 274 285 298 311 322 335 359 364 369 370 364 359 344 327 298 290 287 280 267 254 235 218 193 190 206 209 208 210 201 194 212 225 225 210 186 163 143 132 118 128 151 176 194 210 229 260 291 324 342
136: 292 276 254 234 224 228 230 238 240 231 233 235 238 228 210 187 165 147 126 90 100 134 161 175 189 208 240 278 306 321 303 291 289 289 295 302 304 311 320 314 301 291 276 281 286 296 308 323 335 346 357 367 369 367 358 348 340 333 326 313 320 333 327 304 280 259 245 219 212 217 220 228 229 220 222 233 245 236 215 188 163 144 129 111 123 145 166 185 202 223 252 279 307 322
144: 327 309 290 271 261 265 269 279 285 276 267 260 255 241 217 192 172 155 136 106 119 144 168 190 205 219 245 274 295 293 280 276 271 272 278 285 296 300 304 300 296 287 275 292 304 316 330 344 356 368 380 389 388 380 370 362 361 359 347 330 350 367 358 329 306 293 272 254 241 245 249 260 265 256 256 260 260 246 221 191 168 151 141 127 140 159 181 199 212 228 250 274 296 293
152: 354 340 327 311 310 322 335 343 333 314 300 285 274 254 227 202 184 171 161 146 166 183 211 225 228 231 245 265 270 258 258 261 260 264 266 271 280 291 296 297 292 285 291 312 325 337 350 364 377 390 405 422 424 422 413 411 411 399 375 363 375 381 365 343 329 312 297 282 281 293 305 314 303 294 290 289 278 259 227 197 179 166 163 161 173 193 212 224 229 236 250 265 270 258
160: 384 376 367 362 372 394 406 393 368 343 319 304 293 270 243 220 204 196 193 194 208 229 250 257 248 242 248 249 243 232 233 239 246 248 251 254 270 286 290 288 286 291 315 340 350 357 369 383 398 410 427 455 468 475 474 462 459 440 420 397 396 389 374 353 338 334 329 322 332 355 367 354 339 323 309 311 298 273 240 212 196 189 190 195 211 231 245 249 246 247 249 249 243 232
168: 425 420 420 423 437 453 454 428 397 361 339 326 314 292 267 246 233 227 226 226 246 269 278 278 266 259 251 245 231 214 214 217 224 228 229 236 251 265 279 292 299 309 344 368 377 385 392 398 409 419 442 474 505 515 508 505 500 476 463 442 423 412 393 370 367 363 366 372 387 404 405 389 368 341 329 326 319 294 264 240 225 219 223 230 249 262 270 270 266 260 253 245 231 214
176: 466 476 482 487 489 496 483 456 418 384 366 351 338 317 295 278 268 262 262 265 285 291 298 294 289 274 259 246 221 199 193 195 197 202 208 213 227 247 272 298 312 333 365 384 397 410 412 416 423 433 453 486 511 520 519 519 512 510 498 481 457 443 424 416 412 406 415 423 429 437 434 417 389 364 356 350 343 319 292 274 262 257 260 268 279 287 290 289 283 271 260 246 221 199
184: 516 529 545 540 534 519 505 477 451 423 401 380 367 344 322 312 305 298 297 302 308 308 309 308 302 284 270 246 215 192 181 175 177 184 194 205 220 231 257 297 321 348 375 385 400 415 420 425 429 440 458 478 493 501 508 515 524 531 523 508 485 472 470 466 463 464 469 468 464 460 456 438 421 404 391 379 369 345 321 310 302 296 295 299 304 305 305 305 298 282 270 248 215 186
192: 573 583 598 595 561 532 537 510 500 467 436 408 406 373 339 344 344 331 324 329 329 319 319 321 321 291 290 260 232 206 184 167 164 169 183 197 212 226 253 294 324 356 372 388 388 407 424 419 422 445 462 462 474 480 480 499 532 552 556 537 505 490 508 505 524 524 529 517 493 473 489 471 471 448 427 404 388 365 350 343 338 327 320 318 318 320 321 329 314 294 272 257 227 199
200: 539 555 584 584 621 603 600 589 554 525 488 444 460 444 424 423 428 405 384 340 362 368 368 399 369 320 298 287 272 245 211 185 173 172 182 186 213 229 256 288 320 341 358 378 382 413 419 425 425 426 437 427 462 456 466 494 509 500 505 492 482 481 474 470 490 496 516 516 515 506 514 513 487 468 440 421 406 391 382 369 355 337 325 323 335 342 352 355 332 307 293 276 258 230
208: 525 543 561 570 627 654 618 591 575 550 522 509 516 530 524 485 468 443 388 350 408 438 440 464 433 398 361 336 318 283 246 215 193 185 177 183 215 236 255 280 301 321 330 340 365 390 440 473 468 455 429 422 429 439 456 455 468 457 454 439 429 440 456 455 476 485 502 512 530 520 494 477 470 455 437 427 421 410 393 372 355 336 329 340 355 367 384 387 371 343 323 306 295 264
216: 496 506 518 528 572 615 639 625 590 560 550 540 556 559 564 525 518 459 423 396 433 473 506 529 521 457 412 381 354 319 283 248 224 199 188 195 227 250 266 274 289 301 309 316 341 386 459 495 488 460 439 436 436 425 412 407 411 411 445 432 419 425 434 434 447 457 469 479 486 491 477 472 448 427 427 424 418 405 392 383 371 360 355 359 373 393 412 419 402 375 354 341 327 283
224: 490 490 480 480 519 553 594 609 597 605 593 564 580 572 604 626 588 537 484 434 463 514 545 572 546 497 453 409 380 349 316 286 250 227 215 216 244 262 265 268 279 285 295 303 325 417 481 482 468 454 422 431 403 420 407 391 404 430 430 399 411 435 430 432 451 451 441 441 442 438 442 419 417 434 433 415 404 398 401 402 399 391 381 382 392 405 416 423 413 393 374 361 328 294
232: 466 457 462 437 467 505 548 561 599 634 622 580 599 598 638 631 619 578 527 485 488 511 522 544 544 514 479 430 399 368 342 309 283 265 252 252 266 267 263 269 272 273 286 310 349 397 462 462 430 430 426 420 384 424 405 383 391 405 387 365 377 391 403 439 437 428 433 408 400 400 405 381 381 426 424 398 392 401 402 405 412 414 406 400 400 399 404 411 414 398 377 356 329 303
240: 442 452 455 424 431 469 525 550 582 628 598 586 630 671 628 606 615 614 556 514 517 521 506 521 547 520 487 434 401 376 348 328 313 304 298 298 298 284 277 274 269 269 282 289 324 361 405 413 411 428 402 392 387 406 394 381 398 397 367 352 340 367 405 430 422 433 436 404 374 374 392 380 374 382 362 375 391 393 390 398 419 421 415 404 399 396 399 410 406 391 371 352 319 288
248: 444 436 427 389 396 434 521 549 583 604 612 617 664 648 612 590 615 600 566 508 523 531 524 528 525 499 484 426 394 363 347 338 331 325 328 331 321 301 290 287 285 279 277 271 266 296 350 373 398 418 398 398 393 393 410 425 425 401 365 344 349 389 428 434 434 426 417 379 349 349 398 388 384 367 338 361 380 382 379 394 413 415 405 397 398 403 402 405 396 379 353 322 290 269
256: 415 386 404 410 397 428 483 530 564 592 597 648 657 638 607 590 605 584 541 509 518 544 527 530 521 486 463 409 361 337 337 342 339 334 328 357 347 320 303 305 317 280 277 271 264 291 334 355 378 387 384 389 380 396 438 451 452 421 370 367 367 409 423 407 415 386 404 385 368 365 376 376 377 362 350 351 367 380 377 385 404 405 396 393 404 402 401 402 387 368 337 289 256 247
264: 400 392 396 400 424 447 476 517 569 599 613 597 639 658 612 571 598 582 531 507 534 524 520 530 506 486 459 393 381 357 334 333 321 311 309 315 316 315 328 338 314 296 280 256 267 285 307 313 350 369 365 359 359 377 420 452 462 444 394 382 386 402 418 410 400 392 396 391 384 376 373 376 379 363 344 339 358 365 362 377 398 401 394 394 402 399 394 390 374 358 329 288 276 267
272: 419 412 391 395 445 469 487 525 580 588 551 526 569 606 585 571 594 591 519 490 523 521 497 503 478 474 441 382 382 344 321 306 303 288 291 272 272 287 312 318 291 278 273 256 272 300 303 280 317 333 342 361 375 391 411 443 436 436 429 410 406 408 405 406 419 412 391 398 399 393 387 393 390 360 335 325 335 338 349 376 403 407 394 394 397 394 394 388 379 362 332 292 292 254
```

### Ground tiles of the play area

One entry per square, whose south-west corner is the given x and y: the tile number from section 7, then a letter for how the tile is turned, or `-` for a hole. With s running east and t north across the square (0 to 1), sample the tile at u, v (0 to 1, v down the image):

`a` u=s, v=1-t; `b` u=1-t, v=1-s; `c` u=1-s, v=1-t; `d` u=t, v=1-s; `e` u=s, v=t; `f` u=1-t, v=s; `g` u=1-s, v=t; `h` u=t, v=s.

```
y\x -600 -592 -584 -576 -568 -560 -552 -544 -536 -528 -520 -512 -504 -496 -488 -480 -472 -464 -456 -448 -440 -432 -424 -416 -408 -400 -392 -384 -376 -368 -360 -352 -344 -336 -328 -320 -312 -304 -296 -288 -280 -272 -264 -256 -248 -240 -232 -224 -216 -208 -200 -192 -184 -176 -168 -160 -152 -144 -136 -128 -120 -112 -104 -96 -88 -80 -72 -64 -56 -48 -40 -32 -24 -16 -8 0 8 16 24 32 40 48 56 64 72 80 88 96 104 112 120 128 136 144
-480: 32g 35a 34e 35c 33d 35d 37d 32b 35c 35e 36a 33b 36b 33d 37b 32b 25d 22e 22e 25e 34b 34c 35a 37d 35g 35a 25b 31e 17c 31d 25a 37c 36d 34d 35a 37e 34e 33e 32g 37g 36g 37f 25d 25e 35c 32b 37g 32f 32d 32a 25b 22a 25a 25d 22e 22e 31a 31b 25e 35a 22b 19b 31d 25a 34c 36e 36c 33a 32g 33c 32g 35f 34f 35f 36f 34d 22b 18f 20b 21g 20e 17d 19b 17b 22f 32c 37b 34d 35d 34e 22b 18e 31d 31e
-472: 33c 35f 36f 36e 34g 35g 32a 36e 32a 33d 35e 36g 37d 32d 32b 35b 37d 36a 33a 35e 35d 33d 33a 37d 37c 34g 22b 19b 21g 17g 22f 35e 35g 33e 34a 35c 36b 34b 33a 33a 34e 34a 36f 34g 37b 36c 36e 35g 35a 36d 25d 22e 25e 35c 32b 34d 25d 25e 33g 37e 25d 22e 22e 25e 33a 35a 37d 35e 32f 36b 32a 35b 33a 33f 36b 25b 31e 31b 22e 22e 22e 22e 22e 22e 25e 35g 34c 34e 37c 35a 22b 8b 8a 18a
-464: 35d 37c 33f 36f 34b 35g 35b 36f 35a 35e 37f 36f 34c 34f 35a 35a 34a 32g 35e 35c 35d 35c 34a 33g 34e 35d 22b 19g 17b 19d 22f 32d 37f 33c 35g 37g 35d 33g 37e 33f 34f 37c 37e 34f 35g 35c 34a 32c 37d 36a 32d 32d 25b 25a 34g 25b 22a 22a 25a 32f 34g 35d 35e 32g 34d 33e 33e 25b 22a 22a 25a 25b 25a 37a 36e 25d 22e 25e 33g 36g 34c 35d 35c 36a 34c 32a 36f 34b 32e 35c 25d 24h 16d 8a
-456: 36d 34c 37d 36a 32c 35g 34e 36d 34b 34c 37g 34e 35f 37g 35c 33e 36f 36e 33f 33e 35d 37e 33d 33e 33a 35e 25d 31a 21a 19b 22f 33d 35a 37c 34e 34c 33e 32g 34b 35g 35d 34e 37a 34f 34e 35f 34a 37b 34a 37d 35c 37e 22b 22f 25b 31e 17c 31b 25e 34c 35c 34a 32f 35d 37b 37e 37a 22b 19c 20g 31d 31e 22f 37d 37b 34c 33f 33a 37a 33b 35b 33a 37g 32d 33g 25b 22a 22a 22a 25a 34f 9d 16a 5f
-448: 36b 33d 35c 33f 36c 33e 37d 37f 33a 35a 35a 37a 34d 33a 37b 35e 34d 36b 36g 33c 37b 33e 36g 33b 32c 34d 25b 31e 18d 20g 22f 33a 37a 32c 36g 35c 37e 35a 36e 32a 35c 35e 32a 33c 37c 36c 33f 34f 36a 33c 33f 32g 25d 25e 22b 19d 18d 22f 33b 37b 33b 37f 34f 34e 33g 32e 35c 22b 17d 31b 31a 17d 22f 34e 32b 33a 37e 37g 32b 37g 32c 34f 33b 33e 32g 25d 22e 22e 22e 25e 25b 31e 5b 5f
-440: 35g 36c 33g 37b 35b 34c 34d 33d 32a 33e 37b 33f 34b 37e 36b 32a 36b 34e 32f 33b 33a 35e 35a 36g 37g 36c 22b 21e 19g 31b 25e 33e 33g 32f 32f 33b 33e 34d 32d 32g 36b 37g 33f 34a 34a 33c 32d 36d 33c 34f 33f 35a 37f 32f 25d 31a 17a 31d 25a 32a 36f 35e 32g 37a 34e 32e 35g 22b 20g 31d 31e 17g 22f 34g 37c 36f 33e 33a 37f 37b 33f 34a 37g 35b 32a 25b 22a 22a 22a 22a 31e 17f 8d 8e
-432: 25b 25a 34g 36a 32b 36e 35d 37e 32d 36f 34f 34a 36g 33f 32d 35d 37a 36g 35c 36c 35d 36e 34a 33f 35a 37e 25d 31a 19f 22f 37c 35a 33c 32c 32a 34d 36d 34d 34e 36e 36d 32f 35a 35b 34a 36a 32d 37b 37f 32b 25b 25a 37a 34d 32b 22b 18c 17b 22f 33c 37d 33e 35a 33d 36a 36a 35b 22b 31b 22e 22e 22e 25e 34g 32d 32c 32d 35b 36b 35g 35a 36f 35b 32f 33c 25d 22e 22e 22e 31a 8b 11a 22e 31a
-424: 31e 22f 33f 32b 37b 25b 25a 33a 36e 34d 36f 36b 37d 34a 34d 32c 33d 33a 36c 35f 34g 33e 36b 33a 36g 36g 34a 25d 22e 25e 35c 32f 34e 34g 33a 35a 32g 32d 33f 37f 35b 34b 34g 35a 36f 34e 35a 37f 32g 34e 25d 25e 35a 35d 34e 25d 31a 20e 31d 25a 35e 32d 36c 37g 33c 33d 32g 25d 25e 34b 34b 34a 37d 33g 35f 25b 22a 25a 36e 36c 33d 35c 33e 36f 25b 25a 36f 33g 35c 25d 9g 12e 37d 25d
-416: 22e 25e 34b 32e 25b 31e 22f 37a 34d 35d 37f 35a 33c 34b 35a 35d 35e 37g 32b 37a 33c 32d 37e 35f 33c 37b 32c 35f 35d 37d 35e 35c 33c 36a 34g 35d 33c 34d 34f 35a 34c 25b 25a 34d 33c 35a 35b 36f 34f 36f 37e 33f 36g 35g 35b 32b 22b 8b 8a 22f 37c 34e 34f 33c 37b 25b 25a 33e 37d 32c 32d 35e 37e 35d 34a 25d 22e 25e 37e 35c 36f 35c 34e 32f 22b 22f 36f 35c 32c 37f 32d 35g 34e 32c
-408: 33a 34d 34e 34f 22b 20c 31d 25a 32g 33g 37d 37b 35c 36b 37d 37f 35g 36c 34e 33f 36e 33e 34e 32c 36g 35d 36a 35b 36d 33g 33g 35f 33f 33g 34d 36d 36a 32c 37b 33e 37b 25d 25e 12b 6a 6a 12a 36c 33c 32b 33g 32d 37f 35g 35d 25b 31e 5b 5f 22f 32g 35e 37d 34g 34f 22b 22f 33g 34a 32c 35d 36f 35c 34g 37b 37b 37f 33d 35a 33b 37d 32c 32b 25b 31e 31d 25a 35b 34a 37e 25b 22a 25a 37e
-400: 35g 35e 35g 25b 31e 31b 22e 25e 35a 37g 32c 33a 36c 32e 33a 32f 34a 35d 33f 37f 35d 35f 35e 37b 35a 37d 33f 25b 25a 32c 32e 37g 35g 36c 35b 34g 36g 37f 35g 35e 36c 34b 12b 30e 3d 1c 6f 32d 35f 36f 36a 32c 37g 25b 22a 31e 8b 16e 5f 22f 34b 36d 32a 35f 32a 25d 25e 34c 32b 36g 35f 37g 34e 36a 35b 25b 22a 22a 25a 32d 33b 37d 25b 31e 20g 17c 22f 37b 34f 25b 31e 20f 22f 34d
-392: 34a 33g 33g 25d 22e 25e 34b 35g 32e 35b 34a 35b 35g 32b 34f 35d 34c 36a 34e 35a 34g 36a 32a 34g 35d 33d 33a 25d 25e 37b 34d 35a 32a 35g 32c 34f 35a 36d 33g 33e 12b 6a 30e 2e 1b 3b 6f 36b 36e 36c 32e 37c 35e 25d 22e 31a 8d 5e 8e 22f 34d 35d 37e 35e 35b 25b 25a 33a 37d 35e 35g 36a 33a 33g 25b 31e 18a 31b 25e 33a 33d 25b 31e 20e 19b 20d 22f 25b 22a 31e 18e 21b 22f 37g
-384: 32c 25b 25a 36f 34g 36g 33d 36g 32d 33c 34e 32g 32g 37d 25b 25a 33b 36b 33c 36b 25b 25a 32a 35c 32c 37c 37c 35f 35b 32a 33b 33d 34g 37b 36a 35f 35f 12b 12a 34e 6b 30b 30a 4b 1f 0e 6f 35d 34c 33g 33e 36b 36c 37d 33g 25d 22e 22e 22e 25e 33g 35d 36d 35a 32c 25d 25e 36e 37d 32b 32d 37e 33c 34c 25d 22e 22e 25e 37a 36c 37a 22b 31b 22e 31a 19b 22f 25d 31a 31b 22e 22e 25e 36c
-376: 34b 22b 22f 35b 25b 22a 22a 22a 25a 34e 36d 33e 33g 37d 22b 31d 22a 25a 25b 22a 31e 31d 25a 37c 36a 37g 32c 36f 12b 6a 12a 34c 32a 12b 6a 6a 12a 6b 30d 6a 30e 30d 30e 1d 4c 1a 30d 12a 35c 34b 34a 36g 36e 37a 35a 25b 22a 25a 34b 36b 33g 32d 36f 33d 36d 32d 34c 37c 32e 35d 33g 36b 37b 34a 37b 33b 37b 25b 22a 25a 32f 22b 31d 22a 31e 19d 31d 25a 22b 22f 37c 34e 33f 36g
-368: 34b 25d 25e 25b 31e 18c 19d 20c 22f 35f 33d 37c 33d 33e 25d 31a 17c 31d 31e 18c 18c 31b 25e 33a 36g 36d 35b 12b 30e 3a 30d 6a 6a 30e 4g 2g 30d 30e 4c 0b 3g 0f 3f 3c 4c 3g 0e 6f 33d 36d 35a 25b 22a 22a 22a 31e 18b 31d 25a 37a 33e 37d 37b 37b 37f 35a 32e 25b 22a 22a 22a 25a 36f 36b 37a 35b 34a 25d 31a 22f 25b 31e 8b 5a 5a 8a 20a 31d 31e 22f 32a 33e 35f 36b
-360: 36c 25b 22a 31e 17b 18a 19g 17g 22f 34e 33a 32c 25b 22a 25a 25d 22e 22e 22e 22e 22e 25e 37a 33a 34a 32d 34g 12d 30a 2d 30b 30a 0a 0a 3d 0e 1g 4g 3b 30b 30a 2b 4d 4g 0e 0e 3e 30d 12a 36e 36d 22b 18b 21a 21e 20f 8b 8a 31d 25a 33g 34a 35b 34a 37c 34f 32a 22b 20a 21f 31b 25e 33d 36b 32b 33g 33d 25b 31e 22f 25d 31a 8d 5e 16a 5f 31b 22e 22e 25e 33a 32d 36d 32d
-352: 25b 31e 17b 17c 21e 20e 19g 21e 22f 32c 35c 25b 31e 20a 31d 25a 34e 33f 32c 32e 33e 35g 37e 33f 34b 12b 6a 6a 30e 1b 30d 30e 0e 2a 30b 6e 6e 6e 30a 30d 30e 4b 1e 4b 1g 2f 0e 30b 12e 35e 34c 25d 22e 22e 22e 31a 8d 8e 18a 22f 33e 37f 36a 32c 37g 34a 25b 31e 31b 22e 25e 37e 37d 34e 36d 34a 25b 31e 20b 31d 22a 31e 21f 21a 11d 9e 25e 32e 32a 37b 34c 36f 37b 33b
-344: 31e 18f 19d 19e 19e 21d 18e 19g 31d 25a 33d 22b 21f 20e 21e 31d 25a 36d 35g 37d 32e 32g 34d 32b 37b 12d 30a 4a 30b 6e 6e 30a 2f 0a 6f 36d 36f 34f 12d 30a 0d 0c 2e 4a 3a 0e 0f 30d 6a 12a 32a 32b 34d 34e 37b 25d 22e 31a 20f 22f 34b 37e 37e 33g 33c 34c 25d 22e 25e 36f 32f 36f 35c 35d 34b 33e 22b 18e 31b 22e 22e 22e 22e 22e 25e 32g 34c 37a 36e 35d 32g 35d 33c 32d
-336: 17g 18f 20f 31b 22e 22e 31a 17f 21d 22f 35b 22b 17g 19f 21e 21g 22f 35g 36c 32b 32b 34e 34b 37d 33e 32e 6b 1b 6f 36e 33d 12d 6e 6e 12e 33c 34c 12b 6a 30e 4d 2g 3d 0e 1d 0e 3a 4g 2d 30d 6a 12a 34g 12b 6a 12a 34b 25d 22e 25e 32e 33g 34f 34c 33g 34g 34d 34f 32a 37g 32g 25b 25a 35b 34b 36d 25d 22e 25e 34a 35b 32c 32e 33e 34c 35c 34b 33a 35d 32a 32g 35g 33c 34e
-328: 22e 22e 22e 25e 32a 36f 25d 22e 22e 25e 35c 22b 20g 19g 17d 31b 25e 36d 34f 36e 36b 32d 35c 25b 9c 6a 30e 1e 6f 34b 36d 37b 36f 35d 33b 34e 32g 6b 0g 0a 0e 0f 0c 16b 5e 16a 16b 5e 16a 2e 4e 30d 6a 30e 1c 30d 6a 6a 6a 12a 33f 37c 37d 32e 37d 34f 35e 32c 34d 37g 34c 25d 25e 32g 33a 34d 33f 36g 37e 32f 36b 36d 35g 32b 35e 34f 34a 36c 34c 35b 33a 32f 25b 22a
-320: 33a 34c 33c 32c 36b 34a 36b 34b 35b 37c 36c 25d 22e 22e 22e 25e 34b 35b 35c 35d 25b 22a 22a 31e 8d 16a 2e 1d 6f 32d 37a 37d 33c 32a 34c 34b 36f 12d 24c 16a 1a 16b 5e 8e 8b 16e 5f 19a 8d 16a 2d 3e 16b 16a 4f 3g 2e 3b 3d 6f 37d 35e 33f 35d 32e 37d 33b 36d 35e 33g 36a 35g 35d 34a 37e 36b 32c 35c 33a 37c 33g 32e 32b 34a 34g 34e 35b 25b 25a 33d 33a 34c 22b 17f
-312: 33e 32b 37a 35d 33b 37b 34f 34e 32d 35e 36b 32e 35e 33f 36g 34d 36g 33e 35d 36c 22b 18b 18b 8b 5a 16e 4b 2g 24b 25a 33d 33g 35d 37a 34e 33c 35f 25b 31e 8d 5e 8e 31b 31a 8d 5e 8e 18e 19d 8d 5e 16a 16d 16e 3c 4b 2b 30b 6e 12e 34a 36f 33e 32e 34f 37f 33b 33g 34e 33f 32b 32b 34d 36f 37a 33f 35g 34g 36g 32d 36e 32d 35a 36b 33d 32d 33a 22b 11b 9a 25a 37e 22b 21c
-304: 35g 36a 36c 37f 32b 37a 33g 36a 33b 33b 37b 35g 36d 34f 33b 35d 32e 36a 33c 25b 31e 18g 21d 5b 3e 2b 16b 5e 8e 22f 32b 35e 32a 34g 34b 33g 32e 22b 17b 20f 21g 17a 31d 31e 20g 20f 19f 21b 20a 18e 31b 24h 4e 3e 0e 16b 24a 12e 34b 37b 32e 33g 33a 34a 34d 36a 37a 35b 35c 34a 37c 35a 34e 37f 34a 37g 32c 36c 33g 37d 33b 33b 37e 36c 37c 36a 33c 22b 8d 8e 22f 32d 25d 31a
-296: 36c 33b 35g 33e 37e 33c 35f 33a 33c 32b 33e 37e 32e 35e 32f 36a 35a 35d 34b 25d 22e 22e 22e 9g 24c 5e 8e 21a 20a 22f 36b 37e 34a 37d 35g 34e 36f 22b 21g 18a 19e 20e 21e 21a 31b 31a 31b 31a 21c 20f 31d 11g 5e 24a 6e 9e 25e 36f 35b 35b 32d 36d 32g 36c 32b 35d 34a 35a 35d 35a 36c 37d 35d 35g 35a 32f 37g 34d 33e 36e 36c 37e 37d 32e 32e 32a 35g 25d 22e 22e 25e 33e 36f 25d
-288: 34b 34g 35f 33e 37e 33c 36b 33c 35b 33b 36e 35a 32f 33a 37d 37g 34c 35c 37b 36b 33g 35c 34b 34f 25d 31a 20e 31b 22e 25e 37c 37e 36a 36g 36a 37a 37e 25d 22e 22e 31a 18c 17e 21b 31d 31e 22f 25d 31a 8b 8a 17d 31b 25e 33d 35b 36e 32e 32c 35e 35g 37g 37g 32d 32g 37d 32e 32b 34g 33e 32f 37c 34b 34f 32g 33a 33e 32c 33g 37f 32c 32c 32g 34d 32b 36g 37d 36c 33e 33d 36e 37b 36f 37f
-280: 36a 37c 37g 33a 33d 36e 35b 34g 33d 35a 33g 37a 34b 33b 34a 34f 34b 35f 35a 32f 34d 33b 32f 33f 35b 25d 22e 25e 37f 34a 37c 36f 36a 33a 36g 34g 25b 25a 37b 34b 25d 31a 21e 21g 20b 17b 31d 25a 25d 9g 11h 31b 25e 35d 35f 36g 33d 32g 34a 37e 35c 35e 34f 35a 37d 35g 35b 36b 36c 37f 33a 35e 37a 34b 33g 32d 37a 36b 37c 37f 34c 34f 33g 32g 34a 36a 35a 35b 37b 32f 33f 35d 36e 33c
-272: 35b 33a 33c 34b 33f 34a 32d 32c 34e 36f 32c 36f 36g 36a 33e 36e 36b 37e 35c 34b 37g 33c 34g 33d 34e 33d 37f 37d 33g 32e 34g 35e 35c 37a 37g 36g 22b 31d 22a 22a 25a 25d 22e 31a 18a 17e 20c 22f 33e 37e 25d 25e 34d 34a 36b 36e 36f 34f 42b 42a 32d 36e 34e 37b 37d 32d 37e 32c 32g 33g 35g 37d 32d 34g 37e 32e 37c 32b 32a 36c 32g 33g 36e 37a 37d 36b 36b 37e 34a 25b 22a 25a 35e 35d
-264: 32f 34c 35c 33g 36b 34a 37f 34e 33f 36f 34f 36f 36a 37f 32e 37d 34c 32e 35e 33g 32d 35f 35a 35f 37f 36g 33b 35d 25b 22a 25a 35e 36d 37a 36c 36g 22b 17c 21d 19e 31d 22a 25a 25d 31a 31b 22e 25e 34e 37b 33g 37c 32e 37a 34e 36g 35c 33a 43b 43f 33e 35b 36c 36a 33c 33g 36e 32g 36e 37a 34f 36b 35b 35f 34e 34e 32b 32b 35a 35b 33b 33a 36e 36b 33e 33d 37g 32c 34d 25d 22e 25e 33c 37a
-256: 34a 32b 32g 33f 32c 33d 37g 36f 37f 35g 36e 33f 32b 36c 34e 32e 36a 37c 34f 37g 37d 32b 35f 34f 36f 25b 22a 22a 31e 17b 22f 32e 36e 35b 36g 36f 25d 31a 21f 8b 5a 8a 31d 22a 31e 22f 35d 33g 36c 33e 33e 32b 36b 37b 35d 42b 42a 34c 42d 42e 36f 36f 36a 32g 37f 33e 32a 37g 37f 36d 35f 33g 37c 37b 34a 32b 34e 34e 37b 37f 36a 34f 35c 33a 36d 36a 34g 37e 34e 25b 22a 25a 32a 33d
-248: 36d 37b 33b 35e 35a 35f 32g 37c 37f 32f 34c 42b 42a 36f 36f 35a 36g 37b 34e 33e 35g 37g 35g 32e 35b 22b 19f 31b 31a 17d 31d 22a 25a 33c 34d 34b 32a 25d 31a 8d 5e 8e 8b 8a 19e 22f 33g 34g 32a 35d 35g 35b 36b 34g 42b 38e 38d 42a 34c 36e 33e 35c 37f 35d 32g 35f 32b 37g 32d 34f 34d 33e 35d 32f 33a 32a 37c 35e 34f 35e 33e 34d 36d 34c 36d 32d 33e 35b 25b 31e 31b 25e 35g 36g
-240: 35e 36d 33g 25b 22a 22a 22a 25a 25b 25a 35a 43b 38d 42a 33f 36c 36c 34d 33b 25b 28a 43a 42a 37e 36g 25d 22e 25e 22b 19c 21e 21a 31d 22a 25a 32d 33d 32g 22b 17e 21c 18b 8d 8e 18a 31d 25a 42b 43a 42a 33g 37d 33b 42b 38e 44d 47a 43f 34a 36d 35a 35b 34b 32a 32e 32e 34e 34f 37c 34c 34d 36g 32b 36f 33f 36b 34c 36e 33d 35g 32b 34a 36e 36b 36d 35d 25b 22a 31e 18a 22f 33d 32c 32g
-232: 32c 32e 25b 31e 18d 31b 22e 25e 22b 22f 36d 42d 38a 43f 32g 36c 33f 33g 35a 28d 29e 46f 38d 42a 33a 35f 34f 33e 25d 31a 17g 19d 20c 19e 31d 25a 36e 37e 22b 18a 20c 20g 8b 5a 5a 8a 31d 41g 29a 38d 42a 33g 36a 43b 47g 45e 44f 43f 37g 33a 37b 35c 33e 35g 32d 37e 35a 33f 34c 32b 34c 34a 36b 33f 32b 32b 32g 25b 25a 32f 32a 36a 25b 22a 22a 25a 25d 22e 31a 17b 22f 32c 35a 37d
-224: 37g 33a 25d 22e 22e 25e 36f 34b 25d 25e 32a 42b 38e 43f 34d 35b 33b 42b 43a 38e 38b 43e 38a 38d 42a 33c 36c 36f 36g 25d 31a 20e 21c 8b 8a 22f 34d 33b 25d 31a 20g 20g 5b 2f 4a 5f 20c 20g 23f 47b 38d 42a 42b 38e 44a 46g 29b 41e 25a 36e 35f 32g 33f 32c 34f 34f 32c 34a 32g 33f 34d 36a 36c 33g 34f 35f 25b 31e 31d 22a 22a 22a 31e 20f 19f 31d 25a 33e 25d 31a 22f 34a 34b 36b
-216: 34d 33g 32a 37d 36d 35c 32f 32c 33d 33c 42b 38e 46d 38d 42a 35f 35g 43b 38b 43e 42e 32c 42d 38a 38d 43a 42a 34d 33e 33e 25d 31a 18g 8d 8e 22f 25b 22a 22a 31e 21f 18g 5b 0a 4e 16d 5a 8a 40d 26a 38a 38d 38e 45e 48f 48g 29d 23e 28h 32f 37d 35f 34g 35g 33f 35a 37a 37d 37a 36a 36e 33e 34f 36a 34f 25b 31e 17c 21c 17e 21g 19e 21c 17b 21a 20d 31d 25a 33a 22b 22f 37d 36c 34c
-208: 35f 37a 34d 35d 33b 32c 32a 33g 25b 25a 43b 47a 45c 46b 43f 25b 22a 41g 28f 34e 35a 36d 35d 42d 43e 38a 38d 42a 34b 33g 37e 22b 19f 20g 18b 31d 31e 20a 18a 20e 19a 17e 5b 2c 4f 2c 2a 16d 8a 31d 41g 26a 38a 44a 44e 48d 48b 47b 43f 32b 37d 35g 37c 35e 36c 32a 32e 33d 35a 32c 34b 36e 36d 37e 25b 31e 20d 20a 18b 19a 20a 20a 19e 17f 18a 18g 18a 31d 22a 31e 31d 25a 33a 32a
-200: 34a 37a 33d 34e 33e 36g 36c 25b 31e 31d 41g 29a 46g 45b 26b 31e 21e 19g 22f 36b 36d 35d 33a 34d 33g 42d 38a 26b 25a 34g 25b 31e 19g 8b 8a 17d 19d 18e 20g 20b 20f 20c 5b 0g 1c 2d 3e 3a 16d 13a 40a 31d 26f 45f 47e 44c 29b 29a 43f 32e 42b 42a 33g 32d 37b 32b 33c 34e 36d 37g 32e 35d 36c 34e 22b 8b 5a 5a 5a 5a 8a 17d 18c 20g 18c 19e 21b 20a 18c 20b 21c 31d 22a 22a
-192: 36c 32d 35g 32f 36g 36g 32a 22b 19f 19c 20a 23f 44a 48b 10b 5a 8a 20b 22f 36a 37b 32g 36a 32b 32d 32g 42d 41h 31d 25a 22b 20e 8b 16e 5f 19a 18e 20c 21e 18g 17e 19e 8d 16a 4d 1c 4g 4g 4f 7f 23b 40b 29e 46b 44e 47f 29d 29e 38d 43a 38e 38d 42a 33f 32d 34f 33e 33b 36e 34b 35c 36g 35b 25b 31e 5b 1d 0d 2f 16b 8e 17f 31b 31a 17g 18e 17d 18d 19e 17f 20g 8b 8a 19b
-184: 34b 37c 34a 25b 22a 22a 25a 22b 17c 17g 19g 13b 15a 45c 15d 27c 8e 18c 31d 25a 36a 33b 34f 36a 34e 37c 25b 31e 21b 22f 25d 22e 9g 24c 8e 19b 20a 19d 31b 22e 31a 17d 17b 8d 16a 3f 4f 1f 0f 7f 29d 29e 46d 47a 48a 48e 48a 38b 43e 38a 44d 47b 38d 42a 33c 34b 35g 36f 36f 32b 36a 37a 35g 22b 18c 5b 1g 3g 1e 5f 21b 31b 25e 25d 31a 18g 17b 20d 21d 18c 21b 8d 8e 17e
-176: 32f 37d 25b 31e 19b 31b 25e 25d 31a 21b 20c 8d 10h 47g 47f 29d 40a 18g 18e 31d 25a 36g 32c 35e 37c 35c 22b 8b 8a 31d 25a 33c 33a 22b 31b 31a 20b 31b 25e 34d 22b 21f 17e 17b 8d 16a 2b 1g 2f 39d 15a 38b 38a 38b 38a 47e 38b 42e 35c 42d 38a 45g 48a 38d 42a 37e 35a 33f 35b 32e 34c 33c 25b 31e 17f 5b 4f 1g 16b 8e 31b 25e 37c 33a 25d 22e 22e 31a 17e 17f 19g 20g 21e 17g
-168: 32a 33a 22b 21f 18e 22f 33f 32g 25d 22e 22e 31a 40d 29a 47d 46b 29d 23e 40a 21g 22f 34d 37c 34g 42b 43a 41f 5b 16d 8a 22f 32c 37a 25d 25e 25d 22e 25e 36g 33g 22b 18a 21f 19c 21g 5b 0f 0e 3g 0e 7f 38d 38e 38d 38e 44e 38d 42a 42b 43a 38e 38b 43e 38a 38d 42a 33f 37g 37c 32a 33c 32g 22b 18e 18d 5b 16b 5e 8e 31b 25e 36a 37a 34g 32a 35a 34e 25d 31a 18e 19b 21f 8b 8a
-160: 22a 22a 31e 17e 17c 31d 25a 37b 35c 37d 32d 22b 18d 40d 29a 47a 45g 48a 29d 23e 26e 28c 22a 28a 38e 44c 29d 27h 4c 16d 9f 25b 25a 34e 36g 36d 35d 32e 32a 37f 25d 31a 21c 17e 17g 5b 4e 0c 1e 1f 27b 23a 29a 45g 45a 44f 47c 38d 38e 44f 44e 43f 42b 38e 45f 38d 43a 43a 42a 36d 36d 25b 31e 17d 8b 16e 5f 19a 31b 25e 34e 32b 37e 34b 33c 32a 34e 32e 25d 31a 17a 17g 5b 5f
-152: 18a 19c 18e 18b 20d 19c 31d 25a 25b 22a 22a 31e 17f 31b 28e 26c 29a 47a 48b 29b 29a 29d 23e 29e 44c 44a 29b 27f 1g 2c 30d 11f 31d 25a 36c 33d 36g 36c 33e 36f 37f 25d 22e 31a 19c 8d 5e 5e 16a 2c 5f 20a 23f 46d 47c 45a 46f 44c 46c 45b 38b 42e 42d 38a 47a 44d 48a 47d 38d 42a 42b 41f 8b 5a 16e 16b 8e 31b 25e 35d 25b 22a 25a 33g 33f 34d 35c 32b 32g 25d 22e 31a 8d 8e
-144: 18c 21a 18f 21f 17f 19b 21f 31d 31e 20e 20b 31b 22e 25e 25b 31e 13b 7a 15a 10b 10f 44d 44b 29b 29a 47e 29d 27h 2e 3d 0a 16d 5a 9f 32g 34b 34g 34a 37e 37e 34g 35g 36c 25d 31a 21d 21d 20f 8d 16a 5f 20d 40d 29a 48a 29b 23a 29a 44b 47c 38d 42a 32f 42d 43e 38a 44g 29b 29a 38d 38e 29d 10g 39a 0g 5f 17f 22f 33g 25b 31e 17g 22f 32f 34f 35e 37g 35b 33g 32e 33d 25d 31a 31b
-136: 31a 20d 17b 18g 31b 22e 22e 31a 17a 17c 31b 25e 32d 32e 25d 31a 8d 27a 15e 15d 15e 48g 45f 29d 29e 38b 43e 14g 30a 0e 3a 1b 16b 11e 22a 25a 33d 32d 32g 36f 34f 33a 36d 32c 22b 8b 8a 40b 23e 10g 13h 19g 17c 23f 44g 23b 40b 29e 44g 44a 45e 43f 33d 42b 43a 38e 48g 23b 23f 46b 47e 47f 46g 7b 16b 8e 31b 25e 37b 22b 19g 31b 25e 36e 35a 32g 35a 33b 32c 33c 36c 25b 31e 22f
-128: 22b 21d 18g 20g 31d 25a 25b 31e 19f 20a 22f 34e 36d 34b 25b 31e 18g 23f 48a 44e 47d 48b 46b 48b 47g 43f 34g 33g 9d 5e 27a 27c 8e 21c 21a 22f 33g 36f 33d 34e 36b 34d 42b 43a 26g 27h 27d 29e 48f 29b 40e 19g 20g 40d 29a 26d 28e 38a 46g 46c 48b 38d 43a 38e 45a 46b 44a 29d 29e 45g 46a 46f 48e 15d 13h 17b 22f 34f 36d 22b 17g 22f 33d 34g 34f 35c 34b 36e 35c 32f 34e 22b 21d 22f
-120: 22b 21e 17d 18a 20b 31d 31e 17f 18g 31b 25e 25b 22a 25a 22b 18b 19g 23f 46d 48g 48f 45e 45c 45c 44b 38d 42a 35e 25d 31a 23f 23b 19b 8b 8a 31d 25a 33g 32c 32f 32c 25b 26f 44c 44g 15d 15e 47d 29b 40e 20d 20a 20d 20a 23f 38d 42a 43b 46d 47g 44b 46a 48a 48c 46c 48e 47a 45g 45b 48c 44a 46g 45a 44e 10b 5a 24e 9a 25a 22b 19f 31d 25a 34e 36d 37d 37d 37f 34d 37c 25b 31e 31b 25e
-112: 22b 18c 19a 21b 18d 21d 17g 20d 31b 25e 25b 31e 17e 31d 31e 17a 18b 23f 45c 46a 47e 48c 29b 26a 38a 48e 38d 42a 34c 25d 26h 23b 20f 5b 5f 17a 31d 25a 37a 34b 25b 31e 23f 45f 44c 45f 38b 43e 28g 22e 22e 22e 31a 19e 40d 29a 38d 38e 48b 47e 48c 45b 48c 47b 46g 45c 47d 44a 29b 29a 38b 38a 47g 47c 15d 39a 2e 5f 31d 31e 21g 20c 22f 36b 32e 36g 34a 34c 34g 34c 25d 22e 25e 35d
-104: 22b 21b 18f 17f 21b 18f 31b 22e 25e 37c 25d 31a 20f 21a 31b 31a 40b 29e 47f 46c 48g 48c 29d 26e 38e 45b 38b 42e 32b 42b 38e 23b 18d 8d 8e 17b 19f 22f 35d 25b 31e 19b 23f 46c 44c 38b 42e 34e 34f 37f 34d 34g 22b 17g 18g 23f 45b 47c 44b 48b 44e 46g 46c 44g 46d 45c 44f 47e 29d 29e 38d 38e 47b 45d 45c 10d 5e 8e 19c 31b 22e 22e 25e 37a 34b 32g 36f 37g 34b 37a 35e 37g 34c 35b
-96: 31e 18g 20a 8b 5a 8a 31d 25a 25b 22a 25a 28d 23e 23e 26e 26g 29e 47c 44c 45c 29b 23a 29a 44b 47b 48f 38d 43a 43a 38e 38b 28g 31a 19e 17f 17c 19d 31d 22a 31e 31b 31a 23f 47a 29b 28f 32a 37f 37c 36a 34g 34g 25d 41c 23e 29e 48f 46f 45c 46g 48c 47e 46e 46f 48b 47b 46b 45a 38b 38a 46e 44f 44e 29b 29a 29d 13c 5a 5a 9f 37a 33c 34e 32g 34b 37c 35f 35g 37e 32f 37e 35d 34g 35a
-88: 20c 21d 8b 16e 1e 16d 8a 31d 31e 20b 41b 38e 44a 44e 45g 45a 47a 29b 29a 47d 23b 17f 40d 29a 46a 47g 38b 38a 38b 43e 42e 37e 22b 21d 20d 31b 22e 22e 31a 31b 25e 22b 23f 44e 23b 31d 22a 22a 22a 25a 33c 42b 43a 38e 46c 47a 45e 47d 44g 44f 46b 38b 43e 38a 44b 47b 44c 47g 38d 38e 48c 45c 44f 29d 29e 47b 15d 39a 2d 30d 9a 25a 32c 35a 36f 32f 25b 22a 25a 35g 32g 32e 36f 35d
-80: 17f 20e 8d 16a 16b 5e 8e 18g 18f 40b 29e 48g 44d 46c 15b 10a 23a 40e 40d 23a 40e 17g 19f 23f 45f 38b 42e 42d 42e 37b 34c 37g 22b 17e 31b 25e 35e 37g 25d 25e 33e 25d 26h 45d 23b 17d 17a 40b 23e 26e 43a 38e 47c 47g 46a 44c 47g 47a 46a 38b 43e 42e 37c 42d 43e 38a 48c 47b 45e 46d 47b 48g 47e 46e 46g 44e 44b 15d 39a 4f 5f 31d 25a 37f 25b 22a 31e 20c 22f 36c 33b 35b 37b 33g
-72: 20d 21d 19d 8d 8e 21a 17a 18f 20f 40d 29a 44c 29b 23a 13g 8e 31b 22e 31a 20g 18e 19g 18f 23f 45d 43f 33c 32d 37a 35e 37a 25b 31e 21g 22f 37e 42b 43a 42a 42b 43a 43a 38e 29b 40e 31b 31a 23f 44e 45b 46e 48e 45g 46a 46a 29b 29a 48e 48g 43f 32c 36d 37d 35e 36d 43b 38b 38a 38b 43e 43e 38a 38b 43e 43e 38a 48e 44g 15d 39a 16d 8a 31d 22a 31e 18e 20a 18c 22f 33c 32d 32b 33a 32c
-64: 31a 18e 18c 20g 19d 31b 22e 22e 31a 19f 40d 23a 40e 31b 22e 41c 28h 42b 26g 40a 20f 18b 19g 40d 26a 42e 35e 32e 36a 37d 35b 22b 17d 19d 31d 25a 42d 38a 38d 38e 48f 45c 38b 28g 22e 25e 25d 26h 44c 46d 44f 48d 47a 47g 44d 29d 29e 46d 44a 38d 42a 34e 34e 32e 42b 38e 43f 42d 42e 33a 33g 42d 42e 35a 33a 28b 29a 44c 47e 15d 27c 8e 17a 31b 31a 31b 22e 22e 25e 34c 37e 36b 34d 35c
-56: 25d 31a 18e 17e 21f 22f 35c 36d 25d 31a 18e 17c 20c 22f 36e 43b 38d 38e 47d 23b 20e 20d 19a 31b 25e 32d 32e 32e 34d 37g 32c 22b 21g 20d 19c 31d 22a 26f 46g 44e 46b 47e 43f 37g 32g 33g 35a 42d 38a 47g 46g 47c 45g 48d 48b 45g 47e 45d 47c 44g 38d 42a 32a 33a 43b 44d 43f 35c 33e 33c 36a 36b 32a 33g 35b 25d 26h 45b 45a 47b 29d 40a 31b 25e 25d 25e 37d 36a 36c 35c 37e 33a 34c 37a
-48: 33d 25d 31a 19b 20a 31d 25a 37a 32e 25d 22e 22e 22e 25e 34e 42d 38a 48d 48b 29d 40a 18d 31b 25e 37g 35d 35c 33f 35d 33g 33e 25d 31a 21c 21e 18e 21d 23f 45g 46a 45g 47b 43f 36c 32a 37g 32a 25b 26f 46c 46d 47f 45g 29b 29a 44e 29b 29a 29b 23a 29a 43f 32b 32e 43b 38b 42e 34c 35c 32f 33f 37b 37g 35a 35g 42b 38e 47c 46b 47a 47b 23b 22f 37e 32e 33d 35d 35a 35b 33e 36b 36a 33d 32c
-40: 35e 34g 25d 31a 19e 18d 22f 36d 36c 32d 32a 34e 36g 34a 33c 37e 42d 43e 38a 46e 23b 31b 25e 32e 32g 32a 37d 34g 32b 32g 35b 25b 31e 19e 20b 31b 22e 26h 48a 48e 48e 46a 43f 33e 33c 33c 34d 25d 28e 26c 29a 46g 45d 29d 29e 38b 28g 28e 41h 21a 23f 38d 42a 42b 38e 43f 32f 32g 37f 37g 37a 34c 36a 42b 43a 38e 38b 38a 48g 45c 48d 29d 28h 37g 25b 25a 35b 37b 34c 33a 33e 36a 32d 33c
-32: 35e 33e 35c 22b 21f 17a 31d 25a 33g 35f 32g 33g 33a 33f 36e 36e 35g 35d 28b 29a 23b 22f 34c 32f 34b 32f 33f 35c 33b 32g 35g 25d 22e 31a 17e 31d 25a 42d 38a 48e 45c 29b 28f 34a 33f 34b 36g 32e 32c 25d 26h 46b 46a 44d 46f 38d 42a 36d 22b 18e 40d 29a 38d 38e 44f 43f 32c 33f 32f 34g 35e 32b 42b 38e 48f 48c 43f 43b 29b 23a 23a 23a 41e 25a 22b 22f 34g 37e 35a 32c 32g 32b 37b 37b
-24: 35a 35b 37c 25d 31a 17c 17f 31d 25a 32e 34a 37e 25b 25a 33b 32g 34f 35g 28d 29e 23b 22f 37f 36d 32d 32d 35g 33d 35a 34a 33b 32e 32a 25d 22e 31a 31d 25a 42d 43e 43e 28g 25e 37b 37a 35f 36d 33a 37a 34c 42d 38a 38b 38a 45a 46c 43f 36g 22b 8b 8a 40d 29a 46c 48g 38d 42a 36a 37b 36d 35b 37e 43b 38b 38a 38b 42e 42d 28g 31a 17a 17c 17e 22f 25d 25e 36d 25b 22a 25a 36a 35f 35e 32e
-16: 22a 25a 37f 37a 25d 31a 21d 21c 22f 33b 36d 33f 25d 25e 33a 36a 36a 34a 43b 29b 40e 22f 37g 32d 37c 34g 37e 33f 36b 33f 32b 35g 32d 34e 33b 25d 31a 22f 34g 36e 33e 33d 33d 32f 32e 32f 36c 37g 34f 36b 36c 43b 38d 38e 47a 29b 41e 22a 31e 5b 16d 5a 10f 45g 45g 45b 38d 43a 42a 36c 35g 34c 43b 38d 38e 43f 37g 37e 34d 22b 19b 18c 17e 31d 25a 33d 25b 31e 20b 31d 25a 34g 33b 34g
-8: 21e 22f 35f 35g 34c 25d 22e 22e 25e 37a 36f 34f 35d 34a 34d 32g 32b 25b 26f 23b 19b 22f 33a 37c 36f 33e 34c 32f 34c 34b 36b 32a 35b 32c 35a 34c 22b 31d 25a 35c 35a 35g 35d 35e 33a 34c 35b 37c 37g 35g 35g 42d 43e 38a 38b 28g 22e 22e 22e 9g 24c 5e 13e 29a 44f 46d 48b 44f 43f 36e 33c 34b 43b 45b 38b 42e 32a 35f 36b 25d 22e 31a 31b 31a 31d 25a 22b 18b 20g 21g 22f 35e 34f 32g
0: 22e 25e 33b 35g 34c 34d 35f 36a 37e 36d 32g 33a 35d 33e 37g 37b 33e 25d 26h 29d 40a 31d 25a 34e 36c 34g 36b 35e 33e 33a 36c 33c 32g 34c 35f 36b 25d 31a 31d 25a 25b 25a 32a 36e 36a 37c 25b 22a 22a 25a 33a 33e 33e 43b 43f 37g 34a 34a 33b 33f 25d 22e 22e 26h 44a 47a 46a 45a 38d 43a 42a 42b 38e 38b 42e 36b 37c 37g 32e 35g 32d 25d 25e 25d 22e 25e 25d 31a 20f 17f 31d 25a 34d 32b
8: 36d 33f 34a 36e 36c 35a 33c 34b 32b 35e 33g 33e 35d 36d 33g 34a 37f 42b 38e 45c 23b 31b 25e 37b 34a 35c 36e 34b 36a 37g 34e 37g 37d 33f 32a 37d 33c 22b 20f 31d 31e 22f 32a 32g 34e 25b 31e 20a 20c 22f 33g 36a 42b 38e 26b 25a 32f 34c 37c 36e 37b 33f 36c 43b 48b 38b 43e 38a 29b 29a 38d 38e 47c 43f 34g 32f 34g 34g 32g 33d 32c 35a 35b 35a 37g 36a 33a 22b 19g 21d 21g 22f 36d 34a
16: 35b 35e 35f 34g 33d 37c 35c 36a 32c 33c 34e 32g 33c 37e 36g 35g 36c 43b 29b 29a 26d 25e 33c 37e 33d 36f 32c 33c 33a 36e 35d 37b 35e 34e 35e 36d 36e 25d 31a 20f 17b 31d 22a 22a 22a 31e 21d 18a 17e 22f 32f 37d 28b 23a 40e 22f 37f 34g 34f 32g 33a 34e 36b 43b 48b 43f 42b 38e 29d 29e 47b 44a 47f 43f 34b 36d 35f 37g 35c 35c 34f 36f 32e 34c 35e 35c 35g 25d 22e 31a 18b 22f 32g 34f
24: 35b 37g 33c 32e 37b 34e 34g 35d 35c 32g 35c 34f 37e 35d 36e 36e 25b 26f 29d 29e 43f 36d 32b 32c 32c 36f 32c 33b 34d 33e 34a 32a 35a 33a 34c 32b 32a 33c 25d 31a 18g 19b 19e 20c 20c 17e 17b 17a 19e 31d 25a 25b 31e 17e 31b 25e 36f 33b 33f 37a 34f 32e 34f 43b 45c 38d 38e 48a 44g 47c 44a 45c 46f 43f 36a 37b 34e 34f 36a 33d 37b 36d 32f 32b 35g 33b 32b 35b 33b 22b 21g 31d 22a 25a
32: 34c 34a 34f 36e 36b 36c 34b 37c 36a 34e 33e 32b 32b 34b 33d 37g 28d 29e 44b 48f 43f 36c 34a 34b 36c 34g 32g 32f 33e 32e 35a 37f 35b 32g 36c 32e 37g 32d 35b 25d 22e 31a 17b 18d 17e 31b 22e 31a 17f 20a 22f 22b 19d 31b 25e 35a 36d 34b 35e 36a 33b 34b 36d 42d 43e 38a 46g 47g 47d 48d 48f 46b 44g 38d 43a 42a 35b 34e 34f 35f 35e 36d 35a 35b 34g 34g 36d 37a 36c 22b 21c 21a 18b 31d
40: 37a 35g 36b 37d 34b 32f 36b 37f 32b 33b 35d 37b 32f 34g 35e 33c 43b 47g 45d 38b 42e 33e 32a 37e 33a 34g 36c 32e 32g 36a 36e 35d 37d 36f 25b 22a 25a 33f 34c 32b 33f 25d 22e 22e 22e 25e 32b 25d 31a 21d 31d 31e 31b 25e 35c 35g 36c 33e 37c 35b 32f 34d 32c 32c 32a 42d 43e 43e 43e 38a 46c 46f 44a 38b 38a 43f 33g 37c 36d 36a 33e 33c 37d 36b 32f 37a 37g 32f 36g 22b 20c 8b 8a 18a
48: 32g 33g 33f 25b 25a 35a 32a 33e 35c 32d 36b 36f 32a 32a 36b 35e 43b 46f 46a 43f 36a 37c 35g 36d 36b 32e 32e 34c 37e 36g 37e 33a 34d 32d 25d 31a 31d 22a 22a 25a 37c 37a 35c 32b 34b 35g 36g 34e 25d 31a 18b 19d 22f 33e 36b 34e 35a 32f 37f 32f 34f 35c 36b 37g 33b 35g 32b 25b 28a 38e 44c 47d 44f 38d 38e 43f 36c 37b 36d 34d 32g 37f 33b 35e 35e 34d 33c 36b 34g 25d 31a 8d 8e 19a
56: 35a 35c 33c 22b 22f 37b 25b 22a 25a 35a 35d 37c 36d 34b 36f 42b 38e 46b 44a 38d 42a 36d 36a 33a 35d 33a 34f 36g 37a 35g 35f 33a 34b 34a 34a 25d 22e 31a 19e 31d 25a 32c 36b 37b 32a 33e 34c 36c 34c 25d 22e 22e 25e 25b 22a 22a 25a 32b 33a 33g 33f 33d 37g 33a 35b 33e 34f 22b 40d 29a 46f 46d 45f 38b 38a 43f 33c 35e 32g 37e 37e 37e 33c 32e 32e 37e 32c 35f 34g 36b 25d 31a 20a 20g
64: 34g 36c 35a 22b 22f 34d 25d 31a 22f 34g 33d 35d 37a 33g 42b 38e 38b 38a 47b 44g 43f 32c 34d 37f 32g 33c 33e 33d 34g 33a 35f 37c 34e 35c 36f 36f 37d 25d 31a 21d 22f 32e 36a 32c 37a 34f 37b 32d 34e 37e 32a 36c 25b 31e 21c 31b 25e 33g 32b 36b 34f 34d 35f 32a 33g 35g 34c 22b 40b 29e 45a 44d 44e 38d 38e 43f 36a 32a 34b 36f 35g 36f 32e 34b 36g 37f 34b 32f 37a 35d 37e 22b 19g 17c
72: 32d 32g 35b 22b 22f 35g 32f 25d 25e 37f 33f 32g 42b 43a 38e 38b 42e 42d 38a 46b 43f 33g 36d 36f 34a 34g 32e 36e 34g 34b 35a 35b 35b 36f 33c 35c 36f 36g 22b 18a 31d 25a 33b 34a 35e 37e 34b 35c 36d 35c 34c 25b 31e 19c 31b 25e 35c 37e 34f 35f 32a 33c 32c 36e 34c 36e 33e 25d 26h 38b 43e 38a 48d 47c 38b 42e 34g 34e 36b 34e 32d 33c 32a 36g 34e 33e 35d 36g 34g 34d 33a 22b 19d 19a
80: 37g 32g 37a 25d 25e 34g 36a 34e 36b 36e 32f 34f 43b 48g 38b 42e 34d 36b 43b 38b 42e 33g 35a 32e 34e 34f 33c 34d 37a 35c 36f 36g 37b 32d 32b 35e 32c 37c 22b 21c 20f 22f 36g 37f 35d 34f 25b 22a 25a 35b 25b 31e 21f 18b 22f 36f 32e 33d 36c 35c 34d 34f 35g 37d 36f 34c 33c 34a 42d 42e 33f 42d 43e 43e 42e 37b 25b 25a 36e 34d 37b 36c 34b 33e 36g 33a 35e 32d 34c 36a 32c 25d 22e 22e
88: 35e 36f 37e 34d 35c 34c 34b 36g 34a 37g 33d 35c 43b 46a 43f 34d 35g 35c 43b 43f 36e 37c 37b 37a 32e 32g 35f 35e 37a 33e 36a 35f 33e 33e 36f 36b 34e 37g 25d 31a 18g 31d 25a 33g 25b 22a 31e 18f 31d 25a 22b 18c 31b 22e 25e 36b 37e 34g 32f 33b 35f 37c 37c 32f 33a 37g 37c 37g 32c 36f 36g 37c 25b 25a 33f 34e 22b 31d 25a 34f 33g 35b 37d 33d 32b 34b 37a 37c 36g 37b 32b 32f 34g 34b
96: 33g 35a 37c 36g 34f 36a 33c 33b 32e 36d 36f 42b 38e 44b 38d 43a 42a 36a 43b 43f 35f 37d 32c 37f 36e 33e 36b 34d 36a 35a 34e 34f 35a 33b 35e 32d 34g 36e 35f 25d 31a 20b 22f 33g 25d 31a 17g 20a 20f 22f 25d 22e 25e 37b 36f 37c 34b 32b 32d 33g 32c 33e 36c 37f 36c 35b 32c 32g 33a 32e 34d 25b 31e 22f 36g 37d 25d 31a 22f 36c 36a 35c 35c 37f 33g 32b 33f 36a 34e 32c 33f 37d 33c 35a
104: 33f 34d 33f 35f 32c 25b 25a 33d 36a 42b 43a 38e 38b 43e 43e 38a 43f 32c 43b 38d 28c 25a 32b 33a 34g 32a 34b 35b 36d 34c 37b 35f 33f 36g 37e 33e 33c 34e 35f 37f 25d 22e 25e 34g 35a 25d 22e 22e 22e 25e 33a 32e 35e 32e 36c 34e 36f 34f 37g 37b 33e 37e 36d 35e 35c 35d 35g 34d 36d 35b 32a 25d 22e 25e 36c 33c 35g 25d 25e 33g 32e 35d 33f 32b 25b 22a 25a 32g 36c 25b 22a 22a 25a 35d
112: 37f 36d 33f 36f 36g 25d 25e 37c 42b 38e 38b 43e 42e 33e 42b 38e 43f 42b 38e 29b 40e 31d 25a 37b 32g 32a 36c 36b 32f 32d 34g 32e 33e 34g 34f 32b 34g 33c 34b 35a 32e 36g 34b 32d 32d 34g 32b 35c 35c 36c 32b 36d 36c 34f 33b 37c 33c 37g 36b 33g 34e 35f 35a 32f 35c 35d 32b 33a 36c 36a 34d 37c 32c 36f 36b 37g 36a 33a 35d 33d 33f 34g 35a 25b 31e 17d 31d 25a 33b 22b 18e 19f 22f 35g
120: 34g 25b 25a 35a 37b 35e 33f 42b 38e 38b 42e 32d 35a 37c 43b 46b 43f 43b 46d 29d 40a 18a 22f 25b 22a 25a 36b 33c 37d 33a 35c 33b 32a 37d 36g 34e 36f 36a 32g 32c 34b 35g 34e 35b 33e 33c 35a 35a 35a 36f 33e 32f 34d 34a 35a 36e 36f 34g 33f 33e 32d 32e 32f 34f 37b 32g 35b 35a 37c 32e 36a 33a 33b 36a 35d 33a 32b 35d 32c 32g 36f 34f 35f 25d 31a 17f 20e 22f 37b 25d 22e 22e 25e 34d
128: 37d 25d 25e 34g 33c 32d 42b 38e 38b 42e 32g 36e 33b 35b 43b 45d 38d 38e 46d 47d 23b 31b 25e 25d 22e 25e 34e 33d 33g 37f 37e 32a 36d 37c 37f 37b 33f 33b 36f 35g 36c 34a 36c 37d 35d 36c 34e 34d 32d 36e 34d 34b 37b 32g 37d 32a 36f 33b 33a 32b 35a 35e 35d 32f 32b 33f 36b 33c 33c 36g 32a 36b 35g 33a 36e 33a 33c 36f 36c 37a 32a 36d 37b 34g 25d 22e 22e 25e 34a 32g 34f 37e 32c 33c
136: 36a 33e 34a 36b 37f 25b 26f 38b 42e 37e 32e 37c 36e 42b 38e 44e 44d 44f 48a 29b 40e 31d 25a 32f 37b 37a 32f 36g 37c 36e 34a 33c 36e 37c 34b 33b 37f 36d 33f 33a 37d 35d 35d 34c 33f 35f 35f 33f 34d 34f 33b 32g 33g 37g 34e 37d 36c 37c 35d 36c 34f 34d 34e 36e 34a 35d 35e 36b 33e 35a 33f 36e 34e 34c 36a 36a 34g 32c 37e 32c 32g 33a 25b 22a 22a 22a 25a 35b 32b 37b 34g 32f 34d 35c
144: 35f 32c 25b 22a 22a 31e 23f 26b 25a 32e 37f 34c 34d 42d 38a 46f 45b 48g 29b 40e 18b 17d 31d 25a 33d 35a 35g 37a 35f 36d 36c 37c 35a 35c 34d 33f 36f 34c 32b 37a 37g 34a 37b 34g 36d 33c 37d 34f 37f 36f 35g 37a 25b 22a 22a 22a 22a 22a 25a 36c 32e 36f 37f 34f 32f 35f 35g 25b 22a 22a 22a 25a 35c 36g 35b 32e 34c 34e 25b 25a 32d 25b 31e 19a 19f 20f 22f 36e 32g 36g 33e 33b 36e 33b
152: 36a 25b 31e 21f 19d 17a 40d 40e 22f 37g 32f 33a 33c 34c 28b 23a 29a 47g 29d 40a 20d 17g 31b 25e 34f 34f 32a 37a 33f 34d 32d 33e 35c 37a 34f 33b 33b 33e 35g 32a 34b 36g 36f 35g 36b 36a 32b 37f 34a 37a 25b 25a 22b 21a 31b 31a 17a 18a 22f 34f 32b 35b 36c 34f 37d 36e 37a 22b 21f 21a 31b 25e 33g 36f 37b 32a 34a 33d 22b 31d 25a 22b 18b 18c 18c 31b 25e 36f 33f 35f 36d 33c 36g 36c
160: 25b 31e 20e 21b 20b 19d 18c 19g 22f 35c 33f 36a 35g 36e 25d 22e 26h 44b 45b 26d 22e 22e 25e 36g 35e 33b 37f 34g 36a 36f 37d 34g 35f 37d 37g 32c 33d 37e 33a 32g 35b 32d 34d 36a 36e 36b 34f 36g 35f 36e 25d 25e 25d 22e 25e 25d 22e 31a 31d 25a 37d 33c 35b 32c 33f 33e 25b 31e 31b 22e 25e 34b 33a 32f 33f 35c 32c 36b 25d 31a 31d 31e 18c 31b 22e 25e 37e 33f 35g 37f 32b 35b 37b 35a
168: 31e 21a 18g 18f 19e 31b 31a 18d 31d 25a 34e 36c 37b 33c 35c 34e 43b 47c 38b 42e 37d 32a 33d 35d 32a 37g 36f 36c 33c 32d 35g 37d 36e 32a 35g 37d 32d 32e 34d 32f 34a 36a 32b 36b 35b 36b 32d 35g 32a 36d 36f 34c 33g 36g 32g 36f 35f 25d 31a 22f 34a 33b 25b 22a 22a 22a 31e 31b 25e 34f 37g 37c 37g 36c 34c 36a 32f 36a 36d 25d 22e 22e 22e 25e 36c 32g 32b 37a 36c 32g 35f 32d 35d 32c
176: 21d 18c 21b 20g 31b 25e 22b 19d 21g 31d 25a 33d 25b 25a 35f 42b 38e 38b 42e 33a 33b 35b 35e 32c 32d 36d 32a 35g 34f 35f 32c 35e 32b 37e 36e 36b 34f 32f 35d 35f 37b 34e 36e 32b 35b 32a 36e 36b 34g 34f 37e 34e 32a 35g 32e 34f 37f 34e 22b 22f 37b 36b 22b 19e 21a 17g 18a 22f 33a 37a 35e 25b 22a 25a 34a 32g 36b 34a 32a 32e 34e 32g 32f 36f 35g 35c 32e 32b 33d 32g 32e 25b 25a 34a
184: 22e 22e 22e 31a 31d 22a 31e 8b 8a 19c 31d 22a 31e 31d 22a 26f 44f 26b 25a 33b 33e 33f 33c 25b 25a 35e 35g 35a 25b 22a 25a 32g 32f 34g 35e 36d 33b 34d 37g 34b 34e 35c 33c 35f 34d 32g 34d 33d 35f 36g 33b 33d 33g 36g 35g 36g 37e 33g 25d 25e 35a 32a 25d 22e 22e 22e 22e 25e 37c 33b 34d 22b 31b 25e 35f 35d 33a 35c 35c 36f 33b 33e 33e 33b 35b 32c 34d 37c 33d 34a 33g 22b 31d 22a
192: 32f 36e 32a 22b 19a 21c 20c 8d 8e 17f 21f 8b 5a 5a 5a 27e 10a 40e 22f 25b 22a 22a 22a 31e 31d 22a 22a 22a 31e 20e 31d 25a 34a 34c 35c 34d 33b 35g 33c 32c 32g 33c 34f 33a 36b 33f 34f 33e 36a 34b 36d 35c 36c 35f 34f 25b 22a 22a 22a 22a 25a 36d 36f 36f 34e 35d 36g 34g 37a 34g 33b 25d 25e 35f 35d 35f 33b 33g 33a 32f 36g 33c 35f 32g 32b 32g 37b 35a 36a 37g 35b 25d 31a 17g
200: 32b 35e 25b 31e 31b 22e 22e 31a 18a 21e 18a 8d 5e 5e 5e 5e 8e 19d 22f 22b 21b 8b 5a 5a 5a 5a 8a 19e 20f 19g 21f 31d 25a 33g 32a 32a 34c 32d 32a 35c 34f 35a 35c 35f 25b 22a 25a 35b 33e 35c 37b 36c 33d 33d 25b 31e 31b 22e 22e 22e 25e 33b 35e 33f 34b 34g 36b 33f 33c 37d 33b 36e 36e 33f 32f 33d 36f 37d 34d 35e 35g 37g 37c 32e 32b 32a 33b 25b 22a 25a 37c 33c 22b 17b
208: 36b 37f 22b 8b 24e 9a 25a 25d 22e 31a 31b 22e 22e 31a 8b 5a 5a 5a 9f 9b 8a 8d 5e 16a 4e 3e 5f 21c 20f 20e 19c 21e 31d 25a 35c 25b 25a 33e 37e 35b 34f 32c 36c 25b 31e 21a 22f 35d 36g 33d 33e 36c 35e 32c 25d 22e 25e 32g 32a 33a 35g 34b 36d 35b 33d 33b 37e 34f 34d 25b 25a 35b 32d 36g 37e 34g 34b 37a 34b 37d 32a 35c 36b 34a 34c 37d 36e 25d 22e 25e 35f 32e 25d 31a
216: 37c 35b 22b 5b 1e 5f 31d 25a 33f 22b 22f 32e 37e 22b 8d 16a 0b 0g 24b 11g 8e 18b 31b 9g 24c 5e 8e 19c 20a 21g 21a 31b 31a 31d 22a 31e 22f 32g 35a 33c 35d 34f 32e 22b 8b 8a 22f 36c 36a 36a 34c 35d 36d 37f 32f 36c 32e 34g 33e 34a 35a 36g 33b 32a 33c 35e 34d 35d 36b 22b 22f 35a 32f 34a 37c 34g 35a 37b 36f 32f 35e 35d 35g 33g 35f 33c 32b 37b 32a 32g 35c 33a 34e 25d
224: 33b 33c 25d 9g 30a 5f 31b 25e 36e 25d 25e 25b 22a 31e 31b 9g 24c 16a 5f 31b 22e 22e 25e 35d 25d 31a 17a 31b 22e 22e 22e 25e 25d 22e 22e 22e 25e 37b 36f 35b 37f 33d 37e 22b 5b 5f 22f 33a 33c 37c 36g 32e 33a 36g 34b 36c 33g 32g 32a 37d 33g 33d 32g 34f 35e 37b 35c 36e 34g 25d 25e 36b 32c 35a 33b 33a 34c 36d 33d 37b 35d 37e 33b 35c 32g 33a 37a 34f 34b 36f 36b 32c 35c 35a
232: 32e 32a 36c 25b 11g 8e 22f 32d 35c 36a 33c 22b 31b 22e 25e 32d 22b 8d 8e 22f 33b 35b 35a 36g 34b 25d 22e 25e 36a 36g 35e 37c 35c 37d 33c 33b 33g 33c 34g 35f 34a 33c 35a 22b 5b 16d 9f 36a 32d 32g 33b 37c 34b 36f 37f 35f 32d 35b 35c 34e 33b 33b 34d 35f 35e 34f 36b 32a 36f 36a 36a 34a 36e 37a 37c 32e 33f 37g 37e 35a 34g 37e 34f 35e 34g 32b 32c 36e 35d 35f 37d 36b 33g 32c
240: 33b 33f 34c 25d 31a 19f 31d 22a 25a 34f 32g 22b 22f 36a 33d 36c 25d 31a 31b 25e 33f 36c 32b 34e 35e 25b 22a 25a 32c 32a 36g 33f 36g 37a 35g 33f 36g 36a 35a 32f 37d 33f 36a 25d 9g 24c 9h 33b 34a 34d 32e 33d 32d 32d 33g 35g 36c 33e 37e 34d 36a 35e 36e 34e 37a 34a 37b 34c 37e 36a 32e 36g 36e 36e 35a 35a 36g 37a 32d 35f 36c 37c 36f 32g 34d 32e 33b 35f 36d 35a 25b 25a 36c 37c
248: 35d 37e 36b 37d 22b 21a 20a 31b 25e 35f 34f 25d 25e 25b 25a 37c 32a 22b 22f 32a 36b 33e 33b 33b 37f 22b 20b 22f 35b 36d 34d 35f 33c 36g 34d 32f 36c 37f 35g 35a 36e 32g 34b 33g 36d 25d 25e 36d 33c 37f 36f 37d 36d 37f 33g 37e 34e 35d 35d 35e 34a 37c 32a 32a 36d 35b 32b 35f 35e 32e 35e 34c 35d 36g 37d 32e 32g 35e 35f 32a 33g 37f 34f 35d 34g 35a 34g 33d 37f 35b 25d 25e 34e 33g
256: 35b 34b 32g 35f 25d 31a 20e 22f 35g 25b 22a 22a 22a 31e 22f 34f 35a 22b 22f 32e 32b 37e 34a 36a 37b 22b 31b 25e 32d 32a 35g 34g 33d 33g 32c 37e 33g 36e 33b 36g 35g 35g 36f 36a 34a 33a 32g 34g 35e 34e 33a 36b 33b 32b 37d 32f 35a 37d 32f 36b 35b 36f 34c 35d 32c 33d 36b 33g 37c 35e 36b 34c 36g 36a 36c 33c 32e 36a 36d 34g 36c 34g 37g 34g 35e 33g 36e 33d 36f 33d 35g 36c 35d 37e
264: 35f 36d 36d 25b 25a 22b 17b 31d 22a 31e 17f 8b 8a 21a 22f 33d 25b 31e 22f 35e 33f 33b 37e 33d 34a 22b 22f 36b 37e 36f 36b 36b 34d 36e 33f 36c 34f 32a 37e 35a 35c 35b 33g 35b 35e 35f 32c 36f 33c 37e 35b 34a 34g 32e 34d 34d 36f 32a 34g 35c 32d 32b 34e 35a 35b 33b 33d 37c 32a 32d 36e 32a 34f 35c 35d 33d 32f 34a 36d 37g 34d 35a 32f 37c 32c 35c 34f 32g 34g 37b 36e 32e 35c 32f
272: 32e 35b 36c 22b 31d 31e 17b 20a 21a 17f 31b 9g 11h 20d 22f 34e 22b 19c 22f 32c 32e 37d 34b 34b 25b 31e 22f 37d 32c 32f 35b 34b 33a 32f 33e 35f 37d 34c 32g 37c 36g 32c 34f 34d 32c 32b 36f 34c 32g 35a 37g 35e 37a 32b 35f 34c 35e 34a 36a 33g 32a 37b 37a 33b 32g 35g 37e 33f 33e 32b 33f 32d 35b 37a 34c 35f 34c 34b 34d 32f 37b 37f 32a 32c 37c 35c 34f 37d 33d 34b 34g 36g 33c 33b
```

End of map.
