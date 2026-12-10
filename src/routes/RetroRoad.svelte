<script lang="ts">
	let { anchor }: { anchor?: HTMLElement } = $props();
	let horizon = 0.41;

	let canvas: HTMLCanvasElement;

	type Kind = 'tree' | 'pyramid' | 'rock' | 'crystal' | 'sign' | 'pole' | 'car';
	type Tree = {
		x: number;
		z: number;
		s: number;
		kind: Kind;
		limit?: number;
		once?: boolean;
		loop?: number;
		vz?: number;
	};

	const CAM_H = 1.6;
	const SPEED = 9;
	const CELL = 2;
	const ROAD_W = 3;
	const FAR = 120;
	const NEAR = 0.6;
	const TREE_GAP = 7;
	const POLE_GAP = 16;

	function outerKind(): Kind {
		const r = Math.random();
		return r < 0.45 ? 'tree' : r < 0.7 ? 'pyramid' : r < 0.85 ? 'rock' : 'crystal';
	}

	function makeTrees(): Tree[] {
		const trees: Tree[] = [];
		for (let z = TREE_GAP; z < FAR + TREE_GAP; z += TREE_GAP) {
			for (const side of [-1, 1]) {
				trees.push({
					x: side * (ROAD_W + 2.5 + Math.random() * 4),
					z: z + Math.random() * 2,
					s: 0.8 + Math.random() * 0.6,
					kind: Math.random() < 0.12 ? 'rock' : 'tree'
				});
				if (Math.random() < 0.6) {
					trees.push({
						x: side * (ROAD_W + 9 + Math.random() * 12),
						z: z + Math.random() * TREE_GAP,
						s: 0.9 + Math.random() * 0.8,
						kind: outerKind()
					});
				}
			}
		}
		const poles = Math.ceil((FAR + POLE_GAP) / POLE_GAP);
		for (let i = 1; i <= poles; i++) {
			trees.push({ x: ROAD_W + 6.5, z: i * POLE_GAP, s: 1, kind: 'pole', loop: poles * POLE_GAP });
		}
		return trees;
	}

	$effect(() => {
		const ctx = canvas.getContext('2d', { alpha: true, desynchronized: true })!;
		const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const trees = makeTrees();
		let w = 0;
		let h = 0;
		let raf = 0;
		let last = performance.now();
		let travel = 0;
		let meteor: { x: number; y: number; life: number } | null = null;
		const bg = document.createElement('canvas');
		const ranges = [
			{ canvas: document.createElement('canvas'), height: 0.045, rate: 0.55, peaks: makePeaks(22), fill: ['#3a1670', '#1a0840'], wire: 'rgba(89,193,254,0.3)', ridge: 'rgba(255,97,175,0.55)' },
			{ canvas: document.createElement('canvas'), height: 0.075, rate: 1, peaks: makePeaks(16), fill: ['#2a0b52', '#0c0322'], wire: 'rgba(89,193,254,0.55)', ridge: 'rgba(255,97,175,0.9)' }
		];
		type CityLight = { x: number; y: number; blue: boolean; phase: number; speed: number; cut: number };
		const city = {
			canvas: document.createElement('canvas'),
			rate: 0.75,
			height: 0,
			lights: [] as CityLight[]
		};
		const SKY_RATE = 0.2;
		let groundFill: CanvasGradient | null = null;
		let fogFill: CanvasGradient | null = null;
		let fades: Record<'gridGlow' | 'grid' | 'edgeGlow' | 'edge', CanvasGradient> | null = null;

		type Bird = { dx: number; dy: number; phase: number; size: number };
		type Flock = { x: number; y: number; vx: number; birds: Bird[] };
		const flocks: Flock[] = [];
		const first = spawnFlock();
		first.x = 0.15 + Math.random() * 0.2;
		flocks.push(first);
		let flockTimer = 10;

		function spawnFlock(): Flock {
			const dir = Math.random() < 0.5 ? -1 : 1;
			const count = 3 + Math.floor(Math.random() * 5);
			const size = 0.6 + Math.random() * 0.6;
			const birds = Array.from({ length: count }, (_, i) => {
				const rank = Math.ceil(i / 2);
				const wing = i % 2 ? 1 : -1;
				return {
					dx: -dir * rank * 14 * size + (Math.random() - 0.5) * 6,
					dy: wing * rank * 8 * size + (Math.random() - 0.5) * 6,
					phase: Math.random() * Math.PI * 2,
					size: size * (0.8 + Math.random() * 0.4)
				};
			});
			return { x: dir > 0 ? -0.1 : 1.1, y: 0.55 + Math.random() * 0.3, vx: dir * (0.015 + Math.random() * 0.015), birds };
		}

		function makePeaks(n: number) {
			const ys = Array.from({ length: n }, (_, i) =>
				i % 2 ? 0.35 + Math.random() * 0.65 : Math.random() * 0.3
			);
			ys.push(ys[0]);
			return ys;
		}

		let yaw = 0;
		let skyYaw = 0;

		type Shape = { verts: number[][]; edges: [number, number][] };
		function makeShape(verts: number[][]): Shape {
			let min = Infinity;
			for (let i = 0; i < verts.length; i++)
				for (let j = i + 1; j < verts.length; j++) min = Math.min(min, Math.hypot(...verts[i].map((v, k) => v - verts[j][k])));
			const edges: [number, number][] = [];
			for (let i = 0; i < verts.length; i++)
				for (let j = i + 1; j < verts.length; j++)
					if (Math.hypot(...verts[i].map((v, k) => v - verts[j][k])) < min * 1.01) edges.push([i, j]);
			const r = Math.max(...verts.map((v) => Math.hypot(...v)));
			return { verts: verts.map((v) => v.map((c) => c / r)), edges };
		}
		const PHI = (1 + Math.sqrt(5)) / 2;
		const ico = makeShape([
			[0, 1, PHI], [0, -1, PHI], [0, 1, -PHI], [0, -1, -PHI],
			[1, PHI, 0], [-1, PHI, 0], [1, -PHI, 0], [-1, -PHI, 0],
			[PHI, 0, 1], [-PHI, 0, 1], [PHI, 0, -1], [-PHI, 0, -1]
		]);
		const oct = makeShape([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]);
		const cube = makeShape([
			[1, 1, 1], [1, 1, -1], [1, -1, 1], [1, -1, -1], [-1, 1, 1], [-1, 1, -1], [-1, -1, 1], [-1, -1, -1]
		]);
		const floaters = [
			{ shape: ico, x: 0.16, y: 0.66, size: 0.045, spin: 0.25, depth: 0.35, colour: '89,193,254' },
			{ shape: oct, x: 0.84, y: 0.6, size: 0.035, spin: -0.35, depth: 0.45, colour: '255,97,175' },
			{ shape: cube, x: 0.7, y: 0.72, size: 0.022, spin: 0.45, depth: 0.25, colour: '185,140,255' }
		];

		function drawShapes(skyShift: number, hy: number) {
			const t = performance.now() / 1000;
			const m = Math.min(w, h);
			for (const fl of floaters) {
				const a = t * fl.spin;
				const b = t * fl.spin * 0.6 + 1;
				const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
				const cx = fl.x * w + skyShift * fl.depth;
				const cy = fl.y * hy + Math.sin(t * 0.5 + fl.x * 10) * m * 0.006;
				const r = fl.size * m;
				const pts = fl.shape.verts.map(([x, y, z]) => {
					const x1 = x * ca + z * sa;
					const z1 = -x * sa + z * ca;
					const y1 = y * cb - z1 * sb;
					return [cx + x1 * r, cy + y1 * r];
				});
				ctx.beginPath();
				for (const [i, j] of fl.shape.edges) {
					ctx.moveTo(pts[i][0], pts[i][1]);
					ctx.lineTo(pts[j][0], pts[j][1]);
				}
				ctx.strokeStyle = `rgba(${fl.colour},0.25)`;
				ctx.lineWidth = 4;
				ctx.stroke();
				ctx.strokeStyle = `rgba(${fl.colour},0.9)`;
				ctx.lineWidth = 1.2;
				ctx.stroke();
			}
		}

		function paintRange(range: (typeof ranges)[number], dpr: number) {
			const tw = Math.ceil(w * 1.5);
			const mh = Math.min(w, h) * range.height;
			const th = Math.ceil(mh + 4);
			range.canvas.width = tw * dpr;
			range.canvas.height = th * dpr;
			const b = range.canvas.getContext('2d')!;
			b.setTransform(dpr, 0, 0, dpr, 0, 0);
			const n = range.peaks.length - 1;
			const pts = range.peaks.map((y, i) => ({ x: (i / n) * tw, y: th - y * mh }));
			b.beginPath();
			b.moveTo(0, th);
			for (const pt of pts) b.lineTo(pt.x, pt.y);
			b.lineTo(tw, th);
			b.closePath();
			const m = b.createLinearGradient(0, 0, 0, th);
			m.addColorStop(0, range.fill[0]);
			m.addColorStop(1, range.fill[1]);
			b.fillStyle = m;
			b.fill();
			b.strokeStyle = range.wire;
			b.lineWidth = 1;
			b.beginPath();
			for (let i = 1; i < pts.length - 1; i += 2) {
				b.moveTo(pts[i].x, pts[i].y);
				b.lineTo(pts[i].x + (pts[i + 1].x - pts[i].x) * 0.5, th);
				b.moveTo(pts[i].x, pts[i].y);
				b.lineTo(pts[i].x - (pts[i].x - pts[i - 1].x) * 0.4, th);
			}
			b.stroke();
			b.strokeStyle = range.ridge;
			b.lineWidth = 1.5;
			b.beginPath();
			for (const pt of pts) b.lineTo(pt.x, pt.y);
			b.stroke();
		}

		function paintCity(dpr: number) {
			const tw = Math.ceil(w * 1.5);
			const ch = Math.min(w, h) * 0.11;
			const th = Math.ceil(ch + 6);
			city.canvas.width = tw * dpr;
			city.canvas.height = th * dpr;
			city.height = th;
			city.lights = [];
			const b = city.canvas.getContext('2d')!;
			b.setTransform(dpr, 0, 0, dpr, 0, 0);
			let x = tw * 0.08;
			const end = tw * 0.3;
			const unit = Math.max(6, Math.min(w, h) * 0.012);
			while (x < end) {
				const bw = unit * (1 + Math.floor(Math.random() * 3));
				const centre = 1 - Math.abs((x - (tw * 0.08 + end) / 2) / ((end - tw * 0.08) / 2));
				const bh = ch * (0.2 + 0.8 * centre * (0.5 + Math.random() * 0.5));
				const y = th - bh;
				b.fillStyle = '#1a0a36';
				b.fillRect(x, y, bw, bh);
				b.strokeStyle = 'rgba(89,193,254,0.5)';
				b.lineWidth = 1;
				b.strokeRect(x + 0.5, y + 0.5, bw - 1, bh);
				if (bh > ch * 0.75 && Math.random() < 0.6) {
					b.beginPath();
					b.moveTo(x + bw / 2, y);
					b.lineTo(x + bw / 2, y - unit * 1.2);
					b.stroke();
					b.fillStyle = '#ff61af';
					b.fillRect(x + bw / 2 - 1, y - unit * 1.2 - 1, 2, 2);
				}
				for (let wy = y + 3; wy < th - 3; wy += 4) {
					for (let wx = x + 2; wx < x + bw - 2; wx += 3) {
						if (Math.random() < 0.18) {
							const flicky = Math.random() < 0.25;
							city.lights.push({
								x: wx,
								y: wy,
								blue: Math.random() < 0.3,
								phase: Math.random() * Math.PI * 2,
								speed: flicky ? 1.5 + Math.random() * 3 : 0.1 + Math.random() * 0.4,
								cut: flicky ? 0.2 : 0.75
							});
						}
					}
				}
				x += bw + (Math.random() < 0.3 ? unit * 0.5 : 0);
			}
		}

		/** City windows, drawn live so each one can switch on and off on its own. */
		function drawCityLights(shift: number, hy: number) {
			const tw = Math.ceil(w * 1.5);
			const t = performance.now() / 1000;
			const top = hy - city.height + 1;
			const x0 = (((shift * city.rate - w * 0.25) % tw) + tw) % tw - tw;
			for (const blue of [false, true]) {
				ctx.beginPath();
				for (let ox = x0; ox < w; ox += tw) {
					for (const l of city.lights) {
						if (l.blue !== blue) continue;
						const lx = ox + l.x;
						if (lx < 0 || lx > w) continue;
						if (Math.sin(t * l.speed + l.phase) < -l.cut) continue;
						ctx.rect(lx, top + l.y, 1, 1);
					}
				}
				ctx.fillStyle = blue ? 'rgba(89,193,254,0.9)' : 'rgba(255,211,109,0.9)';
				ctx.fill();
			}
		}

		function drawRange(range: { canvas: HTMLCanvasElement; rate: number }, shift: number, hy: number) {
			const c = range.canvas;
			const tw = Math.ceil(w * 1.5);
			const th = c.height / (c.width / tw);
			let x = (((shift * range.rate - w * 0.25) % tw) + tw) % tw - tw;
			for (; x < w; x += tw) ctx.drawImage(c, x, hy - th + 1, tw, th);
		}

		function paintBackdrop(dpr: number) {
			bg.width = w * dpr;
			bg.height = h * dpr;
			const b = bg.getContext('2d')!;
			b.setTransform(dpr, 0, 0, dpr, 0, 0);
			const cx = w / 2;
			const hy = h * horizon;
			const r = Math.min(w, h) * 0.12;
			const sy = hy - r * 0.35;

			const glow = b.createRadialGradient(cx, sy, r * 0.9, cx, sy, r * 3.2);
			glow.addColorStop(0, 'rgba(255,90,160,0.85)');
			glow.addColorStop(0.15, 'rgba(255,60,170,0.55)');
			glow.addColorStop(0.45, 'rgba(200,40,200,0.22)');
			glow.addColorStop(1, 'rgba(120,20,200,0)');
			b.fillStyle = glow;
			b.fillRect(0, 0, w, hy);

			for (let i = 0; i < 140; i++) {
				const x = Math.random() * w;
				const y = Math.random() * hy * 0.9;
				const a = (1 - y / hy) * (0.3 + Math.random() * 0.7);
				const size = Math.random() < 0.1 ? 2 : 1;
				b.fillStyle = Math.random() < 0.2 ? `rgba(255,150,220,${a})` : `rgba(200,230,255,${a})`;
				b.fillRect(x, y, size, size);
			}

			b.save();
			b.beginPath();
			b.rect(0, 0, w, hy);
			b.clip();
			b.beginPath();
			b.arc(cx, sy, r, 0, Math.PI * 2);
			const sun = b.createLinearGradient(0, sy - r, 0, sy + r);
			sun.addColorStop(0, '#ffe66d');
			sun.addColorStop(0.45, '#ff8a3d');
			sun.addColorStop(0.75, '#ff2f92');
			sun.addColorStop(1, '#a31dc2');
			b.fillStyle = sun;
			b.shadowColor = '#ff3fa4';
			b.shadowBlur = r * 0.6;
			b.fill();
			b.shadowBlur = r * 0.25;
			b.shadowColor = '#ffd36d';
			b.fill();
			b.shadowBlur = 0;
			b.globalCompositeOperation = 'destination-out';
			for (let i = 0; i < 8; i++) {
				const k = i / 8;
				const y = sy - r * 0.05 + k * r * 1.1;
				b.fillRect(cx - r, y, r * 2, 1 + k * r * 0.09);
			}
			b.restore();

			for (const range of ranges) paintRange(range, dpr);
			paintCity(dpr);
		}

		const U = 48;

		function makeSprite(
			wu: number,
			hu: number,
			paint: (c: CanvasRenderingContext2D) => void,
			u = U
		) {
			const c = document.createElement('canvas');
			c.width = Math.ceil(wu * u);
			c.height = Math.ceil(hu * u);
			const g = c.getContext('2d')!;
			g.setTransform(u, 0, 0, -u, (wu / 2) * u, (hu - 0.2) * u);
			g.lineJoin = 'round';
			paint(g);
			return c;
		}

		function treeSprite(side: number) {
			return makeSprite(2.2, 3.9, (g) => {
				g.fillStyle = '#1a0830';
				g.fillRect(-0.12, 0, 0.24, 0.6);
				for (const t of [
					{ y0: 0.5, y1: 2.0, r: 1.0 },
					{ y0: 1.3, y1: 2.8, r: 0.8 },
					{ y0: 2.1, y1: 3.6, r: 0.55 }
				]) {
					const bm = 0.15 * t.r * side;
					const bmy = t.y0 - (t.y1 - t.y0) * 0.08;
					g.fillStyle = '#3b1468';
					g.beginPath();
					g.moveTo(0, t.y1);
					g.lineTo(-t.r, t.y0);
					g.lineTo(bm, bmy);
					g.fill();
					g.fillStyle = '#16063a';
					g.beginPath();
					g.moveTo(0, t.y1);
					g.lineTo(bm, bmy);
					g.lineTo(t.r, t.y0);
					g.fill();
					g.strokeStyle = '#ff61af';
					g.lineWidth = 1.5 / U;
					g.beginPath();
					g.moveTo(-t.r, t.y0);
					g.lineTo(0, t.y1);
					g.lineTo(t.r, t.y0);
					g.stroke();
				}
			});
		}

		function pyramidSprite(side: number) {
			return makeSprite(2.2, 1.7, (g) => {
				const apex = [0, 1.3];
				const left = [-1, 0.05];
				const right = [1, 0.05];
				const front = [0.25 * side, -0.15];
				g.fillStyle = '#0e3a5c';
				g.beginPath();
				g.moveTo(apex[0], apex[1]);
				g.lineTo(left[0], left[1]);
				g.lineTo(front[0], front[1]);
				g.fill();
				g.fillStyle = '#071a33';
				g.beginPath();
				g.moveTo(apex[0], apex[1]);
				g.lineTo(front[0], front[1]);
				g.lineTo(right[0], right[1]);
				g.fill();
				g.strokeStyle = '#59c1fe';
				g.lineWidth = 1.5 / U;
				g.beginPath();
				g.moveTo(left[0], left[1]);
				g.lineTo(apex[0], apex[1]);
				g.lineTo(right[0], right[1]);
				g.moveTo(apex[0], apex[1]);
				g.lineTo(front[0], front[1]);
				g.moveTo(left[0], left[1]);
				g.lineTo(front[0], front[1]);
				g.lineTo(right[0], right[1]);
				g.stroke();
			});
		}

		function rockSprite(side: number) {
			return makeSprite(2.4, 1.6, (g) => {
				const pts = [
					[-1.1, 0],
					[-0.95, 0.65],
					[-0.35, 1.2],
					[0.35, 1.1],
					[0.95, 0.6],
					[1.1, 0]
				].map(([x, y]) => [x * side, y]);
				const core = [0.1 * side, 0.55];
				const shades = ['#3a1a66', '#2b1450', '#1d0c3a', '#160830', '#241046'];
				for (let i = 0; i < pts.length - 1; i++) {
					g.fillStyle = shades[i % shades.length];
					g.beginPath();
					g.moveTo(core[0], core[1]);
					g.lineTo(pts[i][0], pts[i][1]);
					g.lineTo(pts[i + 1][0], pts[i + 1][1]);
					g.fill();
				}
				g.strokeStyle = 'rgba(89,193,254,0.55)';
				g.lineWidth = 1.2 / U;
				g.beginPath();
				g.moveTo(pts[0][0], pts[0][1]);
				for (const pt of pts) g.lineTo(pt[0], pt[1]);
				for (let i = 1; i < pts.length - 1; i++) {
					g.moveTo(core[0], core[1]);
					g.lineTo(pts[i][0], pts[i][1]);
				}
				g.stroke();
			});
		}

		function crystalSprite(side: number) {
			return makeSprite(1.8, 2.8, (g) => {
				const shards = [
					{ x: -0.42, tilt: -0.3, w: 0.2, h: 1.4 },
					{ x: 0.48, tilt: 0.35, w: 0.17, h: 1.1 },
					{ x: 0, tilt: 0.05, w: 0.28, h: 2.3 }
				];
				g.shadowColor = '#a46bff';
				g.shadowBlur = 10;
				for (const sh of shards) {
					g.save();
					g.translate(sh.x * side, 0);
					g.rotate(-sh.tilt * side);
					const top = sh.h;
					const shoulder = sh.h * 0.78;
					g.fillStyle = '#8a5cff';
					g.beginPath();
					g.moveTo(0, top);
					g.lineTo(-sh.w, shoulder);
					g.lineTo(-sh.w, 0);
					g.lineTo(0, 0);
					g.fill();
					g.fillStyle = '#3d1a90';
					g.beginPath();
					g.moveTo(0, top);
					g.lineTo(sh.w, shoulder);
					g.lineTo(sh.w, 0);
					g.lineTo(0, 0);
					g.fill();
					g.strokeStyle = '#b9ecff';
					g.lineWidth = 1.2 / U;
					g.beginPath();
					g.moveTo(-sh.w, 0);
					g.lineTo(-sh.w, shoulder);
					g.lineTo(0, top);
					g.lineTo(sh.w, shoulder);
					g.lineTo(sh.w, 0);
					g.moveTo(0, top);
					g.lineTo(0, 0);
					g.stroke();
					g.restore();
				}
			});
		}

		function drawPole(t: Tree, X: (x: number, z: number) => number, py: (y: number, z: number) => number, f: number, a: number) {
			const sx = X(t.x, t.z);
			const scale = f / t.z;
			const top = py(5, t.z);
			const base = py(0, t.z);
			const armY = py(4.6, t.z);
			ctx.globalAlpha = a;
			ctx.fillStyle = '#1a0a2a';
			const pw = Math.max(1, 0.14 * scale);
			ctx.fillRect(sx - pw / 2, top, pw, base - top);
			ctx.fillRect(sx - 0.8 * scale, armY - Math.max(1, 0.08 * scale), 1.6 * scale, Math.max(1, 0.12 * scale));
			ctx.strokeStyle = 'rgba(255,97,175,0.55)';
			ctx.lineWidth = 1;
			ctx.beginPath();
			const zNear = t.z - POLE_GAP;
			const steps = 10;
			for (const dx of [-0.7, 0.7]) {
				let started = false;
				for (let i = 0; i <= steps; i++) {
					const u = i / steps;
					const z = Math.max(zNear + u * POLE_GAP, 1.2);
					if (zNear + u * POLE_GAP < 1.2 && i < steps && zNear + ((i + 1) / steps) * POLE_GAP < 1.2) continue;
					const sag = 4.6 - 0.7 * 4 * u * (1 - u);
					const wx = X(t.x + dx, z);
					const wy = py(sag, z);
					if (!started) {
						ctx.moveTo(wx, wy);
						started = true;
					} else ctx.lineTo(wx, wy);
				}
			}
			ctx.stroke();
		}

		function drawCar(t: Tree, X: (x: number, z: number) => number, py: (y: number, z: number) => number, f: number, a: number) {
			const z = t.z;
			const pt = (x: number, y: number) => [X(t.x + x, z), py(y, z)] as const;
			const poly = (pts: (readonly [number, number])[]) => {
				ctx.beginPath();
				ctx.moveTo(pts[0][0], pts[0][1]);
				for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
				ctx.closePath();
			};
			ctx.globalAlpha = a;
			ctx.fillStyle = '#1a0830';
			poly([pt(-0.95, 0.15), pt(-1, 0.65), pt(1, 0.65), pt(0.95, 0.15)]);
			ctx.fill();
			ctx.fillStyle = '#26104a';
			poly([pt(-0.7, 0.65), pt(-0.5, 1.1), pt(0.5, 1.1), pt(0.7, 0.65)]);
			ctx.fill();
			ctx.strokeStyle = 'rgba(89,193,254,0.7)';
			ctx.lineWidth = 1;
			ctx.stroke();
			ctx.fillStyle = '#0a0214';
			ctx.fillRect(...pt(-0.9, 0.15), 0.25 * (f / z), 0.15 * (f / z));
			ctx.fillRect(...pt(0.65, 0.15), 0.25 * (f / z), 0.15 * (f / z));
			const glow = Math.min(1, a * 2.5);
			const r = Math.max(1.5, 0.16 * (f / z));
			for (const dx of [-0.62, 0.62]) {
				const [hx, hy2] = pt(dx, 0.45);
				ctx.globalAlpha = glow * 0.3;
				ctx.fillStyle = '#fff4d6';
				ctx.beginPath();
				ctx.arc(hx, hy2, r * 1.8, 0, Math.PI * 2);
				ctx.fill();
				ctx.globalAlpha = glow;
				ctx.beginPath();
				ctx.arc(hx, hy2, r, 0, Math.PI * 2);
				ctx.fill();
			}
		}

		let carTimer = 8 + Math.random() * 10;

		const STUD_GAP = 12;
		const SIGN_U = 160;
		const LIMITS = [55, 65, 70, 88, 120];
		const signSprites = new Map<number, HTMLCanvasElement>();

		function signSprite(limit: number) {
			let c = signSprites.get(limit);
			if (c) return c;
			c = makeSprite(
				1.6,
				3.2,
				(g) => {
					g.fillStyle = '#14041e';
					g.fillRect(-0.05, 0, 0.1, 1.7);
					g.strokeStyle = 'rgba(255,97,175,0.6)';
					g.lineWidth = 2 / SIGN_U;
					g.strokeRect(-0.05, 0, 0.1, 1.7);

					const bw = 1.0;
					const bh = 1.25;
					const by = 1.6;
					if (!limit) {
						g.fillStyle = '#2a1846';
						g.fillRect(-bw / 2, by, bw, bh);
						g.strokeStyle = 'rgba(255,97,175,0.45)';
						g.lineWidth = 3 / SIGN_U;
						g.strokeRect(-bw / 2, by, bw, bh);
						g.fillStyle = '#14041e';
						g.fillRect(-0.05, by, 0.1, bh);
						return;
					}
					g.shadowColor = '#fe05e1';
					g.shadowBlur = 24;
					g.fillStyle = 'rgba(20,4,30,0.92)';
					g.fillRect(-bw / 2, by, bw, bh);
					g.strokeStyle = '#ff61af';
					g.lineWidth = 6 / SIGN_U;
					g.strokeRect(-bw / 2, by, bw, bh);
					g.shadowBlur = 0;
					g.strokeStyle = 'rgba(255,200,235,0.9)';
					g.lineWidth = 1.5 / SIGN_U;
					g.strokeRect(-bw / 2 + 0.06, by + 0.06, bw - 0.12, bh - 0.12);

					g.save();
					g.scale(1 / SIGN_U, -1 / SIGN_U);
					g.textAlign = 'center';
					g.textBaseline = 'middle';
					g.shadowColor = '#fe05e1';
					g.shadowBlur = 12;
					g.fillStyle = '#ffd6ef';
					g.font = `bold ${0.17 * SIGN_U}px "Exo", sans-serif`;
					g.fillText('SPEED', 0, -(by + bh - 0.22) * SIGN_U);
					g.fillText('LIMIT', 0, -(by + bh - 0.42) * SIGN_U);
					g.fillStyle = '#ff61af';
					g.font = `900 ${0.5 * SIGN_U}px "Exo", sans-serif`;
					g.fillText(String(limit), 0, -(by + 0.38) * SIGN_U);
					g.restore();
				},
				SIGN_U
			);
			signSprites.set(limit, c);
			return c;
		}

		let signTimer = 5 + Math.random() * 6;
		let signBackTimer = 15 + Math.random() * 25;

		const sprites = {
			tree: { [-1]: treeSprite(1), [1]: treeSprite(-1), w: 2.2, h: 3.9, base: 0.2 },
			pyramid: { [-1]: pyramidSprite(1), [1]: pyramidSprite(-1), w: 2.2 * 2.2, h: 1.7 * 2.2, base: 0.2 * 2.2 },
			sign: { w: 1.6, h: 3.2, base: 0.2 },
			rock: { [-1]: rockSprite(1), [1]: rockSprite(-1), w: 2.4, h: 1.6, base: 0.2 },
			crystal: { [-1]: crystalSprite(1), [1]: crystalSprite(-1), w: 1.8, h: 2.8, base: 0.2 }
		};

		type Segment = { start: number; len: number; curve: number };
		const segments: Segment[] = [];
		let lastWasStraight = true;

		function addSegment() {
			const prev = segments[segments.length - 1];
			const start = prev ? prev.start + prev.len : 0;
			const straight = !lastWasStraight && Math.random() < 0.6;
			lastWasStraight = straight;
			segments.push(
				straight
					? { start, len: 80 + Math.random() * 160, curve: 0 }
					: {
							start,
							len: 60 + Math.random() * 120,
							curve: (Math.random() < 0.5 ? -1 : 1) * (0.004 + Math.random() * 0.01)
						}
			);
		}

		/** Track curvature at distance s; curves ease in and out so straights join smoothly. */
		function curvature(s: number) {
			while (!segments.length || segments[segments.length - 1].start + segments[segments.length - 1].len < s) addSegment();
			while (segments.length > 1 && segments[0].start + segments[0].len < travel - 1) segments.shift();
			for (const seg of segments) {
				if (s < seg.start + seg.len) {
					if (!seg.curve) return 0;
					const t = Math.sin((Math.PI * (s - seg.start)) / seg.len);
					return seg.curve * t * t;
				}
			}
			return 0;
		}

		const STEPS = 64;
		const bendGrid = new Float64Array(STEPS + 1);

		function updateBend() {
			const dz = (FAR + 10) / STEPS;
			let slope = 0;
			let x = 0;
			bendGrid[0] = 0;
			for (let i = 1; i <= STEPS; i++) {
				const k = curvature(travel + (i - 0.5) * dz);
				x += slope * dz + 0.5 * k * dz * dz;
				slope += k * dz;
				bendGrid[i] = x;
			}
		}

		/** Sideways offset of the road at distance z ahead, relative to the car's heading. */
		function bend(z: number) {
			const f = (Math.max(0, z) / (FAR + 10)) * STEPS;
			const i = Math.min(STEPS - 1, Math.floor(f));
			const t = Math.min(1, f - i);
			return bendGrid[i] + (bendGrid[i + 1] - bendGrid[i]) * t;
		}
		const SAMPLES = Array.from({ length: 28 }, (_, i) => NEAR * (FAR / NEAR) ** (i / 27));
		const bendSamples = new Float64Array(SAMPLES.length);

		let quality = 1;
		let slowFrames = 0;
		const bandBuf: number[][] = Array.from({ length: 6 }, () => []);

		function resize() {
			if (anchor) {
				const a = anchor.getBoundingClientRect();
				const c = canvas.getBoundingClientRect();
				if (c.height) horizon = Math.min(0.8, Math.max(0.2, (a.top + a.height / 2 - c.top) / c.height));
			}
			const dpr = Math.min(devicePixelRatio || 1, 1.5) * quality;
			w = canvas.clientWidth;
			h = canvas.clientHeight;
			canvas.width = w * dpr;
			canvas.height = h * dpr;
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			paintBackdrop(dpr);
			const hy = h * horizon;
			groundFill = ctx.createLinearGradient(0, hy, 0, h);
			groundFill.addColorStop(0, 'rgba(32,32,118,0)');
			groundFill.addColorStop(0.3, 'rgba(24,10,60,0.85)');
			groundFill.addColorStop(1, 'rgba(14,4,36,1)');
			const fogTop = hy - h * 0.015;
			const fogBottom = hy + h * 0.14;
			fogFill = ctx.createLinearGradient(0, fogTop, 0, fogBottom);
			fogFill.addColorStop(0, 'rgba(118,0,191,0)');
			fogFill.addColorStop(0.12, 'rgba(130,20,200,0.9)');
			fogFill.addColorStop(0.35, 'rgba(110,20,190,0.6)');
			fogFill.addColorStop(1, 'rgba(80,10,160,0)');
			const nearY = hy + (CAM_H * Math.max(w, h) * 0.9) / NEAR;
			const fadeUp = (c: string, a = 1) => {
				const grad = ctx.createLinearGradient(0, nearY, 0, hy);
				grad.addColorStop(0, `rgba(${c},${a})`);
				grad.addColorStop(1, `rgba(${c},0)`);
				return grad;
			};
			fades = {
				gridGlow: fadeUp('46,38,255', 0.35),
				grid: fadeUp('125,65,230'),
				edgeGlow: fadeUp('254,5,225', 0.35),
				edge: fadeUp('255,97,175')
			};
		}

		function draw() {
			const f = Math.max(w, h) * 0.9;
			const cx = w / 2;
			const hy = h * horizon;
			const px = (x: number, z: number) => cx + (x * f) / z;
			const py = (y: number, z: number) => hy + ((CAM_H - y) * f) / z;
			const fade = (z: number) => Math.max(0, 1 - z / FAR) ** 1.4;
			updateBend();
			const X = (x: number, z: number) => px(x + bend(z), z);
			const bs = bendSamples;
			for (let i = 0; i < SAMPLES.length; i++) bs[i] = bend(SAMPLES[i]);
			const trace = (x: number) => {
				for (let i = 0; i < SAMPLES.length; i++) {
					const z = SAMPLES[i];
					if (i === 0) ctx.moveTo(px(x + bs[i], z), py(0, z));
					else ctx.lineTo(px(x + bs[i], z), py(0, z));
				}
			};

			ctx.globalAlpha = 1;
			ctx.clearRect(0, 0, w, h);
			const shift = -yaw * f;
			const skyShift = -skyYaw * f;
			ctx.drawImage(bg, skyShift * SKY_RATE, 0, w, h);
			if (meteor) {
				const mx = meteor.x * w;
				const my = meteor.y * hy;
				ctx.strokeStyle = `rgba(255,220,240,${meteor.life})`;
				ctx.lineWidth = 2;
				ctx.beginPath();
				ctx.moveTo(mx, my);
				ctx.lineTo(mx - 120, my - 50);
				ctx.stroke();
			}
			if (flocks.length) {
				const t = performance.now() / 1000;
				ctx.strokeStyle = 'rgba(235,205,255,0.75)';
				ctx.lineWidth = 1.4;
				ctx.lineCap = 'round';
				ctx.beginPath();
				for (const flock of flocks) {
					const fx = flock.x * w + skyShift * 0.55;
					const fy = flock.y * hy;
					for (const b of flock.birds) {
						const bx = fx + b.dx;
						const by = fy + b.dy + Math.sin(t * 0.8 + b.phase) * 2;
						const flap = Math.sin(t * 5 + b.phase);
						const s = 5 * b.size;
						const tip = by - flap * s * 0.7;
						ctx.moveTo(bx - s, tip);
						ctx.quadraticCurveTo(bx - s * 0.4, by - s * 0.5 - flap * s * 0.2, bx, by);
						ctx.quadraticCurveTo(bx + s * 0.4, by - s * 0.5 - flap * s * 0.2, bx + s, tip);
					}
				}
				ctx.stroke();
			}
			drawShapes(skyShift, hy);
			drawRange(ranges[0], shift, hy);
			drawRange(city, shift, hy);
			drawCityLights(shift, hy);
			drawRange(ranges[1], shift, hy);
			ctx.fillStyle = groundFill!;
			ctx.fillRect(0, hy, w, h - hy);

			ctx.fillStyle = 'rgba(8,2,20,0.85)';
			ctx.beginPath();
			trace(-ROAD_W);
			for (let i = SAMPLES.length - 1; i >= 0; i--) ctx.lineTo(px(ROAD_W + bs[i], SAMPLES[i]), py(0, SAMPLES[i]));
			ctx.fill();

			const off = travel % CELL;
			const BANDS = bandBuf.length;
			for (const list of bandBuf) list.length = 0;
			for (let z = CELL - off; z < FAR; z += CELL) {
				if (z < NEAR) continue;
				const b = Math.min(BANDS - 1, Math.floor((1 - fade(z)) * BANDS));
				bandBuf[b].push(py(0, z), (ROAD_W * f) / z, cx + (bend(z) * f) / z);
			}
			for (let b = 0; b < BANDS; b++) {
				const list = bandBuf[b];
				if (!list.length) continue;
				const alpha = 1 - (b + 0.5) / BANDS;
				ctx.beginPath();
				for (let i = 0; i < list.length; i += 3) {
					const y = list[i];
					const half = list[i + 1];
					const mid = list[i + 2];
					ctx.moveTo(0, y);
					ctx.lineTo(mid - half, y);
					ctx.moveTo(mid + half, y);
					ctx.lineTo(w, y);
				}
				ctx.strokeStyle = `rgba(46,38,255,${alpha * 0.35})`;
				ctx.lineWidth = 5;
				ctx.stroke();
				ctx.strokeStyle = `rgba(125,65,230,${alpha})`;
				ctx.lineWidth = 1.5;
				ctx.stroke();
			}

			const span = Math.ceil(((w / 2) * FAR) / f / CELL + Math.abs(bend(FAR)) / CELL) + 1;
			ctx.beginPath();
			for (let i = -span; i <= span; i++) {
				const x = i * CELL;
				if (Math.abs(x) < ROAD_W) continue;
				const farX = px(x + bs[bs.length - 1], FAR);
				const nearX = px(x + bs[0], NEAR);
				if ((farX < -10 && nearX < -10) || (farX > w + 10 && nearX > w + 10)) continue;
				trace(x);
			}
			ctx.strokeStyle = fades!.gridGlow;
			ctx.lineWidth = 5;
			ctx.stroke();
			ctx.strokeStyle = fades!.grid;
			ctx.lineWidth = 1.5;
			ctx.stroke();

			ctx.beginPath();
			trace(-ROAD_W);
			trace(ROAD_W);
			ctx.strokeStyle = fades!.edgeGlow;
			ctx.lineWidth = 9;
			ctx.stroke();
			ctx.strokeStyle = fades!.edge;
			ctx.lineWidth = 3;
			ctx.stroke();

			const dash = 4;
			const dOff = travel % (dash * 2);
			const hw = 0.12;
			ctx.fillStyle = 'rgb(89,193,254)';
			for (let z = dash * 2 - dOff; z < FAR; z += dash * 2) {
				const z1 = Math.max(z, NEAR);
				const z2 = z + dash;
				if (z2 < NEAR) continue;
				ctx.globalAlpha = fade(z1);
				ctx.beginPath();
				ctx.moveTo(X(-hw, z1), py(0, z1));
				ctx.lineTo(X(-hw, z2), py(0, z2));
				ctx.lineTo(X(hw, z2), py(0, z2));
				ctx.lineTo(X(hw, z1), py(0, z1));
				ctx.fill();
			}

			ctx.globalAlpha = 1;
			ctx.fillStyle = fogFill!;
			ctx.fillRect(0, hy - h * 0.015, w, h * 0.155);

			const studOff = travel % STUD_GAP;
			for (let z = FAR - studOff; z > NEAR; z -= STUD_GAP) {
				const a = fade(z);
				if (a < 0.03) continue;
				const scale = f / z;
				const r = Math.max(0.6, 0.045 * scale);
				const y = py(0, z);
				for (const side of [-1, 1]) {
					const sx = X(side * (ROAD_W - 0.3), z);
					if (sx < -10 || sx > w + 10) continue;
					ctx.fillStyle = side < 0 ? '#59c1fe' : '#ff61af';
					ctx.globalAlpha = a * 0.3;
					ctx.beginPath();
					ctx.ellipse(sx, y, r * 3, r * 1.4, 0, 0, Math.PI * 2);
					ctx.fill();
					ctx.globalAlpha = a;
					ctx.fillStyle = side < 0 ? '#d4f1ff' : '#ffd3ea';
					ctx.fillRect(sx - r, y - r * 0.5, r * 2, r);
				}
			}

			for (let i = 1; i < trees.length; i++) {
				const t = trees[i];
				let j = i - 1;
				while (j >= 0 && trees[j].z < t.z) {
					trees[j + 1] = trees[j];
					j--;
				}
				trees[j + 1] = t;
			}
			for (const t of trees) {
				if (t.z < NEAR + 0.4) continue;
				if (t.kind === 'pole' || t.kind === 'car') {
					const a = fade(t.z);
					if (a < 0.01) continue;
					if (t.kind === 'pole') drawPole(t, X, py, f, a);
					else drawCar(t, X, py, f, a);
					continue;
				}
				const sp = sprites[t.kind];
				const scale = (t.s * f) / t.z;
				const sw = sp.w * scale;
				if (sw < 0.5) continue;
				const alpha = fade(t.z);
				if (alpha < 0.01) continue;
				const sx = X(t.x, t.z) - sw / 2;
				if (sx > w || sx + sw < 0) continue;
				ctx.globalAlpha = alpha;
				ctx.drawImage(
					t.kind === 'sign' ? signSprite(t.limit!) : (sprites[t.kind] as Record<number, HTMLCanvasElement>)[t.x < 0 ? -1 : 1],
					sx,
					py(0, t.z) - (sp.h - sp.base) * scale,
					sw,
					sp.h * scale
				);
			}
			ctx.globalAlpha = 1;
		}

		function frame(now: number) {
			const dt = Math.min((now - last) / 1000, 0.1);
			last = now;
			const turn = curvature(travel) * dt * SPEED;
			yaw += turn;
			skyYaw += turn - skyYaw * Math.min(1, dt * 0.12);
			travel += dt * SPEED;
			if (meteor) {
				meteor.x += dt * 0.5;
				meteor.y += dt * 0.35;
				meteor.life -= dt * 1.2;
				if (meteor.life <= 0) meteor = null;
			} else if (Math.random() < dt * 0.25) {
				meteor = { x: 0.1 + Math.random() * 0.6, y: Math.random() * 0.4, life: 1 };
			}
			flockTimer -= dt;
			if (flockTimer <= 0 && flocks.length < 2) {
				flocks.push(spawnFlock());
				flockTimer = 8 + Math.random() * 10;
			}
			for (let i = flocks.length - 1; i >= 0; i--) {
				flocks[i].x += flocks[i].vx * dt;
				if (flocks[i].x < -0.25 || flocks[i].x > 1.25) flocks.splice(i, 1);
			}
			signTimer -= dt;
			if (signTimer <= 0) {
				trees.push({
					x: ROAD_W + 1.2,
					z: FAR + 5,
					s: 0.7,
					kind: 'sign',
					limit: LIMITS[Math.floor(Math.random() * LIMITS.length)],
					once: true
				});
				signTimer = 25 + Math.random() * 30;
			}
			signBackTimer -= dt;
			if (signBackTimer <= 0) {
				trees.push({ x: -(ROAD_W + 1.2), z: FAR + 5, s: 0.7, kind: 'sign', limit: 0, once: true });
				signBackTimer = 25 + Math.random() * 30;
			}
			carTimer -= dt;
			if (carTimer <= 0) {
				trees.push({ x: -ROAD_W / 2, z: FAR + 5, s: 1, kind: 'car', once: true, vz: 12 });
				carTimer = 12 + Math.random() * 20;
			}
			for (let i = trees.length - 1; i >= 0; i--) {
				const t = trees[i];
				t.z -= dt * (SPEED + (t.vz ?? 0));
				if (t.z >= NEAR) continue;
				if (t.once) trees.splice(i, 1);
				else t.z += t.loop ?? FAR + TREE_GAP;
			}
			draw();
			slowFrames = dt > 0.024 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
			if (slowFrames > 45 && quality > 0.6) {
				quality -= 0.2;
				slowFrames = 0;
				resize();
			}
			raf = requestAnimationFrame(frame);
		}

		resize();
		const ro = new ResizeObserver(() => {
			resize();
			if (reduced) draw();
		});
		ro.observe(canvas);
		if (canvas.parentElement) ro.observe(canvas.parentElement);
		if (anchor) ro.observe(anchor);
		document.fonts?.ready.then(() => {
			resize();
			if (reduced) draw();
		});
		if (reduced) draw();
		else raf = requestAnimationFrame(frame);

		return () => {
			cancelAnimationFrame(raf);
			ro.disconnect();
		};
	});
</script>

<canvas bind:this={canvas} class="pointer-events-none absolute inset-0 -z-10 h-full w-full"></canvas>
