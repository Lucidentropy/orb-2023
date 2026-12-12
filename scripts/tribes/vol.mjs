// Copies the files whose names match a pattern out of a Tribes volume (.vol, .ted) into a folder.
// Compressed entries are copied as they are and reported, since none of the files used so far are.
//
//   node scripts/tribes/vol.mjs T:/trorbs/base/missions/Raindance.ted "\.dtb$" data/tribes/terrain-source
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const [, , vol, pattern, outDir] = process.argv;
const b = readFileSync(vol);
const tag = (at) => b.subarray(at, at + 4).toString('latin1');
let p = b.readUInt32LE(4);
const strings = b.subarray(p + 8, p + 8 + b.readUInt32LE(p + 4));
p += 8 + strings.length;
while (tag(p) !== 'voli') p++;
const match = new RegExp(pattern, 'i');
mkdirSync(outDir, { recursive: true });
for (let i = p + 8; i < p + 8 + b.readUInt32LE(p + 4); i += 17) {
	const at = b.readUInt32LE(i + 4);
	const name = strings.subarray(at, strings.indexOf(0, at)).toString('latin1');
	if (!match.test(name)) continue;
	const [offset, size, compressed] = [b.readUInt32LE(i + 8), b.readUInt32LE(i + 12), b[i + 16]];
	writeFileSync(`${outDir}/${name}`, b.subarray(offset + 8, offset + 8 + size));
	console.log(name, size, compressed ? `(compressed: ${compressed})` : '');
}
