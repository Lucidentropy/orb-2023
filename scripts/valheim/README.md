# Valheim scene exporter

`export_menu.py` rebuilds the game's start screen for the `/valheim` background from the game's own files. The game install is read-only: the script only reads from it.

```
python -I scripts/valheim/export_menu.py "T:/SteamLibrary/steamapps/common/Valheim" .
```

It writes `static/data/valheim/menu.bin`, `static/images/valheim/menu-textures.png` and the UI sprites. The page draws it with `src/routes/valheim/scene.ts`.

## The start screen

- **Where it lives:** the start scene is bundle `10ba9da1`. Its meshes and textures come from the ten bundles listed in `DEPENDENCIES`, found from the CAB names the scene's externals point to.
- **What it keeps:** every active mesh under `Backgroundscene` and `Static` near the camera's view, grouped into instanced models with their world matrices.
- **Camera and lights:** the camera comes from `CameraMarker_Main` (60° vertical field of view). The lights and the fog and ambient colours come from the scene's own `RenderSettings`.
- **Terrain:** the scene's saved heightmap meshes are the dig floor, 8 m under the natural ground the game builds at runtime. The exporter raises them by `DIG_DEPTH` and applies the fire's `LevelTerrain` flattening, as the game does. The heights are also used to scatter grass, ferns and ground cover, which the game places at runtime.

## Shared code

`export_scene.py` holds the shared exporter: prefab walking, materials, texture layers, clutter and UI sprites. Run on its own, it exports a standalone campfire scene the page no longer uses.

It needs Python 3 with UnityPy and Pillow (`pip install UnityPy`). AssetRipper can't read Valheim's largest bundles, but UnityPy can.

```
python -I scripts/valheim/export_scene.py "T:/SteamLibrary/steamapps/common/Valheim" .
```

It writes:

- `static/data/valheim/scene.bin`: a JSON header (texture layer size and count, extra layers, and each model's parts with texture, colour and emission), then the vertices (position, normal, UV as 8 floats) and 32-bit indices.
- `static/images/valheim/scene-textures.png`: every texture the scene uses, resized to 256×256 and stacked into one column, loaded as a texture array.
- `static/images/valheim/ui/`: the main menu logo and the UI sprites the page uses.

## How it works

- **Finding assets:** bundle names are hashes. `valheim_Data/StreamingAssets/SoftRef/manifest_extended` maps each original asset path to its bundle. The scene's prefabs are all in `c4210710`.
- **Prefabs:** each prefab in `PREFABS` is exported in its own space. The root transform is ignored, so models sit on their pivot. Only LOD 0 renderers are kept.
- **Switched-off children:** `ACTIVATE` turns on children that start disabled. That is how the fire pit gets its burning logs and glowing ash.
- **Built-in meshes:** those logs and ash use Unity's built-in Cube and Quad, which aren't in the bundle. The exporter rebuilds them.
- **Clutter:** each clutter prefab in `CLUTTER` holds a mesh, a material and a scale. The site scatters them as instances.
- **Extra layers:** `EXTRA` adds the ground tiles cut from the 4×4 `terrain_d` sheet, the 8×8 flame flipbook and the spark sprite.
- **Axes:** Unity's X is flipped and triangle winding is reversed to match WebGL.
- **Placing props:** where props go is set in `src/lib/data/valheim/scene.ts`, where +x is on the left of the screen. Trees and clutter are scattered in `src/routes/valheim/scene.ts`.
- **Fire values:** the fire's light, flames and sparks in `src/routes/valheim/scene.ts` use the values from the fire pit's point light and particle systems: flame lifetime, speed, size, emission rate and flipbook, plus spark lifetime, upward force and colour.

## Known limits

- **Creatures and players:** skinned creatures and the player export in their bind pose, which is a T-pose. Showing them sitting or idle needs an animation frame decoded from their clips.
- **Grass colour:** the game tints grass from a terrain colour map. The scene uses a fixed Black Forest tint instead.
