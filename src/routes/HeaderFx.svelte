<script lang="ts">
	import { onMount } from 'svelte';

	let canvas: HTMLCanvasElement;

	type Mote = { x: number; y: number; r: number; vy: number; vx: number; phase: number; speed: number };
	type Shard = { x: number; wd: number; top: number; a: number; phase: number; speed: number };
	type Streak = { x: number; y: number; len: number; vy: number; life: number };

	/** Drifting blue motes and falling light streaks drawn over the header art. */
	onMount(() => {
		const ctx = canvas.getContext('2d');
		if (!ctx) return;

		const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		let w = 0;
		let h = 0;
		let motes: Mote[] = [];
		let shards: Shard[] = [];
		const streaks: Streak[] = [];
		let frame = 0;
		let visible = true;

		function resize() {
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			w = canvas.clientWidth;
			h = canvas.clientHeight;
			canvas.width = w * dpr;
			canvas.height = h * dpr;
			ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
			makeShards();
			const count = Math.round(w / 12);
			motes = Array.from({ length: count }, () => ({
				x: Math.random() * w,
				y: Math.random() * h,
				r: Math.random() * 1.4 + 0.3,
				vx: (Math.random() - 0.5) * 0.08,
				vy: -(Math.random() * 0.15 + 0.03),
				phase: Math.random() * Math.PI * 2,
				speed: Math.random() * 0.02 + 0.005
			}));
		}

		/** Vertical light shards, denser toward the edges where the header art fades out. */
		function makeShards() {
			const artW = h * (1600 / 139);
			const artL = (w - artW) / 2;
			shards = [];
			const count = Math.round(w / 9);
			for (let i = 0; i < count; i++) {
				const x = Math.random() * w;
				const inArt = x > artL + artW * 0.12 && x < artL + artW * 0.88;
				const centre = Math.abs(x - w / 2) < h * 1.2;
				if (centre || (inArt && Math.random() < 0.75)) continue;
				const big = Math.random() < 0.15;
				shards.push({
					x,
					wd: big ? 3 + Math.random() * 6 : 0.6 + Math.random() * 1.6,
					top: Math.random() * 0.6,
					a: (big ? 0.12 : 0.25) + Math.random() * 0.25,
					phase: Math.random() * Math.PI * 2,
					speed: 0.005 + Math.random() * 0.02
				});
			}
		}

		function drawShards() {
			for (const s of shards) {
				s.phase += s.speed;
				const flicker = 0.55 + 0.45 * Math.sin(s.phase) * Math.sin(s.phase * 0.37 + 1);
				const top = h * s.top;
				const g = ctx!.createLinearGradient(0, top, 0, h);
				g.addColorStop(0, 'rgba(40, 150, 255, 0)');
				g.addColorStop(0.55, `rgba(70, 180, 255, ${s.a * flicker})`);
				g.addColorStop(1, `rgba(30, 120, 220, ${s.a * flicker * 0.4})`);
				ctx!.fillStyle = g;
				ctx!.fillRect(s.x - s.wd / 2, top, s.wd, h - top);
			}
		}

		function spawnStreak() {
			const edge = Math.random() < 0.5 ? Math.random() * 0.3 : 0.7 + Math.random() * 0.3;
			streaks.push({
				x: edge * w,
				y: h + 40,
				len: 80 + Math.random() * 140,
				vy: -(1.5 + Math.random() * 2.5),
				life: 1
			});
		}

		function draw() {
			ctx!.clearRect(0, 0, w, h);
			ctx!.globalCompositeOperation = 'lighter';
			drawShards();

			for (const m of motes) {
				m.phase += m.speed;
				m.x += m.vx;
				m.y += m.vy;
				if (m.y < -4) {
					m.y = h + 4;
					m.x = Math.random() * w;
				}
				const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(m.phase));
				ctx!.fillStyle = `rgba(120, 200, 255, ${a})`;
				ctx!.beginPath();
				ctx!.arc(m.x, m.y, m.r, 0, Math.PI * 2);
				ctx!.fill();
			}

			if (Math.random() < 0.02) spawnStreak();
			for (let i = streaks.length - 1; i >= 0; i--) {
				const s = streaks[i];
				s.y += s.vy;
				if (s.y + s.len < 0) {
					streaks.splice(i, 1);
					continue;
				}
				const g = ctx!.createLinearGradient(s.x, s.y, s.x, s.y + s.len);
				g.addColorStop(0, 'rgba(160, 225, 255, 0.7)');
				g.addColorStop(1, 'rgba(80, 180, 255, 0)');
				ctx!.strokeStyle = g;
				ctx!.lineWidth = 1;
				ctx!.beginPath();
				ctx!.moveTo(s.x, s.y);
				ctx!.lineTo(s.x, s.y + s.len);
				ctx!.stroke();
			}

			ctx!.globalCompositeOperation = 'source-over';
		}

		function loop() {
			if (visible) draw();
			frame = requestAnimationFrame(loop);
		}

		resize();
		const ro = new ResizeObserver(resize);
		ro.observe(canvas);
		const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
		io.observe(canvas);

		if (reduced) draw();
		else loop();

		return () => {
			cancelAnimationFrame(frame);
			ro.disconnect();
			io.disconnect();
		};
	});
</script>

<canvas bind:this={canvas} class="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true"
></canvas>
