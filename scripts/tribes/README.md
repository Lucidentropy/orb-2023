# Tribes replay exporters

These scripts rebuild a Tribes map and a recorded match from the game's own files for the `/tribes` header replay. The included maps cover Lush, Desert, Ice, Mars, Alien and Mud.

The game install (`T:/trorbs`) is read-only. Copy what a script needs out of it; never move or write files there. Inputs that aren't served to visitors go in the gitignored `data/tribes/`. What the site loads goes in `static/`, and `src/lib/data/tribes/maps.ts` holds each map's settings and each replay's details.

## Shared base data

The base game's own things, which every map and feature uses, live in one place each instead of being copied per map:

- **Shapes** (stations, turrets, generators, panels, flags, the three armors): `node scripts/tribes/export-shapes.mjs` builds them once into `static/data/tribes/base/shapes.bin`, with their textures in `static/images/tribes/base/shapes/<palette>.png`, one sheet per world palette (shapes are coloured by the world they stand in). A map's `interiors.bin` names its palette and places shapes by name, and the scene adds the shared shapes to every map when it loads. A change to a shape (a new sequence, texture track or anything else read from its `.DTS`) needs only this script, not a map re-export. The shape list, the datablock table (`SHAPES`) and the sequences each shape keeps (`ANIM`) are in `scripts/tribes/interiors/shapes.mjs`.
- **Game data** (armor, weapon and turret values from the base scripts): TypeScript modules in `src/lib/data/tribes/base/`, such as `armors.ts` and `weapons.ts`, with the script each value comes from. Add new items there (one module per kind of thing) and import them from features rather than copying numbers.

Re-run `export-shapes.mjs` after adding a map with a new world palette, so its sheet exists.

## Adding a map

The map entries in `maps.ts` are worked examples. Keep source files in `data/tribes/` and export served assets to `static/data/tribes/maps/<map>/` and `static/images/tribes/maps/<map>/`. Broadside's interior sources sit directly in `data/tribes/interiors-source/`; later maps use a subfolder, such as `interiors-source/raindance/`.

1. **Find the map's files.** The `.MIS` lists the volumes it loads. The mission's terrain is in `<Map>.ted` and its baked interior lighting in `<Map>.vol` (both in `base/missions/`). Interiors are in `human1DML.vol` (buildings) and `<world>DML.vol` (rocks). Copy files out of any volume with:

   ```
   node scripts/tribes/vol.mjs <volume> "<name regex>" <folder>
   ```

2. **Mission values.** Run `node scripts/tribes/mission.mjs T:/trorbs/base/missions/<Map>.MIS` and paste its output into the map's entry in `maps.ts`. It gives:
   - the terrain origin and haze distances;
   - the sky height, plus `skyShift` when the mission turns the sky panels;
   - the sun, the CD track and the two team bases;
   - a camera for each observer drop point, named after the nearest base;
   - each team's drop points (`spawns`). Only needed for a map that runs bots (`bots` in `maps.ts`); the scene spawns them on the outdoor ones.

   A team's base is its largest interior. Capture and Hold teams that own no interior (Peak Performance, Towers, Hexbreaker) use the middle of their spawn points instead, which only centres the terrain and names cameras.

   It also exports the intensity and wind of an active `Snowfall` object in rain mode. Keep observer views sourced from the mission's drop points. Use Free cam to inspect areas those views do not show.

