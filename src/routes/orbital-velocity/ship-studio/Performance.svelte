<script lang="ts" module>
	export const DETAILS = [
		['Full', 'Every part, as the game draws it up close'],
		['Medium', 'What the game draws when a ship is smaller on screen'],
		['Simple', 'What the game draws when a ship is tiny on screen'],
		['As in game', 'Switches by the size on screen, so zoom out to see it change']
	] as const;
	export type Detail = (typeof DETAILS)[number][0];
</script>

<script lang="ts">
	import { untrack } from 'svelte';
	import { GRAPH_HEIGHT, GRAPH_WIDTH } from '../frameGraph';
	import type { FrameStats } from '../frameStats';

	interface Props {
		stats: FrameStats;
		/** Null where the game picks, as in a test flight. */
		detail: Detail | null;
		ondetail: (detail: Detail) => void;
		wireframe: boolean;
		onwireframe: (wireframe: boolean) => void;
		/** Whether the view draws all the time, which the FPS needs. */
		running: boolean;
		onrunning: () => void;
	}

	let { stats, detail, ondetail, wireframe, onwireframe, running, onrunning }: Props = $props();

	const GRAPH_MS = 50;
	const REFRESH_MS = 500;
	let frames = $state.raw(untrack(() => ({ ...stats.summary })));

	$effect(() => {
		const timer = setInterval(() => (frames = { ...stats.summary }), REFRESH_MS);
		return () => clearInterval(timer);
	});

	const ms = (value: number) => `${value.toFixed(1)} ms`;

	function plot(canvas: HTMLCanvasElement) {
		const ctx = canvas.getContext('2d')!;
		const timer = setInterval(() => {
			const sharp = window.devicePixelRatio || 1;
			canvas.width = GRAPH_WIDTH * sharp;
			canvas.height = GRAPH_HEIGHT * sharp;
			ctx.scale(sharp, sharp);
			stats.frameGraph.draw(ctx, 0, 0, performance.now());
		}, GRAPH_MS);
		return () => clearInterval(timer);
	}
</script>

<div class="panel" role="group" aria-label="Performance">
	{#if detail}
		<div class="row" role="group" aria-label="Drawn as">
			<button aria-pressed={!wireframe} onclick={() => onwireframe(false)}>Solid</button>
			<button
				title="Only the edges of the model, so you can see through it (Z)"
				aria-pressed={wireframe}
				onclick={() => onwireframe(true)}
			>
				Wireframe
			</button>
		</div>
		<div class="row" role="group" aria-label="Detail">
			{#each DETAILS as [name, about] (name)}
				<button title={about} aria-pressed={detail === name} onclick={() => ondetail(name)}>
					{name}
				</button>
			{/each}
		</div>
	{/if}
	{#if running}
		<dl>
			<div><dt>FPS</dt><dd>{frames.fps}</dd></div>
			<div title="The average of the slowest 1% of frames"><dt>1% low</dt><dd>{Math.round(frames.low)}</dd></div>
			<div title="The page's own work for each frame"><dt>Script</dt><dd>{ms(frames.script)}</dd></div>
			{#if frames.gpu !== null}
				<div title="The graphics chip's work for each frame"><dt>GPU</dt><dd>{ms(frames.gpu)}</dd></div>
			{/if}
		</dl>
		<canvas
			{@attach plot}
			style:width="{GRAPH_WIDTH}px"
			style:height="{GRAPH_HEIGHT}px"
			aria-hidden="true"
		></canvas>
	{/if}
	{#if detail}
		<div class="row">
			<button
				title="Draws all the time to measure it. Off, the view only draws when something changes."
				aria-pressed={running}
				onclick={onrunning}
			>
				FPS meter
			</button>
		</div>
	{/if}
</div>

<style>
	.panel {
		display: grid;
		justify-items: start;
		gap: 0.375rem;
		font-size: 0.75rem;
	}

	.row {
		display: flex;
		gap: 1px;
	}

	button {
		border: 0;
		background: #0c2034;
		padding: 0.25rem 0.625rem;
		color: #66ccff;
		font: inherit;
		cursor: pointer;
	}

	button:first-child {
		border-radius: 4px 0 0 4px;
	}

	button:last-child {
		border-radius: 0 4px 4px 0;
	}

	button:only-child {
		border-radius: 4px;
	}

	button:is(:hover, :focus-visible) {
		outline: none;
		background: #174466;
	}

	button[aria-pressed='true'] {
		background: #66ccff;
		color: #04121f;
	}

	dl {
		display: flex;
		margin: 0;
		gap: 1rem;
	}

	dl div {
		display: flex;
		gap: 0.375rem;
	}

	dt {
		color: #a5bfd4;
	}

	dd {
		min-width: 1.5rem;
		margin: 0;
		color: white;
		font-variant-numeric: tabular-nums;
	}
</style>
