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
| Particle systems (shaders and settings) | `src/routes/valheim/particles.ts` |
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

- **Camera:** the full `CameraMarker_Main` pose with the Main Camera's 60° vertical field of view and clip planes. The viewport aspect changes the horizontal field of view while the vertical scale stays fixed.
- **Render settings:** exponential fog, colour (0.18, 0.26, 0.35), density 0.025; the renderer still uses the exported sky, equator and ground colours for ambient lighting.
- **Lights:** the fire point light (orange, range 15) with flicker, a red point light, a white spot on the character spot, an orange spot over the trees and a warm directional sun.
- **Objects:** menu pines and pine trees, `MenuRock` and `Rock_3/4` (mossy), small stones, fire logs, ash, fog planes (`menu_fogplane`, dust texture), and a cloud cylinder (`distantclouds`, scale 1000).
- **Clutter:** the scene doesn't store grass; the game scatters it at runtime. The exporter scatters grass, groundcover and ferns on the terrain in front of the camera (counts in `CLUTTER_COUNT`), kept 10 m or more from the camera so the foreground isn't a wall of ferns.

## Terrain: the dig floor

The most important finding. The scene's nine `Terrain` tiles carry a baked `___Heightmap` mesh (main tile 4225 verts at 2 m spacing, the rest 1089 at 4 m). That mesh is not the ground you see in game: it is the **dig floor**, the lowest you can dig down to, about 8 m under the natural surface. The game builds the real ground on top at runtime.

How it was found: every rock, stone and tree sits 5.8 to 7.8 m above the saved mesh (median 6.7). The collision mesh is identical, and no mirroring or rotation of the tiles lines them up. The only place that matched was the fire, which the game flattens at runtime.

The fix in `raise_terrain`:

1. Raise every terrain vertex by `DIG_DEPTH`. It is tuned to 6.75 m by eye against the in-game start screen: 8 m buried some foreground rocks.
2. Apply the fire's `LevelTerrain` modifier, using its own MonoBehaviour values (`m_levelOffset`, `m_levelRadius`, `m_smoothRadius`, `m_smoothPower`): flat inside the level radius, blending back to the raised ground by the smooth radius.

Normals still come from the original mesh, so the lighting on slopes near the fire is slightly off. Terrain tiles must skip view culling, or a tile can drop out and leave a hole.

## Materials

- `material()` uses `_MainTex` and `_Color`. Materials without `_MainTex` are skipped. The player's `skin` has none (the game tints it at runtime), so it gets a white layer and a skin colour.
- Rocks have a `_MossTex` layer (`forest_d`).
- Names drive blending: `fogplane` → `blend: 'fog'`, `clouds` → `blend: 'sky'`.
- All textures go into one 512×512 texture array, saved as a grid sheet PNG (`SHEET_COLUMNS` wide) and uploaded layer by layer. The source textures are small in the game too (rocks and terrain 256, menu pines 256 and 512, grass 32): Valheim's crisp look comes from **point filtering**, not resolution. Every scene texture except the fog plane's dust uses Unity's Point filter mode. The exporter records each texture's filter mode (`filters`), enlarges point-filtered textures with nearest-neighbour so texels stay exact, and the renderer picks a point or bilinear sampler per texture. Smooth filtering made everything look blurry and low-res.

## Effects

### Lighting sources in the installed game

The start-scene bundle `10ba9da1` contains the original settings below. These are serialized values. Camera scripts and the player's graphics settings can change which passes run and how they behave at runtime.

| Source | Verified settings |
| --- | --- |
| `RenderSettings` | Fog enabled, mode 2, density 0.025. Ambient mode 3, intensity 1.01, and a serialized 27-coefficient ambient probe. The skybox material is `skybox_menu`, using `Custom/SkyboxProcedural`. |
| Scene lights | Soft shadows on the directional light (strength 1), `Spotlight_trees` (0.83), and the campfire point light (0.516). |
| `LightFlicker` | Intensity 0.1, speed 5, and movement 0.15 on the fire light. |
| Main Camera `SunShafts` | Depth texture enabled, radial blur iterations 2, blur radius 3.65, intensity 0.4, and max radius 0.648. The component references the sun transform and two shaders. |
| Main Camera `PostProcessingBehaviour` | References the `ingame` profile (path ID `-5654458244375810705`). Bloom is enabled with intensity 0.3, threshold 0.7, soft knee 0.7, radius 5, and anti-flicker enabled. The profile references a lens-dirt texture and sets its intensity to 10.4. |
| `ingame` color grading | Enabled, with post-exposure 1, temperature −8, contrast 1.2, and authored red-channel and luminance-versus-saturation curves. |
| Main Camera `CameraEffects` | `m_forceDof` is enabled, while the linked profile's depth-of-field flag is disabled. Confirm the final camera state in game before porting this effect. |