3. **Terrain.** Lush maps read their terrain bitmaps from `data/tribes/world-source/lush`, a copy of `T:/trorbs/extract/lush`, so sky lists extracted for Lush never go into the game folder. Night missions name their own palette (`lush.night.ppl`, `ice.night.ppl`, `desert.night.ppl`) in `<world>World.vol` and reuse the day terrain list. Their dark look comes from the mission's sun, ambient and black haze, not the tiles.

   Copy the `.dtb` and `.dtf` out of `<Map>.ted` into `data/tribes/terrain-source/<map>/`. Extract the palette named in the mission's `SimPalette` from its world volume. Keep each world's reusable material lists and bitmaps together under `data/tribes/world-source/<world>/`. For Desert, Ice and Mars, extract `<world>.dml` from `<world>Terrain.vol` and the terrain bitmaps from `<world>DML.vol`.

   ```
   node scripts/tribes/terrain/export-terrain.mjs <map.dtb> <palette.ppl> <world-source-dir> <terrain.bin> <tiles.png> --index <map.dtf>
   ```

   - The height range and block size come from the `.dtb` header, and the lighting block is found automatically. Copy the printed `heightRange` into `maps.ts`. Canyon Crusade repeats a 128×128 block and Sulfurious repeats a 64×64 block. Both still use eight-metre squares.
   - `--index` reads the terrain material list named in the `.dtf`; the original command without this flag defaults to `lush.dml`. The tile sheet holds only the tiles the map uses. The exporter takes the original mip closest to the atlas size without going below it, or resamples the base image when the bitmap has no mips.
   - To export a textured sky, extract the sky material list and bitmaps from the world volume into the world source directory. Add a sky PNG output path after the tile output and supply `--sky-list <name.dml>`. Rollercoaster uses the 16-panel `marsdaycloud.dml` from `marsWorld.vol`. Eight-panel lists repeat twice as they do for Lush.
   - When two missions refer to the same terrain, point both map entries to the same terrain binary and tile sheet. Blastside uses Broadside's `.dtf` and terrain assets, with its own interior export.
   - When the mission has a blank sky material list, use its exported `skyColor` and omit the sky image. Snowblind and Stonehenge use this path. The mission exporter uses 800 for a missing sky distance, matching the explicit distance in several stock missions.
   - Re-export older terrain binaries to recover cutouts. The exporter preserves the tile orientation in bits 0–2 and the empty level in bits 3–5 of each `.dtb` material flag. The web mesh omits squares with a nonzero empty level. Check cutouts from inside both bases with Free cam.
   - Preserve the material table order. The exporter reads the filename field of each `TS::MaterialList` record (48 bytes in v2, 60 in v3, 64 in v4) and stops at its NUL terminator. Older eight-panel skies such as `litesky.dml` and `icenitesky.dml` are v2, and `deserttansky.dml` is v3. Desert's 14-panel `nitesky.dml` has no known panel layout yet, so Temple of Doom uses its mission's plain `skyColor`. The interior exporter reads `.dml` lists the same way, since Ice rocks such as `srock1.dml` carry a stray `1b.BMP` after the real name. Searching the whole file for bitmap names picked up a stale `2.bmp` in padding and shifted indices 104 and up, creating seams on Raindance's hills. Rebuild `tiles.png` for exports made with the older filename scan.

