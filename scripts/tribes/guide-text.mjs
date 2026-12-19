// The fixed text of the map guides written by export-guides.mjs.

/** What each mission datablock is, by lower-case name. */
export const OBJECT_NOTES = {
	ammopack: 'Backpack that carries extra ammo',
	ammostation: 'Station that refills ammo',
	arrayantenna: 'Antenna',
	bluepanel: 'Wall display, decoration',
	bulletammo: 'Chaingun ammo pickup',
	cactus1: 'Cactus',
	cactus2: 'Cactus',
	cactus3: 'Cactus',
	cargobarrel: 'Cargo barrel',
	cargocrate: 'Cargo crate',
	chaingun: 'Chaingun pickup',
	commandstation: 'Station with the commander map, for giving orders and controlling turrets',
	deployablepulsesensor: 'Small sensor that reveals nearby enemies',
	discammo: 'Disc launcher ammo pickup',
	disclauncher: 'Disc launcher pickup',
	displaypanelone: 'Wall display, decoration',
	doordiagonal: 'Sliding door, cut diagonally',
	doorfive: 'Sliding door',
	doorforcefield: 'Force field door, drawn additively (see-through glow)',
	doorforcefield3x4: 'Force field door, 3 × 4 m',
	doorforcefield4x8: 'Force field door, 4 × 8 m',
	doorforcefield4x14: 'Force field door, 4 × 14 m',
	doorforcefield4x17: 'Force field door, 4 × 17 m',
	doorforcefield5x5: 'Force field door, 5 × 5 m',
	doorfourleft: 'Sliding door, left half',
	doorfourright: 'Sliding door, right half',
	electricalbeam: 'Electric beam effect',
	electricalbeambig: 'Electric beam effect, large',
	elevator16x16octa: 'Elevator platform, 16 × 16 m octagon',
	elevator4x4: 'Elevator platform, 4 × 4 m',
	elevator6x4thin: 'Thin elevator platform, 6 × 4 m',
	elevator6x5: 'Elevator platform, 6 × 5 m',
	elevator6x6: 'Elevator platform, 6 × 6 m',
	elevator6x6octa: 'Elevator platform, 6 × 6 m octagon',
	elevator6x6thin: 'Thin elevator platform, 6 × 6 m',
	elevator8x4: 'Elevator platform, 8 × 4 m',
	elevator8x8: 'Elevator platform, 8 × 8 m',
	elevator9x9: 'Elevator platform, 9 × 9 m',
	elfturret: 'Turret with a short-range electric beam',
	energypack: 'Backpack that recharges energy faster',
	energyrifle: 'ELF gun pickup, a short-range electric beam',
	flag: 'A flag, at its home position',
	flagstand: 'Stand a flag rests on',
	forcefield: 'Fixed force field, drawn additively (see-through glow)',
	generator: 'Main generator; the equipment it powers stops working when it is destroyed',
	grenade: 'Hand grenade pickup',
	grenadeammo: 'Grenade launcher ammo pickup',
	grenadelauncher: 'Grenade launcher pickup',
	honepanel: 'Wide wall display, decoration',
	htwopanel: 'Wide wall display, decoration',
	indoorturret: 'Small turret mounted inside a base',
	inventorystation: 'Station where players change armor, weapons and packs',
	largeantenna: 'Antenna',
	laserrifle: 'Laser rifle pickup',
	mediumantenna: 'Antenna',
	mediumpulsesensor: 'Medium sensor that reveals enemies in range',
	mineammo: 'Mine pickup',
	mortarturret: 'Turret that lobs mortar rounds',
	planttwo: 'Plant',
	plasmaammo: 'Plasma gun ammo pickup',
	plasmagun: 'Plasma gun pickup',
	plasmaturret: 'Turret that fires plasma',
	portgenerator: 'Portable generator, smaller than the main one',
	pulsesensor: 'Large rotating radar dish that reveals enemies in range',
	repairkit: 'Health pickup',
	repairpack: 'Backpack with a repair gun, for fixing equipment and players',
	repairpatch: 'Small health pickup',
	rocketturret: 'Turret that fires missiles',
	rodantenna: 'Antenna',
	sensorjammerpack: 'Backpack that hides the wearer from sensors',
	setpanel: 'Wall display, decoration',
	shieldpack: 'Backpack that absorbs damage using energy',
	smallantenna: 'Antenna',
	solarpanel: 'Solar panel that gives power',
	sonepanel: 'Wall display, decoration',
	squarepanel: 'Square wall panel, decoration',
	steamongrass: 'Steam rising from the ground',
	steamongrass2: 'Steam rising from the ground',
	steamonmud: 'Steam rising from the ground',
	steamonmud2: 'Steam rising from the ground',
	stwopanel: 'Wall display, decoration',
	towerswitch: 'Switch a player touches to capture the place for their team',
	treeshape: 'Tree',
	treeshapetwo: 'Tree',
	vehiclepad: 'Pad where bought vehicles appear',
	vehiclestation: 'Station where players buy vehicles',
	verticalpanel: 'Tall wall panel, decoration',
	verticalpanelb: 'Tall wall panel, decoration',
	vonepanel: 'Tall wall display, decoration',
	vtwopanel: 'Tall wall display, decoration',
	yellowpanel: 'Wall display, decoration'
};

