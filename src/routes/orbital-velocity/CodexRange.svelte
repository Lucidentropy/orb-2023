<script lang="ts">
	import { onMount } from 'svelte';
	import type { CodexFound, CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
	import { OUTFITS } from '$lib/data/orbitalVelocity/outfits';
	import type { OutfitId } from '$lib/types/orbitalVelocity';
	import { isCalm } from './graphics';
	import { openRange } from './sharedRange';

	interface Props {
		/** The weapon that's fired, or the ship system that's shown at work. */
		outfit: OutfitId;
		/** The pages about what's shown, the one a click on it leads to first. */
		leads: CodexFound[];
		onopen: (page: CodexPage) => void;
	}

	let { outfit, leads, onopen }: Props = $props();

	let canvas = $state.raw<HTMLCanvasElement>();
	/** For the diagrams that some ship systems are shown with. */
	let marks = $state<HTMLCanvasElement>();
	let width = $state(0);
	let height = $state(0);
	let shown = $state<'waiting' | 'drawn' | 'failed'>('waiting');

	const name = $derived(OUTFITS[outfit].name);
	/** The range fires up its view, so weapons are shown lying on their side, where there's more room. */
	const fired = $derived(!!OUTFITS[outfit].weapon);
	const go = ({ section, entry }: CodexFound) => onopen({ section, id: entry.id });

	onMount(() => {
		let gone = false;
		let frame = 0;
		const start = async () => {
			const shared = await openRange();
			if (gone) return;
			if (!shared) return void (shown = 'failed');
			const { range: made } = shared;
			const screen = (canvas = shared.canvas);
			let last = performance.now();
			let size = '';
			frame = requestAnimationFrame(function move(now) {
				frame = requestAnimationFrame(move);
				const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
				last = now;
				const scale = Math.min(2, window.devicePixelRatio || 1);
				const next = [width, height, scale].join();
				const fresh = next !== size;
				if (!width || !height || (isCalm() && !fresh)) return;
				const [w, h] = fired ? [height, width] : [width, height];
				if (fresh) {
					size = next;
					for (const one of marks ? [screen, marks] : [screen]) {
						one.width = Math.round(w * scale);
						one.height = Math.round(h * scale);
					}
					if (isCalm()) made.pose(OUTFITS[outfit], w, h);
					else made.set(OUTFITS[outfit], w, h);
				}
				if (!isCalm()) made.step(dt);
				const pen = marks?.getContext('2d') ?? null;
				pen?.setTransform(scale, 0, 0, scale, 0, 0);
				pen?.clearRect(0, 0, w, h);
				const ink = marks ? getComputedStyle(marks).color : 'white';
				made.draw(scale, ink, pen, isCalm() ? 0 : dt);
				shown = 'drawn';
			});
		};
		start().catch((err) => {
			console.error('[orbital-velocity] codex range failed:', err);
			if (!gone) shown = 'failed';
		});
		return () => {
			gone = true;
			cancelAnimationFrame(frame);
		};
	});
</script>

<div class="flex flex-col gap-2">
	<button
		class={['view game-well', fired ? 'aspect-2/1' : 'aspect-4/3']}
		disabled={!leads.length}
		title={leads.length ? `Read about ${leads[0].entry.name}` : undefined}
		aria-label="{name}, {fired ? 'firing' : 'at work'}{leads.length
			? `. Read about ${leads[0].entry.name}`
			: ''}"
		bind:clientWidth={width}
		bind:clientHeight={height}
		onclick={() => go(leads[0])}
	>
		<span
			{@attach (node) => {
				if (canvas) node.append(canvas);
			}}
			class={[
				'absolute top-0 transition-opacity duration-500 motion-reduce:transition-none',
				fired ? 'left-full origin-top-left rotate-90' : 'left-0',
				shown !== 'drawn' && 'opacity-0'
			]}
			style:width="{fired ? height : width}px"
			style:height="{fired ? width : height}px"
		></span>
		{#if !fired}
			<canvas bind:this={marks} class="absolute inset-0 size-full text-orb-highlight"></canvas>
		{/if}
		{#if shown !== 'drawn'}
			<span class="wait game-text absolute inset-0 flex items-center justify-center text-orb-muted">
				{shown === 'failed' ? 'Couldn’t draw this one' : 'Loading'}
			</span>
		{/if}
	</button>
	{#if leads.length}
		<div class="flex flex-wrap gap-2">
			{#each leads as lead (`${lead.section}:${lead.entry.id}`)}
				<button class="game-btn-secondary game-btn-small" onclick={() => go(lead)}>
					{lead.entry.name}
				</button>
			{/each}
		</div>
	{/if}
</div>

<style>
	.view {
		position: relative;
		display: block;
		width: 100%;
		padding: 0;
		overflow: hidden;
		cursor: pointer;
	}

	.view:disabled {
		cursor: default;
		opacity: 1;
	}

	.view:is(:hover, :focus-visible):not(:disabled) {
		outline: 1px solid var(--orb-border-strong);
	}

	/* Most are there soon, so this only shows when one isn't. */
	.wait {
		animation: appear 0.2s 0.2s backwards;
	}

	@keyframes appear {
		from {
			opacity: 0;
		}
	}
</style>