4. **Interiors.** Make `data/tribes/interiors-source/<map>/` with:
   - the palette named in the mission's `SimPalette`, saved under its original filename;
   - `ints/`: the `.dig`, `.dml` and `.dis` of every interior the `.MIS` places;
   - `itex/`: the `.bmp` files from `human1DML.vol` and the other DML volumes listed in the mission. Scarabrae loads `savanaDML.vol` alongside `lushDML.vol`;
   - `dtex/`: any bitmaps the interiors use that aren't in `itex/`;
   - `bsvol/`: the `.dil` files from `<Map>.vol`.

   Then run:

   ```
   node scripts/tribes/interiors/export-interiors.mjs data/tribes/interiors-source/<map> T:/trorbs/base/missions/<Map>.MIS static/data/tribes/maps/<map>/interiors.bin static/images/tribes/maps/<map>/interiors.png static/images/tribes/maps/<map>/lightmaps.png
   ```

   - It writes the map's buildings, lightmaps and shape placements. The shapes themselves come from the shared shapes file (see Shared base data).
   - Textures are packed at their full size into 256-pixel cells, eight to a row, in `interiors.png`.
   - The script stops on a missing bitmap. Copy that bitmap from the extract into `dtex/` and run it again.
   - Shapes with pulsing lights use every frame of the light: `blite00`–`blite04` (generator), `light00`–`light04` (tower), `olite00`–`olite04` (grenade launcher). The exporter finds these texture tracks in the `power`/`ambient` sequence and saves them as `lights` on the shape, and the renderer steps only those layers. Blue blinkers use the shared blink cycle instead.
   - A datablock the mission places that isn't in the `SHAPES` table (`interiors/shapes.mjs`) is skipped. Look up its `shapeFile` in the base scripts (`node scripts/tribes/vol.mjs src/lib/data/tribes/mods/base/scripts.vol "\.cs$" <folder>`) and add it, then re-run `export-shapes.mjs`.
   - Include unnamed `InteriorShape` objects when gathering source files. Raindance's Blood Eagle rocket turret stands on the unnamed `cube.0.dis`. Match datablock names case-insensitively. Raindance spells `VehiclePad` as `vehiclePad` and uses `vehi_pur_poles.dts` at both creation pads.
   - For maps with `ForceField`, `DoorForceField`, or its stock size variants (3x4, 4x8, 4x14, 4x17, 5x5), the shared shapes use `forcefield.bmp` and `forcefield1.bmp` through `forcefield5.bmp` from the extract (original PBMP files, so their additive flag and palette ID survive). The exporter detects placements and reads frame order and timing from each DTS's `ambient` sequence.
   - For moving force-field doors, retain the `Moveable`, its sibling `SimPath` with ordered `PathMarker` children, and any sibling `GroupTrigger`. The exporter uses point zero for open and the last point for closed, and reads speed and trigger radius from `scripts/moveable.cs` under `TRIBES_EXTRACT`. Re-export `interiors.bin` for maps built before door support.

5. **Add the map** (the header picks a random map from `tribesMaps` on each page load when the URL names none) to `tribesMaps` in `maps.ts`. Preview it at `/tribes?map=<id>` or choose it in the expanded header's Map selector. The collapsed header downloads only the selected map's assets. A matching recording and its replay assets load when the header is expanded.
6. **Check** every camera with the Next camera button, with sound and music turned off. Check the other maps still load too, since the shaders are shared.

7. **Write the map's guide** with `node --experimental-strip-types scripts/tribes/export-guides.mjs <id>` (see Map guides).

### What the exporters already handle

Check this list against a new map rather than assuming it's covered.

