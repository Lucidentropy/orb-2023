# Valheim start-screen scene

The background of `/valheim` is a WebGL2 rebuild of Valheim's own start screen (the campfire in the forest), made from the game's files. This file covers how the assets are exported, what was learned about the game's data, and how each effect is done.

## Files

| What | Where |
| --- | --- |
| Exporter (start scene) | `scripts/valheim/export_menu.py` |
| Shared export code (bundles, meshes, materials, textures) | `scripts/valheim/export_scene.py` |
| Humanoid pose sampling | `scripts/valheim/pose.py` |
| Export how-to | `scripts/valheim/README.md` |
| Renderer | `src/routes/valheim/scene.ts` |
| Svelte wrapper and fallback gradient | `src/routes/valheim/ValheimScene.svelte` |
| Exported scene | `static/data/valheim/menu.bin`, `static/images/valheim/menu-textures.png` |
| UI art and font | `static/images/valheim/ui/`, `static/fonts/valheim/Norse.otf` |

The game install (`T:\SteamLibrary\steamapps\common\Valheim`) is read-only. Never write into it.

## Running the export

```
python -I scripts/valheim/export_menu.py "T:/SteamLibrary/steamapps/common/Valheim" .
```

Use a Python with UnityPy and Pillow (no numpy needed). It prints the model, instance, triangle, texture and light counts. Then reload `/valheim`.

## Where the data lives

