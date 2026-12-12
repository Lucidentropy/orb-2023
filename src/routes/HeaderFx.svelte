<script lang="ts">
	import { onMount } from 'svelte';
	import { POLL } from '$lib/apiConfig';
	import type { NowPlayingEvent, NowPlayingFeed } from '$lib/types/nowPlaying';

	let canvas: HTMLCanvasElement;

	type Mote = { x: number; y: number; r: number; vy: number; vx: number; phase: number; speed: number };
	type Shard = { x: number; wd: number; top: number; a: number; phase: number; speed: number };
	type Streak = { x: number; y: number; len: number; vy: number; life: number };
	type Part = { text: string; color: string; width: number };
	type Box = { x: number; y: number; w: number; h: number };
	type Line = { parts: Part[]; width: number };
	type Label = Box & { sprite: HTMLCanvasElement; born: number };

	const LABEL_LIFE = 4200;
	// Room around a label's sprite for its glow.
	const LABEL_PAD = 12;
	const LABEL_FADE_IN = 450;
	const LABEL_HOLD = 2300;
	const LABEL_RISE = 20;
	const NAME_COLOR = 'rgb(232 246 255)';
	const TEXT_COLOR = 'rgb(140 186 228)';
	const GAME_COLOR = 'rgb(120 205 255)';

	function clip(text: string, max: number) {
		return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
	}

	function labelFont(size: number) {
		return `${size}px "Ropa Sans", "Noto Sans", sans-serif`;
	}

	function hitsCircle(b: Box, c: { x: number; y: number; r: number }) {
		const nx = Math.max(b.x, Math.min(c.x, b.x + b.w));
		const ny = Math.max(b.y, Math.min(c.y, b.y + b.h));
		return (nx - c.x) ** 2 + (ny - c.y) ** 2 < c.r ** 2;
	}

	function overlaps(a: Box, b: Box) {
		return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
	}

	/** Drifting blue motes, falling light streaks, and who just started playing what, drawn over the header art. */
	onMount(() => {
		const ctx = canvas.getContext('2d');
		if (!ctx) return;

		const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		let w = 0;
		let h = 0;
		let dpr = 1;
		let motes: Mote[] = [];
		let shards: Shard[] = [];
		const streaks: Streak[] = [];
		let frame = 0;
		let visible = true;
		const labels: Label[] = [];
		const queued = new Set<number>();
		const seen = new Set<string>();
		let clockOffset = 0;

		/** Where the orb and its halo sit on the canvas. */
		function orbCircle() {
			const orb = canvas.parentElement?.querySelector('.orb-link');
			if (!orb) return { x: w / 2, y: h / 2, r: h * 0.5 };
			const o = orb.getBoundingClientRect();
			const c = canvas.getBoundingClientRect();
			return {
				x: o.left - c.left + o.width / 2,
				y: o.top - c.top + o.height / 2,
				r: o.width / 2 + 18
			};
		}

		/**
		 * Places "<name> is now playing <game>" or "<name> joined voice chat" somewhere around the orb, on more lines
		 * if one won't fit.
		 */
		function spawnLabel(event: NowPlayingEvent) {
			if (!visible || document.hidden) return;
			const size = w < 640 ? 13 : 15;
			const lineH = size + 3;
			ctx!.font = labelFont(size);
			const part = (text: string, color: string): Part => ({
				text,
				color,
				width: ctx!.measureText(text).width
			});
			const voice = event.kind === 'voice';
			const what = voice ? 'voice chat' : (event.game ?? '');
			const verb = voice ? 'joined' : 'now playing';
			const name = part(clip(event.name, 24), NAME_COLOR);
			const object = part(clip(what, 34), GAME_COLOR);
			const layouts = [
				[[name, part(voice ? ' joined ' : ' is now playing ', TEXT_COLOR), object]],
				[[name], [part(`${verb} `, TEXT_COLOR), object]],
				[
					[part(clip(event.name, 14), NAME_COLOR)],
					[part(verb, TEXT_COLOR)],
					[part(clip(what, 16), GAME_COLOR)]
				]
			];
			const orb = orbCircle();
			const reach = orb.r + Math.min(380, w * 0.3);
			for (const layout of layouts) {
				const lines: Line[] = layout.map((parts) => ({
					parts,
					width: parts.reduce((sum, p) => sum + p.width, 0)
				}));
				const bw = Math.max(...lines.map((l) => l.width));
				const bh = lines.length * lineH;
				for (let i = 0; i < 30; i++) {
					const x = orb.x - reach + Math.random() * reach * 2 - bw / 2;
					const y = 8 + Math.random() * (h * 0.8 - bh - 8);
					const box = { x, y, w: bw, h: bh };
					const path = { x: x - 6, y: y - LABEL_RISE - 4, w: bw + 12, h: bh + LABEL_RISE + 8 };
					if (x < 8 || x + bw > w - 8 || hitsCircle(path, orb)) continue;
					const taken = (l: Label) => ({
						x: l.x,
						y: l.y - LABEL_RISE,
						w: l.w,
						h: l.h + LABEL_RISE
					});
					if (labels.some((l) => overlaps(path, taken(l)))) continue;
					const sprite = labelSprite(lines, bw, bh, size);
					labels.push({ ...box, sprite, born: performance.now() });
					return;
				}
			}
		}

		function drawLabels(now: number) {
			for (let i = labels.length - 1; i >= 0; i--) {
				const l = labels[i];
				const t = now - l.born;
				if (t > LABEL_LIFE) {
					labels.splice(i, 1);
					continue;
				}
				let alpha = 1;
				if (t < LABEL_FADE_IN) alpha = 1 - (1 - t / LABEL_FADE_IN) ** 2;
				else if (t > LABEL_HOLD) alpha = 1 - (t - LABEL_HOLD) / (LABEL_LIFE - LABEL_HOLD);
				const rise = LABEL_RISE * (t / LABEL_LIFE) ** 2;
				ctx!.globalAlpha = alpha * 0.85;
				ctx!.drawImage(
					l.sprite,
					l.x - LABEL_PAD,
					l.y - rise - LABEL_PAD,
					l.sprite.width / dpr,
					l.sprite.height / dpr
				);
			}
			ctx!.globalAlpha = 1;
		}

		/** Draws a label's text once, so it can move by fractions of a pixel without the glyphs snapping. */
		function labelSprite(lines: Line[], bw: number, bh: number, size: number) {
			const sprite = document.createElement('canvas');
			sprite.width = Math.ceil((bw + LABEL_PAD * 2) * dpr);
			sprite.height = Math.ceil((bh + LABEL_PAD * 2) * dpr);
			const s = sprite.getContext('2d')!;
			s.scale(dpr, dpr);
			s.font = labelFont(size);
			s.textBaseline = 'top';
			s.shadowColor = 'rgba(30, 140, 255, 0.9)';
			s.shadowBlur = 10 * dpr;
			lines.forEach((line, n) => {
				let x = LABEL_PAD + (bw - line.width) / 2;
				const y = LABEL_PAD + n * (size + 3);
				for (const p of line.parts) {
					s.fillStyle = p.color;
					s.fillText(p.text, x, y);
					x += p.width;
				}
			});
			return sprite;
		}

		/** Picks up new events and shows each at the server's chosen time, so every visitor sees it together. */
		async function poll() {
			if (document.hidden || !visible) return;
			const sent = Date.now();
			try {
				const res = await fetch('/api/now-playing', { signal: AbortSignal.timeout(8000) });
				if (!res.ok) return;
				const feed: NowPlayingFeed = await res.json();
				clockOffset = feed.now - (sent + Date.now()) / 2;
				for (const event of feed.events) {
					if (seen.has(event.id)) continue;
					seen.add(event.id);
					const delay = event.showAt - (Date.now() + clockOffset);
					if (delay < -2000) continue;
					const show = () => {
						queued.delete(timer);
						spawnLabel(event);
					};
					const timer = window.setTimeout(show, Math.max(0, delay));
					queued.add(timer);
				}
				if (seen.size > 200) {
					seen.clear();
					for (const event of feed.events) seen.add(event.id);
				}
			} catch {
				// Try again on the next poll.
			}
		}

		function onVisibility() {
			if (!document.hidden) void poll();
		}

		function resize() {
			dpr = Math.min(window.devicePixelRatio || 1, 2);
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
			if (labels.length) drawLabels(performance.now());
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

		let pollTimer = 0;
		if (reduced) draw();
		else {
			loop();
			void poll();
			pollTimer = window.setInterval(poll, POLL.nowPlaying);
			document.addEventListener('visibilitychange', onVisibility);
		}

		return () => {
			cancelAnimationFrame(frame);
			clearInterval(pollTimer);
			for (const timer of queued) clearTimeout(timer);
			document.removeEventListener('visibilitychange', onVisibility);
			ro.disconnect();
			io.disconnect();
		};
	});
</script>

<canvas bind:this={canvas} class="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true"
></canvas>
