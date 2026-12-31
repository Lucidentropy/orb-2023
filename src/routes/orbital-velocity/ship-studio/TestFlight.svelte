<script lang="ts">
	import { onMount } from 'svelte';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import type { ShipClassId } from '$lib/types/orbitalVelocity';
	import type { FrameStats } from '../frameStats';
	import { sceneOf } from './sceneOf';
	import type { Controls, TestFlight } from './testFlight';

	interface Props {
		id: ShipClassId;
		width: number;
		height: number;
		stats: FrameStats;
	}

	let { id, width, height, stats }: Props = $props();

	const ZOOM = { min: 0.15, max: 4 };
	const KEYS: Record<string, Exclude<keyof Controls, 'toward'>> = {
		KeyW: 'thrust',
		ArrowUp: 'thrust',
		KeyA: 'left',
		ArrowLeft: 'left',
		KeyD: 'right',
		ArrowRight: 'right',
		KeyS: 'reverse',
		ArrowDown: 'reverse',
		ShiftLeft: 'boost',
		ShiftRight: 'boost'
	};
	const controls: Controls = {
		left: false,
		right: false,
		thrust: false,
		reverse: false,
		boost: false,
		toward: null
	};

	let canvas: HTMLCanvasElement;
	let ready = $state(false);
	let trouble = $state('');
	let speed = $state(0);
	let most = $state(0);
	let zoom = 1;

	function typing({ target, code }: KeyboardEvent): boolean {
		if (target instanceof HTMLTextAreaElement) return true;
		if (!(target instanceof HTMLInputElement) || target.type === 'range') return false;
		return target.type !== 'number' || code.startsWith('Arrow');
	}

	function press(event: KeyboardEvent, down: boolean) {
		const control = KEYS[event.code];
		if (!control || (down && (typing(event) || event.ctrlKey || event.metaKey))) return;
		if (down) event.preventDefault();
		controls[control] = down;
	}

	function letGo() {
		for (const control of Object.values(KEYS)) controls[control] = false;
		controls.toward = null;
	}

	function aim(event: PointerEvent) {
		const box = canvas.getBoundingClientRect();
		controls.toward = {
			x: event.clientX - box.left - width / 2,
			y: event.clientY - box.top - height / 2
		};
	}

	function hold(event: PointerEvent) {
		if (event.button !== 0) return;
		if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
		canvas.setPointerCapture(event.pointerId);
		aim(event);
	}

	function wheel(event: WheelEvent) {
		event.preventDefault();
		const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1);
		const by = Math.exp(-Math.max(-180, Math.min(180, delta)) * 0.0015);
		zoom = Math.max(ZOOM.min, Math.min(ZOOM.max, zoom * by));
	}

	onMount(() => {
		let active = true;
		let flight: TestFlight | null = null;
		let frame = 0;
		let last = 0;
		zoom = Math.max(ZOOM.min, Math.min(1, (Math.min(width, height) * 0.4) / SHIPS[id].stats.length));

		const tick = (now: number) => {
			if (!active || !flight) return;
			const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
			last = now;
			try {
				stats.begin();
				flight.step(dt, controls);
				if (width && height) flight.draw(width, height, zoom);
				stats.end(() => sceneOf(width, height), null);
			} catch (error) {
				console.error('[orbital-velocity] test flight:', error);
				trouble = 'The test flight stopped working.';
				return;
			}
			speed = Math.round(Math.hypot(flight.me.vx, flight.me.vy));
			most = Math.round(SHIPS[id].stats.maxSpeed);
			frame = requestAnimationFrame(tick);
		};
		const lost = () => {
			if (active) trouble = 'The view lost its graphics context. Stop flying and start again.';
		};
		canvas.addEventListener('webglcontextlost', lost);
		canvas.addEventListener('wheel', wheel, { passive: false });
		import('./testFlight')
			.then(({ TestFlight }) => TestFlight.create(canvas, id, () => active))
			.then((made) => {
				if (!made) return;
				flight = made;
				ready = true;
				frame = requestAnimationFrame(tick);
			})
			.catch((error: unknown) => {
				if (active) trouble = error instanceof Error ? error.message : 'Could not start flying.';
			});
		return () => {
			active = false;
			cancelAnimationFrame(frame);
			canvas.removeEventListener('webglcontextlost', lost);
			canvas.removeEventListener('wheel', wheel);
			flight?.dispose();
		};
	});
</script>

<svelte:window
	onkeydown={(event) => press(event, true)}
	onkeyup={(event) => press(event, false)}
	onblur={letGo}
/>

<div class="absolute inset-0 bg-black">
	<canvas
		bind:this={canvas}
		class="absolute inset-0 size-full touch-none select-none"
		aria-label="Test flight"
		onpointerdown={hold}
		onpointermove={(event) => controls.toward && aim(event)}
		onpointerup={() => (controls.toward = null)}
		onpointercancel={() => (controls.toward = null)}
	></canvas>
	{#if trouble || !ready}
		<p
			class="pointer-events-none absolute inset-0 m-0 grid place-items-center p-6 text-center text-orb-muted"
			role="status"
		>
			{trouble || 'Getting ready to fly…'}
		</p>
	{/if}
	<p class="pointer-events-none absolute top-4 right-4 m-0 text-right text-sm text-white">
		{speed.toLocaleString('en-US')} / {most.toLocaleString('en-US')}
		<span class="block text-xs text-orb-muted">Speed</span>
	</p>
</div>
