<script lang="ts">
	import { BAR_THINGS } from '$lib/data/orbitalVelocity/barThings';
	import type {
		BarGuest,
		BarLook,
		BarSpot,
		BarStand,
		BarTalker,
		BarThing
	} from '$lib/types/ovBars';
	import { untrack, type Snippet } from 'svelte';
	import BarPlayer from './BarPlayer.svelte';
	import { darkUntil, paintBar, ROOM, type PaintedBar } from './barPainter';
	import type { Area } from './barFittings';
	import { GUEST } from './barPatron';
	import { isCalm } from './graphics';

	interface Props {
		look: BarLook;
		/** What the bar is called, which its sign says. */
		name: string;
		/** Decides what's on the shelves and who's around. */
		seed: string;
		/** What there is to click, and what it does. */
		spots: Record<BarSpot, { label: string; note?: string; news?: boolean; visit: () => void }>;
		/** The other players who are here. */
		guests: BarGuest[];
		/** Another player was clicked, to play cards with or to watch. */
		onguest: (id: string) => void;
		/** Takes a look at one of the things that are only in some bars. */
		onlook: (id: BarThing) => void;
		/**
		 * What there is to see about one of the things, or what one of the regulars says, by a number
		 * that's always the same one of them. `keep` is there if it can be written down.
		 */
		said: {
			from: BarThing | number;
			line: string;
			keep?: { kept: boolean; write: () => void };
		} | null;
		/** Nobody's looking at the room, as the pilot is talking to someone in front of it. */
		dim: boolean;
		/** The pilot is listening in, so there's nothing to click. */
		listening: boolean;
		/** Which of the talkers they're listening to. */
		talker: number | null;
		/** The room itself was double-clicked, not someone or something in it. */
		onswitch?: () => void;
		/**
		 * What's in front of the room, which its colors reach too, for how large the picture is, where
		 * its table ends and where in the window everyone is who could be talking.
		 */
		children: Snippet<
			[
				size: {
					pixel: number;
					width: number;
					tableEnd: number;
					talkers: BarTalker[];
					/** How wide each line of a list to the left of the room can be, and how high it is, in the screen's pixels. */
					lines: number[];
					high: number;
				}
			]
		>;
	}

	let {
		look,
		name,
		seed,
		spots,
		guests,
		onguest,
		onlook,
		said,
		dim,
		listening,
		talker,
		onswitch,
		children
	}: Props = $props();

	const TICK_MS = 100;
	/** How long the window has to keep its size before the room is drawn to fit it. */
	const SETTLE_MS = 150;

	let canvas: HTMLCanvasElement;
	let view: HTMLElement;
	let width = $state(0);
	let height = $state(0);
	let bar = $state.raw<PaintedBar | null>(null);

	/** The picture that what's in front of the room is drawn for, whose pixels are larger. */
	const NEAR = { width: 330, height: 174 };

	/** How many of the screen's pixels one of the picture's is across, for a picture that fits. */
	const fitting = (picture: typeof ROOM) =>
		Math.max(2, Math.min(6, Math.floor(Math.min(height / picture.height, width / picture.width))));
	let pixel = $derived(fitting(ROOM));
	let near = $derived(fitting(NEAR));
	let columns = $derived(Math.max(ROOM.width, Math.ceil(width / pixel)));
	let rows = $derived(Math.max(ROOM.height, Math.ceil(height / pixel)));

	let heard = $derived(listening && talker !== null ? bar?.talkers[talker] : null);
	/** The room under whoever is talking that the table and what's on it need, in the screen's pixels. */
	const FRONT = 180;
	/** How far the room reaches past the window, in the screen's pixels. */
	let spare = $derived({
		x: Math.max(0, ROOM.width * pixel - width),
		y: Math.max(0, ROOM.height * pixel - height)
	});
	/** Whoever is talking has to be in view, over the table. The room only moves along with them where it doesn't fit. */
	let shift = $derived.by(() => {
		if (!listening || !bar) return { x: 0, y: 0 };
		const { x, y } = heard ?? bar.talkers[0];
		const lowest = spare.y ? y : Math.max(...bar.talkers.map(({ y }) => y));
		return {
			x: Math.max(0, Math.min(spare.x, x * pixel - width / 2)),
			y: Math.max(0, lowest * pixel - height + FRONT)
		};
	});

	/** The list in the dark to the left of the room: how far it is from the window's top and left, how high a line is, how narrow one can get, and how many there are. */
	const LIST = { top: 8, left: 20, high: 20, narrow: 90, least: 2, most: 8 };
	let lines = $derived.by(() => {
		const found: number[] = [];
		while (found.length < LIST.most) {
			const down = LIST.top + (found.length + 1) * LIST.high + spare.y / 2;
			const wide = darkUntil(columns, down / pixel) * pixel - LIST.left;
			if (wide < LIST.narrow && found.length >= LIST.least) break;
			found.push(Math.max(LIST.narrow, Math.min(wide, width * 0.4)));
		}
		return found;
	});

	/** Where the talkers are in the window, in the larger pixels of what's in front. */
	let talkers = $derived(
		(bar?.talkers ?? []).map(({ seat, x, y }) => ({
			seat,
			x: (x * pixel - shift.x) / near,
			y: (y * pixel - shift.y) / near
		}))
	);

	/** Where the thing that something's said about is, or whoever says it. */
	let source = $derived.by(() => {
		if (!said || !bar) return null;
		const { from } = said;
		if (typeof from !== 'number') return bar.things.find(({ id }) => id === from)?.area;
		const { x, y } = bar.talkers[from % bar.talkers.length];
		return { x, y, width: 0 };
	});

	$effect(() => {
		const table = bar?.spots.puck;
		const center = table ? (table.x + table.width / 2) * pixel : 0;
		const foot = table ? (table.y + table.height) * pixel : 0;
		const available = view.clientHeight;
		const tableHeight = (table?.height ?? 0) * pixel;
		const foreground = Math.max(0, (260 - available) * 0.65);
		const below = Math.max(32, Math.min(32 + foreground, available - tableHeight - 8));
		view.scrollLeft = listening ? 0 : Math.max(0, center + 62 - view.clientWidth);
		view.scrollTop = listening ? 0 : Math.max(spare.y / 2, foot + below - available);
	});

	/** Everyone in the part of the room they're in, as far as there's a place for them. The card table has four chairs, and more than that aren't drawn. */
	let placed = $derived.by(() => {
		if (!bar) return [];
		const left = structuredClone(bar.stands);
		return guests.flatMap((guest) => {
			const full = !left[guest.stand].length && guest.stand !== 'cards';
			const stand: BarStand = full ? 'room' : guest.stand;
			const place = left[stand].shift();
			return place ? [{ ...guest, place, sitting: stand === 'talk' || stand === 'cards' }] : [];
		});
	});

	$effect(() => {
		if (!width || !height) return;
		const wanted = [look, name, seed, columns, rows] as const;
		const paint = () => (bar = paintBar(...wanted));
		const timer = setTimeout(paint, untrack(() => bar) ? SETTLE_MS : 0);
		return () => clearTimeout(timer);
	});

	$effect(() => {
		if (!bar) return;
		const { still, movers } = bar;
		const ctx = canvas.getContext('2d')!;
		canvas.width = still.width;
		canvas.height = still.height;
		let tick = 0;
		const draw = () => {
			ctx.clearRect(0, 0, still.width, still.height);
			ctx.drawImage(still, 0, 0);
			for (const move of movers) move(ctx, tick);
			tick++;
		};
		draw();
		if (dim || isCalm()) return;
		const timer = setInterval(draw, TICK_MS);
		return () => clearInterval(timer);
	});
