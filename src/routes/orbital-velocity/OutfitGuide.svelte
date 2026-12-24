<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { fade } from 'svelte/transition';
	import { afterPaint } from '$lib/client/afterPaint';
	import { AMMO, ammoOf } from '$lib/data/orbitalVelocity/ammo';
	import { outfitGuide, type GuideEntry } from '$lib/data/orbitalVelocity/outfitGuide';
	import { outfitIcon } from '$lib/data/orbitalVelocity/outfitIcons';
	import { damageRate, rangeOf } from '$lib/data/orbitalVelocity/weapons';
	import { toHex } from '$lib/orbitalVelocity/colors';
	import type { OutfitId, Weapon } from '$lib/types/orbitalVelocity';
	import { isCalm } from './graphics';
	import { drawOutfitPoster } from './outfitPoster';
	import { OutfitRange } from './outfitRange';
	import { nextFrame } from './pause';
	import { Stage } from './stage';
	import { SHAPES } from './ui/AmmoIcon.svelte';
	import EntryDetails from './ui/EntryDetails.svelte';
	import Gauges, { type Gauge } from './ui/Gauges.svelte';
	import PrevNext from './ui/PrevNext.svelte';
	import ScreenHeader from './ui/ScreenHeader.svelte';
	import { viewScale } from './view';

	/** How wide the view has to be for the details to go beside the items. */
	const WIDE = 900;
	/** The most height of a tile for its width, and its height where the items scroll. */
	const TALLEST = 0.95;
	const SHAPE = 0.84;
	/** The least height of a tile, and the least size that has room for a name. */
	const LOWEST = 44;
	const NAMED = { width: 60, height: 50 };
	/** Pixels between tiles, between groups, and across the names of groups when they're beside the tiles. */
	const GAP = 4;
	const BETWEEN = 9;
	const LABEL = 88;
	/** Pixels across the pictures of weapons are drawn, whatever size they're shown at. */
	const PICTURE = 120;
	/** Share of loading that comes before those pictures, and how many of them are drawn in a frame. */
	const LOADED = 0.6;
	const AT_ONCE = 3;
	/** Milliseconds the pointer rests on a tile before it's shown, so crossing others on the way doesn't count. */
	const REST = 90;

	interface Props {
		onclose: () => void;
	}

	let { onclose }: Props = $props();

	const groups = outfitGuide();
	const entries = groups.flatMap((group) => group.entries);
	const places = new Map(entries.map(({ outfit }, index) => [outfit.id, index]));
	const highest = (read: (weapon: Weapon) => number) =>
		Math.max(...entries.map(({ weapon }) => (weapon ? read(weapon) : 0)));
	const MOST = {
		shield: highest((weapon) => damageRate(weapon).shield),
		hull: highest((weapon) => damageRate(weapon).hull),
		range: highest(rangeOf)
	};

	let root: HTMLElement;
	let wall: HTMLElement;
	let screen: HTMLCanvasElement;
	let marks: HTMLCanvasElement;
	let width = $state(0);
	let wallWidth = $state(0);
	let wallHeight = $state(0);
	let viewWidth = $state(0);
	let viewHeight = $state(0);
	let current = $state(0);
	/** The picked item stays while the pointer goes over others. */
	let pinned = $state(false);
	let search = $state('');
	let trouble = $state('');
	let ready = $state(false);
	/** How far along loading is, from 0 to 1. */
	let progress = $state(0);
	let hurried = $state(false);
	let range: OutfitRange | null = null;

	const wide = $derived(width >= WIDE);
	const entry = $derived(entries[current]);
	const wanted = $derived(search.trim().toLowerCase().split(/\s+/).filter(Boolean));
	const found = $derived(
		new Set(
			entries
				.filter(({ words }) => wanted.every((word) => words.includes(word)))
				.map(({ outfit }) => outfit.id)
		)
	);

	const fitsName = (width: number, height: number) =>
		width >= NAMED.width && height >= NAMED.height;
	/** The columns that make the tiles largest, with names if they can have them, with every group in the view, or fewer if it has to scroll. */
	const layout = $derived.by(() => {
		const across = wallWidth - (wide ? LABEL : 0) + GAP;
		let best = { columns: 0, tile: 0, height: 0, score: 0 };
		for (let columns = 4; wide && columns <= 30; columns++) {
			const rows = groups.reduce(
				(sum, group) => sum + Math.ceil(group.entries.length / columns),
				0
			);
			const spare = wallHeight - (groups.length - 1) * BETWEEN - (rows - groups.length) * GAP;
			const tile = across / columns - GAP;
			const height = Math.min(tile * TALLEST, Math.floor(spare / rows));
			const score = Math.min(tile, height) + (fitsName(tile, height) ? 1000 : 0);
			if (height >= LOWEST && score > best.score) best = { columns, tile, height, score };
		}
		if (best.columns) return best;
		const columns = Math.max(2, Math.floor(across / (80 + GAP)));
		const tile = across / columns - GAP;
		return { columns, tile, height: tile * SHAPE };
	});
	const named = $derived(fitsName(layout.tile, layout.height));

	const toneOf = ({ weapon }: GuideEntry) => (weapon ? toHex(weapon.color) : undefined);
	/** Bots and the like have no model of their own, so they get the drawing of what they fire. */
	const drawingOf = ({ weapon, outfit }: GuideEntry) => {
		const ammo = weapon && ammoOf(weapon);
		return ammo ? SHAPES[AMMO[ammo].shape] : outfitIcon(outfit);
	};
	const hasModel = ({ weapon }: GuideEntry) => !!weapon && !weapon.repairs;

	const gauges = $derived.by((): Gauge[] => {
		const { weapon } = entry;
		if (!weapon || weapon.repairs) return [];
		const { shield, hull } = damageRate(weapon);
		const round = (value: number) => Math.round(value * 10) / 10;
		return [
			...(shield || hull
				? [
						{
							label: 'Shield damage',
							value: round(shield),
							most: MOST.shield,
							unit: '/s',
							tone: 'var(--game-shield)',
							scale: 'wide' as const
						},
						{
							label: 'Hull damage',
							value: round(hull),
							most: MOST.hull,
							unit: '/s',
							tone: 'var(--game-hull)',
							scale: 'wide' as const
						}
					]
				: []),
			{ label: 'Range', value: Math.round(rangeOf(weapon)), most: MOST.range }
		];
	});

	let resting: ReturnType<typeof setTimeout> | undefined;

	function hover(index: number, event: PointerEvent) {
		if (event.pointerType !== 'mouse' || pinned) return;
		clearTimeout(resting);
		resting = setTimeout(() => (current = index), REST);
	}

	function pick(index: number) {
		clearTimeout(resting);
		pinned = !(pinned && current === index);
		current = index;
	}

	/** Goes to an item and stays on it. */
	function goTo(index: number, focus = false) {
		clearTimeout(resting);
		current = index;
		pinned = true;
		void tick().then(() => {
			const tile = wall.querySelector<HTMLElement>(`[data-index="${index}"]`);
			tile?.scrollIntoView({ block: 'nearest' });
			if (focus) tile?.focus({ preventScroll: true });
		});
	}

	function onsearch() {
		const first = entries.findIndex(({ outfit }) => found.has(outfit.id));
		if (wanted.length && first >= 0 && !found.has(entry.outfit.id)) goTo(first);
	}

	/** The item closest to being straight above or below another one. */
	function beside(index: number, down: number): number {
		const box = (at: number) =>
			wall.querySelector<HTMLElement>(`[data-index="${at}"]`)!.getBoundingClientRect();
		const from = box(index);
		let best = index;
		let least = Infinity;
		entries.forEach((_, at) => {
			const { left, top } = box(at);
			const rows = (top - from.top) * down;
			if (rows < from.height / 2) return;
			const far = rows * 10 + Math.abs(left - from.left);
			if (far < least) [best, least] = [at, far];
		});
		return best;
	}

	function onkeydown(event: KeyboardEvent) {
		const { key, target } = event;
		if (key === 'Escape') {
			if (!search && !pinned) return;
			search = '';
			pinned = false;
		} else {
			if (target instanceof HTMLInputElement) return;
			const last = entries.length - 1;
			if (key === 'ArrowRight') goTo(current === last ? 0 : current + 1, true);
			else if (key === 'ArrowLeft') goTo(current ? current - 1 : last, true);
			else if (key === 'ArrowDown') goTo(beside(current, 1), true);
			else if (key === 'ArrowUp') goTo(beside(current, -1), true);
			else if (key === 'Home') goTo(0, true);
			else if (key === 'End') goTo(last, true);
			else return;
		}
		event.preventDefault();
		event.stopPropagation();
	}

	/** Starts the range over for the shown item and the size of its view. */
	function restart() {
		if (!range || !viewWidth || !viewHeight) return;
		const { outfit } = entry;
		const scale = viewScale();
		for (const canvas of [screen, marks]) {
			canvas.width = Math.round(viewWidth * scale);
			canvas.height = Math.round(viewHeight * scale);
		}
		if (isCalm()) {
			range.pose(outfit, viewWidth, viewHeight);
			draw(0);
		} else range.set(outfit, viewWidth, viewHeight);
		hurried = range.hurried;
	}

	function draw(dt: number) {
		const scale = viewScale();
		const pen = marks.getContext('2d')!;
		pen.setTransform(1, 0, 0, 1, 0, 0);
		pen.clearRect(0, 0, marks.width, marks.height);
		pen.setTransform(scale, 0, 0, scale, 0, 0);
		range?.draw(scale, getComputedStyle(marks).color, pen, dt);
	}

	$effect(() => {
		void [entry, viewWidth, viewHeight, ready];
		untrack(restart);
	});

	/** Draws the weapons on their tiles, a few at a time. */
	async function drawTiles(from: OutfitRange, gone: () => boolean) {
		const dpr = Math.min(2, window.devicePixelRatio || 1);
		const canvases = wall.querySelectorAll<HTMLCanvasElement>('canvas[data-id]');
		for (const [index, canvas] of canvases.entries()) {
			const { weapon } = entries[places.get(canvas.dataset.id as OutfitId)!];
			canvas.width = canvas.height = PICTURE * dpr;
			const pen = canvas.getContext('2d')!;
			pen.scale(dpr, dpr);
			from.portrait(pen, weapon!, PICTURE);
			canvas.classList.remove('opacity-0');
			progress = LOADED + (1 - LOADED) * ((index + 1) / canvases.length);
			if (index % AT_ONCE < AT_ONCE - 1) continue;
			await nextFrame();
			if (gone()) return;
		}
		progress = 1;
	}

	/** How far along the poster is, from 0 to 1, or null when none is being drawn. */
	let printing = $state<number | null>(null);
	/** A finished poster that the browser wouldn't open by itself. */
	let poster = $state('');

	/** Draws the poster while this page is in front, then opens it, or has the button do that if the browser won't. */
	async function makePoster() {
		if (poster) {
			window.open(poster, '_blank');
			poster = '';
			return;
		}
		trouble = '';
		printing = 0;
		try {
			const blob = await drawOutfitPoster((share) => (printing = share));
			const url = URL.createObjectURL(blob);
			if (!window.open(url, '_blank')) poster = url;
		} catch (err) {
			console.error('[orbital-velocity] outfitting poster failed:', err);
			trouble = "The poster couldn't be drawn.";
		} finally {
			printing = null;
		}
	}

	onMount(() => {
		root.focus({ preventScroll: true });
		let gone = false;
		let frame = 0;
		let stage: Stage | null = null;
		const start = async () => {
			await afterPaint();
			if (gone) return;
			stage = Stage.create(screen);
			if (!stage) {
				trouble =
					"Showing things at work needs WebGL 2, which this browser has turned off or doesn't have.";
				return;
			}
			const made = (range = new OutfitRange(stage));
			await made.start((share) => (progress = share * LOADED));
			if (gone) return;
			ready = true;
			let last = performance.now();
			frame = requestAnimationFrame(function move(now) {
				frame = requestAnimationFrame(move);
				const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
				last = now;
				if (isCalm() || printing !== null) return;
				made.step(dt);
				draw(dt);
			});
			await drawTiles(made, () => gone);
		};
		start().catch((err) => {
			console.error('[orbital-velocity] outfitting failed:', err);
			trouble = "The items couldn't be shown at work.";
		});
		return () => {
			gone = true;
			clearTimeout(resting);
			cancelAnimationFrame(frame);
			range?.dispose();
			range = null;
			stage?.dispose();
		};
	});
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<section
	bind:this={root}
	bind:clientWidth={width}
	class="absolute inset-0 z-30 m-0 overflow-hidden rounded-none border-0 bg-black p-0 outline-none"
	aria-label="Outfitting"
	tabindex="-1"
	{onkeydown}