- **Lightmaps.** Interior surfaces with baked light (surface flag `0x40`) use the `.dil` lightmaps, and Broadside's `.dil` layout is decoded. Interior materials are all `0x103` (unshaded texture), so lights and displays painted into interiors glow through their lightmaps.
- **Glowing shape materials.** Shape materials with shading flag `0x100` and no other shading bit are drawn unlit. The exporter lists them as `glows` in `interiors.bin`, and they include lamps, wall displays, armor pack lights and blinkers. Bit `0x2000` marks the blinkers (`*_blink0-4`), which step through their five frames.
- **Animated textures.** Displays and generator lights step through their frames. The station and ammo unit `activate`/`use` sequences play when the recording player uses a station.
- **Radar dishes.** The large and medium pulse sensors loop their DTS `power` tracks. A placed deployable pulse sensor uses its deployed pose and loops its own `power` track.
- **Elevator placement.** The exporter uses waypoint zero from the sibling `SimPath`, as the stock game does when a mission loads. Elevators render at that position in the preview.
- **Tilted objects.** Interiors and shapes with a full three-axis rotation, such as Raindance's rocks and the Diamond Sword vehicle pad, use the game's Z·X·Y order.
- **Rain.** Maps with mission rain draw depth-tested streaks using the original wind and intensity. The expanded map's Sound control adjusts the `rain.wav` loop. A ray above the camera checks the exported architecture for shelter and pauses both effects when it hits a ceiling or roof. Check under cover and in open sky with Free cam. The normal interior export supplies the geometry for every map.
- **Terrain reach.** The ground mesh is centred between the bases and reaches half their spacing plus the mission's visible distance and 100 m, at least 800 m. Widely spaced maps such as Acrophobia need this so the ground runs out into the fog, not before it.
- **Snow.** A `Snowfall` with `rain = "False"` exports as `snow`. Flakes fall in the same camera-following box as rain, at the same scale of the mission wind (so snow's `-35` falls at under half rain's `-75`), with a small sway. They stop under cover like rain, and the Sound control loops `snow.wav`, which the base scripts register as `SoundSnow` with a 2D loop profile like `SoundRain`.
- **Force fields.** The renderer blends the original palette colors additively after opaque geometry, with depth testing on and depth writes off. Preserve each placement's three-axis rotation. Raindance's two static fields have about 89.8° of pitch, which places them just below the generator-room ceilings. Use Free cam to inspect them and wait through the full 3.33-second loop to see the brief animated pulse.
- **Force-field doors.** In Free cam, approach a movable field or enter its group trigger, then step away to see it close. The camera acts as an authorized player. Proximity keeps a door open, and leaving starts the three-second close delay. A group trigger closes the door on exit. The preview uses a 2.5-second fade and the stock movement speed along the mission path. Static fields, including both in Raindance, keep their placed position. The preview does not execute mission scripts or simulate power, combat, team checks, or replay door events.
- **Not handled yet.** These need checking on each new map:
  - other translucent materials;
  - steam emitters and diagonal-door movement in Sulfurious;
  - interior light states other than state 0, and animated interior lights (check the `.dml` flags and the `lightParams` lines in the `.MIS`);
  - terrain layouts with multiple distinct blocks or square sizes other than eight metres.

## Map guides

`/tribes?map=<id>&ai` answers with a plain-text Markdown document instead of the page: the map's mission settings, every object, building sizes, texture names and colours, terrain grids, and links to the served files with their formats. It is meant for people rebuilding a map with the help of an AI, and nothing on the site links to it.

```
node --experimental-strip-types scripts/tribes/export-guides.mjs [map id ...]
```

- It writes `src/lib/data/tribes/guides/<id>.md` for the given maps, or all of them. Re-run it whenever a map's `maps.ts` entry, terrain, interiors or the shared shapes change.
- It reads the original missions (read-only) as well as the served files, so it lists objects the header doesn't draw. It stops if the texture names from the sources don't match the served sheets.
- The fixed text (file formats, the example script, what each datablock is) is in `guide-text.mjs`. The script warns about a datablock with no description there.
- `src/lib/server/tribesMapGuide.ts` serves the documents, called from `hooks.server.ts`.

## Adding a recording

1. Copy the `.rec` into `data/tribes/`.
2. Add an entry to `scripts/tribes/recordings.json`:
   - `file`: the `.rec` path.
   - `start` and `length` in ms.
   - `host`: the game name of the player who recorded it; their view is the smoothest.
   - `names` (optional): the names to show for players' game names.
   - `chatIds` (optional): chat sender ids to game names, only where they differ from the recording's player list.
   - `facingOffset` (optional): the host's facing correction. Left out, the exporter fits it from the host's velocity while running straight forward. The duel keeps its hand-fitted -2.117; the fit gives -2.271.
   - For team matches, `bounds` (`[[min x, min y, min z], [max x, max y, max z]]` around the map's play area, within its terrain heights) and `bases` (each team's base `[x, y]` from `maps.ts`, team 0 first). With these, every player the game sent the recorder is exported instead of one opponent.
   - Find each match's `start` from the "Match started." message and its end from the next mission change. One recording can hold several maps: the Malks file has Broadside, Snowblind and Towers.