Use the referenced materials, textures, and profile alongside an in-game frame from this build when validating a port.

Draw order: shadow map, depth only, sky and clouds, opaque, then mist (fog sheets and particles) in a half-size buffer, specks (dust and sparks), then bloom, sun shafts and a colour grade. The scene is drawn to an MSAA framebuffer and the mist is blended over it once resolved. See [Performance](#performance).

- **Lighting:** up to six lights. The spotlights use the inner and outer cone angles from the bundle with the renderer's existing smooth falloff. The fire light flickers. The directional light uses a filtered WebGL shadow map 240 m wide (2048²) centred on the fire, so the forest in view is in the trees' shade; at 96 m everything beyond the camp counted as sunlit and the forest looked washed out. It also uses with the scene light's serialized shadow strength and bias settings. Opaque meshes use the same wind deformation in the depth and color passes. The shadow map covers a single region. Unity's cascades and the spotlight and campfire shadow maps are still absent.
- **Fog:** the opaque pass uses the scene's fog enable flag, mode, density, and colour. It evaluates Unity's built-in OpenGL fog formula with clip-space depth. The browser tone curve is applied to surface lighting before the fog blend so it preserves the authored fog color at full opacity. The separately drawn fog planes still use their existing material approximation.
- **Fog sheets:** the scene's fog planes use `Custom/LitParticles` like the fog particles: the material's `_Color` (0.31, 0.41, 0.55) times the dust texture on the mesh's own UVs, alpha from the texture, faded over 0 to 2 m from the camera and against geometry within `_ZFadeDistance` (3 m). They don't scroll.
- **Rocks:** painted rock on the mesh's UVs, as in game, with world-mapped moss over upward faces and a noise-broken edge. World-space (triplanar) rock smeared the painted texture into flat orange, so don't go back to it.
- **Terrain:** world-tiled forest, dark forest, moss and dirt textures, with dirt near the fire.
- **Wind:** plants lean along the scene's wind direction (`MenuScene.m_windDir`, (0, 0, 1)) and rock on a slow wave with a per-plant phase, more toward their tips (height^1.5). Grass rocks faster than trees; rocks and terrain don't move. The amplitudes and speeds are hand-set: Valheim's vegetation shader isn't readable.
- **Particle systems:** every particle system that is active in the scene hierarchy is exported with its module settings (`particles` in the metadata) and simulated on the GPU by `particles.ts`. These are the start screen's fire and mist:
  - `flames (1)` (`Custom/Gradient Mapped Particle`, 8×8 flipbook). The flipbook is grey; the flame colour comes from the system's custom data stream, an HDR gradient from (2, 1.22, 0) to (0.25, 0.16, 0) over each particle's life, multiplied by the flipbook value. Blending is the material's SrcColor/One.
  - `sparcs (1)`, `flare` and `smoke (1)` at the fire.
  - `areafog`, `thick fog`, `thick fog (1)` (`Custom/LitParticles`), `mountain fog` and `dust` (`Lux Lit Particles`) and `Godrays` (stretched billboards 40× their width).
  - Gradient-mapped flames: Unity passes custom vertex streams raw, so the HDR custom colour is used as is, while the vertex colour and the sRGB flipbook are linearised. Converting the custom colour too blew each flame card out into a solid blob. The flipbook has no mipmaps in game, so it is always sampled at full size; textures with mipmaps use them. Exported textures have v flipped, so particle quads flip v too, or flipbook frames draw upside down.
  - Only the Lux shader declares `_WrappedDiffuse`; `Custom/LitParticles` gets plain front lighting. A default full wrap lit every fog card from behind and built a pale grey veil.
  - The lit particle shaders are lit by the scene's lights and ambient on a camera-facing card, using the material's `_WrappedDiffuse` and `_Translucency` so the low sun shines through the mist from behind.
  - Each slot is a particle reborn every `slots / rate` seconds, so the emission rate, lifetimes, start values, shapes (box, sphere, cone), velocity and force modules, size, colour and alpha over life, rotation, flipbooks, render modes (billboard, stretched, horizontal, vertical), max particle size, soft-particle and camera fades follow the exported values. Systems draw far to near.
  - Materials keep values for properties of shaders they used before, so only floats the material's current shader declares are exported. The flare's material still carried camera-fade distances from another shader that faded it out.
  - Approximations: the noise module is a smooth periodic stand-in for Unity's curl noise; curves are interpolated linearly between keys (Unity uses Hermite tangents), and start values given as curves use their first key; particle normal maps and Lux's exact lighting model aren't reproduced.
- **Not in the game's start screen:** the Charred (`Menu_Twitcher`) with their eye and chest glows, the greydwarfs, seekers and fog ball are all switched off in the scene, so they are not drawn. Only `props_al/Monsters/Menu_Seal` is active among the creatures.
- **Bloom:** the composite uses the intensity from the Main Camera's linked profile (0.3). The bright pass and blur still operate on the renderer's tone-mapped scene buffer.
- **Sun disk:** the WebGL sky draws a disk in the directional light's direction using size and exposure from `skybox_menu`. The disk shape is evaluated in WebGL.
- **Sun shafts:** the radial pass uses the scene's `sunshaft_target` position. A half-resolution pass masks bright sky with the opaque depth buffer and the component's color threshold and radius. It applies the authored blur radius and iteration count, then screen-blends the mask using the authored shaft color and intensity. Its source is the WebGL sky and scene buffer.
- **Linear HDR:** surfaces, particles and the sky render linear radiance into half-float targets (8-bit where `EXT_color_buffer_float` is missing). There is no tone curve in the lighting; the grade below does the tonemapping, as Unity does.
- **Bloom prefilter:** Post-processing v1's soft-knee threshold with the profile's threshold 0.7 (converted to linear) and soft knee 0.7, added at intensity 0.3 before exposure. The blur is still the renderer's three Gaussian passes, not v1's pyramid with radius 5.
- **Colour grading (`grading.ts`):** the `ingame` profile's settings in Post-processing v1's order: post-exposure (+1 EV, ×2), white balance in LMS space (temperature −8, tint 0), contrast 1.2 around ACEScc mid grey in LogC, saturation times the luminance-vs-saturation curve, ACES tonemapping (tonemapper 1), then the master and red curves. Curves are evaluated as Unity's AnimationCurve (Hermite with the exported tangents) and baked into 64-step tables. Assumptions: the saturation curve is indexed by LogC-encoded luminance (the v1 LUT is built over LogC colour; indexing by linear luminance turned the whole scene grey), the curves run after tonemapping, and ACES is a fitted approximation of the full reference transforms.

## Performance

The scene is heavy on fill rate: dense alpha-tested foliage plus about 250 large mist cards stacked near the camera. These keep it affordable, and all but the quality steps leave the picture practically unchanged (mean difference about 0.1 of 255):

- **Depth first:** `DEPTH_FS` does the alpha test and lays down depth, then the lit pass draws with `depthFunc(EQUAL)` and no `discard`, so each visible pixel is lit once. Both use `MODEL_VS` with `invariant gl_Position`. The alpha cutoff lives only in `DEPTH_FS`, which must bind the same sampler as the lit pass.
- **Half-size mist:** fog sheets and every particle system except the specks (size under 0.1 m) draw into `mist`, without MSAA. Its alpha holds how much of the scene shows through (`blendFuncSeparate`), which keeps the result the same as blending straight onto the scene. `MIST_FS` scales it up by depth so it doesn't bleed over edges. With no depth buffer there, the shaders compare against `uSceneDepth` themselves.
- **Mist lighting per vertex:** the lit cards are split 6×6, with point and spot lights worked out per vertex. Only the sun's shadow is looked up per pixel, once.
- **Shadow filter:** the 3×3 filter takes four lookups, placed between texels to give the same weights as nine. Surfaces facing away from the sun skip it.
- **Shadow map:** redrawn every 100 ms rather than every frame.
- **Frame rate:** capped at 30 fps, since the camera never moves. Uncapped, a 144 Hz screen drew it 144 times a second.
- **Quality steps:** `ValheimScene.svelte` caps the canvas at 1920×1080 pixels' worth and lowers resolution and MSAA (`QUALITY`) when frames keep arriving late. If the lowest step still can't reach 10 fps, the scene stops on a still frame. Touch devices start one step down.
- **Phone address bar:** the backdrop is `100lvh` tall, so the bar sliding in and out doesn't rebuild the render targets while scrolling.

GPU time per frame on an RTX 3080 Ti, before and after: 1.8 to 0.5 ms at 1440×810, 10.2 to 3.1 ms at 3840×2160.

## Historical humanoid exporter notes

The game's figure at the fire is the player's own save character, spawned at runtime. `pose.py` samples a humanoid clip and converts muscles to bone rotations:

- Human curves are ordered RootT (3), RootQ (4), four IK goals × 7, then 95 muscles. A binding's attribute minus 7 is its curve index.
- Bone rotation = `PreQ · ZYRoll2Quat(halfTan(sgn·angle)) · conj(PostQ)`, with angle = `m · (m < 0 ? -min : max)` from the avatar's axes.
- `m_HumanBoneIndex` can be shorter than 55; guard it.

The unused humanoid exporter path still exports the player body with no parts, so `CHARACTERS` stays empty. The figure at the fire in game is the player's own character from their save, so it isn't in the scene files.

## Scene data still to use

The scene holds more that isn't rebuilt yet:

- `MenuScene` on `Backgroundscene`: sun fog colour (0.31, 0.19, 0.15), fog colour, ambient colour, fog density 0.025, wind direction (0, 0, 1) and wind intensity 0.3. How Valheim's shaders blend the sun fog colour isn't in the files.
- `ClutterSystem` on `Backgroundscene`: the game's grass and shrub rules (`grass green` 200 per patch, scale 1 to 2.3, tilt up to 25°; `forest shrubs` 8 per patch in forest; more entries). The exporter's own scatter (`CLUTTER_COUNT`) is still a stand-in for these.
- `AmplifyOcclusionEffect` (ambient occlusion: radius 3, power 3, intensity 1, fading from 20 m) and `DepthOfField` (focal length 15, aperture 0.612, max blur 1.5) on the Main Camera.
- The sky is still a hand-made gradient. The scene's skybox is `skybox_menu` (`Custom/SkyboxProcedural`), which isn't rebuilt yet.
- The profile's chromatic aberration and motion blur are enabled in game but not drawn.
- `LightFlicker` on the fire light (intensity 0.1, speed 5, movement 0.15); the renderer's flicker is still its own sine mix.
- The active seal (`Menu_Seal`) and the rock moss edge noise, which is hand-set.

## Mistakes to avoid

- Set `UNPACK_IMAGE_HEIGHT` as well as `UNPACK_ROW_LENGTH` when uploading texture layers from the sheet. Without it, WebGL rejects every layer below the sheet's first row (`invalid unpack params combination`), leaving black rocks and no fire, grass or mist.
- Don't light mist cards per pixel or draw them at full size.
- Don't add anything the scene files don't contain. Check that an object is active in the hierarchy (every parent too) before drawing it: the Charred and their glows are in the scene but switched off.
- Don't blur point-filtered textures with bilinear or mipmap-linear sampling.
- Don't read material floats the material's shader doesn't declare.

- Don't place objects on the saved terrain mesh: it is the dig floor (see above).
- Don't triplanar-map textures painted for a mesh's UVs.
- Don't trust one dependency bundle list; check for second-level dependencies.
- Don't crank fog, fog sheets or bloom to fake atmosphere: the start screen is darker and contrasty, with haze mainly toward the sun.
- Keep the credit line in the page footer: the models and textures are Iron Gate's.

## Hand-tuned look (not from the game files)

Matched by eye to in-game screenshots; these are the only deliberate departures from the exported data.

- **Sky:** a painted gradient, golden toward the left of the view and forest-blue toward the right (a darker orange and violet version read far worse), plus the sun glow and the game's sun disk.
- **Fog colour:** the distance fog takes the same split, warm on the left and the game's fog colour on the right.
- **Fog density:** the scene's exponential fog (0.025) is scaled by `FOG_SCALE` (0.4). At full strength everything past the camp turned into a flat blue haze, much heavier than in game; the game's own shaders likely apply fog differently.
- **Ambient:** the scene's ambient colours are scaled by `AMBIENT_SCALE` (1.8; at the game's 1.0 the scene read too dark), since the foreground rocks were too dark to make out. The game probably gets this light from reflection probes and its lit shaders, which aren't recreated here.
- **Sun strength:** the sun's direction is the game's (about 11° above the horizon, from the left), but its intensity is scaled by `SUN_SCALE` (1.6) so the low light reaches past the trees.
- **Rock moss:** moss covers only the flatter rock tops (normal y above about 0.75), at most 85%. With moss on every upward face, the rocks used the same moss as the ground and blended into it.
- **Flame flipbook filtering:** `flameball_flipbook` (256², DXT1, 8×8 frames of 32 px) is imported with point filtering, but stretched over the 1.5 to 3 m flame cards each texel shows as a block, unlike the soft flames in game. The gradient-mapped flames sample it bilinearly.
- **Rock moss:** each rock material's own `_MossTex` tiling (`rock1` 8, `Rocks_3_roughness` 1) and `_MossTransition` set the moss scale and how far down the sides it reaches (world xz × tiling / 16; cover from n.y of 0.95 − transition). The moss is sampled bilinearly: point-sampled at the old fixed 3 m tiling, the terrain's pixel-art texture speckled black and brown and matched the ground.