>
	<ScreenHeader
		title="Outfitting"
		hint={trouble ||
			(progress < 1
				? 'Loading…'
				: !wide
					? 'Tap one to see it work.'
					: pinned
						? 'Click it again, or press Esc, to let go of it.'
						: 'Everything a ship can be fitted with. Point at something to see it at work, or click to keep it.')}
		alert={!!trouble}
		{onclose}
	>
		{#snippet tools()}
			<input
				class="game-field w-32! sm:w-52!"
				type="search"
				placeholder="Search"
				aria-label="Search the items"
				bind:value={search}
				oninput={onsearch}
			/>
			<button
				class="game-btn-secondary max-sm:hidden"
				disabled={progress < 1 || printing !== null}
				onclick={makePoster}
				>{printing !== null
					? `Drawing poster… ${Math.round(printing * 100)}%`
					: poster
						? 'Open poster'
						: 'Generate poster'}</button
			>
		{/snippet}
	</ScreenHeader>

	<div
		class={[
			'absolute inset-x-3 top-28 bottom-3 grid gap-3',
			wide
				? 'grid-cols-[minmax(0,1fr)_clamp(24rem,33vw,48rem)]'
				: 'grid-rows-[minmax(0,1.2fr)_minmax(0,1fr)]'
		]}
	>
		<div
			bind:this={wall}
			bind:clientWidth={wallWidth}
			bind:clientHeight={wallHeight}
			class={['wall min-h-0 overflow-x-hidden overflow-y-auto', !wide && 'order-2']}
			style:gap="{BETWEEN}px"
			role="group"
			aria-label="Items"
		>
			{#each groups as { group, name, entries: items } (group)}
				<section class={['group', wide && 'beside']} style:--label="{LABEL}px" aria-label={name}>
					<div class={['heading', !wide && 'flex items-baseline gap-2 pb-1']}>
						<h3 class={['m-0 text-white', layout.tile >= 80 ? 'text-base' : 'text-sm']}>
							{name}
							<span class="text-sm font-normal text-orb-muted tabular-nums">{items.length}</span>
						</h3>
					</div>
					<div
						class="grid min-w-0"
						style:grid-template-columns="repeat({layout.columns}, minmax(0, 1fr))"
						style:grid-auto-rows="{layout.height}px"
						style:gap="{GAP}px"
					>
						{#each items as item (item.outfit.id)}
							{@const { id, name } = item.outfit}
							{@const index = places.get(id)!}
							<button
								class={['tile', current === index && 'on', !found.has(id) && 'opacity-20']}
								style:--tone={toneOf(item)}
								data-index={index}
								aria-label={name}
								aria-pressed={pinned && current === index}
								title={name}
								tabindex={current === index ? 0 : -1}
								onpointerenter={(event) => hover(index, event)}
								onpointerleave={() => clearTimeout(resting)}
								onclick={() => pick(index)}
							>
								{#if hasModel(item)}
									<canvas data-id={id} class="picture opacity-0" aria-hidden="true"></canvas>
								{:else}
									<svg viewBox="-6 -6 36 36" class="picture" fill="currentColor" aria-hidden="true">
										<path d={drawingOf(item)} fill-rule="evenodd" />
									</svg>
								{/if}
								{#if named}<span class="name">{name}</span>{/if}
							</button>
						{/each}
					</div>
				</section>
			{/each}
		</div>

		<aside
			class="game-frame flex min-h-0 flex-col gap-3 p-3"
			aria-label="About the {entry.outfit.name}"
		>
			<div
				bind:clientWidth={viewWidth}
				bind:clientHeight={viewHeight}
				class={['game-well relative shrink-0 overflow-hidden', wide ? 'h-[58%]' : 'h-1/2']}
				role="img"
				aria-label="{entry.outfit.name} at work"
			>
				<canvas bind:this={screen} class="absolute inset-0 size-full"></canvas>
				<canvas bind:this={marks} class="absolute inset-0 size-full text-orb-highlight"></canvas>
				{#if hurried}
					<p class="absolute bottom-1 left-2 m-0 text-sm text-orb-muted">
						Reloads faster here than in the game
					</p>
				{/if}
			</div>
			<div class="flex min-h-0 flex-1 flex-col gap-3 overflow-x-hidden overflow-y-auto pr-1">
				<PrevNext
					index={current}
					count={entries.length}
					noun="item"
					onpick={(index) => goTo(index)}
				/>
				<EntryDetails
					name={entry.outfit.name}
					tags={entry.tags}
					description={entry.outfit.description}
					facts={entry.facts}
				>
					{#if gauges.length}<Gauges {gauges} />{/if}
				</EntryDetails>
			</div>
		</aside>
	</div>

	{#if progress < 1 && !trouble}
		<div
			class="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-black/70"
			out:fade={{ duration: isCalm() ? 0 : 300 }}
		>
			<div class="flex w-72 max-w-[80%] flex-col gap-2 text-sm text-orb-muted">
				<div class="flex justify-between gap-4">
					<span>Loading the outfitting</span>
					<span>{Math.round(progress * 100)}%</span>
				</div>
				<div
					class="game-progress"
					role="progressbar"
					aria-label="Loading the outfitting"
					aria-valuenow={Math.round(progress * 100)}
				>
					<div class="game-progress-bar" style:width="{progress * 100}%"></div>
				</div>
			</div>
		</div>
	{/if}

	{#if wanted.length && !found.size}
		<p class="pointer-events-none absolute top-1/2 left-6 z-10 m-0 text-orb-muted">
			Nothing matches that.
		</p>
	{/if}
</section>

<style>
	.wall {
		display: flex;
		flex-direction: column;
	}

	.group {
		flex-shrink: 0;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 0;
		background: none;
	}

	.beside {
		display: grid;
		grid-template-columns: var(--label) minmax(0, 1fr);
	}

	.beside .heading {
		padding-right: 0.5rem;
		border-top: 1px solid var(--orb-highlight);
		padding-top: 0.25rem;
	}

	.heading h3 {
		line-height: 1.1;
	}

	.tile {
		position: relative;
		display: flex;
		min-width: 0;
		flex-direction: column;
		align-items: center;
		overflow: hidden;
		padding: 0.125rem 0 0.25rem;
		border: 1px solid var(--orb-border-faint);
		border-left: 2px solid var(--tone, var(--orb-border));
		border-radius: 0;
		background: rgb(0 0 0 / 0.4);
		color: var(--orb-highlight);
		cursor: pointer;
		transition:
			background-color 0.15s,
			border-color 0.15s,
			opacity 0.15s;
	}

	.tile:hover,
	.tile.on {
		border-color: var(--tone, var(--orb-highlight));
		background: var(--game-lit);
		color: white;
	}

	.tile.on {
		background: var(--game-lit-strong);
	}

	.tile[aria-pressed='true'] {
		outline: 1px solid white;
		outline-offset: -1px;
	}

	.tile:focus-visible {
		outline: 1px solid var(--orb-highlight);
		outline-offset: -1px;
	}

	.picture {
		width: 100%;
		min-height: 0;
		flex: 1;
		object-fit: contain;
		transition: opacity 0.3s;
	}

	.name {
		display: -webkit-box;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		font-size: 0.875rem;
		letter-spacing: 0;
		line-height: 1;
		overflow-wrap: anywhere;
		text-align: center;
	}

	@media (prefers-reduced-motion: reduce) {
		.tile,
		.picture {
			transition: none;
		}
	}
</style>