</script>

{#snippet spot(
	kind: string,
	area: Area,
	label: string,
	visit: () => void,
	note?: string,
	news?: boolean
)}
	<button
		class={['spot', kind]}
		style:left="{area.x * pixel}px"
		style:top="{area.y * pixel}px"
		style:width="{area.width * pixel}px"
		style:height="{area.height * pixel}px"
		onclick={visit}
	>
		<span class="tag">
			<span class="game-text text-lg leading-tight text-white">{label}</span>
			{#if note}
				<span class={news ? 'text-white' : 'text-orb-highlight'}>{note}</span>
			{/if}
		</span>
	</button>
{/snippet}

<div
	class="scene relative isolate flex min-h-0 flex-1 flex-col overflow-hidden"
	role="presentation"
	ondblclick={({ target }) => {
		if (!(target as Element).closest('button, article')) onswitch?.();
	}}
	style:--pixel="{near}px"
	style:--neon={look.palette.neon}
	bind:clientWidth={width}
	bind:clientHeight={height}
>
	<div
		bind:this={view}
		class={[
			'absolute inset-0',
			listening && 'isolate',
			dim || listening || !(spare.x || spare.y) ? 'overflow-hidden' : 'overflow-auto'
		]}
	>
		<div
			class={['moved relative', spare.y && 'mb-40']}
			style:width="{columns * pixel}px"
			style:height="{rows * pixel}px"
			style:--pixel="{pixel}px"
			style:transform={shift.x || shift.y ? `translate(${-shift.x}px, ${-shift.y}px)` : undefined}
		>
			<canvas
				bind:this={canvas}
				class={['picture block size-full', dim && 'dim']}
				aria-hidden="true"
			></canvas>
			{#if bar && !dim}
				{#if !listening}
					{#each bar.things as { id, area } (id)}
						{@render spot('thing', area, BAR_THINGS[id].label, () => {
							bar?.react(id);
							onlook(id);
						})}
					{/each}
					{#each Object.entries(spots) as [id, { label, note, news, visit }] (id)}
						{@render spot(id, bar.spots[id as BarSpot], label, visit, note, news)}
					{/each}
				{/if}
				{#each placed as { id, name, helmet, doing, busy, watchable, place: [x, y], sitting } (id)}
					<button
						class="guest"
						disabled={(busy && !watchable) || listening}
						onclick={() => onguest(id)}
						style:left="{(x - GUEST.width / 2) * pixel}px"
						style:top="{(y - GUEST.height) * pixel}px"
						style:z-index={y}
					>
						<BarPlayer {helmet} palette={look.palette} {sitting} />
						<span class="tag" style:bottom="{(sitting ? GUEST.bust : GUEST.height) * pixel}px">
							<span class="game-text text-(--game-pilot)">{name}</span>
							<span class="doing text-orb-highlight">{doing}</span>
							{#if (!busy || watchable) && !listening}
								<span class="doing text-white">
									{watchable ? 'Click to watch their game' : 'Click to ask for a card game'}
								</span>
							{/if}
						</span>
					</button>
				{/each}
				{#if heard}
					<div
						class="hush"
						style:transform="translate({heard.x * pixel}px, {(heard.y + 8) * pixel}px)"
						aria-hidden="true"
					></div>
				{/if}
				{#if said && source && !listening}
					<p
						class="said game-text"
						style:left="clamp(9rem, {(source.x + source.width / 2) * pixel}px, 100% - 9rem)"
						style:top="{(source.y - 10) * pixel}px"
						role="status"
					>
						{#if said.keep}
							{@const { kept, write } = said.keep}
							<button class="game-keep" aria-disabled={kept} onclick={() => kept || write()}>
								{said.line}
								<span
									class={['mt-1 block text-base', kept ? 'text-orb-muted' : 'text-orb-highlight']}
								>
									{kept ? '✓ In your notes' : '+ Write it down'}
								</span>
							</button>
						{:else}
							{said.line}
						{/if}
					</p>
				{/if}
			{/if}
		</div>
	</div>
	{#if bar}
		{@render children({
			pixel: near,
			width: Math.ceil(width / near),
			tableEnd: Math.min(Math.floor((bar.tableEnd * pixel) / near), Math.ceil(width / near)),
			talkers,
			lines,
			high: LIST.high
		})}
	{/if}
</div>

<style>
	.scene {
		background: var(--orb-bg-deep);
	}

	.picture {
		image-rendering: pixelated;
		transition: opacity var(--game-ease);
	}

	.dim {
		opacity: 0.2;
	}

	.moved {
		transition: transform 0.6s ease;
	}

	.hush {
		position: absolute;
		z-index: 350;
		top: -100rem;
		left: -100rem;
		width: 200rem;
		height: 200rem;
		background: radial-gradient(
			circle,
			transparent 3.5rem,
			color-mix(in srgb, var(--orb-bg-deep) 74%, transparent) 13rem
		);
		pointer-events: none;
		transition: transform 0.6s ease;
	}

	.spot {
		position: absolute;
		padding: 0;
		border: 0;
		background: none;
	}

	.spot::before {
		content: '';
		position: absolute;
		inset: -12%;
		background: radial-gradient(
			closest-side,
			color-mix(in srgb, var(--neon) 45%, transparent),
			transparent
		);
		mix-blend-mode: screen;
		opacity: 0;
		transition: opacity var(--game-ease);
	}

	.spot:is(:hover, :focus-visible)::before {
		opacity: 1;
	}

	.tag {
		position: absolute;
		z-index: 300;
		bottom: 100%;
		left: 50%;
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 0.125rem 0.625rem;
		border: 1px solid transparent;
		background: color-mix(in srgb, var(--orb-bg-deep) 78%, transparent);
		font-size: 0.9375rem;
		line-height: 1.25;
		white-space: nowrap;
		transform: translateX(-50%);
	}

	.spot:is(:hover, :focus-visible) .tag {
		border-color: var(--neon);
		background: var(--orb-bg-deep);
	}

	.guest {
		position: absolute;
		padding: 0;
		border: 0;
		background: none;
		opacity: 1;
	}

	.guest .tag {
		padding-inline: 0.375rem;
	}

	.guest:is(:hover, :focus-visible) {
		z-index: 400 !important;
	}

	.guest:is(:hover, :focus-visible) .tag {
		border-color: var(--game-pilot);
		background: var(--orb-bg-deep);
	}

	.guest:not(:hover, :focus-visible) .doing {
		position: absolute;
		clip-path: inset(50%);
	}

	.cards .tag {
		bottom: -1.25rem;
	}

	.spot.puck {
		z-index: 2;
	}

	.puck .tag {
		top: 100%;
		bottom: auto;
	}

	.dice .tag {
		bottom: 14%;
	}

	.thing .tag,
	.radio .tag {
		opacity: 0;
	}

	.spot:is(:hover, :focus-visible) .tag {
		opacity: 1;
	}

	.said {
		position: absolute;
		z-index: 401;
		width: max-content;
		max-width: 17rem;
		margin: 0;
		padding: 0.5rem 0.875rem;
		border: 1px solid var(--neon);
		background: var(--orb-bg-deep);
		color: white;
		font-size: 1.125rem;
		line-height: 1.3;
		pointer-events: none;
		transform: translate(-50%, -100%);
	}

	.said button {
		pointer-events: auto;
	}

	@media (prefers-reduced-motion: reduce) {
		.moved,
		.hush {
			transition: none;
		}
	}
</style>
