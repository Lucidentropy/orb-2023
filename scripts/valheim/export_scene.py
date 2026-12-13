"""Exports Valheim prefabs into the mesh and texture files the /valheim background scene loads.

Usage: python -I export_scene.py <Valheim install> <site root>
Needs UnityPy (pip install UnityPy). Reads the game install only; writes to <site root>/static.
"""

import json
import math
import os
import struct
import sys

import UnityPy
from PIL import Image
from UnityPy.helpers.MeshHelper import MeshHandler

BUNDLES = 'valheim_Data/StreamingAssets/SoftRef/Bundles'
BUNDLE = 'c4210710'
LAYER = 512

PREFABS = [
    'FirTree',
    'FirTree_small',
    'FirTree_oldLog',
    'FirTree_Stub',
    'Pinetree_01',
    'rock4_forest',
    'rock1_mountain',
    'Rock_4',
    'Rock_3',
    'fire_pit',
    'Pickable_Mushroom',
    'Pickable_Mushroom_blue',
    'Pickable_Branch',
    'Pickable_Stone',
    'Bow',
    'AxeStone',
    'SpearFlint',
    'ShieldWood',
]

# Children that start switched off in the prefab but are on in the state the scene shows.
ACTIVATE = {'fire_pit': {'_enabled', '_enabled_high'}}

# Instanced ground clutter: the prefab holds a mesh, a material and a scale.
CLUTTER = {
    'grass': 'instanced_meadows_grass_short',
    'fern': 'instanced_swamp_ormbunke',
    'groundcover': 'instanced_forest_groundcover',
    'shrub': 'instanced_shrub',
}

# Ground and effect layers: (texture name, crop as (column, row) of a 4x4 sheet or None).
EXTRA = {
    'forest': ('terrain_d', (1, 3)),
    'forestDark': ('terrain_d', (2, 1)),
    'moss': ('terrain_d', (0, 3)),
    'dirt': ('terrain_d', (3, 3)),
}

UI_BUNDLES = ['9fe0899c', 'b8689a71', 'c4210710', '8d5dbad8']
UI_SPRITES = [
    'Valheim_DeepNorth_Logo',
    'button',
    'button_highlight',
    'button_pressed',
    'BraidLineHorisontalMediumHalfR',
    'panel_interior_bkg_128',
]

IDENTITY = [[1 if i == j else 0 for j in range(4)] for i in range(4)]


def mat_mul(a, b):
    return [[sum(a[i][k] * b[k][j] for k in range(4)) for j in range(4)] for i in range(4)]