3. Run `node scripts/tribes/export.mjs <id>`. It writes `static/data/tribes/replays/<id>.json`.
   - Players, teams and skins come from the recording: team 0 wears Blood Eagle, team 1 Diamond Sword.
   - Kill messages are matched against the players' game names, using the base mod's full message table (`$deathMsg` in game.cs, copied into `chat.mjs`). The message names the weapon, which the killer is then shown holding; shrapnel kills name none, since they can be a thrown grenade.
   - Only disc shots and their explosions, grenade blasts and chaingun fire are decoded. Mortar, plasma and blaster shots don't appear as plain floats in the ghost section, and their explosions aren't sent. In team matches `killShots.mjs` rebuilds one shot per kill instead, from the killer's figure to where the victim's figure stopped, timed to land at the kill. A kill is skipped when either figure is out of the recorder's view (about four in five on Broadside), so misses are never shown.
4. Add the replay to `tribesReplays` in `maps.ts` with its `mod`, `date`, `missionType` and `recordedBy`. A map with several recordings plays a random one on each page load.

### Team matches

`scripts/tribes/ghosts.mjs` reads the ghost section, which the duel exporter only searched for one floating-point position:

- A ghost update that carries a position has the ghost's index in the 9 bits that start 22 bits before its plain f32 x, y, z, then seven clear bits and a set one. Requiring that marker rejects nearly all noise.
- A player's ghost is replaced when they die, so each index gives a life. Lives shorter than four seconds, covering under 15 m, or updated less than 1.5 times a second are dropped (discs, flags, fixed objects, noise).
- A life goes to the team whose base it starts nearer to; players respawn in their own base. A team's lives that don't overlap share one figure, named after the team ("Blood Eagle 3"), since ghosts don't carry player names. The renderer hides a figure while it has no samples.
- The game only sends what is near the recorder, so figure counts follow where they were: 1 to 16 on the Malks vs MX3 Broadside match. No team match is on the site yet: the figures' tracks are too patchy for the camera to follow smoothly.

Only base-mod recordings are supported. Base scripts are in `src/lib/data/tribes/mods/base/scripts.vol`.

## Server browser icons

The `/tribes` server browser uses the Join Game screen's own bitmaps: ping dots, lock, dedicated, favorite and timeout icons, sort arrows and the drop-down arrow. They are 8-bit PBMPs that use `Shell.ppl`, and palette index 0 is transparent. The game has no buddy icon file, so `static/images/tribes/browser/i-buddy.svg` was drawn to match.

```
node scripts/tribes/vol.mjs T:/trorbs/base/Shell.vol "^(I_.*|CH_Sort.*|POP_Arrow.*)\.bmp$|\.ppl$" data/tribes/shell
node scripts/tribes/vol.mjs T:/trorbs/base/ShellCommon.vol "^I_Favorite\.bmp$" data/tribes/shell
node scripts/tribes/export-browser-icons.mjs data/tribes/shell static/images/tribes/browser
```

The column widths come from the game's default `$pref::ServerColumnDisplay` values, and the buddy list follows `updateBuddyList()` and `JGBuddyCombo::select()` in the base scripts.

## Orb armors

The light and heavy clan skins are `orb.larmor.bmp` and `orb.harmor.bmp` in `base/skins/OrbSkins.vol`. They use palette 1136 from `lush.day.ppl`, like the stock team skins. The exporter writes each armor's full-detail mesh, node tree and `run` sequence to one model file, and every texture as a 256×256 layer of one sheet:

```
node scripts/tribes/vol.mjs T:/trorbs/base/skins/OrbSkins.vol "." data/tribes/orbskins
node scripts/tribes/export-orb-armor.mjs data/tribes/orbskins static/data/tribes/orb-armors.json static/images/tribes/orb-armors.png
```

