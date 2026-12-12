<script lang="ts">
	import { onMount } from 'svelte';
	import { connectGame, type GameSocket, type GameSocketStatus } from '$lib/client/gameSocket';
	import { MAX_SHIP_SPEED, PORT, SYSTEM_RADIUS } from '$lib/data/orbitalVelocity/homeSystem';
	import type { GamePlayer } from '$lib/types/games';
	import type {
		OrbitalVelocityClientMessage,
		OrbitalVelocityServerMessage,
		ShipState
	} from '$lib/types/orbitalVelocity';
	import { ShipPlayback } from './shipPlayback';

	const TURN_RATE = 3.2;
	const THRUST = 320;
	const SEND_MS = 66;
	const IDLE_SEND_MS = 1000;
	const RADAR_SIZE = 110;

	let canvas: HTMLCanvasElement;
	let status = $state<GameSocketStatus>('connecting');
	let statusReason = $state('');
	let players = $state<GamePlayer[]>([]);
	let myId = $state('');

	const keys = { left: false, right: false, thrust: false, reverse: false };
	const others = new ShipPlayback();
	const spawnAngle = Math.random() * Math.PI * 2;
	const me: ShipState = {
		x: Math.cos(spawnAngle) * (PORT.radius + 200),
		y: Math.sin(spawnAngle) * (PORT.radius + 200),
		vx: 0,
		vy: 0,
		angle: spawnAngle + Math.PI / 2,
		thrust: false
	};

	const KEYS: Record<string, keyof typeof keys> = {
		ArrowLeft: 'left',
		a: 'left',
		ArrowRight: 'right',
		d: 'right',
		ArrowUp: 'thrust',
		w: 'thrust',
		ArrowDown: 'reverse',
		s: 'reverse'
	};

	function onKey(event: KeyboardEvent, down: boolean) {
		const key = KEYS[event.key.length === 1 ? event.key.toLowerCase() : event.key];
		if (!key) return;
		event.preventDefault();
		keys[key] = down;
	}

	function hold(key: keyof typeof keys) {
		return (node: HTMLElement) => {
			const on = (e: PointerEvent) => {
				e.preventDefault();
				keys[key] = true;
			};
			const off = () => (keys[key] = false);
			node.addEventListener('pointerdown', on);
			node.addEventListener('pointerup', off);
			node.addEventListener('pointerleave', off);
			node.addEventListener('pointercancel', off);
			return () => {
				node.removeEventListener('pointerdown', on);
				node.removeEventListener('pointerup', off);
				node.removeEventListener('pointerleave', off);
				node.removeEventListener('pointercancel', off);
			};
		};
	}

	function step(dt: number) {
		if (keys.left) me.angle -= TURN_RATE * dt;
		if (keys.right) me.angle += TURN_RATE * dt;
		if (keys.reverse && !keys.left && !keys.right && Math.hypot(me.vx, me.vy) > 1) {
			const retro = Math.atan2(-me.vx, me.vy);
			const turn = ((((retro - me.angle) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
			me.angle += Math.sign(turn) * Math.min(Math.abs(turn), TURN_RATE * dt);
		}
		me.thrust = keys.thrust;
		if (me.thrust) {
			me.vx += Math.sin(me.angle) * THRUST * dt;
			me.vy -= Math.cos(me.angle) * THRUST * dt;
			const speed = Math.hypot(me.vx, me.vy);
			if (speed > MAX_SHIP_SPEED) {
				me.vx = (me.vx / speed) * MAX_SHIP_SPEED;
				me.vy = (me.vy / speed) * MAX_SHIP_SPEED;
			}
		}
		me.x += me.vx * dt;
		me.y += me.vy * dt;
		const distance = Math.hypot(me.x, me.y);
		if (distance > SYSTEM_RADIUS) {
			const nx = me.x / distance;
			const ny = me.y / distance;
			me.x = nx * SYSTEM_RADIUS;
			me.y = ny * SYSTEM_RADIUS;
			const outward = me.vx * nx + me.vy * ny;
			me.vx -= outward * nx;
			me.vy -= outward * ny;
		}
	}

	function color(name: string, fallback: string) {
		return getComputedStyle(canvas).getPropertyValue(name).trim() || fallback;
	}

	function drawShip(
		ctx: CanvasRenderingContext2D,
		x: number,
		y: number,
		ship: ShipState,
		fill: string
	) {
		ctx.save();
		ctx.translate(x, y);
		ctx.rotate(ship.angle);
		if (ship.thrust) {
			ctx.fillStyle = 'rgba(255, 170, 60, 0.85)';
			ctx.beginPath();
			ctx.moveTo(-5, 11);
			ctx.lineTo(0, 20 + Math.random() * 6);
			ctx.lineTo(5, 11);
			ctx.fill();
		}
		ctx.fillStyle = fill;
		ctx.beginPath();
		ctx.moveTo(0, -14);
		ctx.lineTo(10, 12);
		ctx.lineTo(0, 7);
		ctx.lineTo(-10, 12);
		ctx.closePath();
		ctx.fill();
		ctx.restore();
	}

	onMount(() => {
		const ctx = canvas.getContext('2d')!;
		const stars = [0.15, 0.35, 0.6].flatMap((depth) =>
			Array.from({ length: 70 }, () => ({
				x: Math.random() * 2000,
				y: Math.random() * 2000,
				depth
			}))
		);
		const palette = {
			highlight: color('--orb-highlight', '#9cc8ff'),
			muted: color('--orb-border-strong', '#667'),
			bg: color('--orb-bg-deep', '#05070d')
		};

		const socket: GameSocket<OrbitalVelocityClientMessage> = connectGame<
			OrbitalVelocityClientMessage,
			OrbitalVelocityServerMessage
		>(
			'orbital-velocity',
			{
				status: (s, reason) => {
					status = s;
					statusReason = reason ?? '';
				},
				welcome: (you) => (myId = you.id),
				room: (room) => {
					players = room?.players ?? [];
					others.keep(new Set(players.map((p) => p.id).filter((id) => id !== myId)));
				},
				game: (data) => {
					others.receive(
						data.now,
						performance.now(),
						data.ships.filter((ship) => ship.id !== myId)
					);
				}
			},
			{ guest: true }
		);

		let last = performance.now();
		let lastSent = 0;
		let sentThrust = false;
		let frame = requestAnimationFrame(function loop(now) {
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			step(dt);

			const moving =
				me.thrust || keys.left || keys.right || keys.reverse || me.thrust !== sentThrust;
			if (status === 'open' && now - lastSent > (moving ? SEND_MS : IDLE_SEND_MS)) {
				socket.send({ type: 'ship', ...me });
				lastSent = now;
				sentThrust = me.thrust;
			}

			const dpr = window.devicePixelRatio || 1;
			const w = canvas.clientWidth;
			const h = canvas.clientHeight;
			if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
				canvas.width = w * dpr;
				canvas.height = h * dpr;
			}
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.fillStyle = palette.bg;
			ctx.fillRect(0, 0, w, h);

			for (const star of stars) {
				const sx = (((star.x - me.x * star.depth) % w) + w) % w;
				const sy = (((star.y - me.y * star.depth) % h) + h) % h;
				ctx.fillStyle = `rgba(255,255,255,${0.25 + star.depth})`;
				ctx.fillRect(sx, sy, star.depth * 2.5, star.depth * 2.5);
			}

			const cx = w / 2 - me.x;
			const cy = h / 2 - me.y;
			const glow = ctx.createRadialGradient(cx, cy, PORT.radius * 0.2, cx, cy, PORT.radius);
			glow.addColorStop(0, '#6d8fb8');
			glow.addColorStop(1, '#1d2a3d');
			ctx.fillStyle = glow;
			ctx.beginPath();
			ctx.arc(cx, cy, PORT.radius, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = palette.highlight;
			ctx.font = '12px sans-serif';
			ctx.textAlign = 'center';
			ctx.fillText(PORT.name, cx, cy + PORT.radius + 18);

			const names = new Map(players.map((p) => [p.id, p.name]));
			const shown = [...others.positions(now)];
			for (const [id, ship] of shown) {
				const x = cx + ship.x;
				const y = cy + ship.y;
				drawShip(ctx, x, y, ship, palette.muted);
				ctx.fillStyle = palette.highlight;
				ctx.fillText(names.get(id) ?? '', x, y - 22);
			}
			drawShip(ctx, w / 2, h / 2, me, palette.highlight);

			const rx = w - RADAR_SIZE / 2 - 10;
			const ry = RADAR_SIZE / 2 + 10;
			const scale = RADAR_SIZE / 2 / SYSTEM_RADIUS;
			ctx.fillStyle = 'rgba(0,0,0,0.6)';
			ctx.strokeStyle = palette.muted;
			ctx.beginPath();
			ctx.arc(rx, ry, RADAR_SIZE / 2, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
			ctx.fillStyle = '#6d8fb8';
			ctx.fillRect(rx - 2, ry - 2, 4, 4);
			ctx.fillStyle = palette.muted;
			for (const [, ship] of shown)
				ctx.fillRect(rx + ship.x * scale - 1.5, ry + ship.y * scale - 1.5, 3, 3);
			ctx.fillStyle = palette.highlight;
			ctx.fillRect(rx + me.x * scale - 2, ry + me.y * scale - 2, 4, 4);

			frame = requestAnimationFrame(loop);
		});
		canvas.focus();

		return () => {
			cancelAnimationFrame(frame);
			socket.close();
		};
	});
</script>

<div class="flex flex-col gap-2">
	<canvas
		bind:this={canvas}
		tabindex="0"
		aria-label="Orbital Velocity game view"
		class="h-[65vh] min-h-80 w-full rounded border border-border-faint outline-none focus:border-orb-highlight"
		onkeydown={(e) => onKey(e, true)}
		onkeyup={(e) => onKey(e, false)}
		onblur={() => Object.assign(keys, { left: false, right: false, thrust: false, reverse: false })}
	></canvas>

	<div class="flex flex-wrap items-center justify-between gap-2 text-sm">
		<span class="text-orb-subtle">
			{#if status === 'open'}
				{players.length} {players.length === 1 ? 'pilot' : 'pilots'} in the system
			{:else if status === 'connecting'}
				Connecting…
			{:else}
				Offline: {statusReason}
			{/if}
		</span>
		<div class="flex gap-2 select-none sm:hidden">
			<button class="btn-secondary" {@attach hold('left')}>◀</button>
			<button class="btn-secondary" {@attach hold('reverse')}>Reverse</button>
			<button class="btn-secondary" {@attach hold('thrust')}>Thrust</button>
			<button class="btn-secondary" {@attach hold('right')}>▶</button>
		</div>
	</div>
</div>
