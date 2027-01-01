<script lang="ts">
	import { DEEDS, isDone, progressOf } from '$lib/data/orbitalVelocity/deeds';
	import { canWear, COSMETICS } from '$lib/data/orbitalVelocity/cosmetics';
	import { COUNTRIES, COUNTRY_IDS } from '$lib/data/orbitalVelocity/flags';
	import {
		HELMET_COLORS,
		HELMETS,
		helmetOf,
		mayWear,
		PLAYER_HELMETS
	} from '$lib/data/orbitalVelocity/helmets';
	import { TITLES } from '$lib/data/orbitalVelocity/titles';
	import { FLAGS, type Flag } from '$lib/types/auth';
	import type {
		CountryId,
		DeedId,
		HelmetColor,
		HelmetId,
		PilotHelmet,
		PilotHoldings
	} from '$lib/types/orbitalVelocity';
	import HelmetView from './ui/HelmetView.svelte';
	import Meter from './ui/Meter.svelte';
	import PilotShot from './ui/PilotShot.svelte';

	interface Props {
		/** The pilot's name. */
		pilot: string;
		/** The labels their account has for good. */
		labels: Flag[];
		holdings: PilotHoldings;
		/** Why the last change didn't go through. */
		refused: string;
		onhelmet: (helmet: PilotHelmet) => void;
		ontitle: (title: DeedId | null) => void;
		oncountry: (country: CountryId | null) => void;
	}

	let { pilot, labels, holdings, refused, onhelmet, ontitle, oncountry }: Props = $props();

	let curiosities = $derived(holdings.cosmetics.owned.filter((id) => !canWear(id)));

	const TITLE_IDS = Object.keys(TITLES) as DeedId[];
	let titles = $derived(TITLE_IDS.filter((id) => isDone(DEEDS[id], holdings)));

	const parts = Object.entries(HELMET_COLORS) as [HelmetColor, string][];
	/** Half the width of the note on a locked helmet, in pixels. */
	const NOTE = 104;

	const deedFor = (one: HelmetId) => {
		const { unlock } = HELMETS[one];
		return unlock && DEEDS[unlock];
	};
	const owns = (one: HelmetId) => mayWear(one, holdings.helmets);

	/** What the pilot has changed since the tab opened, ahead of the server's answer. */
	let picked = $state.raw<PilotHelmet | null>(null);
	let helmet = $derived(picked ?? helmetOf(holdings.helmet, pilot));
	let heldColors = $state.raw<PilotHelmet['colors'] | null>(null);
	let gridColors = $derived(heldColors ?? helmet.colors);
	/** A locked helmet the pilot is having a look at. */
	let tried = $state<HelmetId | null>(null);
	let locked = $derived(tried !== null && !owns(tried));
	let shown = $derived(tried ? { ...helmet, id: tried } : helmet);
	let about = $derived(HELMETS[shown.id]);
	let goal = $derived(locked ? deedFor(shown.id) : undefined);

	let grid: HTMLDivElement;
	let note = $state.raw<{ of: HelmetId; x: number; y: number; under: boolean } | null>(null);

	function wear(next: PilotHelmet) {
		tried = null;
		picked = next;
		onhelmet(next);
	}

	function pick(one: HelmetId) {
		if (owns(one)) wear({ ...helmet, id: one });
		else tried = one;
	}

	/** Always a different helmet from the one they have on, in the same colors. */
	function surprise() {
		const others = PLAYER_HELMETS.filter((one) => one !== helmet.id && owns(one));
		wear({ ...helmet, id: others[Math.floor(Math.random() * others.length)] });
	}

	function paint(part: HelmetColor, color: string) {
		heldColors ??= helmet.colors;
		picked = { ...helmet, colors: { ...helmet.colors, [part]: color } };
	}

	function keepPaint() {
		heldColors = null;
		onhelmet(helmet);
	}

	/** Puts a locked helmet's note over it, or under it in the first row, inside the grid. */
	function explain(of: HelmetId, { currentTarget }: { currentTarget: HTMLElement }) {
		if (owns(of)) return;
		const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = currentTarget;
		const under = offsetTop < offsetHeight;
		note = {
			of,
			x: Math.max(NOTE, Math.min(grid.clientWidth - NOTE, offsetLeft + offsetWidth / 2)),
			y: under ? offsetTop + offsetHeight + 6 : offsetTop - 6,
			under
		};
	}
