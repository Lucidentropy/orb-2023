# Ant Hill (Starsiege: Tribes map)

A description of the Ant Hill map from Starsiege: Tribes (1998), for rebuilding it in another game or engine. The values come from the game's own mission, terrain and model files. Lengths are in meters and angles in radians unless noted.

Sections: 1 Overview, 2 Coordinates, 3 Environment, 4 Objects, 5 Buildings, 6 Shapes, 7 Textures, 8 Files and formats, 9 Terrain. The last line is "End of map."; if it is missing, this copy was cut short.

## 1. Overview

- Map id: `anthill`
- Mission type: Capture and Hold, C&H
- Score limit: 200
- World: alien (palette `alien.day`)
- Play area: x -461 to 439, y -232 to 668
- Preview: https://clanorb.com/tribes?map=anthill

Briefing from the game:

> Mission Type: Capture and Hold
>
> Planet: Theta Draconis IV
>
> Weather: Clear
>
> Time of Day: Midday
>
> Number of Teams: 2
>
> Briefing: The Blood Eagle and Diamond Sword battle for possession of an alien structure. There are four entrances, but only one control point. Points are given to the tribe holding that control point. The first team to reach 200 points shall be victorious!

Named places:

| Place | Team | Position x, y, z |
| --- | --- | --- |
| Blood Eagle base | Blood Eagle | -314, 209, 133 |
| Diamond Sword base | Diamond Sword | 355, 112, 103 |
| the Structure | none | 8, 231, 33 |

## 2. Coordinates

- Right-handed, z up: x is east, y is north, z is height. 1 unit is 1 m.
- Rotations are `rx, ry, rz`. A point `v` of a model lands at `position + Rz(rz) · Rx(rx) · Ry(ry) · v`, each a standard right-handed rotation matrix.
- For a y-up engine, use `(x, z, -y)`. The building vertices in `interiors.bin` are already stored that way.
- Scale reference: a player in light armor is 2.2 m tall, runs at 11 m/s and jets forward at up to 22 m/s.

## 3. Environment

- Direction to the sun: (0.579, 0.335, 0.743), azimuth 60° clockwise from north, 48° above the horizon.
- Sunlight RGB (0 to 1): 0.7, 0.7, 0.7
- Ambient light RGB (0 to 1): 0.3, 0.3, 0.3
- Haze: starts at 200 m and is solid at 300 m, the view distance. Colour #e5ccb2.
- Sky: no texture, a solid #e5ccb2.
- Weather: none.
- Gravity: (0, 0, -20) m/s².

## 4. Objects

Everything the mission places. "Team" is the side that owns it at the start; "none" is neutral or capturable. "Group" is the mission folder it sits in: objects that share one, such as a tower, its switch and its turrets, belong together.

### Buildings and rocks (10)

"Model" is listed in section 5.

| Model | Name | Team | Group | Position x, y, z | Rotation rx, ry, rz |
| --- | --- | --- | --- | --- | --- |
| bedrop | bedrop1 | Blood Eagle | Items | -314.55, 209.45, 133.69 | 0, 0, 2.0398 |
| swdrop | swdrop1 | Diamond Sword | Items | 355.75, 112.55, 103.15 | 0, 0, -0.26 |
| DSScargo3 | DSscargo31 | Diamond Sword | Items | 351, 94.31, 125.15 | 0, 0, -0.28 |
| BAShapeD | BAShapeD1 | none | Tower1 | 8, 232, 48.42 | 0, 0, 1.5706 |
| BATower | BATower1 | none | Tower1 | 88, 272, 60.42 | 0, 0, 3.1414 |
| BATower | BATower1 | none | Tower1 | 47.97, 143.97, 60.22 | 0, 0, 1.5707 |
| BATower | BATower1 | none | Tower1 | -72, 192, 60.42 | 0, 0, 0 |
| BATower | BATower1 | none | Tower1 | -31.99, 320, 60.42 | 0, 0, -1.5707 |
| observation | observation1 | none | Tower1 | -4.02, 219.63, 78.88 | 0, 0, 0 |
| Scargo3 | scargo31 | none | - | 8.07, 231.77, 32.42 | 0, 0, 0 |

### Equipment, turrets and items (70)

"Type" is described in section 6.

| Type | Name | Team | Group | Position x, y, z | Rotation rx, ry, rz |
| --- | --- | --- | --- | --- | --- |
| AmmoStation | Ammo Station #1 | Blood Eagle | Items | -321.81, 180.5, 141.25 | 0, 0, 2.8198 |
| AmmoStation | Ammo Station #2 | Blood Eagle | Items | -342.44, 220.94, 141.19 | 0, 0, 1.3198 |
| InventoryStation | Inventory Station #1 | Blood Eagle | Items | -309.35, 234.5, 141.19 | 0, 0, -1.1198 |
| InventoryStation | Inventory Station #2 | Blood Eagle | Items | -283.13, 203, 141.94 | 0, 0, -1.0798 |
| InventoryStation | Inventory Station #3 | Blood Eagle | Items | -309.85, 202.13, 147.19 | 0, 0, 0.48 |
| InventoryStation | Inventory Station #4 | Blood Eagle | Items | -304, 204.48, 147.19 | 0, 0, 0.4 |
| PortGenerator | Generator #1 | Blood Eagle | Items | -310.57, 215.69, 149.19 | 0, 0, 0.46 |
| PortGenerator | Generator #2 | Blood Eagle | Items | -307.42, 208.44, 149.19 | 0, 0, -2.6798 |
| RepairPack | RepairPack1 | Blood Eagle | Items | -313.17, 199.93, 141.96 | 0, 0, 0 |
| RepairPack | RepairPack1 | Blood Eagle | Items | -322.14, 215.97, 142.01 | 0, 0, 0 |
| HTwoPanel | DisplayH21 | Blood Eagle | Items | -309.52, 201.08, 154.58 | 0, 0, 2.0198 |
| HTwoPanel | DisplayH21 | Blood Eagle | Items | -318.38, 218.56, 154.54 | 0, 0, -1.0998 |
| VOnePanel | DisplayV11 | Blood Eagle | Items | -299.29, 241.5, 148.25 | 0, -1.5706, -0.5993 |
| VOnePanel | DisplayV11 | Blood Eagle | Items | -297.81, 236.48, 148.28 | 0, -1.5706, -1.6191 |
| CommandStation | Command Station | Blood Eagle | Items | -299.2, 239.63, 146.65 | 0, 0, -1.0798 |
| PlasmaTurret | Plasma Turret | Blood Eagle | Items | -313.84, 223, 153.69 | 0, 0, -1.0798 |
| IndoorTurret | Indoor Turret #1 | Blood Eagle | Items | -312.51, 210.5, 146.18 | 0, 3.1413, 0.48 |
| MediumPulseSensor | Pulse Sensor | Blood Eagle | Items | -313.05, 206.38, 158.44 | 0, 0, -1.0998 |
| RocketTurret | Rocket Turret | Blood Eagle | Items | -303.5, 202.44, 153.69 | 0, 0, -1.1398 |
| HOnePanel | DisplayH11 | Blood Eagle | Items / Panels | -301.22, 232.92, 147.56 | 0, 0, 0.46 |
| HTwoPanel | DisplayH21 | Blood Eagle | Items / Panels | -305.83, 242.01, 147.58 | 0, 0, 0.46 |
| PortGenerator | Generator #1 | Diamond Sword | Items | 354.66, 86.23, 109.15 | 0, 0, 1.2798 |
| PortGenerator | Generator #2 | Diamond Sword | Items | 343.34, 89, 109.15 | 0, 0, -1.8398 |
| AmmoStation | Ammo Station #1 | Diamond Sword | Items | 356.13, 100.64, 108.15 | 0, 0, -0.26 |
| InventoryStation | Inventory Station #1 | Diamond Sword | Items | 366.55, 111.39, 108.15 | 0, 0, -1.8398 |
| InventoryStation | Inventory Station #2 | Diamond Sword | Items | 361.4, 113.08, 120.14 | 0, 0, -1.8598 |
| InventoryStation | Inventory Station #3 | Diamond Sword | Items | 350.07, 90.84, 114.15 | 0, 0, 2.883 |
| CommandStation | Command Station | Diamond Sword | Items | 350.79, 102.31, 120.15 | 0, 0, -0.28 |
| HTwoPanel | DisplayH21 | Diamond Sword | Items | 350.89, 103, 121.68 | 0, 0, -0.26 |
| HTwoPanel | DisplayH21 | Diamond Sword | Items | 345.1, 94.2, 121.44 | 0, 0, 1.3198 |
| HOnePanel | DisplayH11 | Diamond Sword | Items | 355.52, 91.33, 121.43 | 0, 0, -1.803 |
| HOnePanel | DisplayH11 | Diamond Sword | Items | 344.5, 114.93, 109.92 | 0, 0, -0.26 |
| IndoorTurret | Indoor Turret #1 | Diamond Sword | Items | 355.31, 129.51, 113.09 | 0, -3.1413, -0.2401 |
| MediumPulseSensor | Pulse Sensor | Diamond Sword | Items | 358.75, 123.82, 128.15 | 0, 0, -0.26 |
| RocketTurret | Rocket Turret | Diamond Sword | Items | 350.51, 94.42, 126.65 | 0, 0, 1.2998 |
| PlasmaTurret | Plasma Turret | Diamond Sword | Items | 319.53, 123.65, 123.75 | 0, 0, -0.24 |
| HOnePanel | DisplayH11 | Diamond Sword | Items | 355.32, 83.18, 110.9 | 0, 0, 1.2998 |
| HTwoPanel | DisplayH21 | Diamond Sword | Items | 350.72, 80.05, 112.65 | 0, 0, -0.26 |
| YellowPanel | YellowPanel1 | Diamond Sword | Items | 347.34, 80.95, 109.9 | 0, 0, 2.8798 |
| RepairPack | RepairPack1 | Diamond Sword | Items | 348.34, 84.91, 109.55 | 0, 0, 0 |
| HTwoPanel | DisplayH21 | Diamond Sword | Panels | 362.47, 127.8, 109.91 | 0, 0, 1.3199 |
| STwoPanel | DisplayS21 | Diamond Sword | Panels | 357, 121.76, 110.89 | 0, 0, 1.3199 |
| STwoPanel | DisplayS21 | Diamond Sword | Panels | 356.75, 120.81, 110.89 | 0, 0, -1.8399 |
| STwoPanel | DisplayS21 | Diamond Sword | Panels | 357, 121.77, 109.9 | 0, 0, 1.2999 |
| STwoPanel | DisplayS21 | Diamond Sword | Panels | 356.75, 120.82, 109.9 | 0, 0, 1.3199 |
| STwoPanel | DisplayS21 | Diamond Sword | Panels | 343.78, 124.29, 110.91 | 0, 0, 1.3199 |
| STwoPanel | DisplayS21 | Diamond Sword | Panels | 344.02, 125.24, 110.89 | 0, 0, 1.3199 |
| STwoPanel | DisplayS21 | Diamond Sword | Panels | 344.02, 125.23, 109.91 | 0, 0, 1.3199 |
| STwoPanel | DisplayS21 | Diamond Sword | Panels | 343.77, 124.29, 109.91 | 0, 0, 1.3199 |
| BluePanel | BluePanel1 | Diamond Sword | Panels | 350.92, 103.15, 121.42 | 0, 0, 2.8831 |
| TowerSwitch | the Structure | none | Tower1 | 8.19, 231.55, 33.92 | -0.0267, 0.0211, -2.0586 |
| PortGenerator | Structure Generator | none | Tower1 | 7.78, 177.97, -30.58 | 0, 0, 1.5798 |
| AmmoStation | Structure Ammo #1 | none | Tower1 | 61.91, 232.31, -30.58 | 0, 0, -1.5598 |
| AmmoStation | Structure Ammo #2 | none | Tower1 | -46.75, 232.04, -30.58 | 0, 0, 1.6031 |
| RepairPatch | RepairPatch1 | none | Tower1 | 16.85, 183.47, -24.08 | 0, 3.083, 0 |
| RepairPatch | RepairPatch1 | none | Tower1 | 0.96, 183, -24.08 | 0, 3.083, 0 |
| RepairPatch | RepairPatch1 | none | Tower1 | -34.68, 223.96, 7.92 | 0, 3.083, -0.58 |
| RepairPatch | RepairPatch1 | none | Tower1 | -34.53, 239.8, 7.92 | 0, 0, 0 |
| RepairPatch | RepairPatch1 | none | Tower1 | 1.47, 280.13, -8.08 | 0, 0, 0 |
| RepairPatch | RepairPatch1 | none | Tower1 | 14.15, 280.17, -8.08 | 0, 0, 0 |
| RepairPatch | RepairPatch1 | none | Tower1 | 49.61, 239.97, 24.42 | 0, 0, 0 |
| RepairPatch | RepairPatch1 | none | Tower1 | 49.9, 223.55, 24.42 | 0, 0, 0 |
| CommandStation | Structure Command | none | Tower1 | 8.06, 287.32, -30.58 | 0, 0, 0 |
| MediumPulseSensor | Center Pulse Sensor | none | Tower1 | -4.03, 219.41, 102.38 | 0, 0, 0 |
| RocketTurret | North Rocket Turret | none | Tower1 | -32.11, 320.76, 102.4 | 0, 0, 0 |
| RocketTurret | South Rocket Turret | none | Tower1 | 47.95, 144.35, 102.2 | 0, 0, 0 |
| HOnePanel | DisplayH11 | none | - | 343.96, 81.86, 112.65 | 0, 0, 2.8598 |
| HTwoPanel | DisplayH21 | none | - | 341.43, 86.89, 110.91 | 0, 0, 1.3198 |
| VOnePanel | DisplayV11 | none | - | 344.75, 89.75, 110.88 | 0, 0, -0.26 |
| VTwoPanel | DisplayV21 | none | - | 353.94, 87.32, 110.9 | 0, 0, -0.26 |

### Elevators and doors (8)

Each moves between its path points. Elevators start at the first point. Doors are open at the first point and closed at the last.

| Type | Name | Team | Group | Path: (position) / (rotation) of each point |
| --- | --- | --- | --- | --- |
| elevator4x4 | elevator_4x41 | Blood Eagle | Items / Elevator | (-324.09, 204.63, 140.19) / (0, 0, -2.6799) → (-324.09, 204.63, 146.19) / (0, 0, -2.6799) → (-324.09, 204.63, 152.2) / (0, 0, -2.6799) |
| elevator4x4 | elevator_4x41 | Diamond Sword | Items / Elevator | (357.78, 104.78, 107.15) / (0, 0, -0.26) → (357.78, 104.78, 113.15) / (0, 0, -0.26) → (357.78, 104.78, 119.16) / (0, 0, -0.26) |
| elevator4x4 | elevator_4x41 | Diamond Sword | Items / Elevator2 | (354.33, 123.8, 113.16) / (0, 0, -0.26) → (354.33, 123.8, 119.16) / (0, 0, -0.26) |
| elevator16x16Octa | elevator16x16_octo1 | none | Tower1 / Elevator1 | (-71.97, 192.05, 7.42) / (0, 0, 0) → (-71.97, 192.05, 72.04) / (0, 0, 0) |
| elevator16x16Octa | elevator16x16_octo1 | none | Tower1 / Elevator2 | (48.07, 144.1, -24.58) / (0, 0, 0) → (48.07, 144.09, 71.78) / (0, 0, 0) |
| elevator16x16Octa | elevator16x16_octo1 | none | Tower1 / Elevator3 | (88.14, 271.96, 23.92) / (0, 0, 0) → (88.14, 271.96, 71.92) / (0, 0, 0) |
| elevator16x16Octa | elevator16x16_octo1 | none | Tower1 / Elevator4 | (-32.11, 320.18, -8.78) / (0, 0, 0) → (-32.11, 320.17, 71.86) / (0, 0, 0) |
| elevator16x16Octa | elevator16x16_octo1 | none | Tower1 / Elevator5 | (8, 232, -40.08) / (0, 0, 0) → (8, 232, -24.57) / (0, 0, 0) → (8, 232, -8.58) / (0, 0, 0) → (8, 232, 7.42) / (0, 0, 0) → (8, 232, 23.93) / (0, 0, 0) |

### Spawn points (64)

By team and group. Each is (x, y, z, heading rz).

- Blood Eagle, DropPoints / Start: (-325, 219.3, 142, -2.66) (-329.1, 216.4, 141.4, -2.56) (-320.7, 211.4, 141.6, 0.5) (-324.5, 209.7, 141.4, 0.54) (-313.1, 195.2, 141.4, 0.44) (-316.4, 193.6, 141.6, 0.46) (-320, 201, 141.4, -2.66) (-316.7, 202.6, 141.6, -2.66) (-305.5, 191.3, 147.7, 0.42) (-301.2, 193.2, 147.4, 0.48) (-297.4, 195.5, 147.8, 0.48) (-306.2, 241.1, 147.2, -2.62) (-304.1, 242.2, 147.3, -2.74) (-313.4, 197.4, 153.6, 0.48) (-322.8, 218.2, 153.8, -2.64) (-313.2, 209.9, 141.4, -1.1)
- Blood Eagle, DropPoints / Random: (-325, 219.3, 141.6, -2.66) (-329.1, 216.4, 141.6, -2.56) (-320.7, 211.4, 141.4, 0.5) (-324.5, 209.7, 141.4, 0.54) (-313.1, 195.2, 141.6, 0.44) (-316.4, 193.6, 141.4, 0.46) (-320, 201, 141.8, -2.66) (-316.7, 202.6, 141.4, -2.66) (-305.5, 191.3, 147.5, 0.42) (-301.2, 193.2, 147.4, 0.48) (-297.4, 195.5, 147.6, 0.48) (-306.9, 240.7, 147.2, -2.62) (-304.8, 241.9, 147.3, -2.74) (-313.4, 197.4, 153.8, 0.48) (-322.8, 218.2, 153.4, -2.64) (-313.2, 209.9, 141.6, -1.1)
- Diamond Sword, DropPoints / Start: (360.2, 108.8, 120.8, 1.34) (362.6, 116.8, 120.6, 1.3) (351.4, 105, 120.6, -0.26) (351.9, 115.8, 120.6, -1.82) (364.2, 121.1, 120.4, 1.28) (360.9, 125.3, 114.6, 1.32) (359.7, 120.4, 114.6, 1.3) (358, 114.6, 114.4, 1.28) (346.9, 100.4, 114.8, -1.84) (357.2, 97.6, 114.4, 1.32) (350, 99.5, 120.4, 2.92) (352.2, 108.3, 114.4, 2.9) (357, 96.3, 108.6, 1.3) (346.8, 99.4, 108.4, -1.86) (364.5, 115.1, 108.9, 2.82) (362.6, 109.3, 108.8, -0.3)
- Diamond Sword, DropPoints / Random: (360.2, 108.8, 121, 1.34) (362.6, 116.8, 120.4, 1.3) (351.4, 105, 120.4, -0.26) (351.7, 116, 120.4, -1.82) (364.2, 121.1, 120.6, 1.28) (360.9, 125.3, 114.8, 1.32) (359.7, 120.4, 114.8, 1.3) (358, 114.6, 114.6, 1.28) (346.9, 100.4, 114.6, -1.84) (357.3, 97.7, 114.4, 1.32) (350, 99.5, 120.8, 2.92) (352.2, 108.3, 114.4, 2.9) (357, 96.3, 108.4, 1.3) (346.8, 99.4, 108.6, -1.86) (364.5, 115.1, 108.5, 2.82) (362.6, 109.3, 108.6, -0.3)

### Viewpoints (13)

The mission's observer cameras, for comparing a rebuild with the original.

| Camera | Position x, y, z | Pitch (negative looks down) | Heading rz |
| --- | --- | --- | --- |
| Diamond Sword Camera 1 | 301.61, 64.88, 139.38 | -0.426 | -0.784 |
| Diamond Sword Camera 2 | 349.95, 80.97, 112.07 | -0.282 | 0.089 |
| Diamond Sword Camera 3 | 346.18, 91.38, 118.15 | -0.44 | -0.876 |
| Diamond Sword Camera 4 | 347.21, 103.69, 123.1 | -0.208 | -2.568 |
| Diamond Sword Camera 5 | 323.35, 142.05, 117.85 | -0.126 | -2.456 |
| Midfield Camera 1 | 96.12, 128.71, 115.8 | -0.374 | 0.717 |
| Midfield Camera 2 | -34.26, 231.8, 41.51 | -0.672 | -1.611 |
| Blood Eagle Camera 1 | -284.39, 252.88, 151.47 | -0.244 | 2.64 |
| Blood Eagle Camera 2 | -298.39, 235.07, 149.98 | -0.298 | 0.993 |
| Blood Eagle Camera 3 | -314.97, 194.42, 158 | -0.534 | -0.09 |
| Blood Eagle Camera 4 | -226.86, 200.42, 160.22 | -0.474 | 1.295 |
| Midfield Camera 3 | -73.57, 357.84, 128.43 | -0.54 | -2.583 |
| Midfield Camera 4 | -27.75, 272.08, -29.52 | 0.518 | -2.412 |

## 5. Buildings

Sizes are in the model's own axes before its rotation. Textures are listed with their layer in `interiors.png` and the area they cover, largest first. The full geometry, inside and out, is in `interiors.bin` (section 8).

| Model | Placed | Size x × y × z | Min corner | Max corner | Triangles | Textures (layer, m²) |
| --- | --- | --- | --- | --- | --- | --- |
| bedrop | 1 | 54 × 57.5 × 25 | -27, -32.3, -0.3 | 27, 25.3, 24.8 | 6966 | dropeagle6.bmp (9, 3633), dropeagle4.bmp (6, 2468), ext_grey3.bmp (5, 2397), dark_ft.bmp (4, 2123), metal_64b.bmp (1, 1092), metal_16b.bmp (10, 1063), dropeagle2.bmp (42, 866), ext_grey5.bmp (27, 706), base_cold.bmp (8, 572), cold_32b.bmp (7, 479), dropeagle3.bmp (11, 339), ext_grey9.bmp (3, 307), dropeagle7.bmp (13, 261), dropeagle1.bmp (12, 253), dark_32b.bmp (2, 232), iltmetalstrip.bmp (0, 230), cold_wt.bmp (29, 212), light_dark.bmp (15, 189), cold_16b.bmp (17, 172), base_rock.bmp (14, 102), cold_ft.bmp (24, 97), base_steel.bmp (19, 92), dropeagle5.bmp (40, 91), base_marble.bmp (30, 58), metal_wt.bmp (16, 54), light_cold.bmp (20, 44), carpet_base.bmp (23, 42), cold_64b.bmp (25, 40), special_shield.bmp (26, 33), steel_16b.bmp (41, 30), hdisplay_vertical.bmp (33, 30), idkvent.bmp (18, 29), dsply_hbd.bmp (36, 23), dark_64b.bmp (28, 16), gold_64b.bmp (22, 8), dsply_had.bmp (34, 8), metal_ft.bmp (21, 7), hdisplay_blue.bmp (38, 5), warm_16b.bmp (37, 4), dark_16b.bmp (39, 3), display_status.bmp (31, 3), display_cammera.bmp (32, 1), display_weapons.bmp (35, 1) |
| swdrop | 1 | 78 × 69.7 × 21 | -39, -47.7, 4 | 39, 22, 25 | 4259 | dropwolf2.bmp (46, 6044), wolf_shipffinal.bmp (64, 1888), dropwolf1.bmp (49, 1375), dark_ft.bmp (4, 1193), base_steel.bmp (19, 723), cold_16b.bmp (17, 250), droppheonix5.bmp (50, 225), dropwolf4.bmp (52, 218), base_rock.bmp (14, 194), light_dark.bmp (15, 190), ext_iron8.bmp (54, 151), base_gold.bmp (45, 116), base_cold.bmp (8, 113), dropwolf5.bmp (53, 107), dropwolf6.bmp (63, 92), carpet_base.bmp (23, 66), greyrib.bmp (58, 47), idkmetal.bmp (62, 43), base.emblem8.bmp (51, 37), iltwindow1.bmp (60, 34), hdisplay_blue.bmp (38, 32), base.emblem2.bmp (59, 32), special_shield.bmp (26, 27), display_command.bmp (55, 25), dsply_had.bmp (34, 24), hdisplay_yellow.bmp (44, 24), idkmetalstrip.bmp (47, 21), cold_32b.bmp (7, 21), ivent.bmp (57, 20), cold_64b.bmp (25, 19), light_cold.bmp (20, 16), display_comm.bmp (48, 9), dsply_hbd.bmp (36, 8), dsply_sbd.bmp (65, 8), hdisplay_vertical.bmp (33, 8), metal_wt.bmp (16, 7), base_copper.bmp (61, 5), panel1_vertical_broke2.bmp (43, 4), display_status.bmp (31, 3), metal_ft.bmp (21, 3), display_defense.bmp (56, 2), dark_32b.bmp (2, 0) |
| DSScargo3 | 1 | 4 × 3 × 1.5 | -2, -1.5, 0 | 2, 1.5, 1.5 | 60 | sworddrop4.bmp (68, 37), sworddrop1.bmp (67, 4), sworddrop3.bmp (66, 3) |
| BAShapeD | 1 | 196 × 180 × 88.5 | -98, -90, -88.5 | 98, 90, 0 | 7962 | iltconcrete.bmp (81, 22417), redrib.bmp (71, 17325), iconcretebock.bmp (79, 10687), idkwindow1.bmp (80, 8947), redvent.bmp (72, 4374), base_gold.bmp (45, 2442), droppheonix6.bmp (76, 2300), ds_bottom.bmp (69, 2056), iltmetalstrip.bmp (0, 1520), redylight.bmp (73, 1509), ivent.bmp (57, 1392), dark_ft.bmp (4, 724), droppheonix5.bmp (50, 512), idkmetal.bmp (62, 504), imp_wall2.bmp (70, 498), imp_wall1.bmp (74, 398), idkmetalstrip.bmp (47, 256), light_cold.bmp (20, 144), base.emblem11.bmp (77, 141), idkwindow2.bmp (78, 128), base.emblem1.bmp (75, 128) |
| BATower | 4 | 32 × 34 × 54 | -16, -17, -12 | 16, 17, 42 | 754 | idkwindow1.bmp (80, 2284), ds_bottom.bmp (69, 1192), redrib.bmp (71, 514), ivent.bmp (57, 513), idkmetal.bmp (62, 391), base_rock.bmp (14, 309), iconcretebock.bmp (79, 246), base.emblem8.bmp (51, 203), redvent.bmp (72, 196), idkmetalstrip.bmp (47, 152), iltwindow1.bmp (60, 102), redylight.bmp (73, 73), light_copper.bmp (82, 12) |
| observation | 1 | 16 × 16.1 × 26.1 | -8, -8.1, -2.6 | 8, 8, 23.5 | 294 | base_steel.bmp (19, 534), ext_grey2.bmp (84, 251), carpet_strait.bmp (83, 36), special_shield.bmp (26, 4), carpet_cap.bmp (85, 2) |
| Scargo3 | 1 | 4 × 3 × 1.5 | -2, -1.5, 0 | 2, 1.5, 1.5 | 62 | dropeagle7.bmp (13, 20), dropeagle2.bmp (42, 6), dropeagle6.bmp (9, 4), dropeagle4.bmp (6, 3) |

## 6. Shapes

What each object type in section 4 is. Sizes are at rest, before rotation. The geometry is in `shapes.bin` (section 8) under the shape name; a dash means that file does not have it.

| Type | What it is | Shape | Size x × y × z | Textures (layer) |
| --- | --- | --- | --- | --- |
| AmmoStation | Station that refills ammo | ammounit | 4.4 × 1.7 × 2.4 | amoncmd.bmp (4), amocmd00.bmp (35), redbrown_tex.bmp (0), amun01.bmp (34), red_blink0.bmp (36), blue_blink0.bmp (20) |
| InventoryStation | Station where players change armor, weapons and packs | inventory_sta | 5.2 × 1.8 × 3.6 | amoncmd.bmp (4), amocmd00.bmp (35), sat_up.bmp (42), invtpnl1.bmp (41), red_blink0.bmp (36), blue_blink0.bmp (20) |
| PortGenerator | Portable generator, smaller than the main one | generator_p | 1 × 1.4 × 2.1 | pwrgenr1.bmp (2), base_tex.bmp (5), tech_plate.bmp (12), portgen.bmp (32), portlit0.bmp (33), cylinder_tex.bmp (10), portgen3.bmp (31), blue_blink0.bmp (20) |
| RepairPack | Backpack with a repair gun, for fixing equipment and players | armorpack | 0.4 × 0.2 × 0.5 | armorpack.bmp (75), rlight00.bmp (74), rlite03.bmp (76) |
| HTwoPanel | Wide wall display, decoration | dsply_h2 | 4 × 0.2 × 2 | dsply_hb1.bmp (57) |
| VOnePanel | Tall wall display, decoration | dsply_v1 | 1 × 0.2 × 2 | dsply_va3.bmp (50) |
| CommandStation | Station with the commander map, for giving orders and controlling turrets | cmdpnl | 1.5 × 0.5 × 1.9 | amoncmd.bmp (4), cmdlite01.bmp (43), cmdpnl01.bmp (44), amocmd00.bmp (35), pwrgenr1.bmp (2), grn_blink0.bmp (45), blue_blink0.bmp (20) |
| PlasmaTurret | Turret that fires plasma | hellfiregun | 2.2 × 4.4 × 4.2 | redbrown_tex.bmp (0), pwrgenr1.bmp (2), amoncmd.bmp (4), hacgun.bmp (3), launcher.bmp (1) |
| IndoorTurret | Small turret mounted inside a base | indoorgun | 1 × 1 × 1.5 | id_flrgun.bmp (7) |
| MediumPulseSensor | Medium sensor that reveals enemies in range | sensor_pulse_med | 3.7 × 2.1 × 4.8 | tekpanel.bmp (9), radar.bmp (13), supply.bmp (11), cylinder_tex.bmp (10) |
| RocketTurret | Turret that fires missiles | missileturret | 3.1 × 4.3 × 5.7 | base_tex.bmp (5), missleturret.bmp (97), shinny_tech.bmp (96), scorp1.bmp (6), tech_plate.bmp (12) |
| HOnePanel | Wide wall display, decoration | dsply_h1 | 4 × 0.2 × 2 | dsply_ha.bmp (56) |
| elevator4x4 | Elevator platform, 4 × 4 m | - | - | - |
| YellowPanel | Wall display, decoration | panel_yellow | 4 × 0.2 × 2 | display_yellow.bmp (73) |
| STwoPanel | Wall display, decoration | - | - | - |
| BluePanel | Wall display, decoration | panel_blue | 4 × 0.2 × 2 | display_blue.bmp (62) |
| TowerSwitch | Switch a player touches to capture the place for their team | tower | 1 × 1 × 2.1 | ext_grey10.bmp (66), base.flag.bmp (72), light00.bmp (67) |
| RepairPatch | Small health pickup | armorpatch | 0.3 × 0.3 × 0.5 | armorkit.bmp (77) |
| elevator16x16Octa | Elevator platform, 16 × 16 m octagon | - | - | - |
| VTwoPanel | Tall wall display, decoration | dsply_v2 | 1 × 0.2 × 2 | dsply_vb1.bmp (54) |

