<script lang="ts">
	import { suppliesOf } from '$lib/data/orbitalVelocity/ammo';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { cargoSpaceOf, passengersAboard, spaceTaken } from '$lib/data/orbitalVelocity/missions';
	import { passengerRoomOf } from '$lib/data/orbitalVelocity/outfits';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import type { PilotHoldings, SavedShip } from '$lib/types/orbitalVelocity';
	import Blocks from './ui/Blocks.svelte';

	interface Props {
		ship: SavedShip;
		holdings: PilotHoldings;
		credits: number;
	}

	let { ship, holdings, credits }: Props = $props();

	const BLOCKS = 12;
	const tenths = (tons: number) => Math.round(tons * 10) / 10;

	let pilot = $derived({ ship, ...holdings });

	/** What the ship has aboard, against how much it has room for. */
	let gauges = $derived.by(() => {
		const space = cargoSpaceOf(pilot);
		const held = spaceTaken(pilot);
		const seats = passengerRoomOf(ship);
		const aboard = passengersAboard(pilot);
		const supplies = suppliesOf(ship);
		const ammo = supplies.reduce((sum, { left, most }) => sum + left / most, 0) / supplies.length;
		return [
			{ label: 'Cargo', text: `${tenths(held)} / ${space} t`, share: space ? held / space : 0 },
			...(seats
				? [{ label: 'Passengers', text: `${aboard} / ${seats}`, share: aboard / seats }]
				: []),
			...(supplies.length
				? [{ label: 'Ammo', text: `${Math.floor(ammo * 100)}%`, share: ammo }]
				: [])
		];
	});

	const lit = (share: number) =>
		share > 0 ? Math.min(BLOCKS, Math.max(1, Math.floor(share * BLOCKS))) : 0;
</script>

<dl class="m-0 flex flex-wrap items-end gap-x-6 gap-y-2">
	<div>
		<dt class="game-label">Credits</dt>
		<dd class="m-0 text-lg leading-tight text-white tabular-nums">{formatCredits(credits)}</dd>
	</div>
	<div class="max-md:hidden">
		<dt class="game-label">Your ship</dt>
		<dd class="m-0 text-lg leading-tight text-white">{SHIPS[ship.shipClass].name}</dd>
	</div>
	{#each gauges as { label, text, share } (label)}
		<div class="flex min-w-24 flex-1 flex-col gap-1.5 max-sm:basis-full sm:max-w-44">
			<div class="flex items-baseline justify-between gap-2">
				<dt class="game-label">{label}</dt>
				<dd class="m-0 text-sm leading-tight whitespace-nowrap text-white tabular-nums">{text}</dd>
			</div>
			<Blocks lit={lit(share)} of={BLOCKS} />
		</div>
	{/each}
</dl>
