"""Exports Valheim's start-screen scene (camera, lights, fog and every visible mesh) for /valheim."""

import json
import math
import os
import struct
import sys

import UnityPy
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
from export_scene import (  # noqa: E402
    BUNDLES, CLUTTER, IDENTITY, Exporter, builtin_mesh, export_ui, mat_mul, trs
)

SCENE = '10ba9da1'
# The scene's other bundles, found by the CAB names its externals list.
DEPENDENCIES = ['86c3d76e', '78c342c1', 'b7b69eaf', '9fe0899c', '2c2cce25', '6a33a62', 'b8689a71',
                '8d5dbad8', 'c4210710', 'f9285044', '297bcf51', 'eb7a4308']
ROOTS = {'Backgroundscene', 'Static'}
SKIP = {'Spotlight_mountain', 'CharacterSpotlight_OLD'}
CAMERA = 'CameraMarker_Main'
VIEW_DISTANCE = 600
VIEW_CONE = math.radians(75)
# The start screen shows the player's own character beside the fire, lit by CharacterSpotlight.
CHARACTERS = []
# The scene's saved terrain mesh is the dig floor, about 8 m under the natural ground the game builds.
DIG_DEPTH = 7.25
CLUTTER_COUNT = {'grass': 2200, 'groundcover': 700, 'fern': 120}
FLIP = [[-1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]


def flipped(m):
    return mat_mul(mat_mul(FLIP, m), FLIP)


def column_major(m):
    return [round(m[r][c], 5) for c in range(4) for r in range(4)]


class MenuExporter(Exporter):
    def __init__(self, env):
        super().__init__(env)
        self.instances = {}
        self.model_keys = {}
        self.lights = []
        self.terrain = []
        self.heights = {}

    def scene_objects(self):
        return [o for o in self.env.objects if o.assets_file.name.startswith('CAB-2ec85')]

    def world_of(self, transform):
        m = trs(transform)
        while transform.m_Father.path_id:
            transform = transform.m_Father.read()
            m = mat_mul(trs(transform), m)
        return m

    def camera(self):
        for o in self.scene_objects():
            if o.type.name == 'GameObject' and o.peek_name() == CAMERA:
                g = o.read()
                t = next(c.component.read() for c in g.m_Component if c.component.type.name == 'Transform')
                return self.world_of(t)

    def visible(self, world, eye, forward):
        p = [world[0][3], world[1][3], world[2][3]]
        d = [p[i] - eye[i] for i in range(3)]
        dist = math.sqrt(sum(x * x for x in d)) or 1
        if dist > VIEW_DISTANCE:
            return False
        reach = max(math.sqrt(sum(world[r][c] ** 2 for r in range(3))) for c in range(3)) * 30
        cos = sum(d[i] * forward[i] for i in range(3)) / dist
        return dist < reach or cos > math.cos(VIEW_CONE)

    def scene(self, eye, forward):
        found = {'renderers': [], 'lod0': set(), 'lods': set()}
        for o in self.scene_objects():
            if o.type.name != 'Transform':
                continue
            t = o.read()
            if t.m_Father.path_id:
                continue
            g = t.m_GameObject.read()
            if g.m_Name in ROOTS:
                self.walk(g, IDENTITY, found, set())
        for kind, renderer, world, comps in found['renderers']:
            if kind != 'MeshRenderer' or not renderer.m_Enabled:
                continue
            rid = renderer.object_reader.path_id
            if rid in found['lods'] and rid not in found['lod0']:
                continue
            name_of = renderer.m_GameObject.read().m_Name
            if 'Terrain' not in name_of and not self.visible(world, eye, forward):
                continue
            mf = next((d for k, d in comps if k == 'MeshFilter'), None)
            if not mf or not mf.m_Mesh.path_id:
                continue
            key = (mf.m_Mesh.file_id, mf.m_Mesh.path_id,
                   tuple((m.file_id, m.path_id) for m in renderer.m_Materials))
            if key not in self.model_keys:
                try:
                    try:
                        mesh = mf.m_Mesh.read()
                    except FileNotFoundError:
                        # Unity's built-in meshes aren't in the bundles; the fog planes and fire use them.
                        mesh = builtin_mesh(name_of)
                    parts = self.mesh_parts(mesh, renderer.m_Materials, IDENTITY, kind, None)
                except Exception:
                    parts = []
                name = f'm{len(self.model_keys)}'
                self.model_keys[key] = name
                if parts:
                    self.models[name] = parts
            name = self.model_keys[key]
            if renderer.m_GameObject.read().m_Name == 'Terrain' and name in self.models:
                if name not in self.terrain:
                    self.terrain.append(name)
                    self.raise_terrain(name, world)
                    self.record_heights(name, world)
            if name in self.models:
                self.instances.setdefault(name, []).append(column_major(flipped(world)))
        for o in self.scene_objects():
            if o.type.name != 'Light':
                continue
            light = o.read()
            g = light.m_GameObject.read()
            if not g.m_IsActive or not light.m_Enabled or g.m_Name in SKIP:
                continue
            t = next(c.component.read() for c in g.m_Component if c.component.type.name == 'Transform')
            m = flipped(self.world_of(t))
            c = light.m_Color
            entry = {
                'type': ['spot', 'directional', 'point'][light.m_Type],
                'color': [round(c.r, 3), round(c.g, 3), round(c.b, 3)],
                'intensity': round(light.m_Intensity, 3),
                'range': round(light.m_Range, 2),
                'angle': round(light.m_SpotAngle, 2),
                'position': [round(m[i][3], 3) for i in range(3)],
                'direction': [round(m[i][2], 4) for i in range(3)],
            }
            if entry not in self.lights:
                self.lights.append(entry)

    def level_terrain(self):
        """The fire's LevelTerrain modifier: its position and level and smoothing radii."""
        for o in self.scene_objects():
            if o.type.name == 'GameObject' and o.peek_name() == 'LevelTerrain':
                g = o.read()
                t = next(c.component.read() for c in g.m_Component if c.component.type.name == 'Transform')
                tree = next(c.component.read_typetree() for c in g.m_Component
                            if c.component.type.name == 'MonoBehaviour')
                w = self.world_of(t)
                return (w[0][3], w[1][3] + tree['m_levelOffset'], w[2][3],
                        tree['m_levelRadius'], tree['m_smoothRadius'], tree['m_smoothPower'])

    def raise_terrain(self, name, world):
        lx, ly, lz, inner, outer, power = self.level_terrain()
        verts = self.vertices
        seen = set()
        for part in self.models[name]:
            for i in self.indices[part['index']:part['index'] + part['indices']]:
                if i in seen:
                    continue
                seen.add(i)
                x = -verts[i * 8] + world[0][3]
                z = verts[i * 8 + 2] + world[2][3]
                h = verts[i * 8 + 1] + world[1][3] + DIG_DEPTH
                d = math.hypot(x - lx, z - lz)
                if d < outer:
                    t = max(0.0, (d - inner) / (outer - inner)) ** power
                    h = ly + (h - ly) * t
                verts[i * 8 + 1] = h - world[1][3]

    def record_heights(self, name, world):
        verts = self.vertices
        for part in self.models[name]:
            for i in self.indices[part['index']:part['index'] + part['indices']]:
                x = -verts[i * 8] + world[0][3]
                z = verts[i * 8 + 2] + world[2][3]
                self.heights[(round(x / 2), round(z / 2))] = verts[i * 8 + 1] + world[1][3]

    def height(self, x, z):
        gx, gz = x / 2, z / 2
        x0, z0 = math.floor(gx), math.floor(gz)
        fx, fz = gx - x0, gz - z0
        h = [self.heights.get((x0 + a, z0 + b)) for a, b in ((0, 0), (1, 0), (0, 1), (1, 1))]
        if None in h:
            return None
        return (h[0] * (1 - fx) + h[1] * fx) * (1 - fz) + (h[2] * (1 - fx) + h[3] * fx) * fz

    def scatter(self, eye, forward):
        # Grass and ferns on the terrain in front of the camera; the game spawns these at runtime.
        import random
        rng = random.Random(7)
        heading = math.atan2(forward[2], forward[0])
        for key, count in CLUTTER_COUNT.items():
            name = f'clutter_{key}'
            if name not in self.models:
                continue
            placed = self.instances.setdefault(name, [])
            for _ in range(count * 4):
                if len(placed) >= count:
                    break
                r = 10 + rng.random() ** 0.8 * 64
                a = heading + (rng.random() - 0.5) * 1.9
                x, z = eye[0] + math.cos(a) * r, eye[2] + math.sin(a) * r
                y = self.height(x, z)
                if y is None or abs(y - self.height(x + 1, z) or 0) > 0.9:
                    continue
                s = 0.7 + rng.random() * 0.6
                t = rng.random() * math.tau
                c, n = math.cos(t) * s, math.sin(t) * s
                m = [[c, 0, n, x], [0, s, 0, y - 0.05], [-n, 0, c, z], [0, 0, 0, 1]]
                placed.append(column_major(flipped(m)))

    def character(self, prefab, clip_name, time, spot, eye):
        import pose
        root = self.find('GameObject', prefab).read()
        holder, animator = None, None
        stack = [root]
        while stack and animator is None:
            g = stack.pop()
            for c in g.m_Component:
                if c.component.type.name == 'Animator':
                    holder, animator = g, c.component.read()
            t = next(c.component.read() for c in g.m_Component if c.component.type.name == 'Transform')
            stack += [ch.read().m_GameObject.read() for ch in t.m_Children]
        avatar = animator.m_Avatar.read().object_reader.read_typetree()
        controller = animator.m_Controller.read()
        clip = next(c.read() for c in controller.m_AnimationClips
                    if c.path_id and c.read().m_Name == clip_name)
        clip_tree = clip.object_reader.read_typetree()
        human = pose.human_curves(clip_tree, pose.sample_clip(clip_tree, time))
        rotations = pose.bone_rotations(avatar, human)
        paths = {}
        top = next(c.component.read() for c in holder.m_Component if c.component.type.name == 'Transform')
        stack = [(top, '')]
        while stack:
            t, prefix = stack.pop()
            for ch in t.m_Children:
                child = ch.read()
                p = f'{prefix}/{child.m_GameObject.read().m_Name}' if prefix else child.m_GameObject.read().m_Name
                paths[p] = child.object_reader.path_id
                stack.append((child, p))
        self.rotations = {paths[p]: q for p, q in rotations.items() if p in paths}
        start = len(self.vertices) // 8
        self.prefab(prefab)
        self.rotations = {}
        name = f'{prefab}_{clip_name}'
        self.models[name] = self.models.pop(prefab)
        low = min(self.vertices[i * 8 + 1] for i in range(start, len(self.vertices) // 8))
        x, z = spot
        y = (self.height(x, z) or 0) - low
        yaw = math.atan2(eye[0] - x, eye[2] - z)
        c, s = math.cos(yaw), math.sin(yaw)
        m = [[c, 0, s, x], [0, 1, 0, y], [-s, 0, c, z], [0, 0, 0, 1]]
        self.instances[name] = [column_major(flipped(m))]

    def glows(self):
        """Eye and chest glows of the Charred lurking in the trees, from the scene's particle systems."""
        out = []
        for o in self.scene_objects():
            if o.type.name != 'ParticleSystem':
                continue
            g = o.read().m_GameObject.read()
            kind = 'eye' if g.m_Name.startswith('EyeGlow') else 'chest' if 'chestglow' in g.m_Name else None
            if not kind or not g.m_IsActive:
                continue
            t = next(c.component.read() for c in g.m_Component if c.component.type.name == 'Transform')
            m = flipped(self.world_of(t))
            out.append({'kind': kind, 'position': [round(m[i][3], 3) for i in range(3)],
                        'right': [round(m[i][0], 3) for i in range(3)]})
        return out

    def render_settings(self):
        r = next(o for o in self.scene_objects() if o.type.name == 'RenderSettings').read_typetree()
        col = lambda c: [round(c['r'], 4), round(c['g'], 4), round(c['b'], 4)]  # noqa: E731
        return {
            'fog': col(r['m_FogColor']),
            'fogDensity': r['m_FogDensity'],
            'ambientSky': col(r['m_AmbientSkyColor']),
            'ambientEquator': col(r['m_AmbientEquatorColor']),
            'ambientGround': col(r['m_AmbientGroundColor']),
        }

    def save_menu(self, root, camera, fov):
        out = os.path.join(root, 'static', 'data', 'valheim')
        os.makedirs(out, exist_ok=True)
        cam = flipped(camera)
        header = {
            'layer': 256,
            'layers': len(self.textures),
            'extra': self.extra,
            'models': self.models,
            'terrain': self.terrain,
            'instances': self.instances,
            'lights': self.lights,
            'glows': self.glows(),
            'camera': {'matrix': column_major(cam), 'fov': fov},
            'settings': self.render_settings(),
        }
        blob = json.dumps(header, separators=(',', ':')).encode()
        pad = (4 - (4 + len(blob)) % 4) % 4
        with open(os.path.join(out, 'menu.bin'), 'wb') as f:
            f.write(struct.pack('<I', len(blob) + pad))
            f.write(blob + b' ' * pad)
            f.write(struct.pack(f'<{len(self.vertices)}f', *self.vertices))
            f.write(struct.pack(f'<{len(self.indices)}I', *self.indices))
        sheet = Image.new('RGBA', (256, 256 * len(self.textures)))
        for i, image in enumerate(self.textures):
            sheet.paste(image, (0, i * 256))
        sheet.save(os.path.join(root, 'static', 'images', 'valheim', 'menu-textures.png'), optimize=True)
        tris = len(self.indices) // 3
        count = sum(len(v) for v in self.instances.values())
        print(f'{len(self.models)} models, {count} instances, {tris} triangles, '
              f'{len(self.textures)} textures, {len(self.lights)} lights')


def main():
    game, root = sys.argv[1], sys.argv[2]
    paths = [os.path.join(game, BUNDLES, b) for b in [SCENE] + DEPENDENCIES]
    exporter = MenuExporter(UnityPy.load(*paths))
    camera = exporter.camera()
    eye = [camera[i][3] for i in range(3)]
    forward = [camera[i][2] for i in range(3)]
    exporter.extras()
    exporter.scene(eye, forward)
    for key, name in CLUTTER.items():
        if key in CLUTTER_COUNT:
            exporter.clutter(key, name)
    exporter.scatter(eye, forward)
    for prefab, clip, time, spot in CHARACTERS:
        exporter.character(prefab, clip, time, spot, eye)
    fov = next(o.read().field_of_view for o in exporter.scene_objects()
               if o.type.name == 'Camera' and o.read().m_GameObject.read().m_Name == 'Main Camera')
    exporter.save_menu(root, camera, fov)
    export_ui(game, root)


if __name__ == '__main__':
    main()
