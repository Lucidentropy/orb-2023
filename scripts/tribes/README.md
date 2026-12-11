# Tribes replay exporters

These scripts rebuild a Tribes map and a recorded match from the game's own files for the `/tribes` header replay. Only lush maps are supported so far.

The game install (`T:/trorbs`) is read-only. Copy what a script needs out of it; never move or write files there. Inputs that aren't served to visitors go in the gitignored `data/tribes/`. What the site loads goes in `static/`, and `src/lib/data/tribes/maps.ts` holds each map's settings and each replay's details.

## Adding a map

Use Broadside as the worked example. Run each step and paste what it prints into the map's entry in `maps.ts`.

1. **Mission values.** Run `node scripts/tribes/mission.mjs T:/trorbs/base/missions/<Map>.MIS`. It prints the CD track, the two team bases and a camera for each observer drop point, named after the nearest base. Copy these into `cdTrack`, `bases` and `observers`.
   - The sun, haze distances and sky height also come from the `.MIS`. Copy them by hand for now.
   - If the observer cameras sit too low or aim wrong, set `cameraOffset: [metres up, tilt]` on the map rather than editing the generated rows. Broadside needs none.
2. **Terrain and sky.** Copy the map's `.dtb` out of its volume and `lush.day.ppl` into `data/tribes/terrain-source/`. Then run:

   ```
   node scripts/tribes/terrain/export-terrain.mjs data/tribes/terrain-source/<map>.dtb data/tribes/terrain-source/lush.day.ppl T:/trorbs/extract/lush static/data/tribes/maps/<map>/terrain.bin static/images/tribes/worlds/lush/tiles.png static/images/tribes/worlds/lush/sky.png
   ```

   - The height range comes from the `.dtb` header, and the lighting block is found automatically.
   - Copy the printed `heightRange` into `maps.ts`. The printed haze colour is a check against the renderer's.
   - The tile sheet only holds the tiles the map uses. A second lush map will need its own sheet path (or a merged sheet) so it doesn't overwrite Broadside's.

3. **Interiors and shapes.** Copy the interiors' `.dig`, `.dml` and `.dis` files, their bitmaps and the mission's `.dil` lightmaps into `data/tribes/interiors-source/`. Then run:

   ```
   node scripts/tribes/interiors/export-interiors.mjs data/tribes/interiors-source T:/trorbs/base/missions/<Map>.MIS <interiors.bin> <interiors.png> <lightmaps.png>
   ```

   - Shapes (`.DTS`) are read from `TRIBES_EXTRACT` (default `T:/trorbs/extract`).
   - The script stops on a missing bitmap. Copy that bitmap from the extract into `itex/` and run it again.
   - Any shape the mission places that isn't in the script's `SHAPES` and `ANIM` tables yet needs adding there.

4. **Check** in the header with the Next camera button: every observer camera, both bases and the midfield, with sound and music turned off.

### What the exporters already handle

Check this list against a new map rather than assuming it's covered.

- **Lightmaps.** Interior surfaces with baked light (surface flag `0x40`) use the `.dil` lightmaps, and Broadside's `.dil` layout is decoded. Interior materials are all `0x103` (unshaded texture), so lights and displays painted into interiors glow through their lightmaps.
- **Glowing shape materials.** Shape materials with shading flag `0x100` and no other shading bit are drawn unlit. The exporter lists them as `glows` in `interiors.bin`, and they include lamps, wall displays, armor pack lights and blinkers. Bit `0x2000` marks the blinkers (`*_blink0-4`), which step through their five frames.
- **Animated textures.** Displays and generator lights step through their frames. The station and ammo unit `activate`/`use` sequences play when the recording player uses a station.
- **Not handled yet.** Nothing for translucent materials, interior light states other than state 0, or animated interior lights. Check a new map's `.dml` flags and the `lightParams` lines in its `.MIS` for these.

## Adding a recording

1. Copy the `.rec` into `data/tribes/`.
2. Add an entry to `scripts/tribes/recordings.json`:
   - `file`: the `.rec` path.
   - `start` and `length` in ms.
   - `host`: the game name of the player who recorded it; their view is the smoothest.
   - `names` (optional): the names to show for players' game names.
   - `chatIds` (optional): chat sender ids to game names, only where they differ from the recording's player list.
   - `facingOffset`: fitted per recording against the host's velocity while running forward. See `data/tribes/recording-notes.md`.
3. Run `node scripts/tribes/export.mjs <id>`. It writes `static/data/tribes/replays/<id>.json`.
   - Players, teams and skins come from the recording: team 0 wears Blood Eagle, team 1 Diamond Sword.
   - Kill messages are matched against the players' game names.
4. Add the replay to `maps.ts` with its `mod`, `date`, `missionType` and `recordedBy`.

Only base-mod recordings are supported. Base scripts are in `src/lib/data/tribes/mods/base/scripts.vol`.
