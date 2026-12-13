// Converts the Join Game screen's icons (PBMP bitmaps using Shell.ppl) to PNGs for the server browser.
// Palette index 0 is transparent, as in the game's GUI.
//
//   node scripts/tribes/vol.mjs T:/trorbs/base/Shell.vol "^(I_.*|CH_Sort.*|POP_Arrow.*)\.bmp$|\.ppl$" data/tribes/shell
//   node scripts/tribes/vol.mjs T:/trorbs/base/ShellCommon.vol "^I_Favorite\.bmp$" data/tribes/shell
//   node scripts/tribes/export-browser-icons.mjs data/tribes/shell static/images/tribes/browser
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { png } from './png.mjs';

const [, , src, out] = process.argv;
const ICONS =
	/^(I_(Ping(Green|Yellow|Red)|Locked|Dedicated|Favorite|Timeout)|CH_Sort(Down|Up)|POP_Arrow_(DF|MD|NA|ON))\.bmp$/i;

const ppl = readFileSync(`${src}/Shell.ppl`);
const palettes = new Map();
for (let i = 0; i < ppl.readUInt32LE(4); i++) {
	const at = 52 + i * 1032;
	palettes.set(ppl.readUInt32LE(at + 1024), ppl.subarray(at, at + 1024));
}

function chunk(b, tag) {
	const at = b.indexOf(tag, 8, 'latin1');
	return at < 0 ? null : b.subarray(at + 8, at + 8 + b.readUInt32LE(at + 4));
}

mkdirSync(out, { recursive: true });
for (const file of readdirSync(src).filter((f) => ICONS.test(f))) {
	const b = readFileSync(`${src}/${file}`);
	const head = chunk(b, 'head');
	const [w, h] = [head.readUInt32LE(4), head.readUInt32LE(8)];
	const stride = (w + 3) & ~3;
	const pixels = chunk(b, 'data');
	const colors = palettes.get(chunk(b, 'PiDX').readUInt32LE(0));
	const rgba = Buffer.alloc(w * h * 4);
	for (let y = 0; y < h; y++)
		for (let x = 0; x < w; x++) {
			const i = pixels[y * stride + x];
			if (i === 0) continue;
			colors.copy(rgba, (y * w + x) * 4, i * 4, i * 4 + 3);
			rgba[(y * w + x) * 4 + 3] = 255;
		}
	const name = file
		.replace(/\.bmp$/i, '.png')
		.replace(/_/g, '-')
		.toLowerCase();
	writeFileSync(`${out}/${name}`, png(w, h, rgba));
	console.log(name, w, h);
}