- Gear goes in an armor's `gear` list: a shape, the armor node it rides on, an optional sequence posed at its end, then a turn, scale and offset in that node's space. The hand node points +y along the barrel, and each armor faces +y with its right side on +x.
- The light carries a `disc` launcher and a `jetpack` (the energy pack's shape) on its back. The heavy carries a `shieldpack` on its back, and at the gun hand two `sniper` rifles (the Annihilation railgun's shape) as rails at five and seven o'clock with an energy pack lying between them, its coils running into the rails, and a second pair of coils just behind.
- Armors have no firing animation; the game only animates the weapon. Each armor fires at random, on its own timer: the renderer turns its shoulder (`fire.shoulder`, `rhumerus`) until the gun points straight ahead and level, holds it, fires, and lowers it. The heavy fires Annihilation's railgun round, its trail (trail type 1, the `rtrail1`–`rtrail6` frames exported as `trail`) running from the muzzle along the gun, with a green sparkle at the front of the energy pack and the railgun's red weapon-fire light. The light fires the stock `DiscShell`: the `discb` shape (exported as `disc`, its glow surfaces drawn as added light), flying at the round's speed with a blue-tinted trail and its blue light.
- Other events, picked at random with shooting: the light jet-jumps (blending in its `jet` and `fall` moves, with the `lflame` jet flame exported as `flame` under its pack), fires a disc near the top and jets again to land. The heavy dodges a `FlierRocket` (the `rocket` shape, with its own flare and trail) by strafing right (its `side left` move played backwards) and back.
- Now and then, on its own timer, a scout (`flyer`, exported as `scout`) flies up from behind the team and banks off to their right. A light armor in the Orb skin rides it, baked in at the `dummy pilot128` node in its held `flyer root` pose.
- The light can also take a laser rifle shot to the head: a `laserpulse` beam (`sniperLaser`) from far off ahead, then its `die head` move while the ground carries the body back out of view, and it respawns running a few seconds later.
- Or a mortar round (`mortar`) lying ahead comes towards the light with the ground, smoking (`mortartrail`, frames `mtrl00`–`mtrl06`), and goes off just after it passes behind the light: the explosion plays the `em00`–`em14` frames (`mortarExp`), the light dies with `die blown back` and respawns like the head shot, and the heavy flinches (a touch of `die back`) while its shield flares towards the blast (`shield`, frames `shield00`–`shield11`) and keeps running.
- The heavy can also take a bullet to the head: a chaingun ricochet spark (`chainspk`, frames `chn00`–`chn10`, from `bulletExp0`) plays on its head and its shield flares towards the shot just after.
- The texture sheet holds the layers in rows of eight, to stay inside browsers' image size limits.
- On another timer the heavy transport (`hover_apc`, exported as `transport`) passes slowly in a straight line beside the team, on whichever side keeps it in the camera's view. A light armor in the Orb skin pilots it (`apc pilot` at `dummy pilot128`). The four `dummy passenger` seats are exported as `seats`, and `passengers` holds medium armors (chaingun, plasma or disc) and heavies (mortar, grenade launcher or chaingun) in the Blood Eagle and Diamond Sword skins (`apc root`), the gun on the highest-detail `dummy hand` node. Each pass fills every seat with a random one, facing a random way and slowly looking around. The muzzle and sparkle points (`fire`) are measured from the gear when exporting.
- Each armor's `stride` is how fast its planted foot passes back in the run, measured when exporting. The floor grid scrolls at the average and each armor's run plays at the rate that matches it, so neither's feet slide.
- A shape's numbered bitmaps (`PULSE00.BMP` to `PULSE08.BMP`) are frames of one animated texture. The exporter lists each set's layers in `cycles`, and the renderer steps through them.
- Each move's node 0 carries its ground travel (`run` moves 4.7 m a cycle), so `src/routes/tribes/orbArmor.ts` leaves node 0 at rest to run in place.
- The renderer poses the nodes on the CPU, since there are too many for vertex shader uniforms, and draws faces with clockwise winding.
