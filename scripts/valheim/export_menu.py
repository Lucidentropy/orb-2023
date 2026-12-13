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
    LAYER,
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
DIG_DEPTH = 6.75
# Hand-set: the LevelTerrain blend widened from the game's 8 m so the camp has no ledge.
LEVEL_SMOOTH_RADIUS = 16
PARTICLE_FLOATS = {'_SrcBlend', '_DstBlend', '_InvFade', '_ZFadeDistance', '_AlphaChannel',
                   '_GradientChannel', '_GradientAsAlpha', '_FejdFog', '_SoftParticles',
                   '_SoftFadeFactor', '_CameraFadeDistanceMin', '_CameraFadeDistanceMax',
                   '_CamFadeDistance', '_WrappedDiffuse', '_Translucency',
                   '_SoftParticlesEnabled', '_SoftParticlesNearFadeDistance',
                   '_SoftParticlesFarFadeDistance'}


def minmax(c):
    """A MinMaxCurve as [min, max]; curve modes use the scalar times the curve's first key."""
    # JSON has no infinity; an everlasting particle (the fire's flare) gets a very long life.
    state, scalar = c['minMaxState'], min(c['scalar'], 1e6)
    if state == 0:
        return [scalar, scalar]
    if state == 3:
        return [c['minScalar'], scalar]
    keys = c['maxCurve']['m_Curve']
    high = scalar * (keys[0]['value'] if keys else 1)
    if state == 2:
        low_keys = c['minCurve']['m_Curve']
        return [scalar * (low_keys[0]['value'] if low_keys else 1), high]
    return [high, high]


def curve_keys(c):
    """A MinMaxCurve as [[time, value], ...] over a particle's life (the max curve, times its scalar)."""
    if c['minMaxState'] == 0:
        return [[0, c['scalar']], [1, c['scalar']]]
    if c['minMaxState'] == 3:
        mid = (c['minScalar'] + c['scalar']) / 2
        return [[0, mid], [1, mid]]
    return [[k['time'], k['value'] * c['scalar']] for k in c['maxCurve']['m_Curve']]


def gradient(g):
    """A MinMaxGradient's max gradient as colour keys [t, r, g, b] and alpha keys [t, a]."""
    grad = g['maxGradient']
    return {
        'colors': [[grad[f'ctime{i}'] / 65535, *(grad[f'key{i}'][c] for c in 'rgb')]
                   for i in range(grad['m_NumColorKeys'])],
        'alpha': [[grad[f'atime{i}'] / 65535, grad[f'key{i}']['a']]
                  for i in range(grad['m_NumAlphaKeys'])],
    }


def start_color(g):
    """The start colour as two RGBA ends that each particle picks between."""
    rgba = lambda c: [c[k] for k in 'rgba']  # noqa: E731
    state = g['minMaxState']
    if state == 0:
        return [rgba(g['maxColor']), rgba(g['maxColor'])]
    if state == 3:
        return [rgba(g['minColor']), rgba(g['maxColor'])]
    grad = gradient(g)
    first = [*grad['colors'][0][1:], grad['alpha'][0][1]]
    last = [*grad['colors'][-1][1:], grad['alpha'][-1][1]]
    return [first, last]


