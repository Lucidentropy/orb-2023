import { seededRandom } from '$lib/orbitalVelocity/random';
import type { Pause } from './pause';

/**
 * Small blocks of fine ground that repeat in every direction. A planet's own maps run out of detail
 * once it's large on screen, and these carry on from there: `grain` is rough ground and `pits` is
 * small craters. Slope is in red, green and blue and height in alpha, both around one half.
 */
export type DetailKind = 'grain' | 'pits';

const SIZE = 64;
const SLICES_PER_STEP = 8;

type Height = (x: number, y: number, z: number) => number;

/** Smooth noise from about -1 to 1 that repeats every `period` units. */
function repeatingNoise(period: number, seed: number): Height {
	const random = seededRandom(seed);
	const gradients = new Float32Array(period ** 3 * 3);
	for (let i = 0; i < gradients.length; i += 3) {
		const z = random() * 2 - 1;
		const angle = random() * Math.PI * 2;
		const across = Math.sqrt(1 - z * z);
		gradients.set([across * Math.cos(angle), across * Math.sin(angle), z], i);
	}
	const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
	return (x, y, z) => {
		const [ix, iy, iz] = [Math.floor(x), Math.floor(y), Math.floor(z)];
		const [fx, fy, fz] = [x - ix, y - iy, z - iz];
		const [u, v, w] = [fade(fx), fade(fy), fade(fz)];
		let sum = 0;
		for (let corner = 0; corner < 8; corner++) {
			const [dx, dy, dz] = [corner & 1, (corner >> 1) & 1, corner >> 2];
			const at =
				((((iz + dz) % period) * period + ((iy + dy) % period)) * period + ((ix + dx) % period)) *
				3;
			const weight = (dx ? u : 1 - u) * (dy ? v : 1 - v) * (dz ? w : 1 - w);
			sum +=
				weight *
				(gradients[at] * (fx - dx) + gradients[at + 1] * (fy - dy) + gradients[at + 2] * (fz - dz));
		}
		return sum * 1.6;
	};
}

function grain(): Height {
	const [broad, fine] = [repeatingNoise(8, 11), repeatingNoise(16, 12)];
	return (x, y, z) => broad(x * 8, y * 8, z * 8) + 0.5 * fine(x * 16, y * 16, z * 16);
}

/** One round pit to a cell. A ball's surface cuts through them, which leaves craters of every size. */
function pits(): Height {
	const cells = 4;
	const random = seededRandom(21);
	const made = Array.from({ length: cells ** 3 }, () => ({
		off: [random(), random(), random()].map((part) => 0.5 + (part - 0.5) * 0.5),
		radius: 0.12 + 0.33 * random() ** 1.5
	}));
	const rough = repeatingNoise(16, 22);
	return (x, y, z) => {
		const [px, py, pz] = [x * cells, y * cells, z * cells];
		const [cx, cy, cz] = [Math.floor(px), Math.floor(py), Math.floor(pz)];
		let h = 0.3 * rough(x * 16, y * 16, z * 16);
		for (let near = 0; near < 27; near++) {
			const ax = cx + (near % 3) - 1;
			const ay = cy + (Math.floor(near / 3) % 3) - 1;
			const az = cz + Math.floor(near / 9) - 1;
			const wrapped = (part: number) => (part + cells) % cells;
			const { off, radius } = made[(wrapped(az) * cells + wrapped(ay)) * cells + wrapped(ax)];
			const t = Math.hypot(ax + off[0] - px, ay + off[1] - py, az + off[2] - pz) / radius;
			if (t > 1.6) continue;
			const bowl = t < 1 ? t * t - 1 : 0;
			h += radius * 2.2 * (bowl + 0.3 * Math.exp(-(((t - 1) / 0.16) ** 2)));
		}
		return h;
	};
}

const HEIGHTS: Record<DetailKind, () => Height> = { grain, pits };

async function makePixels(kind: DetailKind, pause: Pause): Promise<Uint8Array> {
	const height = HEIGHTS[kind]();
	const heights = new Float32Array(SIZE ** 3);
	for (let z = 0; z < SIZE; z++) {
		if (z % SLICES_PER_STEP === 0) await pause();
		for (let y = 0; y < SIZE; y++)
			for (let x = 0; x < SIZE; x++)
				heights[(z * SIZE + y) * SIZE + x] = height(x / SIZE, y / SIZE, z / SIZE);
	}
	await pause();

	const at = (x: number, y: number, z: number) =>
		heights[(((z + SIZE) % SIZE) * SIZE + ((y + SIZE) % SIZE)) * SIZE + ((x + SIZE) % SIZE)];
	const slopes = new Float32Array(SIZE ** 3 * 3);
	let [mean, steepest] = [0, 0];
	for (let z = 0, i = 0; z < SIZE; z++)
		for (let y = 0; y < SIZE; y++)
			for (let x = 0; x < SIZE; x++, i++) {
				mean += heights[i] / heights.length;
				const dx = at(x + 1, y, z) - at(x - 1, y, z);
				const dy = at(x, y + 1, z) - at(x, y - 1, z);
				const dz = at(x, y, z + 1) - at(x, y, z - 1);
				slopes[i * 3] = dx;
				slopes[i * 3 + 1] = dy;
				slopes[i * 3 + 2] = dz;
				steepest = Math.max(steepest, Math.abs(dx), Math.abs(dy), Math.abs(dz));
			}
	const tallest = heights.reduce((most, h) => Math.max(most, Math.abs(h - mean)), 0);
	const pixels = new Uint8Array(SIZE ** 3 * 4);
	const stored = (value: number) => Math.round((value * 0.5 + 0.5) * 255);
	for (let i = 0; i < heights.length; i++) {
		for (let axis = 0; axis < 3; axis++)
			pixels[i * 4 + axis] = stored(slopes[i * 3 + axis] / steepest);
		pixels[i * 4 + 3] = stored((heights[i] - mean) / tallest);
	}
	return pixels;
}

/** The same pixels for every canvas. */
const pixels = new Map<DetailKind, Promise<Uint8Array>>();
const textures = new WeakMap<WebGL2RenderingContext, Map<DetailKind, WebGLTexture>>();

/** A kind of fine ground as a texture, made the first time it's asked for and kept as long as the canvas. */
export async function detailTexture(
	gl: WebGL2RenderingContext,
	kind: DetailKind,
	pause: Pause
): Promise<WebGLTexture> {
	const made = textures.get(gl) ?? new Map<DetailKind, WebGLTexture>();
	textures.set(gl, made);
	const ready = made.get(kind);
	if (ready) return ready;
	if (!pixels.has(kind)) pixels.set(kind, makePixels(kind, pause));
	const data = await pixels.get(kind)!;
	const other = made.get(kind);
	if (other) return other;
	const texture = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_3D, texture);
	gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
	gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, SIZE, SIZE, SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
	gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
	gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
	for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R])
		gl.texParameteri(gl.TEXTURE_3D, side, gl.REPEAT);
	gl.generateMipmap(gl.TEXTURE_3D);
	gl.bindTexture(gl.TEXTURE_3D, null);
	made.set(kind, texture);
	return texture;
}
