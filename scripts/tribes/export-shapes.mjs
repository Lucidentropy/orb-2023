// Builds the shapes every map shares (stations, turrets, generators, flags, armors and the rest)
// into static/data/tribes/base/shapes.bin, and their textures once per world palette into
// static/images/tribes/base/shapes/<palette>.png. Maps place them by name.
//
//   node scripts/tribes/export-shapes.mjs
//
// Shapes and their bitmaps are read from TRIBES_EXTRACT (default T:/trorbs/extract). The world
// palettes are the .ppl files in the map sources under data/tribes/interiors-source.
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { ALL_SHAPES, buildShapes } from './interiors/shapes.mjs';
import { bitmapReader, readPalettes, writeModels, writeTextureSheet } from './interiors/sheet.mjs';
import { EXTRACT } from './interiors/turretpose.mjs';

const SOURCES = 'data/tribes/interiors-source';
const OUT_BIN = 'static/data/tribes/base/shapes.bin';
const OUT_TEXTURES = 'static/images/tribes/base/shapes';

/** Every bitmap in a folder, by lower-case name. */
function bitmapsIn(dir) {
	try {
		return Object.fromEntries(readdirSync(dir).map((f) => [f.toLowerCase(), join(dir, f)]));
	} catch {
		return {};
	}
}
const sourceDirs = [SOURCES, ...readdirSync(SOURCES).map((d) => join(SOURCES, d))];
const mapBitmaps = (dir) => ({ ...bitmapsIn(join(dir, 'itex')), ...bitmapsIn(join(dir, 'dtex')) });
// A world's own bitmaps come first, then the install's, then any other map's.
const everyMap = Object.assign({}, ...sourceDirs.map(mapBitmaps));
const extracted = bitmapsIn(EXTRACT);
const finder = (own) => (name) => {
	const path = own[name] ?? extracted[name] ?? everyMap[name];
	if (!path) throw new Error(`Missing bitmap ${name}`);
	return path;
};

/** Each world palette, with the bitmaps of the first map that uses it. */
const palettes = new Map();
for (const dir of sourceDirs) {
	const files = Object.values(bitmapsIn(dir)).filter((f) => /\.ppl$/i.test(f));
	for (const file of files) {
		const name = file
			.split(/[\\/]/)
			.pop()
			.replace(/\.ppl$/i, '')
			.toLowerCase();
		if (!palettes.has(name)) palettes.set(name, { file, bitmaps: mapBitmaps(dir) });
	}
}

const [first] = palettes.values();
const built = buildShapes(
	ALL_SHAPES,
	bitmapReader(finder(first.bitmaps), readPalettes(first.file))
);
mkdirSync('static/data/tribes/base', { recursive: true });
writeModels(
	OUT_BIN,
	{ models: built.models, shapes: built.shapes, blinks: built.blinks, glows: built.glows },
	built.floats,
	built.indices
);
rmSync(OUT_TEXTURES, { recursive: true, force: true });
mkdirSync(OUT_TEXTURES, { recursive: true });
for (const [name, { file, bitmaps }] of palettes) {
	writeTextureSheet(
		join(OUT_TEXTURES, `${name}.png`),
		built.texList,
		bitmapReader(finder(bitmaps), readPalettes(file))
	);
	console.log(name, built.texList.length, 'textures');
}
