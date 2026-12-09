<script lang="ts">
	type Vec = [number, number, number];

	const HULL: Record<string, Vec> = {
		nose: [0, 0, 3.2],
		canopyFront: [0, 0.5, 0.9],
		spineFront: [0, 0.6, 0.1],
		spineRear: [0, 0.65, -1.9],
		keelFront: [0, -0.5, -0.2],
		keelRear: [0, -0.5, -1.9],
		shoulderTop: [0.6, 0.35, 1.2],
		shoulderLow: [0.6, -0.3, 1.2],
		canopySide: [0.3, 0.45, 0.45],
		wingRoot: [1.1, 0, 0.4],
		wingTip: [2.4, -0.05, -1.4],
		wingRear: [1.5, 0, -1.9],
		rearTop: [0.8, 0.5, -1.9],
		rearLow: [0.8, -0.4, -1.9],
		finBase: [0.8, 0.5, -1.2],
		finTip: [0.95, 1.05, -2.05],
		engineA: [0.25, 0.3, -1.95],
		engineB: [0.65, 0.3, -1.95],
		engineC: [0.65, -0.25, -1.95],
		engineD: [0.25, -0.25, -1.95]
	};

	const HULL_EDGES: [string, string][] = [
		['nose', 'shoulderTop'], ['nose', 'shoulderLow'], ['shoulderTop', 'shoulderLow'],
		['shoulderTop', 'wingRoot'], ['shoulderLow', 'wingRoot'], ['wingRoot', 'wingTip'],
		['wingTip', 'wingRear'], ['wingRear', 'rearTop'], ['wingRear', 'rearLow'],
		['shoulderTop', 'rearTop'], ['shoulderLow', 'rearLow'], ['rearTop', 'rearLow'],
		['shoulderTop', 'spineFront'], ['spineFront', 'spineRear'], ['spineRear', 'rearTop'],
		['shoulderLow', 'keelFront'], ['keelFront', 'keelRear'], ['keelRear', 'rearLow'],
		['nose', 'canopyFront'], ['canopyFront', 'canopySide'], ['canopySide', 'spineFront'],
		['finBase', 'finTip'], ['finTip', 'rearTop'],
		['engineA', 'engineB'], ['engineB', 'engineC'], ['engineC', 'engineD'], ['engineD', 'engineA']
	];

	/** Mirrors every off-centre point and edge across x = 0 so the ship is symmetrical. */
	function buildModel() {
		const vertices: Vec[] = [];
		const index = new Map<string, number>();
		for (const [name, [x, y, z]] of Object.entries(HULL)) {
			index.set(name, vertices.push([x, y, z]) - 1);
			if (x !== 0) index.set(`${name}~`, vertices.push([-x, y, z]) - 1);
		}
		const mirror = (name: string) => (index.has(`${name}~`) ? `${name}~` : name);
		const edges = new Set<string>();
		for (const [a, b] of HULL_EDGES) {
			for (const [p, q] of [[a, b], [mirror(a), mirror(b)]]) {
				const i = index.get(p)!;
				const j = index.get(q)!;
				edges.add(i < j ? `${i},${j}` : `${j},${i}`);
			}
		}
		return { vertices, edges: [...edges].map((e) => e.split(',').map(Number) as [number, number]) };
	}

	const { vertices: VERTICES, edges: EDGES } = buildModel();

	let canvas: HTMLCanvasElement | undefined = $state();

	$effect(() => {
		if (!canvas) return;
		const el = canvas;
		const ctx = el.getContext('2d')!;
		const color = getComputedStyle(el).getPropertyValue('--ed-accent').trim() || '#66ccff';
		const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

		let width = 0;
		let height = 0;
		let visible = true;
		let raf = 0;
		let last = 0;
		let yaw = 0.6;

		function resize() {
			const dpr = window.devicePixelRatio || 1;
			width = el.clientWidth;
			height = el.clientHeight;
			el.width = width * dpr;
			el.height = height * dpr;
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			draw();
		}

		function draw() {
			ctx.clearRect(0, 0, width, height);
			if (!width || !height) return;

			const pitch = -0.35;
			const roll = Math.sin(yaw * 0.7) * 0.08;
			const [cy, sy] = [Math.cos(yaw), Math.sin(yaw)];
			const [cp, sp] = [Math.cos(pitch), Math.sin(pitch)];
			const [cr, sr] = [Math.cos(roll), Math.sin(roll)];
			const scale = Math.min(width * 0.13, height * 0.2);
			const camera = 9;

			const points = VERTICES.map(([x, y, z]) => {
				let x1 = x * cy + z * sy;
				let z1 = -x * sy + z * cy;
				const y1 = y * cp - z1 * sp;
				z1 = y * sp + z1 * cp;
				const x2 = x1 * cr - y1 * sr;
				const y2 = x1 * sr + y1 * cr;
				x1 = x2;
				const f = camera / (camera - z1);
				return { x: width / 2 + x1 * scale * f, y: height / 2 - y2 * scale * f, z: z1 };
			});

			ctx.lineCap = 'round';
			ctx.strokeStyle = color;
			ctx.shadowColor = color;
			ctx.globalCompositeOperation = 'lighter';
			for (const [lineWidth, blur, strength] of [[4, 22, 0.35], [1.3, 7, 1]]) {
				ctx.lineWidth = lineWidth;
				ctx.shadowBlur = blur;
				for (const [a, b] of EDGES) {
					const pa = points[a];
					const pb = points[b];
					const depth = Math.max(0, Math.min(1, ((pa.z + pb.z) / 2 + 3) / 6));
					ctx.globalAlpha = (0.3 + depth * 0.7) * strength;
					ctx.beginPath();
					ctx.moveTo(pa.x, pa.y);
					ctx.lineTo(pb.x, pb.y);
					ctx.stroke();
				}
			}
			ctx.globalCompositeOperation = 'source-over';
			ctx.globalAlpha = 1;
		}

		function frame(now: number) {
			if (last) yaw += Math.min(now - last, 50) * 0.0004;
			last = now;
			draw();
			raf = requestAnimationFrame(frame);
		}

		function start() {
			if (reduceMotion || raf || !visible) return;
			last = 0;
			raf = requestAnimationFrame(frame);
		}

		function stop() {
			cancelAnimationFrame(raf);
			raf = 0;
		}

		const resizeObserver = new ResizeObserver(resize);
		resizeObserver.observe(el);
		const intersectionObserver = new IntersectionObserver(([entry]) => {
			visible = entry.isIntersecting;
			if (visible) start();
			else stop();
		});
		intersectionObserver.observe(el);

		resize();
		start();

		return () => {
			stop();
			resizeObserver.disconnect();
			intersectionObserver.disconnect();
		};
	});
</script>

<canvas bind:this={canvas} class="h-full w-full drop-shadow-[0_0_6px_var(--ed-accent)]" aria-hidden="true"></canvas>