## 7. Textures

Colours are the mean of each texture, for picking or generating replacements without the images.

### Ground tiles (51)

Image: https://clanorb.com/images/tribes/maps/anthill/tiles.png. Cells are 64 × 64 px, 16 to a row, numbered from 0 at the top left. One tile covers one 8 × 8 m square.

| Tile | Bitmap | Colour | Share of the ground |
| --- | --- | --- | --- |
| 0 | acccc1.bmp | #e7ca8d | 1.07% |
| 1 | acccc2.bmp | #e8cb8d | 1% |
| 2 | acccc3.bmp | #e7cb8d | 1.08% |
| 3 | acccc4.bmp | #e7ca8d | 1.04% |
| 4 | acccc5.bmp | #e8cb8e | 0.95% |
| 5 | accdd.bmp | #d3bb86 | 2.37% |
| 6 | accgg.bmp | #918c5b | 0.88% |
| 7 | accrr.bmp | #e8cd97 | 0.19% |
| 8 | acddd.bmp | #cab583 | 2.04% |
| 9 | acdgg.bmp | #888557 | 0.67% |
| 10 | acdrr.bmp | #dfc693 | 0.06% |
| 11 | acgdd.bmp | #aea071 | 0.1% |
| 12 | acggg.bmp | #6a7045 | 0.51% |
| 13 | acgrr.bmp | #c3b281 | 0.03% |
| 14 | acrdd.bmp | #d4bc8a | 0.03% |
| 15 | acrgg.bmp | #918d5f | 0.05% |
| 16 | acrrr.bmp | #e9cf9b | 0.15% |
| 17 | adccc.bmp | #e1c58b | 1.76% |
| 18 | adddd.bmp | #c5b081 | 0.8% |
| 19 | adddd1.bmp | #c7b282 | 0.78% |
| 20 | adddd2.bmp | #c3af80 | 0.79% |
| 21 | adddd3.bmp | #c6b282 | 0.8% |
| 22 | adddd4.bmp | #c4b081 | 0.7% |
| 23 | addgg.bmp | #818055 | 4.14% |
| 24 | addrr.bmp | #d8c191 | 0.09% |
| 25 | adgcc.bmp | #bba975 | 0.36% |
| 26 | adggg.bmp | #646b42 | 3.34% |
| 27 | adgrr.bmp | #bcad7e | 0.03% |
| 28 | adrcc.bmp | #e1c68e | 0.07% |
| 29 | adrgg.bmp | #8b885c | 0.04% |
| 30 | adrrr.bmp | #e2ca98 | 0.08% |
| 31 | agccc.bmp | #d1ba80 | 0.63% |
| 32 | agddd.bmp | #b3a476 | 2.9% |
| 33 | agggg.bmp | #4e5c34 | 11.58% |
| 34 | agggg1.bmp | #515e36 | 11.21% |
| 35 | agggg2.bmp | #4d5b33 | 11.74% |
| 36 | agggg3.bmp | #516036 | 11.7% |
| 37 | agggg4.bmp | #536036 | 11.69% |
| 38 | agggg5.bmp | #4f5d34 | 10.39% |
| 39 | agrrr.bmp | #cfbc8c | 0.36% |
| 40 | arccc.bmp | #e7cb90 | 0.18% |
| 41 | arddd.bmp | #cab585 | 0.06% |
| 42 | argcc.bmp | #ccb781 | 0.05% |
| 43 | argdd.bmp | #b8a87a | 0.05% |
| 44 | arggg.bmp | #676e45 | 0.34% |
| 45 | arrgg.bmp | #a79e71 | 0.35% |
| 46 | arrrr.bmp | #e9d09e | 0.13% |
| 47 | arrrr1.bmp | #e9d09e | 0.13% |
| 48 | arrrr2.bmp | #ead09f | 0.16% |
| 49 | arrrr3.bmp | #ead19f | 0.16% |
| 50 | arrrr4.bmp | #ead19f | 0.16% |

### Building textures (86)

Image: https://clanorb.com/images/tribes/maps/anthill/interiors.png. Cells are 256 × 256 px, 8 to a row, numbered from 0 at the top left. Smaller bitmaps are stretched to fill their cell.

| Layer | Bitmap | Colour |
| --- | --- | --- |
| 0 | iltmetalstrip.bmp | #525150 |
| 1 | metal_64b.bmp | #6b727d |
| 2 | dark_32b.bmp | #6b6d70 |
| 3 | ext_grey9.bmp | #636363 |
| 4 | dark_ft.bmp | #757779 |
| 5 | ext_grey3.bmp | #4d4d4d |
| 6 | dropeagle4.bmp | #58504f |
| 7 | cold_32b.bmp | #424a5a |
| 8 | base_cold.bmp | #657495 |
| 9 | dropeagle6.bmp | #7b7d7d |
| 10 | metal_16b.bmp | #626773 |
| 11 | dropeagle3.bmp | #876262 |
| 12 | dropeagle1.bmp | #595755 |
| 13 | dropeagle7.bmp | #7d7e7e |
| 14 | base_rock.bmp | #4e4e50 |
| 15 | light_dark.bmp | #c5bcaf |
| 16 | metal_wt.bmp | #30394a |
| 17 | cold_16b.bmp | #324558 |
| 18 | idkvent.bmp | #2d2d2d |
| 19 | base_steel.bmp | #6e6e6e |
| 20 | light_cold.bmp | #415c6c |
| 21 | metal_ft.bmp | #58616c |
| 22 | gold_64b.bmp | #57514b |
| 23 | carpet_base.bmp | #374e5f |
| 24 | cold_ft.bmp | #586276 |
| 25 | cold_64b.bmp | #3d4756 |
| 26 | special_shield.bmp | #3a909f |
| 27 | ext_grey5.bmp | #545554 |
| 28 | dark_64b.bmp | #4d4e51 |
| 29 | cold_wt.bmp | #434650 |
| 30 | base_marble.bmp | #b5aea4 |
| 31 | display_status.bmp | #273a36 |
| 32 | display_cammera.bmp | #2a383c |
| 33 | hdisplay_vertical.bmp | #354c3a |
| 34 | dsply_had.bmp | #16304c |
| 35 | display_weapons.bmp | #1f2821 |
| 36 | dsply_hbd.bmp | #313520 |
| 37 | warm_16b.bmp | #486556 |
| 38 | hdisplay_blue.bmp | #222637 |
| 39 | dark_16b.bmp | #5a5b5e |
| 40 | dropeagle5.bmp | #7a7b7b |
| 41 | steel_16b.bmp | #846a18 |
| 42 | dropeagle2.bmp | #747372 |
| 43 | panel1_vertical_broke2.bmp | #423a31 |
| 44 | hdisplay_yellow.bmp | #242523 |
| 45 | base_gold.bmp | #786752 |
| 46 | dropwolf2.bmp | #796955 |
| 47 | idkmetalstrip.bmp | #383636 |
| 48 | display_comm.bmp | #233f3f |
| 49 | dropwolf1.bmp | #806f5a |
| 50 | droppheonix5.bmp | #7a5a47 |
| 51 | base.emblem8.bmp | #757676 |
| 52 | dropwolf4.bmp | #5b4f43 |
| 53 | dropwolf5.bmp | #685a4d |
| 54 | ext_iron8.bmp | #848584 |
| 55 | display_command.bmp | #254443 |
| 56 | display_defense.bmp | #2f494e |
| 57 | ivent.bmp | #4a4846 |
| 58 | greyrib.bmp | #474747 |
| 59 | base.emblem2.bmp | #494949 |
| 60 | iltwindow1.bmp | #3f3c3a |
| 61 | base_copper.bmp | #946841 |
| 62 | idkmetal.bmp | #434343 |
| 63 | dropwolf6.bmp | #695c4c |
| 64 | wolf_shipffinal.bmp | #7e6c55 |
| 65 | dsply_sbd.bmp | #414d27 |
| 66 | sworddrop3.bmp | #303646 |
| 67 | sworddrop1.bmp | #393834 |
| 68 | sworddrop4.bmp | #413d34 |
| 69 | ds_bottom.bmp | #404240 |
| 70 | imp_wall2.bmp | #574747 |
| 71 | redrib.bmp | #5c4e41 |
| 72 | redvent.bmp | #54483e |
| 73 | redylight.bmp | #7e6b37 |
| 74 | imp_wall1.bmp | #4c3d3b |
| 75 | base.emblem1.bmp | #494949 |
| 76 | droppheonix6.bmp | #83604b |
| 77 | base.emblem11.bmp | #84604c |
| 78 | idkwindow2.bmp | #2b2a29 |
| 79 | iconcretebock.bmp | #6a6a6a |
| 80 | idkwindow1.bmp | #262524 |
| 81 | iltconcrete.bmp | #6e6e6e |
| 82 | light_copper.bmp | #90735a |
| 83 | carpet_strait.bmp | #424653 |
| 84 | ext_grey2.bmp | #6d6d6d |
| 85 | carpet_cap.bmp | #404855 |

## 8. Files and formats

All binary files are little-endian. They hold the exact building geometry, textures and baked light, which are too large to print here.

- **Terrain**, https://clanorb.com/data/tribes/maps/anthill/terrain.bin: 327680 bytes, no header. Four arrays follow one another, each with one entry per square in rows of 256 (index = j × 256 + i):
  1. uint16 height of the square's south-west corner: meters = 7.29 + value / 65535 × 152.83
  2. uint8 baked light at that corner; multiply the tile colour by value / 255
  3. uint8 tile number
  4. uint8 flags: bits 0 to 2 turn the tile (0 to 7 are the letters `a` to `h` in section 9); any of bits 3 to 5 set means a hole
- **Ground tiles**, https://clanorb.com/images/tribes/maps/anthill/tiles.png
- **Buildings**, https://clanorb.com/data/tribes/maps/anthill/interiors.bin: a uint32 JSON length, that many bytes of JSON, padding to a multiple of 4 bytes, then all vertices, then all triangle indices as uint32.
  - A vertex is 12 float32: position x, y, z (y up: game x, height, minus game y); texture u, v; texture layer; normal x, y, z; an unused -1; lightmap x, y in pixels (-1, -1 for none).
  - `models[name]` gives `vertex`, `vertices`, `index` and `indices` (firsts and counts). Indices count from the model's own first vertex.
  - `placements` lists every building and every shape that `shapes.bin` has: `pos` (game x, y, z), `rot` (rz), optional `tilt` ([rx, ry]) and `light`.
  - u and v are in whole textures and repeat. v = 0 is the top of the image.
- **Building textures**, https://clanorb.com/images/tribes/maps/anthill/interiors.png
- **Building lightmaps**, https://clanorb.com/images/tribes/maps/anthill/lightmaps.png: multiply the texture by the lightmap at pixel (lightmap x, lightmap y + the placement's `light`).
- **Shapes**, https://clanorb.com/data/tribes/base/shapes.bin: the same layout as the buildings file and shared by every map, but vertices are in game axes (z up) and relative to a part. The tenth float is the part's number in `shapes[name].nodes`. Rotate by the node's quaternion `rot` (x, y, z, w), add its `pos`, then do the same with each `parent` until it is -1.
- **Shape textures** in this map's palette, https://clanorb.com/images/tribes/base/shapes/alien.day.png: 256 × 256 px cells, 8 to a row.

