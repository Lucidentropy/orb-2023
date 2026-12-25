<script lang="ts">
	import { DEEDS, progressOf } from '$lib/data/orbitalVelocity/deeds';
	import {
		HELMET_COLORS,
		HELMETS,
		helmetOf,
		mayWear,
		PLAYER_HELMETS
	} from '$lib/data/orbitalVelocity/helmets';
	import type {
		HelmetColor,
		HelmetId,
		PilotHelmet,
		PilotHoldings
	} from '$lib/types/orbitalVelocity';
	import HelmetView from './ui/HelmetView.svelte';
	import Meter from './ui/Meter.svelte';

	interface Props {
		/** The pilot's name. */
		pilot: string;
		holdings: PilotHoldings;
		/** Why the last change didn't go through. */
		refused: string;
		onhelmet: (helmet: PilotHelmet) => void;
	}

	let { pilot, holdings, refused, onhelmet }: Props = $props();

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
	{/if}
{/snippet}

<div class="grid gap-6 md:grid-cols-[minmax(0,16rem)_1fr]">
	<div class="flex flex-col gap-3">
		<HelmetView
			helmet={shown}
			live
			label={locked
				? `The ${about.name} helmet, which you haven’t earned`
				: `${pilot} in the ${about.name} helmet`}
			class={['mx-auto w-full max-w-56 md:max-w-none', locked && 'grayscale']}
		/>
		<h3 class="game-title game-title-small m-0">{about.name}</h3>
		<div class="grid grid-cols-4 gap-2">
			{#each parts as [part, label] (part)}
				<label
					class="flex min-w-0 cursor-pointer flex-col gap-1 text-center text-sm text-orb-muted"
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
		<p class="m-0 text-orb-highlight">{about.about}</p>
		{#if goal}
			<div class="flex flex-col gap-1.5" role="status">
				{@render task(shown.id)}
				<Meter value={progressOf(goal, holdings)} most={goal.count} />
			</div>
		{/if}
		<button class="game-btn-primary" onclick={surprise}>Random helmet</button>
		{#if picked && refused}
			<p class="game-error m-0" role="status">{refused}</p>
		{/if}
	</div>

	<div class="flex min-w-0 flex-col gap-6">
		<section class="m-0 flex flex-col gap-3">
			<h3 class="game-heading m-0">
				Helmets, {PLAYER_HELMETS.filter(owns).length} of {PLAYER_HELMETS.length}
			</h3>
			<div bind:this={grid} class="relative grid grid-cols-4 gap-1.5 sm:grid-cols-5 lg:grid-cols-7">
				{#each PLAYER_HELMETS as one (one)}
					{@const { name } = HELMETS[one]}
					{@const mine = owns(one)}
					<button
						class="game-tile game-card p-0!"
						aria-pressed={one === shown.id}
						aria-label={mine ? name : `${name}, locked. ${deedFor(one)?.how}`}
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
			Other pilots see your helmet in the list of who’s online.
		</p>
	</div>
</div>

<style>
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
