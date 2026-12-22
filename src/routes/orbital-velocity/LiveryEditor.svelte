<script lang="ts">
	import { untrack } from 'svelte';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { MOST_LIVERIES, PALETTE_SLOTS, SLOT_IDS } from '$lib/data/orbitalVelocity/palettes';
	import { toHex } from '$lib/orbitalVelocity/colors';
	import type {
		FactionId,
		LinearColor,
		Palette,
		PaletteColor,
		PaletteSlot
	} from '$lib/types/orbitalVelocity';
	import { saveTuning } from './saveTuning';
	import TuneColor from './ui/TuneColor.svelte';

	interface Props {
		faction: FactionId;
	}

	let { faction }: Props = $props();

	const owner = $derived(FACTIONS[faction]);
	let liveries = $state<Palette[]>(structuredClone(untrack(() => FACTIONS[faction].liveries)));
	let picked = $state<{ row: number; slot: PaletteSlot } | null>(null);
	let changed = $state(false);
	let saving = $state(false);
	let problem = $state('');

	const NEW_COLOR: LinearColor = [0.3, 0.3, 0.3];

	const pickedColor = $derived(picked && liveries[picked.row]?.colors[picked.slot]);

	function shown(color: PaletteColor | undefined): string | undefined {
		if (!color) return undefined;
		return toHex(color === 'faction' ? owner.color : color);
	}

	function describe(color: PaletteColor | undefined): string {
		if (!color) return 'the ship’s own';
		return color === 'faction' ? 'faction color' : toHex(color);
	}

	function set(color: PaletteColor | null) {
		if (!picked) return;
		const { colors } = liveries[picked.row];
		if (color) colors[picked.slot] = color;
		else delete colors[picked.slot];
		changed = true;
	}

	function add() {
		liveries.push({ weight: 1, colors: { hull: NEW_COLOR } });
		picked = { row: liveries.length - 1, slot: 'hull' };
		changed = true;
	}

	function remove(row: number) {
		liveries.splice(row, 1);
		picked = null;
		changed = true;
	}

	async function save() {
		saving = true;
		problem = '';
		try {
			const saved = $state.snapshot(liveries);
			await saveTuning('liveries', { faction, liveries: saved });
			owner.liveries = saved;
			changed = false;
		} catch (err) {
			problem = `Couldn't save: ${err instanceof Error ? err.message : err}`;
		} finally {
			saving = false;
		}
	}

	function discard() {
		liveries = structuredClone(owner.liveries);
		picked = null;
		changed = false;
		problem = '';
	}
</script>

<section class="flex flex-col gap-3" aria-label="Liveries">
	<h3 class="game-heading">Liveries</h3>
	<p class="m-0 text-orb-muted">
		Ships that fly for {owner.name} wear one of these, picked by weight. The squares paint the hull,
		plating, trim, markings and two kinds of cargo. An empty square keeps the ship’s own color, and F
		uses the faction’s color. Special ships always keep their own.
	</p>
	{#if liveries.length}
		<div class="flex flex-col gap-1">
			<div class="livery-row text-xs text-orb-subtle" aria-hidden="true">
				{#each SLOT_IDS as slot, column (slot)}
					<span class="text-center" title={PALETTE_SLOTS[slot]}>{column + 1}</span>
				{/each}
				<span>Weight</span>
			</div>
			{#each liveries as livery, row (livery)}
				<div class="livery-row">
					{#each SLOT_IDS as slot (slot)}
						{@const color = livery.colors[slot]}
						<button
							class="swatch"
							class:empty={!color}
							aria-pressed={picked?.row === row && picked.slot === slot}
							aria-label="Livery {row + 1}, {PALETTE_SLOTS[slot]}: {describe(color)}"
							style:background-color={shown(color)}
							onclick={() => (picked = { row, slot })}
						>
							{#if color === 'faction'}F{:else if !color}–{/if}
						</button>
					{/each}
					<input
						class="game-field w-full"
						type="number"
						min="1"
						max="10"
						aria-label="Weight of livery {row + 1}"
						bind:value={livery.weight}
						oninput={() => (changed = true)}
					/>
					<button
						class="game-btn-secondary game-btn-small"
						aria-label="Remove livery {row + 1}"
						onclick={() => remove(row)}>✕</button
					>
				</div>
			{/each}
		</div>
	{:else}
		<p class="m-0 text-orb-muted">No liveries, so its ships keep their own colors.</p>
	{/if}
	<button
		class="game-btn-secondary game-btn-small self-start"
		disabled={liveries.length >= MOST_LIVERIES}
		onclick={add}>Add livery</button
	>
	{#if picked && liveries[picked.row]}
		<div class="game-well flex flex-col gap-2 p-3">
			<TuneColor
				id="livery-color"
				label="Livery {picked.row + 1}, {PALETTE_SLOTS[picked.slot]}"
				value={pickedColor && pickedColor !== 'faction' ? pickedColor : NEW_COLOR}
				onchange={(value) => set(value)}
				onrelease={() => {}}
			/>
			<div class="flex flex-wrap gap-2">
				<button
					class="game-btn-secondary game-btn-small"
					aria-pressed={pickedColor === 'faction'}
					onclick={() => set('faction')}>Faction color</button
				>
				<button
					class="game-btn-secondary game-btn-small"
					aria-pressed={!pickedColor}
					onclick={() => set(null)}>Ship’s own</button
				>
			</div>
		</div>
	{/if}
	{#if problem}
		<p class="game-error m-0">{problem}</p>
	{/if}
	<div class="flex items-center gap-2">
		<button class="game-btn-primary" disabled={!changed || saving} onclick={save}>Save</button>
		<button class="game-btn-secondary" disabled={!changed || saving} onclick={discard}
			>Discard</button
		>
		{#if changed}
			<span class="text-orb-muted">Not saved</span>
		{/if}
	</div>
</section>

<style>
	.livery-row {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr)) 3.5rem 2rem;
		gap: 0.25rem;
		align-items: center;
	}

	.swatch {
		display: grid;
		place-items: center;
		height: 2.25rem;
		border: 1px solid var(--orb-border);
		color: white;
		font-size: var(--text-xs);
		text-shadow: 0 0 3px black;
		cursor: pointer;
	}

	.swatch.empty {
		background: transparent;
		color: var(--orb-subtle);
		text-shadow: none;
	}

	.swatch:is(:hover, :focus-visible) {
		border-color: white;
		outline: none;
	}

	.swatch[aria-pressed='true'] {
		border-color: white;
		box-shadow: 0 0 0 1px white;
	}
</style>
