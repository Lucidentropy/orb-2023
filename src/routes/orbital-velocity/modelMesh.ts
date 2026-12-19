import type { LinearColor, ModelPart, ShipColors, ShipShape } from '$lib/types/orbitalVelocity';

type Vec3 = [number, number, number];

/** Floats per vertex: position, normal, color, then accent, light, gloss and engine switches. */
const SHIP_LAYOUT = [3, 3, 3, 4];

export interface ModelMesh {
	vertices: WebGLVertexArrayObject;
	buffer: WebGLBuffer;
	count: number;
}

const SQUARE = [
	[-0.5, -0.5],
	[0.5, -0.5],
	[0.5, 0.5],
	[-0.5, 0.5]
];
const CIRCLE = Array.from({ length: 12 }, (_, i) => {
	const angle = (i / 12) * Math.PI * 2;
	return [Math.cos(angle) / 2, Math.sin(angle) / 2];
});

const subtract = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

function addFace(out: number[], corners: Vec3[], middle: Vec3, look: number[]): void {
	const [u, v] = [subtract(corners[1], corners[0]), subtract(corners[2], corners[0])];
	const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
	const outward = subtract(corners[0], middle);
	const facing = normal[0] * outward[0] + normal[1] * outward[1] + normal[2] * outward[2];
	const scale = (facing < 0 ? -1 : 1) / (Math.hypot(...normal) || 1);
	for (let i = 1; i < corners.length - 1; i++)
		for (const corner of [corners[0], corners[i], corners[i + 1]])
			out.push(...corner, normal[0] * scale, normal[1] * scale, normal[2] * scale, ...look);
}

function partLook(part: ModelPart, colors: ShipColors): number[] {
	const [color, accent]: [LinearColor, number] =
		part.color === 'accent' ? [[0, 0, 0], 1] : [colors[part.color], 0];
	const light = { steady: 1, blink: 2, off: 0 }[part.light ?? 'off'];
	return [...color, accent, light, part.gloss ?? 0, 0];
}

/** Adds one piece as flat-shaded triangles. `side` is -1 for its mirrored copy. */
function addPart(out: number[], part: ModelPart, side: number, colors: ShipColors): void {
	const middle: Vec3 = [part.at[0] * side, part.at[1], part.at[2]];
	const [width, length, height] = part.size;
	const [frontWidth, frontHeight] = part.front ?? [1, 1];
	const look = partLook(part, colors);
	const outline = part.round ? CIRCLE : SQUARE;
	const back = outline.map(
		([x, z]): Vec3 => [middle[0] + x * width, middle[1] - length / 2, middle[2] + z * height]
	);
	const front = outline.map(
		([x, z]): Vec3 => [
			middle[0] + x * width * frontWidth,
			middle[1] + length / 2,
			middle[2] + z * height * frontHeight - (part.drop ?? 0)
		]
	);
	addFace(out, back, middle, look);
	addFace(out, front, middle, look);
	outline.forEach((_, i) => {
		const next = (i + 1) % outline.length;
		addFace(out, [back[i], back[next], front[next], front[i]], middle, look);
	});
}

/** Turns a ship's parts into flat-shaded triangles, with a glowing disc in each engine. */
export function buildShipMesh({ parts, engines }: ShipShape, colors: ShipColors): Float32Array {
	const out: number[] = [];
	for (const part of parts) {
		addPart(out, part, 1, colors);
		if (part.mirror) addPart(out, part, -1, colors);
	}
	for (const { at, radius } of engines) {
		const disc = CIRCLE.map(
			([x, z]): Vec3 => [at[0] + x * radius * 2, at[1], at[2] + z * radius * 2]
		);
		addFace(out, disc, [at[0], at[1] + 1, at[2]], [0, 0, 0, 0, 0, 0, 1]);
	}
	return new Float32Array(out);
}

/** `layout` is how many floats each attribute has, in order. */
export function uploadModel(
	gl: WebGL2RenderingContext,
	data: Float32Array,
	layout = SHIP_LAYOUT
): ModelMesh {
	const floats = layout.reduce((sum, size) => sum + size, 0);
	let offset = 0;
	const vertices = gl.createVertexArray();
	gl.bindVertexArray(vertices);
	const buffer = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
	gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
	layout.forEach((size, location) => {
		gl.enableVertexAttribArray(location);
		gl.vertexAttribPointer(location, size, gl.FLOAT, false, floats * 4, offset * 4);
		offset += size;
	});
	return { vertices, buffer, count: data.length / floats };
}

export function deleteModel(gl: WebGL2RenderingContext, { vertices, buffer }: ModelMesh): void {
	gl.deleteVertexArray(vertices);
	gl.deleteBuffer(buffer);
}
