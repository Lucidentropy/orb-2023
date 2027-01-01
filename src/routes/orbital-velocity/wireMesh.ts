import { SHIP_FLOATS, type ModelMesh } from './modelMesh';

/** How many places along each axis corners are told apart at. Three of them fit in one exact number. */
const PLACES = 2 ** 17;
/** How nearly two faces have to carry on from each other to count as one flat side. */
const FLAT = -0.99999;

const dot = (u: number[], v: number[]) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];

/** The corners of each line of a mesh, in pairs. Lines across a flat side are left out. */
export function linesOf(mesh: Float32Array, floats = SHIP_FLOATS): Uint32Array {
	const corners = mesh.length / floats;
	let reach = 0;
	for (let i = 0; i < mesh.length; i += floats)
		reach = Math.max(reach, Math.abs(mesh[i]), Math.abs(mesh[i + 1]), Math.abs(mesh[i + 2]));
	const fine = (PLACES / 2 - 1) / (reach || 1);
	const spot = (value: number) => Math.round(value * fine) + PLACES / 2;
	const known = new Map<number, number>();
	const same = new Uint32Array(corners);
	for (let i = 0; i < corners; i++) {
		const at = i * floats;
		const key = (spot(mesh[at]) * PLACES + spot(mesh[at + 1])) * PLACES + spot(mesh[at + 2]);
		const first = known.get(key);
		if (first === undefined) known.set(key, i);
		same[i] = first ?? i;
	}

	const between = (a: number, b: number) =>
		[0, 1, 2].map((axis) => mesh[b * floats + axis] - mesh[a * floats + axis]);
	/** For each line, which way its first face lies, and whether others bend from it or carry on across it. */
	const edges = new Map<number, { way: number[]; bends: boolean; across: boolean }>();
	for (let i = 0; i < corners; i += 3)
		for (let k = 0; k < 3; k++) {
			const [a, b, c] = [0, 1, 2].map((step) => same[i + ((k + step) % 3)]);
			if (a === b || b === c || c === a) continue;
			const [from, to] = a < b ? [a, b] : [b, a];
			const [along, out] = [between(from, to), between(from, c)];
			const share = dot(out, along) / dot(along, along);
			const aside = out.map((one, axis) => one - along[axis] * share);
			const size = Math.hypot(...aside);
			if (!size) continue;
			const way = aside.map((one) => one / size);
			const key = from * corners + to;
			const edge = edges.get(key);
			if (!edge) {
				edges.set(key, { way, bends: false, across: false });
				continue;
			}
			const turn = dot(edge.way, way);
			if (turn < FLAT) edge.across = true;
			else if (turn < -FLAT) edge.bends = true;
		}

	const lines: number[] = [];
	for (const [key, { bends, across }] of edges)
		if (bends || !across) lines.push(Math.floor(key / corners), key % corners);
	return new Uint32Array(lines);
}

/** Draws the lines of some of a mesh's triangles. Its vertices have to be bound. */
export function drawLines(
	gl: WebGL2RenderingContext,
	mesh: ModelMesh,
	from: number,
	count: number
): void {
	if (!count) return;
	mesh.lines ??= new Map();
	const key = `${from} ${count}`;
	let lines = mesh.lines.get(key);
	if (!lines) {
		const data = new Float32Array(count * SHIP_FLOATS);
		gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
		gl.getBufferSubData(gl.ARRAY_BUFFER, from * SHIP_FLOATS * 4, data);
		const ends = linesOf(data).map((corner) => corner + from);
		lines = { buffer: gl.createBuffer(), count: ends.length };
		mesh.lines.set(key, lines);
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, lines.buffer);
		gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ends, gl.STATIC_DRAW);
	} else gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, lines.buffer);
	gl.drawElements(gl.LINES, lines.count, gl.UNSIGNED_INT, 0);
}
