<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { page } from '$app/state';
	import { HEADER_EFFECTS } from '$lib/data/pageHeader/effects';
	import type { HeaderEffectName, PageHeaderEffect } from '$lib/types/pageHeader';

	let {
		title,
		subtitle,
		icon,
		effect = 'random',
		pool,
		speed = 1,
		intensity = 1,
		density = 1,
		size = 1
	}: {
		title: string;
		subtitle?: string | Snippet;
		icon?: Snippet;
		effect?: PageHeaderEffect;
		pool?: readonly HeaderEffectName[];
		speed?: number;
		intensity?: number;
		density?: number;
		size?: number;
	} = $props();

	let canvas: HTMLCanvasElement | undefined = $state();

	type Scene = (
		ctx: CanvasRenderingContext2D,
		w: number,
		h: number,
		t: number,
		rgb: string
	) => void;

	const STARS = Array.from({ length: 800 }, () => [
		Math.random() * 2 - 1,
		Math.random() * 2 - 1,
		Math.random()
	]);

	const PARTS = Array.from({ length: 1200 }, () => [
		Math.random(),
		Math.random(),
		Math.random() * 2 - 1,
		Math.random(),
		Math.random() * Math.PI * 2
	]);

	const PLANETS: { r: number; au: number; period: number; ring?: boolean; moon?: boolean }[] = [
		{ r: 1, au: 0.39, period: 0.5 },
		{ r: 1.6, au: 0.72, period: 0.8 },
		{ r: 1.7, au: 1, period: 1, moon: true },
		{ r: 1.2, au: 1.52, period: 1.4 },
		{ r: 3.2, au: 5.2, period: 3.4 },
		{ r: 2.7, au: 9.5, period: 5.4, ring: true },
		{ r: 2.1, au: 19.2, period: 9.2 },
		{ r: 2, au: 30, period: 12.8 }
	];

	const eqPeaks: number[] = [];
	let eqLast = 0;
	const noise = (a: number, b: number) => {
		const n = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
		return n - Math.floor(n);
	};

	const smooth = (x: number, z: number) => {
		const ix = Math.floor(x);
		const iz = Math.floor(z);
		const fx = x - ix;
		const fz = z - iz;
		const ux = fx * fx * (3 - 2 * fx);
		const uz = fz * fz * (3 - 2 * fz);
		const a = noise(ix, iz);
		const b = noise(ix + 1, iz);
		const c = noise(ix, iz + 1);
		const d = noise(ix + 1, iz + 1);
		return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
	};

	/** Ridged fractal noise, 0 to roughly 1, for mountain heights. */
	const height = (x: number, z: number) => {
		let sum = 0;
		let amp = 0.55;
		let freq = 1;
		for (let o = 0; o < 4; o++) {
			sum += (1 - Math.abs(smooth(x * freq, z * freq) * 2 - 1)) ** 2 * amp;
			amp *= 0.45;
			freq *= 2.1;
		}
		return sum;
	};

	type Vec = [number, number, number];

	/** Rotates a point around the x axis, then the y axis. */
	const rotate = ([x, y, z]: Vec, ax: number, ay: number): Vec => {
		const y1 = y * Math.cos(ax) - z * Math.sin(ax);
		const z1 = y * Math.sin(ax) + z * Math.cos(ax);
		return [x * Math.cos(ay) + z1 * Math.sin(ay), y1, -x * Math.sin(ay) + z1 * Math.cos(ay)];
	};

	const fadeLeft = (x: number, w: number) => Math.min(1, Math.max(0, (x - w * 0.3) / (w * 0.3)));

	const CUBE: Vec[] = [-1, 1].flatMap((x) =>
		[-1, 1].flatMap((y) => [-1, 1].map((z) => [x, y, z] as Vec))
	);
	const CUBE_EDGES = [
		[0, 1],
		[2, 3],
		[4, 5],
		[6, 7],
		[0, 2],
		[1, 3],
		[4, 6],
		[5, 7],
		[0, 4],
		[1, 5],
		[2, 6],
		[3, 7]
	];
	const SHIP: Vec[] = [
		[0, 0, 2.2],
		[-1.7, -0.1, -1],
		[1.7, -0.1, -1],
		[0, 0.45, -0.7],
		[0, -0.25, -0.9],
		[-0.5, 0.05, -1.1],
		[0.5, 0.05, -1.1]
	];
	const SHIP_EDGES = [
		[0, 1],
		[0, 2],
		[0, 3],
		[0, 4],
		[1, 3],
		[2, 3],
		[1, 4],
		[2, 4],
		[1, 5],
		[2, 6],
		[5, 6],
		[3, 5],
		[3, 6]
	];
	const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

	const alpha = (a: number) => Math.min(1, a * intensity);

	const scenes: Record<HeaderEffectName, Scene> = {
		stars(ctx, w, h, t, rgb) {
			const cx = w * 0.75;
			const cy = h / 2;
			const count = Math.min(STARS.length, Math.round(160 * density));
			for (let i = 0; i < count; i++) {
				const s = STARS[i];
				const z = 1 - ((s[2] + t * 0.00003) % 1);
				const x = cx + (s[0] / z) * w * 0.15;
				const y = cy + (s[1] / z) * h * 0.4;
				if (x < 0 || x > w || y < 0 || y > h) continue;
				const d = (1.2 + (1 - z) * 1.3) * size;
				ctx.fillStyle = `rgba(${rgb},${alpha(Math.min(1, (1 - z) * 1.4) * 0.6)})`;
				ctx.fillRect(x, y, d, d);
			}
		},
		waves(ctx, w, h, t, rgb) {
			const lines = Math.max(1, Math.round(12 * density));
			ctx.lineWidth = size;
			for (let i = 0; i < lines; i++) {
				const k = (i / lines) * 6;
				ctx.strokeStyle = `rgba(${rgb},${alpha(0.06 + k * 0.035)})`;
				ctx.beginPath();
				for (let x = 0; x <= w; x += 8) {
					const y =
						h * (0.2 + k * 0.11) +
						Math.sin(x * 0.006 + t * 0.0004 + k * 0.8) * h * 0.12 +
						Math.sin(x * 0.013 - t * 0.0003 + k) * h * 0.05;
					if (x === 0) ctx.moveTo(x, y);
					else ctx.lineTo(x, y);
				}
				ctx.stroke();
			}
		},
		dust(ctx, w, h, t, rgb) {
			const count = Math.min(PARTS.length, Math.round(90 * density));
			for (let i = 0; i < count; i++) {
				const [px, py, vx, vy, ph] = PARTS[i];
				const x = (((px * w + vx * t * 0.01) % w) + w) % w;
				const y = h - ((((py * h + (0.3 + vy) * t * 0.008) % h) + h) % h);
				const tw = 0.5 + 0.5 * Math.sin(t * 0.002 + ph);
				const fade = Math.min(1, x / (w * 0.4));
				ctx.fillStyle = `rgba(${rgb},${alpha((0.15 + tw * 0.45) * fade)})`;
				ctx.beginPath();
				ctx.arc(x, y, (0.6 + vy * 1.2) * size, 0, Math.PI * 2);
				ctx.fill();
			}
		},
		constellation(ctx, w, h, t, rgb) {
			ctx.save();
			ctx.translate(w * 0.65, h / 2);
			ctx.scale(1.2, 1.2);
			ctx.translate(-w * 0.65, -h / 2);
			const count = Math.min(PARTS.length, Math.round(45 * density));
			const pts: [number, number, number][] = [];
			for (let i = 0; i < count; i++) {
				const [px, py, vx, vy, ph] = PARTS[i];
				const x = w * 0.3 + ((((px * w * 0.7 + vx * t * 0.006) % (w * 0.7)) + w * 0.7) % (w * 0.7));
				const y = h * 0.5 + Math.sin(t * 0.0003 * (0.5 + vy) + ph) * h * 0.42 * (py * 0.6 + 0.4);
				pts.push([x, y, Math.min(1, (x - w * 0.3) / (w * 0.2))]);
			}
			const reach = 90 * size;
			ctx.lineWidth = 0.6;
			for (let i = 0; i < pts.length; i++) {
				for (let j = i + 1; j < pts.length; j++) {
					const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
					if (d > reach) continue;
					ctx.strokeStyle = `rgba(${rgb},${alpha((1 - d / reach) * 0.3 * Math.min(pts[i][2], pts[j][2]))})`;
					ctx.beginPath();
					ctx.moveTo(pts[i][0], pts[i][1]);
					ctx.lineTo(pts[j][0], pts[j][1]);
					ctx.stroke();
				}
			}
			for (const [x, y, f] of pts) {
				ctx.fillStyle = `rgba(${rgb},${alpha(0.6 * f)})`;
				ctx.fillRect(x - size, y - size, 2 * size, 2 * size);
			}
			ctx.restore();
		},
		aurora(ctx, w, h, t, rgb) {
			const bands = Math.max(1, Math.round(3 * density));
			for (let b = 0; b < bands; b++) {
				const grad = ctx.createLinearGradient(0, 0, 0, h);
				grad.addColorStop(0, `rgba(${rgb},0)`);
				grad.addColorStop(0.5, `rgba(${rgb},${alpha(0.09)})`);
				grad.addColorStop(1, `rgba(${rgb},0)`);
				ctx.fillStyle = grad;
				ctx.beginPath();
				for (let x = 0; x <= w; x += 10) {
					const y = h * 0.5 + Math.sin(x * 0.004 + t * 0.00015 * (1 + b * 0.3) + b * 2) * h * 0.25;
					if (x === 0) ctx.moveTo(x, y - h * 0.25 * size);
					else ctx.lineTo(x, y - h * 0.25 * size);
				}
				for (let x = w; x >= 0; x -= 10) {
					const y = h * 0.5 + Math.sin(x * 0.005 - t * 0.00012 * (1 + b * 0.2) + b) * h * 0.2;
					ctx.lineTo(x, y + h * 0.2 * size);
				}
				ctx.fill();
			}
		},
		grid(ctx, w, h, t, rgb) {
			const horizon = h * 0.35;
			const cx = w * 0.7;
			const rows = Math.max(3, Math.round(6.4 * density));
			ctx.lineWidth = 0.8 * size;
			const shift = (t * 0.00015) % 1;
			for (let i = 0; i < rows; i++) {
				const p = (i + shift) / rows;
				const y = horizon + (h - horizon) * p * p;
				ctx.strokeStyle = `rgba(${rgb},${alpha(p * 0.35)})`;
				ctx.beginPath();
				ctx.moveTo(0, y);
				ctx.lineTo(w, y);
				ctx.stroke();
			}
			const cols = Math.round(11.2 * density);
			for (let i = -cols; i <= cols; i++) {
				const g = ctx.createLinearGradient(0, horizon, 0, h);
				g.addColorStop(0, `rgba(${rgb},0)`);
				g.addColorStop(1, `rgba(${rgb},${alpha(0.3)})`);
				ctx.strokeStyle = g;
				ctx.beginPath();
				ctx.moveTo(cx + i * 8, horizon);
				ctx.lineTo(cx + i * w * 0.12, h);
				ctx.stroke();
			}
		},
		circuit(ctx, w, h, t, rgb) {
			const traces = Math.max(1, Math.round(10 * density));
			const step = 12 * size;
			ctx.lineWidth = 1;
			for (let i = 0; i < traces; i++) {
				const [px, py, vx, vy] = PARTS[i];
				const y0 = Math.round((py * h) / step) * step + 0.5;
				const y1 = Math.round(((py + vx * 0.4) * h) / step) * step + 0.5;
				const x0 = w * (0.3 + px * 0.4);
				const x1 = x0 + w * (0.05 + vy * 0.15);
				const x2 = x1 + Math.abs(y1 - y0);
				const path: [number, number][] = [
					[x0, y0],
					[x1, y0],
					[x2, y1],
					[w, y1]
				];
				ctx.strokeStyle = `rgba(${rgb},${alpha(0.12)})`;
				ctx.beginPath();
				path.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
				ctx.stroke();
				ctx.fillStyle = `rgba(${rgb},${alpha(0.35)})`;
				ctx.fillRect(x0 - 1.5, y0 - 1.5, 3, 3);
				const lens = path.slice(1).map(([x, y], k) => Math.hypot(x - path[k][0], y - path[k][1]));
				const total = lens.reduce((a, b) => a + b, 0);
				let d = (t * 0.06 * (0.5 + vy) + i * 97) % (total * 1.6);
				if (d > total) continue;
				for (let k = 0; k < lens.length; k++) {
					if (d > lens[k]) {
						d -= lens[k];
						continue;
					}
					const f = d / lens[k];
					const x = path[k][0] + (path[k + 1][0] - path[k][0]) * f;
					const y = path[k][1] + (path[k + 1][1] - path[k][1]) * f;
					const g = ctx.createRadialGradient(x, y, 0, x, y, 6 * size);
					g.addColorStop(0, `rgba(${rgb},${alpha(0.8)})`);
					g.addColorStop(1, `rgba(${rgb},0)`);
					ctx.fillStyle = g;
					ctx.fillRect(x - 6 * size, y - 6 * size, 12 * size, 12 * size);
					break;
				}
			}
		},
		contours(ctx, w, h, t, rgb) {
			const cell = 10;
			const cols = Math.ceil(w / cell) + 1;
			const rows = Math.ceil(h / cell) + 1;
			const field: number[] = [];
			for (let j = 0; j < rows; j++) {
				for (let i = 0; i < cols; i++) {
					const x = i * cell;
					const y = j * cell;
					field.push(
						Math.sin(x * 0.01 + t * 0.0002) +
							Math.sin(y * 0.045 + x * 0.004 - t * 0.00015) +
							Math.sin((x + y) * 0.007 + t * 0.0001)
					);
				}
			}
			const levels = Math.max(1, Math.round(6 * density));
			const fade = ctx.createLinearGradient(w * 0.2, 0, w * 0.65, 0);
			fade.addColorStop(0, `rgba(${rgb},0)`);
			fade.addColorStop(1, `rgba(${rgb},${alpha(0.22)})`);
			ctx.strokeStyle = fade;
			ctx.lineWidth = 0.8 * size;
			ctx.beginPath();
			for (let l = 0; l < levels; l++) {
				const v = -2 + ((l + 0.5) / levels) * 4;
				for (let j = 0; j < rows - 1; j++) {
					for (let i = 0; i < cols - 1; i++) {
						const a = field[j * cols + i];
						const b = field[j * cols + i + 1];
						const c = field[(j + 1) * cols + i + 1];
						const d = field[(j + 1) * cols + i];
						const x = i * cell;
						const y = j * cell;
						const hits: [number, number][] = [];
						if (a < v !== b < v) hits.push([x + ((v - a) / (b - a)) * cell, y]);
						if (b < v !== c < v) hits.push([x + cell, y + ((v - b) / (c - b)) * cell]);
						if (d < v !== c < v) hits.push([x + ((v - d) / (c - d)) * cell, y + cell]);
						if (a < v !== d < v) hits.push([x, y + ((v - a) / (d - a)) * cell]);
						for (let k = 0; k + 1 < hits.length; k += 2) {
							ctx.moveTo(hits[k][0], hits[k][1]);
							ctx.lineTo(hits[k + 1][0], hits[k + 1][1]);
						}
					}
				}
			}
			ctx.stroke();
		},
		dotgrid(ctx, w, h, t, rgb) {
			const gap = (16 * size) / Math.sqrt(density);
			for (let y = gap / 2; y < h; y += gap) {
				for (let x = gap / 2; x < w; x += gap) {
					const wave = Math.sin(x * 0.012 - t * 0.0012 + Math.sin(y * 0.04 + t * 0.0004) * 1.5);
					const fade = Math.min(1, Math.max(0, (x - w * 0.25) / (w * 0.35)));
					const a = (0.06 + Math.max(0, wave) ** 3 * 0.5) * fade;
					if (a < 0.01) continue;
					ctx.fillStyle = `rgba(${rgb},${alpha(a)})`;
					ctx.fillRect(x - 0.75 * size, y - 0.75 * size, 1.5 * size, 1.5 * size);
				}
			}
		},
		hexes(ctx, w, h, t, rgb) {
			const r = (14 * size) / Math.sqrt(density);
			const hw = Math.sqrt(3) * r;
			const sweep = ((t * 0.00008) % 1.6) - 0.3;
			ctx.lineWidth = 0.7;
			for (let row = -1; row * r * 1.5 < h + r; row++) {
				const cy = row * r * 1.5;
				for (let col = -1; col * hw < w + hw; col++) {
					const cx = col * hw + (row % 2 ? hw / 2 : 0);
					const fade = Math.min(1, Math.max(0, (cx - w * 0.25) / (w * 0.35)));
					if (fade <= 0) continue;
					const lit = Math.max(0, 1 - Math.abs(cx / w - sweep) * 5) ** 2;
					ctx.strokeStyle = `rgba(${rgb},${alpha((0.07 + lit * 0.35) * fade)})`;
					ctx.beginPath();
					for (let k = 0; k < 6; k++) {
						const a = Math.PI / 6 + (k * Math.PI) / 3;
						const x = cx + Math.cos(a) * r * 0.92;
						const y = cy + Math.sin(a) * r * 0.92;
						if (k === 0) ctx.moveTo(x, y);
						else ctx.lineTo(x, y);
					}
					ctx.closePath();
					ctx.stroke();
				}
			}
		},
		orbits(ctx, w, h, t, rgb) {
			const cx = w * 0.86;
			const cy = h * 0.5;
			const tilt = -0.28;
			const flat = 0.42;
			const place = (rx: number, a: number): [number, number, number] => {
				const ex = Math.cos(a) * rx;
				const ey = Math.sin(a) * rx * flat;
				return [
					cx + ex * Math.cos(tilt) - ey * Math.sin(tilt),
					cy + ex * Math.sin(tilt) + ey * Math.cos(tilt),
					(Math.sin(a) + 1) / 2
				];
			};
			const glow = (x: number, y: number, r: number, a: number) => {
				const g = ctx.createRadialGradient(x, y, 0, x, y, r);
				g.addColorStop(0, `rgba(${rgb},${alpha(a)})`);
				g.addColorStop(1, `rgba(${rgb},0)`);
				ctx.fillStyle = g;
				ctx.fillRect(x - r, y - r, r * 2, r * 2);
			};
			const orbit = (i: number) => h * 0.55 * Math.sqrt(PLANETS[i].au) * size;
			const angle = (i: number) => (t * 0.0004) / PLANETS[i].period + i * 2.3;

			glow(cx, cy, h * 0.5 * size, 0.15);
			glow(cx, cy, h * 0.12 * size, 0.4);

			ctx.lineWidth = 0.7;
			PLANETS.forEach((_, i) => {
				ctx.strokeStyle = `rgba(${rgb},${alpha(0.13)})`;
				ctx.beginPath();
				ctx.ellipse(cx, cy, orbit(i), orbit(i) * flat, tilt, 0, Math.PI * 2);
				ctx.stroke();
			});

			const belt = Math.round(60 * density);
			const beltR = h * 0.55 * Math.sqrt(2.7) * size;
			for (let k = 0; k < belt; k++) {
				const [px, py, vx] = PARTS[k];
				const [x, y, front] = place(
					beltR + vx * h * 0.08 * size,
					px * Math.PI * 2 + t * 0.00004 * (1 + py * 0.2)
				);
				ctx.fillStyle = `rgba(${rgb},${alpha(0.12 + front * 0.2)})`;
				ctx.fillRect(x, y, 1, 1);
			}

			PLANETS.forEach((planet, i) => {
				const a = angle(i);
				const [x, y, front] = place(orbit(i), a);
				const r = planet.r * size;
				glow(x, y, r * 3, 0.2 + front * 0.25);
				ctx.fillStyle = `rgba(${rgb},${alpha(0.5 + front * 0.4)})`;
				ctx.beginPath();
				ctx.arc(x, y, r, 0, Math.PI * 2);
				ctx.fill();
				if (planet.ring) {
					ctx.strokeStyle = `rgba(${rgb},${alpha(0.35 + front * 0.3)})`;
					ctx.beginPath();
					ctx.ellipse(x, y, r * 2.2, r * 0.7, tilt - 0.3, 0, Math.PI * 2);
					ctx.stroke();
				}
				if (planet.moon) {
					const m = t * 0.003;
					ctx.fillStyle = `rgba(${rgb},${alpha(0.4 + front * 0.3)})`;
					ctx.fillRect(x + Math.cos(m) * r * 3, y + Math.sin(m) * r * 1.2, 1, 1);
				}
			});
		},
		galaxy(ctx, w, h, t, rgb) {
			const cx = w * 0.8;
			const cy = h * 0.5;
			const spin = t * 0.00004;
			const tilt = -0.35;
			const flat = 0.38;
			const scale = h * 1.8 * size;
			const count = Math.min(PARTS.length, Math.round(750 * density));
			const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, h * 0.35 * size);
			core.addColorStop(0, `rgba(${rgb},${alpha(0.3)})`);
			core.addColorStop(1, `rgba(${rgb},0)`);
			ctx.fillStyle = core;
			ctx.fillRect(0, 0, w, h);
			for (let i = 0; i < count; i++) {
				const [px, py, vx, vy] = PARTS[i];
				const d = px ** 1.6;
				const arm = (i % 2) * Math.PI;
				const a = arm + d * 5 + spin / (0.3 + d) + vx * (i % 4 ? 0.35 : 1.4);
				const r = d * scale + vy * 6;
				const ex = Math.cos(a) * r;
				const ey = Math.sin(a) * r * flat;
				const x = cx + ex * Math.cos(tilt) - ey * Math.sin(tilt);
				const y = cy + ex * Math.sin(tilt) + ey * Math.cos(tilt);
				ctx.fillStyle = `rgba(${rgb},${alpha((0.08 + py * 0.32) * (1 - d * 0.6))})`;
				ctx.fillRect(x, y, (py > 0.9 ? 1.6 : 1) * size, (py > 0.9 ? 1.6 : 1) * size);
			}
		},
		planet(ctx, w, h, t, rgb) {
			const r = w * 1.4 * size;
			const cx = w * 0.62;
			const cy = h * 0.55 + r;
			const top = -Math.PI / 2;
			const span = Math.asin(Math.min(1, (w * 0.75) / r));
			const sunA = top + (w * 0.16) / r + (Math.sin(t * 0.00006) * (w * 0.03)) / r;
			const sx = cx + Math.cos(sunA) * r;
			const sy = cy + Math.sin(sunA) * r;
			const rise = 0.8 + 0.2 * Math.sin(t * 0.0001);
			const reach = w * 0.28;

			ctx.fillStyle = 'rgba(1, 6, 14, 0.45)';
			ctx.beginPath();
			ctx.arc(cx, cy, r, 0, Math.PI * 2);
			ctx.fill();

			const segs = 120;
			for (const [width, strength] of [
				[10, 0.05],
				[4, 0.12],
				[1.2, 0.5]
			]) {
				ctx.lineWidth = width;
				for (let k = 0; k < segs; k++) {
					const a0 = top - span + (k / segs) * span * 2;
					const a1 = a0 + (span * 2) / segs + 0.002;
					const dist = Math.abs((a0 + a1) / 2 - sunA) * r;
					const glow = Math.exp(-dist / reach) * rise + 0.04;
					ctx.strokeStyle = `rgba(${rgb},${alpha(strength * glow)})`;
					ctx.beginPath();
					ctx.arc(cx, cy, r + width / 2, a0, a1);
					ctx.stroke();
				}
			}

			const halo = ctx.createRadialGradient(sx, sy, 0, sx, sy, h * 0.9);
			halo.addColorStop(0, `rgba(${rgb},${alpha(0.35 * rise)})`);
			halo.addColorStop(0.15, `rgba(${rgb},${alpha(0.12 * rise)})`);
			halo.addColorStop(1, `rgba(${rgb},0)`);
			ctx.fillStyle = halo;
			ctx.fillRect(0, 0, w, h);

			const flare = ctx.createLinearGradient(sx - w * 0.3, 0, sx + w * 0.3, 0);
			flare.addColorStop(0, `rgba(${rgb},0)`);
			flare.addColorStop(0.5, `rgba(${rgb},${alpha(0.4 * rise)})`);
			flare.addColorStop(1, `rgba(${rgb},0)`);
			ctx.fillStyle = flare;
			ctx.fillRect(sx - w * 0.3, sy - 0.6, w * 0.6, 1.2);
		},
		radar(ctx, w, h, t, rgb) {
			const cx = w * 0.85;
			const cy = h * 0.5;
			const reach = Math.hypot(w * 0.55, h) * size;
			ctx.lineWidth = 0.7;
			const rings = Math.max(2, Math.round(5 * density));
			for (let i = 1; i <= rings; i++) {
				ctx.strokeStyle = `rgba(${rgb},${alpha(0.08)})`;
				ctx.beginPath();
				ctx.arc(cx, cy, (i / rings) * reach, 0, Math.PI * 2);
				ctx.stroke();
			}
			const turn = Math.PI * 2;
			const total = t * 0.0006;
			const sweep = total % turn;
			const steps = 24;
			for (let k = 0; k < steps; k++) {
				const a0 = sweep - (k + 1) * 0.04;
				ctx.fillStyle = `rgba(${rgb},${alpha(0.07 * (1 - k / steps))})`;
				ctx.beginPath();
				ctx.moveTo(cx, cy);
				ctx.arc(cx, cy, reach, a0, a0 + 0.04);
				ctx.closePath();
				ctx.fill();
			}
			const blips = Math.round(24 * density);
			for (let i = 0; i < blips; i++) {
				const [px, py] = PARTS[i];
				const x = w * 0.4 + px * (w * 0.58);
				const y = h * 0.1 + py * h * 0.8;
				const a = Math.atan2(y - cy, x - cx);
				const since = total - a;
				const pass = Math.floor(since / turn);
				const age = since - pass * turn;
				if (noise(pass, i) < 0.25) continue;
				const life = Math.max(0, 1 - age / 2.5);
				if (life <= 0 || Math.hypot(x - cx, y - cy) > reach) continue;
				const g = ctx.createRadialGradient(x, y, 0, x, y, 6 * size);
				g.addColorStop(0, `rgba(${rgb},${alpha(0.75 * life)})`);
				g.addColorStop(1, `rgba(${rgb},0)`);
				ctx.fillStyle = g;
				ctx.fillRect(x - 6 * size, y - 6 * size, 12 * size, 12 * size);
			}
		},
		equalizer(ctx, w, h, t, rgb) {
			const bar = 18 * size;
			const gap = 9 * size;
			const seg = 9 * size;
			const start = w * 0.45;
			const count = Math.floor((w - start) / (bar + gap));
			const step = Math.max(1, Math.round(1 / density));
			const tt = t * 0.85;
			const beat = tt / 545;
			const bp = beat % 1;
			const bar4 = Math.floor(beat) % 4;
			const kick =
				bar4 === 0 || bar4 === 2 || (bar4 === 3 && bp > 0.5) ? Math.exp(-(bp % 0.5) * 9) : 0;
			const snare = bar4 % 2 ? Math.exp(-bp * 7) : 0;
			const hat = Math.exp(-((beat * 2) % 1) * 14);
			const section = 0.65 + 0.35 * Math.sin(tt * 0.00009);
			const tick = tt / 110;
			const frac = tick % 1;
			const dt = Math.max(0, tt - eqLast);
			eqLast = tt;
			for (let i = 0; i < count; i += step) {
				const u = i / count;
				const n0 = noise(i, Math.floor(tick));
				const n1 = noise(i, Math.floor(tick) + 1);
				const jitter = n0 + (n1 - n0) * frac;
				const v =
					section *
					1.35 *
					(kick * (1 - u) ** 2.5 * 0.95 +
						snare * Math.exp(-(((u - 0.35) / 0.18) ** 2)) * 0.7 +
						hat * u ** 1.4 * 0.45 +
						(0.18 + jitter * 0.3) * (1 - u * 0.55));
				const level = Math.max(0.04, Math.min(1, v));
				eqPeaks[i] = Math.max(level, (eqPeaks[i] ?? 0) - dt * 0.0006);
				const height = h * 0.9;
				const x = start + i * (bar + gap);
				const fade = Math.min(1, (x - start) / (w * 0.2));
				for (let y = h; y > h - level * height; y -= seg + 1) {
					ctx.fillStyle = `rgba(${rgb},${alpha(0.05 * fade * (0.4 + (0.6 * y) / h))})`;
					ctx.fillRect(x, y - seg, bar, seg);
				}
				ctx.fillStyle = `rgba(${rgb},${alpha(0.18 * fade)})`;
				ctx.fillRect(x, h - eqPeaks[i] * height - seg - 2, bar, 1.5);
			}
		},
		terrain(ctx, w, h, t, rgb) {
			const horizon = h * 0.28;
			const focal = h * 1.1;
			const camH = 1.5;
			const camZ = t * 0.00025;
			const camX = Math.sin(t * 0.00004) * 3;
			const near = 1.2;
			const far = 18;
			const rows = Math.max(8, Math.round(34 * density));
			const dz = (far - near) / rows;
			const step = 5;
			const cols = Math.ceil(w / step) + 1;
			const skyline = new Float32Array(cols).fill(h + 1);
			const first = Math.ceil((camZ + near) / dz);
			ctx.lineWidth = 0.8;
			for (let j = first; j < first + rows; j++) {
				const zr = j * dz - camZ;
				const depth = (zr - near) / (far - near);
				const a = alpha(0.32 * (1 - depth) ** 1.5);
				if (a < 0.005) continue;
				const fade = ctx.createLinearGradient(w * 0.3, 0, w * 0.6, 0);
				fade.addColorStop(0, `rgba(${rgb},0)`);
				fade.addColorStop(1, `rgba(${rgb},${a})`);
				ctx.strokeStyle = fade;
				ctx.beginPath();
				let drawing = false;
				for (let c = 0; c < cols; c++) {
					const sx = c * step;
					const wx = ((sx - w * 0.65) * zr) / focal + camX;
					const ht = height(wx * 0.35, j * dz * 0.35) * 1.6 * size;
					const sy = horizon + ((camH - ht) * focal) / zr;
					if (sy < skyline[c]) {
						if (drawing) ctx.lineTo(sx, sy);
						else ctx.moveTo(sx, sy);
						drawing = true;
						skyline[c] = sy;
					} else {
						drawing = false;
					}
				}
				ctx.stroke();
			}
		},
		tunnel(ctx, w, h, t, rgb) {
			const cx = w * 0.76;
			const cy = h * 0.5;
			const focal = h * 0.55 * size;
			const rings = Math.max(6, Math.round(22 * density));
			const sides = 10;
			const depth = 9;
			const gap = depth / rings;
			const travel = t * 0.0006;
			const list: { z: number; pts: [number, number][] }[] = [];
			for (let i = 0; i < rings; i++) {
				const z = 0.12 + ((((i - travel) % rings) + rings) % rings) * gap;
				const world = z + travel * gap;
				const ox = Math.sin(world * 0.45) * 0.7 - Math.sin(travel * gap * 0.45) * 0.7;
				const oy = Math.cos(world * 0.35) * 0.45 - Math.cos(travel * gap * 0.35) * 0.45;
				const twist = world * 0.25;
				const pts: [number, number][] = [];
				for (let k = 0; k < sides; k++) {
					const a = (k / sides) * Math.PI * 2 + twist;
					pts.push([
						cx + ((Math.cos(a) + ox) / z) * focal,
						cy + ((Math.sin(a) * 0.6 + oy) / z) * focal
					]);
				}
				list.push({ z, pts });
			}
			list.sort((a, b) => b.z - a.z);
			ctx.lineWidth = 0.8;
			list.forEach((ring, i) => {
				ctx.strokeStyle = `rgba(${rgb},${alpha(0.32 * (1 - ring.z / (depth + 0.12)) ** 1.2)})`;
				ctx.beginPath();
				ring.pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
				ctx.closePath();
				const prev = list[i - 1];
				if (prev && prev.z - ring.z < gap * 1.5) {
					ring.pts.forEach(([x, y], k) => {
						ctx.moveTo(x, y);
						ctx.lineTo(prev.pts[k][0], prev.pts[k][1]);
					});
				}
				ctx.stroke();
			});
		},
		knot(ctx, w, h, t, rgb) {
			const cx = w * 0.78;
			const cy = h * 0.5;
			const scale = h * 0.2 * size;
			const ax = t * 0.00023;
			const ay = t * 0.00031;
			const samples = 150;
			const strands = Math.max(2, Math.round(5 * density));
			const curve = (u: number): Vec => [
				(2 + Math.cos(3 * u)) * Math.cos(2 * u),
				(2 + Math.cos(3 * u)) * Math.sin(2 * u),
				Math.sin(3 * u) * 1.2
			];
			ctx.lineWidth = 0.9;
			for (let k = 0; k < strands; k++) {
				let last: [number, number] | null = null;
				for (let i = 0; i <= samples; i++) {
					const u = (i / samples) * Math.PI * 2;
					const p0 = curve(u);
					const p1 = curve(u + 0.01);
					const tx = p1[0] - p0[0];
					const ty = p1[1] - p0[1];
					const tz = p1[2] - p0[2];
					const tl = Math.hypot(tx, ty, tz);
					const nl = Math.hypot(tx, ty) || 1;
					const nx = ty / nl;
					const ny = -tx / nl;
					const bx = (-tz * ny) / tl;
					const by = (tz * nx) / tl;
					const bz = (tx * ny - ty * nx) / tl;
					const a = (k / strands) * Math.PI * 2 + u * 3 + t * 0.0004;
					const r = 0.38;
					const pt = rotate(
						[
							p0[0] + r * (Math.cos(a) * nx + Math.sin(a) * bx),
							p0[1] + r * (Math.cos(a) * ny + Math.sin(a) * by),
							p0[2] + r * Math.sin(a) * bz
						],
						ax,
						ay
					);
					const persp = 6 / (6 - pt[2]);
					const x = cx + pt[0] * scale * persp;
					const y = cy + pt[1] * scale * persp;
					const d = Math.max(0, (pt[2] + 3.5) / 7);
					if (last) {
						ctx.strokeStyle = `rgba(${rgb},${alpha(0.06 + d * 0.32)})`;
						ctx.beginPath();
						ctx.moveTo(last[0], last[1]);
						ctx.lineTo(x, y);
						ctx.stroke();
					}
					last = [x, y];
				}
			}
		},
		cubes(ctx, w, h, t, rgb) {
			const count = Math.max(4, Math.round(16 * density));
			const focal = h * 1.1;
			const travel = t * 0.0009;
			const items = [];
			for (let i = 0; i < count; i++) {
				const [px, py, vx, vy, ph] = PARTS[i];
				const z = 0.1 + ((((py * 15.4 - travel) % 15.4) + 15.4) % 15.4);
				items.push({ px, vy, ph, z, wx: -1 + px * 6, wy: vx * 1.6 });
			}
			items.sort((a, b) => b.z - a.z);
			ctx.lineWidth = 0.8;
			for (const c of items) {
				const ax = t * 0.0005 * (0.5 + c.vy) + c.ph;
				const ay = t * 0.0004 * (0.5 + c.px) + c.ph * 2;
				const half = (0.18 + c.vy * 0.22) * size;
				const corners = CUBE.map((v) => {
					const r = rotate([v[0] * half, v[1] * half, v[2] * half], ax, ay);
					return [c.wx + r[0], c.wy + r[1], c.z + r[2]] as Vec;
				});
				if (corners.some(([, , z]) => z < 0.05)) continue;
				const pts = corners.map(([x, y, z]) => [
					w * 0.62 + (x * focal) / z,
					h * 0.5 + (y * focal) / z
				]);
				const fade = Math.min(1, (1 - c.z / 15.5) * 1.6) * Math.min(1, (15.5 - c.z) / 3);
				ctx.strokeStyle = `rgba(${rgb},${alpha(0.35 * fade * fadeLeft(pts[0][0], w))})`;
				ctx.beginPath();
				for (const [a, b] of CUBE_EDGES) {
					ctx.moveTo(pts[a][0], pts[a][1]);
					ctx.lineTo(pts[b][0], pts[b][1]);
				}
				ctx.stroke();
			}
		},
		squadron(ctx, w, h, t, rgb) {
			const focal = h * 1.2;
			const cx = w * 0.72;
			const cy = h * 0.5;
			const streaks = Math.round(50 * density);
			ctx.lineWidth = 1;
			for (let i = 0; i < streaks; i++) {
				const [px, py, , vy] = PARTS[i + 40];
				const span = w * 1.2;
				const x = w - ((((px * span + t * 0.05 * (0.4 + vy)) % span) + span) % span);
				const len = (4 + vy * 14) * size;
				ctx.strokeStyle = `rgba(${rgb},${alpha(0.15 * fadeLeft(x, w) * (0.4 + vy))})`;
				ctx.beginPath();
				ctx.moveTo(x, py * h);
				ctx.lineTo(x + len, py * h);
				ctx.stroke();
			}
			const formation: Vec[] = [
				[0, 0, 7],
				[-2.6, 0.5, 9.5],
				[2.4, -0.4, 10]
			];
			formation.forEach(([fx, fy, fz], i) => {
				const bank = Math.sin(t * 0.0005 + i * 0.9) * 0.5;
				const sway = Math.sin(t * 0.00035 + i * 1.7) * 0.4;
				const bob = Math.cos(t * 0.0004 + i) * 0.25;
				const cb = Math.cos(bank);
				const sb = Math.sin(bank);
				const pts = SHIP.map((v) => {
					const r = rotate([v[0] * size, v[1] * size, v[2] * size], 0.25, -Math.PI / 2 + 0.35);
					const x = r[0] * cb - r[1] * sb;
					const y = r[0] * sb + r[1] * cb;
					const z = fz + r[2];
					return [cx + ((fx + x + sway) * focal) / z, cy + ((fy + y + bob) * focal) / z];
				});
				ctx.strokeStyle = `rgba(${rgb},${alpha(0.45 - i * 0.08)})`;
				ctx.beginPath();
				for (const [a, b] of SHIP_EDGES) {
					ctx.moveTo(pts[a][0], pts[a][1]);
					ctx.lineTo(pts[b][0], pts[b][1]);
				}
				ctx.stroke();
				const ex = (pts[5][0] + pts[6][0]) / 2;
				const ey = (pts[5][1] + pts[6][1]) / 2;
				const flicker = 0.6 + 0.4 * Math.sin(t * 0.03 + i * 2);
				const r = 7 * size;
				const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, r);
				g.addColorStop(0, `rgba(${rgb},${alpha(0.5 * flicker)})`);
				g.addColorStop(1, `rgba(${rgb},0)`);
				ctx.fillStyle = g;
				ctx.fillRect(ex - r, ey - r, r * 2, r * 2);
			});
		},
		plasma(ctx, w, h, t, rgb) {
			const cell = Math.max(3, Math.round((6 * size) / Math.sqrt(density)));
			const time = t * 0.0006;
			const start = Math.floor((w * 0.3) / cell) * cell;
			for (let y = 0; y < h; y += cell) {
				for (let x = start; x < w; x += cell) {
					const v =
						Math.sin(x * 0.018 + time) +
						Math.sin(y * 0.05 - time * 1.3) +
						Math.sin((x + y) * 0.012 + time * 0.7) +
						Math.sin(Math.hypot(x - w * 0.8, y - h * 0.5) * 0.03 - time * 1.6);
					const level = (v + 4) / 8;
					const threshold = BAYER[((y / cell) % 4) * 4 + ((x / cell) % 4)] / 16;
					const steps = Math.floor(level * 3 + threshold);
					if (steps <= 1) continue;
					ctx.fillStyle = `rgba(${rgb},${alpha((steps - 1) * 0.07 * fadeLeft(x, w))})`;
					ctx.fillRect(x, y, cell - 1, cell - 1);
				}
			}
		},
		copper(ctx, w, h, t, rgb) {
			const bars = Math.max(2, Math.round(5 * density));
			const thick = 7 * size;
			for (let i = bars - 1; i >= 0; i--) {
				const y = Math.round((h * 0.5 + Math.sin(t * 0.0012 + i * 0.45) * h * 0.32) / 2) * 2;
				for (let k = -thick; k <= thick; k += 2) {
					const shade = 1 - Math.abs(k) / (thick + 1);
					const g = ctx.createLinearGradient(w * 0.25, 0, w * 0.6, 0);
					g.addColorStop(0, `rgba(${rgb},0)`);
					g.addColorStop(1, `rgba(${rgb},${alpha(0.18 * shade ** 1.5)})`);
					ctx.fillStyle = g;
					ctx.fillRect(0, y + k, w, 2);
				}
			}
		}
	};

	function toRgb(color: string) {
		const m = color.trim().match(/^#([0-9a-f]{6})$/i);
		if (!m) return '102,204,255';
		const n = parseInt(m[1], 16);
		return `${n >> 16},${(n >> 8) & 255},${n & 255}`;
	}

	let typed = $state(-1);
	let caret = $state(false);

	/** Types the subtitle out once on load, like a prompt. */
	onMount(() => {
		if (typeof subtitle !== 'string' || matchMedia('(prefers-reduced-motion: reduce)').matches) {
			typed = typeof subtitle === 'string' ? subtitle.length : -1;
			return;
		}
		const text = subtitle;
		let timer = 0;
		const delay = setTimeout(() => {
			typed = 0;
			caret = true;
			timer = window.setInterval(() => {
				typed = Math.min(text.length, typed + 1);
				if (typed >= text.length) clearInterval(timer);
			}, 16);
		}, 900);
		return () => {
			clearTimeout(delay);
			clearInterval(timer);
		};
	});

	onMount(() => {
		if (!canvas || effect === 'none') return;
		const el = canvas;
		const ctx = el.getContext('2d');
		if (!ctx) return;
		const disabled: string[] = page.data.disabledHeaderEffects ?? [];
		const enabled = HEADER_EFFECTS.filter((e) => !disabled.includes(e));
		const choices = pool ?? (enabled.length ? enabled : HEADER_EFFECTS);
		let name = effect === 'random' ? choices[Math.floor(Math.random() * choices.length)] : effect;
		if (!scenes[name]) return;
		const rgb = toRgb(getComputedStyle(el).getPropertyValue('--orb-highlight'));
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		let frame = 0;
		let visible = true;
		let prev: HeaderEffectName | null = null;
		let fadeFrom = still ? -Infinity : performance.now();
		const FADE = 700;

		const draw = (t: number) => {
			const w = el.clientWidth;
			const h = el.clientHeight;
			const mix = Math.min(1, (performance.now() - fadeFrom) / FADE);
			ctx.clearRect(0, 0, w, h);
			if (prev && mix < 1) {
				ctx.globalAlpha = 1 - mix;
				scenes[prev](ctx, w, h, t, rgb);
			}
			ctx.globalAlpha = mix;
			scenes[name](ctx, w, h, t, rgb);
			ctx.globalAlpha = 1;
		};
		let elapsed = 20000;
		let last = 0;
		const loop = (now: number) => {
			const dt = last ? Math.min(now - last, 100) : 0;
			last = now;
			elapsed += dt * speed;
			draw(elapsed);
			frame = requestAnimationFrame(loop);
		};
		const start = () => {
			cancelAnimationFrame(frame);
			last = 0;
			if (still) draw(elapsed);
			else if (visible) frame = requestAnimationFrame(loop);
		};
		const resize = () => {
			const dpr = Math.min(devicePixelRatio, 2);
			el.width = el.clientWidth * dpr;
			el.height = el.clientHeight * dpr;
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			start();
		};

		const host = el.parentElement!;
		const next = () => {
			prev = name;
			name = choices[(choices.indexOf(name) + 1) % choices.length];
			if (still) draw(elapsed);
			else fadeFrom = performance.now();
		};
		const noSelect = (e: MouseEvent) => {
			if (e.detail > 1) e.preventDefault();
		};
		host.addEventListener('dblclick', next);
		host.addEventListener('mousedown', noSelect);

		const ro = new ResizeObserver(resize);
		ro.observe(el);
		const io = new IntersectionObserver(([entry]) => {
			visible = entry.isIntersecting;
			if (visible) start();
			else cancelAnimationFrame(frame);
		});
		io.observe(el);

		return () => {
			cancelAnimationFrame(frame);
			ro.disconnect();
			host.removeEventListener('dblclick', next);
			host.removeEventListener('mousedown', noSelect);
			io.disconnect();
		};
	});
</script>

<header class="page-header relative mb-5 overflow-hidden rounded-md">
	<svg class="frame" aria-hidden="true">
		<rect class="trace" rx="6" pathLength="1" />
		<rect class="head" rx="6" pathLength="1" />
	</svg>
	{#if effect !== 'none'}
		<canvas
			bind:this={canvas}
			class="pointer-events-none absolute inset-0 size-full"
			aria-hidden="true"
		></canvas>
	{/if}
	<div class="relative px-5 py-6 sm:px-6">
		<div class="flex items-center gap-3">
			{#if icon}
				<span class="icon flex shrink-0 text-white">{@render icon()}</span>
			{/if}
			<h1>{title}</h1>
		</div>
		{#if typeof subtitle === 'string'}
			<p class="subtitle" class:pending={typed < 0} class:typing={typed >= 0}>
				<span class="sr-only">{subtitle}</span>
				<span aria-hidden="true">{typed < 0 ? subtitle : subtitle.slice(0, typed)}</span>
				{#if caret}
					<span
						class="caret"
						class:done={typed >= subtitle.length}
						aria-hidden="true"
						onanimationend={(e) => {
							if (e.animationName.endsWith('caret-out')) caret = false;
						}}
					></span>
				{/if}
			</p>
		{:else if subtitle}
			<p class="subtitle pending">{@render subtitle()}</p>
		{/if}
	</div>
</header>

<style>
	.page-header {
		--orb-highlight: #53d1f3;
		--orb-bg-deep: #001626;
		--orb-bg-mid: #00304c;
		box-shadow:
			inset 0 1px 0 color-mix(in srgb, var(--orb-highlight) 18%, transparent),
			inset 0 0 24px rgba(0, 0, 0, 0.6),
			0 4px 18px rgba(0, 0, 0, 0.45);
		background:
			radial-gradient(
				ellipse 55% 140% at 88% -10%,
				color-mix(in srgb, var(--orb-highlight) 20%, transparent),
				transparent 70%
			),
			radial-gradient(
				ellipse 45% 120% at 55% 130%,
				color-mix(in srgb, var(--orb-highlight) 8%, transparent),
				transparent 70%
			),
			linear-gradient(
				90deg,
				var(--orb-bg-deep) 0%,
				color-mix(in srgb, var(--orb-bg-deep) 55%, var(--orb-bg-mid)) 55%,
				var(--orb-bg-mid) 100%
			),
			var(--orb-bg-deep);
	}

	.page-header::after {
		content: '';
		position: absolute;
		inset: auto 0 0 0;
		height: 1px;
		background: linear-gradient(
			90deg,
			transparent,
			color-mix(in srgb, var(--orb-highlight) 55%, transparent) 30%,
			color-mix(in srgb, var(--orb-highlight) 20%, transparent) 80%,
			transparent
		);
	}

	.page-header h1,
	.page-header .icon {
		filter: drop-shadow(0 2px 2px rgba(0, 0, 0, 0.85));
	}

	.page-header .subtitle {
		background-clip: text;
		-webkit-background-clip: text;
		color: transparent;
	}

	.page-header h1 {
		all: unset;
		display: block;
		font-family: var(--font-display);
		font-size: clamp(1.75rem, 1.4rem + 1.5vw, 2.4rem);
		line-height: 1.1;
		letter-spacing: 0.01em;
		background-image: linear-gradient(
			180deg,
			#fff 40%,
			color-mix(in srgb, var(--orb-highlight) 25%, #fff) 100%
		);
		background-clip: text;
		-webkit-background-clip: text;
		color: transparent;
		filter: drop-shadow(0 2px 2px rgba(0, 0, 0, 0.85))
			drop-shadow(0 0 14px color-mix(in srgb, var(--orb-highlight) 40%, transparent));
	}

	.page-header .subtitle {
		margin: 0.5rem 0 0;
		font-size: 0.875rem;
		letter-spacing: 0.025em;
		background-image: linear-gradient(
			90deg,
			color-mix(in srgb, var(--orb-highlight) 70%, #fff),
			var(--orb-highlight)
		);
		filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.9))
			drop-shadow(0 0 8px color-mix(in srgb, var(--orb-highlight) 35%, transparent));
	}

	.frame {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
		overflow: visible;
	}

	.frame rect {
		width: 100%;
		height: 100%;
		fill: none;
		stroke: var(--orb-highlight);
		stroke-width: 2;
	}

	.frame .trace {
		stroke-opacity: 0.16;
		filter: drop-shadow(0 0 3px color-mix(in srgb, var(--orb-highlight) 50%, transparent));
	}

	.frame .head {
		stroke-opacity: 0;
		stroke-width: 3;
		stroke-linecap: round;
		filter: drop-shadow(0 0 3px color-mix(in srgb, var(--orb-highlight) 60%, transparent));
	}

	@media (prefers-reduced-motion: no-preference) {
		.page-header h1 {
			animation: title-settle 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) 0.1s backwards;
		}

		.frame .trace {
			stroke-dasharray: 1 1;
			animation:
				frame-draw 0.9s cubic-bezier(0.5, 0, 0.3, 1) 0.1s backwards,
				frame-settle 0.9s ease 1s backwards;
		}

		.frame .head {
			stroke-dasharray: 0.03 0.97;
			animation: frame-head 0.9s cubic-bezier(0.5, 0, 0.3, 1) 0.1s;
		}
	}

	@keyframes title-settle {
		from {
			opacity: 0;
			transform: translateY(3px);
			letter-spacing: 0.05em;
		}
	}

	@keyframes frame-draw {
		from {
			stroke-dashoffset: 1;
			stroke-opacity: 0.3;
		}
		to {
			stroke-dashoffset: 0;
			stroke-opacity: 0.3;
		}
	}

	@keyframes frame-settle {
		from {
			stroke-opacity: 0.3;
		}
		to {
			stroke-opacity: 0.16;
		}
	}

	@keyframes frame-head {
		from {
			stroke-dashoffset: 0.03;
			stroke-opacity: 0.6;
		}
		85% {
			stroke-opacity: 0.6;
		}
		to {
			stroke-dashoffset: -0.97;
			stroke-opacity: 0;
		}
	}

	.page-header .subtitle.pending {
		opacity: 0;
		animation: subtitle-in 0.3s ease 0.95s forwards;
	}

	.page-header .subtitle.typing {
		animation: subtitle-in 0.25s ease;
	}

	.caret {
		display: inline-block;
		width: 0.5em;
		height: 1em;
		margin-left: 2px;
		vertical-align: -0.15em;
		background: var(--orb-highlight);
		box-shadow: 0 0 6px color-mix(in srgb, var(--orb-highlight) 60%, transparent);
	}

	.caret.done {
		animation:
			caret-blink 0.8s steps(1) 3,
			caret-out 0.4s ease 2.4s forwards;
	}

	@keyframes subtitle-in {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	@keyframes caret-blink {
		50% {
			opacity: 0;
		}
	}

	@keyframes caret-out {
		to {
			opacity: 0;
		}
	}
</style>
