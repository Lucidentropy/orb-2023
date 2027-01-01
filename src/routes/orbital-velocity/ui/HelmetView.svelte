<script lang="ts">
	import { untrack } from 'svelte';
	import type { ClassValue } from 'svelte/elements';
	import type { PilotHelmet } from '$lib/types/orbitalVelocity';
	import { isCalm } from '../graphics';
	import { drawPixelHelmet } from '../helmetPixels';
	import { borrowStudio, PORTRAIT, returnStudio, type HelmetStudio } from '../helmetRenderer';

	interface Props {
		helmet: PilotHelmet;
		/** Who it is, for screen readers. Left out where their name is beside it. */
		label?: string;
		/** Looks around and at the pointer, and turns when it's dragged. */
		live?: boolean;
		/** Without the dark box behind it, for one that has a picture of its own there. */
		bare?: boolean;
		/** Turned to the other side. */
		mirrored?: boolean;
		/** Called when it's there to be seen. */
		ondrawn?: () => void;
		class?: ClassValue;
	}

	let {
		helmet,
		label,
		live = false,
		bare = false,
		mirrored = false,
		ondrawn,
		class: extra
	}: Props = $props();

	const FRAME_MS = 1000 / 15;
	/** How far the head turns and nods by itself, in radians. */
	const REACH = { turn: 0.75, tilt: 0.4 };
	/** The furthest it can be tipped by dragging. */
	const MOST_TILT = 0.6;
	/** How long it looks where the pointer was, in ms. */
	const ATTENTION = 2500;

	let canvas: HTMLCanvasElement;
	let studio = $state.raw<HelmetStudio | null>(null);
	let dragged = $state(false);
	const side = untrack(() => (mirrored ? -1 : 1));
	const pose = {
		...PORTRAIT,
		turn: PORTRAIT.turn * side,
		headTurn: PORTRAIT.headTurn * side
	};
	let watching = { turn: 0, tilt: 0, until: 0 };

	const limit = (value: number, most: number) => Math.max(-most, Math.min(most, value));
	/** The last helmet that was built, which stays up until the next one is. */
	let shown = $state.raw<PilotHelmet | null>(null);
	const paint = () => {
		if (!shown || !canvas || !studio) return;
		drawPixelHelmet(studio, canvas, shown, pose);
		ondrawn?.();
	};

	$effect(() => {
		const next = helmet;
		let gone = false;
		void studio?.ready(next.id).then(() => {
			if (!gone) shown = next;
		});
		return () => (gone = true);
	});

	$effect(() => {
		let gone = false;
		void borrowStudio().then((opened) => {
			if (!gone) studio = opened;
		});
		return () => {
			gone = true;
			returnStudio();
		};
	});

	$effect(() => {
		paint();
	});

	$effect(() => {
		if (!live || !studio || isCalm()) return;
		let frame = 0;
		let last = performance.now();
		const step = (now: number) => {
			frame = requestAnimationFrame(step);
			if (now - last < FRAME_MS) return;
			const follow = 1 - Math.exp((last - now) / 200);
			last = now;
			pose.time = now / 1000;
			const idle = {
				turn: Math.sin(pose.time * 0.37) * 0.3 + Math.sin(pose.time * 0.91) * 0.14,
				tilt: Math.sin(pose.time * 0.53) * 0.07
			};
			const toward = now < watching.until ? watching : idle;
			pose.headTurn += (toward.turn - pose.headTurn) * follow;
			pose.headTilt += (toward.tilt - pose.headTilt) * follow;
			paint();
		};
		frame = requestAnimationFrame(step);
		return () => cancelAnimationFrame(frame);
	});

	function lookAt({ clientX, clientY }: PointerEvent) {
		if (dragged) return;
		const { left, top, width, height } = canvas.getBoundingClientRect();
		const x = (clientX - left - width / 2) / window.innerWidth;
		const y = (clientY - top - height * 0.4) / window.innerHeight;
		watching = {
			turn: limit(x * 2.4 - Math.sin(pose.turn) * 0.8, REACH.turn),
			tilt: limit(y * 1.4, REACH.tilt),
			until: performance.now() + ATTENTION
		};
	}

	function grab(event: PointerEvent) {
		if (!live) return;
		canvas.setPointerCapture(event.pointerId);
		dragged = true;
	}

	function drag({ movementX, movementY }: PointerEvent) {
		if (!dragged) return;
		pose.turn += movementX * 0.012;
		pose.tilt = limit(pose.tilt + movementY * 0.008, MOST_TILT);
		if (isCalm()) paint();
	}
</script>

<svelte:window onpointermove={live ? lookAt : undefined} onresize={paint} />

<canvas
	bind:this={canvas}
	class={[
		'block aspect-square',
		!bare && 'game-well',
		live && 'touch-pan-y',
		live && (dragged ? 'cursor-grabbing' : 'cursor-grab'),
		extra
	]}
	role={label ? 'img' : undefined}
	aria-label={label}
	aria-hidden={!label}
	onpointerdown={grab}
	onpointermove={drag}
	onpointerup={() => (dragged = false)}
	onpointercancel={() => (dragged = false)}
></canvas>
