# Dangerous Crossing (Starsiege: Tribes map)

A description of the Dangerous Crossing map from Starsiege: Tribes (1998), for rebuilding it in another game or engine. The values come from the game's own mission, terrain and model files. Lengths are in meters and angles in radians unless noted.

Sections: 1 Overview, 2 Coordinates, 3 Environment, 4 Objects, 5 Buildings, 6 Shapes, 7 Textures, 8 Files and formats, 9 Terrain. The last line is "End of map."; if it is missing, this copy was cut short.

## 1. Overview

- Map id: `dangerouscrossing`
- Mission type: Capture the Flag, CTF
- Score limit: 5
- World: lush (palette `lush.day`)
- Play area: x -100 to 500, y -425 to 275
- Preview: https://clanorb.com/tribes?map=dangerouscrossing

Briefing from the game:

> Mission Type: Capture The Flag
>
> Planet: Tombaugh V
>
> Weather: Hazy
>
> Time of Day: Midday
>
> Number of Teams: 2
>
> Briefing: Two bases, each with one flag, separated by a large chasm. A lengthy bridge joins the two. Five captures achieves victory. A straight line may be the quickest route, but not necessarily the safest in this mission...

Named places:

| Place | Team | Position x, y, z |
| --- | --- | --- |
| Blood Eagle base | Blood Eagle | 368, 87, 97 |
| Diamond Sword base | Diamond Sword | 145, -229, 102 |

## 2. Coordinates

- Right-handed, z up: x is east, y is north, z is height. 1 unit is 1 m.
- Rotations are `rx, ry, rz`. A point `v` of a model lands at `position + Rz(rz) · Rx(rx) · Ry(ry) · v`, each a standard right-handed rotation matrix.
- For a y-up engine, use `(x, z, -y)`. The building vertices in `interiors.bin` are already stored that way.
- Scale reference: a player in light armor is 2.2 m tall, runs at 11 m/s and jets forward at up to 22 m/s.

## 3. Environment

- Direction to the sun: (0.612, 0.354, 0.707), azimuth 60° clockwise from north, 45° above the horizon.
- Sunlight RGB (0 to 1): 0.69, 0.69, 0.69
- Ambient light RGB (0 to 1): 0.2, 0.2, 0.2
- Haze: starts at 150 m and is solid at 300 m, the view distance. Colour #c2c2c2.
- Sky: https://clanorb.com/images/tribes/worlds/lush/sky.png, a band of 8 panels around the viewer. The bottom row (#c2c2c2) sits on the horizon and the top row (#a2bac2) at 45° up, filling the sky above it. Each panel covers 22.5°, so the band goes around twice. Panel 0 (from 0) starts at north and they run clockwise.
- Weather: none.
- Gravity: (0, 0, -20) m/s².

## 4. Objects

Everything the mission places. "Team" is the side that owns it at the start; "none" is neutral or capturable. "Group" is the mission folder it sits in: objects that share one, such as a tower, its switch and its turrets, belong together.

### Buildings and rocks (14)

"Model" is listed in section 5.

| Model | Name | Team | Group | Position x, y, z | Rotation rx, ry, rz |
| --- | --- | --- | --- | --- | --- |
| tank17 | tank171 | Blood Eagle | - | 368.38, 87.28, 97.49 | 0, 0, -2.0798 |
| bunker4 | bunker41 | Blood Eagle | Stuff1 | 404.18, 163.54, 139.58 | 0, 0, -0.76 |
| tank17 | tank171 | Diamond Sword | - | 145.81, -229.13, 102.27 | 0, 0, -2.1798 |
| bunker4 | bunker41 | Diamond Sword | Stuff1 | 176.15, -316.64, 133.13 | 0, 0, -0.08 |
| flatbrdgcap | flatbrdgcap1 | none | Bridge / NW | 171.88, -204.71, 98.38 | 0, 0, -0.48 |
| flatbrdg1024 | flatbrdg10241 | none | Bridge / NW | 179.25, -190.52, 98.38 | 0, 0, -0.48 |
| flatbrdg1024 | flatbrdg10241 | none | Bridge / NW | 194.03, -162.13, 98.38 | 0, 0, -0.48 |
| flatbrdg1024 | flatbrdg10241 | none | Bridge / NW | 208.8, -133.75, 98.38 | 0, 0, -0.48 |
| flatbrdgcap | flatbrdgcap1 | none | Bridge / NW | 230.97, -91.19, 98.38 | 0, 0, 2.6614 |
| flatbrdgcap | flatbrdgcap1 | none | Bridge / NW | 251.7, -61.42, 98.96 | 0, 0, -0.62 |
| flatbrdg1024 | flatbrdg10241 | none | Bridge / NW | 261, -48.4, 98.96 | 0, 0, -0.62 |
| flatbrdg1024 | flatbrdg10241 | none | Bridge / NW | 279.59, -22.36, 98.96 | 0, 0, -0.62 |
| flatbrdg1024 | flatbrdg10241 | none | Bridge / NW | 298.18, 3.69, 98.96 | 0, 0, -0.62 |
| flatbrdgcap | flatbrdgcap1 | none | Bridge / NW | 326.07, 42.75, 98.96 | 0, 0, 2.5214 |

### Equipment, turrets and items (26)

"Type" is described in section 6.

| Type | Name | Team | Group | Position x, y, z | Rotation rx, ry, rz |
| --- | --- | --- | --- | --- | --- |
| MediumPulseSensor | Pulse Sensor #1 | Blood Eagle | Stuff1 | 369.23, 86.44, 151.47 | 0, 0, 2.6198 |
| PlasmaTurret | Plasma Turret | Blood Eagle | Stuff1 | 354.48, 89.15, 137.47 | 0, 0, 2.6431 |
| InventoryStation | Inventory Station #1 | Blood Eagle | Stuff1 | 405.69, 165.06, 140.58 | 0, 0, -0.76 |
| InventoryStation | Inventory Station #1 | Blood Eagle | Stuff1 | 371.9, 93.51, 119.22 | 0, 0, -0.52 |
| FlagStand | Stand1 | Blood Eagle | Stuff1 | 368.79, 87.66, 119.23 | 0, 0, -0.52 |
| flag | flag1 | Blood Eagle | Stuff1 | 368.8, 87.66, 119.27 | 0, 0, 0 |
| IndoorTurret | Indoor Turret #1 | Blood Eagle | Stuff1 | 378.39, 85.86, 123.04 | 0, 1.5711, -2.0597 |
| IndoorTurret | Indoor Turret #2 | Blood Eagle | Stuff1 | 359.5, 88.29, 123.42 | 0, 1.5711, 1.0631 |
| RepairPack | RepairPack1 | Blood Eagle | Stuff1 | 374.66, 84.38, 137.95 | 0, 0, 0 |
| PortGenerator | Generator #1 | Blood Eagle | - | 361.71, 82.16, 109.22 | 0, 0, -0.54 |
| PortGenerator | Generator #2 | Blood Eagle | - | 367.43, 78.89, 109.22 | 0, 0, -0.44 |
| AmmoStation | Ammo Station | Blood Eagle | - | 364.29, 80.69, 119.22 | 0, 0, 2.6231 |
| MediumPulseSensor | Pulse Sensor #2 | Blood Eagle | - | 164.23, 160.56, 130.75 | 0, 0, 1.8198 |
| PlasmaTurret | Plasma Turret | Diamond Sword | Stuff1 | 137.79, -217.68, 142.27 | 0, 0, -0.62 |
| MediumPulseSensor | MedPulse1 | Diamond Sword | Stuff1 | 146.49, -229.88, 156.27 | 0, 0, -0.62 |
| RepairPack | RepairPack1 | Diamond Sword | Stuff1 | 151.81, -232.63, 142.77 | 0, 0, 0 |
| InventoryStation | Inventory Station #1 | Diamond Sword | Stuff1 | 176.38, -314.7, 134.13 | 0, 0, -0.08 |
| InventoryStation | Inventory Station #2 | Diamond Sword | Stuff1 | 150.44, -223.01, 124.02 | 0, 0, -0.6 |
| PortGenerator | Generator #1 | Diamond Sword | Stuff1 | 138.38, -233.89, 114.02 | 0, 0, -0.6 |
| PortGenerator | Generator #2 | Diamond Sword | Stuff1 | 143.85, -237.65, 114.02 | 0, 0, -0.58 |
| AmmoStation | Ammo Station | Diamond Sword | Stuff1 | 141, -235.57, 124.02 | 0, 0, 2.5231 |
| IndoorTurret | Indoor Turret #1 | Diamond Sword | Stuff1 | 135.6, -226.18, 128.04 | 0, 1.5712, 0.96 |
| IndoorTurret | Indoor Turret #2 | Diamond Sword | Stuff1 | 154.1, -230.44, 128.03 | 0, 1.5712, -2.1798 |
| MediumPulseSensor | Pulse Sensor #2 | Diamond Sword | Stuff1 | -13.25, -240.44, 157.85 | 0, 0, 0 |
| FlagStand | Stand1 | Diamond Sword | Stuff1 | 146.27, -228.88, 124.02 | 0, 0, -0.62 |
| flag | flag1 | Diamond Sword | Stuff1 | 146.21, -228.88, 124.06 | 0, 0, 0 |

### Spawn points (50)

By team and group. Each is (x, y, z, heading rz).

- Blood Eagle, DropPoints / Start: (364.1, 88, 151.7, 2.62) (359.1, 96.6, 137.5, 2.62) (383, 85.9, 137.7, 2.64) (362.5, 91.4, 119.4, 1) (374.6, 83.1, 119.4, -2.04) (415, 150.4, 142, 2.12) (384.6, 169.7, 140.2, 2.7) (350.5, 65.5, 104.8, 2.64) (343.3, 70.4, 105.7, 2.58) (375.7, 59.4, 104.1, 2.78) (339.5, 86.4, 104.9, 2.52) (333.9, 116, 122, 2.44) (414.6, 89, 132.9, 2.68) (402.9, 64.6, 118.6, 2.72) (354.8, 155.6, 136.1, 2.82) (348.8, 121.4, 129.7, 2.58)
- Blood Eagle, DropPoints / Random: (424.7, 131.5, 147.4, 2.3) (377.9, 77, 137.5, 2.58) (386.7, 72.9, 107.3, 2.74) (315.8, 159.2, 142, -3) (357.7, 59.3, 106.4, 2.5) (323.2, 38.8, 99.5, 2.48) (357.3, 65.5, 104.5, 2.5) (349.9, 70.1, 104.9, 2.68) (372.8, 81.7, 151.5, 2.66) (380.3, 153.3, 138.8, 2.36)
- Diamond Sword, DropPoints / Start: (142, -228.5, 156.3, -0.46) (132.5, -225.7, 142.3, -0.74) (150.2, -234, 124, 0.9) (137.2, -224.6, 124, -2.22) (130.4, -207.9, 109.2, -0.64) (156.8, -192.1, 103.6, -0.56) (169.6, -209.8, 101.3, -0.36) (186.6, -213.5, 99.7, 0) (158.4, -272.5, 126.6, -0.42) (133.7, -270, 136.5, -0.5) (122.6, -258.5, 136.6, -0.6) (115.2, -237.5, 125.1, -0.44) (162.9, -307, 133, -0.14) (181.2, -331.5, 137.3, 0) (160.1, -291.8, 127.8, -0.24) (157, -238.3, 142.3, -0.42)
- Diamond Sword, DropPoints / Random: (169.3, -163.6, 82, 0) (188.8, -264.4, 111.2, -0.4) (74.3, -215.5, 111.7, -1.02) (187.8, -191.1, 93.9, 0) (165.5, -245.9, 116.1, 0) (140.2, -309.1, 127.4, 0) (96.3, -155.1, 91.4, -1.02) (188.2, -317.2, 135.3, -0.34)

### Viewpoints (6)

The mission's observer cameras, for comparing a rebuild with the original.

| Camera | Position x, y, z | Pitch (negative looks down) | Heading rz |
| --- | --- | --- | --- |
| Midfield Camera 1 | 244.42, -62.45, 120.6 | -0.576 | 1.374 |
| Diamond Sword Camera 1 | 261.76, -257.42, 115.08 | -0.586 | 0.547 |
| Midfield Camera 2 | -17.98, -102.44, 120.07 | -0.478 | -1.701 |
| Midfield Camera 3 | 100.28, 77.75, 69.65 | -0.328 | -0.549 |
| Blood Eagle Camera 1 | 345.18, 103.88, 127.32 | -0.57 | -2.973 |
| Midfield Camera 4 | 405.28, -107.89, 89.75 | -0.42 | 1.452 |

## 5. Buildings

Sizes are in the model's own axes before its rotation. Textures are listed with their layer in `interiors.png` and the area they cover, largest first. The full geometry, inside and out, is in `interiors.bin` (section 8).

| Model | Placed | Size x × y × z | Min corner | Max corner | Triangles | Textures (layer, m²) |
| --- | --- | --- | --- | --- | --- | --- |
| tank17 | 2 | 36 × 37.5 × 54 | -18, -18.8, 0 | 18, 18.8, 54 | 370 | base_rock.bmp (8, 5065), ds_ablative.bmp (9, 1182), dark_ft.bmp (1, 631), iconcretebock.bmp (0, 595), base.emblem2.bmp (5, 512), iltvent.bmp (3, 498), idkvent.bmp (4, 287), iltconcrete.bmp (7, 167), light_dark.bmp (2, 92), ivent.bmp (6, 63) |
| bunker4 | 2 | 20 × 20 × 10 | -10, -10, -1 | 10, 10, 9 | 240 | ext_grey2.bmp (13, 555), ext_stone6.bmp (10, 393), hdisplay_yellow.bmp (14, 380), base.emblem2.bmp (5, 64), base_cold.bmp (15, 35), base_metal.bmp (11, 32), base_rock.bmp (8, 30), metal_64b.bmp (12, 27), light_dark.bmp (2, 4) |
| flatbrdgcap | 4 | 11 × 16 × 15.5 | -5.5, 0, -7.6 | 5.5, 16, 7.9 | 176 | ext_iron.bmp (18, 355), ext_iron6.bmp (17, 128), ext_iron2.bmp (19, 60), ext_stone6.bmp (10, 31), warm_wt.bmp (16, 16) |
| flatbrdg1024 | 6 | 10 × 32 × 1 | -5, 0, 0 | 5, 32, 1 | 60 | ext_iron.bmp (18, 588), ext_iron2.bmp (19, 128), warm_wt.bmp (16, 32) |

## 6. Shapes

What each object type in section 4 is. Sizes are at rest, before rotation. The geometry is in `shapes.bin` (section 8) under the shape name; a dash means that file does not have it.

| Type | What it is | Shape | Size x × y × z | Textures (layer) |
| --- | --- | --- | --- | --- |
| MediumPulseSensor | Medium sensor that reveals enemies in range | sensor_pulse_med | 3.7 × 2.1 × 4.8 | tekpanel.bmp (9), radar.bmp (13), supply.bmp (11), cylinder_tex.bmp (10) |
| PlasmaTurret | Turret that fires plasma | hellfiregun | 2.2 × 4.4 × 4.2 | redbrown_tex.bmp (0), pwrgenr1.bmp (2), amoncmd.bmp (4), hacgun.bmp (3), launcher.bmp (1) |
| InventoryStation | Station where players change armor, weapons and packs | inventory_sta | 5.2 × 1.8 × 3.6 | amoncmd.bmp (4), amocmd00.bmp (35), sat_up.bmp (42), invtpnl1.bmp (41), red_blink0.bmp (36), blue_blink0.bmp (20) |
| FlagStand | Stand a flag rests on | flagstand | 1.7 × 1.7 × 0.2 | turbase.bmp (15) |
| flag | A flag, at its home position | flag-beagle, flag-dsword | 0.9 × 0.1 × 2 | beagle.flag.bmp (107), rgb:26,26,26 (106) |
| IndoorTurret | Small turret mounted inside a base | indoorgun | 1 × 1 × 1.5 | id_flrgun.bmp (7) |
| RepairPack | Backpack with a repair gun, for fixing equipment and players | armorpack | 0.4 × 0.2 × 0.5 | armorpack.bmp (75), rlight00.bmp (74), rlite03.bmp (76) |
| PortGenerator | Portable generator, smaller than the main one | generator_p | 1 × 1.4 × 2.1 | pwrgenr1.bmp (2), base_tex.bmp (5), tech_plate.bmp (12), portgen.bmp (32), portlit0.bmp (33), cylinder_tex.bmp (10), portgen3.bmp (31), blue_blink0.bmp (20) |
| AmmoStation | Station that refills ammo | ammounit | 4.4 × 1.7 × 2.4 | amoncmd.bmp (4), amocmd00.bmp (35), redbrown_tex.bmp (0), amun01.bmp (34), red_blink0.bmp (36), blue_blink0.bmp (20) |

## 7. Textures

Colours are the mean of each texture, for picking or generating replacements without the images.

### Ground tiles (42)

Image: https://clanorb.com/images/tribes/maps/dangerouscrossing/tiles.png. Cells are 64 × 64 px, 16 to a row, numbered from 0 at the top left. One tile covers one 8 × 8 m square.

