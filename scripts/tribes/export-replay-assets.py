"""Convert the supplied Tribes install's explosion, HUD font, and armor assets.

Usage: python scripts/tribes/export-replay-assets.py <Tribes folder>
Requires Pillow and FontTools. The install's extract/ folder supplies the
WinVol-extracted bluex.DTS and blue*.bmp files from Entities.vol.
"""

import json
import re
import struct
import sys
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from PIL import Image


def volume_entry(path, name):
    volume = path.read_bytes()
    (directory,) = struct.unpack_from("<I", volume, 4)
    (length,) = struct.unpack_from("<I", volume, directory + 4)
    names = volume[directory + 8 : directory + 8 + length].split(b"\0")
    index = names.index(name.encode("ascii"))
    offset = directory + 8 + length + (length % 2) + 8 + index * 17
    block, size, compressed = struct.unpack_from("<IIB", volume, offset + 8)
    if compressed or volume[block : block + 4] != b"VBLK":
        raise ValueError(f"Expected an uncompressed VOL entry for {name}")
    return volume[block + 8 : block + 8 + size]


def lush_palettes(install):
    palette_file = volume_entry(install / "base/lushWorld.vol", "lush.day.ppl")
    palette_count = struct.unpack_from("<I", palette_file, 4)[0]
    palettes = {}
    for index in range(palette_count):
        offset = 52 + index * 1032
        palette_id = struct.unpack_from("<I", palette_file, offset + 1024)[0]
        palettes[palette_id] = palette_file[offset : offset + 1024]
    return palettes


def export_bluex(install, output):
    shape = (install / "extract/bluex.DTS").read_bytes()
    # bluex uses a single visible mesh and a separate bounds mesh.
    mesh = shape.index(b"TS::CelAnimMesh", shape.index(b"TS::CelAnimMesh") + 1) + 16
    version, count, stride, uv_count, faces, frames = struct.unpack_from("<6I", shape, mesh)
    if (version, stride, frames) != (3, count, 1):
        raise ValueError("Unexpected bluex mesh layout")
    packed = mesh + 32
    uv = packed + count * 4
    triangles = uv + uv_count * 8
    frame = triangles + faces * 28
    _, sx, sy, sz, ox, oy, oz = struct.unpack_from("<I6f", shape, frame)
    vertices = []
    for face in range(faces):
        a, ua, b, ub, c, uc, _ = struct.unpack_from("<7I", shape, triangles + face * 28)
        for vertex, texcoord in ((a, ua), (b, ub), (c, uc)):
            x, y, z = struct.unpack_from("3B", shape, packed + vertex * 4)
            u, v = struct.unpack_from("<2f", shape, uv + texcoord * 8)
            vertices.extend(round(n, 6) for n in (x * sx + ox, y * sy + oy, z * sz + oz, u, v))

    textures = re.findall(rb"blue\d\d\.bmp", shape)
    palettes = lush_palettes(install)

    atlas = Image.new("RGBA", (64 * len(textures), 64))
    for frame, name in enumerate(textures):
        bitmap = (install / "extract" / name.decode("ascii")).read_bytes()
        palette_id = struct.unpack_from("<I", bitmap, bitmap.index(b"PiDX") + 8)[0]
        colors = palettes[palette_id]
        pixels = bitmap.index(b"data") + 8
        if struct.unpack_from("<III", bitmap, 20) != (64, 64, 8):
            raise ValueError(f"Unexpected bluex texture size for {name}")
        rgba = b"".join(colors[i * 4 : i * 4 + 4] for i in bitmap[pixels : pixels + 4096])
        atlas.paste(Image.frombytes("RGBA", (64, 64), rgba), (64 * frame, 0))
    atlas.save(output / "bluex.png")
    # The explosion sequence duration is in seconds in bluex.DTS.
    duration = struct.unpack_from("<f", shape, 132)[0]
    meta = {"durationMs": round(duration * 1000 / 1.5), "frames": len(textures), "vertices": vertices}
    (output / "bluex.json").write_text(json.dumps(meta, separators=(",", ":")) + "\n")