- Valheim is Unity 6. Its assets are UnityFS bundles in `valheim_Data/StreamingAssets/SoftRef/Bundles/`, named by short hashes.
- The start scene is bundle `10ba9da1`. Objects in it point at other bundles by CAB name. A missing one shows up as a `FileNotFoundError` for `cab-…`. Find the bundle holding that CAB and add it to `DEPENDENCIES`. Some are second-level (a dependency's own dependency), such as `297bcf51` (runestone) and `eb7a4308` (distant water).
- Unity's built-in meshes (Cube, Quad, Plane) aren't in any bundle. `builtin_mesh` rebuilds them (Plane is 10×10 m, normal +y).
- UnityPy attribute names differ from the editor's: the camera uses `field_of_view`, `near_clip_plane` and `far_clip_plane`. An Avatar has no `read_typetree`; use `avatar.object_reader.read_typetree()`, and its fields sit under a `data` wrapper.

## Coordinates

Unity is left-handed; the renderer is right-handed. Every instance matrix becomes `F·M·F` with `F = diag(-1, 1, 1)`, vertex x is negated and triangle winding is reversed. When reading heights back from exported vertices, remember the negated x (`x = -vx + world_x`).

## Scene contents

- **Camera:** `CameraMarker_Main`, field of view 60°. The renderer widens it on narrow screens and adds a slight drift.
- **Render settings:** exp² fog, colour (0.18, 0.26, 0.35), density 0.025; trilight ambient (sky, equator, ground).
- **Lights:** the fire point light (orange, range 15) with flicker, a red point light, a white spot on the character spot, an orange spot over the trees and a warm directional sun.
- **Objects:** menu pines and pine trees, `MenuRock` and `Rock_3/4` (mossy), small stones, fire logs, ash, fog planes (`menu_fogplane`, dust texture), and a cloud cylinder (`distantclouds`, scale 1000).
- **Clutter:** the scene doesn't store grass; the game scatters it at runtime. The exporter scatters grass, groundcover and ferns on the terrain in front of the camera (counts in `CLUTTER_COUNT`), kept 10 m or more from the camera so the foreground isn't a wall of ferns.

## Terrain: the dig floor

The most important finding. The scene's nine `Terrain` tiles carry a baked `___Heightmap` mesh (main tile 4225 verts at 2 m spacing, the rest 1089 at 4 m). That mesh is not the ground you see in game: it is the **dig floor**, the lowest you can dig down to, about 8 m under the natural surface. The game builds the real ground on top at runtime.

How it was found: every rock, stone and tree sits 5.8 to 7.8 m above the saved mesh (median 6.7). The collision mesh is identical, and no mirroring or rotation of the tiles lines them up. The only place that matched was the fire, which the game flattens at runtime.

The fix in `raise_terrain`:

1. Raise every terrain vertex by `DIG_DEPTH`. It is tuned to 7.25 m by eye: 8 m buried some foreground rocks.
2. Apply the fire's `LevelTerrain` modifier, using its own MonoBehaviour values (`m_levelOffset`, `m_levelRadius`, `m_smoothRadius`, `m_smoothPower`): flat inside the level radius, blending back to the raised ground by the smooth radius.

Normals still come from the original mesh, so the lighting on slopes near the fire is slightly off. Terrain tiles must skip view culling, or a tile can drop out and leave a hole.

## Materials

- `material()` uses `_MainTex` and `_Color`. Materials without `_MainTex` are skipped. The player's `skin` has none (the game tints it at runtime), so it gets a white layer and a skin colour.
- Rocks have a `_MossTex` layer (`forest_d`).
- Names drive blending: `fogplane` → `blend: 'fog'`, `clouds` → `blend: 'sky'`.
- All textures go into one 256×256 texture array, saved as a single sheet PNG. That keeps the download small (about 4 MB total) but makes textures soft up close; 512 would be about four times the size.

## Effects

Draw order: sky (blended, no depth write), opaque, fog sheets (blended), then particles. The frame is drawn to an MSAA framebuffer, then bloom, sun shafts and a colour grade.

- **Lighting:** Unity-style point and spot attenuation, up to 6 lights. The fire light flickers. The sun is scaled down (`uSunShadow` 0.5) to stand in for missing tree shadows.
- **Fog:** exp² from the scene settings at 0.55× density (full density looked washed out). It also has:
  - a warm tint near the fire,
  - sun scattering: fog toward the sun glows orange (a broad term plus a tight core), which gives the back-lit haze on the left of the start screen,
  - height fog: mist pools in low ground (below about 46 m), starting a few metres from the camera.
- **Fog sheets:** the scene's own fog planes. Their dust texture scrolls across them in the wind direction, in two layers at different scales and speeds, and fades near the camera. Alpha is 0.22; higher looked milky.
- **Rocks:** painted rock on the mesh's UVs, as in game, with world-mapped moss over upward faces and a noise-broken edge. World-space (triplanar) rock smeared the painted texture into flat orange, so don't go back to it.
- **Terrain:** world-tiled forest, dark forest, moss and dirt textures, with dirt near the fire.
- **Wind:** plants bend along one direction (0.8, 0.6), growing toward their tips (height^1.5), with slow gusts and faster flutter. Rocks and terrain don't move. The direction and strength are a fixed vector so the storm weather can drive them later.
- **Fire:** flipbook flames (`flameball_flipbook`), sparks, a glow, and a smoke column that grows, drifts with the wind and cools from orange to grey.
- **Charred in the trees:** the scene places four Charred with `EyeGlow` and `fx_charred_chestglow` particle systems. Their positions are exported (`glows` in the metadata) and drawn as blinking orange eye pairs and faint chest glows behind the mist.
- **Bloom:** bright pass `smoothstep(0.8, 1.0)`, three blur passes, ×0.6 in the composite. Anything stronger blew out the fire and the sky.
- **Grade:** extra saturation and a slight gamma (1.15) to undo the faded look.

## Characters (not finished)

The game's figure at the fire is the player's own save character, spawned at runtime. `pose.py` samples a humanoid clip and converts muscles to bone rotations:

- Human curves are ordered RootT (3), RootQ (4), four IK goals × 7, then 95 muscles. A binding's attribute minus 7 is its curve index.
- Bone rotation = `PreQ · ZYRoll2Quat(halfTan(sgn·angle)) · conj(PostQ)`, with angle = `m · (m < 0 ? -min : max)` from the avatar's axes.
- `m_HumanBoneIndex` can be shorter than 55; guard it.

The player body still exports with no parts, so `CHARACTERS` is empty for now. Hair and beard aren't attached either.

## Mistakes to avoid

- Don't place objects on the saved terrain mesh: it is the dig floor (see above).
- Don't triplanar-map textures painted for a mesh's UVs.
- Don't trust one dependency bundle list; check for second-level dependencies.
- Don't crank fog, fog sheets or bloom to fake atmosphere: the start screen is darker and contrasty, with haze mainly toward the sun.
- Keep the credit line in the page footer: the models and textures are Iron Gate's.