| Tile | Bitmap | Colour | Share of the ground |
| --- | --- | --- | --- |
| 0 | lcccc.bmp | #69672f | 12.57% |
| 1 | lcccc1.bmp | #66652e | 11.8% |
| 2 | lcccc2.bmp | #6a6630 | 11.8% |
| 3 | lcccc3.bmp | #6c6832 | 11.8% |
| 4 | lcccc4.bmp | #726c37 | 10.52% |
| 5 | lccff.bmp | #8e7650 | 5.13% |
| 6 | lccnn.bmp | #7f7043 | 3.89% |
| 7 | lcfff.bmp | #ae856b | 3.23% |
| 8 | lcfnn.bmp | #967a56 | 0.17% |
| 9 | lcnff.bmp | #9d7d5d | 0.19% |
| 10 | lcnnn.bmp | #957a56 | 3.78% |
| 11 | lfccc.bmp | #716a37 | 6.36% |
| 12 | lffff.bmp | #b78a72 | 1.56% |
| 13 | lffff2.bmp | #b68971 | 1.52% |
| 14 | lffff3.bmp | #b68971 | 1.54% |
| 15 | lfncc.bmp | #877349 | 0.36% |
| 16 | lfnnn.bmp | #9e7e5d | 0.31% |
| 17 | lnccc.bmp | #6c6733 | 3.8% |
| 18 | lnfff.bmp | #b2876e | 0.23% |
| 19 | lnnff.bmp | #a48163 | 0.24% |
| 20 | lnnnn.bmp | #8d774f | 1.7% |
| 21 | lnnnn1.bmp | #9a7d5a | 1.72% |
| 22 | lnnnn2.bmp | #a07f5f | 1.68% |
| 23 | lnnnn3.bmp | #947c54 | 1.7% |
| 24 | lnnnn4.bmp | #9d7c5d | 1.44% |
| 25 | lggcc.bmp | #79755f | 0.01% |
| 26 | lggcc1.bmp | #74704d | 0.01% |
| 27 | lgccc.bmp | #706d45 | 0.01% |
| 28 | lgccc1.bmp | #706c43 | 0.01% |
| 29 | lgggg.bmp | #858584 | <0.01% |
| 30 | lpath2.bmp | #786c3a | 0.09% |
| 31 | lpath2a.bmp | #7c6e3c | 0.09% |
| 32 | lpath2b.bmp | #786b3a | 0.07% |
| 33 | lpath2c.bmp | #766b38 | 0.09% |
| 34 | lpath1.bmp | #746b38 | 0.32% |
| 35 | lpath4.bmp | #897143 | 0.06% |
| 36 | lpath4a.bmp | #887044 | 0.07% |
| 37 | lpath5.bmp | #b57956 | 0.01% |
| 38 | lpath5a.bmp | #b67956 | 0.01% |
| 39 | lpath5b.bmp | #b57855 | 0.02% |
| 40 | lpathcurve.bmp | #867042 | 0.05% |
| 41 | lpathcurve2.bmp | #8a7246 | 0.04% |

### Building textures (20)

Image: https://clanorb.com/images/tribes/maps/dangerouscrossing/interiors.png. Cells are 256 × 256 px, 8 to a row, numbered from 0 at the top left. Smaller bitmaps are stretched to fill their cell.

| Layer | Bitmap | Colour |
| --- | --- | --- |
| 0 | iconcretebock.bmp | #6a6a6a |
| 1 | dark_ft.bmp | #757779 |
| 2 | light_dark.bmp | #c5bcaf |
| 3 | iltvent.bmp | #5b5a5a |
| 4 | idkvent.bmp | #2d2d2d |
| 5 | base.emblem2.bmp | #494949 |
| 6 | ivent.bmp | #4a4846 |
| 7 | iltconcrete.bmp | #6e6e6e |
| 8 | base_rock.bmp | #4e4e50 |
| 9 | ds_ablative.bmp | #383937 |
| 10 | ext_stone6.bmp | #9a9f9f |
| 11 | base_metal.bmp | #7d818a |
| 12 | metal_64b.bmp | #6b727d |
| 13 | ext_grey2.bmp | #6d6d6d |
| 14 | hdisplay_yellow.bmp | #242523 |
| 15 | base_cold.bmp | #657495 |
| 16 | warm_wt.bmp | #655858 |
| 17 | ext_iron6.bmp | #796c69 |
| 18 | ext_iron.bmp | #6f5f5f |
| 19 | ext_iron2.bmp | #665958 |

## 8. Files and formats

All binary files are little-endian. They hold the exact building geometry, textures and baked light, which are too large to print here.

- **Terrain**, https://clanorb.com/data/tribes/maps/dangerouscrossing/terrain.bin: 327680 bytes, no header. Four arrays follow one another, each with one entry per square in rows of 256 (index = j × 256 + i):
  1. uint16 height of the square's south-west corner: meters = 15.73 + value / 65535 × 284.24
  2. uint8 baked light at that corner; multiply the tile colour by value / 255
  3. uint8 tile number
  4. uint8 flags: bits 0 to 2 turn the tile (0 to 7 are the letters `a` to `h` in section 9); any of bits 3 to 5 set means a hole
- **Ground tiles**, https://clanorb.com/images/tribes/maps/dangerouscrossing/tiles.png
- **Buildings**, https://clanorb.com/data/tribes/maps/dangerouscrossing/interiors.bin: a uint32 JSON length, that many bytes of JSON, padding to a multiple of 4 bytes, then all vertices, then all triangle indices as uint32.
  - A vertex is 12 float32: position x, y, z (y up: game x, height, minus game y); texture u, v; texture layer; normal x, y, z; an unused -1; lightmap x, y in pixels (-1, -1 for none).
  - `models[name]` gives `vertex`, `vertices`, `index` and `indices` (firsts and counts). Indices count from the model's own first vertex.
  - `placements` lists every building and every shape that `shapes.bin` has: `pos` (game x, y, z), `rot` (rz), optional `tilt` ([rx, ry]) and `light`.
  - u and v are in whole textures and repeat. v = 0 is the top of the image.
- **Building textures**, https://clanorb.com/images/tribes/maps/dangerouscrossing/interiors.png
- **Building lightmaps**, https://clanorb.com/images/tribes/maps/dangerouscrossing/lightmaps.png: multiply the texture by the lightmap at pixel (lightmap x, lightmap y + the placement's `light`).
- **Shapes**, https://clanorb.com/data/tribes/base/shapes.bin: the same layout as the buildings file and shared by every map, but vertices are in game axes (z up) and relative to a part. The tenth float is the part's number in `shapes[name].nodes`. Rotate by the node's quaternion `rot` (x, y, z, w), add its `pos`, then do the same with each `parent` until it is -1.
- **Shape textures** in this map's palette, https://clanorb.com/images/tribes/base/shapes/lush.day.png: 256 × 256 px cells, 8 to a row.

