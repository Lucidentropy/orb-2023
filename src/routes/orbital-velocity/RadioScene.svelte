<script lang="ts">
	import type { Station } from '$lib/data/orbitalVelocity/flightMusic';
	import { RADIO_SCENES } from '$lib/data/orbitalVelocity/radioScenes';
	import { onMount, type Snippet } from 'svelte';
	import { fade } from 'svelte/transition';
	import { isCalm } from './graphics';
	import { RadioRenderer } from './radioRenderer';

	interface Props {
		station: Station;
		offAir: boolean;
		/** What's wrong, if anything, in place of the station's story. */
		problem: string;
		inBar: boolean;
		/** What's along the bottom of the scene. It can use `--glow`, the scene's main color. */
		children: Snippet;
	}

	let { station, offAir, problem, inBar, children }: Props = $props();

	/** Milliseconds between frames, a little less than 30 a second needs so that none are missed. */
	const FRAME = 30;
	const FADE = 250;

	let canvas: HTMLCanvasElement;
	let last: HTMLCanvasElement;
	let renderer = $state.raw<RadioRenderer | null>(null);
	let drawn = $state(false);
	/** The station whose scene is up, which follows once the next one is ready. */
	// svelte-ignore state_referenced_locally
	let shown = $state.raw(station);

	const glow = $derived.by(() => {
		const { color } = RADIO_SCENES[shown.id].lamps[0];
		const most = Math.max(...color);
		return `rgb(${color.map((part) => Math.round(255 * (part / most) ** 0.45)).join(' ')})`;
	});

	const fading = () => ({ duration: isCalm() ? 0 : FADE });
	const seconds = () => (isCalm() ? 0 : performance.now() / 1000);

	onMount(() => {
		let frame = 0;
		let before = 0;
		let gone = false;
		const move = (now: number) => {
			frame = requestAnimationFrame(move);
			if (now - before < FRAME || isCalm()) return;
			before = now;
			renderer?.draw(seconds());
		};
		const resized = new ResizeObserver(() => renderer?.draw(seconds()));
		resized.observe(canvas);
		canvas.addEventListener('webglcontextlost', () => (drawn = false));
		void RadioRenderer.open(canvas).then((opened) => {
			if (gone) return opened?.dispose();
			renderer = opened;
			if (opened) frame = requestAnimationFrame(move);
		});
		return () => {
			gone = true;
			cancelAnimationFrame(frame);
			resized.disconnect();
			renderer?.dispose();
		};
	});

	/** Puts what's up now on a canvas over the scene, which then fades out. */
	function keepLast(drawer: RadioRenderer) {
		if (isCalm() || !drawn) return;
		drawer.draw(seconds());
		const left = Number(getComputedStyle(last).opacity);
		if (last.width !== canvas.width || last.height !== canvas.height)
			[last.width, last.height] = [canvas.width, canvas.height];
		const ctx = last.getContext('2d')!;
		ctx.globalAlpha = 1 - left;
		ctx.drawImage(canvas, 0, 0);
		last.getAnimations().forEach((animation) => animation.cancel());
		last.animate({ opacity: [1, 0] }, FADE);
	}

	$effect(() => {
		const next = station;
		const drawer = renderer;
		if (!drawer || drawer.lost) {
			shown = next;
			return;
		}
		drawer
			.show(RADIO_SCENES[next.id], () => keepLast(drawer))
			.then((ready) => {
				if (!ready) return;
				drawer.draw(seconds());
				drawn = true;
				shown = next;
			})
			.catch((err) => {
				console.error('[orbital-velocity] radio scene failed:', err);
				drawn = false;
				shown = next;
			});
	});
</script>

<div
	class={[
		'scene relative isolate -mx-4 flex flex-col overflow-clip sm:-mx-5',
		offAir && 'off',
		inBar && 'in-bar'
	]}
	style:--glow={glow}
>
	<canvas
		bind:this={canvas}
		class={[
			'absolute inset-0 -z-10 size-full transition-opacity duration-250 motion-reduce:transition-none',
			!drawn && 'opacity-0'
		]}
		aria-hidden="true"
	></canvas>
	<canvas bind:this={last} class="absolute inset-0 -z-10 size-full opacity-0" aria-hidden="true"
	></canvas>
	{#if offAir}
		<div class={['static absolute inset-0 -z-10', isCalm() && 'calm']} aria-hidden="true"></div>
	{/if}
	<div class="fade absolute inset-0 -z-10" aria-hidden="true"></div>
	<div class="relative min-h-0 flex-1">
		{#key shown}
			<div
				in:fade={fading()}
				out:fade={fading()}
				class="absolute inset-0 overflow-y-auto px-4 pt-2 sm:w-3/5 sm:px-5 sm:pt-3"
			>
				<h3 class="game-title">{shown.name}</h3>
				<p class="game-label m-0 mt-1">{shown.dial} · {shown.from}</p>
				{#if offAir}
					<p class="game-title mt-3!">Off the air</p>
				{/if}
				{#if problem}
					<p
						class={['m-0 mt-2 text-sm', offAir ? 'text-orb-highlight' : 'game-error']}
						role="alert"
					>
						{problem}
					</p>
				{:else}
					{#if shown.host}
						<p class="game-text m-0 mt-2 text-sm leading-snug text-white">
							“{shown.slogan}” <span class="text-orb-muted">with {shown.host}</span>
						</p>
					{/if}
					<p class={['m-0 text-sm leading-snug text-orb-highlight', shown.host ? 'mt-1' : 'mt-2']}>
						{shown.about}
					</p>
					{#if inBar}
						<p class="m-0 mt-2 text-sm leading-snug text-orb-muted">
							This is the bar’s radio. Yours comes back when you leave.
						</p>
					{/if}
				{/if}
			</div>
		{/key}
	</div>
	<div class="shrink-0">{@render children()}</div>
</div>

<style>
	.scene {
		flex: 0 1 18rem;
		min-height: min(17rem, 38dvh);
		background: linear-gradient(120deg, var(--orb-bg-deep) 40%, var(--orb-bg-mid));
	}

	.in-bar {
		flex-basis: 19.5rem;
		min-height: min(18.5rem, 42dvh);
	}

	.off canvas {
		filter: brightness(0.35) saturate(0.4);
	}

	.fade {
		background:
			linear-gradient(to top, rgb(0 0 0 / 0.85) 3rem, transparent 8rem),
			linear-gradient(to right, rgb(0 0 0 / 0.8) 48%, transparent 76%);
	}

	.static {
		overflow: hidden;
		opacity: 0.16;
	}

	.static::before {
		position: absolute;
		inset: -8rem;
		background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='128' height='128'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='1' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 3 0 0 0 -1'/%3E%3C/filter%3E%3Crect width='128' height='128' filter='url(%23n)'/%3E%3C/svg%3E");
		animation: hiss 0.6s steps(1) infinite;
		content: '';
	}

	.static.calm::before {
		animation: none;
	}

	@media (width < 40rem) {
		.scene {
			flex: 0 0 17.25rem;
			min-height: 0;
		}

		.in-bar {
			flex-basis: 19rem;
		}

		.fade {
			background: rgb(0 0 0 / 0.6);
		}
	}

	@keyframes hiss {
		0% {
			transform: translate(0, 0);
		}
		20% {
			transform: translate(-3.1rem, 4.7rem);
		}
		40% {
			transform: translate(5.3rem, -2.2rem);
		}
		60% {
			transform: translate(-6.4rem, -5.1rem);
		}
		80% {
			transform: translate(2.6rem, 6.2rem);
		}
	}
</style>
