<script lang="ts">
	import { untrack } from 'svelte';
	import type { TrafficRate } from '$lib/client/connectionMeter';
	import { GRAPH_HEIGHT, GRAPH_WIDTH } from './frameGraph';
	import type { FrameStats, PerformanceReport } from './frameStats';

	interface Props {
		stats: FrameStats;
		/**
		 * Where it goes in the view: pixels from the right, from the top, and to keep free at the bottom.
		 * Without it, it takes its place among what's around it.
		 */
		at?: { right: number; top: number; bottom: number };
		/** Only the FPS and its graph, without a frame. */
		brief?: boolean;
		/** Adds a button that opens the options. */
		onoptions?: () => void;
	}

	let { stats, at, brief = false, onoptions }: Props = $props();

	type Row = [label: string, value: string | number];
	interface Graph {
		draw(ctx: CanvasRenderingContext2D, x: number, y: number, now: number): void;
	}

	const REFRESH_MS = 500;
	const GRAPH_MS = 50;
	/** Clear of the buttons at the top of the view. */
	const LEAST_TOP = 56;

	const id = $props.id();
	let report = $state.raw<PerformanceReport | null>(untrack(() => stats.report));
	let roomHeight = $state(0);
	let height = $state(0);

	$effect(() => {
		const timer = setInterval(() => (report = stats.report), REFRESH_MS);
		return () => clearInterval(timer);
	});

	const ms = (value: number, digits = 0) => `${value.toFixed(digits)} ms`;
	const traffic = ({ messages, characters }: TrafficRate) =>
		`${messages.toFixed(0)}/s · ${(characters / 1024).toFixed(1)} KB/s`;

	function clock(milliseconds: number): string {
		const seconds = Math.floor(milliseconds / 1000);
		return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
	}

	const pace = ({ frames }: PerformanceReport): Row[] => [
		['FPS', frames.fps],
		['1% low', Math.round(frames.low)],
		['Worst', ms(frames.worst)]
	];
	const work = ({ frames, slowest }: PerformanceReport): Row[] => [
		...(frames.gpu === null ? [] : [['GPU', ms(frames.gpu, 2)] satisfies Row]),
		['Script', ms(frames.script, 1)],
		...slowest.map(([label, time]): Row => [label, ms(time, 1)])
	];
	const scene = ({
		frames,
		canvases,
		megabytes,
		scriptMegabytes,
		scene: { columns, rows, asteroids, particles, zoom, shipLength }
	}: PerformanceReport): Row[] => [
		['Draws', frames.draws],
		['Triangles', frames.triangles.toLocaleString('en-US')],
		['Graphics', `~${megabytes.toFixed(0)} MB`],
		['Canvases', canvases],
		...(scriptMegabytes === null
			? []
			: [['Script memory', `${scriptMegabytes.toFixed(0)} MB`] satisfies Row]),
		['View', `${columns} × ${rows}`],
		['Asteroids', asteroids],
		['Particles', particles],
		['Zoom', `${zoom.toFixed(2)}×`],
		['Ship length', `${Math.round(shipLength)} px`]
	];

	function plot(graph: Graph) {
		return (canvas: HTMLCanvasElement) => {
			const ctx = canvas.getContext('2d')!;
			const draw = () => {
				const sharp = window.devicePixelRatio || 1;
				canvas.width = GRAPH_WIDTH * sharp;
				canvas.height = GRAPH_HEIGHT * sharp;
				ctx.scale(sharp, sharp);
				graph.draw(ctx, 0, 0, performance.now());
			};
			draw();
			const timer = setInterval(draw, GRAPH_MS);
			return () => clearInterval(timer);
		};
	}
</script>

{#snippet facts(rows: Row[], columns = 'sm:grid-cols-2')}
	<dl class={['m-0 grid gap-x-5 text-sm', columns]}>
		{#each rows as [label, value] (label)}
			<div class="flex items-baseline justify-between gap-2">
				<dt class="truncate text-orb-highlight first-letter:uppercase">{label}</dt>
				<dd class="m-0 whitespace-nowrap text-white tabular-nums">{value}</dd>
			</div>
		{/each}
	</dl>
{/snippet}

{#snippet chart(graph: Graph)}
	<div class="my-1 flex justify-end overflow-hidden">
		<canvas
			{@attach plot(graph)}
			class="shrink-0"
			style:width="{GRAPH_WIDTH}px"
			style:height="{GRAPH_HEIGHT}px"
			aria-hidden="true"
		></canvas>
	</div>
{/snippet}

{#snippet frame(style: string | null)}
	{#if report}
		{@const { connection } = report}
		<div
			bind:offsetHeight={height}
			class={[
				'game-frame game-menu pointer-events-auto flex w-80 flex-col',
				style ? 'absolute! max-sm:max-h-[40%]!' : 'max-h-full'
			]}
			role="region"
			aria-labelledby={id}
			{style}
		>
			<div class="flex items-center justify-between gap-2 px-3 pt-2 pb-1">
				<p {id} class="game-label m-0">Performance</p>
				{#if onoptions}
					<button class="game-btn-secondary game-btn-small" onclick={onoptions}>Options</button>
				{/if}
			</div>
			<div class="flex min-h-0 flex-col overflow-x-hidden overflow-y-auto px-3 pb-2">
				<h3 class="game-heading mt-1 mb-1">Frames</h3>
				{@render facts(pace(report))}
				{@render chart(stats.frameGraph)}
				{@render facts(work(report))}
				<h3 class="game-heading mt-2 mb-1">Scene</h3>
				{@render facts(scene(report))}
				<h3 class="game-heading mt-2 mb-1">Connection</h3>
				{#if connection}
					{@render facts([
						['Latency', ms(connection.latency)],
						['Jitter', ms(connection.jitter)],
						['Worst', ms(connection.worst)]
					])}
				{:else}
					<p class="m-0 text-sm text-orb-muted">No connection</p>
				{/if}
				{@render chart(stats.latencyGraph)}
				{#if connection}
					{@render facts([
						['In', traffic(connection.heard)],
						['Out', traffic(connection.sent)],
						['Connected', clock(report.connectedFor)],
						['Drops', connection.drops]
					])}
				{/if}
			</div>
		</div>
	{/if}
{/snippet}

{#if at}
	{@const { right, top, bottom } = at}
	{@const lowest = roomHeight - height - bottom}
	<div
		class="pointer-events-none absolute inset-0"
		role="presentation"
		bind:clientHeight={roomHeight}
		onmousedown={(event) => event.preventDefault()}
	>
		{@render frame(
			`right: ${right}px; top: ${Math.max(LEAST_TOP, Math.min(top, lowest))}px; ` +
				`max-width: calc(100% - ${right + 8}px); ` +
				`max-height: min(36rem, ${roomHeight - bottom - LEAST_TOP}px)`
		)}
	</div>
{:else if brief}
	{#if report}
		<div class="w-full max-w-80">
			<h3 class="game-heading mb-1">Frames</h3>
			{@render facts(pace(report), 'grid-cols-3')}
			{@render chart(stats.frameGraph)}
		</div>
	{/if}
{:else}
	{@render frame(null)}
{/if}