## Reading the game's compiled shaders

Unity ships each shader as compiled programs only. They can still be read:

1. Load the `Shader` object with UnityPy. `compressedBlob`, `offsets`, `compressedLengths` and `decompressedLengths` hold one LZ4 block per platform (`platforms`: 4 is Direct3D 11, 18 is Vulkan). Decompress with `lz4.block.decompress(..., uncompressed_size=...)`.
2. The Direct3D block contains one `DXBC` container per variant (vertex and pixel, per keyword set such as `SOFTPARTICLES_ON` and the fog modes). Each holds `ISGN`/`OSGN` (inputs and outputs) and `SHDR`/`SHEX` bytecode.
3. A small SM4/5 disassembler turns the bytecode into readable instructions. Unity strips the `RDEF` names, so constant-buffer slots are matched to material properties by how they're used (for example, compared with 3, the `SrcColor` blend mode, it's `_SrcBlend`).

`Custom/Gradient Mapped Particle (Unlit)` (the fire) turned out to:

- pass custom stream 1 and custom stream 2 (TEXCOORD0.zw + TEXCOORD1.xy, TEXCOORD1.zw + TEXCOORD2.xy) through untouched,
- read the flipbook channel `_GradientChannel` as `g`, and output `mix(custom1, custom2, 1 − g) × g × vertex colour × vertex alpha × camera fade` (with `_SrcBlend` = SrcColor and `_GradientAsAlpha` on),
- so the bright centre of each puff takes custom colour 1 (yellow-orange, (2, 1.22, 0) fading to (0.25, 0.16, 0)) and its dark edge custom colour 2 (red, (2, 0, 0) to (1, 0.3, 0)). The exporter now writes both (`customColor`, `customColor2`).
- **Flame colour and size:** the game's two custom colours (yellow-orange centre, red edge) read as red here, so the flames use hand-set deep yellow centres and orange edges, scaled by the game's colour ramp over each flame's life, and are drawn 10% smaller. They peak at about 1.0 rather than the game's 2.0: squared by the SrcColor blend and stacked over dozens of cards, 2.0 drove the core so far past white that the grading's white balance and ACES turned it pink. The flipbook value is used as stored (not converted from sRGB), and the game's soft-particle near offset (`_SoftNearFade`, default 0.5 m) fades the cards out before they meet the ground.
- **Wind:** sway amplitudes are 0.36 for grass and 0.0055 for trees.
- **Camp ledge:** the fire's `LevelTerrain` holds 4 m around the fire at the camp's height and blends to the natural ground by 8 m. With the terrain raised, that left a ledge between the camera and the camp, so the blend is widened to `LEVEL_SMOOTH_RADIUS` (16 m). Changing `DIG_DEPTH` barely moves the ground near the camp, because of this levelling.
- **Particle textures past the sheet (fixed):** the header's `layers`, `filters` and `mipmapped` were counted before `particle_systems()` ran, but exporting the particles adds their textures. The browser uploaded 24 of 31 layers, and every fire texture (flames, glow, sparks, smoke) clamped to an unrelated layer and drew as solid boxes. Export the particles first, and bump the `?v=` on `menu.bin` and `menu-textures.png` after re-exporting so browsers don't keep the old copies. The flame colour, brightness and filtering choices above were tuned while this bug was in place and may be worth revisiting against the game's own values.