def export_chat_font(install, output):
    pft = volume_entry(install / "base/fonts.vol", "sf_white_9b.pft")
    if not pft.startswith(b"PFONT"):
        raise ValueError("Expected a PFONT font asset")
    # The primary chat font stores one PBMP page and a Latin-1 glyph lookup.
    count, first = struct.unpack_from("<HH", pft, 56)
    records = 60 + 2 * count
    bitmap = pft.index(b"PBMP", records)
    stride = struct.unpack_from("<I", pft, bitmap + 20)[0]
    pixels = pft.index(b"data", bitmap) + 8
    unit = 64
    blank = TTGlyphPen(None)
    glyphs = {".notdef": blank.glyph()}
    metrics = {".notdef": (5 * unit, 0)}
    cmap = {}
    for index in range(count):
        char = first + index
        glyph_index = struct.unpack_from("<H", pft, 60 + index * 2)[0]
        if glyph_index == 65535:
            continue
        page, x, y, w, h, descent = struct.unpack_from("<5Bb", pft, records + glyph_index * 8)
        if page != 0:
            raise ValueError("Unexpected second chat font page")
        glyph = f"uni{char:04X}"
        pen = TTGlyphPen(None)
        left = w
        for row in range(h):
            start = pixels + (y + row) * stride + x
            for run in re.finditer(rb"\xff+", pft[start : start + w]):
                left = min(left, run.start())
                l, r = run.start() * unit, run.end() * unit
                top = (h - descent - row) * unit
                pen.moveTo((l, top))
                pen.lineTo((r, top))
                pen.lineTo((r, top - unit))
                pen.lineTo((l, top - unit))
                pen.closePath()
        glyphs[glyph] = pen.glyph()
        metrics[glyph] = ((w + 1) * unit, (left if left < w else 0) * unit)
        cmap[char] = glyph

    font = FontBuilder(1024, isTTF=True)
    font.setupGlyphOrder(list(glyphs))
    font.setupCharacterMap(cmap)
    font.setupGlyf(glyphs)
    font.setupHorizontalMetrics(metrics)
    font.setupHorizontalHeader(ascent=9 * unit, descent=-3 * unit)
    font.setupNameTable({"familyName": "Tribes Replay HUD", "styleName": "Regular"})
    font.setupOS2(sTypoAscender=9 * unit, sTypoDescender=-3 * unit, usWinAscent=9 * unit, usWinDescent=3 * unit)
    font.setupPost()
    font.font.flavor = "woff"
    font.save(output / "tribes-hud.woff")


def export_armor(install, output):
    palettes = lush_palettes(install)
    atlas = Image.new("RGB", (512, 256))
    for layer, skin in enumerate(("Beagle", "dsword")):
        bitmap = (install / "extract" / f"{skin}.harmor.bmp").read_bytes()
        palette_id = struct.unpack_from("<I", bitmap, bitmap.index(b"PiDX") + 8)[0]
        colors = palettes[palette_id]
        pixels = bitmap.index(b"data") + 8
        if struct.unpack_from("<III", bitmap, 20) != (256, 256, 8):
            raise ValueError(f"Unexpected heavy armor texture for {skin}")
        image = Image.frombytes("P", (256, 256), bitmap[pixels : pixels + 65536])
        image.putpalette(bytes(value for i, value in enumerate(colors) if i % 4 != 3))
        atlas.paste(image.convert("RGB"), (layer * 256, 0))
    atlas.save(output / "heavy-armor.png")

    # Version 8 TS::Shape tables before the mesh data. The viewer already has
    # the highest-detail armor rig, so only its original death tracks are needed.
    shape = (install / "extract/harmor.DTS").read_bytes()
    if shape[10:19] != b"TS::Shape" or struct.unpack_from("<I", shape, 20)[0] != 8:
        raise ValueError("Expected the Tribes version 8 heavy armor shape")
    n_nodes, n_sequences, n_subs, n_keys, n_transforms, n_names = struct.unpack_from("<6I", shape, 24)
    nodes = 108
    sequences = nodes + n_nodes * 10
    subs = sequences + n_sequences * 32
    keys = subs + n_subs * 6
    transforms = keys + n_keys * 8
    names = transforms + n_transforms * 20
    death_moves = {}
    for seq in range(n_sequences):
        name_index, _, duration = struct.unpack_from("<IIf", shape, sequences + seq * 32)
        offset = names + name_index * 24
        name = shape[offset : offset + 24].split(b"\0", 1)[0].decode("latin1")
        if name not in ("die back", "die blown back"):
            continue
        tracks = []
        for node in range(37):
            n_sub, first = struct.unpack_from("<2h", shape, nodes + node * 10 + 4)
            for index in range(first, first + n_sub):
                subseq, count, key_start = struct.unpack_from("<3h", shape, subs + index * 6)
                if subseq != seq:
                    continue
                poses = []
                for key in range(key_start, key_start + count):
                    time, transform, _ = struct.unpack_from("<fHH", shape, keys + key * 8)
                    x, y, z, w, tx, ty, tz = struct.unpack_from("<4h3f", shape, transforms + transform * 20)
                    pose = (time, -x / 32767, -y / 32767, -z / 32767, w / 32767, tx, ty, tz)
                    poses.append([round(value, 5) for value in pose])
                tracks.append({"node": node, "keys": poses})
        death_moves[name] = {"duration": duration, "tracks": tracks}
    if len(death_moves) != 2:
        raise ValueError("Expected both heavy armor death sequences")
    (output / "heavy-deaths.json").write_text(json.dumps(death_moves, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    install = Path(sys.argv[1])
    output = Path("static/images/tribes/replay")
    output.mkdir(parents=True, exist_ok=True)
    export_bluex(install, output)
    export_chat_font(install, output)
    export_armor(install, output)
