<script lang="ts">
	import { HUMAN_HEIGHT } from '$lib/data/orbitalVelocity/humanHeight';
	import type { Pose, Reach } from './shipReach';
	import GameWindow from './ui/GameWindow.svelte';
	import Human from './ui/Human.svelte';

	interface Props {
		name: string;
		/** Measures the ship posed `as`, with `detail` pixels to its length. */
		measure: (as: Pose, detail: number) => Reach;
		/** Draws the ship posed `as` onto `canvas`, at `scale` pixels a unit. */
		print: (canvas: HTMLCanvasElement, reach: Reach, scale: number, as: Pose) => void;
		/** Fills the box it's in, such as a showroom's stage, in place of a window of its own. */
		inset?: boolean;
		/** Esc is the caller's to handle. */
		onclose: () => void;
	}

	let { name, measure, print, inset = false, onclose }: Props = $props();

	const LEVEL = Math.PI / 2;
	/**
	 * The sides the ship can be seen from, clockwise around it from above. `at` is where the
	 * camera's button sits around the ship in the top view, which has the nose up.
	 */
	const VIEWS = [
		{ id: 'front', name: 'Front', pose: { angle: Math.PI, tilt: LEVEL }, at: 'top', arrow: '▼' },
		{
			id: 'right',
			name: 'Right side',
			pose: { angle: LEVEL, tilt: LEVEL },
			at: 'right',
			arrow: '◀'
		},
		{ id: 'back', name: 'Back', pose: { angle: 0, tilt: LEVEL }, at: 'bottom', arrow: '▲' },
		{ id: 'left', name: 'Left side', pose: { angle: -LEVEL, tilt: LEVEL }, at: 'left', arrow: '▶' }
	] as const;
	const TOP: Pose = { angle: 0, tilt: 0 };
	/** Pixels the top view gets across, and pixels a ship's length when measuring it. */
	const COMPASS = 56;
	const FINE = 1024;

	/** Room around the chart for the measurements and the top view, in pixels. */
	const PAD = { left: 136, right: 110, top: 48, bottom: 64 };
	/** The least pixels between grid lines before they go to ten times as far apart. */
	const FINEST_GRID = 10;

	let width = $state(0);
	let height = $state(0);
	let canvas = $state<HTMLCanvasElement>();
	let above = $state<HTMLCanvasElement>();
	let viewing = $state(0);
	const view = $derived(VIEWS[viewing]);

	const reach = $derived.by(() => {
		void name;
		return measure(view.pose, FINE);
	});
	const topReach = $derived.by(() => {
		void name;
		return measure(TOP, 160);
	});
	const topScale = $derived(
		COMPASS / Math.max(topReach.left + topReach.right, topReach.top + topReach.bottom)
	);

	const wide = $derived(reach.left + reach.right);
	const tall = $derived(reach.top + reach.bottom);
	const gap = HUMAN_HEIGHT * 0.6;

	/** Pixels a unit, so that the person and the ship both fit. */
	const unit = $derived(
		Math.max(
			0,
			Math.min(
				(width - PAD.left - PAD.right) / (HUMAN_HEIGHT + gap + wide),
				(height - PAD.top - PAD.bottom) / Math.max(tall, HUMAN_HEIGHT)
			)
		)
	);
	const person = $derived(HUMAN_HEIGHT * unit);
	/** Where the ship's left side and the ground are, in pixels. */
	const start = $derived(
		PAD.left + (width - PAD.left - PAD.right - (HUMAN_HEIGHT + gap + wide) * unit) / 2
	);
	const ground = $derived(
		PAD.top + (height - PAD.top - PAD.bottom + Math.max(tall, HUMAN_HEIGHT) * unit) / 2
	);
	const personLeft = $derived(start + (wide + gap) * unit);
	const grid = $derived.by(() => {
		let step = person;
		while (step && step < FINEST_GRID) step *= 10;
		return step;
	});

	const heights = (units: number) =>
		(units / HUMAN_HEIGHT).toLocaleString('en-US', { maximumFractionDigits: 1 });

	$effect(() => {
		if (canvas && unit) print(canvas, reach, unit * (window.devicePixelRatio || 1), view.pose);
	});

	$effect(() => {
		if (above) print(above, topReach, topScale * (window.devicePixelRatio || 1), TOP);
	});
</script>

