<script lang="ts">
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { crewHelmet } from '$lib/data/orbitalVelocity/helmets';
	import { ESCORTS, escortWeapons, termsOf } from '$lib/data/orbitalVelocity/hiredEscorts';
	import { OUTFITS } from '$lib/data/orbitalVelocity/outfits';
	import { shipPicture, weaponPicture } from '$lib/data/orbitalVelocity/pictures';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import type {
		EscortOffer,
		SavedEscort,
		ShipClass,
		ShipClassId
	} from '$lib/types/orbitalVelocity';
	import Gauges from './ui/Gauges.svelte';
	import HelmetView from './ui/HelmetView.svelte';
	import PilotShot from './ui/PilotShot.svelte';

	interface Props {
		/** The pilots looking for work here, or null until the server has sent them. */
		pilots: EscortOffer[] | null;
		/** The ships that fly with the pilot already. */
		escorts: SavedEscort[];
		credits: number;
		onhire: (id: string, keep: boolean) => void;
		ondismiss: (id: string) => void;
	}

	let { pilots, escorts, credits, onhire, ondismiss }: Props = $props();

	let pickedId = $state<string | null>(null);
	let picked = $derived(pilots?.find(({ id }) => id === pickedId) ?? pilots?.[0] ?? null);
	let full = $derived(escorts.length >= ESCORTS.most);

	const ordinary = Object.values(SHIPS).filter(({ special }) => !special);
	const most = (read: (ship: ShipClass) => number) => Math.max(...ordinary.map(read));
	const MOST = {
		shield: most(({ specs }) => specs.shield),
		hull: most(({ specs }) => specs.health),
		speed: most(({ stats }) => stats.maxSpeed),
		cargo: most(({ specs }) => specs.cargo)
	};

	const gaugesOf = (id: ShipClassId) => {
		const { specs, stats } = SHIPS[id];
		return [
			{
				label: 'Shield',
				value: specs.shield,
				most: MOST.shield,
				tone: 'var(--game-shield)',
				scale: 'wide' as const
			},
			{
				label: 'Hull',
				value: specs.health,
				most: MOST.hull,
				tone: 'var(--game-hull)',
				scale: 'wide' as const
			},
			{ label: 'Top speed', value: stats.maxSpeed, most: MOST.speed, unit: ' m/s' },
			{
				label: 'Cargo',
				value: specs.cargo,
				most: MOST.cargo,
				unit: ' t',
				scale: 'wide' as const
			}
		];
	};

	const jumps = (count: number) => (count === 1 ? '1 jump' : `${count} jumps`);
</script>

<div class="flex flex-1 flex-col gap-4">
	{#if !pilots}
		<p class="game-empty">Seeing who is around.</p>
	{:else if !pilots.length}
		<p class="game-empty">
			<span>Nobody here is looking for escort work right now.</span>
			<span>The crowd changes every {Math.round(ESCORTS.crowdMs / 60_000)} minutes.</span>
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
				{@const weapons = escortWeapons(offer)}
				<article class="hire game-well flex min-w-0 flex-col self-start">
					<div class="grid md:grid-cols-[2fr_3fr]">
						<div class="flex flex-col gap-3 p-4">
							<h4 class="game-title game-title-small">{offer.name}</h4>
							<PilotShot
								helmet={crewHelmet(offer.look, null, offer.shipClass)}
								class="w-44 sm:w-52"
							/>
							<p class="m-0 text-orb-highlight">{offer.about}</p>
						</div>
						<section class="brings m-0 flex flex-col gap-3 p-4">
							<div class="flex items-center justify-between gap-4">
								<div class="min-w-0">
									<p class="game-label m-0">Brings</p>
									<h4 class="game-text m-0 text-2xl leading-tight text-white">{ship.name}</h4>
									<p class="m-0 text-orb-muted">{sizeClassOf(ship).name}</p>
								</div>
								<img
									class="size-20 shrink-0 object-contain"
									src={shipPicture(offer.shipClass)}
									alt=""
									draggable="false"
								/>
							</div>
							<Gauges gauges={gaugesOf(offer.shipClass)} />
							{#if weapons.length}
								<ul
									class="m-0 grid list-none gap-x-4 gap-y-1 p-0 sm:grid-cols-2"
									aria-label="Weapons"
								>
									{#each weapons as { id, count } (id)}
										{@const { name, weapon } = OUTFITS[id]}
										{@const picture = weapon && weaponPicture(weapon)}
										<li class="m-0 flex min-w-0 items-center gap-2">
											{#if picture}
												<img
													class="size-8 shrink-0 object-contain"
													src={picture}
													alt=""
													draggable="false"
												/>
											{/if}
											<span class="leading-tight text-white"
												>{count > 1 ? `${count} × ${name}` : name}</span
											>
										</li>
									{/each}
								</ul>
							{/if}
							<p class="m-0 text-orb-muted">
								{ship.specs.cargo
									? 'Fights beside you, and their hold is added to yours.'
									: 'Fights beside you. Has no room for cargo.'}
							</p>
						</section>
					</div>
					<footer class="game-window-foot px-4 py-3">
						<div class="flex flex-wrap gap-x-6 gap-y-2">
							<div>
								<p class="game-label m-0">For {jumps(offer.jumps)}</p>
								<p class="m-0 text-2xl leading-tight text-white tabular-nums">
									{formatCredits(offer.fee)}
								</p>
							</div>
							<div>
								<p class="game-label m-0">For good</p>
								<p class="m-0 text-2xl leading-tight text-white tabular-nums">
									{formatCredits(offer.keep)}
								</p>
							</div>
						</div>
						<div class="ml-auto flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
							{#if full}
								<p class="m-0 text-(--orb-warning)">
									{ESCORTS.most} ships fly with you already, which is as many as can.
								</p>
							{:else if offer.fee > credits}
								<p class="m-0 text-(--orb-warning)">You can't cover the contract.</p>
							{/if}
							<button
								class="game-btn-secondary"
								disabled={full || offer.keep > credits}
								onclick={() => onhire(offer.id, true)}
							>
								Take on for good
							</button>
							<button
								class="game-btn-primary"
								disabled={full || offer.fee > credits}
								onclick={() => onhire(offer.id, false)}
							>
								Hire for {jumps(offer.jumps)}
							</button>
						</div>
					</footer>
				</article>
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
								{#if escort.disabled}
									<span class="text-(--orb-danger)">Ship disabled.</span> Bring them back from the Escorts
									tab of your status.
								{:else}
									{[
										SHIPS[escort.shipClass].name,
										`${SHIPS[escort.shipClass].specs.cargo} t hold`,
										termsOf(escort)
									]
										.filter(Boolean)
										.join(' · ')}
								{/if}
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

<style>
	.hire {
		border-top: 2px solid var(--orb-highlight);
	}

	.brings {
		background: var(--game-bar);
	}
</style>
