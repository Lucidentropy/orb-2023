<script lang="ts">
	import { onMount } from 'svelte';
	import type { CodexFound, CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
	import { OUTFITS } from '$lib/data/orbitalVelocity/outfits';
	import type { OutfitId } from '$lib/types/orbitalVelocity';
	import { graphics, isCalm } from './graphics';
	import Blocks from './ui/Blocks.svelte';
	import { blocksOf } from './ui/Gauges.svelte';
	import type { Edges } from './outfitRange';
	import type { RangeMeter } from './rangeTrial';
	import { openRange } from './sharedRange';

	/** Milliseconds between two changes of the numbers under the ships. The bars move all the time. */
	const READ_EVERY = 250;

	interface Props {
		/** The weapon that's fired, or the ship system that's shown at work. */
		outfit: OutfitId;
		/** The pages about what's shown, the one a click on it leads to first. */
		leads: CodexFound[];
		onopen: (page: CodexPage) => void;
		/** Fills the box it's in, with the ships kept out of the view's padding. */
		fills?: boolean;
		/** Holds everything still while something covers it. */
		paused?: boolean;
	}

	let { outfit, leads, onopen, fills = false, paused = false }: Props = $props();

	let holder: HTMLElement;
	let view: HTMLElement;
	/** For the diagrams that some ship systems are shown with. */
	let marks = $state<HTMLCanvasElement>();
	let width = $state(0);
	let height = $state(0);
	let shown = $state<'waiting' | 'drawn' | 'failed'>('waiting');

	let meters = $state.raw<{ own: RangeMeter[]; foe: RangeMeter[]; state: string } | null>(null);
	let readAt = 0;
	/** The blocks lit in each bar, which only change now and then. */
	let lit = $state.raw<number[]>([]);

	/** Moves the bars, and now and then has the numbers written again. */
	function read(now: number, next: typeof meters) {
		if (now - readAt >= READ_EVERY || !next !== !meters) {
			readAt = now;
			if (JSON.stringify(next) !== JSON.stringify(meters)) meters = next;
		}
		const blocks = next
			? [...next.own, ...next.foe].map(({ share }) => blocksOf(share, { most: 1 }))
			: [];
		if (blocks.join() !== lit.join()) lit = blocks;
	}

	const name = $derived(OUTFITS[outfit].name);
	/** The range fires up its view, so weapons are shown lying on their side, where there's more room. */
	const fired = $derived(!!OUTFITS[outfit].weapon);

	/** The view's padding, as the range has it, which may be lying on its side. */
	function paddingOf(): Edges {
		const { paddingTop, paddingRight, paddingBottom, paddingLeft } = getComputedStyle(view);
		const [top, right, bottom, left] = [paddingTop, paddingRight, paddingBottom, paddingLeft].map(
			parseFloat
		);
		return fired ? [right, bottom, left, top] : [top, right, bottom, left];
	}

	const go = ({ section, entry }: CodexFound) => onopen({ section, id: entry.id });

	onMount(() => {
		let gone = false;
		let frame = 0;
		const start = async () => {
			const shared = await openRange();
			if (gone) return;
			if (!shared) return void (shown = 'failed');
			const { range: made } = shared;
			const screen = shared.canvas;
			let last = performance.now();
			let size = '';
			frame = requestAnimationFrame(function move(now) {
				frame = requestAnimationFrame(move);
				const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
				last = now;
				if (screen.parentElement !== holder) {
					// The Codex is showing something on it, over the outfitter.
					if (size && screen.isConnected) return;
					holder.append(screen);
					size = '';
				}
				const scale = Math.min(graphics.smoothing ? 2 : 1, window.devicePixelRatio || 1);
				const next = [outfit, width, height, scale].join();
				const fresh = next !== size;
				if (!width || !height || ((paused || isCalm()) && !fresh)) return;
				const [w, h] = fired ? [height, width] : [width, height];
				if (fresh) {
					size = next;
					readAt = 0;
					for (const one of marks ? [screen, marks] : [screen]) {
						one.width = Math.round(w * scale);
						one.height = Math.round(h * scale);
					}
					const around = paddingOf();
					const [above, right, below, left] = around;
					const room = [w - left - right, h - above - below] as const;
					if (isCalm()) made.pose(OUTFITS[outfit], ...room, around);
					else made.set(OUTFITS[outfit], ...room, around);
				}
				if (!isCalm()) made.step(dt);
				const pen = marks?.getContext('2d') ?? null;
				pen?.setTransform(scale, 0, 0, scale, 0, 0);
				pen?.clearRect(0, 0, w, h);
				const ink = marks ? getComputedStyle(marks).color : 'white';
				made.draw(scale, ink, pen, isCalm() ? 0 : dt);
				shown = 'drawn';
				read(now, made.meters);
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

{#snippet side(all: RangeMeter[], first = 0, state = '')}
	<span class="side" class:invisible={!all.length && !state}>
		{#if state}<span class="state">{state}</span>{/if}
		{#each all as { label, text, color, alarm }, at (label)}
			<span class="line" class:alarm>
				<span class="text-orb-highlight">{label}</span>
				<Blocks lit={lit[first + at] ?? 0} tone={alarm ? 'var(--orb-danger)' : color} />
				<span class="text">{text}</span>
			</span>
		{/each}
	</span>
{/snippet}

<div class="flex flex-col gap-2">
	<button
		bind:this={view}
		class={['view game-well', fills ? 'fills' : fired ? 'aspect-2/1' : 'aspect-4/3']}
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
				holder = node;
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
		{#if meters && shown === 'drawn'}
			<span class="lines" aria-hidden="true">
				{@render side(meters.own)}
				{@render side(meters.foe, meters.own.length, meters.state)}
			</span>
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

	.view.fills {
		position: absolute;
		inset: 0;
		height: 100%;
		border: 0;
	}

	.view:disabled {
		cursor: default;
		opacity: 1;
	}

	.view:is(:hover, :focus-visible):not(:disabled) {
		outline: 1px solid var(--orb-border-strong);
	}

	.lines {
		position: absolute;
		inset: auto var(--beside, 0.375rem) 0.25rem var(--before, var(--beside, 0.375rem));
		display: grid;
		grid-template-columns: 1fr 1fr;
		align-items: end;
		gap: clamp(0.5rem, 12%, 6rem);
		color: white;
		font-family: var(--font-display);
		font-size: 0.75rem;
		letter-spacing: 0.02em;
		line-height: 1rem;
		text-align: left;
		pointer-events: none;
	}

	.side {
		position: relative;
		min-width: 0;
	}

	.state {
		position: absolute;
		right: 0;
		bottom: calc(100% + var(--over, 0px));
		color: var(--orb-warning);
		white-space: nowrap;
	}

	.line {
		display: grid;
		grid-template-columns: 2.5rem minmax(0, 1fr) 2.5rem;
		align-items: center;
		gap: 0.25rem;
		white-space: nowrap;
	}

	.text {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}

	.alarm .text {
		color: var(--orb-danger-muted);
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