This Node script (18 or later, no packages, saved as `.mjs`) downloads the files and writes `dangerouscrossing.obj`: one terrain block and every building in place, in game axes (z up). Materials are named `tile_<number>` and `layer_<number>` after the tables in section 7, and each expects its own cell of the image as a repeating texture.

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
const ground = await get('https://clanorb.com/data/tribes/maps/dangerouscrossing/terrain.bin');
const heights = new Uint16Array(ground, 0, AREA);
const tiles = new Uint8Array(ground, AREA * 3, AREA);
const flags = new Uint8Array(ground, AREA * 4, AREA);
const corner = (i, j) => [
	ORIGIN + i * 8,
	ORIGIN + j * 8,
	15.73 + (heights[(j % SIZE) * SIZE + (i % SIZE)] / 65535) * 284.24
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

const file = await get('https://clanorb.com/data/tribes/maps/dangerouscrossing/interiors.bin');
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
writeFileSync('dangerouscrossing.obj', lines.join('\n'));
```

## 9. Terrain

- The ground is a grid of 256 × 256 squares of 8 m. Corner (i, j) is at x = -3072 + 8i, y = -3072 + 8j.
- The block repeats every 2048 m in both directions without end, so wrap i and j into 0 to 255.
- Heights run from 15.73 to 299.97 m and are linear between corners.
- There are no holes.

In the grids below, each row starts with its y and columns run west to east under their x. Rows run south to north down the page.

### Heights of the whole block, every 32 m

In whole meters.

```
y\x -3072 -3040 -3008 -2976 -2944 -2912 -2880 -2848 -2816 -2784 -2752 -2720 -2688 -2656 -2624 -2592 -2560 -2528 -2496 -2464 -2432 -2400 -2368 -2336 -2304 -2272 -2240 -2208 -2176 -2144 -2112 -2080 -2048 -2016 -1984 -1952 -1920 -1888 -1856 -1824 -1792 -1760 -1728 -1696 -1664 -1632 -1600 -1568 -1536 -1504 -1472 -1440 -1408 -1376 -1344 -1312 -1280 -1248 -1216 -1184 -1152 -1120 -1088 -1056
-3072: 181 177 163 169 173 186 207 194 199 181 183 189 207 221 238 235 229 223 208 212 215 226 245 231 234 215 215 220 236 249 264 260 252 232 202 193 181 178 183 154 143 110 95 85 88 86 87 68 46 48 39 51 60 78 105 97 107 95 102 114 137 156 179 181
-3040: 188 170 166 162 160 174 179 178 183 180 182 186 200 211 218 223 227 216 211 206 202 214 217 215 219 214 214 217 229 239 245 248 260 240 221 202 183 182 170 153 143 124 110 98 96 92 83 72 60 56 58 60 62 82 92 96 107 110 117 127 146 163 175 185
-3008: 176 176 160 153 143 155 168 170 168 177 175 185 187 187 199 205 205 213 205 197 184 195 207 207 203 211 207 216 216 215 226 239 248 247 230 208 181 178 175 161 143 137 118 112 99 83 80 69 54 68 67 66 60 78 97 104 107 122 125 140 148 154 172 176
-2976: 172 164 160 137 125 144 149 159 171 176 177 165 161 159 175 189 192 192 196 181 166 184 188 196 206 210 210 196 190 187 211 234 245 236 231 207 179 182 171 166 161 150 136 108 88 70 70 69 56 62 74 65 58 83 93 109 126 136 143 136 138 141 156 170
-2944: 174 165 142 130 110 124 131 148 158 170 156 150 146 150 153 179 184 183 168 164 152 165 170 185 194 205 188 181 175 188 200 234 247 237 213 200 180 178 169 170 164 161 130 108 88 77 64 74 64 70 61 64 59 79 91 113 128 146 137 136 138 141 144 169
-2912: 169 164 135 125 118 120 132 139 150 151 141 141 142 150 160 168 170 173 152 150 150 160 171 176 186 185 174 172 182 198 216 232 243 237 207 196 188 189 186 177 172 157 131 115 100 93 86 78 65 75 60 65 73 89 107 120 136 142 138 143 144 151 160 167
-2880: 162 155 137 131 130 129 122 134 139 134 125 130 122 137 152 154 154 155 145 146 153 160 161 171 174 168 158 171 171 195 218 229 236 229 210 203 201 199 190 187 176 155 130 120 96 95 94 80 64 72 69 77 91 105 112 130 140 140 137 142 133 147 161 163
-2848: 164 147 126 128 141 136 131 119 118 122 120 111 115 126 133 141 147 137 124 134 155 158 160 157 154 156 163 162 174 193 209 225 239 221 199 200 212 206 200 188 170 158 141 116 104 99 90 83 72 69 64 80 108 118 128 131 135 144 142 132 135 145 152 159
-2816: 164 150 135 141 149 141 123 115 101 106 101 105 102 106 124 132 137 131 124 137 153 153 143 142 137 150 154 166 171 184 209 226 240 224 209 213 220 211 192 183 169 158 137 125 106 95 96 89 78 79 79 99 122 128 125 132 133 138 132 135 132 135 152 159
-2784: 166 152 137 143 142 134 124 102 96 89 97 92 98 106 108 121 130 124 117 130 137 137 135 121 132 143 159 163 177 193 203 225 242 227 211 216 214 206 194 172 165 157 148 128 118 110 96 93 86 87 87 107 121 128 133 126 128 130 137 132 137 144 145 158
-2752: 166 161 143 143 137 136 128 105 91 90 86 88 94 101 98 111 120 123 113 120 122 130 129 124 127 145 158 168 182 198 204 225 242 236 217 216 209 208 198 175 160 158 153 139 129 120 102 99 92 101 98 113 122 136 142 129 123 131 136 137 142 148 145 158
-2720: 157 148 139 127 125 116 111 102 92 92 87 81 84 83 87 107 102 101 99 95 101 100 113 121 129 147 159 171 182 190 202 230 234 224 214 201 198 188 183 172 161 160 154 147 134 117 106 110 89 95 100 103 116 122 126 125 124 133 136 139 141 140 144 162
-2688: 157 144 134 127 111 97 103 107 108 86 72 67 60 65 72 88 93 87 85 86 78 82 105 127 146 142 145 158 168 182 197 222 235 220 209 202 185 170 175 177 178 155 140 134 126 115 106 107 95 97 102 110 108 103 118 130 140 127 121 125 127 131 137 153
-2656: 149 138 126 113 101 106 109 124 115 92 54 54 63 56 62 82 75 73 68 63 68 91 112 144 153 148 128 146 172 182 197 226 227 218 204 191 178 182 184 198 185 162 122 122 130 121 112 116 94 98 100 102 98 112 124 147 147 133 103 113 130 131 137 157
-2624: 140 130 110 105 103 116 125 133 117 79 48 48 58 52 60 73 57 54 42 55 71 101 129 154 156 135 122 140 168 179 205 226 218 210 191 186 183 194 203 208 188 149 117 116 125 118 126 122 90 95 90 93 100 122 140 157 149 119 98 106 125 128 145 156
-2592: 146 125 107 101 110 129 125 118 99 64 54 49 59 61 69 61 53 40 40 52 79 115 129 140 139 121 129 141 169 189 214 224 225 206 189 185 193 211 203 193 171 134 123 117 126 128 135 126 102 96 87 90 107 135 139 142 132 105 103 107 126 137 153 154
-2560: 153 139 116 113 107 111 122 100 96 69 61 58 66 71 79 66 51 55 50 64 77 97 127 122 135 126 136 150 177 199 225 230 232 220 199 197 193 193 201 175 168 140 131 127 134 138 145 131 115 111 96 101 105 117 137 123 128 110 111 116 133 146 163 159
-2528: 171 152 139 126 114 119 114 104 100 88 80 75 79 82 79 74 69 49 54 59 65 87 100 107 121 127 137 149 171 191 206 219 232 214 203 192 179 183 174 161 153 150 141 135 138 149 145 140 132 133 128 124 112 125 129 127 132 129 130 133 146 157 163 167
-2496: 169 169 153 137 117 120 124 116 105 105 93 94 86 77 80 76 68 67 49 51 49 69 91 101 107 125 131 149 159 168 189 202 211 213 199 182 160 162 166 154 139 148 145 144 136 135 147 140 130 149 152 135 114 126 139 140 137 146 143 152 153 153 165 169
-2464: 176 168 164 141 119 129 125 126 128 123 116 94 81 69 76 81 75 65 61 37 32 60 73 92 112 125 134 130 135 141 166 188 200 193 188 164 141 151 145 145 144 148 148 135 121 118 132 144 136 146 153 139 117 135 140 149 160 164 165 152 148 145 160 174
-2432: 189 180 157 145 125 130 127 135 135 138 114 99 86 80 75 91 87 77 53 40 19 42 56 82 100 121 115 117 121 134 146 180 193 183 159 146 126 130 127 133 134 144 129 122 117 119 120 144 147 148 135 132 122 136 142 158 167 179 164 157 152 156 159 184
-2400: 194 190 160 150 143 145 149 146 148 139 120 110 102 101 101 100 93 87 57 46 38 38 59 74 94 109 108 116 125 142 159 176 180 175 144 133 125 126 139 148 142 150 140 138 118 137 144 149 137 151 132 131 131 151 163 169 180 180 170 168 169 177 185 193
-2368: 198 192 173 167 166 166 158 161 156 142 124 120 102 108 113 107 97 89 70 63 60 59 50 70 83 93 99 112 113 136 159 164 165 158 139 131 130 131 136 128 130 134 149 132 105 128 150 138 125 136 138 138 143 161 173 184 188 183 174 178 169 183 197 200
-2336: 211 194 173 175 188 183 178 166 156 150 139 121 115 117 115 114 110 91 69 70 82 76 70 57 64 83 96 101 113 133 142 152 159 141 119 121 133 127 121 108 96 129 129 133 130 140 142 135 125 122 122 135 154 169 182 190 188 191 189 179 182 192 199 206
-2304: 222 208 193 199 206 198 180 172 159 154 140 135 123 118 126 124 121 105 89 94 101 91 72 63 49 68 78 96 108 114 134 144 151 136 121 125 132 123 104 95 81 93 95 128 130 135 138 137 120 119 118 139 162 173 174 185 191 195 190 193 189 193 210 217
-2272: 234 220 206 211 210 203 193 171 165 158 156 142 139 137 130 134 133 118 102 107 104 96 85 62 55 70 92 102 116 133 136 152 145 130 115 119 117 109 98 78 74 95 104 107 122 127 136 128 127 133 133 154 156 168 176 173 186 199 205 200 205 213 214 226
-2240: 245 240 222 222 216 215 207 185 170 170 166 158 154 152 140 144 144 137 118 117 110 108 99 76 60 82 100 110 124 140 146 143 137 131 112 111 104 103 93 88 75 91 107 98 93 114 126 133 136 150 151 154 151 170 180 177 181 200 215 216 221 227 224 237
-2208: 247 238 229 217 215 206 201 192 182 182 177 171 164 154 150 160 146 135 125 112 109 99 93 83 72 94 105 115 127 134 130 140 120 110 100 89 82 82 72 75 77 93 95 97 89 102 117 147 137 146 144 139 139 150 164 174 183 202 216 229 231 229 233 252
-2176: 258 244 235 228 212 198 204 207 209 187 173 168 161 157 154 161 157 142 131 123 106 91 96 98 99 93 95 106 115 111 113 117 95 95 87 83 72 56 72 82 89 77 68 70 72 86 104 130 146 139 136 136 126 131 156 179 200 197 201 215 227 232 238 254
-2144: 261 250 237 224 212 218 221 235 227 204 166 166 175 168 164 176 159 148 134 120 107 113 115 129 119 120 98 115 121 112 109 120 96 82 69 66 57 69 76 98 96 87 52 66 78 99 116 147 138 146 140 134 117 141 163 197 207 203 184 203 231 243 248 268
-2112: 262 252 232 227 225 238 248 256 239 201 171 170 181 175 183 186 161 150 129 123 119 133 144 151 133 120 114 110 117 110 117 112 79 68 54 58 56 67 71 108 99 68 50 53 70 96 136 146 129 138 137 126 119 151 179 206 209 190 178 197 226 239 267 278
-2080: 279 258 240 234 243 262 258 252 233 197 187 182 192 195 202 195 178 156 137 130 137 158 154 149 129 118 113 113 120 121 121 123 98 76 48 53 63 82 91 96 69 65 60 72 91 124 133 144 135 133 122 123 126 165 179 192 192 175 185 198 227 249 276 287
-2048: 296 283 260 257 251 254 266 244 240 213 205 202 210 215 223 211 195 181 156 152 146 150 163 141 138 116 113 115 129 124 122 122 118 91 63 60 62 75 93 81 81 71 69 87 115 122 130 138 142 135 119 123 124 146 177 174 189 181 192 208 235 259 286 293
-2016: 297 286 273 260 248 253 248 238 234 222 214 209 214 216 213 209 203 183 169 156 143 148 144 135 130 132 129 129 130 141 129 136 119 103 77 79 57 80 77 85 78 89 96 105 112 140 142 157 147 148 142 136 121 145 159 167 183 190 201 215 238 260 276 290
-1984: 278 285 277 261 241 244 248 240 229 229 217 218 210 202 205 200 192 191 174 156 135 139 144 135 123 137 139 136 126 125 137 121 101 104 90 76 54 66 82 82 82 96 101 105 102 126 153 146 133 152 155 136 113 135 159 169 177 196 204 223 235 245 267 275
-1952: 267 266 270 255 233 243 239 240 242 237 229 208 195 183 190 195 189 179 175 151 127 138 133 133 134 143 141 125 108 105 119 130 112 106 96 66 44 97 100 107 94 100 106 105 106 134 153 138 128 138 144 130 105 134 149 169 190 205 216 213 219 226 245 262
-1920: 262 260 245 241 229 233 231 238 239 242 218 203 189 184 179 195 191 181 157 144 123 127 123 129 129 138 119 109 102 103 103 126 128 113 83 64 37 85 116 108 109 125 126 130 123 137 160 126 127 127 114 111 101 125 141 167 187 209 204 208 214 220 226 254
-1888: 250 253 231 229 229 239 242 239 241 233 214 204 196 195 195 194 187 181 150 139 131 132 134 130 131 128 115 110 106 118 124 129 119 126 89 82 70 131 132 131 130 137 141 135 139 141 123 128 113 127 107 107 109 130 152 168 189 200 200 209 213 223 235 245
-1856: 236 237 227 228 235 241 241 244 240 225 208 203 186 191 197 190 180 173 153 146 144 142 134 135 129 121 109 108 94 112 131 121 108 112 105 102 104 122 130 118 128 124 136 152 133 131 128 114 97 109 110 113 121 140 151 173 187 192 193 201 195 212 229 234
-1824: 231 222 208 218 239 242 244 240 229 224 213 195 188 190 188 187 183 165 143 144 156 150 143 131 119 119 111 97 94 109 110 113 105 99 90 113 119 142 126 108 89 90 94 102 101 120 98 101 89 91 90 111 133 147 161 168 177 190 191 184 190 204 213 224
-1792: 224 218 211 224 239 239 228 228 222 218 204 198 186 181 189 188 184 168 153 157 164 155 136 127 112 111 100 98 89 88 99 101 101 98 94 111 130 118 97 89 74 72 67 69 65 65 77 80 80 85 89 114 141 152 153 164 170 177 174 181 180 187 206 217
-1760: 219 213 206 219 226 226 223 209 210 211 209 195 192 190 183 187 186 171 155 160 158 149 138 115 112 109 110 100 100 102 98 105 108 105 101 118 120 117 104 82 67 71 77 72 73 79 76 84 82 88 92 117 135 146 155 152 158 163 172 170 178 189 193 208
-1728: 212 215 204 212 214 221 220 205 198 205 209 201 197 195 183 187 187 180 161 160 153 151 142 123 112 115 114 110 110 111 103 110 113 119 112 115 111 116 112 85 64 75 82 79 81 86 82 84 83 97 98 117 130 148 159 148 146 157 164 168 176 186 186 201
-1696: 197 195 193 189 195 193 197 195 192 200 202 204 197 187 182 193 179 168 158 145 142 132 131 125 118 122 120 118 114 108 106 120 109 111 105 96 96 92 91 84 68 79 82 84 83 80 77 90 75 84 94 102 118 129 136 138 140 152 158 164 169 170 177 199
-1664: 190 184 182 183 174 168 181 192 202 188 180 183 183 179 177 184 179 165 154 146 129 118 128 135 140 122 110 109 105 104 105 116 115 104 97 93 79 68 77 83 87 74 67 70 71 69 68 78 75 81 90 102 105 103 121 136 149 139 136 143 147 155 164 183
-1632: 175 172 167 161 157 170 181 203 202 186 156 164 180 180 177 188 172 160 147 132 124 132 139 157 152 133 98 102 114 110 110 125 112 104 94 84 75 82 88 106 99 85 54 63 74 69 68 82 68 76 82 88 88 105 120 146 149 138 111 124 144 148 157 180
-1600: 159 156 144 147 152 173 190 205 197 166 143 150 168 170 186 188 163 152 131 130 131 147 160 172 159 124 97 100 114 111 123 129 108 100 83 81 82 97 110 120 106 76 54 56 69 66 77 82 59 68 67 73 83 108 129 149 144 118 99 110 132 138 158 172
-1568: 158 145 134 136 152 179 182 184 172 144 142 144 162 172 187 187 170 148 133 131 143 166 165 162 147 115 108 106 120 126 137 132 119 101 85 83 94 116 114 111 94 67 59 57 70 75 85 80 65 63 57 63 84 114 122 127 120 96 98 104 126 140 159 163
-1536: 158 152 136 141 143 154 173 158 162 142 142 146 162 175 190 185 178 168 148 148 146 153 168 149 148 125 120 120 132 141 152 143 131 120 100 99 97 102 117 97 96 72 66 66 77 84 95 85 73 71 59 68 74 89 113 102 109 94 98 106 126 143 162 161
-1504: 169 157 152 147 142 155 158 155 158 154 154 156 168 178 183 186 190 179 169 160 152 160 158 151 151 142 138 136 144 150 151 150 148 132 121 111 102 110 107 100 99 89 84 82 89 94 94 92 80 76 75 74 74 90 97 98 106 106 109 116 132 146 155 162
-1472: 160 167 159 150 138 148 160 159 156 163 159 167 168 166 177 182 183 191 182 170 153 159 167 162 155 158 150 154 150 144 151 150 145 148 134 121 103 109 116 111 102 105 96 99 94 88 94 83 68 83 81 77 69 83 99 103 103 115 115 127 132 134 149 156
-1440: 159 158 162 147 132 150 153 162 171 174 174 160 154 150 166 181 184 183 188 172 154 167 166 171 176 175 171 152 143 135 145 153 151 145 144 124 104 117 115 119 124 122 117 98 87 78 79 77 64 71 82 74 63 85 92 105 119 126 130 120 118 118 137 154
-1408: 164 162 147 142 131 143 148 163 171 182 165 157 152 156 159 185 190 189 174 170 158 166 167 178 182 189 168 156 146 144 142 162 161 155 135 125 109 116 116 126 130 136 114 101 91 79 67 77 66 72 64 66 62 78 87 106 119 133 121 117 116 122 128 156
-1376: 162 165 143 141 141 151 162 167 176 175 164 161 163 171 180 188 190 194 172 170 171 180 187 188 193 188 173 166 162 164 167 169 166 164 137 130 126 130 136 136 141 135 119 111 97 89 82 75 61 71 57 62 69 86 101 110 123 127 119 121 125 135 147 157
-1344: 158 159 149 150 157 164 164 174 177 170 160 165 157 172 186 189 188 190 179 181 188 195 195 201 200 189 175 174 160 169 178 175 168 164 149 145 147 149 144 149 148 136 121 110 86 85 84 71 54 63 59 68 82 96 103 117 124 122 116 123 117 134 151 157
-1312: 164 154 141 150 171 174 176 172 169 171 169 160 164 175 182 190 195 186 173 183 204 207 209 206 198 196 189 174 171 177 178 180 180 165 147 152 167 165 163 154 146 143 126 101 88 84 75 67 57 54 48 65 93 103 112 115 116 123 123 117 122 136 145 156
-1280: 167 160 153 166 182 181 171 170 164 169 165 168 165 170 187 195 201 194 187 201 216 216 206 206 200 199 188 186 177 176 187 189 189 177 165 174 184 179 164 158 147 137 116 104 85 74 75 67 57 57 57 78 100 107 104 111 112 119 117 123 122 129 149 159
-1248: 172 165 158 172 178 178 176 161 165 167 174 170 176 184 185 198 207 201 194 208 214 215 212 198 200 201 203 192 192 194 190 197 200 189 177 185 187 182 175 155 143 129 121 101 91 83 68 66 59 60 60 80 94 101 106 98 107 115 125 123 131 141 145 161
-1216: 175 177 167 174 176 183 182 169 164 173 178 180 186 193 190 203 212 215 204 212 214 221 221 206 200 207 211 207 206 207 199 206 209 207 191 194 191 193 187 159 137 130 120 106 96 87 68 66 59 68 65 80 89 103 109 102 102 116 127 131 139 148 148 164
-1184: 169 168 166 162 167 166 171 171 170 180 184 187 190 189 193 213 208 207 206 202 207 206 210 208 205 214 216 218 215 208 207 221 210 203 197 188 188 182 171 155 138 132 121 108 95 78 67 71 50 56 61 64 77 83 93 98 103 118 127 136 141 143 150 172
-1152: 173 167 165 165 157 152 168 180 191 179 173 178 180 185 192 209 213 208 206 207 198 192 206 217 227 213 206 209 210 209 210 220 219 209 201 197 184 163 163 160 155 127 105 94 80 70 61 61 50 52 57 65 63 64 85 103 120 113 112 122 130 138 147 165
-1120: 168 165 160 154 152 166 179 203 203 190 161 171 189 191 197 217 210 207 203 198 193 206 218 240 239 224 193 202 218 218 219 233 221 213 203 192 174 173 169 177 162 133 88 82 84 70 60 65 42 46 49 50 53 73 91 121 126 119 95 110 134 141 149 172
-1088: 162 159 147 151 158 181 200 217 210 181 160 169 189 192 210 222 206 204 192 194 200 221 238 254 246 215 193 200 218 220 236 242 221 213 196 184 176 182 186 187 164 119 82 75 79 67 69 65 33 38 33 42 55 83 107 130 128 105 89 104 129 137 161 175
-1056: 171 158 149 153 171 199 204 207 198 171 171 175 194 206 223 225 217 204 194 196 212 239 243 244 233 205 203 206 224 234 250 249 236 218 193 181 183 196 185 172 147 105 88 76 80 76 77 63 39 33 30 39 63 97 107 115 111 90 95 105 129 147 169 176
```

### Heights of the play area, every 8 m

Full detail, in decimeters (234 is 23.4 m).

```
y\x -104 -96 -88 -80 -72 -64 -56 -48 -40 -32 -24 -16 -8 0 8 16 24 32 40 48 56 64 72 80 88 96 104 112 120 128 136 144 152 160 168 176 184 192 200 208 216 224 232 240 248 256 264 272 280 288 296 304 312 320 328 336 344 352 360 368 376 384 392 400 408 416 424 432 440 448 456 464 472 480 488 496 504
-432: 1540 1547 1603 1663 1681 1710 1737 1813 1831 1901 1967 1979 1993 2062 2040 2031 2025 2018 2037 2011 2005 1986 1933 1839 1810 1732 1667 1642 1582 1511 1515 1530 1536 1578 1568 1520 1526 1521 1539 1532 1514 1516 1497 1474 1424 1466 1462 1440 1460 1463 1461 1454 1430 1416 1467 1435 1416 1406 1379 1336 1324 1282 1275 1284 1284 1268 1301 1337 1328 1331 1332 1381 1350 1370 1387 1350 1314
-424: 1465 1463 1533 1613 1655 1668 1702 1735 1803 1905 1933 1929 1975 2013 2009 1982 1962 1975 1967 1962 1967 1941 1875 1812 1761 1685 1605 1596 1536 1483 1464 1462 1474 1546 1528 1516 1500 1470 1493 1476 1454 1483 1485 1475 1456 1457 1482 1477 1471 1468 1444 1407 1392 1457 1466 1439 1394 1362 1332 1331 1315 1241 1223 1244 1233 1208 1255 1308 1323 1310 1318 1324 1366 1418 1397 1344 1340
-416: 1386 1411 1463 1564 1592 1655 1704 1711 1777 1883 1904 1933 1971 1998 2000 1989 1949 1928 1909 1905 1905 1884 1810 1764 1706 1644 1572 1508 1447 1414 1395 1383 1454 1505 1480 1487 1482 1450 1448 1452 1425 1450 1467 1472 1440 1441 1459 1467 1462 1477 1454 1433 1431 1484 1454 1403 1377 1352 1312 1310 1264 1212 1212 1191 1178 1179 1205 1279 1281 1318 1341 1321 1361 1440 1412 1391 1380
-408: 1352 1351 1408 1473 1532 1596 1664 1684 1771 1860 1893 1922 1948 2000 1963 1975 1972 1915 1879 1847 1826 1788 1755 1716 1657 1639 1526 1431 1365 1318 1311 1352 1430 1462 1446 1452 1428 1358 1356 1376 1381 1409 1442 1458 1429 1431 1444 1444 1435 1444 1476 1472 1458 1448 1431 1399 1369 1338 1300 1253 1217 1168 1185 1175 1167 1141 1171 1209 1243 1280 1321 1315 1376 1439 1445 1425 1401
-400: 1328 1334 1369 1407 1504 1548 1619 1667 1762 1844 1898 1917 1973 1980 1955 1976 1930 1860 1844 1802 1754 1705 1674 1660 1623 1562 1466 1363 1325 1279 1253 1296 1354 1397 1406 1404 1374 1296 1311 1324 1306 1348 1403 1439 1417 1406 1417 1431 1444 1452 1458 1461 1447 1426 1370 1329 1293 1293 1285 1226 1213 1185 1180 1173 1165 1145 1153 1165 1235 1253 1297 1320 1388 1444 1471 1464 1470
-392: 1324 1348 1366 1366 1431 1491 1576 1658 1753 1833 1855 1902 1943 1966 1948 1914 1878 1856 1862 1765 1707 1649 1582 1595 1591 1516 1410 1339 1296 1231 1258 1281 1320 1357 1362 1375 1332 1265 1288 1274 1297 1338 1368 1410 1400 1363 1381 1406 1437 1472 1444 1425 1381 1354 1288 1237 1228 1240 1232 1194 1198 1180 1192 1170 1182 1180 1171 1144 1183 1216 1276 1332 1400 1453 1449 1470 1485
-384: 1329 1335 1353 1368 1392 1456 1584 1642 1728 1797 1796 1848 1881 1932 1908 1875 1829 1834 1808 1738 1664 1594 1543 1534 1533 1463 1381 1335 1306 1259 1284 1295 1318 1296 1329 1358 1289 1269 1280 1286 1309 1332 1346 1375 1371 1341 1369 1401 1426 1440 1393 1354 1331 1285 1239 1170 1180 1217 1194 1161 1162 1168 1211 1220 1208 1188 1179 1167 1165 1203 1305 1336 1395 1438 1411 1436 1444
-376: 1365 1348 1372 1376 1417 1502 1580 1670 1750 1790 1802 1837 1863 1872 1852 1831 1781 1765 1733 1695 1647 1590 1538 1497 1470 1417 1376 1332 1315 1284 1277 1320 1315 1299 1336 1340 1316 1332 1370 1382 1380 1377 1394 1408 1387 1358 1420 1466 1472 1442 1392 1354 1368 1333 1243 1197 1199 1240 1259 1214 1227 1189 1233 1265 1268 1226 1222 1200 1215 1274 1325 1389 1442 1456 1442 1450 1450
-368: 1368 1382 1378 1428 1482 1565 1603 1646 1730 1783 1818 1842 1816 1843 1817 1791 1737 1694 1678 1631 1603 1544 1498 1447 1413 1389 1361 1328 1297 1281 1268 1307 1308 1316 1370 1382 1356 1365 1411 1444 1408 1398 1427 1430 1391 1384 1458 1514 1507 1463 1416 1393 1395 1346 1291 1268 1257 1260 1297 1297 1245 1195 1238 1285 1296 1284 1253 1277 1305 1361 1373 1389 1447 1474 1482 1480 1411
-360: 1342 1376 1401 1447 1507 1609 1669 1680 1732 1795 1802 1800 1831 1844 1790 1796 1742 1695 1652 1594 1543 1488 1413 1364 1343 1343 1317 1287 1270 1257 1274 1288 1290 1305 1373 1375 1367 1366 1411 1436 1447 1438 1465 1435 1402 1403 1463 1509 1526 1489 1428 1423 1407 1391 1348 1324 1312 1321 1324 1291 1239 1221 1237 1268 1295 1303 1301 1321 1354 1430 1464 1448 1474 1511 1491 1445 1432
-352: 1339 1418 1442 1458 1522 1593 1665 1711 1751 1759 1764 1795 1826 1801 1788 1790 1771 1747 1657 1590 1537 1443 1400 1385 1347 1334 1288 1270 1265 1255 1244 1254 1257 1263 1302 1336 1371 1393 1418 1445 1468 1478 1483 1443 1415 1415 1457 1496 1513 1500 1481 1446 1439 1397 1361 1351 1348 1383 1329 1252 1199 1177 1203 1261 1284 1369 1367 1356 1394 1439 1484 1504 1518 1491 1464 1438 1400
-344: 1338 1414 1461 1506 1547 1576 1598 1667 1722 1726 1725 1750 1749 1718 1725 1747 1761 1741 1674 1562 1512 1460 1446 1412 1379 1323 1288 1277 1253 1268 1269 1247 1276 1288 1332 1355 1376 1394 1434 1462 1474 1466 1475 1459 1431 1412 1458 1503 1514 1492 1525 1494 1464 1420 1375 1360 1384 1376 1336 1243 1152 1091 1172 1231 1274 1357 1410 1430 1443 1447 1443 1485 1514 1464 1427 1392 1343
-336: 1341 1378 1454 1506 1571 1587 1592 1630 1656 1670 1657 1673 1666 1652 1671 1699 1703 1673 1643 1570 1502 1464 1469 1428 1380 1344 1309 1289 1296 1311 1313 1269 1268 1283 1332 1350 1368 1386 1426 1448 1426 1411 1440 1446 1424 1390 1436 1482 1478 1438 1495 1531 1505 1461 1454 1456 1399 1358 1288 1194 1128 1085 1178 1241 1269 1313 1395 1454 1492 1482 1461 1473 1455 1418 1379 1342 1292
-328: 1335 1375 1433 1490 1582 1614 1629 1600 1610 1621 1613 1632 1622 1635 1607 1608 1624 1626 1615 1515 1462 1442 1421 1402 1379 1340 1321 1274 1278 1297 1283 1282 1293 1304 1327 1345 1360 1377 1400 1386 1360 1350 1383 1397 1398 1362 1393 1426 1420 1387 1424 1461 1493 1462 1466 1437 1388 1330 1264 1172 1097 1086 1157 1221 1254 1301 1366 1429 1529 1534 1522 1450 1416 1387 1353 1314 1274
-320: 1310 1360 1422 1488 1546 1591 1588 1590 1619 1639 1600 1603 1646 1652 1608 1605 1579 1577 1551 1469 1425 1386 1335 1344 1358 1315 1306 1311 1305 1296 1273 1282 1294 1308 1328 1340 1349 1360 1340 1303 1288 1284 1299 1297 1327 1303 1293 1324 1325 1340 1356 1403 1436 1488 1436 1389 1371 1321 1254 1176 1093 1052 1107 1178 1234 1277 1346 1419 1484 1499 1486 1448 1413 1382 1342 1307 1268
-312: 1268 1340 1423 1456 1520 1532 1561 1577 1584 1617 1617 1629 1646 1618 1594 1571 1531 1511 1468 1412 1362 1323 1298 1299 1314 1303 1273 1307 1317 1310 1260 1265 1299 1311 1336 1338 1335 1336 1356 1315 1289 1280 1291 1279 1295 1214 1233 1260 1286 1310 1339 1373 1411 1431 1457 1435 1408 1343 1297 1236 1156 1090 1146 1219 1275 1297 1418 1459 1530 1491 1466 1435 1405 1379 1343 1308 1268
-304: 1270 1357 1382 1420 1464 1482 1511 1548 1534 1538 1612 1626 1616 1633 1579 1540 1486 1467 1443 1382 1333 1289 1285 1257 1253 1245 1244 1257 1265 1289 1283 1258 1300 1301 1351 1336 1311 1311 1312 1311 1273 1205 1214 1233 1191 1098 1123 1230 1272 1321 1329 1371 1388 1390 1395 1463 1414 1338 1322 1293 1227 1170 1220 1285 1327 1353 1417 1494 1479 1463 1443 1419 1392 1366 1339 1308 1274
-296: 1300 1369 1361 1392 1428 1470 1507 1497 1497 1511 1595 1628 1638 1635 1578 1525 1480 1436 1386 1364 1285 1239 1252 1229 1213 1191 1197 1228 1253 1301 1324 1291 1283 1281 1318 1290 1280 1278 1307 1294 1247 1132 1130 1113 1084 1038 1080 1148 1255 1289 1335 1350 1376 1385 1350 1374 1390 1317 1322 1312 1281 1240 1290 1334 1377 1405 1436 1440 1449 1438 1424 1405 1381 1351 1333 1308 1278
-288: 1265 1325 1339 1375 1393 1415 1466 1475 1504 1519 1572 1577 1601 1593 1531 1513 1461 1411 1345 1322 1247 1194 1205 1230 1235 1205 1212 1211 1263 1326 1377 1344 1307 1269 1272 1241 1245 1206 1237 1221 1135 1080 1013 1000 1012 964 1039 1089 1224 1286 1298 1285 1288 1290 1278 1282 1320 1328 1342 1335 1309 1297 1331 1359 1376 1398 1415 1423 1425 1417 1410 1395 1373 1353 1330 1303 1274
-280: 1197 1231 1273 1297 1335 1377 1405 1435 1468 1494 1528 1571 1597 1565 1491 1457 1425 1384 1342 1323 1255 1234 1222 1237 1254 1252 1236 1239 1291 1360 1403 1369 1268 1232 1247 1237 1212 1160 1168 1152 1118 1056 995 987 976 936 1002 1088 1177 1196 1203 1225 1225 1215 1301 1305 1369 1362 1379 1380 1356 1344 1378 1397 1393 1396 1404 1410 1411 1408 1401 1390 1374 1354 1329 1299 1267
-272: 1150 1211 1241 1274 1327 1369 1382 1411 1427 1459 1508 1552 1581 1538 1489 1432 1380 1371 1299 1291 1272 1238 1205 1218 1236 1260 1296 1309 1351 1381 1369 1317 1259 1246 1236 1197 1175 1138 1126 1128 1079 1023 986 954 948 872 988 1065 1095 1097 1084 1123 1140 1129 1234 1344 1344 1365 1390 1398 1379 1364 1397 1411 1394 1387 1393 1398 1399 1400 1395 1388 1376 1356 1329 1297 1259
-264: 1118 1167 1222 1264 1305 1350 1371 1415 1423 1420 1501 1548 1542 1516 1455 1415 1370 1349 1297 1259 1240 1203 1148 1196 1225 1254 1310 1340 1368 1369 1330 1314 1274 1259 1239 1198 1139 1076 1080 1089 1052 991 950 918 885 841 938 985 990 1008 1015 1030 1059 1045 1171 1268 1344 1344 1356 1360 1355 1343 1378 1386 1367 1365 1377 1387 1388 1388 1390 1390 1381 1360 1334 1298 1253
-256: 1108 1143 1188 1252 1315 1339 1339 1415 1426 1439 1493 1546 1521 1514 1445 1379 1365 1363 1315 1235 1216 1205 1171 1201 1223 1253 1295 1332 1366 1322 1292 1299 1251 1231 1232 1161 1067 1041 1051 1049 1011 952 903 843 832 807 853 915 949 928 920 933 939 951 1045 1150 1219 1277 1303 1313 1310 1303 1339 1343 1325 1353 1372 1383 1383 1383 1382 1378 1374 1370 1346 1310 1253
-248: 1116 1200 1235 1294 1334 1327 1350 1411 1430 1474 1519 1584 1579 1532 1455 1400 1382 1364 1343 1282 1264 1239 1206 1176 1191 1226 1286 1307 1307 1266 1249 1229 1193 1177 1165 1104 1041 1006 1031 1019 946 892 868 820 759 805 885 954 966 929 928 967 961 975 1075 1157 1226 1244 1279 1304 1307 1301 1342 1358 1348 1356 1372 1385 1387 1379 1373 1368 1365 1368 1346 1315 1272
-240: 1137 1214 1251 1325 1345 1327 1356 1400 1448 1468 1555 1581 1587 1524 1439 1396 1381 1336 1330 1282 1272 1227 1206 1145 1154 1196 1242 1255 1252 1221 1200 1174 1141 1141 1096 1075 1025 979 1007 946 907 897 878 856 774 753 850 917 939 936 966 994 991 995 1097 1194 1181 1195 1241 1282 1294 1292 1342 1366 1347 1349 1365 1379 1384 1374 1365 1357 1350 1350 1332 1311 1283
-232: 1204 1268 1302 1338 1356 1323 1324 1412 1459 1475 1544 1542 1544 1496 1449 1412 1355 1304 1296 1240 1224 1204 1179 1145 1139 1166 1212 1212 1230 1208 1169 1123 1086 1064 1062 1043 1014 979 984 911 879 827 858 835 780 746 802 863 936 935 966 987 1005 1027 1135 1167 1108 1116 1164 1221 1250 1265 1312 1326 1317 1321 1338 1359 1376 1367 1357 1344 1328 1312 1301 1295 1285
-224: 1258 1326 1309 1344 1367 1364 1364 1437 1504 1515 1506 1505 1489 1451 1436 1408 1351 1303 1274 1239 1179 1146 1155 1148 1142 1194 1217 1223 1212 1172 1131 1083 1087 1089 1092 1042 996 978 955 826 823 777 813 821 782 743 794 856 908 945 962 967 995 1041 1103 1079 1072 1067 1104 1118 1146 1224 1223 1265 1306 1272 1295 1339 1373 1363 1351 1333 1312 1284 1286 1289 1287
-216: 1329 1363 1349 1362 1369 1401 1428 1470 1522 1490 1485 1468 1461 1457 1454 1396 1347 1291 1265 1236 1164 1120 1092 1093 1139 1224 1213 1192 1198 1143 1093 1083 1106 1086 1069 1045 1003 979 911 819 806 793 829 822 817 757 772 827 883 896 948 981 1026 1068 1080 1078 1062 1037 1025 1117 1187 1158 1239 1243 1292 1264 1326 1354 1373 1355 1343 1326 1308 1288 1289 1296 1303
-208: 1355 1375 1385 1358 1384 1402 1463 1502 1494 1469 1458 1444 1424 1453 1448 1397 1324 1290 1297 1229 1164 1108 1067 1063 1123 1199 1213 1196 1141 1097 1062 1044 1044 1042 1003 971 972 956 878 829 810 794 797 795 797 752 771 845 894 900 938 1024 1075 1081 1115 1096 1017 996 1036 1103 1092 1088 1172 1273 1267 1232 1307 1351 1342 1334 1326 1316 1309 1303 1307 1305 1322
-200: 1373 1404 1422 1393 1405 1431 1497 1492 1481 1467 1450 1409 1392 1380 1388 1381 1337 1308 1287 1214 1158 1137 1114 1087 1082 1151 1191 1175 1117 1049 1053 1039 1015 1007 977 953 970 938 904 871 857 829 799 775 762 758 771 833 866 915 953 997 1037 1079 1094 1030 1015 1001 1041 992 982 1002 1100 1197 1233 1203 1276 1284 1309 1302 1299 1303 1308 1319 1325 1318 1329
-192: 1393 1397 1420 1415 1439 1456 1430 1437 1424 1434 1439 1377 1379 1369 1368 1347 1357 1309 1243 1184 1140 1119 1094 1079 1085 1110 1098 1092 1081 1041 1027 1022 1040 1026 963 946 941 933 909 917 908 880 830 767 744 750 780 818 867 908 945 971 1005 1069 1028 996 1003 981 968 906 924 931 991 1086 1126 1144 1182 1192 1230 1262 1260 1290 1300 1333 1361 1322 1348
-184: 1385 1364 1386 1404 1428 1413 1415 1407 1397 1414 1425 1390 1393 1355 1310 1313 1298 1211 1194 1133 1103 1073 1048 1046 1088 1070 1044 996 979 974 952 1000 1034 997 961 898 911 893 900 895 878 872 859 797 744 775 807 849 895 907 934 973 991 1027 1021 1014 1005 987 969 908 942 924 992 1082 1100 1095 1131 1164 1229 1237 1287 1303 1315 1356 1390 1379 1405
-176: 1344 1388 1376 1385 1362 1349 1368 1414 1405 1396 1412 1402 1375 1320 1286 1253 1213 1185 1169 1102 1080 1046 1014 1014 1033 1015 971 925 892 918 923 941 943 910 866 851 852 865 857 839 817 847 848 809 742 776 849 883 892 917 928 962 961 978 995 1029 1025 1032 1003 952 964 936 992 1033 1043 1072 1105 1128 1154 1190 1257 1352 1366 1381 1419 1433 1429
-168: 1327 1342 1345 1323 1319 1320 1322 1378 1387 1416 1410 1360 1321 1271 1229 1193 1162 1138 1125 1086 1052 1017 983 958 964 932 913 896 852 850 867 867 884 831 821 829 808 813 763 762 750 775 824 802 749 788 854 858 879 925 936 938 942 941 975 1015 1025 1029 1028 1002 1001 918 944 982 1009 1039 1057 1084 1128 1178 1229 1333 1391 1443 1460 1434 1418
-160: 1318 1339 1278 1280 1279 1296 1321 1347 1366 1403 1388 1325 1271 1204 1160 1135 1119 1101 1061 1042 1015 999 955 911 909 893 905 904 851 823 794 816 827 817 808 784 728 719 740 762 765 752 798 806 747 769 797 848 882 930 928 917 943 951 934 954 954 966 1002 976 962 887 914 925 984 1020 1008 1058 1105 1171 1244 1320 1388 1473 1481 1441 1410
-152: 1303 1268 1231 1252 1241 1281 1274 1267 1290 1312 1282 1218 1173 1121 1079 1048 1043 1071 1015 1010 1001 951 894 883 889 906 919 893 867 813 754 726 707 732 739 699 673 688 745 817 809 761 766 750 740 759 774 810 865 911 921 901 942 933 901 917 880 855 906 896 890 868 887 925 952 966 977 1047 1085 1174 1215 1257 1329 1399 1461 1420 1399
-144: 1233 1191 1168 1221 1212 1225 1214 1236 1222 1211 1189 1126 1110 1064 1020 1016 1037 1034 965 975 966 916 896 879 896 909 911 881 847 816 718 654 611 590 642 615 639 665 767 841 839 774 782 772 781 825 839 819 831 865 889 880 885 827 863 861 818 803 809 813 801 792 848 886 900 906 932 1033 1073 1134 1172 1243 1278 1315 1386 1415 1422
-136: 1160 1157 1164 1159 1156 1129 1136 1165 1157 1163 1154 1075 1054 1006 923 939 988 990 948 927 905 906 884 867 874 876 854 850 838 787 726 679 599 556 580 592 622 683 767 826 824 794 783 815 869 867 852 838 819 811 822 805 782 738 813 813 755 727 718 705 710 733 795 830 843 889 945 989 1010 1046 1112 1173 1222 1284 1368 1381 1454
-128: 1096 1113 1132 1148 1137 1133 1123 1134 1156 1166 1112 1061 1022 947 918 885 922 946 943 905 904 872 843 822 822 832 827 800 749 718 691 676 638 559 584 591 655 718 776 806 815 818 818 878 895 894 889 881 809 771 737 712 685 676 711 735 736 703 721 715 731 721 751 775 797 862 930 995 1033 1037 1096 1137 1204 1304 1343 1385 1439
-120: 1114 1124 1104 1123 1156 1142 1144 1150 1170 1207 1135 1068 1002 944 894 885 892 900 905 865 870 817 794 798 797 800 780 718 615 637 649 669 635 598 641 664 711 761 813 825 841 836 844 899 931 923 928 882 826 769 741 688 634 621 651 677 671 692 730 743 747 747 748 759 846 904 933 1000 1082 1117 1167 1192 1280 1376 1397 1422 1449
-112: 1118 1102 1065 1093 1125 1148 1149 1148 1212 1239 1166 1071 988 924 918 850 852 861 846 807 810 767 767 772 765 778 732 634 563 609 645 681 626 616 675 691 766 800 813 819 825 830 887 951 974 966 941 910 875 865 732 656 591 588 625 646 658 671 735 759 787 795 798 769 852 913 925 1001 1082 1153 1203 1250 1363 1439 1458 1456 1411
-104: 1101 1086 1054 1072 1108 1130 1153 1216 1249 1247 1155 1068 987 918 912 893 863 837 808 778 750 749 743 742 734 727 694 576 555 581 648 663 624 653 696 713 759 786 810 829 860 913 981 992 993 970 963 884 875 879 749 622 539 532 579 622 631 686 719 755 801 784 790 807 858 928 944 1011 1095 1166 1238 1349 1431 1478 1478 1430 1387
-96: 1099 1117 1076 1052 1086 1089 1171 1214 1218 1205 1152 1097 1006 963 950 938 893 817 780 734 699 686 699 681 677 662 638 571 556 574 627 625 633 694 692 703 742 761 799 868 938 980 999 1007 982 958 917 880 873 867 711 600 530 516 546 578 617 657 715 745 796 784 793 823 874 990 997 1022 1063 1156 1286 1378 1431 1466 1451 1435 1383
-88: 1106 1103 1085 1071 1080 1110 1167 1194 1219 1169 1129 1052 977 952 956 915 876 843 759 711 662 627 617 629 568 576 579 593 577 577 633 641 657 697 684 714 763 799 831 868 941 1023 1045 982 968 956 920 903 883 769 643 566 505 504 514 531 578 636 685 726 782 791 801 859 892 972 1037 1071 1129 1208 1314 1389 1462 1451 1449 1411 1372
-80: 1124 1082 1108 1121 1134 1147 1158 1183 1196 1175 1125 1048 971 940 911 864 811 798 749 701 646 596 606 592 576 525 554 588 576 579 608 625 637 660 672 652 702 743 761 806 985 1067 1065 1003 984 975 947 926 831 716 599 535 504 497 497 505 531 571 614 670 711 748 779 864 906 947 1057 1152 1214 1276 1335 1409 1460 1478 1466 1427 1388
-72: 1112 1078 1102 1121 1143 1161 1155 1155 1146 1158 1105 1017 933 874 839 803 754 720 673 660 597 565 643 654 611 529 512 554 588 563 590 628 643 663 664 654 649 692 769 894 1040 1087 1075 1023 993 969 917 870 813 689 592 525 502 481 473 487 514 546 580 597 645 702 788 857 892 940 1047 1148 1253 1320 1363 1401 1430 1481 1466 1417 1371
-64: 1118 1099 1125 1120 1151 1172 1166 1160 1140 1121 1061 981 884 791 763 729 717 679 645 626 563 544 604 648 632 579 562 533 551 560 606 664 663 674 651 648 641 710 845 1025 1051 1078 1068 1052 1031 988 904 835 769 678 584 527 510 503 504 508 510 532 573 608 637 701 815 879 897 957 1067 1144 1258 1362 1394 1426 1445 1464 1442 1401 1342
-56: 1122 1125 1147 1177 1179 1167 1236 1233 1171 1144 1083 996 898 813 793 753 705 701 682 616 558 520 557 622 638 621 628 609 617 578 630 682 676 665 650 644 679 793 962 1011 1049 1082 1080 1063 1024 919 849 789 702 642 581 538 526 533 552 555 542 549 578 669 722 734 858 921 943 1026 1138 1245 1358 1343 1432 1467 1443 1455 1432 1383 1324
-48: 1141 1159 1188 1208 1205 1207 1255 1267 1214 1167 1089 1016 953 877 835 785 721 732 689 613 545 499 513 574 608 619 636 636 589 560 634 707 719 713 732 684 751 861 930 984 1014 1072 1059 1010 963 774 730 733 663 630 586 551 546 561 596 605 599 631 667 721 770 796 880 935 1003 1105 1216 1335 1356 1370 1437 1468 1454 1445 1406 1371 1347
-40: 1182 1180 1204 1204 1191 1202 1243 1246 1246 1188 1096 1056 1004 946 893 802 778 733 687 623 556 486 513 543 556 586 602 570 538 579 666 727 781 791 791 786 865 884 932 982 1003 1024 997 966 920 695 655 665 669 635 600 574 570 585 620 630 652 686 762 799 840 866 925 994 1088 1168 1276 1320 1314 1350 1411 1434 1453 1433 1380 1378 1365
-32: 1210 1209 1217 1221 1198 1208 1238 1279 1259 1231 1141 1114 1083 982 905 857 821 765 676 601 524 475 492 516 509 527 524 519 536 626 681 759 818 817 833 884 886 909 921 966 965 963 928 898 844 690 654 659 663 646 628 616 611 604 621 617 649 720 797 852 884 905 978 1075 1159 1238 1274 1303 1298 1327 1392 1453 1452 1444 1392 1404 1411
-24: 1249 1220 1213 1218 1223 1222 1253 1267 1268 1250 1220 1156 1121 1001 933 890 843 763 676 568 505 491 487 477 481 477 487 515 577 641 690 762 831 833 856 882 879 891 900 912 918 897 869 859 828 718 663 661 659 649 637 633 638 631 619 626 665 746 830 886 921 954 1040 1137 1230 1239 1257 1288 1317 1329 1394 1465 1447 1450 1439 1413 1417
-16: 1257 1218 1196 1206 1215 1194 1239 1254 1256 1256 1255 1254 1173 1084 1014 953 886 792 687 587 521 528 547 533 497 492 487 501 592 627 682 742 801 845 861 893 900 880 893 888 868 854 843 855 840 789 737 680 665 652 637 632 639 639 633 615 687 806 866 920 970 1023 1103 1213 1233 1224 1228 1263 1319 1301 1366 1400 1422 1441 1460 1479 1436
-8: 1246 1230 1189 1196 1202 1207 1201 1237 1214 1238 1259 1273 1244 1120 1063 987 927 833 745 613 555 589 624 586 569 561 503 512 564 607 657 690 765 791 850 879 896 908 889 863 861 846 835 814 829 804 747 703 687 668 646 635 643 647 648 666 751 833 894 956 1023 1096 1172 1207 1214 1220 1209 1240 1288 1279 1315 1369 1366 1410 1451 1484 1475
0: 1282 1240 1242 1236 1248 1225 1197 1218 1209 1218 1249 1248 1224 1183 1116 1039 971 911 810 625 602 627 675 652 633 597 568 536 567 621 652 706 751 754 822 894 899 931 915 871 842 814 800 801 835 809 785 763 741 708 675 660 673 689 711 773 826 870 913 994 1068 1145 1204 1233 1236 1217 1244 1264 1302 1304 1297 1337 1347 1376 1427 1445 1441
8: 1322 1334 1333 1319 1339 1282 1235 1244 1269 1259 1273 1262 1253 1199 1167 1093 1015 931 828 701 653 677 690 690 698 660 666 655 673 657 657 720 782 750 861 874 907 887 886 852 830 776 756 787 816 811 831 838 830 778 748 742 756 781 814 857 890 924 962 1049 1109 1172 1244 1280 1291 1324 1348 1360 1405 1374 1347 1375 1420 1430 1463 1471 1483
16: 1352 1354 1384 1379 1374 1317 1282 1287 1292 1287 1286 1302 1251 1167 1177 1154 1060 955 877 742 692 701 725 757 779 774 735 696 644 604 635 755 784 784 847 874 878 865 856 759 773 759 783 763 782 816 863 892 869 829 815 821 840 867 896 924 951 985 1030 1077 1090 1140 1233 1297 1328 1356 1412 1433 1453 1421 1406 1431 1455 1470 1489 1524 1491
24: 1382 1368 1385 1380 1371 1303 1314 1311 1315 1302 1332 1318 1255 1190 1175 1138 1079 962 924 836 711 731 757 759 778 786 751 689 588 610 671 751 781 787 856 854 836 806 779 769 777 815 809 800 764 767 856 900 891 862 861 876 900 927 952 972 997 1034 1064 1087 1108 1115 1205 1277 1343 1382 1425 1445 1462 1420 1450 1467 1491 1498 1547 1551 1506
32: 1320 1411 1393 1368 1344 1292 1305 1314 1357 1363 1320 1297 1252 1194 1155 1123 1059 1033 960 910 846 766 766 760 800 790 721 661 612 571 688 733 759 796 832 819 806 772 809 826 840 851 848 833 803 777 839 899 907 888 891 910 935 959 980 1000 1022 1051 1077 1098 1117 1123 1165 1197 1294 1395 1432 1446 1447 1421 1454 1482 1545 1570 1546 1541 1514
40: 1283 1348 1382 1373 1346 1293 1301 1352 1383 1323 1321 1270 1208 1147 1127 1060 1027 1016 981 963 908 801 786 783 809 770 716 640 567 617 677 708 750 777 774 786 764 778 834 843 853 856 858 834 832 779 796 867 892 888 906 931 957 980 1000 1018 1038 1062 1085 1095 1101 1114 1127 1163 1244 1350 1410 1444 1455 1435 1462 1533 1584 1542 1558 1525 1481
48: 1286 1302 1299 1339 1345 1331 1346 1407 1336 1298 1298 1229 1164 1111 1094 1040 1045 1015 996 986 929 862 850 830 815 769 685 572 588 615 664 709 716 736 736 732 750 807 839 846 835 861 878 861 866 837 819 853 884 888 919 948 973 995 1015 1031 1046 1063 1077 1076 1069 1062 1103 1166 1234 1305 1367 1429 1472 1486 1520 1601 1547 1527 1545 1495 1447
56: 1277 1297 1279 1325 1388 1382 1408 1355 1309 1280 1235 1193 1128 1075 1049 1032 1055 1051 1023 995 978 888 866 846 806 767 679 548 544 572 606 627 645 663 710 733 775 811 831 837 821 811 854 849 852 858 902 913 941 938 943 960 983 1006 1027 1040 1050 1057 1061 1055 1031 1014 1069 1123 1210 1277 1335 1415 1497 1549 1594 1559 1531 1520 1493 1469 1422
64: 1249 1253 1263 1282 1321 1369 1346 1282 1255 1211 1176 1156 1081 1010 988 1027 1029 1037 1025 1009 971 902 861 833 795 760 703 577 544 539 526 574 624 664 725 747 776 823 846 848 839 822 835 815 809 823 857 897 900 964 949 962 981 1011 1039 1049 1049 1046 1042 1031 1007 1023 1079 1128 1182 1256 1328 1401 1474 1535 1542 1511 1491 1462 1445 1443 1386
72: 1200 1230 1244 1242 1246 1287 1311 1262 1228 1157 1149 1138 1091 1021 1019 1027 1040 1059 1050 1020 1021 962 877 816 776 747 683 635 577 571 576 636 716 736 754 764 819 854 883 888 899 904 920 896 851 830 839 854 901 960 959 956 945 1014 1061 1050 1048 1047 1042 1027 1017 1033 1100 1157 1208 1279 1383 1450 1490 1510 1517 1500 1463 1366 1376 1383 1354
80: 1170 1154 1188 1225 1214 1215 1214 1262 1207 1203 1196 1135 1076 1072 1052 1046 1043 1038 1060 1037 1016 982 914 804 773 692 628 598 545 547 606 706 746 822 847 833 859 891 927 943 960 991 1011 999 922 893 913 918 939 960 947 948 963 998 1035 1047 1042 1039 1033 1022 1016 1016 1092 1180 1246 1306 1410 1491 1511 1492 1493 1484 1429 1370 1381 1338 1297
88: 1112 1088 1136 1187 1200 1185 1191 1196 1236 1265 1219 1142 1115 1080 1078 1054 1038 1053 1048 1028 1017 977 895 817 751 672 589 556 513 507 553 666 793 899 915 924 929 946 969 988 1012 1056 1084 1037 966 905 957 965 972 969 959 934 933 1012 1047 1047 1029 1023 1018 1028 1029 1007 1081 1184 1267 1323 1417 1492 1530 1502 1490 1449 1412 1389 1362 1303 1293
96: 1052 1053 1078 1150 1150 1185 1206 1185 1222 1300 1247 1203 1168 1122 1127 1119 1082 1063 1029 1010 994 959 869 808 735 659 583 515 476 443 511 614 800 966 962 988 1000 997 1011 1026 1044 1066 1082 1046 994 944 968 985 992 1001 1008 1005 1013 1057 1081 1083 1070 1051 1046 1047 1030 1056 1123 1207 1281 1344 1431 1497 1529 1525 1502 1452 1410 1382 1348 1321 1304
104: 1035 1006 1035 1071 1102 1138 1178 1170 1228 1289 1294 1250 1203 1181 1148 1161 1162 1089 1038 991 955 902 854 800 725 655 565 467 397 404 455 611 804 937 1023 1044 1043 1041 1049 1051 1054 1072 1089 1074 1031 992 1036 1057 1060 1063 1124 1148 1144 1131 1144 1152 1148 1132 1127 1113 1084 1107 1169 1240 1302 1367 1469 1546 1576 1561 1547 1505 1445 1350 1352 1326 1297
112: 1023 1001 1008 1018 1086 1103 1145 1165 1231 1286 1311 1302 1285 1219 1196 1220 1160 1074 1043 986 923 859 812 783 731 655 544 425 389 363 425 582 742 887 998 1065 1080 1081 1077 1065 1052 1063 1091 1085 1060 1026 1073 1125 1136 1139 1204 1244 1220 1185 1192 1204 1207 1199 1202 1178 1137 1153 1209 1266 1318 1375 1485 1574 1609 1591 1582 1536 1453 1325 1347 1336 1336
120: 1031 1028 1017 989 1026 1057 1115 1169 1235 1286 1280 1299 1313 1262 1246 1197 1147 1110 1100 988 915 842 760 758 738 648 527 441 384 315 457 582 722 861 968 1069 1115 1120 1104 1078 1053 1067 1095 1102 1081 1039 1088 1148 1198 1210 1252 1264 1240 1203 1211 1227 1276 1250 1251 1212 1171 1185 1233 1281 1322 1363 1463 1550 1605 1605 1591 1525 1432 1304 1295 1312 1322
128: 1049 1027 1017 1003 999 1035 1135 1164 1222 1263 1234 1257 1263 1285 1247 1198 1137 1127 1086 1001 911 826 760 736 720 635 537 477 409 370 476 610 734 851 976 1084 1138 1162 1150 1118 1100 1084 1111 1129 1122 1088 1135 1186 1221 1249 1270 1279 1272 1259 1261 1292 1325 1297 1280 1251 1223 1230 1268 1310 1349 1373 1445 1514 1566 1603 1570 1481 1380 1259 1227 1248 1251
136: 1102 1058 1053 1028 1042 1099 1148 1210 1261 1273 1257 1264 1262 1234 1245 1209 1143 1112 1065 1012 949 877 834 779 737 668 578 499 481 474 476 703 863 961 1071 1164 1218 1226 1211 1182 1160 1152 1167 1175 1174 1166 1229 1273 1287 1291 1300 1307 1310 1315 1327 1364 1352 1323 1317 1308 1289 1293 1325 1361 1381 1403 1457 1509 1542 1550 1543 1482 1390 1265 1247 1251 1246
144: 1123 1109 1076 1098 1124 1179 1189 1203 1259 1284 1290 1286 1224 1214 1218 1222 1153 1095 1064 1002 959 885 849 808 758 719 676 628 582 593 672 829 988 1095 1198 1257 1271 1264 1254 1232 1222 1214 1222 1227 1227 1233 1292 1337 1330 1327 1331 1338 1346 1357 1385 1383 1351 1331 1342 1345 1342 1348 1375 1391 1400 1420 1458 1486 1494 1479 1477 1454 1388 1272 1276 1269 1196
152: 1114 1120 1117 1135 1166 1240 1272 1255 1279 1314 1292 1253 1247 1224 1200 1236 1213 1151 1093 1019 953 883 818 779 768 753 711 667 635 672 748 945 1102 1212 1296 1308 1292 1290 1284 1280 1275 1270 1270 1273 1271 1268 1316 1345 1356 1354 1358 1367 1378 1396 1393 1380 1355 1346 1357 1369 1371 1377 1390 1398 1406 1418 1428 1426 1404 1383 1394 1389 1378 1298 1273 1224 1207
160: 1112 1180 1176 1163 1199 1242 1285 1303 1315 1295 1263 1257 1251 1190 1207 1239 1251 1257 1151 1070 1001 892 859 854 826 823 761 728 708 696 833 993 1149 1308 1314 1315 1317 1316 1305 1319 1328 1305 1313 1322 1314 1296 1371 1367 1381 1375 1381 1394 1403 1414 1417 1412 1393 1354 1368 1383 1390 1389 1394 1400 1407 1408 1401 1383 1341 1233 1273 1289 1298 1275 1232 1216 1199
168: 1112 1176 1211 1229 1241 1242 1236 1277 1304 1271 1233 1221 1183 1115 1153 1205 1249 1260 1222 1095 1031 963 960 935 912 866 840 815 776 791 926 1064 1200 1270 1322 1307 1303 1311 1316 1311 1332 1314 1340 1360 1359 1349 1386 1422 1411 1394 1396 1405 1416 1438 1448 1450 1431 1417 1425 1426 1402 1395 1394 1397 1397 1391 1380 1354 1306 1229 1220 1258 1283 1239 1190 1167 1119
176: 1115 1141 1205 1246 1283 1270 1247 1257 1247 1223 1174 1153 1109 1058 1107 1166 1199 1200 1201 1158 1075 1021 1036 1005 967 941 916 905 897 906 1039 1141 1204 1262 1303 1321 1297 1299 1301 1316 1247 1274 1327 1363 1377 1389 1424 1441 1439 1390 1384 1393 1409 1444 1465 1465 1466 1457 1447 1427 1406 1389 1386 1395 1381 1372 1359 1336 1303 1253 1228 1235 1213 1180 1119 1088 1033
184: 1110 1139 1185 1230 1311 1315 1301 1236 1209 1183 1139 1121 1074 1050 1052 1083 1130 1162 1181 1112 1089 1054 1043 1033 1020 991 982 945 958 974 1096 1143 1195 1258 1292 1294 1318 1307 1310 1236 1172 1212 1270 1316 1340 1378 1395 1389 1350 1330 1337 1357 1382 1419 1451 1469 1482 1483 1462 1428 1392 1368 1361 1367 1354 1344 1332 1326 1319 1294 1278 1202 1164 1127 1072 1043 986
192: 1085 1123 1174 1229 1276 1309 1270 1235 1227 1210 1134 1100 1106 1075 1062 1089 1094 1121 1126 1074 1060 1052 1011 1029 1054 1020 1022 1036 1040 1040 1076 1119 1158 1218 1240 1281 1293 1296 1275 1232 1196 1182 1223 1260 1272 1276 1282 1278 1262 1236 1271 1303 1330 1361 1412 1462 1489 1523 1486 1410 1356 1327 1318 1316 1314 1309 1302 1298 1290 1284 1234 1188 1170 1142 1056 1011 1007
200: 1044 1104 1175 1198 1251 1242 1251 1231 1201 1197 1160 1135 1115 1051 1057 1064 1054 1065 1052 1026 1006 997 1028 997 1064 1062 1042 1087 1106 1086 1102 1157 1231 1289 1322 1343 1338 1303 1272 1237 1203 1172 1192 1193 1179 1168 1181 1191 1185 1173 1205 1234 1253 1285 1346 1407 1424 1444 1426 1354 1285 1269 1262 1270 1276 1274 1269 1257 1227 1192 1203 1172 1132 1117 1069 1034 1004
208: 1046 1122 1136 1162 1186 1184 1194 1210 1159 1126 1163 1141 1094 1074 1050 1042 1018 1029 1036 1004 986 973 1024 1051 1057 1059 1067 1090 1083 1092 1170 1205 1258 1343 1393 1372 1334 1302 1273 1238 1198 1167 1140 1105 1066 1048 1072 1088 1098 1101 1132 1148 1156 1184 1241 1345 1357 1308 1321 1281 1228 1195 1204 1221 1250 1252 1234 1201 1160 1110 1121 1140 1078 1035 1061 1028 971
216: 1077 1134 1115 1126 1142 1165 1181 1151 1132 1109 1155 1151 1125 1085 1058 1035 1021 1007 988 996 947 931 1000 1032 1071 1059 1075 1091 1100 1133 1230 1270 1336 1382 1423 1364 1322 1288 1258 1220 1176 1133 1070 1017 963 938 951 982 1000 1009 1034 1031 1030 1056 1102 1163 1191 1148 1175 1157 1126 1119 1147 1185 1211 1215 1183 1146 1101 1065 1084 1056 1039 1005 1041 1026 989
224: 1042 1091 1085 1101 1099 1101 1132 1121 1131 1125 1141 1110 1097 1052 1020 1032 1010 991 955 962 917 895 961 1042 1101 1127 1119 1102 1139 1188 1312 1353 1389 1425 1396 1333 1307 1255 1238 1201 1152 1085 1026 974 927 889 897 912 918 902 906 919 919 944 961 920 985 1021 1018 1009 1001 1012 1078 1115 1144 1203 1138 1095 1034 977 1010 1001 1013 1010 1015 973 949
232: 975 988 1011 1015 1033 1055 1063 1073 1086 1092 1106 1112 1101 1033 989 985 984 972 961 972 934 944 987 1057 1130 1158 1172 1160 1197 1251 1367 1407 1379 1337 1345 1304 1248 1197 1169 1142 1092 1036 977 926 883 845 848 857 861 857 845 851 850 863 886 891 981 948 946 917 908 941 992 973 999 1015 1039 984 943 906 917 929 943 952 968 963 942
240: 920 961 970 983 1017 1039 1032 1041 1036 1049 1078 1102 1095 1014 996 969 947 968 926 949 960 957 979 1047 1095 1150 1216 1259 1286 1301 1363 1383 1320 1300 1284 1238 1186 1127 1105 1079 1035 981 927 880 841 803 804 811 813 803 770 788 797 780 826 878 884 876 869 855 843 867 936 901 858 901 913 928 903 865 861 872 869 884 915 942 923
248: 879 909 943 965 987 1012 1013 1037 1025 1002 1063 1090 1064 1001 971 961 946 956 934 926 937 930 930 1009 1068 1127 1214 1274 1332 1318 1353 1330 1284 1263 1236 1189 1123 1062 1036 1016 976 933 884 840 801 754 760 775 778 759 746 741 749 727 795 813 810 803 766 771 744 754 822 755 732 764 800 824 848 814 817 843 834 812 876 904 881
256: 862 877 902 946 988 992 973 1029 1020 1013 1047 1080 1035 1008 969 934 950 978 961 911 922 941 937 998 1050 1111 1182 1250 1314 1300 1263 1264 1210 1184 1178 1101 1000 969 950 964 919 889 843 801 768 738 748 753 747 723 696 688 674 666 680 706 696 694 646 615 660 654 662 644 629 645 673 719 764 770 752 810 803 799 834 869 827
264: 859 923 938 977 997 971 974 1015 1014 1037 1063 1108 1083 1059 1012 987 1000 1012 1021 991 1003 1008 1006 1006 1051 1117 1207 1257 1288 1256 1254 1228 1185 1163 1145 1077 1007 966 985 992 952 880 829 788 756 725 732 735 730 716 695 714 688 694 702 705 695 683 665 624 651 662 694 632 628 693 710 752 774 750 754 798 798 824 852 899 876
272: 870 927 944 998 999 960 969 994 1021 1022 1089 1121 1123 1085 1030 1016 1032 1017 1042 1024 1044 1029 1038 1008 1047 1120 1195 1238 1245 1223 1217 1206 1166 1160 1109 1081 1025 972 994 969 916 860 813 776 744 717 716 719 718 715 725 733 722 718 728 734 725 713 681 674 665 680 674 627 640 699 718 774 776 740 751 778 808 810 879 913 905
280: 927 971 985 1001 999 946 927 995 1022 1018 1067 1089 1114 1089 1073 1066 1039 1018 1041 1015 1029 1039 1044 1041 1065 1123 1199 1207 1235 1222 1198 1167 1144 1116 1108 1082 1047 1006 1004 957 886 841 800 764 730 698 695 703 708 706 716 729 740 754 770 795 728 688 688 677 699 716 682 689 698 744 760 778 778 727 711 781 810 808 859 869 884
```

### Ground tiles of the play area

One entry per square, whose south-west corner is the given x and y: the tile number from section 7, then a letter for how the tile is turned, or `-` for a hole. With s running east and t north across the square (0 to 1), sample the tile at u, v (0 to 1, v down the image):

`a` u=s, v=1-t; `b` u=1-t, v=1-s; `c` u=1-s, v=1-t; `d` u=t, v=1-s; `e` u=s, v=t; `f` u=1-t, v=s; `g` u=1-s, v=t; `h` u=t, v=s.

```
y\x -104 -96 -88 -80 -72 -64 -56 -48 -40 -32 -24 -16 -8 0 8 16 24 32 40 48 56 64 72 80 88 96 104 112 120 128 136 144 152 160 168 176 184 192 200 208 216 224 232 240 248 256 264 272 280 288 296 304 312 320 328 336 344 352 360 368 376 384 392 400 408 416 424 432 440 448 456 464 472 480 488 496 504
-432: 12g 14d 13d 13e 14g 14b 7b 7a 14b 5b 3e 0a 3f 2g 3a 4g 4d 0a 1f 1d 5f 13g 13f 14f 12f 14b 18d 18e 18d 18e 12f 14g 5b 17b 17a 11d 5a 5a 5a 11e 17d 17e 15d 8g 6e 6e 17a 6f 23f 20d 8b 7a 12c 10d 10e 21b 6b 17b 10e 23b 22e 6b 6f 24a 24b 10d 10e 10b 6a 10a 6b 3d 2c 1a 3g 3b 17d
-424: 7a 12a 14e 13d 13e 13b 7d 7e 13b 5b 4c 3f 3c 4f 3b 3d 1f 2f 0g 11b 7e 14e 13c 13e 18b 18a 18b 18a 13f 14e 18b 19a 15h 17d 17e 11b 5e 11a 3d 1b 17b 6e 10e 10b 10a 10b 17e 17d 10a 23e 10d 19a 10b 6a 6a 6a 17e 6f 23d 10b 6a 17e 6f 10b 10a 24c 10b 17e 17b 10e 10d 17a 4b 0a 17b 6e 6e
-416: 11d 7a 14a 14b 13b 12c 12f 12g 13c 5b 1f 3d 0a 3f 2g 3f 2f 2e 11b 7e 12a 13e 12e 18b 16e 19f 18d 18e 18b 18a 19b 22g 10d 6e 6e 9h 13b 7d 11a 17b 10e 21e 20c 10d 10e 10d 6e 6e 10e 10b 6a 6a 17e 4a 0f 3e 4f 6f 20d 6b 17b 6e 10e 6b 17d 6a 17e 2b 6f 22b 10b 17e 17b 6e 10e 23c 10b
-408: 0b 11d 7a 14g 13c 13e 13e 12e 14a 5b 2a 3g 1d 3b 3a 3b 0f 11b 7e 12a 14b 13e 13a 19b 16b 18e 13c 18b 16e 16d 16e 16b 16a 21d 20g 19f 18b 9c 11e 17d 6a 10a 20d 23g 10b 10a 20c 22g 10b 17e 3g 17b 6e 6e 6e 6e 17a 6f 22e 6b 6f 24b 10b 17e 17b 17a 1d 0c 6f 20d 10d 17a 6f 23d 21f 20d 10d
-400: 17a 3b 5f 12b 12e 12b 14a 14c 14g 5b 11b 11a 1f 4f 11b 5e 11a 11d 7a 12f 14b 12d 13f 19b 16d 19a 18a 19b 24e 20e 24e 16d 16e 10b 10a 8b 15e 17e 0d 0e 0d 6f 21b 21e 6b 17d 6a 6a 17e 0g 0c 6f 20a 23d 21e 10b 17e 6f 10b 17e 6f 10b 17e 1c 17d 17e 2c 3e 17d 6a 6a 17e 17d 10a 21e 23c 22e
-392: 17e 1f 11d 5a 7a 13f 13b 12f 7b 11e 5f 5b 4c 1d 5f 12e 7d 5e 7e 13e 12g 12c 7b 15e 8a 16a 16d 16e 10b 10a 20e 20b 24b 6b 17d 17e 4g 2a 4f 1b 2b 6f 10b 6a 17e 0e 2c 1e 1b 2g 1a 17d 10a 24d 10b 17e 2c 17d 17e 3g 17d 17e 3c 2a 4c 0c 3b 4b 17b 15c 5e 11a 3g 17d 10a 10b 10a
-384: 0f 3e 0g 11b 7e 14f 14b 12b 5b 3e 11d 11e 2c 0b 5f 13b 13e 14c 12f 14f 14f 13g 5b 11b 7e 9b 10a 21e 10d 10e 24b 10b 6a 17e 3c 1d 2e 11b 15a 15c 15a 10e 6b 4d 1c 1a 0d 4c 1d 3b 4d 2a 6f 24a 10d 6e 17a 1c 17b 6e 17a 3e 4d 0b 17b 17a 17b 15c 9e 18e 7b 11e 4a 0g 17d 17e 6f
-376: 17a 0c 0d 5f 13g 13a 12a 13e 5b 2e 4g 3b 0a 2f 11d 5a 5a 7a 13b 14b 13b 13e 7d 7e 12b 9d 10e 10b 10a 20d 10b 17e 0g 17b 17a 17b 17a 11d 8f 8b 15e 6a 17e 2c 0c 3a 28b 25a 27a 3c 17b 17a 6f 24g 22a 20c 6b 2g 6f 10b 17e 17b 6e 6e 10e 6b 17d 9f 12f 14e 9d 6e 17a 17b 6e 17a 6f
-368: 17e 3c 11b 7e 12d 14c 13c 12d 9d 6e 6e 6e 6e 6e 6e 17a 3a 5f 12c 12e 12a 12d 13g 18b 19a 16e 20a 6b 6f 22f 10d 6e 17a 17d 17e 17d 17e 0d 17d 17e 2a 3g 2f 1c 4e 4g 26b 29c 26f 1c 6f 6b 17d 10a 23f 20d 10d 17a 6f 6b 17b 10e 23d 10b 6a 17e 3g 15d 18a 12f 18d 16a 10d 10e 24g 6b 17d
-360: 17a 1a 5f 12a 14b 18b 19a 19a 16e 20d 23c 24b 10b 6a 6a 17e 0a 5f 13e 12f 14f 7b 5a 8f 21c 10b 10a 10d 10e 10b 6a 6a 17e 0e 4f 3c 3c 1d 0f 0f 3c 2d 3d 0c 3e 4a 27d 25e 27e 1a 6f 10d 17a 17d 10a 24b 24b 10d 10e 6b 6f 10b 10a 10d 6e 17a 1c 17d 15g 5a 9a 16e 21a 21d 22g 6b 2f
-352: 6b 0g 11d 9a 19a 16e 20a 10b 10a 22b 16b 16a 10d 15c 11a 4a 3c 5f 13b 14c 7b 11e 17b 10e 24b 10d 10e 20f 24e 6b 3c 17b 6e 17a 4e 0b 0g 3g 0e 1e 2e 0c 2f 1c 2g 1d 3g 2g 1d 1a 17d 6a 17e 1a 6f 22d 21c 24b 10b 17e 17d 17e 17d 10a 21b 10d 6e 17a 3a 3c 6f 10b 10a 22b 20c 10d 17a
-344: 10d 6e 6e 10e 10b 6a 10a 10d 10e 21a 16d 16e 21g 19f 7d 5e 5e 7e 13f 7b 11e 2g 6f 23f 23g 20b 24e 24f 23g 10d 17a 6f 10b 17e 4b 1f 1f 0c 3b 0f 1a 1c 0c 1f 1f 0f 0c 3g 2g 1a 3a 17b 17a 1b 6f 21f 10b 10a 6b 0c 3e 4d 1f 17d 10a 10b 10a 10d 6e 17a 17d 17e 15b 16a 23d 20g 6b
-336: 10b 10a 24e 10b 17e 1c 17d 10a 10b 10a 24b 21b 23c 8b 9a 19a 19a 19a 18a 7d 5e 15a 10e 23g 24f 24d 23b 10b 6a 10a 6b 6f 6b 4d 3d 1f 1d 4e 11b 5e 5e 5e 11a 0a 0e 3b 2a 0f 1d 4b 2g 17d 17e 17b 10e 23f 10d 10e 6b 0d 3a 3e 3f 0d 17d 17e 6f 24d 24b 10d 17a 2d 11d 8f 10b 10a 6b
-328: 8d 9e 16a 10d 17a 1f 17b 10e 6b 6f 10b 10a 10b 17e 6f 10b 8a 16a 19f 13g 12f 9b 6a 6a 10a 22f 10b 17e 17b 10e 6b 17d 17e 3f 1g 3c 3g 2e 11d 5a 5a 5a 11e 0b 4e 1a 1f 0a 1d 2c 1e 4e 0f 17d 10a 22b 22g 20f 6b 2f 3b 0b 0a 2d 1c 0a 6f 24f 10b 10a 10d 17a 3d 17d 17e 6f 6b
-320: 8b 7a 18d 16a 10d 17a 17d 10a 10d 10e 6b 17d 17e 17b 10e 6b 15d 16e 19f 12g 7b 11e 4g 3a 17d 6a 17e 17b 10e 10b 17e 1g 1f 4e 3d 4e 1a 1e 2c 0g 1g 1c 1c 0a 1e 2c 2g 2g 1a 0f 0f 0g 3a 0g 17d 6a 6a 6a 17e 2a 3e 4d 3g 1a 3b 0c 17d 6a 17e 17d 10a 10d 17a 3d 3e 6f 10d
-312: 6b 15d 18a 19b 20c 10d 6e 10e 24g 22e 10d 17a 1g 6f 22a 10d 10e 16b 18e 14f 5b 4d 3b 0d 0d 17b 6e 10e 20e 10d 17a 3c 3b 1b 3f 1b 2g 0f 4f 11b 11a 17b 17a 3f 2a 0b 2g 0f 2c 0g 0f 1d 0c 1g 2b 0c 1f 1c 0e 2c 2c 2d 3g 1g 1d 3d 4e 2d 3c 4c 17d 10a 6b 2a 4e 17d 6a
-304: 6b 6f 16d 16e 10b 6a 10a 20g 10b 10a 24g 10d 6e 10e 22f 23b 10b 15g 7a 13a 5b 1c 0d 17b 6e 10e 10b 10a 10b 6a 17e 4f 0g 0f 3c 4f 0b 3d 17b 9h 7d 9e 15f 2b 0g 0e 2b 2a 0e 3b 4f 2c 0b 3g 4d 1f 2g 3a 3g 2g 2g 0b 4b 1e 3f 1b 2a 2c 3g 4d 3a 17d 17e 17b 17a 1a 3f
-296: 8d 9e 16a 16b 9g 11a 6f 21a 10d 10e 16b 16a 21e 24b 16b 19e 15f 2e 11d 7a 5b 1d 0a 6f 10b 10a 6b 17d 17e 2f 3e 2e 1b 3g 1g 0d 3d 2d 15b 18e 7b 5a 11e 2g 0e 4e 4e 1c 3a 1g 4b 2c 4c 3g 2c 4e 2g 1g 0g 1c 1d 3c 3d 2g 1f 0e 2c 1a 1c 1e 4e 17b 6e 10e 10d 6e 6e
-288: 16d 9c 15e 15g 9a 15h 6f 22b 22b 10b 9f 19b 10b 8a 18e 13d 7d 11a 2g 11d 11e 3g 4g 6f 10d 10e 6b 11b 11a 4e 0d 2d 0a 1g 2e 2d 2a 2b 11d 9a 15h 2e 3c 1d 0b 2d 4b 3d 0c 1e 1g 2c 1f 0c 0d 1c 0c 2f 2e 2g 2e 2d 2g 4c 3d 4e 1c 2g 2a 2c 0f 6f 10b 10a 10b 10a 21e
-280: 10a 6b 3e 2c 6f 10d 10e 24a 10b 17e 15d 16e 8d 7e 7b 5a 5a 11e 1g 3e 0a 17b 6e 10e 10b 10a 6b 11d 11e 2e 1a 4e 3d 3f 4a 0d 4d 1e 1c 17d 17e 2f 0f 0e 1c 1d 1d 3d 4a 3g 1b 4f 0f 2g 4e 1d 2f 0g 1c 2f 2f 2a 3f 1g 1b 3f 1c 2d 3d 0f 3f 6f 6b 6f 10d 10e 22a
-272: 6f 6b 1e 17b 10e 10b 6a 10a 10d 6e 10e 10b 9f 12f 5b 1e 0e 2f 0e 3f 3a 6f 20d 22f 6b 17d 17e 2f 2a 0f 2e 0d 2b 4b 17b 17a 0f 1e 3b 17b 17a 1b 4d 1g 0b 1e 3d 1c 1b 3a 0a 2b 3d 0e 1e 3b 1e 0d 0f 0f 3a 1e 4a 2b 0e 4e 3b 3d 4d 3b 3b 6f 10d 10e 23a 20f 10b
-264: 10e 6b 3d 17d 6a 17e 17b 10e 21b 16b 8c 17e 5f 12f 5b 2e 1a 2b 1e 3e 0f 17d 6a 6a 17e 2a 4c 3d 0a 0c 4f 3g 4d 3b 6f 10d 17a 2a 2f 17d 17e 2b 0a 2e 1g 4b 4g 1g 2g 4b 3f 2a 4f 2c 2g 1c 4a 2a 1f 2e 2e 0g 4e 3a 2f 3c 0f 0b 3d 1g 1b 6f 22d 10b 10a 23f 10d
-256: 23c 8d 11a 17b 17a 4c 17d 8a 8c 15g 11e 0c 5f 14d 5b 3a 3c 2c 3c 1e 4f 2f 4e 4d 1c 1a 4a 3e 3e 0e 2d 2c 0a 1f 15b 16a 6b 1e 0b 3g 2e 34f 32e 33e 34b 1c 4f 4d 4b 1d 1f 4c 1g 0c 3c 4f 3e 3e 4e 3a 0c 4g 1e 0c 2c 4c 3d 4b 4e 2b 0g 6f 20a 6b 6f 10b 10a
-248: 10a 8b 11e 17d 17e 1g 1e 11d 11e 27b 27a 0f 5f 7b 11e 2c 4f 0d 3f 4g 2b 3f 4b 1c 3e 0g 4a 3d 4b 0d 1f 2g 2e 2c 11d 15e 17e 0f 0b 1b 0d 31f 39a 35e 40f 34b 2g 1a 3b 3g 1b 4d 17b 15c 11a 0d 17b 15c 11a 1a 0d 4c 2d 0g 1g 4e 2d 4f 4b 1c 1e 17d 10a 10d 10e 6b 17d
-240: 10e 10d 6e 17a 2d 17b 15c 11a 3a 27d 28e 11b 7e 5b 3g 2f 3b 0f 0d 4g 4d 0f 3b 0g 1a 2a 4g 3e 3g 2f 2e 1a 2b 0d 2g 3d 4d 1a 3b 2c 0e 34c 31a 34a 33f 30b 3b 2g 0d 4b 2f 3e 17d 9f 5b 2g 6f 19f 7d 15a 17a 4f 3c 3e 4g 4g 1f 2c 1g 3d 0a 4a 6f 24e 24f 10d 6e
-232: 22d 10b 10a 10d 6e 10e 19f 5b 1b 4g 2c 11d 5a 11e 3g 0b 0d 0f 2g 1c 3d 3c 0f 4a 3a 0f 3f 3f 3f 4e 2f 3g 3b 1a 0d 3d 2d 1b 34f 30e 33e 34b 4d 0d 31f 30b 0e 2b 2f 4g 0f 1b 4c 11d 11e 4b 17d 9f 7b 15e 17e 3d 1a 3d 1c 4f 0a 1c 4d 1e 0b 4e 17d 6a 6a 6a 6a
-224: 22b 10d 10e 10b 6a 6a 9f 5b 2d 0e 1f 0b 0g 3b 4a 2a 3d 0f 3d 2d 4b 3d 2d 2f 0a 3f 2b 4b 1b 4g 2b 2f 0f 3a 1f 0b 1f 2d 31f 39f 36e 34a 3a 1a 33f 30b 2g 3a 4a 3e 2f 4c 4c 4f 0f 0e 3d 11d 11e 2a 4e 1c 1d 1d 4f 0d 3b 1c 0a 1f 1b 3f 0b 17b 6e 6e 6e
-216: 21a 23e 10b 17e 2g 3f 11d 11e 2c 2f 0d 4g 1b 3f 0g 1e 0b 4f 0e 0f 0f 0e 3d 3c 3d 4b 3g 1b 4a 1e 0e 2e 4b 3b 1d 0e 1b 4e 33f 39d 36a 31e 34b 2f 31f 30b 2f 0d 1c 2e 0d 3a 0c 1d 0f 0c 2c 2g 17b 6e 17a 4g 4a 4c 1e 4b 4b 3c 1c 2c 3f 2g 0g 17d 10a 23d 23d
-208: 10b 6a 17e 2d 4e 4d 2b 2a 1d 3g 2d 1e 2g 1f 2e 2c 0f 3g 1e 4c 2f 2g 2b 2a 0c 2e 1d 4a 0f 0e 4g 3a 2f 4b 4g 3e 4f 4g 34c 31a 33a 32a 40d 33e 35b 32b 1d 3c 3f 2b 1e 0g 4b 0e 4d 1c 4c 17b 10e 22c 6b 0a 3c 0a 2a 2b 4a 2c 3e 2c 3c 0g 3g 2a 6f 10b 10a
-200: 6b 4c 4f 2d 3e 0d 2f 0g 2d 1f 4g 0a 2b 1a 3c 4a 4a 4a 1b 0e 1c 0f 1c 1e 2b 3e 1a 4d 4c 2e 2c 1f 2a 1d 4f 3b 2g 1f 2f 3c 0c 0e 34c 36d 36e 34a 0c 0f 2b 1f 0d 1d 2d 1a 0e 2b 4d 17d 6a 6a 17e 2a 2c 3e 0d 3c 0d 0c 0d 2c 4g 2a 0g 2e 6f 10d 10e
-192: 6b 3c 0d 0b 1c 3e 1f 0e 2c 0f 4e 0d 1g 2b 3f 4d 1a 1d 4e 0g 2c 0d 0g 4f 0g 1a 3f 4g 0a 2d 0c 3g 4c 2e 1d 2c 0c 2a 3g 3e 4b 3c 2e 30f 30b 4c 1g 4b 4d 1f 4g 1g 3g 3e 0c 0f 1e 1f 2f 2a 4e 2b 0b 3d 3g 1c 0a 1a 1b 2d 1c 4g 0g 3e 17d 6a 6a
-184: 10d 17a 3g 3g 0b 0g 3e 3c 2c 3g 2e 0d 3e 4d 0d 4b 4f 1g 2e 2c 3e 0d 0f 1e 2g 4f 2a 1b 2a 2c 0a 0a 2d 1d 0e 0f 0b 4d 2c 3g 4f 0d 2e 30f 31b 2b 1b 2d 1d 3a 3e 2e 1c 2g 1d 0a 4a 3g 4f 2d 2e 2d 1f 1g 0a 2g 4b 1d 1g 3f 1a 0g 2d 1d 2e 17b 6e
-176: 10a 10d 17a 3a 3d 3a 2a 2g 0g 2b 4d 4a 1d 2d 4c 4c 0g 1b 4c 4c 4c 1a 4f 0c 0d 0d 34f 33e 34b 0c 0d 0b 2d 3c 0f 2f 1d 34f 32e 33e 34b 2b 2d 31f 31b 4g 3e 2b 0f 1c 0e 0d 4g 4c 2g 1b 3f 2f 3e 3a 4d 2e 1c 4c 1c 1c 3b 3c 3g 0d 4f 4d 0e 2f 4e 6f 22b
-168: 10e 23b 6b 1d 0e 4g 2b 2e 4c 11b 11a 2c 1b 3f 4c 4d 3e 1g 3e 1e 1f 4a 3f 34f 31e 30e 40c 31a 40a 34b 1b 3a 1f 1b 2d 0f 34f 35b 36e 36d 35a 34b 1a 30f 30b 1f 2c 4g 4e 1b 1a 1a 2d 4d 3b 2d 0a 1a 3e 3a 1d 0b 1a 0b 2b 1e 3g 2a 3c 4d 2d 0g 0b 2a 2c 17d 10a
-160: 22a 23b 6b 4g 1f 1c 1a 11b 5e 7e 5b 3e 1e 4c 1d 2f 1f 4g 0c 0g 0c 1d 2d 30f 37g 37a 32b 4f 34c 41d 34b 3g 2g 0c 4f 2d 33f 35e 34a 34c 36d 36a 30e 36b 36a 33e 33e 34b 4f 0d 1a 2c 4d 4f 0c 2c 3e 1e 0e 0f 4e 0f 4d 1e 1d 4f 2a 0b 17b 15c 11a 3d 3g 2g 4b 4g 6f
-152: 22c 10b 17e 1f 3a 0e 3d 11d 5a 5a 11e 1a 1d 3c 1d 0b 4e 1c 1b 1c 1f 4d 4c 34c 33a 30a 34a 2e 4e 34c 41a 32e 34b 2g 0f 34f 40b 34a 2g 0f 34c 31a 33a 31a 32a 33a 36d 35a 34b 2e 0d 0c 1e 3d 2d 1f 4b 0g 4d 2a 1c 0b 0b 4g 1g 0f 0a 0f 17d 15g 11e 3a 4d 1g 4g 0e 17d
-144: 10b 17e 0a 1g 3f 0c 4c 2d 1a 4f 0e 0f 0f 2d 2d 4c 1f 2a 2a 4g 1c 1e 1c 2g 0e 1a 0b 4g 2f 1f 34c 30a 40d 30e 32e 40e 34a 2b 3b 0b 2b 3e 4e 0a 2b 34f 40c 36d 36a 34b 4b 2g 4b 0e 2g 0c 2g 34f 33e 33e 34b 3f 1c 2c 0g 3c 4c 0g 4d 1g 0a 0a 0b 0a 4b 1e 2a
-136: 17e 4f 1f 4a 3f 4a 3b 4f 1b 0a 3g 1f 0d 1b 0e 3e 0a 0d 1c 1g 2c 0c 3f 0d 1f 0c 2f 2c 1c 0g 3e 3g 32f 35e 33a 34a 4d 1a 0e 0e 0b 1e 2f 3d 34f 41b 34a 34c 36d 35a 33e 34b 2a 2g 0e 2c 34f 41c 30a 33a 41d 34b 1c 2b 1b 1a 0g 4d 0c 3b 1f 2b 3e 0b 3a 1e 3c
-128: 17a 4a 3g 1e 1b 3a 0d 2c 0g 2e 4a 4a 4g 2c 4g 4a 2e 1b 1e 1c 2b 3d 0b 4d 0g 2c 4a 3b 4d 3g 4a 2d 33f 31b 1c 3c 0d 0f 1b 4e 3b 0c 4f 1c 31f 33b 4d 0a 34c 33a 30a 40a 32e 31e 31e 30e 35b 31b 2f 3f 34c 41a 34b 0b 0f 2c 1b 0a 4a 3c 1d 1d 4g 4a 0b 2e 3e
-120: 17e 3a 3d 4d 2d 3a 1a 3c 2g 1f 0a 1e 0b 1g 0e 3f 2c 1b 3b 4f 3d 3a 0e 2f 2a 17b 17a 1b 0f 4g 2g 1g 33f 31b 2d 0c 4f 4c 3d 4c 0g 3g 1g 3e 32f 30b 3g 34f 33e 34b 2d 33f 36e 30a 31a 31a 33a 34a 2b 2c 4c 34c 41d 34b 0e 1b 0g 2b 4c 0g 1g 28b 26a 28a 2g 4g 0f
-112: 17a 0g 1d 2g 2f 3a 2g 0a 4g 3d 2c 3b 1a 0a 3c 0c 34f 30e 34b 0g 2f 4d 2a 4e 2c 17d 17e 1d 3b 1d 4b 34f 40b 34a 0d 4g 3f 2e 0g 1b 3a 3b 4b 2b 30f 30b 34f 35b 37d 31b 0e 32f 35a 34b 2g 3e 1g 3e 34f 34b 2c 34f 36b 33b 0d 0d 0d 3f 3f 2g 0f 25b 29f 25f 1e 1f 1g
-104: 17e 0f 0b 4g 1d 0a 2c 0f 1f 0g 0d 0f 4a 2c 1a 3a 34c 32a 40a 34b 3g 4g 3b 3g 3a 4d 0f 1c 4c 2c 34f 35b 33b 0g 3f 2g 4d 0b 0c 1c 3g 3c 3f 34f 40b 41a 36b 39f 36e 34a 4b 34c 35d 33b 1d 0b 3f 0a 34c 34a 1d 33f 37e 33b 1f 2a 3e 2d 0a 2b 0f 27d 26e 28e 3c 17b 17a
-96: 17a 4f 4b 0e 0f 0e 4c 0a 2c 1g 3e 3f 2g 3e 3d 0e 4c 1a 34c 41d 34b 34f 34b 34f 34b 3a 2c 3g 3g 3b 33f 35e 34a 0f 3f 3e 4g 0c 2e 3c 0b 0e 34f 36b 31b 34c 31a 31a 34a 2d 1d 34f 41c 34a 2c 2a 2f 0a 4g 0g 0e 34c 31a 34a 4e 0d 0a 0a 4a 2c 1f 1e 0d 4e 2e 6f 10d
-88: 17e 2f 0a 0e 3e 3c 0e 0c 4c 1c 1b 4d 3e 3e 1g 4c 3c 3c 3g 34c 40a 41b 41a 40b 41f 34b 3b 2e 0f 34f 36b 36a 31e 33e 34b 4b 4b 0e 3g 3b 3g 4c 32f 36e 34a 0c 2c 0e 3e 4g 1b 31f 32b 3f 3g 3f 3e 3b 1b 0c 0b 3e 2e 1b 3d 3f 4b 3a 1f 0g 4c 17b 6e 17a 3d 6f 10b
-80: 17a 1a 4a 2b 3a 1c 4d 2f 0e 4a 4f 1d 2f 3b 1e 0c 1b 3d 2e 4a 30f 32b 34c 34a 30f 35a 34b 0d 34f 36b 39g 39b 37c 38a 32b 0b 4d 2a 4g 0d 2c 2b 30f 32b 4f 1c 4d 0f 3b 3a 2f 31f 33b 0f 1f 1e 0a 1b 0g 0a 0c 0f 3a 3f 1a 2b 2c 0b 3d 3e 3f 6f 24a 6b 1e 17d 17e
-72: 17e 4f 1g 3b 4e 2a 0g 3g 4e 3e 1e 3b 2a 0g 0a 4d 1b 1a 3c 1a 32f 32b 4e 4d 34c 30a 40a 33e 35b 35e 32a 30a 35d 39b 30b 2a 4a 4f 0g 2g 34f 31e 41b 34a 3f 3e 2f 1d 2b 0g 34f 36b 32b 3c 3b 4a 4c 1d 3d 4c 2c 3f 0f 2e 1e 0a 4e 0e 0b 2c 4f 6f 24e 10d 6e 17a 0d
-64: 6e 17a 1a 0g 3a 0d 2c 0b 1e 3b 2a 1e 4b 2e 1b 3g 0e 3e 0b 0g 33f 30b 3f 3c 1f 4f 34c 31a 36d 32b 3b 3a 34c 33a 34a 2e 4c 0c 2a 34f 36b 37b 31b 3a 2b 3e 4f 0f 2e 3f 33f 36e 34a 4c 4a 4a 3f 1c 1c 1f 3b 3c 1c 0c 4d 0a 2f 3b 1g 0a 4b 17d 6a 10a 24e 6b 3f
-56: 10a 6b 3e 1g 1f 4b 0c 2e 2c 3e 0d 4b 1c 2e 4e 4f 1g 0a 0a 1e 30f 33b 3d 3g 3a 0g 0d 0g 30f 30b 1b 1b 0b 4b 4c 1e 1b 1b 34f 40b 36d 35e 34a 0b 4g 0c 0f 1e 1b 0g 31f 32b 3e 1e 2a 17b 17a 17b 17a 1g 0e 0f 3b 0a 2g 1e 3a 3d 4e 1e 3b 3c 2d 6f 20g 6b 3c
-48: 6f 10d 17a 4g 2a 1f 1f 1e 2e 0g 0g 4b 4g 2c 3c 1c 1b 0g 1d 4b 32f 32b 4c 1e 0f 1g 1e 34f 40e 34a 2c 3e 1c 4g 1b 0f 3f 3c 32f 32b 34c 34a 1d 0b 34f 32e 31e 34b 1a 34f 36b 30b 0b 1a 1e 17d 17e 17d 17e 1b 2b 1f 3e 3c 1g 4d 4g 4b 0e 3a 2b 1e 3b 17d 6a 17e 1g
-40: 17d 10a 6b 1g 2f 1f 3c 1a 4e 0c 3f 0a 0a 3e 1a 1a 2a 3c 4f 1b 33f 33b 1d 1b 3d 1e 34f 41e 34a 4e 0f 4f 2b 4a 0f 0a 34f 32e 40b 34a 0b 4f 1e 1b 31f 38a 38b 36a 33e 35b 35e 34a 2a 4c 0d 4f 2e 2e 2c 3d 4f 2g 1g 2a 1e 1a 2d 2a 0d 3a 2a 1e 2a 1g 17b 6e 17a
-32: 0f 6f 10d 17a 0d 1e 17b 17a 0d 1d 2e 1d 4e 2d 4f 1d 1a 2g 4d 34f 40c 40d 33e 32e 32e 34b 31f 32b 3f 4f 1d 4d 1d 0b 3g 34f 41c 30a 34a 1g 4a 0a 2e 3c 34c 36d 37e 38g 37f 39c 31b 2c 0d 0b 3c 1d 4a 4g 2c 2c 3f 0f 1e 0a 0e 4a 0g 4f 2e 0g 2g 1d 2g 3c 17d 10a 10d
-24: 4f 17d 10a 6b 0a 4c 17d 17e 3d 0d 3g 4b 0c 4e 4d 3d 3b 4f 4d 33f 32b 34c 30a 33a 30a 41d 41c 34a 0c 2d 4b 2c 3f 2c 4f 34c 41f 34b 2d 0c 4c 3c 0d 3a 1g 34c 36d 39a 36e 35d 35a 34b 1e 2a 4e 4f 0f 2c 2b 1c 3c 0g 2e 1b 1e 2c 4g 1f 1b 2d 11b 11a 2a 3c 2b 15b 16a
-16: 2a 1b 6f 10d 17a 0d 2g 2d 4g 0f 1a 0f 1g 1f 0e 4c 4g 1a 2f 32f 32b 1g 1b 1d 1d 34c 41d 34b 3f 3a 2a 4c 2b 1b 3g 0c 34c 41d 34b 2c 0f 2c 3d 4b 0g 4f 34c 31a 34a 34c 35d 33b 4e 17b 17a 1e 4d 0a 4c 3d 0d 3e 0d 0f 0c 4d 1b 1a 4g 3e 11d 11e 1f 4a 0g 11d 8f
-8: 2d 4b 17d 10a 10d 17a 4g 2c 4g 4f 1c 1c 2f 4e 0f 3a 4g 4c 3a 33f 31b 3b 0e 1f 1d 34f 35b 36a 31e 30e 34b 0d 3a 4f 3d 3f 3e 34c 40a 31e 34b 4f 0g 2b 4g 3a 0b 3d 17b 17a 33f 31b 4g 17d 17e 4a 0a 0a 3b 3g 3a 1c 4g 4b 4f 2b 3d 4g 2b 0d 0b 2f 4e 3b 3g 0f 6f
0: 17a 17b 17a 17d 10a 10d 17a 2c 1g 3a 4b 2c 0c 2c 3e 2b 0c 1a 1a 31f 31b 1g 3a 0e 4e 34c 33a 31a 31a 36d 31b 0b 0b 1c 0b 2f 2f 0g 34c 30a 40f 33e 34b 3b 3a 3a 0b 3e 17d 17e 31f 33b 2f 2b 2b 0c 0c 1e 3d 4g 1e 3a 3a 3g 0f 0d 4f 3b 1e 4a 4f 1d 3a 11b 11a 4a 6f
8: 17e 6f 10d 17a 17d 10a 6b 0f 3g 0e 3e 0g 2c 4c 3f 3f 3e 4e 1c 31f 30b 3b 0b 2f 4c 1e 0f 2a 34f 36b 30b 1f 4d 3a 0g 4e 1f 0e 4a 34f 36b 36e 41f 34b 1g 0e 0d 3e 1f 3a 30f 32b 1e 1g 0d 3a 0c 0e 2g 1c 0e 2g 3e 1e 3b 0d 3e 1f 2g 1c 1e 2g 1c 11d 11e 17b 10e
16: 4g 17d 6a 17e 17b 10e 10d 17a 0e 1c 3f 0d 2f 0g 1d 1f 2f 1g 0e 34c 41f 32e 30e 32e 34b 0c 4d 34f 40e 30a 34a 0g 1a 2a 1a 2d 0c 34f 31e 41b 32a 34a 34c 41f 33e 34b 34f 34b 1d 1e 31f 33b 3g 0d 1g 1d 1c 0a 2f 3g 2g 4d 2a 2b 0e 2c 4f 1e 4c 0b 11b 5e 11a 1d 0a 6f 10b
24: 3b 1b 3b 0f 6f 22a 20d 6b 0e 3d 4b 0d 3a 4f 1d 17b 17a 1d 2f 1e 30f 39c 38e 36e 34a 0g 2c 34c 40d 34b 0c 2c 2f 0e 4b 0e 34f 40c 33a 34a 1d 4f 4e 34c 35d 32b 34c 34a 2b 2g 34c 41d 34b 2c 1a 0e 2g 4c 3f 3c 3c 3d 3e 1a 0a 1a 2g 4c 3f 0a 11d 5a 11e 3d 1e 6f 10d
32: 2c 1d 4c 1f 17d 6a 6a 17e 0d 4g 0d 0f 4e 1g 4c 17d 17e 2f 2g 2e 34c 36d 35e 34a 0f 1b 4d 34f 40b 34a 1g 1f 0c 0b 3f 34f 35b 30b 2c 2c 1b 2g 0a 0d 30f 36a 34b 2d 3a 34f 31e 36b 36a 31e 34b 2b 0e 2b 0d 0e 3e 1d 2b 2g 0c 0e 4f 3g 1e 2d 1d 1c 17b 6e 17a 6f 20a
40: 17b 6e 17a 1e 2d 4f 0g 2d 0c 0e 4f 4c 1a 4b 3d 0b 4e 0d 2f 4b 0e 34c 34a 1f 0d 0c 34f 40b 34a 3a 2f 2b 4d 0d 34f 35b 35e 34a 4d 2e 3f 3c 3f 1g 34c 36d 35a 33e 31e 40e 30a 32a 30a 32a 40f 34b 0a 3a 2d 0f 4d 0d 4b 4f 3c 0e 3b 4f 2g 0a 11b 11a 17d 10a 8d 8h 10b
48: 10e 24f 6b 1c 3a 3c 1g 11b 11a 0d 4e 2f 17b 17a 3c 2e 1c 2c 2a 0b 0e 0g 4c 3d 1d 0g 31f 35a 34b 0a 4f 0b 34f 30e 35b 35e 34a 2d 2e 4a 1a 4d 4e 1f 2e 34c 33a 31a 32a 34a 0e 1a 3e 1f 34c 40a 34b 3c 0f 2e 3e 4f 3f 0g 0a 4d 4g 0d 4g 3f 11d 11e 4d 17d 9f 19b 6b
56: 22f 24d 6b 0b 11b 11a 11b 7e 5b 2e 1f 0c 17d 17e 3b 1f 0e 0d 2b 1g 4d 3f 3d 3f 3g 3b 34c 35d 35a 30e 30e 30e 40b 33a 32a 34a 2c 4d 4c 0g 3e 3c 1b 1a 2g 4g 3c 0f 0d 2e 2f 0d 0b 4e 4b 34c 41a 34b 4g 3b 3g 0a 1b 4f 0d 1g 0b 4f 3a 4e 3e 17b 15c 11a 15d 16e 6b
64: 10b 10a 10d 17a 11d 11e 11d 5a 11e 1c 1g 1c 3f 3e 0a 0b 2g 0b 2c 1e 3a 2b 4c 0d 1d 0b 0d 30f 39f 35e 30a 30a 34a 3g 2g 17b 17a 1e 1a 1g 4b 3g 2f 4f 3b 4d 4f 2b 0f 0a 0f 0c 4f 4g 3g 0b 34c 41f 34b 2c 2a 1e 0f 4c 2f 2c 0c 0b 3e 2g 17b 10e 8b 11e 17d 6a 17e
72: 10d 10e 20b 10d 17a 4d 1a 4e 3b 4e 2f 1f 1f 2b 4d 0f 2d 2b 4a 1e 2f 1a 0a 2e 2d 3a 4f 34c 35d 33b 0d 4a 3d 0b 0e 17d 17e 0d 2g 4g 4e 3f 1c 3d 3f 2d 0b 17b 17a 0g 2f 4c 1b 3d 2g 3a 2a 34c 40f 34b 3g 2a 2f 3g 3c 3b 2c 4d 3e 3d 6f 10b 17e 1f 0e 1d 0f
80: 22d 24f 24g 10b 17e 1g 0a 3f 1f 1f 1a 4f 2e 0e 1d 3g 3b 2f 3g 0a 2d 4b 0e 2f 4f 2e 2e 34f 35b 32b 0d 1a 2a 4b 1e 2c 3c 2b 4f 3b 2f 4e 4a 1a 2d 0a 1a 17d 17e 3a 4b 3e 4a 2f 2f 3a 4a 0c 34c 34a 0f 3g 4b 0c 0b 3d 3a 2e 4e 3e 17d 17e 2b 3g 3a 0g 1g
88: 6a 10a 24e 10d 17a 3e 3c 1c 1g 4d 17b 6e 17a 3f 4b 0a 0g 2d 0f 4a 2b 3a 2e 2a 0f 0g 34f 41b 35d 31b 1b 0b 2c 4a 0b 0e 0a 4e 2d 0d 2d 1e 0f 1a 3g 1f 2c 2a 4e 1f 17b 6e 6e 17a 1d 4g 0e 2f 0d 1g 4d 11b 11a 3f 2f 2c 4e 3d 1a 2f 17b 17a 2g 0e 4f 1f 1b
96: 0f 6f 10b 10a 10d 6e 17a 0a 1a 2e 17d 10a 6b 1e 2f 0e 0e 4b 0e 17b 17a 0g 4b 0c 2e 1c 32f 30b 34c 40f 34b 3b 4f 4b 0g 3f 2g 1e 1d 0d 0c 1d 3e 1c 3f 2d 2d 3d 3a 2g 15b 19e 19e 15f 1e 1g 0d 4a 17b 17a 17b 9h 5b 3d 2b 1c 4d 4g 1g 2a 6f 10d 17a 2b 0c 4d 3e
104: 6e 10e 10d 10e 20b 20g 10d 6e 17a 0b 3g 17d 17e 1b 0c 1f 4b 1e 2f 17d 17e 1g 4c 3c 3b 1c 32f 33b 34f 36b 33b 4b 2d 3b 1g 2b 3b 3c 4g 4d 0a 2b 0e 3f 4b 2e 4g 4g 0d 1f 11d 5a 5a 11e 4f 3b 3a 0a 17d 17e 17d 15g 11e 3e 1d 4d 11b 11a 3a 3g 6f 24g 8d 11a 4c 2a 0g
112: 6a 10a 20g 22d 24c 10b 10a 24c 10d 17a 3b 2b 4b 4f 3e 4g 3a 1c 4f 3f 1a 0f 0e 1a 4d 4f 34c 34a 34c 32a 34a 2b 3a 1f 17b 17a 2g 3d 2a 0b 0b 0c 2e 4d 2f 0e 0a 4a 3b 1d 1a 3a 0f 0g 4b 0f 3f 2b 4b 2g 1e 0g 4c 0e 0g 1c 5f 5b 4f 2c 17d 6a 9f 5b 1c 1c 1f
120: 6e 10e 21a 10b 10a 10d 10e 23b 22c 6b 3d 4b 2b 2e 0e 3g 0f 1a 2e 0f 3d 1d 1e 4g 0g 3b 4g 3b 4g 3c 3f 0d 4g 0d 17d 17e 0c 1a 1c 4d 2b 0d 2e 3a 1g 1d 4g 3c 3d 0c 0b 3b 2f 4g 0b 3f 3a 2a 4g 2f 0c 2f 0b 4a 2g 2c 11d 11e 2g 3e 4b 3d 11d 11e 0g 2d 17b
128: 10a 10b 10a 10d 10e 23g 10b 10a 21a 10d 17a 4d 2e 2f 0c 3c 3g 3g 4g 4c 4b 3d 1e 1d 4d 1c 2g 3c 0e 0g 1f 4b 2e 2c 11b 11a 3g 4d 0b 17b 6e 17a 3a 4f 0f 1g 3f 1b 3c 3f 1d 0e 4e 3e 0c 1a 1b 3g 0a 2f 3f 0a 2a 3d 1c 0d 1e 0c 4a 3c 2e 1b 3e 3e 3e 3b 6f
136: 10e 10d 10e 23f 22d 20f 10d 10e 23d 24b 10d 17a 4g 1d 4c 1d 1d 0e 4g 1d 0a 1a 1f 2b 3d 1a 1b 4e 3e 4g 2f 4b 1c 2a 11d 11e 17b 6e 6e 10e 24f 10d 6e 6e 6e 6e 6e 17a 17b 6e 17a 4f 4a 3g 3f 1d 0e 4d 4f 1f 3a 2g 0e 0d 2c 2e 11b 5e 15a 6e 17a 0b 0a 4d 4f 4a 17d
144: 10a 24b 23c 22c 20g 10b 6a 6a 6a 6a 10a 10d 17a 2c 0c 1d 17b 15c 11a 1g 0a 2f 0c 0g 0d 2g 3c 0g 3e 0g 1g 1d 4c 4f 0b 3f 6f 10b 6a 6a 10a 22g 22d 24b 22e 24e 20e 6b 6f 21f 10d 17a 3e 3f 2d 1d 0c 1d 1g 4e 4c 4d 0f 2e 4a 3b 5f 13b 19b 21g 6b 1a 2a 2g 1e 4b 1f
152: 10e 10b 6a 6a 10a 10d 17a 0c 17b 17a 17d 10a 6b 17b 6e 17a 6f 19f 5b 3f 0f 2b 4g 3e 0f 0d 3f 3e 1c 4f 0f 1e 0b 0b 4g 11b 8h 10d 6e 6e 10e 10b 10a 10b 10a 22g 21g 6b 6f 24b 23f 10d 6e 6e 17a 4b 2c 4a 3e 1g 4g 1f 3a 3e 17b 6e 8e 18a 19b 20e 8d 11a 1f 3e 0b 17b 6e
160: 6a 17e 17b 6e 10e 23g 10d 17a 6f 10d 17a 6f 10d 10e 21g 10d 10e 16d 15h 0a 2f 1g 1b 2e 3c 1c 3f 3b 4a 0g 1g 1a 2a 1e 3b 15d 16e 21a 22a 20a 21f 10d 10e 6b 6f 22e 10b 17e 6f 22e 20e 23c 21a 21g 6b 1d 1b 0b 2d 4f 0e 2f 0b 0f 6f 22e 10b 15g 8f 23f 8b 11e 4g 2b 17b 10e 10b
168: 17a 2e 17d 10a 22b 21f 10b 17e 17d 6a 17e 6f 10b 6a 8a 16a 20e 10b 17e 3a 4f 3g 1b 17b 17a 0g 2c 4b 0a 0d 2b 4b 11b 11a 17b 10e 23g 22d 23a 20a 20a 24f 22f 6b 17d 10a 6b 0g 6f 24c 10b 6a 10a 21d 6b 2e 3c 2a 4d 3c 4e 1b 3b 0e 6f 24f 10d 6e 10e 24g 6b 1c 11b 15a 10e 23e 10d
176: 17e 17b 6e 10e 10b 10a 6b 17b 17a 17b 6e 10e 6b 0c 11d 15e 10a 10d 17a 17b 6e 17a 0f 17d 17e 1d 1c 1g 0a 4e 17b 17a 11d 11e 6f 22b 20d 10b 6a 6a 10a 21c 20d 10d 6e 10e 8d 15a 10e 22d 6b 1e 6f 22c 6b 3f 0g 3a 3a 0b 1a 4b 0g 2a 6f 22d 21a 21a 22c 21d 6b 4d 11d 8f 10b 10a 22a
184: 2d 6f 24b 10b 17e 6f 6b 6f 6b 17d 6a 10a 10d 17a 0b 0c 6f 21b 10d 10e 21c 10d 6e 17a 2f 2b 4e 4b 3g 17b 10e 10d 17a 0g 6f 23e 10b 17e 0d 1g 6f 10b 6a 6a 8a 16a 8b 8f 23c 21e 10d 6e 10e 21f 10d 6e 6e 6e 6e 6e 6e 6e 6e 6e 10e 22b 10b 6a 10a 20b 6b 1a 2g 17d 17e 6f 20c
192: 17a 6f 21a 10d 17a 6f 6b 6f 10d 6e 17a 6f 10b 17e 17b 17a 6f 20d 20f 20f 20d 20a 22a 6b 1e 0a 3b 0a 4c 6f 22c 16b 9g 5e 8h 20a 10d 6e 6e 6e 10e 6b 4a 4e 5f 18d 15f 17d 10a 16b 16a 20e 20c 20a 21a 22d 21c 21f 24g 24b 24c 21c 23f 22c 20g 24e 6b 11b 8h 21a 6b 1g 4g 4d 2e 17d 6a
200: 6b 6f 10b 10a 10d 10e 6b 17d 6a 10a 10d 10e 6b 2b 6f 10d 10e 22g 10b 6a 10a 22b 10b 17e 4c 0c 4a 2a 0b 6f 16b 18e 12f 7b 15e 6a 6a 6a 6a 6a 10a 6b 0f 2d 11d 5a 11e 3c 6f 19f 9b 6a 10a 22e 10b 6a 10a 22f 16b 19e 8c 6a 10a 23f 21a 21d 10d 8e 16e 21g 10d 6e 17a 2c 0a 2e 0a
208: 10d 10e 6b 17d 6a 10a 6b 17b 17a 6f 10b 6a 17e 4a 17d 10a 10b 10a 10d 17a 17d 10a 6b 17b 6e 17a 4b 1c 11b 9e 18e 13b 12a 5b 1g 1f 4c 4a 2f 3c 17d 17e 3c 3c 17b 17a 4b 1f 15b 18e 5b 0b 6f 22c 6b 2b 6f 20a 19f 14e 5b 2f 6f 20b 21a 23a 23c 24c 20d 20e 10b 6a 17e 1f 2b 17b 17a
216: 22f 10b 17e 17b 17a 17d 17e 6f 10d 10e 10d 17a 3d 2d 17b 10e 6b 17d 10a 6b 2a 6f 10d 10e 20f 10d 17a 3g 5f 14f 13c 7b 5a 11e 11b 11a 0c 0e 3a 1b 4c 1f 0a 0e 17d 17e 2d 3g 15d 19a 15h 1f 15b 19e 15f 3d 15b 19e 18e 14d 7d 5e 9e 19e 19e 19e 19e 19e 16a 21e 10d 17a 4d 1a 0d 6f 10d
224: 22g 6b 1d 17d 17e 1d 0d 17d 10a 10b 10a 6b 17b 6e 10e 10b 17e 3d 6f 10d 17a 6f 24g 22g 20a 22e 10d 15c 7e 13a 7b 11e 3g 11b 7e 7d 5e 15a 17a 2g 1b 4c 0g 2d 3e 2b 2a 4d 6f 21f 6b 1g 15d 19a 15h 0c 15d 19a 19a 19a 19a 18a 13d 12g 12b 14e 14f 18b 16e 23c 24e 10d 6e 6e 17a 6f 23b
232: 21e 10d 17a 1a 2a 2b 0a 3f 6f 6b 6f 10d 10e 24g 10b 17e 17b 6e 10e 24c 6b 17d 10a 10b 10a 10b 10a 16d 18a 7b 11e 0d 2c 11d 7a 13a 12g 19b 10d 6e 6e 6e 17a 1e 2b 0a 3b 2c 6f 21c 10d 6e 10e 21a 10d 6e 10e 22b 23b 20a 21f 16d 19a 19a 19a 19a 19a 16e 21b 20c 21d 24e 24c 23e 6b 6f 23g
240: 21b 10b 17e 3b 3e 2c 2b 2c 17d 17e 6f 21g 10b 10a 10d 6e 10e 20a 10b 10a 6b 17b 10e 10d 10e 10d 10e 10b 15g 11e 11b 5e 11a 11b 7e 12a 13f 19b 22e 20d 21b 20g 6b 3d 3d 1c 2b 2c 6f 21b 23e 24g 23f 24f 20e 20f 20a 24b 24a 20f 24c 20a 20b 20e 20a 20f 21e 23f 21f 20f 21c 24d 21g 23c 10d 10e 23f
248: 10a 10d 6e 17a 1d 17b 17a 3a 0c 17b 10e 10b 17e 6f 20g 10b 10a 20b 6b 6f 6b 17d 6a 6a 10a 21a 10b 17e 3f 4g 11d 5a 11e 15d 18a 13a 18b 16e 10b 6a 6a 6a 17e 0g 1d 3c 3c 3d 6f 21a 10b 6a 6a 6a 10a 22g 10b 6a 10a 20e 10b 6a 10a 21c 21b 22e 10b 6a 10a 21f 21b 10b 10a 20d 10b 10a 23c
256: 6f 20f 20g 6b 4b 17d 17e 1a 4f 6f 10b 17e 17b 10e 20e 10d 10e 24e 6b 6f 10d 17a 17b 6e 10e 10b 17e 3g 1c 3f 1d 3d 0b 17d 15g 5a 15e 6a 17e 1f 0f 4d 3e 1e 1b 1f 0b 0a 17d 6a 17e 3d 3b 3f 17d 6a 17e 3e 6f 20a 6b 2d 6f 23b 24e 23e 6b 2g 17d 6a 6a 17e 6f 20a 10d 10e 22a
264: 10e 10b 10a 6b 0a 1a 3a 17b 17a 17d 17e 4e 17d 10a 21g 20a 24a 10b 17e 17d 10a 10d 10e 23b 10b 17e 4g 0d 4e 0a 1b 2c 1f 3d 1d 0e 3d 3e 0a 4e 0g 1a 17b 6e 17a 1b 3b 1g 1a 4f 3g 1a 3g 2f 17b 6e 17a 2a 17d 6a 17e 3b 6f 22c 10b 6a 17e 2a 3f 3c 2g 3f 6f 22g 10b 6a 10a
272: 22e 6b 6f 10d 17a 1d 17b 10e 6b 0e 3f 3c 3f 17d 6a 6a 6a 17e 2g 3c 17d 6a 6a 10a 10d 17a 1d 1g 0c 4g 3b 3e 2d 1d 0g 0c 1f 1c 3f 4g 2g 1a 6f 22d 6b 3d 3b 1f 4e 3a 4c 4b 3g 1a 6f 24b 6b 4d 2b 2g 3a 0a 6f 22c 6b 0e 1c 2b 1d 2b 3e 4a 17d 10a 6b 17b 10e
280: 6a 17e 17d 10a 10d 6e 10e 10b 17e 1d 0a 2b 4a 2f 2b 4b 1e 1g 3c 4f 4a 0c 2e 6f 10b 17e 2g 4d 0c 4d 1c 4e 1b 3b 4a 4e 3a 0d 1f 3g 0d 4b 17d 6a 17e 1d 0e 0g 0a 4a 1f 0g 2a 0f 17d 6a 17e 1a 0e 4g 3c 4b 6f 21f 10d 6e 17a 4b 17b 6e 6e 17a 2e 17d 17e 17d 6a
```

End of map.
