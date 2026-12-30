<script lang="ts">
	import { figureOf } from '$lib/data/orbitalVelocity/barRooms';
	import type { BarGuest, BarPalette, BarPerson } from '$lib/types/ovBars';
	import type { Snippet } from 'svelte';
	import BarPatron from './BarPatron.svelte';
	import BarPlayers from './BarPlayers.svelte';
	import { drawTable, LEAN, PATRON, TABLE_TOP } from './barPatron';

	interface Props {
		description: string;
		palette: BarPalette;
		/** Everyone there is to talk to, or null until the server has said who's here. */
		people: BarPerson[] | null;
		/** The one the pilot is talking to, by their ID. */
		picked: string | null;
		onpick: (id: string) => void;
		/** How many of the screen's pixels one of the picture's is across. */
		pixel: number;
		/** How wide the window is and how far the table reaches into it, in the picture's pixels. */
		width: number;
		tableEnd: number;
		/** What the pilot goes by, and the other players who are here. */
		me: string;
		guests: BarGuest[];
		/** How wide each line of the list of players can be, and how high it is, in the screen's pixels. */
		lines: number[];
		high: number;
		/** The talk with the one who's picked. */
		children?: Snippet;
	}

	let {
		description,
		palette,
		people,
		picked,
		onpick,
		pixel,
		width,
		tableEnd,
		me,
		guests,
		lines,
		high,
		children
	}: Props = $props();

	/** How close together people sit, and how far apart, in the picture's pixels. */
	const SEAT = { least: 46, most: 62 };
	/** How far from the window's edge the first of them sits. */
	const MARGIN = 7;
	/** The room under the table's edge for two lines of text, in the screen's. */
	const FRONT = 50;
	/** And at its end for the buttons to the rest of the row. */
	const TURN = 78;

	/** The one the pilot is pointing at. */
	let near = $state<string | null>(null);
	let start = $state(0);

	let low = $derived(!!picked);
	let long = $derived(picked ? width : tableEnd);
	let crowded = $derived((people?.length ?? 0) * SEAT.least > long - 6);
	/** Where the buttons for the rest of the row start, if they're needed. */
	let end = $derived(crowded ? long - Math.ceil(TURN / pixel) : long);
	let seats = $derived(Math.max(1, Math.floor((end - MARGIN) / SEAT.least)));
	let from = $derived(Math.max(0, Math.min(start, (people?.length ?? 0) - seats)));
	let sat = $derived(people?.slice(from, from + seats) ?? []);
	let wide = $derived(Math.min(SEAT.most, Math.floor((end - MARGIN) / Math.max(1, sat.length))));
	let shown = $derived(people?.find(({ id }) => id === near));

	let head = $derived(PATRON.table - (low ? LEAN + 6 : 0));
	let front = $derived(TABLE_TOP + 1 + Math.ceil(FRONT / pixel));
</script>

<div
	class={[
		'relative z-1 flex min-h-0 flex-1 flex-col',
		picked ? 'overflow-y-auto px-4 pt-4 sm:px-5' : 'pointer-events-none p-4 sm:p-5'
	]}