# Texture layers are laid out in a grid this many layers wide.
SHEET_COLUMNS = 8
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

    def scene_lights(self):
        lights = []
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
            if entry['type'] == 'spot':
                entry['innerAngle'] = o.read_typetree()['m_InnerSpotAngle']
            if entry['type'] == 'directional':
                shadow = o.read_typetree()['m_Shadows']
                entry['shadow'] = {
                    'strength': shadow['m_Strength'] if shadow['m_Type'] else 0,
                    'bias': shadow['m_Bias'],
                    'normalBias': shadow['m_NormalBias'],
                }
            if entry not in lights:
                lights.append(entry)
        return lights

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
        outer = max(outer, LEVEL_SMOOTH_RADIUS)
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

    def particle_systems(self):
        """Every active particle system in the scene, with the module settings the web renderer uses."""
        out = []
        for o in self.scene_objects():
            if o.type.name != 'ParticleSystem':
                continue
            g = o.read().m_GameObject.read()
            transform = next(c.component.read() for c in g.m_Component if c.component.type.name == 'Transform')
            if not self.active_in_hierarchy(transform):
                continue
            t = o.read_typetree()
            renderer = next(c.component for c in g.m_Component
                            if c.component.type.name == 'ParticleSystemRenderer')
            material = renderer.read().m_Materials[0].read()
            init, shape = t['InitialModule'], t['ShapeModule']
            world = flipped(self.world_of(transform))
            system = {
                'name': g.m_Name,
                'matrix': column_major(world),
                'duration': t['lengthInSec'],
                'looping': t['looping'],
                'prewarm': t['prewarm'],
                'worldSpace': t['moveWithTransform'] == 1,
                'seed': t['randomSeed'],
                'scaling': t['scalingMode'],
                'max': init['maxNumParticles'],
                'life': minmax(init['startLifetime']),
                'speed': minmax(init['startSpeed']),
                'size': minmax(init['startSize']),
                'rotation': minmax(init['startRotation']),
                'gravity': minmax(init['gravityModifier']),
                'color': start_color(init['startColor']),
                'rate': minmax(t['EmissionModule']['rateOverTime']),
                'shape': {
                    'enabled': shape['enabled'],
                    'type': shape['type'],
                    'radius': shape['radius']['value'],
                    'radiusThickness': shape.get('radiusThickness', 1),
                    'angle': shape['angle'],
                    'scale': [shape['m_Scale'][k] for k in 'xyz'],
                    'position': [shape['m_Position'][k] for k in 'xyz'],
                    'rotation': [shape['m_Rotation'][k] for k in 'xyz'],
                },
                'render': self.particle_renderer(renderer.read_typetree(), material),
            }
            modules = {
                'SizeModule': lambda m: {'sizeOverLife': curve_keys(m['curve'])},
                'ColorModule': lambda m: {'colorOverLife': gradient(m['gradient'])},
                'RotationModule': lambda m: {'spin': minmax(m['curve'])},
                'VelocityModule': lambda m: {'velocity': {
                    'x': minmax(m['x']), 'y': minmax(m['y']), 'z': minmax(m['z']),
                    'world': m['inWorldSpace'] == 1}},
                'ForceModule': lambda m: {'force': {
                    'x': minmax(m['x']), 'y': minmax(m['y']), 'z': minmax(m['z']),
                    'world': m['inWorldSpace'] == 1}},
                'NoiseModule': lambda m: {'noise': {
                    'strength': minmax(m['strength']), 'frequency': m['frequency'],
                    'scroll': minmax(m['scrollSpeed'])}},
                'UVModule': lambda m: {'sheet': {
                    'tiles': [m['tilesX'], m['tilesY']], 'frame': curve_keys(m['frameOverTime']),
                    'cycles': m['cycles']}},
            }
            if init['size3D']:
                system['sizeY'] = minmax(init['startSizeY'])
            custom = t['CustomDataModule']
            # Gradient-mapped particles blend between the two custom data colours by the texture value.
            if custom['enabled'] and custom['mode0'] == 2:
                system['customColor'] = gradient(custom['color0'])
            if custom['enabled'] and custom['mode1'] == 2:
                system['customColor2'] = gradient(custom['color1'])
            for name, read in modules.items():
                if t[name]['enabled']:
                    system.update(read(t[name]))
            out.append(system)
        return out

    def particle_renderer(self, r, material):
        props = material.m_SavedProperties
        tex = {k: v.m_Texture for k, v in props.m_TexEnvs if v.m_Texture.path_id}
        colors = {k: v for k, v in props.m_Colors}
        shader_form = material.m_Shader.read().m_ParsedForm
        shader = shader_form.m_Name
        # Materials keep values for properties of shaders they used before; keep the live ones.
        declared = {prop.m_Name for prop in shader_form.m_PropInfo.m_Props}
        floats = {k: v for k, v in props.m_Floats if k in declared}
        tint = colors.get('_TintColor') or colors.get('_Color')
        return {
            'material': material.m_Name,
            'shader': shader,
            'texture': self.layer(tex['_MainTex']) if '_MainTex' in tex else self.white(),
            'textures': {k: self.layer(v) for k, v in tex.items() if k != '_MainTex'},
            'tint': [tint.r, tint.g, tint.b, tint.a] if tint else [1, 1, 1, 1],
            'tintDoubled': '_TintColor' in colors,
            'floats': {k: v for k, v in floats.items() if k in PARTICLE_FLOATS},
            'mode': r['m_RenderMode'],
            'maxSize': r['m_MaxParticleSize'],
            'minSize': r['m_MinParticleSize'],
            'velocityScale': r['m_VelocityScale'],
            'lengthScale': r['m_LengthScale'],
            'sortingFudge': r['m_SortingFudge'],
        }

    def active_in_hierarchy(self, transform):
        while transform is not None:
            if not transform.m_GameObject.read().m_IsActive:
                return False
            father = transform.m_Father
            transform = father.read() if father and father.path_id else None
        return True

    def render_settings(self):
        r = next(o for o in self.scene_objects() if o.type.name == 'RenderSettings').read_typetree()
        col = lambda c: [round(c['r'], 4), round(c['g'], 4), round(c['b'], 4)]  # noqa: E731
        return {
            'fog': [r['m_FogColor'][channel] for channel in 'rgb'],
            'fogEnabled': r['m_Fog'],
            'fogMode': r['m_FogMode'],
            'fogDensity': r['m_FogDensity'],
            'fogStart': r['m_LinearFogStart'],
            'fogEnd': r['m_LinearFogEnd'],
            'ambientSky': col(r['m_AmbientSkyColor']),
            'ambientEquator': col(r['m_AmbientEquatorColor']),
            'ambientGround': col(r['m_AmbientGroundColor']),
        }

    def post_profile(self):
        """The Main Camera's post-processing profile (the game's `ingame` profile)."""
        from UnityPy.classes import PPtr

        for obj in self.scene_objects():
            if obj.type.name != 'MonoBehaviour':
                continue
            component = obj.read()
            if not component.m_Script or not component.m_GameObject:
                continue
            if component.m_Script.read().m_ClassName != 'PostProcessingBehaviour':
                continue
            if component.m_GameObject.read().m_Name != 'Main Camera':
                continue
            ref = obj.read_typetree()['profile']
            return PPtr(**ref, assetsfile=obj.assets_file).read().object_reader.read_typetree()
        raise ValueError('Main Camera post-processing profile not found')

    def bloom(self, profile):
        bloom = profile['bloom']
        settings = bloom['m_Settings']['bloom']
        return {
            'intensity': settings['intensity'] if bloom['m_Enabled'] else 0,
            'threshold': settings['threshold'],
            'softKnee': settings['softKnee'],
        }

    def grading(self, profile):
        grading = profile['colorGrading']
        settings = grading['m_Settings']
        keys = lambda c: [[k['time'], k['value'], k['inSlope'], k['outSlope']]  # noqa: E731
                          for k in c['curve']['m_Curve']]
        curves = settings['curves']
        return {
            'enabled': grading['m_Enabled'],
            'tonemapper': settings['tonemapping']['tonemapper'],
            **{k: settings['basic'][k] for k in
               ('postExposure', 'temperature', 'tint', 'hueShift', 'saturation', 'contrast')},
            'curves': {name: {'keys': keys(curves[name]), 'zero': curves[name]['m_ZeroValue']}
                       for name in ('master', 'red', 'green', 'blue', 'lumVSsat')},
        }

    def menu_scene(self):
        """MenuScene's fog and ambient values, which it applies to the scene when the menu starts."""
        for obj in self.scene_objects():
            if obj.type.name != 'MonoBehaviour':
                continue
            component = obj.read()
            if not component.m_Script or component.m_Script.read().m_ClassName != 'MenuScene':
                continue
            t = obj.read_typetree()
            rgb = lambda c: [c[channel] for channel in 'rgb']  # noqa: E731
            return {
                'sunFogColor': rgb(t['m_sunFogColor']),
                'fogColor': rgb(t['m_fogColor']),
                'ambient': rgb(t['m_ambientLightColor']),
                'fogDensity': t['m_fogDensity'],
            }
        raise ValueError('MenuScene not found')

    def sun_shafts(self):
        from UnityPy.classes import PPtr

        for obj in self.scene_objects():
            if obj.type.name != 'MonoBehaviour':
                continue
            component = obj.read()
            if not component.m_Script or component.m_Script.read().m_ClassName != 'SunShafts':
                continue
            settings = obj.read_typetree()
            target = PPtr(**settings['sunTransform'], assetsfile=obj.assets_file).read()
            matrix = flipped(self.world_of(target))
            return {
                'position': [matrix[i][3] for i in range(3)],
                'maxRadius': settings['maxRadius'],
                'intensity': settings['sunShaftIntensity'],
                'color': [settings['sunColor'][channel] for channel in 'rgb'],
                'threshold': [settings['sunThreshold'][channel] for channel in 'rgb'],
                'blurRadius': settings['sunShaftBlurRadius'],
                'iterations': settings['radialBlurIterations'],
            }
        raise ValueError('Menu sun shafts component not found')

    def fog_plane_depth_fade(self):
        material = next(
            obj.read() for obj in self.env.objects
            if obj.type.name == 'Material' and obj.peek_name() == 'menu_fogplane'
        )
        return dict(material.m_SavedProperties.m_Floats)['_ZFadeDistance']

    def sky_sun_disk(self):
        settings = next(o.read() for o in self.scene_objects() if o.type.name == 'RenderSettings')
        floats = dict(settings.m_SkyboxMaterial.read().m_SavedProperties.m_Floats)
        return {'size': floats['_SunSize'], 'exposure': floats['_Exposure']}

    def camera_projection(self):
        camera = next(o.read() for o in self.scene_objects()
                      if o.type.name == 'Camera' and o.read().m_GameObject.read().m_Name == 'Main Camera')
        return {'fov': camera.field_of_view, 'near': camera.near_clip_plane,
                'far': camera.far_clip_plane}

    def save_menu(self, root, camera):
        out = os.path.join(root, 'static', 'data', 'valheim')
        os.makedirs(out, exist_ok=True)
        cam = flipped(camera)
        lights = self.scene_lights()
        profile = self.post_profile()
        # Particle systems add their textures, so export them before counting layers.
        particles = self.particle_systems()
        header = {
            'layer': LAYER,
            'layers': len(self.textures),
            'columns': SHEET_COLUMNS,
            'filters': [self.filters.get(i, 1) for i in range(len(self.textures))],
            'mipmapped': [self.mips.get(i, 2) > 1 for i in range(len(self.textures))],
            'extra': self.extra,
            'models': self.models,
            'terrain': self.terrain,
            'instances': self.instances,
            'lights': lights,
            'particles': particles,
            'camera': {'matrix': [cam[r][c] for c in range(4) for r in range(4)],
                       **self.camera_projection()},
            'settings': self.render_settings(),
            'menuScene': self.menu_scene(),
            'bloom': self.bloom(profile),
            'grading': self.grading(profile),
            'sunShafts': self.sun_shafts(),
            'fogPlaneDepthFade': self.fog_plane_depth_fade(),
            'skySunDisk': self.sky_sun_disk(),
        }
        blob = json.dumps(header, separators=(',', ':')).encode()
        pad = (4 - (4 + len(blob)) % 4) % 4
        with open(os.path.join(out, 'menu.bin'), 'wb') as f:
            f.write(struct.pack('<I', len(blob) + pad))
            f.write(blob + b' ' * pad)
            f.write(struct.pack(f'<{len(self.vertices)}f', *self.vertices))
            f.write(struct.pack(f'<{len(self.indices)}I', *self.indices))
        rows = -(-len(self.textures) // SHEET_COLUMNS)
        sheet = Image.new('RGBA', (LAYER * SHEET_COLUMNS, LAYER * rows))
        for i, image in enumerate(self.textures):
            sheet.paste(image, ((i % SHEET_COLUMNS) * LAYER, (i // SHEET_COLUMNS) * LAYER))
        sheet.save(os.path.join(root, 'static', 'images', 'valheim', 'menu-textures.png'), optimize=True)
        tris = len(self.indices) // 3
        count = sum(len(v) for v in self.instances.values())
        print(f'{len(self.models)} models, {count} instances, {tris} triangles, '
              f'{len(self.textures)} textures, {len(lights)} lights')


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
    exporter.save_menu(root, camera)
    export_ui(game, root)


if __name__ == '__main__':
    main()
