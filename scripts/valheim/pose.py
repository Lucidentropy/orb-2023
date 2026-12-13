"""Poses Valheim's humanoid characters from their animation clips.

Humanoid clips store muscle values rather than bone rotations, so this samples a clip and
converts each muscle to a bone rotation through the Avatar's axes and limits, as Unity does.
"""

import math
import struct
import zlib

# Human curve order in a clip: RootT (3), RootQ (4), four IK goals (7 each), then 95 muscles.
MUSCLE_START = 35
# Human bone indices (Unity's HumanBodyBones order) for each muscle, with the axis it turns:
# 0 = twist (x), 1 = y, 2 = z.
MUSCLES = [
    (7, 2), (7, 1), (7, 0),        # Spine front-back, left-right, twist
    (8, 2), (8, 1), (8, 0),        # Chest
    (54, 2), (54, 1), (54, 0),     # UpperChest
    (9, 2), (9, 1), (9, 0),        # Neck nod, tilt, turn
    (10, 2), (10, 1), (10, 0),     # Head
    (21, 2), (21, 1),              # Left eye
    (22, 2), (22, 1),              # Right eye
    (23, 2), (23, 1),              # Jaw
    (1, 2), (1, 1), (1, 0),        # Left upper leg front-back, in-out, twist
    (3, 2), (3, 0),                # Left lower leg stretch, twist
    (5, 2), (5, 1),                # Left foot up-down, twist
    (19, 2),                       # Left toes
    (2, 2), (2, 1), (2, 0),        # Right upper leg
    (4, 2), (4, 0),                # Right lower leg
    (6, 2), (6, 1),                # Right foot
    (20, 2),                       # Right toes
    (11, 2), (11, 1),              # Left shoulder down-up, front-back
    (13, 2), (13, 1), (13, 0),     # Left arm down-up, front-back, twist
    (15, 2), (15, 0),              # Left forearm stretch, twist
    (17, 2), (17, 1),              # Left hand down-up, in-out
    (12, 2), (12, 1),              # Right shoulder
    (14, 2), (14, 1), (14, 0),     # Right arm
    (16, 2), (16, 0),              # Right forearm
    (18, 2), (18, 1),              # Right hand
]


def qmul(a, b):
    ax, ay, az, aw = a
    bx, by, bz, bw = b
    return (
        aw * bx + ax * bw + ay * bz - az * by,
        aw * by - ax * bz + ay * bw + az * bx,
        aw * bz + ax * by - ay * bx + az * bw,
        aw * bw - ax * bx - ay * by - az * bz,
    )


def qconj(q):
    return (-q[0], -q[1], -q[2], q[3])


def qnorm(q):
    n = math.sqrt(sum(c * c for c in q)) or 1
    return tuple(c / n for c in q)


def half_tan(a):
    return math.tan(max(-math.pi / 2 + 1e-4, min(math.pi / 2 - 1e-4, a * 0.5)))


def zy_roll(v):
    """Unity's ZYRoll2Quat: a twist about x, then a swing in y and z, from half-angle tangents."""
    x, y, z = v
    return qnorm((x, y + x * z, z - x * y, 1.0))


def vec(d, keys='xyz'):
    return tuple(d[k] for k in keys)


def sample_clip(clip, time):
    """Returns every curve's value at `time`, in the clip's curve order."""
    mc = clip['m_MuscleClip']['m_Clip']
    mc = mc.get('data', mc)
    streamed = mc['m_StreamedClip']
    words = streamed['data']
    raw = struct.pack(f'<{len(words)}I', *words)
    values = [0.0] * streamed['curveCount']
    i = 0
    while i + 8 <= len(raw):
        t, count = struct.unpack_from('<fI', raw, i)
        i += 8
        for _ in range(count):
            index, a, b, c, d = struct.unpack_from('<I4f', raw, i)
            i += 20
            if t <= time and index < len(values):
                dt = time - t
                values[index] = ((a * dt + b) * dt + c) * dt + d
        if t > time:
            break
    dense = mc['m_DenseClip']
    if dense['m_CurveCount']:
        frame = int(max(0, min(dense['m_FrameCount'] - 1,
                               round((time - dense['m_BeginTime']) * dense['m_SampleRate']))))
        n = dense['m_CurveCount']
        values += list(dense['m_SampleArray'][frame * n:(frame + 1) * n])
    values += list(mc['m_ConstantClip']['data'])
    return values


def human_curves(clip, values):
    """Maps the sampled curves to the 130 human curves, by each binding's attribute."""
    human = [0.0] * 130
    human[6] = 1.0
    cursor = 0
    for b in clip['m_ClipBindingConstant']['genericBindings']:
        attr, type_id = b['attribute'], b['typeID']
        if type_id == 4 and attr in (1, 3, 4):
            cursor += 3
        elif type_id == 4 and attr == 2:
            cursor += 4
        else:
            if 7 <= attr < 137 and cursor < len(values):
                human[attr - 7] = values[cursor]
            cursor += 1
    return human


def bone_node(human, bone):
    index = human['m_HumanBoneIndex']
    return index[bone] if bone < len(index) else -1


def bone_rotations(avatar, human):
    """Local rotation for each human bone's transform path, from the clip's muscle values."""
    a = avatar['m_Avatar']
    data = lambda x: x.get('data', x)  # noqa: E731
    h = data(a['m_Human'])
    skeleton = data(h['m_Skeleton'])
    names = dict(avatar['m_TOS'])
    angles = {}
    for m, (bone, axis) in enumerate(MUSCLES):
        angles.setdefault(bone, [0.0, 0.0, 0.0])
        value = human[MUSCLE_START + m]
        node = bone_node(h, bone)
        if node < 0:
            continue
        axes = skeleton['m_AxesArray'][skeleton['m_Node'][node]['m_AxesId']]
        lo = vec(axes['m_Limit']['m_Min'])[axis]
        hi = vec(axes['m_Limit']['m_Max'])[axis]
        angles[bone][axis] = value * (-lo if value < 0 else hi)
    out = {}
    for bone, xyz in angles.items():
        node = bone_node(h, bone)
        if node < 0:
            continue
        axes_id = skeleton['m_Node'][node]['m_AxesId']
        if axes_id < 0:
            continue
        axes = skeleton['m_AxesArray'][axes_id]
        pre = vec(axes['m_PreQ'], 'xyzw')
        post = vec(axes['m_PostQ'], 'xyzw')
        sgn = vec(axes['m_Sgn'])
        roll = zy_roll(tuple(half_tan(s * v) for s, v in zip(sgn, xyz)))
        path = names.get(skeleton['m_ID'][node])
        if path is not None:
            out[path] = qnorm(qmul(qmul(pre, roll), qconj(post)))
    return out


def path_hash(path):
    return zlib.crc32(path.encode())