>
	{#if picked}
		{@render children?.()}
	{:else}
		<div class="about flex items-start justify-between gap-4">
			<BarPlayers {me} {guests} {lines} {high} />
			<div class="max-w-68 min-w-0 text-right text-white">
				{#if shown}
					<p class="game-text m-0 text-xl leading-tight">{shown.name}</p>
					<p class="m-0 mt-1">{shown.look}</p>
				{:else}
					<p class="m-0">{description}</p>
				{/if}
			</div>
		</div>
	{/if}
</div>
<div class="row relative shrink-0" style:height="{(head + front) * pixel}px">
	<canvas
		class="table absolute bottom-0 left-0 max-w-none"
		style:width="{(width + 1) * pixel}px"
		style:height="{front * pixel}px"
		width={width + 1}
		height={front}
		aria-hidden="true"
		{@attach (canvas) =>
			drawTable(canvas.getContext('2d')!, palette, width + 1, front, picked ? width + 1 : tableEnd)}
	></canvas>
	{#if sat.length}
		<ul class="m-0 list-none p-0" aria-label="People to talk to">
			{#each sat as { id, name, look, wants, mission, helmet }, index (id)}
				<li
					class={['patron m-0', picked && picked !== id && 'aside']}
					style:left="{(MARGIN + index * wide) * pixel}px"
					style:width="{wide * pixel}px"
				>
					<button
						aria-pressed={picked === id}
						onclick={() => onpick(id)}
						onpointerenter={() => (near = id)}
						onpointerleave={() => (near = null)}
						onfocus={() => (near = id)}
						onblur={() => (near = null)}
					>
						<span
							class="figure"
							style:top="{(head - PATRON.table) * pixel}px"
							style:left="{((wide - PATRON.width) / 2) * pixel}px"
						>
							<BarPatron
								figure={figureOf(name, look, helmet)}
								{palette}
								near={near === id || picked === id}
								{low}
							/>
						</span>
						<span class="name" style:top="{(head + TABLE_TOP + 1) * pixel}px">
							<span class="game-text block truncate text-lg leading-snug text-white">{name}</span>
							<span
								class={['block truncate', mission ? 'text-(--game-mission)' : 'text-orb-highlight']}
							>
								{wants}
							</span>
						</span>
					</button>
				</li>
			{/each}
		</ul>
		{#if people && crowded}
			<div class="more" style:left="{end * pixel}px">
				<button
					class="game-btn-secondary game-btn-small"
					disabled={!from}
					aria-label="People further left"
					onclick={() => (start = Math.max(0, from - seats))}>◀</button
				>
				<button
					class="game-btn-secondary game-btn-small"
					disabled={from + seats >= people.length}
					aria-label="People further right"
					onclick={() => (start = from + seats)}>▶</button
				>
			</div>
		{/if}
	{:else}
		<p
			class="name nobody m-0 text-lg text-white"
			style:top="{(head + TABLE_TOP + 2) * pixel}px"
			style:width="{tableEnd * pixel}px"
			role="status"
		>
			{people ? 'Nobody here is looking for a pilot right now.' : 'Looking around the room.'}
		</p>
	{/if}
</div>

<style>
	.about {
		text-shadow:
			2px 2px 0 var(--orb-bg-deep),
			-2px 2px 0 var(--orb-bg-deep),
			2px -2px 0 var(--orb-bg-deep),
			-2px -2px 0 var(--orb-bg-deep),
			2px 0 0 var(--orb-bg-deep),
			-2px 0 0 var(--orb-bg-deep),
			0 2px 0 var(--orb-bg-deep),
			0 -2px 0 var(--orb-bg-deep),
			4px 4px 0 var(--orb-bg-deep);
	}

	.row {
		pointer-events: none;
	}

	.table {
		image-rendering: pixelated;
	}

	.patron,
	.patron button {
		position: absolute;
		top: 0;
		bottom: 0;
	}

	.patron button {
		inset-inline: 0;
		padding: 0;
		border: 0;
		background: none;
		pointer-events: auto;
	}

	.figure {
		position: absolute;
		pointer-events: none;
		transition: filter var(--game-ease);
	}

	.aside button:not(:hover, :focus-visible) .figure {
		filter: brightness(0.5);
	}

	.name {
		position: absolute;
		right: 0.125rem;
		left: 0.125rem;
		padding-top: 0.125rem;
		font-size: 0.9375rem;
		line-height: 1.25;
		text-align: center;
	}

	.nobody {
		left: 0;
		font-size: 1.0625rem;
	}

	.patron button:is(:hover, :focus-visible) .name > :first-child {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.25rem;
	}

	.more {
		position: absolute;
		bottom: 0.625rem;
		display: flex;
		gap: 0.25rem;
		pointer-events: auto;
	}
</style>
