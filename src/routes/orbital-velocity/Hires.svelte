<script lang="ts">
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { crewHelmet } from '$lib/data/orbitalVelocity/helmets';
	import { ESCORTS, termsOf } from '$lib/data/orbitalVelocity/hiredEscorts';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import type { EscortOffer, SavedEscort, ShipClass } from '$lib/types/orbitalVelocity';
	import EntryDetails from './ui/EntryDetails.svelte';
	import HelmetView from './ui/HelmetView.svelte';
	import PilotShot from './ui/PilotShot.svelte';

	interface Props {
		/** The pilots looking for work here, or null until the server has sent them. */
		pilots: EscortOffer[] | null;
		/** The ships that fly with the pilot already. */
		escorts: SavedEscort[];
		credits: number;
		preview: (ctx: CanvasRenderingContext2D, ship: ShipClass, size: number) => void;
		onhire: (id: string, keep: boolean) => void;
		ondismiss: (id: string) => void;
	}

	let { pilots, escorts, credits, preview, onhire, ondismiss }: Props = $props();

	const SIZE = 120;

	let pickedId = $state<string | null>(null);
	let picked = $derived(pilots?.find(({ id }) => id === pickedId) ?? pilots?.[0] ?? null);
	let full = $derived(escorts.length >= ESCORTS.most);

	function picture(shipClass: ShipClass) {
		return (canvas: HTMLCanvasElement) => {
			const dpr = window.devicePixelRatio || 1;
			canvas.width = canvas.height = Math.round(SIZE * dpr);
			const ctx = canvas.getContext('2d')!;
			ctx.scale(dpr, dpr);
			preview(ctx, shipClass, SIZE);
		};
	}

	const jumps = (count: number) => (count === 1 ? '1 jump' : `${count} jumps`);
</script>

<div class="flex flex-col gap-4">
	{#if !pilots}
		<p class="m-0 text-orb-muted">Seeing who is around.</p>
	{:else if !pilots.length}
		<p class="m-0 text-orb-muted">
			Nobody here is looking for escort work right now. The crowd changes every
			{Math.round(ESCORTS.crowdMs / 60_000)} minutes.
		</p>
	{:else}
		<div class="grid gap-6 lg:grid-cols-[18rem_1fr]">
			<ul class="m-0 flex list-none flex-col gap-1.5 p-0" aria-label="Pilots for hire">
				{#each pilots as pilot (pilot.id)}
					<li class="m-0">
						<button
							class="game-tile"
							aria-pressed={pilot.id === picked?.id}
							onclick={() => (pickedId = pilot.id)}
						>
							<HelmetView
								helmet={crewHelmet(pilot.look, null, pilot.shipClass)}
								class="size-14 shrink-0"
							/>
							<span class="min-w-0 py-1">
								<span class="game-text block text-xl leading-tight text-white">{pilot.name}</span>
								<span class="text-orb-muted">
									{SHIPS[pilot.shipClass].name} · from {formatCredits(pilot.fee)}
								</span>
							</span>
						</button>
					</li>
				{/each}
			</ul>
			{#if picked}
				{@const ship = SHIPS[picked.shipClass]}
				{@const offer = picked}
				<div class="flex flex-col items-start gap-3">
					<div class="flex flex-col items-start gap-6 sm:flex-row">
						<div class="flex shrink-0 items-end gap-2">
							{#key offer.shipClass}
								<canvas class="game-well size-30" aria-hidden="true" {@attach picture(ship)}
								></canvas>
							{/key}
							<PilotShot
								helmet={crewHelmet(offer.look, null, offer.shipClass)}
								class="w-44 sm:w-52"
							/>
						</div>
						<div class="flex min-w-0 flex-col gap-3">
							<EntryDetails
								name={offer.name}
								tags={[{ label: ship.name }, { label: sizeClassOf(ship).name }]}
								description={offer.about}
								facts={[
									['Contract', `${formatCredits(offer.fee)} for ${jumps(offer.jumps)}`],
									['For good', formatCredits(offer.keep)]
								]}
							/>
						</div>
					</div>
					<div class="flex flex-wrap gap-2">
						<button
							class="game-btn-primary"
							disabled={full || offer.fee > credits}
							onclick={() => onhire(offer.id, false)}
						>
							Hire for {jumps(offer.jumps)}
						</button>
						<button
							class="game-btn-secondary"
							disabled={full || offer.keep > credits}
							onclick={() => onhire(offer.id, true)}
						>
							Take on for good
						</button>
					</div>
					{#if full}
						<p class="m-0 text-orb-muted">
							{ESCORTS.most} ships fly with you already, which is as many as can.
						</p>
					{:else if offer.fee > credits}
						<p class="m-0 text-orb-muted">You can't cover the contract.</p>
					{/if}
				</div>
			{/if}
		</div>
	{/if}
	{#if escorts.length}
		<h3 class="game-heading m-0 mt-2">Flying with you</h3>
		<ul class="m-0 flex max-w-prose list-none flex-col gap-2 p-0">
			{#each escorts as escort (escort.id)}
				<li class="m-0 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
					<div class="flex min-w-0 items-center gap-3">
						<HelmetView
							helmet={crewHelmet(escort.look, escort.faction, escort.shipClass)}
							class="size-14 shrink-0"
						/>
						<div class="min-w-0">
							<div class="game-text text-white">{escort.name}</div>
							<div class="text-sm text-orb-muted">
								{SHIPS[escort.shipClass].name} · {termsOf(escort)}
							</div>
						</div>
					</div>
					<button class="game-btn-danger game-btn-small" onclick={() => ondismiss(escort.id)}>
						Let go
					</button>
				</li>
			{/each}
		</ul>
	{/if}
</div>
