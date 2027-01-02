<script lang="ts">
	import { STAGES } from '$lib/data/orbitalVelocity/loads';
	import type { Capacity, ShipClass } from '$lib/types/orbitalVelocity';
	import { npcLook, type NpcLook } from './npcLooks';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';

	interface Props {
		ship: ShipClass;
		/** How full it's shown, from 0 to `STAGES`. */
		full: number;
		/** What Randomize dressed it as. */
		variation: NpcLook | null;
	}

	let { ship, full = $bindable(), variation = $bindable() }: Props = $props();

	const HOLDS: Record<Capacity, string> = {
		cargo: 'Cargo',
		passengers: 'Passengers',
		fuel: 'Fuel'
	};
	const fullText = $derived(full === STAGES ? 'Full' : full ? `${full}/${STAGES}` : 'Empty');
	const varies = $derived(
		!ship.special &&
			(ship.flags.takesLivery ||
				ship.flags.allowRandomPalette ||
				!!Object.keys(ship.model.details).length)
	);

	function randomize() {
		const painted = Object.values(FACTIONS).filter(({ liveries }) => liveries.length);
		const owner = ship.faction
			? FACTIONS[ship.faction]
			: ship.flags.takesLivery
				? painted[Math.floor(Math.random() * painted.length)]
				: null;
		const id = String(Math.floor(Math.random() * 1e9));
		const { look, marking } = npcLook(ship, id, owner?.id);
		variation = { look, marking: marking ?? owner?.color ?? null };
	}
</script>

{#if ship.model.capacity}
	<label class="flex w-64 min-w-0 items-center gap-3">
		<span class="game-label">{HOLDS[ship.model.capacity.of]}</span>
		<input
			class="min-w-0 flex-1 accent-orb-highlight"
			type="range"
			min="0"
			max={STAGES}
			step="1"
			aria-valuetext={fullText}
			bind:value={full}
		/>
		<span class="w-12 text-white tabular-nums" aria-hidden="true">{fullText}</span>
	</label>
{/if}
{#if varies}
	<button
		class="game-btn-secondary game-btn-small shrink-0"
		title="Show another look this ship can have"
		onclick={randomize}>Randomize</button
	>
{/if}