def trs(t, rotation=None):
    p, q, s = t.m_LocalPosition, t.m_LocalRotation, t.m_LocalScale
    x, y, z, w = rotation or (q.x, q.y, q.z, q.w)
    r = [
        [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
        [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
        [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
    ]
    return [
        [r[0][0] * s.x, r[0][1] * s.y, r[0][2] * s.z, p.x],
        [r[1][0] * s.x, r[1][1] * s.y, r[1][2] * s.z, p.y],
        [r[2][0] * s.x, r[2][1] * s.y, r[2][2] * s.z, p.z],
        [0, 0, 0, 1],
    ]


def unity_matrix(m):
    return [[getattr(m, f'e{r}{c}') for c in range(4)] for r in range(4)]


def apply(m, v, w=1.0):
    return [m[i][0] * v[0] + m[i][1] * v[1] + m[i][2] * v[2] + m[i][3] * w for i in range(3)]


def normalize(v):
    n = math.sqrt(sum(c * c for c in v)) or 1.0
    return [c / n for c in v]


class Builtin:
    """Stands in for a MeshHandler with the shape of a Unity built-in Cube, Quad or Plane."""

    def __init__(self, faces):
        self.m_Vertices, self.m_Normals, self.m_UV0, self.tris = [], [], [], []
        for normal, corners in faces:
            base = len(self.m_Vertices)
            for p, uv in zip(corners, [(0, 0), (1, 0), (1, 1), (0, 1)]):
                self.m_Vertices.append(p)
                self.m_Normals.append(normal)
                self.m_UV0.append(uv)
            self.tris += [(base, base + 2, base + 1), (base, base + 3, base + 2)]
        self.m_BoneWeights = None

    def get_triangles(self):
        return [self.tris]


def builtin_mesh(name):
    h = 0.5
    if name.startswith('Quad'):
        return Builtin([((0, 0, -1), [(-h, -h, 0), (h, -h, 0), (h, h, 0), (-h, h, 0)])])
    if name.startswith('Plane'):
        return Builtin([((0, 1, 0), [(-5, 0, -5), (5, 0, -5), (5, 0, 5), (-5, 0, 5)])])
    if name.startswith('Cube'):
        faces = []
        for axis in range(3):
            for sign in (-1, 1):
                n = [0, 0, 0]
                n[axis] = sign
                u, v = [(1, 2), (2, 0), (0, 1)][axis]
                corners = []
                for a, b in [(-h, -h), (h, -h), (h, h), (-h, h)]:
                    p = [0, 0, 0]
                    p[axis], p[u], p[v] = sign * h, a * sign, b
                    corners.append(tuple(p))
                faces.append((tuple(n), corners))
        return Builtin(faces)
    return None


class Exporter:
    def __init__(self, env):
        self.env = env
        self.textures = []
        self.texture_index = {}
        self.filters = {}
        self.mips = {}
        self.vertices = []
        self.indices = []
        self.models = {}
        self.world = {}
        self.extra = {}
        self.rotations = {}

    def find(self, kind, name):
        return next(
            (o for o in self.env.objects if o.type.name == kind and o.peek_name() == name), None
        )

    def extras(self):
        for key, (name, cell) in EXTRA.items():
            texture = self.find('Texture2D', name).read()
            image = texture.image.convert('RGBA')
            if cell:
                w, h = image.width // 4, image.height // 4
                image = image.crop((cell[0] * w, cell[1] * h, cell[0] * w + w, cell[1] * h + h))
            self.extra[key] = len(self.textures)
            point = texture.m_TextureSettings.m_FilterMode == 0
            self.filters[len(self.textures)] = texture.m_TextureSettings.m_FilterMode
            self.textures.append(image.resize((LAYER, LAYER), Image.NEAREST if point else Image.LANCZOS))

    def layer(self, ptr):
        key = (ptr.file_id, ptr.path_id)
        if key not in self.texture_index:
            texture = ptr.read()
            image = texture.image.convert('RGBA')
            # Point-filtered textures (most of Valheim's) keep exact texels when enlarged.
            point = texture.m_TextureSettings.m_FilterMode == 0
            grow = image.width < LAYER or image.height < LAYER
            image = image.resize((LAYER, LAYER), Image.NEAREST if point and grow else Image.LANCZOS)
            self.texture_index[key] = len(self.textures)
            self.filters[len(self.textures)] = texture.m_TextureSettings.m_FilterMode
            self.mips[len(self.textures)] = texture.m_MipCount
            self.textures.append(image)
        return self.texture_index[key]

    def white(self):
        if 'white' not in self.extra:
            self.extra['white'] = len(self.textures)
            self.textures.append(Image.new('RGBA', (LAYER, LAYER), (255, 255, 255, 255)))
        return self.extra['white']

    def material(self, material):
        props = material.m_SavedProperties
        tex = {k: v.m_Texture for k, v in props.m_TexEnvs if v.m_Texture.path_id}
        colors = {k: v for k, v in props.m_Colors}
        if '_MainTex' not in tex:
            # The player's skin has no texture; the game tints it at runtime.
            if material.m_Name == 'skin':
                return {'texture': self.white(), 'color': [0.86, 0.66, 0.53]}
            return None
        c = colors.get('_Color')
        out = {
            'texture': self.layer(tex['_MainTex']),
            'color': [round(c.r, 3), round(c.g, 3), round(c.b, 3)] if c else [1, 1, 1],
        }
        e = colors.get('_EmissionColor')
        if '_EmissionMap' in tex and e and max(e.r, e.g, e.b) > 0:
            out['emission'] = self.layer(tex['_EmissionMap'])
            out['emissionColor'] = [round(e.r, 3), round(e.g, 3), round(e.b, 3)]
        if '_MossTex' in tex:
            out['moss'] = self.layer(tex['_MossTex'])
            floats = dict(props.m_Floats)
            mc = colors.get('_MossColor')
            out['mossParams'] = {
                'material': material.m_Name,
                'scale': round(dict(props.m_TexEnvs)['_MossTex'].m_Scale.x, 3),
                'blend': round(floats.get('_MossBlend', 0), 3),
                'transition': round(floats.get('_MossTransition', 0), 3),
                'alpha': round(floats.get('_MossAlpha', 0), 3),
                'normal': round(floats.get('_MossNormal', 0), 3),
                'color': [round(mc.r, 3), round(mc.g, 3), round(mc.b, 3)] if mc else [1, 1, 1],
            }
        if 'fogplane' in material.m_Name:
            tint = colors.get('_TintColor') or c
            out['blend'] = 'fog'
            if tint:
                out['color'] = [round(tint.r, 3), round(tint.g, 3), round(tint.b, 3), round(tint.a, 3)]
        elif 'clouds' in material.m_Name:
            out['blend'] = 'sky'
        return out

    def walk(self, go, parent, out, active, root=False):
        if not go.m_IsActive and go.m_Name not in active:
            return
        comps = []
        for c in go.m_Component:
            try:
                comps.append((c.component.type.name, c.component.read()))
            except Exception:
                continue
        transform = next((d for k, d in comps if k == 'Transform'), None)
        if transform is None:
            return
        local = trs(transform, self.rotations.get(transform.object_reader.path_id))
        world = parent if root else mat_mul(parent, local)
        self.world[transform.object_reader.path_id] = world
        lod = next((d for k, d in comps if k == 'LODGroup'), None)
        if lod is not None and lod.m_LODs:
            out['lod0'] |= {r.renderer.path_id for r in lod.m_LODs[0].renderers}
            out['lods'] |= {r.renderer.path_id for l in lod.m_LODs for r in l.renderers}
        for kind, data in comps:
            if kind in ('MeshRenderer', 'SkinnedMeshRenderer'):
                out['renderers'].append((kind, data, world, comps))
        for child in transform.m_Children:
            self.walk(child.read().m_GameObject.read(), world, out, active)

    def prefab(self, name):
        root = self.find('GameObject', name)
        if root is None:
            print('missing', name)
            return
        found = {'renderers': [], 'lod0': set(), 'lods': set()}
        self.walk(root.read(), IDENTITY, found, ACTIVATE.get(name, set()), True)
        parts = []
        for kind, renderer, world, comps in found['renderers']:
            rid = renderer.object_reader.path_id
            if rid in found['lods'] and rid not in found['lod0']:
                continue
            if not renderer.m_Enabled:
                continue
            if kind == 'SkinnedMeshRenderer':
                mesh_ptr = renderer.m_Mesh
            else:
                mf = next((d for k, d in comps if k == 'MeshFilter'), None)
                mesh_ptr = mf.m_Mesh if mf else None
            if not mesh_ptr or not mesh_ptr.path_id:
                continue
            try:
                mesh = mesh_ptr.read()
            except FileNotFoundError:
                # Unity's built-in meshes aren't in the bundle; the fire pit's logs and ash use them.
                mesh = builtin_mesh(renderer.m_GameObject.read().m_Name)
                if mesh is None:
                    continue
            parts += self.mesh_parts(mesh, renderer.m_Materials, world, kind, renderer)
        self.models[name] = parts
        print(name, len(parts), 'parts', sum(p['indices'] for p in parts) // 3, 'tris')

    def clutter(self, key, name):
        root = self.find('GameObject', name)
        for c in root.read().m_Component:
            if c.component.type.name != 'MonoBehaviour':
                continue
            tt = c.component.read_typetree()
            if 'm_mesh' not in tt:
                continue
            objects = {o.path_id: o for o in self.env.objects}
            mesh = objects[tt['m_mesh']['m_PathID']].read()
            material = objects[tt['m_material']['m_PathID']].read()
            s = tt['m_scale']
            world = [[s['x'], 0, 0, 0], [0, s['y'], 0, 0], [0, 0, s['z'], 0], [0, 0, 0, 1]]
            parts = self.mesh_parts(mesh, None, world, 'MeshRenderer', None, [material])
            self.models[f'clutter_{key}'] = parts
            print('clutter', key, sum(p['indices'] for p in parts) // 3, 'tris')
            return

    def skin_matrices(self, mesh, renderer):
        bones = []
        for i, bone in enumerate(renderer.m_Bones):
            world = self.world.get(bone.path_id)
            if world is None:
                return None
            bones.append(mat_mul(world, unity_matrix(mesh.m_BindPose[i])))
        return bones

    def mesh_parts(self, mesh, material_ptrs, world, kind, renderer, materials=None):
        if isinstance(mesh, Builtin):
            h = mesh
        else:
            h = MeshHandler(mesh)
            h.process()
        positions = h.m_Vertices
        normals = h.m_Normals or [(0, 1, 0)] * len(positions)
        uvs = h.m_UV0 or [(0, 0)] * len(positions)
        if kind == 'SkinnedMeshRenderer':
            skin = self.skin_matrices(mesh, renderer)
            if skin and h.m_BoneWeights:
                posed_p, posed_n = [], []
                for p, n, bi, bw in zip(positions, normals, h.m_BoneIndices, h.m_BoneWeights):
                    acc_p, acc_n = [0, 0, 0], [0, 0, 0]
                    for b, w in zip(bi, bw):
                        if w <= 0:
                            continue
                        tp, tn = apply(skin[b], p), apply(skin[b], n, 0)
                        for k in range(3):
                            acc_p[k] += tp[k] * w
                            acc_n[k] += tn[k] * w
                    posed_p.append(acc_p)
                    posed_n.append(acc_n)
                positions, normals = posed_p, posed_n
                world = IDENTITY
        if materials is None:
            materials = []
            for ptr in material_ptrs:
                try:
                    materials.append(ptr.read() if ptr.path_id else None)
                except FileNotFoundError:
                    materials.append(None)
        base = len(self.vertices) // 8
        for p, n, uv in zip(positions, normals, uvs):
            wp, wn = apply(world, p), normalize(apply(world, n, 0))
            self.vertices += [-wp[0], wp[1], wp[2], -wn[0], wn[1], wn[2], uv[0], 1 - uv[1]]
        parts = []
        for i, tris in enumerate(h.get_triangles()):
            if i >= len(materials) or materials[i] is None:
                continue
            try:
                mat = self.material(materials[i])
            except FileNotFoundError:
                continue
            if mat is None:
                continue
            start = len(self.indices)
            for a, b, c in tris:
                self.indices += [base + a, base + c, base + b]
            parts.append({'index': start, 'indices': len(self.indices) - start, **mat})
        return parts

    def save(self, root):
        data_dir = os.path.join(root, 'static/data/valheim')
        image_dir = os.path.join(root, 'static/images/valheim')
        os.makedirs(data_dir, exist_ok=True)
        os.makedirs(image_dir, exist_ok=True)
        meta = json.dumps(
            {
                'layer': LAYER,
                'layers': len(self.textures),
                'extra': self.extra,
                'models': self.models,
            },
            separators=(',', ':'),
        ).encode()
        pad = (-(4 + len(meta))) % 4
        with open(os.path.join(data_dir, 'scene.bin'), 'wb') as f:
            f.write(struct.pack('<I', len(meta)) + meta + b' ' * pad)
            f.write(struct.pack(f'<{len(self.vertices)}f', *self.vertices))
            f.write(struct.pack(f'<{len(self.indices)}I', *self.indices))
        sheet = Image.new('RGBA', (LAYER, LAYER * len(self.textures)))
        for i, image in enumerate(self.textures):
            sheet.paste(image, (0, i * LAYER))
        sheet.save(os.path.join(image_dir, 'scene-textures.png'), optimize=True)
        print(
            len(self.vertices) // 8, 'vertices', len(self.indices) // 3, 'tris',
            len(self.textures), 'textures',
        )


def export_ui(game, root):
    out = os.path.join(root, 'static/images/valheim/ui')
    os.makedirs(out, exist_ok=True)
    wanted = set(UI_SPRITES)
    for bundle in UI_BUNDLES:
        env = UnityPy.load(os.path.join(game, BUNDLES, bundle))
        for o in env.objects:
            if o.type.name in ('Texture2D', 'Sprite') and o.peek_name() in wanted:
                data = o.read()
                data.image.save(os.path.join(out, f'{data.m_Name}.png'), optimize=True)
                wanted.discard(data.m_Name)
    if wanted:
        print('missing ui', sorted(wanted))


def main():
    game, root = sys.argv[1], sys.argv[2]
    exporter = Exporter(UnityPy.load(os.path.join(game, BUNDLES, BUNDLE)))
    for name in PREFABS:
        try:
            exporter.prefab(name)
        except Exception as e:
            print('failed', name, repr(e)[:200])
    for key, name in CLUTTER.items():
        try:
            exporter.clutter(key, name)
        except Exception as e:
            print('failed clutter', key, repr(e)[:200])
    exporter.extras()
    exporter.save(root)
    export_ui(game, root)


if __name__ == '__main__':
    main()