/** How to read each of the map's files. */
export const formats = (
	f
) => `All binary files are little-endian. They hold the exact building geometry, textures and baked light, which are too large to print here.

- **Terrain**, ${f.terrain}: ${f.size * f.size * 5} bytes, no header. Four arrays follow one another, each with one entry per square in rows of ${f.size} (index = j × ${f.size} + i):
  1. uint16 height of the square's south-west corner: meters = ${f.low} + value / 65535 × ${f.span}
  2. uint8 baked light at that corner; multiply the tile colour by value / 255
  3. uint8 tile number
  4. uint8 flags: bits 0 to 2 turn the tile (0 to 7 are the letters \`a\` to \`h\` in section 9); any of bits 3 to 5 set means a hole
- **Ground tiles**, ${f.tiles}
- **Buildings**, ${f.interiors}: a uint32 JSON length, that many bytes of JSON, padding to a multiple of 4 bytes, then all vertices, then all triangle indices as uint32.
  - A vertex is 12 float32: position x, y, z (y up: game x, height, minus game y); texture u, v; texture layer; normal x, y, z; an unused -1; lightmap x, y in pixels (-1, -1 for none).
  - \`models[name]\` gives \`vertex\`, \`vertices\`, \`index\` and \`indices\` (firsts and counts). Indices count from the model's own first vertex.
  - \`placements\` lists every building and every shape that \`shapes.bin\` has: \`pos\` (game x, y, z), \`rot\` (rz), optional \`tilt\` ([rx, ry]) and \`light\`.
  - u and v are in whole textures and repeat. v = 0 is the top of the image.
- **Building textures**, ${f.textures}
- **Building lightmaps**, ${f.lightmaps}: multiply the texture by the lightmap at pixel (lightmap x, lightmap y + the placement's \`light\`).
- **Shapes**, ${f.shapes}: the same layout as the buildings file and shared by every map, but vertices are in game axes (z up) and relative to a part. The tenth float is the part's number in \`shapes[name].nodes\`. Rotate by the node's quaternion \`rot\` (x, y, z, w), add its \`pos\`, then do the same with each \`parent\` until it is -1.
- **Shape textures** in this map's palette, ${f.shapeTextures}: 256 × 256 px cells, 8 to a row.`;

/** A script that turns the files into a model any 3D tool can open. */
export const example = (
	f
) => `This Node script (18 or later, no packages, saved as \`.mjs\`) downloads the files and writes \`${f.id}.obj\`: one terrain block and every building in place, in game axes (z up). Materials are named \`tile_<number>\` and \`layer_<number>\` after the tables in section 7, and each expects its own cell of the image as a repeating texture.

\`\`\`js
import { writeFileSync } from 'node:fs';
const get = async (url) => (await fetch(url)).arrayBuffer();
const lines = [];
let count = 0;
const face = (material, points, uvs) => {
	lines.push(\`usemtl \${material}\`);
	points.forEach((p, k) => lines.push(\`v \${p.join(' ')}\`, \`vt \${uvs[k][0]} \${1 - uvs[k][1]}\`));
	lines.push(\`f \${points.map((_, k) => \`\${count + k + 1}/\${count + k + 1}\`).join(' ')}\`);
	count += points.length;
};

const SIZE = ${f.size}, ORIGIN = ${f.origin}, AREA = SIZE * SIZE;
const ground = await get('${f.terrain}');
const heights = new Uint16Array(ground, 0, AREA);
const tiles = new Uint8Array(ground, AREA * 3, AREA);
const flags = new Uint8Array(ground, AREA * 4, AREA);
const corner = (i, j) => [
	ORIGIN + i * 8,
	ORIGIN + j * 8,
	${f.low} + (heights[(j % SIZE) * SIZE + (i % SIZE)] / 65535) * ${f.span}
];
const turns = [
	(s, t) => [s, 1 - t], (s, t) => [1 - t, 1 - s], (s, t) => [1 - s, 1 - t], (s, t) => [t, 1 - s],
	(s, t) => [s, t], (s, t) => [1 - t, s], (s, t) => [1 - s, t], (s, t) => [t, s]
];
const square = [[0, 0], [1, 0], [1, 1], [0, 1]];
lines.push('o terrain');
for (let j = 0; j < SIZE; j++)
	for (let i = 0; i < SIZE; i++) {
		const k = j * SIZE + i;
		if (flags[k] & 0x38) continue;
		face(
			\`tile_\${tiles[k]}\`,
			square.map(([s, t]) => corner(i + s, j + t)),
			square.map(([s, t]) => turns[flags[k] & 7](s, t))
		);
	}

const file = await get('${f.interiors}');
const length = new DataView(file).getUint32(0, true);
const { models, placements } = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, length)));
const start = Math.ceil((4 + length) / 4) * 4;
const total = Object.values(models).reduce((n, m) => n + m.vertices, 0);
const vertices = new Float32Array(file, start, total * 12);
const indices = new Uint32Array(file, start + total * 48);
const spin = (a, b, angle) => [
	a * Math.cos(angle) - b * Math.sin(angle),
	a * Math.sin(angle) + b * Math.cos(angle)
];
placements.forEach(({ model, pos, rot, tilt = [0, 0] }, n) => {
	const m = models[model];
	if (!m) return; // A shape from shapes.bin.
	lines.push(\`o \${model}_\${n}\`);
	for (let i = m.index; i < m.index + m.indices; i += 3) {
		const at = [0, 1, 2].map((k) => (m.vertex + indices[i + k]) * 12);
		face(
			\`layer_\${vertices[at[0] + 5]}\`,
			at.map((v) => {
				let [x, y, z] = [vertices[v], -vertices[v + 2], vertices[v + 1]];
				[z, x] = spin(z, x, tilt[1]);
				[y, z] = spin(y, z, tilt[0]);
				[x, y] = spin(x, y, rot);
				return [x + pos[0], y + pos[1], z + pos[2]];
			}),
			at.map((v) => [vertices[v + 3], vertices[v + 4]])
		);
	}
});
writeFileSync('${f.id}.obj', lines.join('\\n'));
\`\`\``;