{#snippet chart()}
	<div
		class={['chart relative flex-1 overflow-hidden', inset ? 'min-h-0' : 'min-h-72']}
		bind:clientWidth={width}
		bind:clientHeight={height}
		style:--grid="{grid}px"
		style:background-position="{personLeft}px {ground}px"
	>
		<div class="compass absolute top-3 left-3 z-10" role="group" aria-label="Side to see it from">
			<canvas
				bind:this={above}
				class="absolute top-1/2 left-1/2 -translate-1/2"
				style:width="{(topReach.left + topReach.right) * topScale}px"
				style:height="{(topReach.top + topReach.bottom) * topScale}px"
				aria-hidden="true"
			></canvas>
			{#each VIEWS as { id, name: side, at, arrow }, i (id)}
				<button
					class="eye absolute {at}"
					aria-label={side}
					title={side}
					aria-pressed={viewing === i}
					onclick={() => (viewing = i)}>{arrow}</button
				>
			{/each}
		</div>
		{#if unit}
			<div class="ground absolute inset-x-0" style:top="{ground}px"></div>
			<button
				class="turn absolute"
				style:left="{start}px"
				style:top="{ground - tall * unit}px"
				style:width="{wide * unit}px"
				style:height="{tall * unit}px"
				aria-label="Turn to the {VIEWS[(viewing + 1) % VIEWS.length].name.toLowerCase()}"
				title="Turn"
				onclick={() => (viewing = (viewing + 1) % VIEWS.length)}
			>
				<canvas bind:this={canvas} class="size-full" aria-hidden="true"></canvas>
			</button>
			<div
				class="measure-tall absolute"
				style:left="{personLeft + person + 12}px"
				style:top="{ground - tall * unit}px"
				style:height="{tall * unit}px"
			>
				<span class="absolute top-1/2 left-3 -translate-y-1/2 text-sm whitespace-nowrap text-white"
					>{heights(tall)} HH</span
				>
			</div>
			<div
				class="measure-wide absolute"
				style:left="{start}px"
				style:top="{ground + 14}px"
				style:width="{wide * unit}px"
			>
				<span class="absolute top-2 left-1/2 -translate-x-1/2 text-sm whitespace-nowrap text-white"
					>{heights(wide)} HH</span
				>
			</div>
			<div
				class="person absolute"
				style:left="{personLeft}px"
				style:top="{ground - person}px"
				style:width="{person}px"
				style:height="{person}px"
			>
				<Human class="absolute bottom-0 left-1/2 h-full -translate-x-1/2 text-white" />
				<span class="absolute bottom-full left-0 mb-1 text-xs whitespace-nowrap text-orb-highlight"
					>1 HH</span
				>
			</div>
		{/if}
	</div>
{/snippet}

{#snippet status()}
	{view.name}: {heights(tall)} HH tall and {heights(wide)} HH across. Each square is {Math.round(
		grid / person
	)} HH.
{/snippet}

{#if inset}
	<div
		class="absolute inset-0 z-10 flex flex-col bg-bg-deep"
		role="group"
		aria-label="The {name} next to a person"
	>
		<button
			class="game-btn-secondary game-btn-icon absolute! top-3 right-3 z-10"
			aria-label="Close"
			title="Close (Esc)"
			onclick={onclose}>✕</button
		>
		{@render chart()}
		<p class="m-0 border-t border-border-faint px-4 py-2 text-sm text-orb-muted">
			{@render status()}
		</p>
	</div>
{:else}
	<GameWindow title={name} kicker="Human Height" size="full" tall flush {onclose} {status}>
		{@render chart()}
	</GameWindow>
{/if}

<style>
	.chart {
		--line: color-mix(in srgb, var(--orb-highlight) 14%, transparent);
		background-image:
			linear-gradient(to right, var(--line) 1px, transparent 1px),
			linear-gradient(to bottom, var(--line) 1px, transparent 1px);
		background-size: var(--grid) var(--grid);
	}

	.compass {
		width: 7rem;
		height: 7rem;
		border: 1px solid var(--orb-border);
		background: color-mix(in srgb, black 55%, transparent);
	}

	.eye {
		display: grid;
		place-items: center;
		width: 1.5rem;
		height: 1.5rem;
		padding: 0;
		border: 1px solid var(--orb-border);
		background: var(--orb-bg-deep, black);
		color: var(--orb-muted);
		font-size: 0.75rem;
		line-height: 1;
	}

	.eye:is(:hover, :focus-visible) {
		border-color: var(--orb-highlight);
		color: white;
	}

	.eye[aria-pressed='true'] {
		border-color: var(--orb-highlight);
		background: var(--orb-highlight);
		color: black;
	}

	.eye.top {
		top: -1px;
		left: 50%;
		translate: -50% 0;
	}

	.eye.bottom {
		bottom: -1px;
		left: 50%;
		translate: -50% 0;
	}

	.eye.left {
		top: 50%;
		left: -1px;
		translate: 0 -50%;
	}

	.eye.right {
		top: 50%;
		right: -1px;
		translate: 0 -50%;
	}

	.turn {
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
	}

	.turn:hover canvas {
		filter: brightness(1.15);
	}

	.turn:focus-visible {
		outline: 1px solid var(--orb-highlight);
	}

	.ground {
		height: 1px;
		background: var(--orb-highlight);
	}

	.person {
		outline: 1px solid var(--orb-highlight);
	}

	.measure-tall {
		width: 8px;
		border: 1px solid var(--orb-muted);
		border-left: 0;
	}

	.measure-wide {
		height: 8px;
		border: 1px solid var(--orb-muted);
		border-top: 0;
	}
</style>