This Node script (18 or later, no packages, saved as `.mjs`) downloads the files and writes `anthill.obj`: one terrain block and every building in place, in game axes (z up). Materials are named `tile_<number>` and `layer_<number>` after the tables in section 7, and each expects its own cell of the image as a repeating texture.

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
const ground = await get('https://clanorb.com/data/tribes/maps/anthill/terrain.bin');
const heights = new Uint16Array(ground, 0, AREA);
const tiles = new Uint8Array(ground, AREA * 3, AREA);
const flags = new Uint8Array(ground, AREA * 4, AREA);
const corner = (i, j) => [
	ORIGIN + i * 8,
	ORIGIN + j * 8,
	7.29 + (heights[(j % SIZE) * SIZE + (i % SIZE)] / 65535) * 152.83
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

const file = await get('https://clanorb.com/data/tribes/maps/anthill/interiors.bin');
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
writeFileSync('anthill.obj', lines.join('\n'));
```

## 9. Terrain

- The ground is a grid of 256 × 256 squares of 8 m. Corner (i, j) is at x = -3072 + 8i, y = -3072 + 8j.
- The block repeats every 2048 m in both directions without end, so wrap i and j into 0 to 255.
- Heights run from 7.29 to 160.12 m and are linear between corners.
- 16 squares are holes with no ground, where a building goes below the surface.

In the grids below, each row starts with its y and columns run west to east under their x. Rows run south to north down the page.

### Heights of the whole block, every 32 m

In whole meters.

```
y\x -3072 -3040 -3008 -2976 -2944 -2912 -2880 -2848 -2816 -2784 -2752 -2720 -2688 -2656 -2624 -2592 -2560 -2528 -2496 -2464 -2432 -2400 -2368 -2336 -2304 -2272 -2240 -2208 -2176 -2144 -2112 -2080 -2048 -2016 -1984 -1952 -1920 -1888 -1856 -1824 -1792 -1760 -1728 -1696 -1664 -1632 -1600 -1568 -1536 -1504 -1472 -1440 -1408 -1376 -1344 -1312 -1280 -1248 -1216 -1184 -1152 -1120 -1088 -1056
-3072: 89 102 99 108 99 86 98 98 91 73 81 68 61 58 56 58 60 65 69 88 92 97 95 86 87 79 63 51 58 80 89 92 89 102 99 108 99 86 98 98 91 73 81 68 61 58 56 58 60 65 69 88 92 97 95 86 87 79 63 51 58 80 89 92
-3040: 81 81 89 87 80 77 75 94 99 98 98 95 75 65 50 45 63 74 72 96 116 113 107 110 94 70 65 61 62 76 92 89 82 81 89 87 80 77 75 94 99 98 98 95 75 65 50 45 63 74 72 96 116 113 107 110 94 70 65 61 62 76 92 89
-3008: 86 85 88 82 62 74 84 89 95 100 111 98 89 71 75 72 84 86 86 94 115 129 131 120 104 81 76 72 75 87 92 92 87 85 88 82 62 74 84 89 95 100 111 98 89 71 75 72 84 86 86 94 115 129 131 120 104 81 76 72 75 87 92 92
-2976: 76 81 81 69 65 69 72 83 85 93 111 100 94 92 94 95 95 100 107 111 115 120 138 134 120 96 87 80 84 88 84 72 77 81 81 69 65 69 72 83 85 93 111 100 94 92 94 95 95 100 107 111 115 120 138 134 120 96 87 80 84 88 84 72
-2944: 70 79 83 63 68 73 69 81 82 98 100 106 107 106 102 102 103 109 115 118 109 118 137 146 122 103 88 74 73 73 70 60 68 79 83 63 68 73 69 81 82 98 100 106 107 106 102 102 103 109 115 118 109 118 137 146 122 103 88 74 73 73 70 60
-2912: 64 71 64 57 65 70 64 71 75 101 107 122 121 119 114 94 85 96 115 116 118 136 138 146 129 118 92 70 61 60 56 58 65 71 64 57 65 70 64 71 75 101 107 122 121 119 114 94 85 96 115 116 118 136 138 146 129 118 92 70 61 60 56 58
-2880: 77 77 65 61 68 72 69 78 89 108 127 134 140 123 111 91 88 93 101 111 127 134 138 141 131 112 77 65 60 59 65 69 75 75 65 61 68 72 69 78 89 108 127 134 140 123 111 91 88 93 101 111 127 134 138 141 131 112 77 65 60 59 65 69
-2848: 79 79 64 55 67 70 70 82 93 110 127 129 129 119 94 92 95 100 109 115 131 132 137 133 124 103 87 73 74 75 72 76 79 79 64 55 67 70 70 82 93 110 127 129 129 119 94 92 95 100 109 115 131 132 137 133 124 103 87 73 74 75 72 76
-2816: 63 65 57 54 56 71 74 76 85 104 115 119 120 117 96 86 86 103 120 119 126 142 140 140 125 103 94 80 80 77 71 74 64 65 57 54 56 71 74 76 85 104 115 119 120 117 96 86 86 103 120 119 126 142 140 140 125 103 94 80 80 77 71 74
-2784: 61 64 61 59 66 83 80 72 82 99 103 105 105 99 82 72 70 90 103 114 118 130 135 134 119 113 93 88 88 81 64 54 60 64 61 59 66 83 80 72 82 99 103 105 105 99 82 72 70 90 103 114 118 130 135 134 119 113 93 88 88 81 64 54
-2752: 58 62 63 65 76 91 88 83 89 97 88 78 78 83 73 64 74 87 89 106 114 121 132 133 119 121 95 99 80 75 74 61 58 62 63 65 76 91 88 83 89 97 88 78 78 83 73 64 74 87 89 106 114 121 132 133 119 121 95 99 80 75 74 61
-2720: 58 56 58 71 86 89 90 87 94 77 65 60 67 85 83 66 75 72 80 81 101 115 123 125 121 115 104 108 89 72 73 59 59 56 58 71 86 89 90 87 94 77 65 60 67 85 83 66 75 72 80 81 101 115 123 125 121 115 104 108 89 72 73 59
-2688: 56 55 72 78 97 101 94 86 81 78 61 64 68 91 83 77 81 77 80 66 80 93 97 110 119 122 117 106 97 93 78 62 57 55 72 78 97 101 94 86 81 78 61 64 68 91 83 77 81 77 80 66 80 93 97 110 119 122 117 106 97 93 78 62
-2656: 66 69 86 92 88 76 68 61 57 55 51 58 70 80 92 95 87 86 68 54 57 62 71 99 117 121 125 115 103 90 83 69 64 69 86 92 88 76 68 61 57 55 51 58 70 80 92 95 87 86 68 54 57 62 71 99 117 121 125 115 103 90 83 69
-2624: 75 77 81 84 74 71 64 56 52 35 50 64 70 75 87 92 106 103 74 55 52 55 69 91 103 114 116 113 103 77 70 70 73 77 81 84 74 71 64 56 52 35 50 64 70 75 87 92 106 103 74 55 52 55 69 91 103 114 116 113 103 77 70 70
-2592: 93 97 92 76 73 75 81 61 52 46 61 79 89 82 83 97 110 111 88 70 60 61 54 64 95 101 108 103 90 91 88 86 91 97 92 76 73 75 81 61 52 46 61 79 89 82 83 97 110 111 88 70 60 61 54 64 95 101 108 103 90 91 88 86
-2560: 122 127 127 101 89 78 74 57 45 61 80 95 100 100 102 115 119 113 104 72 66 64 56 54 85 102 106 99 85 90 93 98 121 127 127 101 89 78 74 57 45 61 80 95 100 100 102 115 119 113 104 72 66 64 56 54 85 102 106 99 85 90 93 98
-2528: 130 143 151 137 119 92 72 62 57 56 74 99 109 120 136 137 127 108 90 76 59 52 49 63 87 102 107 89 75 77 75 102 129 143 151 137 119 92 72 62 57 56 74 99 109 120 136 137 127 108 90 76 59 52 49 63 87 102 107 89 75 77 75 102
-2496: 130 139 156 158 128 105 81 62 60 60 72 97 113 125 140 147 135 107 87 76 48 37 55 80 96 93 95 85 86 85 85 109 128 139 156 158 128 105 81 62 60 60 72 97 113 125 140 147 135 107 87 76 48 37 55 80 96 93 95 85 86 85 85 109
-2464: 124 131 131 131 108 94 79 62 68 68 75 86 97 109 119 128 116 94 80 57 43 35 43 66 96 87 83 83 90 91 91 103 122 131 131 131 108 94 79 62 68 68 75 86 97 109 119 128 116 94 80 57 43 35 43 66 96 87 83 83 90 91 91 103
-2432: 124 134 128 109 92 90 73 68 75 79 94 100 106 104 102 107 107 95 64 33 28 31 42 51 77 84 78 85 103 104 96 110 122 134 128 109 92 90 73 68 75 79 94 100 106 104 102 107 107 95 64 33 28 31 42 51 77 84 78 85 103 104 96 110
-2400: 115 123 121 112 99 96 78 89 100 107 108 106 106 99 98 100 99 78 52 47 40 43 50 56 67 88 96 100 111 113 106 116 116 123 121 112 99 96 78 89 100 107 108 106 106 99 98 100 99 78 52 47 40 43 50 56 67 88 96 100 111 113 106 116
-2368: 106 108 119 115 115 106 95 97 114 114 117 106 106 106 107 93 94 70 52 42 36 34 42 58 76 91 98 106 114 100 109 115 106 108 119 115 115 106 95 97 114 114 117 106 106 106 107 93 94 70 52 42 36 34 42 58 76 91 98 106 114 100 109 115
-2336: 95 93 99 119 139 144 139 120 115 103 105 103 111 114 104 92 85 64 53 42 33 30 38 58 80 93 103 108 114 110 99 98 97 93 99 119 139 144 139 120 115 103 105 103 111 114 104 92 85 64 53 42 33 30 38 58 80 93 103 108 114 110 99 98
-2304: 86 98 110 129 145 158 147 129 106 107 107 103 104 104 85 77 72 63 54 42 26 24 38 67 77 90 99 99 99 105 102 92 88 98 110 129 145 158 147 129 108 106 107 103 104 104 85 77 72 63 54 42 26 24 38 67 77 90 99 99 99 105 102 92
-2272: 95 112 119 141 155 158 144 132 112 98 102 96 95 99 91 77 72 57 44 23 9 25 56 69 76 83 91 87 82 90 86 88 93 112 119 141 155 158 144 132 112 104 103 96 95 99 91 77 72 57 44 23 8 25 56 69 76 83 91 87 82 90 86 88
-2240: 113 123 134 144 152 149 132 127 109 91 93 93 91 91 92 85 71 62 44 21 19 27 61 85 89 89 84 81 80 82 84 96 111 123 134 144 152 149 132 127 109 98 96 93 91 91 92 85 71 62 44 21 19 27 61 85 89 89 84 81 80 82 84 96
-2208: 103 113 143 155 145 122 103 97 96 93 94 97 107 101 91 68 57 56 53 40 38 39 67 83 82 78 76 67 71 79 78 84 101 113 143 155 145 122 103 97 96 93 94 97 107 101 91 68 57 56 53 40 38 39 67 83 82 78 76 67 71 79 78 84
-2176: 102 112 129 146 135 106 84 82 83 100 99 93 96 97 78 45 44 49 49 47 41 42 62 73 75 74 66 58 65 73 75 81 100 112 129 146 135 106 84 82 83 100 99 93 96 97 78 45 44 49 49 47 41 42 62 73 75 74 66 58 65 73 75 81
-2144: 110 114 120 127 115 102 96 91 88 94 82 85 88 76 67 39 36 53 53 53 53 59 60 65 69 80 65 60 63 74 84 100 109 114 120 127 115 102 96 91 88 94 82 85 88 76 67 39 36 53 53 53 53 59 60 65 69 80 65 60 63 74 84 100
-2112: 112 116 121 129 117 113 101 100 89 90 81 86 88 78 61 55 49 55 60 57 62 70 70 74 75 71 65 61 60 70 88 103 111 116 121 129 117 113 101 100 89 90 81 86 88 78 61 55 49 55 60 57 62 70 70 74 75 71 65 61 60 70 88 103
-2080: 112 112 124 125 112 106 99 90 89 76 77 76 70 71 66 54 52 56 59 61 72 77 84 83 92 83 66 60 56 71 78 99 111 112 124 125 112 106 99 90 89 76 77 76 70 71 66 54 52 56 59 61 72 77 84 83 92 83 66 60 56 71 78 99
-2048: 89 101 99 107 100 87 96 98 93 74 83 69 62 59 55 56 58 65 67 86 91 97 96 87 88 80 65 52 56 78 87 91 91 101 99 107 100 87 96 98 93 74 83 69 62 59 55 56 58 65 67 86 91 97 96 87 88 80 65 52 56 78 87 91
-2016: 81 81 89 87 80 77 75 94 99 98 98 95 75 65 50 45 63 74 72 96 116 113 107 110 94 70 65 61 62 76 92 89 82 81 89 87 80 78 75 94 99 98 99 93 75 65 50 45 63 74 72 96 116 113 107 110 94 70 65 61 62 76 92 89
-1984: 86 85 88 82 62 74 84 89 95 100 111 98 89 71 75 72 84 86 86 94 115 129 131 120 104 81 76 72 75 87 92 92 86 85 88 81 63 74 84 89 95 100 110 99 87 71 75 72 84 86 86 94 115 129 131 120 104 81 76 72 75 87 92 92
-1952: 76 81 81 69 65 69 72 83 85 93 111 100 94 92 94 95 95 100 107 111 115 120 138 134 120 96 87 80 84 88 84 73 76 79 81 70 65 69 72 83 88 96 111 100 94 92 94 95 95 100 107 111 115 120 138 134 120 96 87 80 84 88 84 72
-1920: 70 79 83 63 68 73 69 81 82 98 100 106 107 106 102 102 103 109 115 118 109 118 137 146 122 103 88 74 73 73 69 62 67 72 74 65 68 73 69 80 83 96 100 106 107 106 102 102 103 109 115 118 109 118 137 146 122 103 88 74 73 73 70 60
-1888: 64 71 64 57 65 70 64 71 75 101 107 122 121 119 114 94 85 96 115 116 118 136 138 146 129 118 92 70 65 69 63 60 65 67 66 59 64 70 65 71 79 101 107 122 121 119 114 94 85 96 115 116 118 136 138 146 129 118 92 70 61 60 56 58
-1856: 77 77 65 61 68 72 69 78 89 108 127 134 140 123 111 91 88 93 101 111 127 134 138 141 132 111 77 65 64 65 66 69 73 74 66 60 67 71 69 78 89 108 127 134 140 123 111 91 88 93 101 111 127 134 138 141 131 112 77 65 60 59 65 69
-1824: 79 79 64 55 67 70 70 82 93 110 127 129 129 119 94 92 95 100 109 115 131 132 137 135 126 104 85 73 74 70 70 76 78 78 65 58 65 70 70 82 93 110 127 129 129 119 94 92 95 100 109 115 131 132 137 133 124 103 87 73 74 75 72 76
-1792: 63 65 57 54 56 71 74 76 85 104 115 119 120 117 96 86 86 103 120 119 126 142 140 140 125 105 94 80 80 77 78 72 66 65 71 66 59 71 74 76 85 104 115 119 120 117 96 86 86 103 120 119 126 142 140 140 125 103 94 80 80 77 71 74
-1760: 61 64 61 59 66 83 80 72 82 99 103 105 105 99 82 72 70 90 103 114 118 130 135 134 120 113 93 88 88 81 69 68 61 64 67 68 66 83 80 72 82 99 103 105 105 99 82 72 70 90 103 114 118 130 135 134 119 113 93 88 88 81 64 54
-1728: 58 62 63 65 76 91 88 83 89 97 88 78 78 83 73 64 74 87 89 106 114 121 132 133 120 118 95 99 81 75 69 71 59 61 63 64 76 91 88 83 89 97 88 78 78 83 73 64 74 87 89 106 114 121 132 133 119 121 95 99 80 75 74 61
-1696: 58 56 58 71 86 89 90 87 94 77 65 60 67 85 83 66 75 72 80 81 101 115 123 125 121 115 104 108 89 72 72 61 59 57 59 71 86 89 90 87 94 77 65 60 67 85 83 66 75 72 80 81 101 115 123 125 121 115 104 108 89 72 73 59
-1664: 56 55 72 78 97 101 94 86 81 78 61 64 68 91 83 77 81 77 80 66 80 93 97 110 119 122 117 106 97 93 78 63 56 55 72 78 97 101 94 86 81 78 61 64 68 91 83 77 81 77 80 66 80 93 97 110 119 122 117 106 97 93 78 62
-1632: 66 69 86 92 88 76 68 61 57 55 51 58 70 80 92 95 87 86 68 54 57 62 71 99 117 121 125 115 102 90 83 68 64 69 86 92 88 76 68 61 57 55 51 58 70 80 92 95 87 86 68 54 57 62 71 99 117 121 125 115 103 90 83 69
-1600: 75 77 81 84 74 71 64 56 52 35 50 64 70 75 87 92 106 103 74 55 52 55 69 91 103 114 116 113 103 77 70 70 73 77 81 84 74 71 64 56 52 35 50 64 70 75 87 92 106 103 74 55 52 55 69 91 103 114 116 113 103 77 70 70
-1568: 93 97 92 76 73 75 81 61 52 46 61 79 89 82 83 97 110 111 88 70 60 61 54 64 95 101 108 103 90 91 88 86 91 97 92 76 73 75 81 61 52 46 61 79 89 82 83 97 110 111 88 70 60 61 54 64 95 101 108 103 90 91 88 86
-1536: 122 127 127 101 89 78 74 57 45 61 80 95 100 100 102 115 119 113 104 72 66 64 56 54 85 102 106 99 85 90 93 98 121 127 127 101 89 78 74 57 45 61 80 95 100 100 102 115 119 113 104 72 66 64 56 54 85 102 106 99 85 90 93 98
-1504: 130 143 151 137 119 92 72 62 57 56 74 99 109 120 136 137 127 108 90 76 59 52 49 63 87 102 107 89 75 77 75 102 129 143 151 137 119 92 72 62 57 56 74 99 109 120 136 137 127 108 90 76 59 52 49 63 87 102 107 89 75 77 75 102
-1472: 130 139 156 158 128 105 81 62 60 60 72 97 113 125 140 147 135 107 87 76 48 37 55 80 96 93 95 85 86 85 85 109 128 139 156 158 128 105 81 62 60 60 72 97 113 125 140 147 135 107 87 76 48 37 55 80 96 93 95 85 86 85 85 109
-1440: 124 131 131 131 108 94 79 62 68 68 75 86 97 109 119 128 116 94 80 57 43 35 43 66 96 87 83 83 90 91 91 103 122 131 131 131 108 94 79 62 68 68 75 86 97 109 119 128 116 94 80 57 43 35 43 66 96 87 83 83 90 91 91 103
-1408: 124 134 128 109 92 90 73 68 75 79 94 100 106 104 102 107 107 95 64 33 28 31 42 51 77 84 78 85 103 104 96 110 122 134 128 109 92 90 73 68 75 79 94 100 106 104 102 107 107 95 64 33 28 31 42 51 77 84 78 85 103 104 96 110
-1376: 115 123 121 112 99 96 78 89 100 107 108 106 106 99 98 100 99 78 52 47 40 43 50 56 67 88 96 100 111 113 106 116 116 123 121 112 99 96 78 89 100 107 108 106 106 99 98 100 99 78 52 47 40 43 50 56 67 88 96 100 111 113 106 116
-1344: 106 108 119 115 115 106 95 97 114 114 117 106 106 106 107 93 94 70 52 42 36 34 42 58 76 91 98 106 114 100 109 115 106 108 119 115 115 106 95 97 114 114 117 106 106 106 107 93 94 70 52 42 36 34 42 58 76 91 98 106 114 100 109 115
-1312: 95 93 99 119 139 144 139 120 115 103 105 103 111 114 104 92 85 64 53 42 33 30 38 58 80 93 103 108 114 110 99 98 97 93 99 119 139 144 139 120 115 103 105 103 111 114 104 92 85 64 53 42 33 30 38 58 80 93 103 108 114 110 99 98
-1280: 86 98 110 129 145 158 147 129 106 107 107 103 104 104 85 77 72 63 54 42 26 24 38 67 77 90 99 99 99 105 102 92 88 98 110 129 145 158 147 129 106 107 107 103 104 104 85 77 72 63 54 42 26 24 38 67 77 90 99 99 99 105 102 92
-1248: 95 112 119 141 155 158 144 132 112 98 102 96 95 99 91 77 72 57 44 23 9 25 56 69 76 83 91 87 82 90 86 88 93 112 119 141 155 158 144 132 112 98 102 96 95 99 91 77 72 57 44 23 8 25 56 69 76 83 91 87 82 90 86 88
-1216: 113 123 134 144 152 149 132 127 109 91 93 93 91 91 92 85 71 62 44 21 19 27 61 85 89 89 84 81 80 82 84 96 111 123 134 144 152 149 132 127 109 91 93 93 91 91 92 85 71 62 44 21 19 27 61 85 89 89 84 81 80 82 84 96
-1184: 103 113 143 155 145 122 103 97 96 93 94 97 107 101 91 68 57 56 53 40 38 39 67 83 82 78 76 67 71 79 78 84 101 113 143 155 145 122 103 97 96 93 94 97 107 101 91 68 57 56 53 40 38 39 67 83 82 78 76 67 71 79 78 84
-1152: 102 112 129 146 135 106 84 82 83 100 99 93 96 97 78 45 44 49 49 47 41 42 62 73 75 74 66 58 65 73 75 81 100 112 129 146 135 106 84 82 83 100 99 93 96 97 78 45 44 49 49 47 41 42 62 73 75 74 66 58 65 73 75 81
-1120: 110 114 120 127 115 102 96 91 88 94 82 85 88 76 67 39 36 53 53 53 53 59 60 65 69 80 65 60 63 74 84 100 109 114 120 127 115 102 96 91 88 94 82 85 88 76 67 39 36 53 53 53 53 59 60 65 69 80 65 60 63 74 84 100
-1088: 112 116 121 129 117 113 101 100 89 90 81 86 88 78 61 55 49 55 60 57 62 70 70 74 75 71 65 61 60 70 88 103 111 116 121 129 117 113 101 100 89 90 81 86 88 78 61 55 49 55 60 57 62 70 70 74 75 71 65 61 60 70 88 103
-1056: 112 112 124 125 112 106 99 90 89 76 77 76 70 71 66 54 52 56 59 61 72 77 84 83 92 83 66 60 56 71 78 99 111 112 124 125 112 106 99 90 89 76 77 76 70 71 66 54 52 56 59 61 72 77 84 83 92 83 66 60 56 71 78 99
```

### Heights of the play area, every 8 m

Full detail, in decimeters (234 is 23.4 m).

```
y\x -464 -456 -448 -440 -432 -424 -416 -408 -400 -392 -384 -376 -368 -360 -352 -344 -336 -328 -320 -312 -304 -296 -288 -280 -272 -264 -256 -248 -240 -232 -224 -216 -208 -200 -192 -184 -176 -168 -160 -152 -144 -136 -128 -120 -112 -104 -96 -88 -80 -72 -64 -56 -48 -40 -32 -24 -16 -8 0 8 16 24 32 40 48 56 64 72 80 88 96 104 112 120 128 136 144 152 160 168 176 184 192 200 208 216 224 232 240 248 256 264 272 280 288 296 304 312 320 328 336 344 352 360 368 376 384 392 400 408 416 424 432 440
-232: 529 503 482 432 380 347 313 264 201 144 119 119 119 143 204 277 366 446 529 590 638 673 687 706 739 765 784 796 796 814 822 848 882 938 958 958 946 921 900 887 887 887 872 872 893 938 948 948 915 895 884 877 876 876 876 872 846 846 848 900 966 1055 1110 1139 1146 1179 1210 1230 1249 1293 1364 1436 1487 1517 1524 1529 1564 1572 1572 1572 1560 1484 1422 1374 1368 1338 1315 1299 1262 1201 1125 1071 1039 1040 1045 1043 1038 1037 1037 1039 1039 1016 989 989 989 989 989 989 1009 1009 1009 1008 1003 971
-224: 536 487 438 396 334 285 229 181 134 98 85 85 102 171 250 344 412 473 561 619 651 686 688 690 710 744 755 784 803 832 833 856 877 905 914 920 920 912 875 872 869 831 817 817 848 895 903 903 867 859 859 866 866 885 885 885 882 882 929 971 1016 1072 1124 1132 1148 1155 1192 1239 1288 1359 1412 1440 1502 1526 1548 1572 1572 1576 1576 1576 1552 1505 1440 1387 1378 1346 1321 1300 1257 1195 1119 1073 1051 1041 1041 1035 1031 1028 1025 1021 1021 994 964 964 964 952 952 973 990 992 992 992 992 975
-216: 531 479 397 343 273 242 186 132 96 74 73 73 120 190 290 381 458 513 582 628 668 700 700 700 711 734 757 790 812 829 875 893 897 897 897 894 878 878 848 848 845 817 798 798 816 855 855 855 826 826 843 871 878 888 888 888 904 936 993 1045 1082 1136 1167 1172 1172 1172 1211 1271 1331 1399 1436 1460 1509 1538 1575 1588 1589 1589 1586 1572 1528 1492 1444 1394 1366 1352 1315 1287 1227 1154 1106 1066 1045 1036 1032 1030 1028 1016 1008 1009 987 969 935 921 921 917 917 938 952 952 960 979 979 965
-208: 512 445 381 312 246 193 149 117 95 94 88 88 130 187 284 391 474 539 588 644 690 717 718 727 743 774 786 805 825 848 891 901 901 901 889 864 850 837 824 824 803 803 803 803 803 812 812 808 798 798 813 871 878 904 904 915 957 975 1024 1093 1128 1176 1199 1203 1203 1203 1264 1328 1392 1427 1427 1446 1482 1545 1576 1578 1578 1578 1578 1556 1503 1453 1406 1371 1357 1329 1315 1276 1202 1137 1074 1051 1035 1027 1027 1027 1020 1000 987 980 980 948 919 900 893 893 893 893 893 904 934 963 963 953
-200: 498 447 411 343 254 199 162 140 138 124 124 124 146 188 268 365 477 541 594 665 728 767 772 798 803 837 852 855 875 886 886 894 894 889 871 849 849 826 809 809 787 787 798 815 815 815 810 796 796 796 813 873 898 932 949 957 985 1017 1076 1122 1160 1181 1221 1229 1229 1271 1322 1376 1417 1438 1438 1439 1482 1522 1561 1571 1571 1571 1562 1526 1480 1407 1359 1326 1308 1308 1300 1269 1199 1147 1084 1047 1027 1015 1006 997 993 983 970 953 954 954 919 910 893 893 893 893 893 893 904 934 949 949
-192: 504 485 441 370 292 239 206 206 195 194 194 190 190 202 274 369 484 546 615 696 751 804 849 878 888 888 892 895 895 895 895 895 895 868 845 839 839 839 811 800 774 774 801 822 822 822 816 816 816 816 839 866 909 936 958 965 1015 1074 1112 1158 1185 1199 1228 1232 1253 1302 1341 1391 1398 1434 1435 1440 1479 1499 1519 1542 1542 1536 1495 1470 1437 1385 1317 1285 1285 1282 1273 1253 1215 1160 1090 1042 1016 999 978 969 972 971 964 958 958 958 927 926 913 913 913 913 913 913 913 921 925 925
-184: 517 499 476 413 343 313 274 262 260 252 252 252 244 244 299 410 495 588 652 703 735 808 882 925 933 933 933 933 930 916 888 872 846 842 836 836 836 825 804 769 762 762 785 809 809 809 812 813 813 824 824 856 892 906 923 974 1038 1092 1134 1162 1182 1191 1221 1232 1255 1301 1367 1388 1395 1434 1444 1457 1492 1507 1516 1516 1504 1483 1451 1399 1378 1329 1282 1250 1231 1222 1216 1208 1185 1144 1074 1038 1005 979 963 958 961 966 968 969 959 945 941 941 941 941 941 947 947 947 947 947 947 947
-176: 533 532 505 460 396 351 327 311 311 311 311 311 283 283 348 428 530 609 662 677 721 796 881 930 935 935 927 914 891 873 852 833 831 804 804 804 804 804 763 724 723 723 739 783 783 802 821 821 821 821 821 834 851 861 894 946 1026 1077 1102 1128 1150 1161 1183 1223 1260 1319 1383 1402 1415 1434 1463 1494 1531 1531 1515 1472 1420 1404 1374 1344 1294 1244 1188 1165 1134 1129 1122 1120 1120 1101 1070 1035 988 962 946 946 955 966 973 978 957 951 951 964 978 978 982 988 997 997 989 970 948 946
-168: 554 550 526 484 423 384 370 370 370 370 366 347 324 324 355 443 534 623 665 671 707 768 846 901 903 899 865 865 850 842 812 787 787 786 781 781 781 775 710 685 685 697 714 746 769 791 813 813 813 813 813 813 829 829 876 931 987 1040 1052 1084 1123 1156 1159 1206 1269 1358 1425 1464 1464 1479 1510 1561 1564 1558 1474 1416 1346 1302 1270 1260 1218 1158 1105 1094 1062 1034 1025 1025 1025 1025 1025 1004 977 944 936 936 956 974 975 975 973 964 964 1000 1024 1026 1040 1040 1040 1040 1000 985 957 939
-160: 554 554 531 497 433 404 397 397 397 396 380 364 354 354 385 482 567 619 666 680 703 753 827 859 859 848 824 813 812 786 782 774 758 758 757 757 757 730 673 658 658 687 711 717 740 777 791 791 785 780 780 786 795 796 840 906 943 979 1014 1073 1105 1126 1128 1170 1254 1346 1434 1485 1514 1541 1553 1596 1596 1557 1452 1366 1304 1238 1219 1173 1119 1082 1033 1015 995 971 967 967 967 960 960 956 935 935 935 935 935 936 937 956 956 956 971 1014 1048 1067 1067 1067 1067 1063 1014 990 990 965
-152: 533 533 533 480 444 437 437 435 424 391 383 383 383 383 396 494 572 629 668 678 731 771 809 830 830 816 794 794 793 760 753 753 753 748 735 711 708 660 637 633 633 664 685 685 700 748 768 768 767 761 761 761 761 773 832 898 943 958 1013 1049 1077 1087 1103 1151 1228 1337 1413 1470 1516 1558 1590 1601 1601 1543 1443 1341 1269 1192 1143 1108 1051 1005 971 948 931 925 925 925 925 913 909 909 909 909 909 916 930 946 946 946 948 954 960 992 1051 1074 1078 1078 1074 1059 1023 1000 976 953
-144: 512 514 514 476 462 462 453 424 398 398 397 397 397 397 409 491 558 614 662 683 729 758 773 797 799 794 774 774 765 746 746 746 746 735 707 677 640 629 621 613 613 615 659 659 679 706 728 752 752 752 752 752 752 759 817 874 922 958 979 1006 1038 1051 1099 1154 1235 1308 1360 1408 1465 1536 1568 1570 1570 1514 1421 1331 1255 1162 1113 1071 1001 956 942 921 889 889 889 889 889 876 876 876 881 903 928 950 964 977 977 977 977 977 977 983 1029 1055 1062 1062 1048 1025 1020 993 961 912
-136: 497 497 497 477 461 461 449 415 397 397 397 402 407 414 416 476 519 578 627 699 733 754 772 782 782 775 760 760 754 741 741 741 741 715 681 652 604 593 593 593 593 598 636 651 688 713 721 729 750 750 751 751 751 760 803 868 920 949 985 1012 1012 1042 1090 1147 1226 1271 1311 1373 1428 1490 1519 1519 1518 1475 1400 1314 1218 1135 1073 1025 970 912 889 868 858 854 854 854 854 850 850 854 885 924 962 998 998 998 998 998 998 991 985 985 988 1013 1013 1019 1019 1013 987 952 902 858
-128: 492 492 492 492 490 481 473 438 418 413 413 413 413 415 417 440 480 539 624 674 701 715 732 747 747 747 747 747 747 743 743 751 751 706 662 617 593 581 581 581 581 610 649 658 707 730 733 740 750 750 750 751 764 775 812 882 924 954 996 996 1003 1063 1120 1154 1201 1241 1289 1331 1377 1430 1456 1456 1456 1422 1349 1275 1176 1121 1060 997 935 875 843 823 818 818 818 825 825 825 825 838 880 931 1000 1025 1025 1018 986 986 982 965 931 931 931 958 958 963 972 972 971 920 875 817
-120: 510 510 510 512 512 512 512 491 466 460 433 433 433 434 453 453 475 529 596 622 636 646 667 704 731 736 736 736 736 736 736 753 753 704 636 591 571 571 574 574 593 637 643 671 719 728 748 749 749 749 749 768 793 820 844 884 950 989 1009 1009 1009 1069 1132 1188 1216 1243 1277 1286 1320 1363 1377 1397 1397 1384 1307 1204 1145 1101 1048 974 900 852 833 808 807 807 818 841 841 841 841 854 890 955 1014 1031 1031 979 943 927 927 904 895 895 895 895 899 906 912 925 925 881 848 791
-112: 548 548 544 544 545 546 546 546 499 475 469 455 455 456 476 476 497 561 602 611 611 613 638 681 709 722 724 724 734 748 757 757 735 695 642 593 577 577 577 593 627 650 653 691 726 726 736 736 736 736 755 789 826 880 901 920 954 988 1028 1028 1028 1057 1119 1197 1232 1237 1245 1262 1298 1326 1327 1345 1345 1327 1241 1151 1089 1057 1018 967 904 865 839 823 823 823 835 843 852 852 852 857 912 959 1002 1007 1007 947 896 879 879 872 872 872 874 880 880 880 882 882 870 832 805 756
-104: 547 536 535 535 547 552 552 552 552 536 517 493 493 518 532 532 532 579 603 611 611 611 637 665 700 714 714 718 753 774 786 786 745 697 654 632 618 615 613 613 618 638 653 692 719 733 733 733 733 747 784 837 881 929 958 979 993 1012 1054 1054 1054 1069 1119 1190 1219 1226 1226 1226 1237 1273 1299 1299 1299 1269 1189 1107 1055 1027 1025 978 946 936 898 868 866 866 866 866 866 866 866 886 926 958 960 960 958 902 858 849 849 849 849 867 867 869 869 869 869 865 805 767 758 713
-96: 530 528 528 528 531 531 531 544 544 544 527 527 527 560 587 587 587 604 604 604 609 623 652 652 680 689 689 735 774 800 800 798 744 700 652 642 624 597 597 597 597 597 630 671 690 711 739 742 748 787 844 894 937 971 996 1015 1027 1064 1087 1087 1089 1105 1135 1177 1195 1199 1199 1199 1214 1258 1268 1268 1249 1200 1149 1070 1034 1023 1019 1019 1014 990 959 915 915 915 915 894 881 881 880 881 921 930 935 919 879 840 821 821 821 845 845 875 884 884 884 884 855 815 756 712 686 670
-88: 521 526 529 542 542 538 535 535 535 539 539 551 580 620 633 633 633 633 633 625 625 640 648 648 648 648 660 699 761 781 781 768 736 712 677 626 603 593 593 586 586 586 590 631 651 683 734 760 774 798 870 926 948 973 1002 1020 1033 1082 1095 1117 1125 1136 1139 1159 1159 1159 1161 1178 1213 1235 1235 1235 1202 1154 1102 1060 1042 1042 1042 1042 1038 1022 992 974 964 964 951 918 918 899 886 886 903 910 910 897 837 804 796 796 805 834 842 879 879 879 879 865 847 806 735 687 655 636
-80: 525 538 558 558 553 539 539 539 537 537 567 597 632 660 668 667 660 660 658 635 635 637 675 675 666 663 663 692 741 741 741 722 715 703 673 635 615 604 586 586 574 574 574 615 641 696 711 763 792 809 863 944 987 1008 1008 1024 1038 1085 1099 1118 1131 1140 1153 1153 1153 1153 1172 1187 1214 1243 1251 1251 1202 1147 1106 1074 1067 1069 1075 1075 1061 1020 985 985 985 985 984 957 935 911 902 891 891 891 879 848 833 788 788 803 819 837 853 881 892 892 872 847 819 802 736 705 655 618
-72: 557 557 567 567 567 565 551 543 540 540 578 603 649 686 690 690 681 681 681 661 661 687 704 704 690 689 689 726 737 737 710 694 694 680 657 629 617 617 608 599 590 582 582 614 661 689 713 752 788 810 865 945 991 1014 1014 1017 1057 1074 1090 1123 1130 1159 1159 1159 1159 1166 1191 1221 1239 1273 1273 1250 1217 1169 1147 1105 1099 1099 1099 1088 1053 1009 991 991 994 994 994 950 926 920 918 895 895 895 873 839 829 792 792 802 827 842 852 865 887 887 876 871 824 810 757 697 659 614
-64: 597 599 599 599 599 587 570 553 553 570 617 632 674 695 699 699 699 699 699 690 690 723 740 740 738 738 751 751 751 740 710 690 689 665 650 640 640 634 614 614 608 599 599 656 689 704 704 715 775 825 877 912 969 1010 1025 1038 1038 1067 1109 1135 1159 1163 1163 1163 1181 1184 1211 1260 1284 1294 1294 1261 1206 1169 1167 1132 1132 1132 1127 1097 1048 1026 1011 1005 1005 1005 1005 958 931 929 895 895 897 897 897 844 827 804 805 805 847 858 858 858 873 876 876 871 847 808 779 730 660 632
-56: 613 613 613 613 612 579 553 553 560 589 642 688 703 715 728 728 728 728 726 718 718 739 761 775 785 803 803 803 803 794 737 718 711 677 665 665 665 660 643 643 639 629 634 665 690 690 690 697 738 807 847 898 945 982 1005 1024 1038 1084 1121 1153 1153 1153 1153 1160 1206 1224 1238 1277 1282 1297 1297 1276 1213 1177 1159 1159 1159 1126 1115 1081 1031 1000 987 987 987 987 987 977 951 915 886 880 880 884 884 862 838 814 814 814 849 855 855 855 855 855 855 851 826 807 787 732 673 637
-48: 606 616 616 616 598 568 557 557 582 629 689 725 742 748 748 752 772 772 769 748 748 748 779 831 855 864 865 865 865 834 789 749 722 706 696 686 653 653 647 647 638 635 635 651 673 676 680 702 743 770 823 871 930 962 995 1012 1043 1093 1138 1153 1153 1153 1156 1183 1218 1259 1268 1276 1278 1278 1278 1265 1228 1198 1171 1169 1155 1127 1114 1081 1022 993 991 977 968 956 955 955 921 900 897 869 860 849 849 849 843 819 819 826 840 842 842 842 819 795 787 787 787 787 781 744 700 666
-40: 593 595 595 595 595 585 580 580 596 653 713 749 754 754 754 779 806 810 799 790 784 784 804 868 897 897 897 897 897 865 805 742 713 692 691 680 648 645 644 629 604 598 598 599 625 656 711 743 755 763 792 846 897 947 1001 1038 1064 1087 1132 1132 1132 1136 1150 1189 1227 1260 1279 1279 1279 1279 1248 1224 1194 1187 1158 1152 1124 1103 1092 1065 1024 991 983 983 958 932 914 912 912 911 883 848 809 800 804 809 809 796 796 810 810 810 810 806 776 746 732 732 732 737 740 725 679 652
-32: 589 589 591 611 611 611 614 614 629 667 721 755 771 771 775 802 812 841 841 834 802 802 828 893 920 921 921 904 902 883 833 753 713 671 656 656 654 625 604 583 559 559 559 580 611 646 711 765 783 783 785 822 875 940 990 1034 1078 1101 1106 1106 1122 1122 1122 1156 1189 1223 1244 1248 1248 1248 1246 1207 1188 1144 1117 1117 1099 1057 1056 1038 1021 994 994 994 987 942 904 901 902 902 889 828 776 760 760 760 761 763 767 789 789 768 762 749 746 711 698 697 697 711 711 711 679 661
-24: 579 592 635 660 669 690 690 690 690 703 737 779 791 821 821 823 862 871 871 837 821 821 867 906 924 924 924 899 899 886 841 762 708 667 644 644 634 588 557 536 532 532 547 570 590 651 718 779 798 798 800 836 884 955 992 1041 1067 1077 1077 1100 1113 1114 1114 1114 1118 1146 1169 1191 1191 1191 1191 1191 1172 1126 1072 1063 1056 1011 989 978 978 978 996 996 991 953 910 899 899 899 868 800 752 734 734 749 759 790 790 790 761 725 712 689 689 689 679 676 676 676 676 676 676 676
-16: 602 618 660 680 715 750 769 769 769 769 795 827 833 857 870 870 882 898 898 854 833 833 864 894 907 907 906 902 893 875 841 790 737 695 642 615 611 584 534 519 519 519 559 581 593 648 736 787 788 799 833 880 920 957 980 1016 1025 1025 1025 1045 1068 1068 1068 1068 1068 1068 1081 1103 1121 1152 1152 1152 1131 1063 1028 1012 1012 979 945 945 945 978 999 1002 1002 983 930 914 911 908 858 798 747 736 736 759 780 803 803 760 724 704 678 653 653 654 657 657 657 657 643 640 640 643
-8: 622 622 660 722 782 816 831 831 831 831 831 863 909 918 918 918 918 918 918 880 842 842 842 856 878 878 878 858 843 841 824 770 713 694 657 599 568 562 522 517 517 531 554 569 610 673 760 795 805 831 846 893 916 938 959 973 973 970 966 966 989 1035 1035 1035 1028 1028 1028 1061 1090 1115 1115 1099 1061 1023 999 999 984 941 914 906 914 963 992 1001 1001 988 955 941 941 935 895 833 754 725 725 745 805 818 799 752 723 685 668 637 633 633 633 636 636 636 608 595 595 599
0: 641 641 675 742 809 840 863 882 882 882 907 956 964 975 975 971 971 971 964 901 871 866 866 866 873 881 881 847 822 805 800 738 694 679 646 586 551 539 522 522 526 534 561 578 647 716 783 827 839 863 875 882 882 884 907 907 909 909 906 906 935 992 1007 1007 999 986 986 1022 1065 1069 1069 1058 1016 1005 1005 990 939 900 871 871 871 935 961 979 980 980 980 980 980 956 926 843 776 737 737 756 822 837 829 772 732 706 692 654 632 623 620 620 620 617 594 560 547 547
8: 648 660 694 753 824 853 898 915 941 982 1013 1041 1043 1043 1041 1015 1015 1015 992 946 935 932 932 932 932 932 919 855 827 808 777 722 669 639 634 581 550 534 534 534 552 554 563 583 629 705 782 835 866 879 879 869 858 854 854 859 876 876 865 865 911 946 960 960 950 949 949 995 1025 1035 1035 1019 972 972 972 970 936 886 848 844 844 897 925 960 974 974 991 994 994 974 960 894 821 780 779 783 843 863 863 830 787 764 750 724 662 630 612 605 604 604 600 555 512 495
16: 662 662 687 766 831 891 945 990 1035 1079 1112 1121 1121 1097 1073 1061 1056 1056 1025 1017 999 999 999 999 999 985 943 887 833 781 754 701 652 630 630 589 569 560 560 560 587 597 599 599 622 678 746 809 873 878 878 866 848 836 834 834 846 846 839 839 866 870 880 903 903 903 913 948 967 970 970 953 920 916 916 916 905 864 850 822 825 850 878 907 935 952 987 1000 1000 1000 989 945 893 855 848 848 854 882 893 893 866 858 840 783 716 667 636 619 613 613 610 562 507 474
24: 697 690 690 755 821 901 970 1031 1075 1130 1162 1168 1168 1138 1097 1088 1087 1066 1044 1044 1044 1044 1044 1046 1042 1001 955 888 802 749 730 675 650 650 622 605 605 605 604 604 604 604 604 604 625 675 741 820 883 902 902 894 888 871 847 846 846 846 827 825 825 828 828 847 862 881 903 911 915 915 915 890 859 855 855 855 846 828 822 801 801 801 801 820 862 917 947 985 985 998 995 960 943 943 943 935 929 929 934 935 935 935 909 858 787 734 696 671 654 641 631 593 526 496
32: 732 719 720 762 810 880 963 1039 1092 1135 1155 1179 1179 1167 1130 1107 1092 1081 1074 1074 1084 1085 1097 1097 1079 1016 940 863 789 732 705 671 659 659 651 622 612 612 612 612 612 612 616 618 649 698 762 837 897 921 921 921 921 921 890 876 876 859 824 810 810 810 810 810 840 868 895 919 919 905 868 828 804 796 796 788 780 779 779 750 745 745 745 775 827 885 936 991 1006 1006 992 979 979 983 985 985 985 985 994 996 993 966 930 884 838 789 748 726 688 663 646 613 556 533
40: 763 763 763 770 814 872 956 1013 1064 1098 1133 1155 1156 1174 1174 1154 1148 1146 1121 1121 1124 1124 1124 1124 1096 1044 955 882 801 741 706 700 687 687 684 642 625 623 623 623 623 626 628 647 691 751 802 870 912 932 943 953 956 956 956 928 915 883 830 830 823 822 806 806 817 849 898 911 911 875 832 783 748 731 728 722 722 722 722 720 720 720 727 769 835 892 950 981 984 991 991 991 991 1009 1012 1027 1027 1041 1042 1043 1024 985 946 919 879 831 782 761 723 678 647 612 593 585
48: 787 795 806 806 834 874 935 957 1009 1063 1117 1138 1172 1202 1210 1210 1203 1190 1179 1179 1179 1169 1151 1115 1082 1060 998 905 811 748 710 696 696 696 696 683 644 642 642 643 643 652 679 682 716 762 829 891 913 916 934 946 965 966 966 957 932 882 836 816 807 807 807 811 818 848 894 894 894 888 825 757 706 675 674 674 674 674 675 687 697 718 751 805 861 894 939 960 960 973 973 973 973 1001 1022 1049 1063 1076 1073 1069 1045 1001 971 945 911 867 822 761 714 685 648 637 637 637
56: 827 830 846 856 881 912 912 941 1006 1073 1125 1149 1187 1220 1257 1269 1269 1269 1259 1227 1196 1187 1164 1122 1087 1071 1021 932 854 788 745 727 726 726 726 700 676 676 676 676 676 686 709 725 754 793 851 905 930 930 930 932 938 954 954 954 914 874 853 827 821 821 821 821 837 872 891 891 891 872 819 745 685 645 643 643 643 666 693 727 746 761 810 842 871 899 900 914 925 935 953 961 976 1008 1019 1048 1059 1089 1089 1087 1061 1020 985 959 932 900 861 778 722 695 681 678 678 691
64: 846 846 865 903 927 939 939 960 1014 1101 1155 1187 1201 1235 1287 1317 1326 1326 1306 1272 1231 1209 1203 1156 1104 1067 1040 998 936 855 808 782 773 773 762 730 722 722 722 722 722 722 753 792 808 826 870 910 925 925 921 920 921 923 918 915 893 874 862 845 839 839 849 849 849 871 875 883 883 861 810 744 686 645 630 630 638 686 741 772 795 818 837 850 852 880 887 903 922 938 949 961 978 998 1004 1019 1040 1089 1099 1098 1072 1028 992 969 953 925 873 815 769 737 708 708 743 753
72: 878 878 914 959 982 992 992 1008 1072 1117 1172 1200 1200 1237 1292 1341 1368 1368 1353 1327 1276 1252 1243 1202 1137 1103 1072 1041 998 943 896 864 837 834 817 780 780 780 780 780 769 781 799 838 852 865 894 894 903 903 904 901 896 883 871 867 860 851 850 841 839 839 850 850 850 859 871 871 855 845 789 733 685 650 633 633 646 693 749 779 804 826 836 836 836 843 864 889 915 934 951 963 982 1013 1019 1021 1040 1079 1101 1102 1079 1044 1008 982 966 941 892 847 810 780 748 759 797 800
80: 923 936 989 1025 1046 1053 1060 1060 1107 1133 1156 1200 1214 1214 1255 1324 1379 1392 1381 1364 1337 1309 1284 1222 1185 1169 1139 1084 1038 992 934 910 888 872 837 837 837 831 819 815 813 818 841 857 882 911 919 919 905 892 883 876 862 840 821 816 819 825 826 821 820 822 841 838 830 832 843 843 839 814 758 709 675 655 648 648 653 683 723 736 767 789 803 806 806 806 838 867 893 917 949 961 969 1004 1027 1043 1043 1080 1101 1107 1094 1060 1019 986 964 939 909 878 852 826 800 800 832 836
88: 970 996 1027 1068 1083 1090 1090 1095 1134 1134 1160 1188 1198 1198 1241 1312 1367 1394 1394 1394 1388 1347 1306 1266 1238 1227 1194 1140 1076 1005 945 922 900 893 870 865 865 836 805 800 810 832 853 865 897 913 915 915 904 886 865 845 820 792 777 776 786 790 796 790 788 797 822 822 816 813 813 815 813 773 720 678 656 653 653 653 669 679 679 681 697 720 739 755 781 793 825 850 872 890 917 929 929 971 999 1026 1047 1080 1103 1111 1096 1058 1012 978 959 942 925 909 894 875 851 851 880 896
96: 999 1020 1066 1089 1089 1108 1108 1132 1154 1154 1154 1165 1165 1165 1204 1265 1343 1380 1384 1388 1388 1388 1337 1284 1271 1244 1203 1144 1069 1010 956 927 916 887 872 872 872 846 800 798 798 821 841 860 878 878 878 879 879 878 838 803 773 750 731 735 744 755 757 755 763 778 793 801 801 801 805 803 783 744 695 658 645 645 649 666 695 695 688 685 685 693 717 742 768 816 832 848 855 855 880 894 909 938 958 997 1031 1067 1110 1114 1106 1050 1003 969 950 950 941 941 941 927 915 899 899 919
104: 1023 1044 1084 1084 1094 1108 1138 1157 1171 1164 1150 1150 1148 1148 1189 1250 1317 1355 1367 1400 1400 1400 1376 1307 1268 1214 1166 1108 1048 1011 979 948 930 914 876 856 856 830 784 774 774 779 805 813 847 852 852 852 846 842 799 760 730 711 694 700 706 714 720 728 745 764 782 800 805 805 802 788 761 719 675 648 644 644 663 699 718 718 697 691 691 718 731 767 777 819 858 873 873 858 863 874 895 919 933 977 1012 1047 1089 1094 1094 1050 1015 989 978 978 977 960 950 948 927 927 927 939
112: 1050 1064 1092 1112 1128 1143 1158 1178 1178 1163 1141 1122 1122 1132 1192 1264 1318 1344 1368 1398 1414 1414 1411 1346 1271 1213 1171 1115 1050 1008 1005 994 977 944 901 844 837 800 776 767 767 767 773 791 804 804 804 804 799 797 758 721 694 677 660 666 674 685 689 709 730 749 771 787 790 793 786 769 739 698 657 640 640 654 700 727 736 736 726 709 709 721 737 762 795 820 863 880 880 853 854 865 890 917 932 969 998 1020 1035 1045 1055 1055 1055 1049 1041 1035 1011 989 983 983 960 957 963 982
120: 1075 1085 1113 1127 1163 1171 1172 1172 1172 1140 1119 1117 1117 1127 1176 1252 1303 1341 1349 1376 1413 1435 1435 1390 1301 1248 1183 1149 1075 1032 1009 1009 996 955 895 838 811 769 758 749 749 749 749 771 780 780 780 765 745 735 717 688 664 648 634 642 653 664 672 694 713 731 751 762 765 771 762 746 717 682 644 632 632 658 704 722 736 736 736 734 734 715 715 715 769 799 844 864 864 857 847 863 893 922 949 972 990 1004 1006 1025 1057 1057 1057 1057 1057 1057 1039 1029 1029 1029 1014 992 992 992
128: 1091 1117 1146 1170 1172 1177 1177 1150 1126 1101 1088 1088 1114 1140 1181 1216 1272 1327 1368 1396 1431 1459 1459 1395 1348 1289 1217 1174 1110 1074 1035 1014 991 934 882 854 799 748 744 726 717 717 726 750 751 746 728 716 726 715 691 660 631 618 617 630 643 656 667 681 695 710 719 728 732 737 736 725 703 670 645 631 635 652 678 707 725 725 726 726 712 697 695 695 738 777 798 814 821 824 830 856 892 929 958 977 990 999 1000 1046 1051 1051 1059 1059 1066 1076 1074 1070 1070 1070 1059 1026 1019 1019
136: 1073 1102 1134 1177 1182 1182 1158 1140 1123 1105 1095 1095 1100 1137 1176 1210 1248 1293 1346 1419 1452 1478 1478 1432 1358 1304 1271 1227 1176 1109 1094 1062 1017 942 889 861 799 740 710 710 710 710 723 753 754 749 725 725 713 691 669 645 621 606 607 621 636 650 664 673 673 693 697 708 708 708 710 701 683 661 642 629 629 644 665 686 702 702 717 717 709 693 693 693 693 722 757 776 788 797 812 847 890 932 965 983 995 1004 1005 1057 1057 1058 1079 1079 1082 1100 1103 1103 1103 1107 1095 1071 1067 1060
144: 1089 1124 1147 1168 1168 1168 1155 1155 1155 1155 1136 1131 1131 1171 1214 1244 1268 1303 1356 1428 1484 1494 1492 1432 1359 1312 1290 1259 1208 1151 1120 1088 1015 974 898 867 802 740 705 708 722 722 722 738 738 725 713 704 698 672 648 629 608 596 599 616 631 646 661 663 670 680 687 698 702 702 694 680 662 645 628 618 618 635 656 672 676 685 689 705 705 705 701 701 701 704 733 751 765 776 798 838 887 935 971 992 1005 1017 1032 1083 1099 1099 1099 1099 1099 1112 1124 1143 1148 1148 1148 1121 1121 1110
152: 1056 1117 1144 1172 1172 1172 1172 1172 1172 1172 1172 1172 1172 1236 1297 1324 1332 1332 1367 1444 1486 1489 1485 1406 1347 1305 1281 1274 1257 1204 1154 1110 1041 968 917 861 813 752 713 711 688 689 690 708 711 711 698 688 671 653 636 622 603 598 595 613 629 641 649 655 660 669 682 700 700 700 678 657 638 622 607 599 607 628 656 661 671 696 704 704 704 665 665 665 693 715 723 737 749 760 787 832 886 939 981 1006 1017 1028 1041 1110 1152 1168 1168 1168 1158 1158 1158 1168 1168 1168 1168 1168 1165 1142
160: 1049 1109 1147 1164 1164 1164 1164 1164 1164 1173 1181 1188 1227 1305 1358 1382 1382 1380 1380 1431 1465 1465 1462 1394 1368 1313 1290 1289 1284 1248 1179 1111 1053 988 925 842 792 731 699 675 658 652 651 669 686 690 690 680 667 649 633 621 611 598 597 613 630 640 649 654 660 667 672 683 686 678 660 633 612 597 586 584 596 617 641 663 675 690 699 695 669 641 645 654 676 699 710 725 736 744 791 841 895 952 1007 1031 1031 1035 1065 1137 1191 1221 1221 1220 1220 1212 1212 1212 1204 1186 1186 1186 1186 1171
168: 1025 1086 1127 1135 1135 1135 1153 1155 1162 1193 1216 1244 1297 1329 1393 1408 1408 1386 1386 1386 1419 1419 1419 1385 1366 1347 1320 1293 1293 1264 1202 1109 1019 958 905 831 772 731 684 653 633 621 624 645 663 673 673 673 673 658 645 635 626 619 614 622 631 641 652 661 667 672 670 675 676 663 641 617 599 586 575 575 588 609 630 661 677 692 701 692 668 638 643 653 669 688 702 718 736 759 807 856 911 969 1031 1068 1068 1080 1103 1144 1195 1254 1267 1267 1267 1267 1267 1265 1212 1192 1192 1192 1192 1188
176: 990 1033 1090 1113 1123 1124 1148 1165 1168 1219 1244 1280 1330 1369 1396 1401 1401 1385 1383 1383 1399 1399 1399 1392 1373 1362 1312 1272 1272 1254 1193 1100 997 932 868 799 738 703 666 632 620 616 618 635 653 667 667 667 667 667 655 647 640 637 634 639 644 655 665 678 685 688 683 688 683 665 636 615 600 587 579 580 591 613 636 663 681 693 695 691 682 669 662 663 675 687 706 728 759 792 833 879 932 986 1036 1098 1127 1161 1167 1182 1219 1267 1291 1304 1329 1339 1339 1300 1249 1215 1198 1193 1193 1167
184: 973 1003 1043 1067 1076 1115 1124 1146 1176 1217 1270 1310 1344 1366 1366 1366 1366 1366 1366 1366 1383 1383 1383 1396 1396 1368 1300 1256 1234 1226 1162 1046 947 867 803 752 713 700 660 633 623 623 618 630 640 655 657 660 662 662 658 654 652 656 660 667 673 686 694 705 711 713 711 713 703 678 645 620 608 600 595 594 602 619 647 676 695 698 702 695 685 685 681 680 688 708 735 766 797 829 864 905 956 1008 1046 1126 1179 1216 1233 1246 1258 1298 1328 1352 1363 1387 1387 1377 1300 1267 1219 1181 1167 1134
192: 988 1000 1015 1040 1060 1078 1107 1123 1164 1223 1270 1318 1343 1344 1344 1344 1359 1366 1378 1378 1378 1389 1407 1420 1420 1396 1319 1267 1224 1181 1108 1018 929 848 768 722 693 693 649 636 632 634 637 636 624 636 646 652 657 659 659 659 659 674 688 700 709 721 735 741 743 741 741 742 726 694 657 629 615 609 605 604 607 634 666 695 711 711 708 694 687 684 685 692 708 739 780 812 831 870 892 922 981 1044 1077 1133 1209 1252 1275 1275 1276 1308 1337 1374 1394 1394 1397 1397 1352 1289 1232 1187 1153 1116
200: 992 997 1024 1059 1088 1088 1091 1121 1183 1239 1275 1316 1332 1337 1337 1345 1374 1383 1391 1391 1388 1388 1403 1421 1421 1396 1321 1262 1208 1148 1077 999 917 836 752 708 684 684 676 670 668 665 662 654 639 639 641 648 654 654 654 654 670 697 712 727 743 759 771 774 774 770 771 767 746 708 668 631 613 605 602 601 618 652 681 706 715 714 709 696 686 685 688 700 722 762 817 853 869 893 915 959 1021 1074 1133 1164 1222 1263 1301 1314 1314 1314 1344 1377 1393 1399 1399 1394 1344 1261 1197 1155 1106 1078
208: 975 1017 1061 1089 1106 1106 1106 1128 1195 1267 1311 1312 1338 1343 1343 1379 1399 1402 1402 1402 1397 1381 1381 1384 1384 1372 1306 1250 1191 1124 1053 982 908 843 765 720 698 698 698 698 698 698 692 679 669 663 657 660 658 660 655 662 679 714 730 746 763 778 787 791 791 789 791 784 758 715 669 629 608 598 589 594 617 653 680 700 710 713 711 698 692 693 695 703 732 773 821 859 886 909 943 1001 1054 1105 1152 1197 1238 1266 1307 1325 1329 1329 1341 1346 1359 1374 1374 1342 1305 1249 1192 1130 1099 1067
216: 985 1032 1071 1103 1121 1134 1134 1141 1205 1278 1321 1326 1326 1326 1333 1379 1398 1398 1394 1381 1365 1351 1346 1346 1346 1328 1281 1234 1178 1107 1040 979 923 867 801 766 728 728 703 703 703 711 714 712 708 687 679 678 675 674 660 668 683 723 743 760 773 785 789 791 791 789 797 787 758 712 666 627 604 587 578 582 607 638 665 685 697 701 707 701 698 696 698 707 737 779 831 868 895 910 944 991 1052 1089 1135 1189 1218 1244 1298 1317 1319 1319 1319 1319 1320 1335 1335 1316 1266 1231 1192 1120 1083 1051
224: 1013 1050 1094 1128 1144 1153 1153 1153 1206 1272 1315 1323 1324 1324 1324 1354 1371 1371 1371 1371 1369 1352 1348 1330 1310 1284 1260 1224 1168 1101 1042 988 942 901 851 812 777 755 726 726 726 726 737 748 742 699 704 706 702 702 695 699 715 742 759 773 781 789 785 779 778 778 779 775 749 706 655 615 593 579 576 579 595 621 647 666 678 686 698 698 698 697 697 697 732 775 815 855 860 895 930 963 1021 1067 1100 1153 1186 1227 1268 1293 1293 1293 1293 1293 1293 1293 1293 1293 1249 1225 1189 1124 1065 1007
232: 1060 1096 1162 1197 1207 1207 1198 1187 1195 1251 1296 1316 1330 1341 1341 1341 1359 1359 1382 1384 1384 1384 1358 1325 1295 1269 1249 1212 1158 1097 1051 1007 966 931 891 841 806 781 756 756 756 756 756 756 756 748 741 741 740 740 737 740 751 759 770 776 780 773 765 754 749 747 754 754 740 708 671 650 629 609 594 589 593 602 613 626 640 652 656 657 691 691 691 700 739 785 803 824 845 872 917 942 1000 1045 1087 1119 1186 1230 1259 1259 1259 1259 1259 1259 1259 1259 1259 1259 1252 1236 1183 1113 1042 970
240: 1113 1151 1206 1236 1237 1237 1216 1183 1183 1207 1256 1310 1350 1350 1350 1350 1372 1372 1372 1398 1401 1401 1366 1329 1296 1270 1242 1200 1147 1096 1055 1018 982 950 905 857 823 807 803 800 800 797 783 772 772 772 772 779 780 780 780 780 782 779 772 770 764 748 735 721 713 712 715 726 722 708 692 679 668 635 618 609 600 592 590 598 613 635 645 658 692 721 733 734 741 780 780 788 805 829 867 937 990 1037 1068 1102 1157 1206 1230 1237 1237 1237 1237 1237 1237 1237 1237 1237 1237 1237 1200 1144 1053 977
248: 1147 1188 1228 1251 1251 1242 1190 1174 1174 1201 1261 1314 1366 1388 1388 1388 1388 1388 1388 1402 1409 1409 1379 1344 1307 1276 1241 1191 1136 1088 1054 1023 992 961 918 873 839 815 802 798 797 784 784 784 784 784 775 777 785 799 799 799 786 773 756 749 736 716 700 687 681 680 676 696 708 707 701 698 680 664 642 626 609 592 585 591 613 643 664 693 713 740 752 761 768 775 775 784 797 810 848 900 963 1013 1052 1109 1139 1174 1177 1206 1215 1221 1221 1221 1221 1221 1222 1222 1222 1208 1191 1148 1076 1005
256: 1134 1179 1205 1232 1232 1223 1191 1183 1183 1200 1256 1320 1372 1407 1418 1418 1413 1413 1400 1400 1400 1400 1400 1370 1319 1279 1250 1188 1117 1066 1051 1025 999 970 941 892 838 811 799 799 799 799 799 799 793 792 772 772 776 775 777 766 751 738 724 723 709 680 663 654 650 650 645 677 701 710 706 701 690 675 656 643 622 595 586 593 619 661 705 724 731 741 741 742 757 757 757 771 787 800 848 886 943 983 1040 1116 1151 1151 1151 1151 1174 1185 1190 1190 1196 1196 1204 1204 1183 1166 1166 1137 1087 1026
264: 1099 1141 1174 1199 1199 1199 1199 1199 1205 1211 1245 1297 1354 1397 1424 1424 1403 1384 1372 1372 1366 1366 1366 1366 1346 1291 1252 1198 1123 1088 1060 1031 1004 979 960 919 866 826 824 824 824 835 835 840 817 812 796 796 777 754 733 731 717 699 676 676 673 659 641 635 637 645 647 685 711 718 707 706 703 691 671 662 646 620 606 619 652 697 744 766 766 749 742 742 742 742 742 769 779 807 856 898 937 963 1032 1100 1133 1135 1129 1129 1129 1129 1150 1150 1156 1176 1181 1169 1148 1131 1124 1096 1043 1001
272: 1056 1112 1132 1151 1167 1189 1199 1208 1210 1210 1212 1269 1337 1381 1402 1402 1402 1388 1367 1342 1342 1342 1342 1343 1343 1280 1246 1190 1151 1125 1080 1043 1011 983 961 917 895 860 850 845 845 862 862 862 861 851 805 797 783 737 707 707 707 685 657 655 651 633 623 627 638 647 651 690 720 708 699 702 704 699 680 673 663 638 629 650 690 735 779 793 793 767 753 753 749 749 749 749 760 793 835 886 901 942 1004 1044 1094 1094 1094 1087 1085 1085 1101 1113 1154 1163 1163 1150 1137 1111 1100 1058 1015 976
280: 1026 1074 1081 1104 1151 1171 1176 1199 1200 1200 1200 1243 1304 1342 1352 1360 1371 1371 1356 1328 1326 1326 1326 1326 1326 1271 1209 1180 1168 1143 1101 1063 1022 982 932 902 890 876 872 872 872 878 878 883 883 868 823 790 753 720 688 688 688 688 664 660 643 623 619 626 637 644 655 691 705 691 684 689 694 693 679 673 659 646 651 681 728 771 811 815 815 797 793 784 760 757 744 741 741 770 812 873 891 933 988 1014 1036 1054 1059 1055 1051 1051 1083 1099 1126 1126 1126 1115 1097 1078 1053 1016 952 903
288: 994 1033 1033 1070 1113 1138 1138 1161 1170 1170 1178 1229 1247 1278 1299 1317 1353 1354 1346 1343 1343 1343 1343 1332 1299 1252 1204 1173 1159 1143 1126 1090 1033 992 928 897 881 881 882 882 882 883 881 877 865 852 813 783 747 716 691 690 690 688 678 664 643 623 611 619 631 637 638 652 666 666 672 680 686 689 677 666 654 661 660 698 769 811 830 830 826 800 800 796 750 726 718 718 739 783 821 859 892 941 993 1016 1027 1027 1031 1031 1031 1031 1052 1073 1077 1077 1045 1041 1039 1004 987 950 914 846
296: 974 984 985 1011 1054 1084 1110 1127 1146 1167 1178 1196 1222 1260 1274 1290 1322 1346 1346 1346 1346 1346 1346 1320 1288 1249 1203 1174 1159 1149 1132 1121 1059 987 931 911 891 891 894 894 895 877 851 822 814 814 796 777 749 715 694 693 693 695 695 687 669 644 614 614 619 623 623 638 652 666 669 679 688 688 691 688 687 695 709 733 783 820 826 826 826 815 806 806 757 728 720 720 752 774 795 827 872 945 985 1000 1000 1000 1000 1000 989 989 1007 1007 1007 987 965 965 965 950 927 888 851 793
304: 966 966 966 972 1006 1043 1081 1137 1144 1178 1178 1178 1194 1220 1261 1291 1316 1326 1342 1353 1363 1363 1325 1272 1246 1229 1197 1179 1171 1169 1162 1151 1090 1017 937 911 911 911 916 918 902 861 813 782 772 772 773 770 742 712 693 693 698 701 701 698 669 638 606 603 608 614 617 634 649 649 659 673 680 679 675 681 698 720 753 776 800 853 870 870 859 845 834 824 782 747 740 740 752 782 828 838 878 936 978 978 978 978 967 967 952 952 952 952 952 906 888 887 889 895 895 868 799 762
312: 938 938 938 953 984 1038 1078 1127 1156 1171 1171 1172 1172 1186 1228 1260 1287 1302 1347 1365 1367 1367 1308 1253 1211 1191 1191 1187 1190 1190 1194 1170 1100 1021 943 927 933 950 950 943 911 860 793 761 755 755 760 757 734 714 691 693 700 707 710 706 669 633 598 594 601 611 619 636 636 636 646 654 659 658 663 665 685 726 769 803 827 879 893 893 875 875 866 835 809 782 782 782 789 827 856 875 908 960 976 976 962 962 945 903 887 887 887 877 853 834 832 832 832 847 850 824 778 737
320: 892 892 892 915 984 1029 1063 1094 1112 1142 1142 1142 1146 1167 1208 1239 1256 1282 1316 1341 1345 1345 1327 1265 1212 1194 1199 1203 1205 1199 1183 1144 1076 1007 947 947 960 986 986 986 949 875 809 770 753 749 747 748 736 718 693 693 698 706 709 697 666 627 586 586 595 609 613 619 621 622 625 626 630 630 640 655 683 723 761 826 856 895 908 908 908 893 876 858 834 834 834 834 847 884 893 942 952 973 973 973 962 934 884 855 850 826 779 758 758 758 783 789 794 828 828 820 798 765
328: 856 856 856 897 959 996 1016 1037 1058 1103 1111 1138 1162 1171 1197 1238 1247 1279 1293 1300 1300 1300 1300 1282 1238 1216 1220 1222 1222 1193 1167 1114 1050 997 949 949 965 1016 1016 999 969 904 835 788 757 742 736 737 739 727 713 700 698 698 696 682 657 624 591 591 591 591 597 600 601 602 605 611 616 619 637 660 692 735 780 836 865 902 905 913 913 913 876 876 876 876 876 886 904 908 953 971 975 975 975 951 922 880 846 813 778 751 697 681 681 694 749 774 785 805 806 806 806 806
336: 811 811 822 856 918 941 941 943 980 1055 1105 1139 1157 1164 1180 1221 1260 1281 1281 1281 1281 1281 1281 1267 1257 1246 1239 1236 1217 1186 1143 1090 1038 1003 964 964 1002 1040 1040 1015 964 914 860 806 766 736 726 729 731 727 718 701 690 682 668 656 641 617 588 588 581 579 583 585 583 584 588 604 615 624 648 674 708 752 797 826 856 899 914 914 914 913 881 879 879 879 893 902 923 953 966 966 966 947 907 879 852 810 788 765 717 670 642 634 634 670 707 728 760 804 841 852 852 836
344: 783 783 791 821 864 871 871 871 914 982 1069 1115 1118 1135 1179 1198 1236 1259 1267 1267 1267 1270 1270 1268 1268 1251 1235 1226 1211 1186 1141 1088 1050 1023 1001 1003 1043 1043 1054 1050 989 932 877 820 771 737 725 724 731 729 719 697 676 658 636 624 617 608 590 590 584 584 578 574 572 576 577 606 629 645 672 695 732 774 811 839 861 876 896 899 908 908 895 871 871 871 882 893 930 958 958 938 903 873 828 801 796 756 734 694 664 626 623 623 623 649 671 706 747 803 853 879 879 879
352: 744 772 803 813 813 813 813 816 867 938 1008 1078 1106 1126 1147 1167 1180 1215 1233 1239 1239 1246 1248 1248 1248 1221 1207 1207 1207 1205 1151 1090 1062 1037 1037 1060 1078 1082 1082 1053 995 941 885 818 776 731 722 722 740 740 724 691 662 637 613 602 594 588 587 587 571 564 568 569 566 571 586 624 657 679 708 712 757 803 858 891 891 893 893 893 896 896 896 867 865 870 870 889 938 950 940 905 869 811 771 752 724 679 647 624 617 596 596 596 630 637 665 712 768 817 854 896 900 897
360: 747 808 824 824 813 783 778 778 849 918 982 1026 1035 1058 1094 1094 1094 1120 1167 1174 1181 1187 1187 1196 1202 1202 1184 1184 1184 1185 1163 1121 1089 1078 1078 1086 1092 1092 1074 1039 997 958 896 843 790 762 754 754 759 759 740 709 675 644 618 599 586 575 565 565 565 565 565 565 566 581 598 630 670 702 738 783 819 854 881 923 941 941 941 929 919 916 900 875 870 870 870 878 920 927 927 912 856 794 748 723 680 642 611 594 591 591 591 605 627 648 675 711 747 798 856 888 902 902
368: 786 825 833 819 807 778 744 744 803 879 933 961 982 1027 1039 1039 1039 1041 1096 1111 1123 1134 1147 1160 1160 1169 1169 1169 1180 1188 1188 1157 1129 1126 1121 1121 1116 1094 1045 1024 987 958 897 860 841 810 810 810 800 800 763 726 687 649 618 597 580 565 550 560 562 562 559 564 578 601 619 650 682 719 762 816 857 882 906 958 979 979 971 961 952 925 910 897 897 897 894 894 899 899 899 897 851 804 746 705 685 638 603 596 596 596 609 627 653 653 670 723 751 817 880 908 908 885
376: 800 822 822 814 787 750 709 709 763 823 861 897 941 972 973 973 973 973 1026 1055 1064 1075 1103 1129 1144 1148 1149 1158 1195 1209 1209 1206 1183 1163 1144 1121 1087 1062 1037 1030 979 949 925 908 908 878 875 857 852 833 781 739 699 653 622 600 581 566 554 558 558 550 557 577 606 636 660 691 703 729 781 818 866 918 930 979 998 998 998 995 951 941 918 905 905 901 875 875 875 875 875 874 855 822 769 732 675 629 629 629 629 629 629 654 666 666 682 704 756 839 892 897 908 885
384: 798 798 798 780 728 686 663 663 691 752 796 824 861 914 928 928 927 930 971 977 1005 1043 1097 1146 1172 1176 1191 1191 1202 1212 1216 1216 1216 1202 1173 1121 1092 1068 1056 1031 1006 986 972 964 962 944 927 906 875 836 785 738 716 657 632 610 587 573 565 563 559 556 554 595 643 679 724 745 745 750 781 827 889 942 968 983 997 1005 1005 1000 964 956 943 927 903 858 858 848 814 814 814 814 814 814 779 731 679 620 608 610 622 631 643 648 671 672 681 717 773 846 906 928 928 894
392: 804 792 785 751 705 644 627 627 658 686 743 768 804 845 861 861 861 887 913 922 974 1038 1094 1139 1173 1196 1204 1204 1204 1204 1204 1204 1204 1204 1192 1151 1142 1116 1090 1053 1033 1018 1005 1000 994 970 957 930 889 847 800 753 735 680 652 618 588 570 568 567 566 573 588 646 692 733 773 794 794 794 830 865 912 961 961 961 961 979 979 979 952 934 921 900 867 811 804 774 747 737 737 737 758 758 758 705 644 604 587 587 600 600 617 645 653 662 690 742 798 866 910 920 923 922
400: 830 786 742 698 644 611 605 612 627 638 670 705 734 752 761 771 803 812 847 864 921 1008 1068 1096 1145 1186 1198 1198 1198 1198 1198 1206 1226 1226 1226 1203 1182 1137 1113 1070 1045 1030 1016 1005 985 962 943 917 901 864 824 780 752 717 668 623 590 577 581 583 585 605 632 685 720 758 800 834 844 857 877 926 957 964 964 941 937 937 937 925 896 864 851 841 799 750 728 696 692 676 676 676 685 696 696 683 642 602 559 558 563 574 584 617 631 669 716 751 799 857 896 918 918 918
408: 839 781 700 656 614 589 581 591 608 617 617 617 632 669 703 703 714 732 761 808 884 969 1025 1068 1113 1156 1183 1183 1183 1189 1201 1225 1226 1243 1243 1243 1212 1159 1118 1068 1049 1035 1021 1008 978 949 926 895 874 850 837 799 739 722 674 631 598 593 606 615 624 641 667 714 751 787 830 862 862 872 917 941 951 951 925 912 905 888 866 829 790 779 766 751 736 683 653 632 632 630 630 630 630 630 630 630 605 573 528 524 524 540 571 621 629 660 716 753 782 819 843 894 915 924
416: 845 753 678 622 575 543 543 553 553 573 573 573 573 590 617 638 654 674 707 758 838 909 986 1060 1119 1140 1166 1166 1189 1202 1213 1221 1221 1244 1250 1250 1224 1171 1149 1084 1049 1033 1023 1001 967 930 901 863 838 825 827 800 741 706 679 646 628 629 643 665 665 669 688 720 774 821 855 864 866 903 916 916 916 902 879 865 843 789 757 733 711 692 679 677 669 634 609 591 573 573 573 573 572 550 548 548 548 532 506 505 505 538 578 615 644 678 701 709 749 780 802 841 896 918
424: 832 773 681 596 539 512 512 512 512 521 527 527 533 553 577 615 615 639 687 728 798 882 987 1058 1107 1134 1134 1149 1175 1179 1197 1197 1197 1219 1244 1244 1235 1210 1173 1111 1074 1051 1031 998 951 897 852 815 792 784 783 783 752 721 689 661 650 655 677 696 714 714 714 714 752 821 854 861 875 895 895 895 871 851 850 823 775 726 698 691 665 647 630 614 597 577 558 545 542 542 542 531 506 476 474 474 474 474 475 475 488 537 576 637 661 671 671 680 719 749 771 818 865 895
432: 835 777 679 602 538 503 497 497 497 497 501 536 539 552 576 580 589 635 683 728 796 886 974 1038 1082 1106 1111 1137 1145 1148 1165 1165 1172 1192 1228 1228 1228 1209 1182 1152 1110 1090 1051 1007 942 856 792 752 736 736 736 736 736 720 694 672 664 674 693 737 745 745 745 745 752 815 835 856 859 872 872 854 837 823 801 766 726 697 676 676 669 640 620 599 577 547 533 530 530 530 523 478 436 409 408 408 432 479 483 502 502 544 614 651 651 651 655 672 700 746 752 791 834 847
440: 847 774 715 646 573 530 521 518 508 508 508 540 553 553 553 559 570 626 697 740 813 880 952 990 1016 1050 1072 1099 1125 1150 1150 1152 1174 1191 1201 1201 1201 1167 1159 1151 1116 1094 1055 991 928 830 765 724 707 707 707 707 707 707 697 681 679 687 709 755 765 765 752 752 765 797 815 848 872 872 865 825 807 771 749 731 726 709 702 675 658 651 622 598 562 541 532 532 532 532 522 463 400 368 368 373 434 485 496 510 527 581 637 666 666 667 676 686 729 737 753 765 794 826
448: 874 813 743 703 643 576 548 542 525 525 525 544 554 554 554 554 554 610 687 755 815 866 911 940 984 1005 1027 1066 1123 1142 1142 1142 1150 1158 1159 1159 1159 1133 1133 1127 1095 1075 1029 988 902 829 766 724 704 704 704 704 704 704 704 692 688 688 735 748 780 780 772 772 778 792 808 854 865 865 837 807 781 775 736 729 729 717 710 679 660 645 639 615 577 555 555 555 555 554 519 443 387 355 355 378 457 500 503 524 559 624 643 675 680 680 698 730 738 740 753 771 813 831
456: 906 847 790 745 681 635 610 585 549 549 549 564 581 581 581 556 556 582 641 715 771 803 839 879 934 960 1007 1063 1114 1128 1137 1137 1139 1139 1139 1139 1122 1107 1092 1092 1047 1021 1001 974 926 851 806 753 732 732 732 732 732 732 732 732 732 732 759 772 796 796 796 791 791 791 809 840 854 854 838 812 788 766 754 754 754 743 729 708 691 679 665 649 606 590 587 563 563 545 517 466 396 369 369 412 481 512 527 554 613 646 690 702 702 704 714 750 757 773 797 800 823 823
464: 933 875 817 766 708 676 646 600 581 581 581 596 600 600 571 553 553 553 577 641 692 722 759 807 868 954 1013 1059 1093 1118 1135 1142 1142 1142 1142 1119 1119 1115 1091 1058 1007 1000 967 935 931 900 860 802 781 781 781 781 773 773 773 773 776 776 786 791 814 817 817 817 817 817 832 848 848 830 799 776 770 734 728 728 742 752 752 752 750 743 736 703 642 618 591 591 579 548 499 468 430 398 398 429 507 540 566 595 634 675 703 751 767 767 767 767 768 805 817 821 821 825
472: 973 895 838 792 751 727 665 609 587 587 587 609 611 608 583 562 557 544 544 566 620 661 704 750 824 924 988 1025 1043 1065 1091 1110 1110 1110 1110 1109 1109 1102 1071 1007 969 952 935 916 916 916 906 867 846 838 824 824 813 813 813 813 822 822 839 840 855 871 871 871 871 871 871 871 846 807 765 747 738 727 724 724 724 745 764 764 776 776 776 743 688 637 619 619 606 558 509 498 461 442 442 448 516 573 591 619 659 705 739 789 815 829 829 829 828 828 828 828 822 822
480: 1009 934 880 840 819 755 698 622 597 597 597 601 624 624 614 598 553 536 536 536 563 591 643 709 789 882 953 978 978 979 1010 1043 1081 1081 1076 1063 1063 1063 1034 988 937 912 902 902 902 908 908 908 880 880 880 866 856 856 856 861 898 910 912 928 947 968 968 956 942 942 915 886 843 797 763 748 748 740 732 732 732 732 751 772 812 815 815 757 679 620 606 606 606 549 523 511 492 456 456 466 544 594 606 637 690 742 786 846 889 889 889 889 880 837 824 824 812 812
488: 1046 1000 951 919 870 800 720 636 608 608 608 634 634 634 634 616 574 552 551 547 543 543 606 693 776 854 910 934 934 936 970 1009 1034 1044 1044 1030 1030 1030 1026 966 927 903 903 903 903 913 921 921 921 907 907 892 892 902 911 940 959 969 991 1008 1044 1067 1067 1052 1034 1000 994 950 892 839 800 789 786 748 733 732 732 737 763 794 831 831 826 754 656 602 585 585 585 547 510 507 498 479 479 488 543 605 635 673 730 774 852 906 940 953 953 953 908 856 831 831 825 825
496: 1109 1063 1006 966 901 816 719 645 620 620 630 650 661 661 661 645 605 593 573 541 520 520 562 657 731 799 867 892 921 934 982 1022 1055 1055 1047 1009 1001 1001 1001 970 944 906 905 905 905 908 917 932 932 924 910 910 921 941 964 986 1011 1021 1068 1116 1146 1161 1161 1161 1115 1084 1056 1042 983 913 860 826 813 780 760 751 751 751 776 810 832 832 815 733 646 589 563 563 555 510 493 493 493 493 496 532 582 644 682 726 793 823 885 941 960 982 982 982 944 889 860 855 855 857
504: 1133 1094 1042 983 906 806 712 657 647 647 647 647 668 668 668 635 599 599 578 541 517 517 542 610 692 781 837 904 937 951 1013 1052 1060 1060 1052 1006 990 990 990 990 963 926 892 881 881 881 909 938 938 928 923 923 924 956 986 1015 1040 1076 1147 1188 1214 1228 1229 1229 1229 1194 1168 1142 1089 1019 934 886 875 829 818 810 776 772 772 796 809 809 789 729 644 591 554 528 522 498 469 469 497 521 569 610 647 706 756 792 845 874 926 962 964 993 993 993 989 945 915 915 915 915
512: 1129 1082 1040 975 877 793 719 670 670 667 659 659 659 659 641 601 601 588 559 529 521 521 541 603 680 782 851 901 939 960 1017 1066 1066 1066 1060 1021 993 993 993 991 957 892 853 830 830 832 900 931 932 932 932 932 932 936 985 1018 1070 1131 1206 1228 1244 1266 1275 1275 1283 1283 1275 1240 1179 1093 1010 956 931 892 885 857 818 784 778 778 778 766 741 707 652 616 575 516 481 457 454 454 482 553 606 655 702 740 801 845 880 903 947 971 991 1001 1001 1001 1001 996 996 996 1000 1016
520: 1101 1056 1018 938 870 807 726 685 671 661 634 634 634 634 591 563 563 537 537 530 525 525 557 615 692 771 845 881 920 964 1010 1067 1086 1088 1088 1063 1003 978 974 966 934 885 836 783 783 794 862 910 916 916 912 912 912 944 997 1056 1124 1202 1252 1272 1272 1291 1299 1314 1364 1377 1377 1319 1250 1164 1090 1032 1003 963 929 890 866 805 777 774 773 738 695 671 638 601 572 532 479 460 460 460 504 544 607 669 720 761 821 864 897 908 944 1003 1022 1035 1035 1052 1052 1035 1034 1050 1085 1095
528: 1045 1033 992 934 893 830 738 678 644 644 630 610 603 588 562 533 517 517 517 511 517 551 576 634 709 805 863 882 922 987 1027 1055 1055 1085 1085 1082 1036 972 951 928 909 851 785 748 748 759 835 871 871 871 870 870 876 941 996 1086 1163 1233 1275 1279 1279 1305 1323 1360 1424 1450 1450 1401 1333 1272 1191 1120 1100 1061 1025 965 907 849 801 766 743 725 680 645 636 588 557 528 505 503 503 503 517 560 593 632 706 758 808 845 894 912 954 1021 1056 1074 1074 1092 1092 1092 1092 1092 1156 1186
536: 1005 995 959 910 882 831 751 675 633 614 614 603 603 587 558 507 492 490 490 490 497 564 598 659 741 822 875 894 942 994 1017 1030 1045 1055 1060 1060 1028 966 914 888 883 838 760 722 722 735 803 824 824 804 804 810 876 942 1022 1077 1166 1245 1288 1289 1308 1337 1379 1405 1465 1493 1493 1476 1401 1360 1284 1213 1169 1158 1123 1067 989 918 863 792 758 745 696 643 612 591 572 564 548 540 535 535 541 545 567 612 681 709 772 819 873 921 977 1032 1067 1088 1092 1112 1138 1141 1141 1158 1217 1267
544: 978 964 905 867 855 815 758 679 633 613 595 592 580 556 521 485 485 485 485 485 504 566 630 688 769 822 872 919 950 982 1022 1047 1055 1070 1067 1043 996 931 887 862 862 825 754 715 714 715 768 768 768 753 753 796 874 938 1021 1079 1168 1247 1286 1328 1351 1399 1434 1460 1466 1512 1512 1512 1483 1447 1373 1323 1266 1231 1188 1132 1063 988 916 836 803 775 719 665 632 622 617 602 588 572 572 572 572 561 561 621 643 683 737 817 897 953 995 1009 1048 1073 1088 1122 1165 1200 1200 1236 1302 1343
552: 972 941 876 836 816 777 738 701 651 606 565 543 540 503 446 431 431 446 474 507 528 588 659 726 815 862 906 946 946 968 1001 1032 1058 1064 1064 1032 980 919 869 855 841 829 772 736 725 725 738 738 738 738 738 771 848 917 1002 1088 1168 1235 1295 1344 1364 1416 1458 1470 1480 1518 1536 1541 1541 1523 1483 1423 1339 1258 1220 1157 1106 1026 954 882 854 800 755 703 678 651 625 615 584 584 584 584 575 569 569 613 646 669 722 819 899 960 988 1001 1027 1060 1100 1151 1195 1247 1285 1324 1356 1403
560: 963 925 860 822 795 774 748 727 658 597 560 517 492 426 390 390 395 461 510 554 566 616 701 789 852 902 942 962 962 962 962 975 1027 1038 1038 998 938 893 858 838 830 830 828 791 762 762 762 762 762 762 762 775 833 918 1024 1128 1209 1260 1315 1331 1390 1429 1461 1467 1494 1545 1566 1569 1569 1569 1547 1487 1399 1290 1221 1172 1132 1068 995 931 879 832 799 751 724 681 620 605 590 590 590 587 579 579 597 630 655 674 715 790 882 958 995 1006 1024 1088 1138 1173 1215 1270 1315 1357 1397 1431
568: 943 891 851 820 795 795 775 731 662 567 510 490 452 387 360 360 404 485 547 586 627 670 759 830 885 918 961 972 972 954 950 950 971 996 996 955 922 897 869 832 832 832 832 832 811 811 808 808 808 808 808 808 861 946 1052 1156 1234 1286 1317 1335 1380 1415 1426 1481 1519 1554 1575 1575 1575 1575 1575 1514 1416 1315 1246 1211 1177 1115 1019 960 904 853 809 773 742 677 615 591 591 591 591 591 591 591 607 620 632 661 712 782 880 947 989 1001 1021 1093 1149 1192 1208 1265 1305 1335 1384 1420
576: 939 890 866 839 816 793 763 713 639 541 481 442 406 384 372 372 426 494 552 626 684 730 801 859 889 927 964 978 971 944 928 928 928 955 955 920 896 869 846 829 829 842 856 860 860 860 851 851 851 851 846 846 929 1013 1091 1162 1237 1283 1283 1311 1354 1374 1394 1455 1499 1536 1559 1573 1580 1580 1579 1519 1438 1356 1280 1243 1194 1129 1055 988 931 867 809 779 746 690 618 597 597 597 597 597 597 597 597 612 629 660 720 793 843 926 965 980 1002 1064 1130 1174 1207 1235 1247 1281 1339 1367
584: 921 869 860 825 796 755 725 669 598 517 463 445 403 382 382 382 422 470 537 634 706 764 816 872 914 956 986 986 979 960 938 913 913 920 920 891 872 851 828 828 828 878 888 895 895 879 879 879 853 853 853 881 966 1043 1120 1190 1238 1258 1258 1268 1301 1329 1356 1393 1455 1479 1515 1535 1548 1548 1548 1503 1429 1357 1293 1236 1176 1108 1040 974 936 876 812 774 740 692 632 615 615 615 615 615 615 615 627 632 632 680 718 765 831 891 925 930 974 1022 1075 1131 1156 1175 1221 1239 1272 1299
592: 894 851 847 822 779 748 698 638 564 505 468 431 382 374 369 374 425 464 516 611 686 745 790 854 931 981 996 996 970 948 924 896 896 896 896 876 854 839 826 826 851 900 922 922 913 879 878 878 862 862 863 923 975 1028 1106 1168 1209 1209 1220 1250 1293 1309 1328 1362 1399 1415 1450 1460 1462 1483 1483 1454 1379 1311 1256 1192 1105 1048 982 940 927 885 830 753 707 678 662 634 634 634 634 634 634 658 662 662 662 665 728 760 817 841 866 890 923 977 1018 1067 1107 1146 1160 1192 1220 1244
600: 856 835 824 788 760 707 647 576 531 484 427 395 376 350 350 361 386 445 493 544 619 684 745 819 904 981 993 987 950 906 882 871 871 871 864 860 830 824 824 828 852 908 929 929 919 885 885 882 877 885 907 919 942 992 1053 1111 1165 1184 1222 1269 1302 1323 1333 1341 1341 1344 1370 1393 1393 1393 1388 1369 1312 1246 1181 1117 1045 989 938 909 896 869 816 738 689 663 644 644 645 664 672 672 672 675 675 684 684 684 724 795 835 838 853 872 901 939 996 1047 1099 1128 1128 1160 1173 1197
608: 845 819 800 766 717 652 566 516 482 431 428 404 370 349 349 349 353 385 425 446 502 572 663 789 888 949 963 963 943 899 872 872 858 828 825 825 825 825 825 825 857 877 896 907 907 907 907 906 902 902 907 908 921 988 1026 1080 1141 1172 1218 1253 1292 1307 1307 1307 1307 1307 1307 1307 1307 1307 1307 1270 1211 1138 1077 1022 975 939 935 907 893 844 792 738 699 641 624 624 641 670 681 681 681 681 681 690 704 712 750 810 849 856 864 876 895 925 965 1020 1068 1091 1091 1097 1107 1142
616: 842 791 762 707 641 560 492 438 396 382 382 378 353 350 350 350 350 350 354 381 429 504 604 726 836 900 925 925 925 913 869 838 803 793 793 793 793 824 824 834 869 884 901 909 909 909 909 909 909 909 909 909 923 984 1041 1087 1149 1194 1238 1243 1265 1278 1283 1283 1288 1288 1288 1265 1257 1257 1232 1180 1106 1046 997 958 930 913 912 896 876 810 777 714 660 626 611 611 617 668 679 679 679 679 679 730 754 758 795 864 903 910 922 922 927 939 966 1005 1032 1059 1059 1059 1061 1104
624: 864 776 721 620 540 464 400 354 336 332 332 318 316 316 316 318 327 329 343 364 405 474 565 673 760 815 865 893 893 892 863 815 778 775 775 800 811 837 837 866 894 919 940 953 968 968 968 968 936 914 914 917 947 1018 1074 1117 1179 1220 1246 1263 1281 1291 1294 1299 1301 1301 1258 1220 1202 1199 1178 1099 1031 978 952 920 909 909 901 901 866 792 745 684 647 624 621 621 627 667 667 667 667 667 703 764 787 815 853 908 945 961 961 961 961 990 993 1000 1001 1032 1032 1032 1032 1070
632: 860 781 679 573 483 404 344 308 298 298 298 282 282 296 303 303 319 353 377 390 421 471 555 609 692 758 801 846 866 866 830 791 771 771 771 802 812 829 842 894 921 946 992 997 997 1008 1008 1003 959 926 926 946 974 1034 1094 1122 1189 1214 1241 1241 1257 1309 1333 1341 1341 1326 1275 1208 1177 1162 1134 1057 995 946 927 915 915 915 915 912 859 808 728 682 665 646 646 646 662 668 668 668 673 701 750 802 816 848 895 925 964 987 987 987 992 1016 1026 1026 1026 1026 1026 1020 1020 1020
640: 840 759 644 568 469 383 327 296 296 294 276 270 270 287 312 319 343 389 423 444 462 477 512 560 633 703 766 811 823 835 835 797 784 784 784 784 818 818 845 896 942 998 1034 1034 1042 1042 1042 1028 982 958 958 969 1017 1068 1103 1133 1181 1216 1216 1218 1247 1307 1339 1345 1345 1317 1281 1227 1178 1139 1094 1041 999 956 916 904 904 904 904 904 874 810 732 706 692 685 685 716 741 745 745 745 745 762 787 833 868 902 937 978 999 999 999 1034 1051 1059 1059 1059 1044 1044 1035 1000 997 997
648: 799 709 622 538 453 390 339 305 291 288 285 285 285 309 353 368 397 454 486 503 503 514 514 532 588 659 748 790 828 833 833 816 816 816 816 816 816 833 862 903 964 1030 1077 1098 1098 1089 1089 1065 1027 1005 990 990 1024 1086 1130 1172 1187 1210 1210 1212 1244 1302 1329 1329 1329 1295 1258 1240 1202 1157 1097 1045 1008 961 926 912 912 909 909 907 861 792 733 723 723 723 733 770 815 831 831 831 831 840 857 887 928 959 990 1005 1026 1033 1033 1068 1085 1085 1085 1057 1035 1035 1006 987 971 971
656: 740 666 599 511 470 439 387 338 315 315 315 315 322 376 403 443 451 499 521 534 535 535 535 535 570 635 721 776 812 832 832 832 838 861 861 861 861 871 904 935 973 1030 1102 1127 1127 1114 1104 1084 1052 1052 1046 1040 1048 1119 1151 1187 1187 1187 1195 1204 1247 1268 1284 1305 1305 1300 1268 1235 1181 1161 1112 1037 989 969 966 949 943 922 906 877 830 776 740 735 735 761 780 816 868 908 912 912 908 908 919 931 963 977 1022 1039 1039 1039 1047 1067 1092 1093 1093 1073 1046 1027 979 971 959 959
664: 679 630 545 494 477 471 440 398 352 352 352 363 388 416 449 479 500 516 528 537 537 543 543 543 585 624 679 732 778 813 837 864 871 908 921 921 935 945 949 960 996 1055 1111 1137 1137 1131 1122 1111 1088 1071 1057 1057 1080 1135 1173 1197 1200 1200 1200 1200 1241 1267 1274 1274 1274 1274 1228 1207 1170 1149 1116 1051 993 969 969 969 969 969 932 894 836 787 756 756 770 818 841 876 928 962 973 973 973 973 999 999 1014 1015 1028 1057 1057 1057 1057 1057 1080 1083 1083 1081 1053 1001 972 959 959 961
672: 641 588 523 488 476 476 465 427 384 384 398 406 412 412 435 476 491 500 500 511 531 545 564 581 601 632 672 733 787 843 877 901 923 935 955 978 985 994 1003 1017 1031 1074 1108 1120 1133 1133 1129 1104 1059 1057 1055 1063 1106 1130 1163 1194 1194 1194 1162 1162 1202 1230 1230 1230 1232 1232 1213 1186 1162 1149 1123 1053 1007 990 990 1003 1003 999 964 925 879 823 780 779 781 846 886 915 956 997 997 1013 1026 1039 1071 1074 1075 1081 1081 1081 1081 1069 1059 1059 1059 1064 1064 1064 1043 1008 987 979 979 979
```

### Ground tiles of the play area

One entry per square, whose south-west corner is the given x and y: the tile number from section 7, then a letter for how the tile is turned, or `-` for a hole. With s running east and t north across the square (0 to 1), sample the tile at u, v (0 to 1, v down the image):

`a` u=s, v=1-t; `b` u=1-t, v=1-s; `c` u=1-s, v=1-t; `d` u=t, v=1-s; `e` u=s, v=t; `f` u=1-t, v=s; `g` u=1-s, v=t; `h` u=t, v=s.

```
y\x -464 -456 -448 -440 -432 -424 -416 -408 -400 -392 -384 -376 -368 -360 -352 -344 -336 -328 -320 -312 -304 -296 -288 -280 -272 -264 -256 -248 -240 -232 -224 -216 -208 -200 -192 -184 -176 -168 -160 -152 -144 -136 -128 -120 -112 -104 -96 -88 -80 -72 -64 -56 -48 -40 -32 -24 -16 -8 0 8 16 24 32 40 48 56 64 72 80 88 96 104 112 120 128 136 144 152 160 168 176 184 192 200 208 216 224 232 240 248 256 264 272 280 288 296 304 312 320 328 336 344 352 360 368 376 384 392 400 408 416 424 432 440
-232: 32e 32b 9g 6e 6e 31a 4b 0a 17b 8e 32b 32a 5b 0b 2b 0e 4e 4b 17b 5e 8e 32b 26e 23b 21e 23f 33e 34e 26b 26a 26d 23e 23e 26e 26b 23a 23a 26a 38a 35c 35c 26d 23e 9g 6e 9e 23e 9g 9e 23e 23e 26e 33a 33g 36c 37d 26d 25h 1e 2c 1f 17d 11a 26e 26d 11c 5a 17e 3e 3e 0a 4f 7f 50f 47e 49f 39b 44e 44b 39e 7b 2d 7f 49a 49b 50a 30b 28f 4f 3g 3d 25b 26a 34g 38d 37e 35e 33f 36b 26b 32e 18e 23f 26b 23a 23a 23a 23a 26a 36e 35f 37f 23b 8d
-224: 8b 9f 36b 38d 35a 6b 17b 5e 8e 32b 26e 23b 5b 1e 1e 2d 1d 3a 5f 19e 32b 26e 36c 23b 20a 23f 37a 38f 23b 23f 37a 35b 33e 36f 26d 32a 21e 23f 35a 33e 34a 36f 34b 33a 36e 33a 35b 36d 35d 38a 36b 37d 34g 34e 38e 35d 34b 6b 4d 4e 1d 0d 25b 23a 9c 31e 3d 0d 0g 0c 40b 40a 7f 46c 47d 39b 44e 44b 39e 16b 40e 3c 7f 47g 49a 48b 10b 17e 1f 0f 2f 5f 23f 34e 34d 35g 26b 26a 36b 23b 18a 21b 23f 26d 23e 32a 18c 19d 32d 23a 26a 37a 23b 22g
-216: 8d 9h 37f 33a 33e 9d 8e 20c 19e 23f 26b 32e 5b 2d 3b 1f 17b 17a 17d 8a 32d 23a 23a 32e 8b 25e 9a 23a 32e 23f 38f 36d 34g 36d 34e 26d 23e 26e 33b 34b 34b 33g 37e 37d 36f 34g 35d 36e 35c 36d 33d 33e 33a 36g 35c 36g 36e 12d 6e 31a 3e 17b 8e 22d 5b 4b 2g 0g 1f 40b 16e 7b 7f 48e 39b 44e 33g 45b 16b 40e 3g 0g 40d 16a 49b 47g 7b 0g 3c 1a 17b 8e 23f 37c 26b 23a 32e 32d 23a 32e 32b 23e 26e 37e 38e 26d 23e 23e 23e 32a 32d 26a 26d 32a
-208: 19a 23f 37f 33e 37d 23b 21f 22f 21f 32d 32e 21c 5b 2b 4a 1a 5f 5b 1c 17d 5a 5a 5a 5a 17e 17b 8e 22e 32b 26e 38e 35b 38c 35c 38g 36a 37f 37g 35a 38d 34g 37b 38a 38b 34e 33b 38a 36e 36g 36d 36f 34e 34f 36c 34f 38d 36a 37d 36b 9d 5e 8e 32b 32a 5b 2d 3b 3b 40b 16e 50a 7b 7f 49f 39d 45a 45a 39e 7b 0c 0e 0g 4d 7f 50a 49c 7b 3a 4d 1b 5f 18e 32d 26a 26d 23e 32a 32b 23e 23e 26e 38a 33a 38f 34b 38e 37c 34d 33e 26d 23e 26e 33e 26d
-200: 23e 26e 12b 12a 37d 9b 8a 21c 20b 32b 23e 23e 9g 6e 6e 6e 9e 25h 0b 2c 3b 1b 0a 3c 2d 5f 19f 18a 23f 33b 36c 38f 38d 34g 35f 38c 37d 34d 37f 37a 37a 38g 36b 33g 36g 36b 35d 36d 36g 35g 38g 35e 36g 36e 38c 34g 35e 37c 37d 23b 41b 43a 26e 29d 28h 1b 40b 7e 16e 39b 39a 16d 16e 50a 50g 49c 16b 7a 40e 4g 2d 3a 3e 28b 24a 24a 28f 0f 0f 3b 5f 19e 22b 23f 34f 35b 26d 26e 33c 36a 35e 36g 33b 38b 38e 33d 36b 35c 34e 36g 34b 38e 37b 37c
-192: 35g 12b 31e 6f 33g 9d 8e 22a 19d 23f 37e 36f 36c 38b 38c 33c 34e 6b 17b 5e 17a 4e 17b 25a 6e 9e 23e 23e 26e 36a 35e 26b 23a 26a 38b 37f 35d 33f 38e 36b 37g 34f 37b 36a 38c 34d 26b 26a 36d 36b 36b 36d 37f 34c 35d 34e 38e 33e 38f 23b 41d 43e 23a 43g 28f 17b 10h 46d 46d 39d 39e 48g 47d 50c 16b 7a 40e 2g 4f 2e 1f 3c 0g 17d 5a 5a 17e 0b 0e 2g 5f 21g 18c 23f 33e 26b 23a 26a 37b 38d 36g 33a 38e 38c 37f 26b 23a 23a 23a 23a 23a 26a 34g 38d
-184: 33d 9d 17a 31d 9a 32e 32b 32a 18b 23f 36b 38d 38g 38b 35c 38b 37e 9d 8e 18g 5b 0c 5f 23f 33b 37c 26b 26a 36c 36f 38e 26d 23e 26e 35g 34d 34d 34g 36c 33c 33d 33d 36c 33e 34c 37b 23b 23f 35a 36f 34b 35e 35e 33c 38c 33c 37b 38g 38d 26d 23e 32a 20f 8b 17e 17d 10f 49b 16b 7a 7a 7a 16a 16b 40e 0c 4f 0a 1d 1c 0a 3d 4d 4b 0e 4e 4g 4e 2a 2f 5f 21d 19e 23f 37f 23b 32b 26e 35e 35b 36g 33b 26b 23a 23a 32e 19g 21b 20c 20c 32b 26e 36d 36d
-176: 38c 26d 9g 25c 8e 32b 26e 26d 23e 26e 35b 35g 33e 37d 35e 38a 38g 26d 23e 32a 5b 3d 5f 32d 23a 23a 32e 23f 37f 35a 38a 38c 35f 38b 38e 34f 35d 37e 33a 34c 36c 38d 36b 26b 23a 26a 26d 26e 33f 36f 36c 36g 33d 35e 37c 33g 37g 35d 36g 34c 36e 23b 8b 17e 1b 2e 40d 7a 40e 3a 3c 3b 40d 40e 2f 3g 1c 0f 3a 1e 0a 4e 1g 0a 3b 1g 1a 0d 3d 1e 17d 8a 21g 23f 35f 26d 26e 34b 38g 37b 38g 33f 23b 19f 20g 18c 20g 21g 19e 21b 23f 34d 26b 23a
-168: 37b 34f 26b 32e 32b 26e 37c 35f 37e 35b 38d 34f 38f 37d 37e 35g 38d 37c 35c 26d 9g 6e 9e 23e 23e 23e 23e 26e 34g 36d 33e 36g 38b 34f 33b 33g 37d 35b 37a 34c 34a 34g 35g 26d 23e 26e 35a 37b 33a 35b 35b 33d 35d 36g 36c 33c 33c 34c 33b 34f 34d 26d 9g 31a 4b 4a 0b 40b 40a 2f 40b 7e 40a 1f 0g 2g 3c 1e 2d 1d 4g 31b 6e 6e 6e 6e 6e 25c 5e 5e 5e 8e 32b 26e 33b 38f 35b 37f 35f 38c 36f 34g 23b 20e 32b 23e 23e 23e 32a 19d 23f 35e 23b 8b
-160: 37g 33c 23b 32b 26e 34c 37e 33a 33c 37g 33a 36c 36a 38a 34e 36g 38e 35b 34d 37c 33d 36f 38g 33e 38e 34e 36a 34b 34f 33g 33g 36b 36e 34c 35c 34a 35e 37e 34d 36b 34a 35e 38f 35g 36g 38f 36f 33f 37d 37e 36e 36g 38d 37g 33e 34e 36c 38c 34c 34a 34b 35a 36c 6b 4e 0c 4e 40d 40e 40b 16e 49d 7b 1e 4e 3e 0e 0d 1d 0d 0c 6f 36e 34c 38a 34a 35b 23b 18b 18c 21e 21d 23f 33b 34c 33c 37e 35d 38c 35d 34f 35c 23b 20f 23f 33g 36b 35g 26d 32a 23f 26b 32e 5b
-152: 37c 36d 26d 26e 34c 33d 36d 37d 36g 33g 35g 36g 36f 34b 34b 34d 35f 38g 36f 37d 34b 33c 36d 35f 33f 37e 33c 35e 37a 37e 37f 33d 38b 36a 37c 38a 35f 33e 33f 33d 36c 33g 37e 34g 34d 33g 38g 35f 33f 37c 38e 35e 36c 35g 38c 35d 34e 35g 34b 35c 33b 35c 36d 6b 0a 0e 2d 2e 1c 40d 16a 16b 40e 2b 2f 3g 2e 1b 3g 0a 1e 31d 9a 26a 38e 38a 37f 23b 20g 32b 23e 23e 26e 26b 23a 23a 26a 34f 36f 38f 36e 38b 23b 22c 32d 26a 37g 36b 26b 32e 32d 32e 8b 17e
-144: 33b 34d 37d 35g 33c 35c 36b 38d 34f 35e 34a 35d 38d 34d 35b 35a 33a 37e 38c 36f 34d 33c 34c 34e 38f 34e 34f 38f 36c 35e 37e 34d 35c 33c 36f 34f 33b 36a 34e 37a 33g 35g 35d 38e 34d 35c 35a 36d 35f 36a 36c 38e 35g 34g 38b 36b 33a 33c 35d 36e 33c 37b 33b 6b 1b 1e 4a 2a 4c 2f 40d 40e 4d 1a 0f 2e 3f 4d 3a 0e 2a 3g 5f 23f 35g 37b 33c 26d 23e 26e 38e 26b 23a 32e 22d 22e 23f 35c 38c 36b 33e 33c 23b 8b 5a 25e 9a 23a 32e 18b 8b 5a 17e 0g
-136: 37e 38d 33b 33d 38c 38e 37b 33f 36d 34c 37a 36b 38c 35g 34c 37b 35a 36g 33g 36e 35e 38a 35a 36e 38b 36g 38g 33a 33a 38f 35d 38b 37b 35d 38f 38c 33e 35e 34b 38e 36d 34e 37f 35g 34e 37b 33d 34b 36a 36a 37g 38c 37c 33b 33g 37b 36d 38b 35f 35g 33f 33g 36g 6b 3b 3f 0f 1f 4b 1a 4e 0d 1g 3f 2b 3c 2b 3c 2f 4e 0c 31b 9e 26e 34c 36f 33c 37c 37c 34e 34a 23b 8b 8a 32b 23e 26e 26b 23a 23a 23a 23a 32e 8d 5e 17a 5f 22f 21c 8b 17e 2d 4d 0g
-128: 38g 34g 36e 35d 36e 36g 34e 34g 37a 34c 35b 35e 38g 33c 36a 36c 37e 33b 37c 34c 35a 33b 33f 33e 35e 35g 37e 36g 34g 33g 35a 35d 38f 35a 36b 36e 37d 33g 33a 36e 36c 37b 33f 33b 34e 33c 36a 35c 37d 33c 34d 37b 37a 34c 35b 36f 38d 34b 36g 38f 36g 33e 38c 9d 5e 5e 17a 2g 3f 3e 3c 4f 0c 2f 1b 1a 3a 4a 3a 0e 17b 9h 33d 37g 37b 33e 38b 36d 36c 36f 26b 32e 5b 5f 23f 26b 9c 25g 8a 19g 21b 19d 32b 32a 19e 8d 8e 18d 19b 5b 1b 3d 2c 0c
-120: 33g 38b 37e 33f 34b 36a 36a 36d 38c 33d 37a 37a 36a 33g 34e 37a 34b 33c 34g 34d 36d 38d 33f 36f 38g 34c 35e 37g 36d 35b 34b 37e 34g 38d 36b 36e 36f 33c 33f 37d 37f 35b 36e 37d 36c 37g 35f 37f 33g 36b 33g 38b 33d 35d 36b 38c 33b 35c 38e 36g 33b 34a 37c 26d 43c 43a 9g 6e 6e 31a 17b 17a 4d 31b 6e 6e 6e 31a 0b 17b 8e 32d 23a 26a 34c 35f 35c 35c 38f 35d 23b 22d 5b 5f 32d 32e 5b 0e 5f 20e 18b 32b 26e 26d 23e 23e 23e 23e 32a 5b 2c 0d 2a 2c
-112: 38e 37g 35c 35g 35g 34a 34g 37b 35c 33b 33g 35b 38c 34c 35d 36g 35d 38d 34e 33e 36c 35e 35f 38d 37f 33c 35c 36f 35d 38b 35d 38f 36c 33b 38c 38b 36b 37b 38d 38d 38b 35f 37g 35g 33g 35a 33b 34c 35g 36g 33a 36d 36b 38e 33f 33a 37b 35c 33d 37e 37f 36d 34f 37e 44d 44e 35e 34c 37c 15d 14h 5b 2b 6f 38e 34f 37e 9d 5e 8e 8b 5a 5a 9f 26b 23a 23a 26a 37e 37f 23b 21a 8d 8e 8b 5a 17e 17b 8e 32b 23e 26e 38b 35a 37g 35e 37g 35c 23b 5b 2a 2e 2f 4e
-104: 35a 36f 36b 34g 37e 35d 36e 33a 34a 33e 34g 37f 37g 38e 35b 34a 33c 37f 33b 33d 37b 35b 36e 37c 38d 33e 38b 34f 37g 34f 35d 33g 34g 35e 35b 36c 38e 36f 36f 37e 33e 35f 36a 37c 35b 33d 33g 34d 33g 33e 34d 37f 33c 37d 38e 37a 34b 34d 36a 37e 37d 35d 33c 33b 35b 33a 36f 37g 35c 45b 24b 5b 1f 6f 35g 26b 26a 26d 32a 32b 9g 31a 0d 25b 32e 22a 18b 23f 34b 38f 26d 32a 32b 23e 25h 3e 2e 5f 32b 26e 37d 36a 37e 38c 33g 35d 34a 26b 32e 5b 2d 17b 5e 5e
-96: 34d 37c 37f 33b 38e 38a 37f 33b 38f 38g 36e 35d 38b 35b 34b 37e 33e 35d 37f 37e 37f 36e 33a 37a 37a 36d 33c 33a 35c 34g 35d 33d 38d 36e 34d 36b 33c 34c 35f 36f 36c 36g 35b 35a 33f 35c 36d 36g 35c 35a 37f 36e 36d 34c 34c 34f 34d 33f 36a 35e 35a 34d 35b 33e 37e 35a 33b 34e 38b 44d 29g 25h 0c 6f 33c 26d 26e 35c 26d 26e 35e 9d 5e 8e 21g 18c 18a 32d 26a 35e 38d 26d 26e 26b 11g 17a 17b 8e 23f 35f 38b 37f 33g 34g 36f 36g 36d 23b 21a 8d 5e 8e 32b 32a
-88: 37c 35g 37c 36d 35g 34d 33b 36a 36c 36d 33e 36d 34c 37e 35e 36e 33c 33c 35d 34g 35b 37d 33e 36f 33g 38d 33c 36c 38g 37b 37f 33f 33d 36a 35b 37c 35c 34b 34g 34e 34d 34g 33c 37e 38c 36f 35a 35d 34c 35c 38e 35a 35g 33d 38f 33g 35b 36g 36e 37e 33d 36g 38c 33e 34b 38d 34c 34d 33b 35b 38a 9d 17a 25b 23a 26a 35f 33c 33g 26b 26a 26d 23e 23e 23e 32a 18g 32b 26e 35b 33c 37f 38c 23b 22d 8d 8e 32b 26e 34f 33d 34e 35d 33g 34c 34e 33a 26d 23e 32a 20b 22f 23f 26d
-80: 34a 37g 34c 38g 34g 38d 38f 33g 37b 34f 33c 37g 36f 33a 38c 33f 33d 35e 34d 38f 37c 36a 33a 33c 35c 37c 37e 37d 36g 33g 38f 33g 33d 35f 38f 37f 33b 37e 38c 37e 35c 35c 38c 33g 37f 35d 36c 35e 37a 33g 38d 38e 38d 36d 38a 34d 33b 37d 36g 37b 38e 34d 33g 35a 34e 34e 36f 33f 33d 36a 36g 9b 17e 5f 19b 23f 34a 36g 37c 23b 32d 26a 37a 34c 37e 26d 32a 23f 37b 34d 38g 26b 26a 26d 23e 23e 23e 26e 38c 34c 36g 38d 34d 33a 35c 38d 35e 37a 34b 23b 21e 20a 23f 36d
-72: 38a 37d 38d 35a 35e 35f 36e 34e 34e 36g 37d 33g 36f 38a 35e 37c 37e 38f 35f 35f 34a 33d 35g 35e 36c 38a 34a 34g 38d 38g 38a 37d 34g 37c 35e 37d 36d 34g 36d 33e 37b 34g 37d 36b 37a 33e 34b 35g 34a 38b 37f 33a 35d 34e 38f 37g 34c 37c 35d 37b 37e 38f 35c 34d 38a 36e 34f 35g 33f 33c 35a 9d 25a 9e 23e 26e 33b 34e 37d 26d 23e 26e 35d 37f 35d 38g 26d 26e 34d 34b 37e 26d 26e 35b 38e 38c 34d 33g 38c 35e 38f 37e 33d 36c 37d 34b 34d 36d 38d 26d 23e 32a 23f 35e
-64: 35a 38e 35c 33b 37b 35a 33e 37e 34c 37b 33d 36c 35c 35c 34e 36a 38c 36g 38d 34b 38d 38e 33f 38g 35e 33f 35e 36d 34c 38e 34c 38d 36b 33d 38d 35b 33c 37c 33g 33d 36c 34d 37e 33b 36f 34g 36g 34d 35d 36d 35f 37g 36e 36a 37a 34a 36g 37g 35e 37f 37g 38a 33f 36e 36a 36c 36a 37e 36b 37f 34c 23b 43b 44a 37d 33g 33e 37b 37d 36f 33b 36b 36e 35a 44b 45a 45a 45a 44a 35a 38b 37e 34a 33d 34d 38d 38f 33a 35a 33b 35b 36c 35a 34f 38e 37g 35b 35g 34d 33f 34c 23b 32d 26a
-56: 37d 35a 35a 33e 37b 37c 38e 35b 36g 35b 33a 33f 33f 36g 36a 33b 37f 36e 37e 37c 38c 36b 33b 38a 35b 33f 33g 38a 35g 33d 38f 34a 34b 36a 33b 33a 35e 37g 36d 37b 33d 34b 37e 35c 38b 26b 26a 38f 37c 38b 34c 35e 35b 33a 38d 35e 37d 34b 33b 37g 36b 36c 37f 35e 35e 33d 38c 38a 36a 38g 33a 26d 29e 44e 36g 35a 36d 34c 37d 35c 34e 34f 33g 44b 39e 48g 50e 39b 44e 33b 36e 34e 33c 44b 44a 38g 37e 38d 38f 38b 36f 34f 33f 38d 33d 37a 33b 37b 37a 33g 34d 26d 23e 26e
-48: 35a 33a 37g 33f 34e 35f 35b 33a 33g 33b 34e 38d 36a 38g 35a 35c 34d 34e 34d 33g 33c 37f 33f 37a 36d 34c 38e 33f 38a 35e 35d 35d 35a 33c 37a 37a 36g 37g 37b 38e 35f 35g 37g 34f 37b 23b 32d 26a 34d 35b 36d 36f 38b 35d 34d 35a 36b 36b 35c 36c 35e 36d 26b 26a 34d 35c 37g 37a 36b 37a 33c 33g 34d 37c 33f 35g 38c 37g 38e 34c 33a 34d 35f 44d 45e 39a 48g 45f 44b 45a 45a 45a 45a 39e 39d 44a 37d 37f 35d 36f 38g 38e 38d 35a 35f 35b 36d 36a 33a 33d 37a 36f 35b 34a
-40: 36g 33f 36a 36a 36a 35c 37a 36e 35d 34b 34d 37e 37d 36b 35d 33a 36a 34a 37f 35a 37f 33f 33f 35e 34g 36e 35g 36a 36g 37c 34f 34a 34a 34a 38b 33g 37g 37a 37e 38d 37g 37d 38d 38f 34f 26d 23e 26e 36c 38g 33e 34a 34e 34d 35g 36b 37b 34g 33a 34f 26b 23a 32e 32d 26a 38d 38c 33f 34g 36c 35a 33f 37c 35b 35a 34f 33c 35b 35c 33g 36b 34a 36b 44b 45a 39e 48d 45f 44d 45e 45e 39a 46f 48g 48a 45f 33g 37f 36a 33d 35b 36b 38f 37f 34a 34d 33f 36c 33a 34f 33g 38e 38a 36g
-32: 36e 34b 38g 36g 37c 34e 38a 38e 36a 38b 38d 38g 38g 34g 34g 33f 36g 36c 37a 34f 38g 34b 33f 34b 34f 34e 37g 38b 36e 35g 38a 33d 33g 36d 36a 38c 33b 37b 37g 38a 33d 33c 37c 38g 36b 35d 33f 38d 33d 35a 34g 38b 34b 38f 35b 26b 23a 23a 23a 23a 32e 21c 8b 11a 26e 34f 37f 36e 33d 38g 37e 33c 36c 33b 34d 34e 33e 34b 36d 44b 45a 44a 44b 39e 39b 39a 50b 39d 44a 44b 45a 39e 50e 48b 39b 44e 35f 34g 34c 37a 34c 35d 37e 37g 37c 34f 34e 37e 36d 38b 33c 34a 35d 37f
-24: 36e 38g 37b 38g 36g 35b 37g 37c 35a 35f 37f 34a 35f 34a 35d 33b 35g 34g 35a 34a 36d 38f 37g 33d 37d 35g 33a 37d 34g 35d 36b 36c 36a 38b 37a 36d 36c 36f 33a 34f 34a 34b 35g 36g 34e 35g 38f 36f 33c 33d 36f 26b 23a 23a 23a 32e 22c 20d 20a 20f 18c 20g 8d 9h 26b 26a 33e 36g 33d 33d 36g 36b 36a 33d 34a 35g 38f 35g 35e 45b 48e 39d 39e 39b 44e 44d 39a 48g 39d 39e 46d 46c 48f 50b 45f 37c 37e 36a 34c 38d 37f 38a 36f 34c 36a 37f 37g 36e 35b 33b 35g 34e 35a 37b
-16: 37e 35c 35c 37e 34e 33b 37c 33c 36d 34b 36b 33g 34a 35f 37d 33b 38c 34c 36a 33b 35b 34a 35d 37b 35c 37e 38b 38a 37a 33b 35c 36d 37d 36f 37a 33a 35f 34f 33e 36d 36c 36e 37f 36e 34b 35d 35e 33b 35a 35g 36e 23b 21b 20b 21b 19e 20g 20f 19a 18f 32b 32a 21a 32d 32e 32d 26a 36c 36b 38b 33g 33d 37d 34e 33a 35g 35f 37d 35c 45b 46c 49e 49g 39d 45a 45a 39e 47g 50c 39b 39a 48b 49e 49b 39d 44a 33f 36a 35e 35b 36a 35b 36a 33g 34g 38b 35g 33f 35c 37a 35e 36c 34c 35d
-8: 37f 33b 33a 35d 38b 33g 34b 34g 35a 34f 36e 36c 36a 38b 35b 35a 37f 35g 33b 38f 37g 34f 33b 36b 34f 38d 35c 33f 35b 35a 35c 38b 34f 37a 36e 35c 34e 36e 35c 34d 35f 35b 38g 35d 33c 37d 33c 35f 37g 37a 37a 26d 23e 23e 23e 23e 23e 23e 32a 19g 32d 32e 19d 21a 18g 21a 23f 33b 36f 37c 35a 37a 34d 35e 34e 37c 34d 37g 38c 45b 39b 45e 39a 50a 47d 48a 46e 47f 50g 45f 44d 45e 45e 39a 48f 39d 44a 37c 36b 36f 33f 33a 37f 33d 36d 33c 38f 35a 35f 36g 37b 33b 33a 34g
0: 36a 34e 34a 34d 36f 36a 34c 35f 38a 35g 38e 36e 34e 33c 37d 34d 35c 35g 37b 36d 35e 38b 36g 36c 38d 34d 35f 36g 33c 34f 37g 37c 35g 36b 36d 36g 33c 33g 34c 33c 35f 34a 35e 37e 38g 33f 37f 34d 34e 33g 37a 35d 38f 35g 35g 36g 36a 37e 23b 19d 22c 21e 18f 18d 19d 20e 23f 38g 38g 33c 37b 35b 34g 33f 37f 36c 37f 44b 44a 45b 39d 45a 39e 46d 48a 47a 49b 50d 47d 45f 35a 36a 37c 44d 45e 45e 44e 37g 38a 34a 33b 37d 38f 33b 35g 34d 34b 38c 38g 35c 35a 34a 36d 33f
8: 36g 35e 36f 33c 35e 35g 38d 34c 38f 37d 34g 34b 35f 34b 34d 34e 38g 38f 35e 35f 37d 36g 36e 34g 33g 35d 34b 36g 33f 33a 36c 38g 35f 38e 38g 37d 34g 36b 33e 36a 34g 36a 36b 37f 36b 34a 37g 33a 36f 37d 33b 35a 34f 34g 35f 35g 38g 35b 23b 22a 32b 23e 32a 19g 19d 22g 23f 34b 35d 35b 33f 35a 38g 33c 38e 38d 38c 45b 39d 39e 47c 46f 46b 49f 47a 50e 49e 49f 48f 45f 37a 35d 36d 37b 37d 34g 36e 38f 34g 33c 36d 37d 38d 38d 33e 33a 36f 35a 37c 35d 37a 35e 38a 33c
16: 37f 34g 38a 37d 38e 33b 36a 36e 37d 33a 35f 34a 36c 36b 35e 34b 35b 34f 36e 35f 33c 37e 34d 34f 35f 35c 37e 38g 34f 35g 35g 37g 34f 37b 38c 33f 38f 36a 37e 37g 36b 36d 36f 35g 38e 37g 37f 34e 37e 35g 35d 34b 35g 36d 37a 34f 33c 34g 26d 23e 26e 37g 23b 18a 32b 23e 26e 36a 38g 34e 34b 34b 33c 33a 37e 35e 37b 44d 39a 50c 49b 48e 46e 47f 50f 48c 46g 48f 46c 39d 44a 36a 36f 38e 38e 37g 33d 35a 33f 33f 35e 37a 38b 37g 34f 35f 33d 36d 33c 36b 38a 35f 37a 33b
24: 38g 34d 33a 36f 33e 37c 36g 34c 34g 38f 38a 33c 37d 38c 33d 37c 34f 34f 35a 35c 38d 35g 37d 34b 38e 37f 34f 35a 35g 33c 36c 35a 35b 34e 33f 35b 33e 38d 38b 34a 38b 35a 37f 37a 36e 38c 33e 33g 37b 34c 36a 34c 33c 37c 33e 36f 36g 36d 33g 38b 36g 37d 26d 23e 26e 37e 33c 37e 35g 37e 36g 36d 37d 38d 38c 33d 34c 34a 44d 39a 48g 49g 49d 49e 48c 48a 47a 50f 47f 39b 44e 35b 35a 38c 38b 38c 36c 33a 37c 34d 34c 33a 34c 35e 35a 36c 33g 36d 37a 38f 38a 34b 36f 38d
32: 33b 38c 35d 35e 33b 38b 33e 36b 34g 34e 33a 35c 36a 36a 34b 35b 37e 37b 34b 33a 38b 37b 38g 37g 35e 37d 37f 34g 37d 35b 35c 37g 37f 36c 33a 35a 35c 36g 36e 33g 34c 36e 37f 34c 33c 37g 34a 37f 36g 35d 35c 33e 34e 35a 36e 35g 36c 34g 34g 36f 37a 38b 35g 35f 33c 37c 33d 35a 37d 33b 35e 34d 34b 34a 33g 34e 38f 36g 35c 45b 50b 48a 49b 49c 46e 48g 47f 50e 48g 45f 33f 33a 34f 36e 36b 37b 36e 37d 36a 37a 38f 36a 36e 35d 37f 38g 38d 38b 34f 37a 34a 35c 35c 38g
40: 34e 38e 37g 33a 36d 38d 33c 36c 35b 36g 35a 33e 35c 36c 38g 34a 35e 33b 34c 37b 34c 36g 36e 38g 36d 37b 36d 38b 35d 36b 33b 33a 37a 33e 35a 35c 34g 37d 37g 35g 35b 34e 37f 37b 33c 37e 33a 36f 37e 36e 38a 33c 37b 38b 36e 38c 34c 36d 34g 34f 36c 36g 36a 37a 36g 34g 37e 35c 34d 37g 33e 36d 35g 36g 38e 36e 35f 36b 37d 45b 50b 48d 46b 50g 46d 48a 48d 46b 47c 39d 44a 35c 38g 38f 36d 38a 33c 34b 38g 37g 36c 34f 35g 35a 35d 33d 36f 36d 36f 33g 38g 34e 34a 36e
48: 35e 38g 36f 35b 37f 38f 36d 37a 35e 35d 35g 37b 38a 33c 36b 33e 34g 33c 33g 38f 35e 37g 33e 34e 36d 35a 36e 38f 38b 34d 34d 35g 35b 36c 36e 37a 36g 33b 34d 34e 38e 37e 36e 34d 36a 34e 36b 38d 36c 34a 34b 37a 34d 35f 38g 33b 38d 38d 33f 34g 34a 38f 37b 38a 37a 33c 36d 36g 34g 35d 35d 37f 34f 38c 33g 35g 34b 33g 44b 39e 49f 50f 49b 49a 50b 50f 47f 46f 46d 50c 45f 38f 37c 37e 37f 33f 33e 37d 34g 35d 35e 36a 38f 38d 36d 38d 37c 34a 35a 38f 36f 33b 33e 37a
56: 38g 33b 37a 37a 35c 35f 33b 36g 33b 35d 33c 35f 33d 36b 34c 35f 36d 33e 34g 37e 34a 38b 37f 33g 33c 38a 34f 35d 36f 38f 33c 35c 38b 35b 34f 35c 36d 36f 37a 36a 34f 34a 36a 34g 37b 35d 36b 34g 35g 35f 35b 33e 37d 33c 34d 35a 33e 36e 34d 38c 38a 38e 35a 38c 38c 35a 33b 38a 36e 37c 38b 35f 35a 36c 36g 37g 38d 37f 44d 45e 39a 48f 47f 48g 46f 48b 47b 46b 49d 46g 45f 36b 34g 37a 36g 35e 36f 38c 33a 33b 35d 33a 38f 34b 37c 35c 34g 33e 38c 34d 35c 34f 33e 35d
64: 35g 33a 38c 34b 36g 37e 36b 35e 38c 38b 38a 34d 34f 38d 37g 34c 33c 36f 37a 36b 36d 35c 36c 34f 37e 34d 34d 35f 35c 34b 37c 38g 35f 35b 37a 33b 35e 36g 35e 36d 37g 35g 36g 33g 37f 35b 35c 37f 35e 33f 36e 33g 38b 38d 12b 6a 12a 37f 37b 35g 34d 35b 33c 34c 37g 35a 37d 34d 37a 33f 36a 34c 37g 36c 36f 38g 35e 34g 34a 37a 44d 39a 47f 48f 47a 39b 39a 50b 47b 47d 45f 33b 38b 38f 36d 34g 34a 34d 36e 33b 35c 33f 38e 37f 36e 37b 37g 34f 37f 33a 35c 36f 37c 34e
72: 35b 33b 34b 37b 35f 35g 33c 38b 37d 34f 34e 38g 33g 38a 36d 34c 34b 37b 35b 33g 33f 38e 34f 34f 36d 34f 33e 35f 34a 35b 37d 34d 33b 36c 38a 37g 36g 37e 37a 36d 34d 37d 37e 35c 37c 34d 35g 35f 33a 37f 37g 33g 35f 12b 31e 1d 6f 33c 36d 38a 37e 36f 34f 33c 36b 33f 34d 38a 37d 37e 36e 35f 38c 35e 33b 35f 38d 35e 36d 33a 35f 44d 39a 39b 45e 44e 44d 45e 45e 45e 44e 36d 34b 34c 35b 38a 33b 35g 34a 34d 35c 35c 44b 44a 34a 33g 33g 34a 38d 36f 33b 37f 33d 33b
80: 37d 35a 33f 38d 38f 38f 33d 38d 33c 33c 34e 36d 38d 35b 33g 37c 37c 36a 36e 36g 38e 35a 36f 34d 33c 35g 33g 33f 38c 38f 34e 36c 33g 34c 35e 37d 37b 36e 38b 37a 33f 34f 35a 35f 37b 38c 36f 38b 36c 37g 35f 12b 6a 31e 2b 31b 12e 33e 37e 36e 33b 33c 37c 33e 35a 37a 36b 34c 38c 33f 36e 33d 34e 34g 33c 34f 38b 37g 38f 33d 38e 35c 44d 44e 34a 36b 37f 38f 38f 38f 35g 33e 36e 33e 33c 36c 34d 33a 12b 12a 35f 35g 45b 45f 35f 35c 37g 36f 38d 35a 34e 36c 38a 37c
88: 37d 34g 37e 33e 36b 35e 38f 33b 35g 33e 35e 26b 23a 26a 38b 34d 33c 36c 37e 33g 33a 34c 36c 38f 34b 34c 33b 33g 37a 37b 38d 36f 34g 35e 38d 33a 37e 36e 34d 35f 34g 36g 34g 35d 37g 34d 36f 36f 36g 34a 12b 31e 0f 1c 2e 6f 35c 33f 34b 34c 33f 37e 36c 38b 38b 38d 33f 34c 35b 37e 36e 36b 37b 33f 37a 33a 37a 33g 34a 34c 34b 33c 38e 34a 33c 34f 36a 36e 33f 36d 36e 37a 33a 34b 34c 38a 33a 37a 6b 6f 44b 45a 39e 45f 26b 29a 44a 36a 37b 35b 38e 35d 38g 37g
96: 37a 36b 38d 36c 37d 33d 35f 33c 33e 26b 23a 32e 19e 32d 23a 26a 35c 34a 36c 35a 35c 33b 36c 35b 33a 33a 33e 33g 35f 34c 36c 33g 38a 36d 38b 36b 33f 34f 33f 35b 38d 33f 33e 34e 38f 33f 36c 38e 35a 35c 12d 6e 6e 31a 3b 31d 6a 12a 33b 36f 36g 12b 12a 38b 33d 34b 34f 33a 38b 38c 38b 12b 12a 33g 36f 12b 12a 33b 35c 34c 34c 36b 37b 35f 35c 37a 36c 38d 34d 38c 38e 37a 38e 35a 34a 12b 6a 12a 6b 31d 13f 39b 45e 44e 26d 27h 45f 36d 33c 34a 35c 37d 33g 33d
104: 36a 36a 33f 34f 34e 34f 36f 34g 33b 23b 19f 18c 21d 22d 20e 32d 23a 26a 35d 34g 35c 36b 35e 37e 33b 34e 34f 34b 34g 34e 33e 35b 33a 37a 36f 36d 37e 33c 34e 35a 34c 38f 34a 33e 36c 37f 37d 34b 38g 33f 35a 36c 35e 6b 1f 1e 31b 12e 33f 37e 35b 6b 31d 6a 12a 38d 33e 36c 34a 38a 34b 6b 31d 6a 12a 6b 31d 12a 33c 36b 34c 38b 33b 34b 33f 33c 35f 33f 37e 33c 34c 34a 36a 35g 37f 12d 6e 12e 15d 40a 40d 15f 44b 44a 37e 45b 39d 44a 35b 33a 34d 38a 38a 38c
112: 36f 35c 35a 34c 33g 34f 38e 37g 33b 23b 18f 32b 32a 21d 21a 18b 18g 23f 35g 34a 34g 35d 35c 37d 33d 36e 36g 35c 35c 38d 38c 33f 36g 38a 37d 34b 38a 36g 37a 38d 33g 37g 34c 38a 33f 35c 34b 38e 36g 12b 6a 12a 36d 6b 2e 3e 31d 6a 6a 12a 35b 15d 40a 40b 13e 44a 38a 37d 34e 38d 12b 31e 3b 2g 31d 31e 1f 6f 33b 35g 33e 33c 38e 38f 34f 36a 26b 23a 23a 26a 38c 34a 36c 12b 6a 6a 6a 6a 42g 40e 31b 12e 44d 44e 44b 39e 30b 29f 35e 35f 33c 35b 38a 34d
120: 37a 34d 37d 36b 37a 35d 35e 37a 33e 26d 23e 26e 26d 32a 18f 21b 19f 32d 26a 33e 36d 34e 37e 37b 34c 35d 33b 36b 34g 33g 38d 38b 35f 33f 35g 36g 36g 33e 37e 38a 33b 35e 33g 36c 44b 44a 34c 38f 33d 15d 7e 13e 45a 42f 2a 2g 4g 3c 40b 13e 44a 45b 16d 16e 47b 39d 15c 6a 6a 6a 31e 2c 2d 4f 3c 1f 31b 12e 36g 36g 35c 35e 26b 26a 34e 26b 32e 22b 19e 32d 23a 9c 6a 31e 31b 6e 31a 31b 42c 7e 13e 44a 35e 37c 45b 49d 27d 26e 37c 38b 34b 34b 33f 35d
128: 35a 35e 37c 35g 34g 36f 35d 36c 37g 37c 38f 37f 38d 26d 23e 23e 32a 32b 26e 33b 35a 35g 37b 36d 35g 34g 37f 33f 36f 34g 38g 38e 37f 34d 33g 37a 37b 37a 34f 26b 26a 33f 35d 37e 44d 44e 35e 44b 45a 39e 50f 39b 13c 40e 0b 4e 40b 40a 7f 48d 39d 39e 48a 48d 47d 46f 16d 7e 7e 42a 6e 6e 6e 31a 3f 2a 6f 35g 37f 34g 36a 12b 25g 25e 6a 25g 5a 8a 19b 20b 18a 5b 31b 6e 12e 37g 12d 12e 44d 39a 47f 45f 37g 44b 39e 49f 45f 36d 33c 37b 33e 33f 34b 36c
136: 35c 38e 36c 33e 38g 35f 34c 35d 34a 35a 36d 34b 34c 38b 33g 33b 26d 26e 34g 34b 36a 33f 38f 34c 37b 35g 34e 38c 34a 38d 34c 34c 38c 38c 34c 38f 35b 34d 34f 23b 23f 35g 37a 36a 34g 44b 45a 39e 39b 45e 45e 44e 12d 31a 2d 31b 15e 42h 42d 45e 39a 46f 46b - - 46g 50c 39b 45e 44e 37b 34g 36d 6b 31b 31a 31d 6a 6a 6a 6a 31e 17b 5e 5e 5e 5e 8e 18a 18g 22d 8d 9h 37b 37a 36f 37a 34g 35c 45b 50a 39d 44a 45b 50a 39b 44e 36d 36c 33g 38a 37d 35c 35g
144: 36f 34b 37g 38d 36e 36a 38e 38c 36g 37b 35e 34a 36g 33b 37g 36g 37c 34f 37e 34b 34b 37c 37c 38a 35b 36f 33c 36e 37b 36c 36c 34a 35a 12b 6a 12a 12b 6a 6a 11f 32d 26a 33e 35e 37b 45b 49g 39b 44e 33d 38e 35a 34b 6b 2d 6f 38c 12d 12e 38c 45b 49c 50c - - 47g 39b 44e 36a 37g 38b 36d 12b 31e 6f 12d 6e 6e 25c 5e 5e 5e 8e 19b 19c 41b 41a 21a 18g 22c 32b 23e 26e 38d 38c 34g 38a 37g 33f 44d 45e 45e 44e 44d 45e 44e 36f 36f 33b 33e 36e 34g 36c 35e
152: 35a 37a 33g 33g 34a 35f 38d 37e 37g 36a 38a 34a 37b 34e 35e 36d 36b 34f 34g 34d 33c 36b 35g 34g 37c 38d 38d 34g 38f 36c 35f 38c 34a 6b 0e 31d 31e 0d 31b 11h 32b 26e 33g 33b 26b 43g 30a 39d 44a 37e 34a 12b 12a 6b 4c 31d 6a 6a 12a 34e 44d 13c 7a 16a 50a 50d 45f 35b 37a 33f 37e 36e 6b 1c 6f 36e 36g 38g 26d 32a 19b 18e 41b 24e 24e 30e 24b 22g 21a 19e 23f 38c 36c 36f 34f 34c 37d 36c 38g 37g 37b 36a 35b 37b 33e 37e 37a 37e 33b 33f 38e 34g 38d 35b
160: 35e 33f 34a 37e 33e 38g 34g 38c 34d 37f 36c 37g 35d 37f 34b 34a 36a 38b 37b 36b 38a 34c 36a 34d 36f 34f 34g 38e 35d 38g 38f 34d 37e 12d 31a 31b 31a 0a 25b 32e 32d 23a 23a 23a 32e 19f 24f 47a 39d 45a 44a 6b 31d 31e 4d 3g 31b 31a 31d 12a 38f 12d 6e 15e 45e 39a 39d 15c 12a 34f 36a 36g 12d 6e 12e 37d 35e 36f 34f 23b 22f 41b 30e 49d 49f 49c 30d 24e 41a 21f 23f 35d 35g 35c 36b 36e 35a 37d 35f 35d 37c 38g 34d 33b 36d 38e 33a 37f 37c 34e 38e 33e 35e 38e
168: 38b 36b 34d 35d 33e 37f 34b 38b 33f 36a 36f 33d 35e 33a 34b 36f 34f 44b 45a 44a 37b 33c 34g 33c 33e 34b 35b 37c 36a 38b 35b 37a 37a 36f 12d 12e 6b 0a 17d 5a 5a 14a 24e 41a 41b 24e 30e 50d 49a 47d 39d 42f 2e 31b 31a 2g 31d 31e 31b 12e 37d 35b 38g 12b 6a 42g 7a 40e 31d 12a 38a 33b 37f 34e 33g 35c 36c 37d 35g 23b 22a 24f 50a 50f 49g 46f 48f 49e 24b 32b 26e 38a 38c 35c 37e 35d 33g 35e 33d 34a 36e 34e 33g 33d 34c 36e 35e 34e 35g 34b 33e 36e 36c 38f
176: 36a 35e 35d 36g 38c 34c 36f 37c 37c 37a 34b 33d 37e 36g 33a 37e 44b 39e 39b 44e 44b 45a 44a 33a 35a 35b 33d 34f 34e 35d 36e 35e 12b 6a 6a 6a 31e 0d 3c 3c 1d 7f 50g 30d 30e 48f 49b 49e 46g 48a 47e 7b 3a 31d 31e 4b 0d 0c 31d 12a 37b 35f 35f 6b 31b 31a 3b 40b 40a 6f 33c 35f 36d 37f 38d 38f 34b 34c 35g 26d 32a 41d 30a 47b 47e 48e 48e 48d 30d 27e 45a 45a 44a 34c 38f 34f 33d 37d 35d 33g 38c 36b 34e 36b 36e 36e 33a 35e 33g 36d 35a 34b 35b 36a
184: 36c 35b 37b 34d 38e 35a 33a 35d 33a 36a 36g 37d 38d 37d 35c 44b 39e 39b 44e 44b 39e 46a 39d 44a 33g 36d 36e 34c 33f 38a 35a 12b 31e 40b 7e 40a 0c 1c 17b 5e 5e 10h 39b 45e 45e 45e 39a 39b - - 16b 40e 2c 2d 1f 0c 3c 2g 31b 12e 33f 34f 36e 12d 12e 12d 31a 40d 40e 6f 36c 36b 37a 38c 35e 38a 36b 36f 12b 6a 11f 22d 24f 50c 46f 46a 47a 49d 46f 47d 48d 50f 45f 33e 34f 34e 34c 36a 38f 44b 44a 36f 35b 37g 35b 37f 38a 37f 38b 33a 33b 38a 36d 33c
192: 35a 37f 34c 34d 37a 35f 36e 38c 33b 33a 33b 33a 33f 34a 44b 39e 39b 44e 44b 39e 47a 49c 48f 45f 33f 33b 35b 12b 6a 6a 15a 42f 40b 16e 49a 7b 3d 3d 5f 32b 23e 29e 44e 34d 34g 34a 45b 39d - - 7b 2e 3d 31b 31a 3e 2g 31b 12e 33c 38b 36g 35c 35d 36f 36c 12d 31a 31b 12e 38c 34b 36c 38f 38c 34a 33g 33d 6b 3d 25d 23e 29e 39a 49g 47c 48c 30b 30a 50b 50f 16b 42e 12a 44b 45a 44a 35b 34b 45b 39d 44a 38d 33d 34e 36b 37e 35b 36a 37b 35f 35g 38c 34f
200: 38c 38e 37d 36c 36d 36c 38f 38e 36b 36a 34b 34d 38c 33c 44d 45e 44e 36f 45b 47b 46e 47e 48f 45f 36f 36a 12b 31e 40b 7e 16e 16d 16e 50e 46g 16d 28c 17a 25d 26e 34f 37a 35c 36c 34c 12b 42g 16a 47g 46g 7b 31b 6e 12e 6b 2a 40b 13e 44a 35e 33g 37c 33d 38f 33b 37d 36a 6b 6f 38e 34e 38e 33b 34f 34b 38d 33g 12b 31e 3g 31d 12a 36e 44d 27c 24a 24a 41e 14b 7a 16a 10d 17a 42b 39e 49f 39d 45a 45a 39e 49e 39d 45a 44a 36d 33d 36d 34e 34f 38c 34d 33e 34d 35e
208: 35b 38c 33f 36d 35b 34f 37a 38g 38e 34c 36f 36a 33d 38b 34f 33c 38a 44b 39e 50e 50d 16b 7a 15f 34e 37b 12d 42c 16e 48c 50g 48a 39b 45e 45e 45e 43h 8d 9h 33a 37d 34d 37a 34a 35c 6b 31b 15e 45e 45e 15g 12e 38a 35c 12d 31a 7f 48a 39d 44a 36d 36e 34g 34f 37f 36d 34e 6b 42b 44a 35f 36c 37d 35f 35c 34b 36f 6b 31b 6e 31a 31d 12a 35d 26d 23e 32a 21d 8d 17a 28b 41e 8d 10h 49b 46g 48f 46a 48d 49c 49a 48g 46e 39d 44a 34a 35c 37b 38a 34f 33b 38g 34f 34e
216: 34e 36a 38a 38a 34a 38a 35g 38b 38e 38a 38d 44b 44a 35f 37f 37e 44b 39e 50b 48g 16b 40e 40b 13e 45a 44a 38e 44d 39a 39b 45e 45e 44e 44b 44a 36g 23b 20d 23f 33f 33c 33g 34g 35c 12b 31e 6f 33g 34g 34g 38c 38f 37e 12b 6a 31e 7f 46a 49f 45f 33a 35c 35a 34d 36e 37g 38e 12d 13h 45f 35a 35f 34f 37a 12b 6a 6a 31e 6f 38e 6b 0g 6f 36d 36a 37g 9b 8a 21f 14d 14h 20b 8b 28e 16a 48a 47c 48a 49g 47c 47b 39b 39a 39b 44e 35f 35e 36e 34e 36c 36f 35a 36g 34a
224: 33e 38b 33f 37a 38b 34b 38e 37g 36e 36c 36d 44d 44e 35c 34d 44b 39e 46e 50b 46d 13d 31a 42d 45e 39a 39d 45a 15c 13f 45f 36d 35d 36b 44d 44e 38d 23b 32b 26e 35a 37b 38c 33c 35g 12d 31a 6f 38e 37b 38e 35g 34c 12b 31e 3f 1a 40d 16a 39b 44e 38e 36d 33e 33c 35c 38f 38a 35c 45b 45f 36a 33f 36c 36a 6b 4e 31b 6e 12e 37d 6b 4d 31d 6a 6a 9a 11g 8e 20a 41d 41e 8b 17e 2d 7f 46b 49e 49c 39b 39a 49f 45f 44d 44e 38c 37g 33g 33d 33c 38c 33b 38f 33a 36a
232: 37d 35g 35g 37e 37b 35e 36e 33f 36c 38a 36d 36g 36e 35a 44b 39e 50g 50a 48g 47a 45f 12d 12e 37b 44d 45e 45e 42h 40d 15f 36a 38f 33d 34d 12b 6a 25g 25e 9a 26a 37b 33g 33c 33c 36g 6b 6f 35e 37g 33e 34g 35d 12d 31a 0g 2a 2e 40d 15f 38d 34f 36c 33c 33d 33d 33d 35d 44b 39e 39d 44a 36c 36e 12b 31e 31b 12e 37g 36d 38c 15d 42a 42c 40a 17b 8e 20g 18f 22a 20a 21a 5b 4e 0g 7f 49e 39b 45e 44e 44d 45e 44e 36e 38f 37g 33g 35e 36g 37d 37b 35a 35f 37a 35c
240: 35g 34d 33c 33e 35b 35e 36c 37f 36b 35b 35e 36d 37e 37d 44d 45e 45e 39a 48c 50c 45f 34e 12b 12a 34c 34a 33g 12d 6e 12e 12b 12a 12b 12a 12d 6e 6e 25c 8e 23f 34c 38g 38f 35f 38e 6b 6f 36e 37d 36d 35a 38c 35f 6b 31b 6e 31a 3g 31d 12a 37g 33f 36c 34g 33a 35f 44b 39e 46a 47a 39d 15c 6a 31e 31b 12e 34e 33f 38g 38b 45b 39d 39e 10d 8e 21a 20b 22b 19g 19e 18b 5b 4g 2a 42d 45e 44e 38f 34f 34d 35g 33f 35b 37a 34c 33a 35a 37e 33d 34d 37c 33a 36e 38c
248: 38b 36b 36g 35b 33f 34a 37a 35e 33b 33c 38c 33a 37f 35g 38a 35c 36a 44d 45e 45e 44e 34b 6b 31d 12a 37c 38a 12b 6a 6a 31e 31d 31e 6f 36c 12b 9a 32e 32b 26e 36f 35e 36e 35a 33g 6b 31d 12a 37f 35d 33a 33g 35a 6b 31d 6a 31e 1f 2a 31d 12a 37d 38e 36a 35c 37c 45b 46e 47b 46g 16b 40e 31b 6e 12e 36a 35g 35c 35f 44b 39e 39b 39a 24b 21a 20b 19a 18b 20b 19f 8b 17e 2c 4b 6f 36a 36g 37c 35d 38d 36d 37b 38a 38d 35a 37b 33f 35c 37f 38b 38g 37d 37d 38a
256: 38c 36a 34g 33e 34c 38e 37b 35a 35f 33a 36e 36g 35f 38a 33e 34d 35c 34c 35a 38e 33d 37f 12d 31a 6f 33a 12b 31e 2g 1e 2f 3a 3f 6f 12b 31e 17d 5a 9f 38c 34e 38e 34e 36b 36e 6b 1d 6f 38f 34d 35g 37f 33b 6b 1b 31b 31a 4c 2d 31b 12e 34b 38g 34c 33e 37b 45b 47e 49d 49f 16d 42a 12e 33e 37g 34e 36g 36c 35e 45b 46f 39d 39e 24b 21e 21c 19g 19d 18a 8b 17e 2a 31b 6e 12e 33f 36g 37a 36d 35b 33c 33g 38d 34e 36a 37f 34e 35c 35g 36g 37c 38a 34c 33d
264: 34f 33g 34e 37b 37c 36c 35b 34c 35g 35e 38a 36b 38a 33g 36f 34g 36c 34g 35g 38b 35d 34g 38c 6b 6f 37a 6b 4c 3a 0a 4d 31b 31a 31d 31e 2d 1b 0c 6f 36b 37a 38a 36d 38e 38g 12d 31a 31d 12a 33e 37a 34e 12b 31e 1d 31d 31e 0g 31b 12e 33e 35e 37g 34e 44b 45a 39e 49c - - 50b 45f 38f 36d 34b 38f 37c 35b 33g 45b 48c 50f 50g 30d 24e 41a 19a 41b 24e 28h 0d 31b 12e 36e 34b 36a 33a 37f 38e 34f 38d 35g 33g 36b 35d 37f 37f 35a 33g 37d 37d 34g 34a 38c
272: 34a 33g 33a 35d 36a 34g 34d 35c 37d 38e 34b 35c 38b 36a 36f 34d 37b 37b 34f 33d 34g 36e 36f 6b 31d 12a 6b 2d 1e 1e 0b 31d 31e 2b 31b 31a 1c 4f 6f 33f 33d 35b 33b 34b 36c 34f 12d 31a 31d 12a 36e 12b 31e 31b 42c 40a 4d 3a 6f 35g 36d 33c 33c 44b 39e 49c 49d 48d - - 49g 45f 36a 35e 33a 37g 35c 37c 36a 44d 39a 47c 48g 49e 47e 30d 24e 30e 50a 7b 2a 6f 38b 33g 35c 35e 35d 36d 37c 36f 33e 34a 37a 38d 36a 36f 35g 36a 36g 34c 37g 37e 36c 37d
280: 38g 33c 37d 37e 35b 33f 35a 36d 38a 35d 35c 35d 36d 35f 33c 33g 33g 33a 38f 33c 36f 35b 38d 12d 31a 6f 6b 4a 1d 4b 4b 3e 0g 3c 31d 31e 31b 31a 25b 26a 38g 35f 38f 34a 33e 37e 37c 6b 3e 6f 35a 12d 31a 31d 13f 16d 40a 31b 12e 35b 35e 44b 45a 39e 39b 45e 45e 45e 45e 39a 39b 44e 33g 33b 35d 34d 34b 38c 35d 34c 44d 39a 46a 47a 49b 49b 49g 46c 16b 40e 1b 6f 37d 33c 38d 35d 36c 33e 35d 35d 36c 33d 38g 34f 35c 35d 34c 35a 35f 34g 36a 36f 37c 33b
288: 36g 35d 35d 37b 33g 34g 37e 38c 36g 35b 37b 33e 36c 34d 38g 37a 33f 38a 38d 34g 34b 36e 37e 35f 6b 31d 31e 3b 4b 1f 1g 1f 1a 3e 2f 1g 31d 31e 5f 23f 35c 33d 33c 38a 33a 35b 38f 12d 31a 31d 12a 37e 6b 1c 40d 16a 13d 12e 38g 44b 45a 39e 47d 39b 44e 38d 34a 44b 44a 44d 44e 37b 34g 33a 36c 35b 34d 36g 34a 36a 35d 44d 39a 47e 49b 50g 16b 16a 7b 31b 31a 6f 33e 36b 33a 34d 38e 35d 36d 36b 35b 35g 37b 37b 37e 36a 35g 33f 36f 35e 38a 34e 38e 35f
296: 34a 36d 36g 35b 37a 33a 37a 38c 38d 34c 33b 38b 34a 37c 33c 33b 34g 37e 33d 38d 33b 35b 35b 36f 12d 31a 3c 0a 3a 0b 1e 0b 31b 31a 0d 3c 1a 2b 5f 23f 37c 33a 35f 37f 36g 36c 35b 36d 12d 31a 42b 45a 13g 7e 7e 16e 39d 44a 44b 39e 47g 39b 45e 44e 36g 33e 34c 44d 44e 35d 38a 36d 37d 35e 37c 34d 34c 36b 33f 33f 34c 33g 44d 39a 47e 48f 16d 16e 7b 31d 31e 6f 37g 34d 36f 35d 36g 26b 23a 23a 23a 26a 37a 36a 33f 37a 33g 37g 34a 37c 35f 34c 36a 37b
304: 37f 33a 38a 34g 37e 34c 36a 35d 35a 34f 37e 36a 34b 34a 37d 33a 33f 36g 38d 37c 35e 37f 38f 36g 37d 6b 1f 1e 3c 31b 6e 6e 12e 6b 4f 2c 2b 3e 25d 26e 37b 34f 35d 33f 36e 33e 36b 37b 37d 6b 7f 50f 39b 39a 46b 47a 48f 39d 39e 39b 45e 44e 37f 34b 38e 33d 38c 37f 37e 33e 37d 34a 37a 38e 38d 36a 34e 35f 36c 36e 35a 35b 38e 44d 45e 39a 50b 50f 16d 40a 31b 12e 34b 38d 35b 38c 26b 32e 19g 8b 5a 9f 34a 37c 35e 34c 36d 38c 35d 34e 38c 38g 34b 37f
312: 36g 36a 35e 34g 34d 34a 38b 34a 37c 37e 35a 38f 33c 38c 36g 34c 35d 36d 34g 33d 36a 38g 34d 38b 35e 12d 6e 31a 2f 31d 12a 35d 12b 31e 31b 31a 2d 31b 12e 12b 6a 12a 35g 34d 37a 33b 34c 12b 12a 6b 7f 49a 13b - - 39a 48e 16b 13a 44e 34b 33b 33d 37c 38a 36a 35c 38f 35g 33a 36c 35d 35b 38b 38a 36f 35f 36d 38c 33a 35g 35c 35b 36c 33e 44d 45e 45e 39a 13d 12e 36b 33g 36f 36d 35g 26d 23e 23e 9g 6e 12e 34g 34c 36d 34b 33d 34c 35d 35c 33b 33e 37d 37g
320: 36f 37d 35f 37g 38g 35f 36b 38g 37f 35b 38f 38b 35c 36a 38f 34c 38f 34b 37d 35f 33f 36d 36d 35e 12b 6a 6a 31e 3a 0c 31d 6a 31e 3f 31d 31e 3e 6f 37b 12d 31a 6f 33d 38c 38c 12b 6a 31e 31d 31e 7f 50g 16d - - 39e 39b 42h 31d 12a 33c 12b 12a 12b 6a 12a 34g 38a 33f 36c 33d 37b 34b 37e 36b 12b 6a 6a 12a 33c 38b 37d 37b 36c 36b 35e 36e 33g 44d 44e 38b 38b 33g 36a 36c 35b 35b 34c 38d 37a 36c 33d 34c 33b 35a 33b 35f 33a 35b 33e 33c 34b 36e 34e
328: 33c 33c 33c 36c 33e 37a 38a 38a 35b 38a 36b 36c 34b 34a 35c 37b 36d 37d 35g 34f 37c 34g 36f 12b 31e 31b 31a 3b 0e 4f 3b 31b 31a 2f 3c 1e 0a 31d 6a 6a 31e 31d 6a 6a 6a 31e 31b 6e 31a 2a 42d 39a 48e 48b 48g 39b 44e 12d 31a 31d 6a 31e 31d 31e 1g 6f 36d 33g 35a 12b 6a 12a 35e 34g 35c 6b 0a 0a 31d 12a 34c 12b 12a 33f 34b 33e 36e 33e 33b 38g 37g 33b 38b 35d 34e 37d 38b 33a 34d 34d 38f 37e 35d 35g 34a 33d 38e 36f 38a 38c 36g 38g 37g 34f
336: 38e 34b 36g 34c 33b 34e 38b 37b 35b 37d 34g 35g 35e 35d 35b 36e 35b 37f 34f 36c 35g 36a 37g 6b 3b 6f 6b 1f 1b 1b 2c 31d 31e 3c 3e 4d 4d 31b 6e 31a 2c 1d 31b 6e 31a 31b 12e 37c 12d 6e 12e 44d 45e 45e 45e 44e 38f 38g 12d 31a 4a 1d 31b 31a 3b 31d 6a 6a 6a 31e 0g 6f 37c 33b 33g 12d 31a 3a 1f 31d 6a 31e 31d 12a 36g 34f 35e 36b 36g 35b 38d 33f 36b 35a 35g 38e 38a 38f 33b 38d 37c 37g 37a 36f 36g 36e 36d 37b 33c 38f 34d 36f 33d 34d
344: 36e 33d 34b 36g 35g 38f 38f 38e 35f 35c 35a 33b 35c 37d 36b 36g 34d 38b 37b 38f 34g 38d 35e 6b 0b 6f 12d 31a 31b 31a 0a 31b 31a 3d 0f 2e 1c 6f 33a 6b 4e 4d 31d 6a 31e 6f 33d 35c 37e 36c 38d 38c 36b 38e 38c 33g 34e 37f 35c 6b 0d 3e 31d 31e 1e 4g 31b 6e 31a 0b 1b 6f 34b 35g 33d 36f 6b 1f 4a 1e 1e 0b 4c 31d 6a 12a 34f 34g 38a 35g 37b 35c 33a 33f 33b 37d 34a 33f 34c 36g 37c 34c 38c 34f 34f 33g 37g 33c 33f 34b 33d 34f 33b 38c
352: 35e 38g 33d 34b 33g 38b 38b 34e 38a 38b 35a 36f 35b 36b 37a 36f 33c 37a 35c 35c 38g 34d 35e 12d 31a 31d 6a 31e 31d 31e 1g 31d 31e 3f 0d 0a 0e 31d 12a 6b 1c 3b 1f 0c 4c 6f 35a 34b 36b 37b 37a 38d 36c 34a 38b 35c 34b 35g 12b 31e 2f 3e 0b 3a 0g 3e 31d 6a 31e 0c 31b 12e 36b 34e 36b 34d 12d 6e 31a 3c 0f 3g 31b 6e 6e 12e 38e 36c 34a 36e 36b 34f 34e 37c 33e 33a 34b 35d 36e 35f 35c 37e 33c 38a 36d 33a 33a 37e 35c 36d 38g 33b 33b 37a
360: 36c 34c 36f 36g 38f 37c 35c 35b 35g 33d 35g 38d 37a 35g 36b 35f 34a 38a 35d 38e 33f 37g 38a 33d 12d 31a 3b 4a 0g 2g 0a 1g 2g 4f 0d 1e 4b 1d 31d 31e 2g 0e 31b 6e 6e 12e 33f 37a 35d 35d 35g 33b 37g 33g 38f 36c 35e 37d 6b 2a 2c 31b 31a 3g 2d 1d 3g 1f 31b 31a 6f 35d 35g 38c 36d 33c 37b 34d 6b 31b 6e 6e 12e 34e 34e 37c 37a 36a 36b 37c 35b 37d 33d 33g 38d 38d 33c 35f 35b 35e 37e 38g 35e 38a 34f 33e 35d 35e 37a 35c 34b 35b 35f 37a
368: 37e 37f 38e 33d 38c 33f 37d 34f 36c 37d 34c 37d 34e 38d 33a 38c 36a 37d 37c 33a 33e 34e 38f 36d 38c 12d 6e 6e 6e 31a 4f 3b 1b 1f 1e 1a 2c 4g 31b 31a 3c 4g 31d 6a 12a 37g 34d 36e 35f 37a 37f 38f 36d 38a 38b 35c 38c 33g 12d 6e 6e 12e 6b 3c 3c 4g 31b 31a 31d 31e 6f 34e 37b 33b 33e 33b 37g 33c 12d 12e 36g 33e 37e 35c 33e 35b 38c 35g 37e 36f 36d 34b 38a 36d 35b 35g 37c 34f 36g 37g 34c 35d 33c 37b 34g 33b 38c 35c 37c 34e 35e 33e 33g 38g
376: 36d 35c 35c 34e 35f 37c 38c 33f 33e 38c 34e 33b 35b 38e 36d 38f 36g 37g 33a 35f 34f 34b 36g 34g 35c 37c 36g 36e 36b 12d 31a 2d 3a 3c 3f 1b 1e 3d 31d 31e 2b 0b 3f 3g 31d 6a 6a 6a 12a 34g 37c 36a 35a 37g 37b 36a 37c 37d 36b 35g 34f 38d 12d 31a 4c 1c 6f 6b 4f 3a 6f 36c 35e 35c 33c 34d 37d 33a 34g 37f 38c 33e 38d 34a 37b 36g 34g 38e 37c 34f 33f 33c 38d 33g 37e 34c 35f 37c 38c 38a 38b 37d 33c 35g 34f 35g 33e 37e 33b 35d 38f 35d 38b 34e
384: 37e 37b 37f 34g 35c 33f 36c 35a 38d 36b 35c 33b 35d 34d 35f 38g 36d 38e 36c 37e 36e 37c 36b 36e 35a 38e 38b 38a 37a 38a 12d 6e 31a 4g 4e 1f 31b 6e 31a 1b 1g 0d 0e 1d 4a 31b 6e 31a 6f 38a 34b 36d 33e 38g 36e 35b 36g 36c 34d 33f 35c 37g 33g 12d 31a 4d 31d 31e 2c 31b 12e 37a 37a 36e 38g 33g 37a 37c 35e 36e 37d 35c 35c 34g 37d 35e 33d 38b 34b 37a 38a 37a 34f 38e 38d 36b 38f 37e 36d 37a 34a 34f 34a 33f 36e 33a 38f 33f 34a 37g 33b 36f 33d 38f
392: 38d 33b 35g 33f 35a 34f 34b 35f 34b 33c 36g 34b 33a 38b 36b 36e 34c 38g 38e 37g 33a 36a 33d 37e 34e 38e 35c 34g 33a 36g 35b 33e 12d 6e 6e 6e 12e 33b 6b 2f 31b 6e 6e 31a 0e 31d 6a 31e 6f 38f 12b 12a 36e 37e 37c 38g 33c 35f 37a 34d 36e 36b 35d 37c 6b 1e 0a 3g 31b 12e 34e 38c 35c 36c 33d 38f 35d 37f 38b 36g 35a 36g 33d 38c 35a 36c 38d 38c 34e 37e 37d 35b 34e 38g 36g 35b 36f 36d 34c 37g 35d 35c 35b 38c 37f 36d 37b 36f 38c 37c 35e 35d 37f 37f
400: 37d 38b 33a 34g 33g 38a 36b 34b 34d 35f 33g 35d 35g 35d 34f 35c 37f 33f 37d 35c 37d 37e 37a 34d 35d 37d 36g 36b 37d 34f 38a 37f 36f 36d 33f 35c 34g 33g 12d 31a 6f 35a 36a 12d 6e 31a 0b 0g 31d 6a 31e 31d 12a 35b 34e 33c 36e 33c 37d 33c 35g 38d 36c 12b 31e 3a 1e 0f 6f 33e 37d 36e 33e 33f 34b 34d 33a 35f 36a 33g 35f 37g 33b 38b 37d 38c 37g 36g 34d 36a 37a 37d 35c 34c 36e 37b 38d 36f 33e 33c 38d 34e 36c 35b 35c 35a 33e 36a 35g 34e 36b 36e 34f 37d
408: 35b 34c 34b 35a 35d 38d 37a 36b 37c 36d 33d 35a 37c 36c 33a 38c 35a 37f 35b 33b 33f 38g 33b 36f 33e 36g 34e 34a 38a 34b 38d 35b 36d 35c 37g 36f 34g 36d 34f 12d 12e 38d 34f 33d 37e 6b 0e 0b 2f 3e 3e 2d 6f 38a 37f 34b 34d 38b 34a 36e 33e 38d 33f 6b 2b 0c 3d 31b 12e 38g 34g 36c 35f 37g 37g 35f 33e 36a 34f 38d 38e 33f 33e 33c 35d 36a 35a 36b 38f 34f 33g 33a 33b 35c 35e 34c 35e 35e 34a 33b 38c 36a 36g 37b 37d 33b 36a 33a 36c 37a 33e 37c 36b 36b
416: 36c 35g 34b 37g 37d 33b 33c 38f 35e 37e 37d 37g 34g 33b 36c 35c 36b 38a 37g 38c 34f 37g 36a 34e 37a 36b 35g 38a 33e 34a 33f 34b 35f 33c 33g 38a 35f 34c 33b 38e 38c 33c 33b 34e 33b 6b 4g 3d 1b 2c 31b 31a 31d 12a 35f 35e 37b 34f 33c 34b 35b 37c 36f 6b 3f 4g 31b 12e 33b 37e 38e 34g 36g 33g 33b 34d 35c 36c 33c 35d 37b 37b 34g 36d 37d 34d 33d 35f 34g 33b 36e 37a 37c 37g 36f 38a 36e 35d 36c 35g 35b 38c 36g 34f 38b 38d 36a 34e 36c 38c 34a 35g 37c 38d
424: 36c 38f 36c 37b 38g 34c 36d 37b 35c 37g 37d 35e 38d 37c 37a 35a 34c 37d 36d 34e 35d 33f 34a 34b 36a 36d 35f 35e 38f 34g 35a 36c 35d 34a 34b 38f 35a 38b 33d 36a 34g 37a 37e 36c 36e 6b 0f 3f 4e 2b 31d 31e 31b 12e 34e 35c 38d 37f 35f 35c 35a 36e 34c 12d 31a 0b 6f 35e 37g 38c 33g 38d 35c 35a 33c 37e 38b 34d 35d 33a 35d 34a 33f 37c 38g 37d 38e 33c 33a 34g 35f 38e 33c 34c 35c 37f 36d 35b 34d 36a 33b 35a 37b 35c 37b 33e 35b 35f 35g 33b 35e 37b 36g 34c
432: 36a 37d 34g 37d 36g 36a 38d 34f 36g 33a 34b 36d 33b 37a 36g 34f 37b 36e 35f 37c 36g 37e 38b 37g 37g 35e 33c 35c 35a 38b 37g 36g 34b 35c 35f 34b 35b 35f 37f 33e 38g 33c 37e 38a 12b 31e 0f 2b 2b 0g 4c 3g 31d 12a 38c 33g 37b 35g 37e 38f 37d 34g 36b 36b 6b 31b 12e 38b 37e 34b 33f 38e 37a 37f 36g 33b 33f 35b 37c 34g 36d 36e 36d 35e 34b 35d 34f 38d 36d 35a 34a 37b 34d 37g 35e 38g 33c 37c 36g 37c 35c 34c 38f 34c 38a 34e 34g 34d 33e 35d 35d 35a 37c 34c
440: 38e 36e 35f 37f 38e 35d 37a 36c 38f 36f 35c 34a 36c 36d 34a 33c 38d 36d 34d 36g 36b 33g 36f 38c 37b 36c 35a 35a 34a 36d 35b 36g 36e 37b 36g 35b 33e 38c 38a 33a 35b 33b 34b 33a 6b 1a 2b 0d 31b 6e 6e 6e 31a 31d 12a 35e 37a 34d 12b 6a 12a 33e 33c 12b 31e 6f 34g 34f 33b 34f 35b 38e 37f 33f 33f 38g 35b 33b 35f 38g 38f 34c 34f 34e 37g 36e 37c 35f 35c 38e 37g 34f 35e 35e 37f 35a 35g 35a 38d 37f 35f 37c 33d 35c 36d 35g 35d 37e 36c 33f 37c 35a 37d 38f
448: 38f 33g 38e 36f 34a 36a 38b 37f 33a 36e 34c 35g 38c 36g 35g 35e 38d 37g 38e 37f 36b 35f 35b 35a 38b 33f 37a 37a 33b 33a 38f 33g 35b 35f 37a 36f 33f 38a 34b 38b 37e 35f 34e 12b 31e 3a 4a 31b 12e 33d 33a 34b 12d 31a 31d 12a 36d 12b 31e 31b 12e 37f 37g 12d 31a 31d 12a 33e 34f 37g 35b 38a 36f 36d 37d 35f 34e 34f 36a 35f 33b 38d 37c 38f 33c 33f 37e 36f 33f 33c 33b 35c 34a 34b 37d 33b 37g 35e 38e 34f 36c 35d 38a 36c 34f 33f 35f 35e 38b 33g 34c 34a 35c 35f
456: 38b 33g 37f 35d 36c 37e 37f 37a 36g 38d 36f 38e 35f 34f 35f 36f 34c 33e 33f 34b 38g 38d 37e 37b 38f 34b 37e 35a 33g 36f 37c 33d 34f 35c 35d 33b 38e 37d 34f 34c 34a 38g 33c 12d 31a 4e 31b 12e 38f 33g 37g 38c 35a 12d 31a 31d 6a 31e 2d 31d 6a 12a 35g 12b 31e 2f 31d 12a 35g 35a 37e 38b 38g 38a 38a 36d 37g 35f 38d 38b 37c 36b 34g 37f 33a 34f 35e 33c 35g 33d 38e 36e 33d 33g 33c 33d 34b 33d 35f 36b 33f 35d 38c 38d 34a 36e 37a 35a 36f 37a 36c 38b 34c 33d
464: 37f 35f 33a 34f 37e 36a 33d 35f 37b 35c 36a 35b 34b 38c 36e 38c 37b 36c 34e 35c 33b 35d 37f 36f 34f 34c 37d 38e 37f 38g 35g 38f 37b 38d 34a 37a 38e 35d 36g 35f 38c 36a 36e 36b 12d 6e 12e 36e 38f 37d 36a 35e 33g 38f 12d 31a 0d 31b 31a 3g 4b 31d 6a 31e 2a 3c 4c 31d 12a 33a 33a 36f 37g 33c 33c 35f 34e 35e 38a 34f 36f 38a 37d 37a 38d 36g 35f 33e 34b 33c 34d 35a 34b 36e 35d 34g 34g 35f 34b 35d 34c 36e 38c 34g 33d 38d 34c 35c 33a 37g 37g 38a 33d 35a
472: 36c 38g 37g 35b 37c 37a 33b 36f 34g 37a 38d 38g 37c 35d 37e 36c 35f 34b 35a 36g 38e 36f 38b 37c 36e 36f 38g 33c 35c 36b 36d 36f 36c 35c 37c 35e 36b 35b 36c 36e 38e 35f 34g 35e 36c 36d 34b 38e 33a 38d 34c 33c 36g 38d 37d 12d 31a 31d 31e 2c 17b 17a 0e 2g 4c 0b 3g 1f 6f 35b 37g 37f 34d 37b 37c 33g 36f 35d 34d 37b 36a 36f 37c 35g 33b 36b 33g 33e 33d 37g 37c 37a 37a 36f 34e 33e 36d 35d 33d 36c 36a 36g 36f 37c 33d 37g 37c 38e 37d 33f 33b 35a 34a 35e
480: 33a 34d 34a 35b 35f 33g 38e 35d 34g 37e 35g 35f 36c 36b 35c 34a 36e 34g 35b 35e 34a 34c 34d 36b 34g 35f 35g 34d 36e 34d 34d 37d 36c 38e 35g 38c 36a 34a 34b 37d 35c 37a 38f 35b 34a 36c 35c 34g 36c 38d 35d 35d 34e 35c 33b 35b 6b 4d 0g 2d 5f 8d 5e 5e 5e 5e 5e 25a 12e 33f 33e 38c 38c 33a 34b 38e 34b 34e 36e 38a 35f 36e 33d 33c 37f 34b 36e 34f 38c 37b 33g 33e 34g 38c 36e 37e 36f 34g 36c 33d 35c 38e 38b 34a 34c 33b 35a 38c 35g 38f 38d 37f 35a 36f
488: 33a 34b 35c 36e 38b 38g 36d 34f 37g 33e 36b 36a 34b 38c 35e 35a 36e 35c 33e 34f 33d 38b 36a 37b 37b 35d 36e 36c 34b 37b 38g 36c 37e 37e 36c 38a 35d 38g 33c 34b 37e 34d 36f 37g 35g 37g 36g 37d 33c 36d 38c 34g 38c 36f 35d 35b 12d 6e 31a 3a 5f 19g 19b 19g 18g 18f 19d 32d 23a 26a 35c 35b 38d 35e 35c 36d 36e 34c 33a 34g 35g 33b 33c 35c 38d 37d 36a 38b 33f 37b 35b 35g 34d 38c 36a 34g 35f 34d 34g 36g 35a 37g 38e 38e 37d 38a 36b 34b 34b 37a 38b 34e 36f 37b
496: 33d 35a 35b 37d 35f 34f 36g 35c 34b 37e 37d 36c 33f 33c 36e 33e 36b 34c 36e 34g 33c 38g 37a 34g 34g 37c 34g 33g 35b 35e 35c 35e 37f 38f 37a 36a 38d 38f 38f 38a 38e 35b 33f 38c 37e 35f 35b 38g 37d 33d 37c 33c 37b 37g 34a 37c 33a 37b 6b 31b 11h 21d 21c 22g 20e 18d 22e 22d 20f 32d 26a 33d 36f 37e 37d 37g 38a 38c 33g 34e 37d 33f 38d 35f 35b 34d 37e 36b 37f 35d 36a 35c 38a 35e 34a 36g 33c 36d 36d 37f 37g 36a 36a 35b 33a 35e 33g 37a 34a 38c 38e 38e 34e 37c
504: 35g 33b 33f 33b 35c 35e 35f 33e 38d 36a 35a 35c 33g 38b 37d 33g 33b 35e 35f 37d 36f 38b 36a 34f 35f 33c 38b 33d 35d 36a 36f 37d 36c 35g 37g 36d 33a 36d 33c 35a 37b 35f 35b 34g 35a 38b 37f 38g 36d 34c 36e 36b 33d 33e 33d 35g 12b 12a 6b 25b 32e 18a 19f 20c 21f 20a 18d 18b 20c 22f 32d 23a 26a 34e 34e 34e 36d 38d 34a 35c 36e 33g 37f 36a 37b 35b 35c 38c 38e 34b 35b 33d 33a 34f 33g 35f 34d 35e 35g 33d 37d 36e 34d 36g 35d 36f 36g 33a 36a 38d 38e 36c 36c 33e
512: 35g 35e 37b 35f 33g 38a 35f 35c 38a 38c 34f 36g 38b 33f 37f 38f 35g 37e 33e 35a 38e 38f 36c 38g 34a 38d 35a 33d 33e 35f 33d 38a 38g 36f 37b 33b 35f 33e 35e 34b 36b 36b 35c 34c 38a 38g 33e 37c 38d 38a 33g 35c 38e 35e 34f 34d 6b 31d 31e 5f 8b 8a 20e 19g 21a 22b 18g 19f 20g 19f 22c 18b 32d 26a 34e 34f 36g 35f 38c 34e 33b 33e 33b 33b 37f 37g 35b 38c 36g 36b 38d 33d 34e 38b 34b 38d 35b 33f 33f 33f 37g 38c 33f 35c 38c 34a 36b 37d 35c 37d 33c 36d 36f 38e
520: 33g 33c 35e 36d 34f 36b 38f 38c 35b 34b 34c 36d 34a 36e 34e 38g 33b 33a 33b 34g 37a 35f 33d 34c 38g 35f 37d 35g 37g 33g 33b 38e 38f 37c 38f 35c 36b 34f 38d 33c 33d 34e 35a 33g 36g 35g 36b 37d 36c 38d 38a 38c 37f 34e 38b 34e 6b 4b 0f 5f 5b 17d 5a 8a 19e 19d 22f 20e 20g 19d 21c 19b 32b 26e 36b 36a 35c 35b 34d 33b 34g 37d 34e 34a 35g 33f 37g 37f 37a 33b 34b 33a 34e 37d 37a 34e 33c 34e 34c 34d 38a 36g 37g 37c 35f 33e 36e 33c 34g 37e 34c 36c 35g 33b
528: 37b 34b 38g 36f 36g 38g 36f 33a 38b 34g 33e 34a 34c 38b 38b 35f 37e 33c 38g 34c 34a 36g 37g 33e 37e 38d 36d 38a 33c 35b 37b 37d 35c 34f 35c 38a 34g 33e 33f 37c 37b 36d 35g 33a 38g 37a 33e 38c 36f 36e 38f 38b 38a 34d 34a 12b 31e 2e 0e 17d 17e 1e 1f 17d 5a 8a 18b 8b 5a 5a 5a 5a 9f 35f 36b 35a 37a 34g 34f 37b 36g 37c 35g 35g 36f 37g 37e 36a 37b 36a 34d 34f 36e 35c 37b 37c 36a 37c 36g 37f 37g 36g 37b 33b 35c 38d 36e 38a 36c 38a 33c 38f 38d 35g
536: 35c 37c 38g 33d 38b 36e 37d 36a 34c 34b 37f 33f 36g 35g 37a 36d 37a 38c 37b 33d 38e 33c 33c 35b 35c 35c 37g 36f 36c 34e 37d 38b 35f 35d 35g 37f 33b 34a 35a 36g 38d 38d 35a 33e 35c 34e 33c 35c 37d 37c 38a 38b 37g 34g 35e 12d 31a 3b 2c 4g 1d 0f 0f 2a 1e 17d 5a 17e 2e 3g 1e 4a 31d 12a 38f 36d 33e 34c 35a 35g 33b 33f 35d 35c 36a 37g 33g 36f 36f 35g 37f 33c 38f 38d 34g 33f 36f 38a 36g 35e 38g 38a 37f 35a 37e 37b 34e 36c 36f 35g 35g 36d 38a 34b
544: 37b 35f 33d 34d 33e 35f 34d 33c 35f 37f 35g 36f 35b 35a 33b 36b 34g 34f 33c 38c 37e 38b 37a 35a 37c 35b 35g 34a 33c 33c 33f 34g 37c 36c 35b 37a 36f 37e 37d 34a 35a 34a 36c 38b 33a 34b 33a 33b 36a 35b 34f 36e 37e 35c 35f 12b 31e 1g 3e 4e 4f 1c 3a 4a 17b 17a 4g 1a 31b 31a 31b 6e 6e 12e 36e 36g 36e 34c 34b 36a 34a 34g 36a 33f 35e 38d 38b 37g 37g 38g 35b 37e 35d 34e 36g 38b 38a 37b 37d 37c 38c 38a 38c 35c 36c 36d 37d 33a 35g 35d 38b 38e 35f 38f
552: 34e 38e 36b 35c 36c 35e 37f 37g 37a 35e 36b 38c 38b 36a 38c 37g 36g 34g 37a 37g 33d 38e 35b 35f 37e 36f 36d 37e 36f 34f 38d 38a 33c 38b 38g 34e 34g 38d 36e 36f 34g 35c 33b 36b 33e 34b 34c 34d 36c 37f 36b 33e 38d 34b 35c 12d 31a 2c 31b 31a 2b 4d 2g 2g 17d 17e 0c 4d 6f 12d 12e 12b 6a 6a 12a 34g 35d 34d 36d 38d 34b 37c 33g 34g 38g 34a 35e 35b 38c 37b 35e 37b 34d 38b 36a 37c 34e 38g 38a 35a 37g 34c 34d 34a 37e 34a 38a 34b 34c 36d 35b 33a 34a 38d
560: 33b 38a 34g 35e 36a 37b 33c 36b 37g 35f 33d 34f 36e 36g 36g 37f 36g 35b 36f 37c 37a 37c 36g 38a 37e 37b 33b 36c 38e 36c 36g 34e 36d 33c 37c 35d 37f 36a 33e 37g 37g 37e 34g 37d 36f 36c 33g 34d 33g 33g 35c 34c 35d 35g 37a 37b 12d 6e 12e 6b 4c 2b 4e 4b 0g 0d 2b 31b 12e 33d 37e 6b 1b 0b 6f 37a 38d 37f 35f 38g 35f 38e 34g 33e 37e 35g 35b 33b 36c 38c 37f 36c 35e 33f 34e 34e 33g 38b 35c 36d 33g 34a 34b 37g 38c 34b 37g 33g 37e 34c 33c 36a 35g 37g
568: 33d 34f 34f 33e 35e 35f 33a 38e 37e 35f 37f 37e 37f 33g 36c 33b 33a 38e 33a 38d 36a 35e 37d 34b 37e 37d 36b 36b 35d 35f 37d 33f 36d 26b 23a 23a 23a 26a 37e 33a 35f 38f 35f 38g 33f 37b 34a 33a 36f 33f 36e 38c 34a 37f 37a 37b 38a 34f 34d 6b 4g 4d 2d 31b 6e 31a 31b 12e 36c 35d 33c 6b 0a 4f 6f 37b 38c 37d 34e 33c 38f 33d 37d 38e 36g 36d 36c 36c 34c 33e 37f 36f 35a 38f 36a 37a 36b 33a 35a 35b 38e 38g 36d 33g 33a 37a 37b 33d 37g 35a 33f 36f 37a 34e
576: 37a 34c 34e 33e 37f 35g 33b 37d 34d 38b 35g 37e 37a 33b 36e 37a 37e 33c 37d 38b 33a 37e 33d 35b 38g 33a 37a 34f 33a 38g 37e 35a 36b 23b 18c 19e 32b 26e 34c 38f 37c 36a 33a 35e 38a 33f 38g 38d 35b 34d 36c 37d 37f 35d 34b 33g 38c 37f 34f 6b 2d 3e 31b 12e 37f 12d 12e 35d 37g 36c 12b 31e 4a 0d 31d 12a 35f 33b 38g 35a 34e 36e 37b 38e 35c 34g 34g 34f 35b 34c 37b 38e 33a 37e 38e 35g 36e 36g 34f 33b 36f 33e 34b 37c 36g 37g 37c 33e 33g 33b 33c 33b 34a 38e
584: 37f 33g 36b 33e 34f 38c 36c 35c 36b 36f 34f 34d 33a 38g 37f 35e 37f 36g 38a 38f 33f 35g 36e 38a 33e 38g 33g 37a 38d 33g 38f 36a 33d 26d 32a 32b 26e 35b 34e 35b 37d 35e 35b 36a 38a 35b 34a 34a 37g 38a 36c 36c 36d 37b 34f 36g 33b 38a 35f 12d 6e 31a 6f 33a 33a 35g 35d 38d 36b 35c 6b 4f 1e 3a 31b 12e 34e 38e 33d 35b 37c 12b 6a 12a 38b 35c 35b 33e 35d 34e 37b 37e 35c 38g 38d 35d 38g 34a 37a 38b 33f 35f 34a 37g 36g 36f 34a 36a 38a 36f 33c 33e 36e 36f
592: 36b 33a 36d 38a 35f 36a 33a 36e 36b 33e 34f 34b 38f 36g 33c 33e 34e 33d 36b 37d 37a 34g 38d 35b 34b 38g 36e 34b 35e 36f 33f 38e 34f 38d 26d 26e 35g 37f 33c 34e 35g 35b 38g 35c 37b 35b 35c 34a 37a 34f 33d 34d 35a 37f 35a 38g 35c 37a 35b 33e 34b 6b 31d 12a 34g 37c 36c 33c 34c 36d 12d 6e 31a 31b 12e 35a 33a 35c 36a 38b 37b 6b 3f 6f 33f 35d 37a 37b 36a 35b 37e 38b 36d 35d 33f 35d 35e 36a 38e 38c 36a 36d 33d 33b 36c 36d 38d 37c 33d 36f 33a 33f 37c 36c
600: 36b 35g 36e 33b 37b 34f 37b 36f 36d 38e 36b 35e 37c 34f 33b 34b 33g 37c 34a 38g 35g 36d 37a 35g 36f 38e 34c 33b 33c 36g 37d 35g 37a 34e 38a 33c 37b 34f 36f 36d 33e 37f 38b 34f 35b 37f 33e 36f 36b 34g 38g 34d 37b 35b 36f 33g 35e 38d 36d 35a 34e 12d 31a 31d 12a 34g 36e 36e 34g 12b 6a 6a 31e 31d 12a 36c 36b 35b 36c 37c 34e 12d 6e 12e 33b 33c 37b 34a 36e 38a 35d 35b 38e 38b 34d 35a 34g 34g 36a 37g 34f 36e 33d 35b 33g 33b 36b 37f 36d 35f 37d 33b 34d 33e
608: 33d 35a 36c 35g 33e 38f 35g 33a 36a 35a 34b 35b 35e 34g 35a 33c 36c 36c 38a 36f 38g 33a 33f 36a 33a 33g 35a 38b 38a 37a 36b 34g 35d 38f 33e 34f 37g 36a 37b 33c 34b 37a 34a 33e 37g 36f 35d 35f 34c 36e 38b 36d 35g 38g 34f 34d 34c 33c 34a 36a 36c 35d 12d 31a 31d 6a 12a 35a 12b 31e 1c 1e 4f 2g 6f 35d 36a 36b 36e 36e 36c 35d 37a 38c 36e 36d 37b 34d 33f 35b 34g 33d 38a 35a 38b 36g 34a 36a 34c 36d 37a 36e 35b 37f 36a 38b 33d 37g 33b 33f 35d 38g 36e 33g
616: 37e 34d 37c 35b 34a 35f 35e 34a 37d 33d 34g 36a 33b 36a 35b 38a 38a 34a 33b 36b 38f 33d 34e 33b 33g 35e 37g 36b 35d 37c 37f 38e 34g 35b 36b 38b 35f 35d 38f 36d 38d 34b 33e 35d 34f 37f 33a 33b 37e 35g 37c 34e 35d 36d 37e 34e 38g 34f 33b 26b 26a 34b 35b 12d 6e 6e 12e 38c 6b 2e 0g 3d 2a 2f 31d 12a 37f 34g 37e 36c 36f 36a 37a 33d 36d 34b 37g 34b 36f 36f 35g 37g 36f 35b 35c 34f 36b 38f 35b 37d 34e 34d 35b 37e 35f 36e 38f 37b 36c 37a 34f 37b 36f 38d
624: 35f 37a 34g 33e 34a 36g 37c 33d 34g 34e 36d 35e 37c 36c 33f 36g 36a 35c 36d 37c 36f 34g 38d 36d 36e 35a 36c 33f 33a 33b 38d 33f 37g 38b 34b 38e 34g 36a 36d 37e 34e 35c 38f 35e 37g 37f 35f 36b 38e 37b 37e 34c 37g 38b 34a 33e 36d 34b 33a 26d 26e 37e 36g 36c 34a 34c 36g 12b 31e 4g 4e 1d 0b 0g 0a 31d 12a 35f 34f 36b 38g 36c 33e 34b 38g 35a 38d 38e 38d 33b 38e 38d 37g 34b 34a 36a 38g 37d 35c 38a 38b 35c 35e 36e 38c 38a 33a 36g 35f 36f 38b 37c 36e 34e
632: 34a 38e 37g 38c 34c 35c 34f 36f 38b 38c 35b 33g 33f 35f 34g 34e 34b 37c 37f 38e 37e 33d 34a 38c 35a 36d 36a 38d 34g 38f 35e 35f 35b 37a 38g 35a 33e 37g 37e 34d 36g 33e 34a 33g 33c 35d 37a 37g 34g 36g 34a 35b 37b 33e 34f 38a 33e 34b 37f 37d 33c 37a 33e 33b 37c 38f 35e 9d 17a 2d 1e 2g 17b 25a 31a 31b 12e 35f 37a 37c 38e 34b 35d 33b 37g 35f 36a 37g 37d 34b 38a 36e 37g 33c 36g 33a 38b 33e 34c 37f 35f 38d 34a 35c 36c 33b 36f 34e 36c 38e 38f 38b 36d 34e
640: 36g 34f 36b 36f 36e 35e 34a 34b 37a 36f 37c 38g 37a 37a 35e 37a 35c 37e 34c 37b 38e 36b 34g 35f 36c 36d 34f 35b 35b 37d 34c 36c 37a 35e 37f 33g 37g 37d 37d 34g 35e 36g 33e 33e 37a 37d 36b 35a 34g 35d 34d 36c 37b 36b 34g 34c 33e 36f 26b 26a 35e 44b 45a 44a 33b 38d 34g 23b 5b 0a 2d 17b 8e 23f 12d 12e 38f 34a 33a 36a 37b 38c 35a 36d 37c 37a 38c 38c 35e 37d 36f 34f 35d 36b 34g 33e 38d 38d 33g 36c 35b 38f 33f 33b 36a 34e 36b 37d 34b 37c 37c 35e 35b 37d
648: 36f 37f 36f 35f 36a 34g 36c 36a 37g 36g 34g 37c 38b 35e 37g 33b 36b 36g 37d 34g 37a 33b 33e 36e 33e 33b 37d 35b 36g 36e 38c 35g 34c 37d 37g 35a 33c 36c 34b 38a 34c 37a 35e 37g 37e 35g 37d 33g 33a 37g 34f 36f 37f 37b 38d 36c 33a 34c 23b 32d 23a 27f 47a 39d 29c 23a 26a 26d 9g 31a 2e 25d 23e 26e 33g 33d 34d 35d 33a 35a 38d 38g 33a 34f 36f 33f 37e 35f 33c 38c 37b 36g 35a 33a 37e 36g 33d 37c 36d 38b 34d 35c 37c 38e 33c 33d 33g 34e 36f 38f 37c 33a 35e 35d
656: 36b 37a 36b 37c 36f 37c 36d 35b 34g 38a 37e 36g 33f 36g 35a 33b 35a 36e 37b 33d 34b 36b 38b 36c 35g 38g 36d 38b 37f 37d 36g 34e 33g 33d 34c 35g 35f 33f 35a 33e 37d 38f 38a 38f 38e 37f 37c 37b 35e 38g 36d 34b 37b 33a 34a 33d 37f 33e 23b 19g 21d 24f 48b 49c 24b 8b 25e 12a 34e 6b 0g 6f 36g 36b 38c 37g 37c 36g 38g 38e 36e 38f 37a 36g 35e 38d 37e 35b 38d 35d 36d 37f 34e 37d 37c 37g 35b 37e 38c 33f 33a 35e 36d 33a 35a 34e 37d 33g 38e 38b 37b 35e 35a 36f
664: 36d 33b 36g 34d 33c 38c 38g 35e 35g 34f 35d 38b 36g 36e 36c 34e 33c 33f 33d 34b 38f 35e 35d 37b 34c 36d 38c 33b 34c 33g 38d 35a 34f 36b 36c 38g 37e 38g 34g 34f 36g 26b 26a 38d 37e 35a 36a 38g 37g 37c 34e 26b 23a 26a 35c 33c 26b 23a 32e 8b 8a 43d 45e 45e 29g 9g 6e 12e 37g 12d 6e 12e 34e 33f 36a 34d 36c 35d 33b 36g 37g 35d 37g 34d 33a 38g 37c 36b 37c 33b 35d 35d 38b 37f 38b 38a 37a 35f 34e 35g 33d 34g 36f 38c 35a 34c 35f 38a 33e 37a 38f 35g 35c 34f
672: 34a 37d 36c 35d 37a 36f 38b 33a 34a 33e 36g 38g 38b 34a 36c 35e 34e 34e 35a 34f 35f 35b 37b 37d 38e 36g 33c 38g 34a 37g 38b 37b 36c 35a 35g 34d 37e 36e 38a 33e 33e 26d 26e 37d 26b 26a 34e 33c 35c 26b 23a 32e 32b 26e 33a 26b 32e 20c 20g 5b 17d 9f 38g 36g 33b 34a 35e 35g 36f 38b 35g 33a 38c 34d 33f 33d 35d 38g 34c 35f 36e 37a 36f 34e 37c 38c 37c 38g 35g 36e 35c 36f 37f 34c 37a 34c 35f 37g 38c 33e 37g 37a 37b 33c 36d 34g 33g 38d 33c 34d 33a 38f 35b 36d
```

End of map.