</script>

{#snippet task(one: HelmetId)}
	{@const deed = deedFor(one)}
	{#if deed}
		<div class="text-white">{deed.how}</div>
		<div class="text-sm text-orb-muted tabular-nums">
			{progressOf(deed, holdings).toLocaleString('en-US')} of {deed.count.toLocaleString('en-US')}
		</div>
	{:else}
		<div class="text-white">{HELMETS[one].found}</div>
	{/if}
{/snippet}

<div
	class="grid gap-5 md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] lg:h-full lg:grid-rows-[minmax(0,1fr)]"
>
	<div class="flex flex-col gap-3 lg:overflow-y-auto">
		<div class="relative mx-auto w-full max-w-104 shrink-0">
			<PilotShot
				helmet={shown}
				label={locked
					? `The ${about.name} helmet, which you haven’t earned`
					: `${pilot} in the ${about.name} helmet`}
				class={['w-full', locked && 'grayscale']}
			/>
			{#if holdings.country}
				<img
					src={COUNTRIES[holdings.country].flag}
					alt={COUNTRIES[holdings.country].name}
					class="pointer-events-none absolute right-3 bottom-3 h-7 w-auto"
				/>
			{/if}
		</div>
		<div class="flex items-baseline justify-between gap-3">
			<h3 class="game-title game-title-small m-0">{about.name}</h3>
			{#if locked}<span class="game-tag game-tag-warning">Locked</span>{/if}
		</div>
		<p class="m-0 text-orb-highlight">{about.about}</p>
		{#if locked}
			<div class="flex flex-col gap-1.5" role="status">
				{@render task(shown.id)}
				{#if goal}<Meter value={progressOf(goal, holdings)} most={goal.count} />{/if}
			</div>
		{/if}
		{#if picked && refused}
			<p class="game-error m-0" role="status">{refused}</p>
		{/if}
	</div>

	<div class="flex min-w-0 flex-col gap-5 lg:overflow-x-hidden lg:overflow-y-auto lg:pr-2">
		<div class="flex flex-wrap items-end gap-x-8 gap-y-4">
			<section class="m-0 flex flex-1 basis-72 flex-col gap-2">
				<h3 class="game-heading m-0">Your colors</h3>
				<div class="grid grid-cols-4 gap-2">
					{#each parts as [part, label] (part)}
						<label
							class="flex min-w-0 cursor-pointer flex-col gap-1 text-center text-sm text-orb-highlight"
						>
							<input
								type="color"
								class="swatch"
								value={helmet.colors[part]}
								oninput={(event) => paint(part, event.currentTarget.value)}
								onchange={keepPaint}
							/>
							{label}
						</label>
					{/each}
				</div>
			</section>
			<section class="m-0 flex flex-1 basis-60 flex-col gap-2">
				<h3 class="game-heading m-0">Your flag</h3>
				<div class="grid grid-cols-5 gap-2" role="group" aria-label="Country">
					{#each COUNTRY_IDS as id (id)}
						<button
							class="game-tile flag"
							aria-pressed={holdings.country === id}
							title={COUNTRIES[id].name}
							onclick={() => oncountry(id)}
						>
							<img src={COUNTRIES[id].flag} alt={COUNTRIES[id].name} class="h-5 w-auto" />
						</button>
					{/each}
					<button
						class="game-tile flag"
						aria-pressed={!holdings.country}
						title="Not set"
						aria-label="Not set"
						onclick={() => oncountry(null)}>–</button
					>
				</div>
				<p class="m-0 text-sm text-orb-muted">Only seen when you raise it (Q).</p>
			</section>
		</div>
		<section class="m-0 flex flex-col gap-2">
			<h3 class="game-heading m-0">
				Your title, {titles.length} of {TITLE_IDS.length} earned
			</h3>
			{#if titles.length}
				<select
					class="game-field"
					aria-label="Title"
					value={holdings.title ?? ''}
					onchange={(event) =>
						ontitle(titles.find((id) => id === event.currentTarget.value) ?? null)}
				>
					<option value="">No title</option>
					{#each titles as id (id)}
						<option value={id}>{TITLES[id]}</option>
					{/each}
				</select>
			{/if}
			<p class="m-0 text-sm text-orb-muted">
				Other pilots see it with your name. Every achievement and milestone earns you one, and the
				Achievements page says which.
			</p>
		</section>
		{#if labels.length}
			<section class="m-0 flex flex-col gap-2">
				<h3 class="game-heading m-0">Your labels</h3>
				<div class="flex flex-wrap gap-2">
					{#each labels as label (label)}<span class="game-tag">{FLAGS[label].label}</span>{/each}
				</div>
				<p class="m-0 text-sm text-orb-muted">These stay with you for good.</p>
			</section>
		{/if}
		{#if curiosities.length}
			<section class="m-0 flex flex-col gap-2">
				<h3 class="game-heading m-0">From the travelling merchant</h3>
				<p class="m-0 text-white">
					{curiosities.map((id) => COSMETICS[id].name).join(', ')}
				</p>
			</section>
		{/if}
		<section class="m-0 flex flex-col gap-3">
			<div class="flex items-center gap-3">
				<h3 class="game-heading m-0 flex-1">
					Your helmet, {PLAYER_HELMETS.filter(owns).length} of {PLAYER_HELMETS.length} earned
				</h3>
				<button class="game-btn-secondary game-btn-small" onclick={surprise}>Random</button>
			</div>
			<div bind:this={grid} class="wardrobe relative grid gap-1.5">
				{#each PLAYER_HELMETS as one (one)}
					{@const { name } = HELMETS[one]}
					{@const mine = owns(one)}
					<button
						class="game-tile game-card p-0!"
						aria-pressed={one === shown.id}
						aria-label={mine ? name : `${name}, locked. ${deedFor(one)?.how ?? HELMETS[one].found}`}
						onclick={() => pick(one)}
						onpointerenter={(event) => explain(one, event)}
						onpointerleave={() => (note = null)}
						onfocus={(event) => explain(one, event)}
						onblur={() => (note = null)}
					>
						<HelmetView
							helmet={{ id: one, colors: gridColors }}
							bare
							class={['w-full', !mine && 'opacity-60 brightness-150 grayscale']}
						/>
					</button>
				{/each}
				{#if note}
					<div
						class={[
							'pointer-events-none absolute z-10 w-52 -translate-x-1/2 border border-border-strong bg-bg-deep px-3 py-2 text-center leading-tight',
							!note.under && '-translate-y-full'
						]}
						style:left="{note.x}px"
						style:top="{note.y}px"
						aria-hidden="true"
					>
						{@render task(note.of)}
					</div>
				{/if}
			</div>
		</section>
		<p class="m-0 text-sm text-orb-muted">
			Other pilots see your helmet and title in the list of who’s online.
		</p>
	</div>
</div>

<style>
	.wardrobe {
		grid-template-columns: repeat(auto-fill, minmax(5rem, 1fr));
	}

	.flag.flag {
		justify-content: center;
		padding: 0.25rem;
	}

	.swatch {
		width: 100%;
		height: 2.25rem;
		padding: 0;
		border: 1px solid var(--orb-border);
		border-radius: 0;
		background: none;
		cursor: pointer;
	}

	.swatch:is(:hover, :focus-visible) {
		border-color: white;
		outline: none;
	}

	.swatch::-webkit-color-swatch-wrapper {
		padding: 0;
	}

	.swatch::-webkit-color-swatch,
	.swatch::-moz-color-swatch {
		border: 0;
		border-radius: 0;
	}
</style>
