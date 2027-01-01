<script lang="ts">
	import { CARGO_GROUPS } from '$lib/data/orbitalVelocity/cargoGroups';
	import { minedRoomText } from '$lib/data/orbitalVelocity/mining';
	import { turnsText } from '$lib/data/orbitalVelocity/cargoTraits';
	import { FISH_PRICES } from '$lib/data/orbitalVelocity/fishBuyers';
	import { fishTons } from '$lib/data/orbitalVelocity/fishing';
	import { formatCredits, GOODS } from '$lib/data/orbitalVelocity/goods';
	import {
		cargoSpaceOf,
		cargoText,
		escortSpaceOf,
		isSpecialty,
		passengersAboard,
		spaceOf,
		spaceTaken
	} from '$lib/data/orbitalVelocity/missions';
	import { OUTFITS, passengerRoomOf, spareMass } from '$lib/data/orbitalVelocity/outfits';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { spareName, stacked, storeName } from '$lib/data/orbitalVelocity/spares';
	import type { CargoGroupId, GoodId, PilotHoldings, SavedShip } from '$lib/types/orbitalVelocity';
	import Blocks from './ui/Blocks.svelte';
	import StatusIcon, { type StatusIconId } from './ui/StatusIcon.svelte';

	interface Props {
		ship: SavedShip;
		holdings: PilotHoldings;
		landed: boolean;
		/** Puts every ton of a good out of the hold. */
		onjettison: (good: GoodId) => void;
	}

	let { ship, holdings, landed, onjettison }: Props = $props();

	interface Stack {
		key: string;
		icon: StatusIconId;
		name: string;
		amount: string;
		/** The space it takes, if that's less than its tons. */
		takes?: string;
		about: string;
		/** What to look out for, such as when it spoils. */
		warning?: string;
		value?: string;
		good?: GoodId;
	}

	const BLOCKS = 40;
	/** The fewest squares the hold shows, so there are empty ones to fill. */
	const SQUARES = 10;
	const groups = Object.entries(CARGO_GROUPS) as [CargoGroupId, { goods: GoodId[] }][];
	const iconOf = (good: GoodId): StatusIconId =>
		groups.find(([, { goods }]) => goods.includes(good))?.[0] ?? 'cargo';
	const amount = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 1 });

	let specs = $derived(SHIPS[ship.shipClass].specs);
	let specialty = $derived(specs.specialty);
	let hold = $derived({
		used: spaceTaken({ ship, ...holdings }),
		most: cargoSpaceOf({ ship, ...holdings })
	});
	let escorted = $derived(escortSpaceOf(holdings.escorts));
	let seats = $derived({ used: passengersAboard(holdings), most: passengerRoomOf(ship) });
	let loaded = $derived(
		holdings.missions.flatMap((mission) =>
			mission.cargo && mission.loaded ? [{ mission, cargo: mission.cargo }] : []
		)
	);
	let travellers = $derived(loaded.filter(({ cargo }) => cargo.kind === 'passengers'));

	const takes = (good: GoodId | 'fish' | null, tons: number) =>
		isSpecialty(ship, good)
			? `Takes ${amount(spaceOf({ ship, ...holdings }, good, tons))} t of space`
			: undefined;

	let stacks = $derived<Stack[]>([
		...(Object.entries(holdings.cargo) as [GoodId, number][])
			.filter(([, tons]) => tons > 0)
			.map(([good, tons]) => ({
				key: good,
				icon: iconOf(good),
				name: GOODS[good].name,
				amount: `${amount(tons)} t`,
				takes: takes(good, tons),
				about: GOODS[good].description,
				warning:
					[GOODS[good].illegal && 'Contraband', turnsText(good, holdings.ages)]
						.filter(Boolean)
						.join(' · ') || undefined,
				value: GOODS[good].notTraded
					? undefined
					: `Usually ${formatCredits(GOODS[good].base)} a ton`,
				good
			})),
		...loaded
			.filter(({ cargo }) => cargo.kind === 'goods')
			.map(({ mission, cargo }) => ({
				key: mission.id,
				icon: 'freight' as const,
				name: mission.title,
				amount: cargo.kind === 'goods' ? `${amount(cargo.tons)} t` : '',
				takes: cargo.kind === 'goods' ? takes(cargo.good ?? null, cargo.tons) : undefined,
				about: `Mission cargo: ${cargoText(cargo)}.`
			})),
		...stacked(holdings.spares).map(({ spare, count }) => ({
			key: `${spare.id}:${spare.edition ?? ''}`,
			icon: 'equipmentSpare' as const,
			name: spareName(spare) + (count > 1 ? ` × ${count}` : ''),
			amount: `${amount(spareMass(spare) * count)} t`,
			about: OUTFITS[spare.id].description
		})),
		...(holdings.fish
			? [
					{
						key: 'fish',
						icon: 'fish' as const,
						name: `Space fish × ${holdings.fish}`,
						amount: `${fishTons(holdings.fish)} t`,
						takes: takes('fish', fishTons(holdings.fish)),
						about: 'Caught by you. In some bars there’s someone who buys them.',
						value: `Usually ${FISH_PRICES.least} to ${formatCredits(FISH_PRICES.most)} each`
					}
				]
			: [])
	]);
	let pickedKey = $state<string | null>(null);
	let picked = $derived(stacks.find(({ key }) => key === pickedKey) ?? stacks[0] ?? null);

	const lit = ({ used, most }: { used: number; most: number }) =>
		used > 0 && most > 0 ? Math.max(1, Math.min(BLOCKS, Math.round((used / most) * BLOCKS))) : 0;
</script>

{#snippet room(icon: StatusIconId, label: string, of: { used: number; most: number }, unit = '')}
	{@const over = of.used > of.most}
	<div class="game-readout flex-1 basis-64">
		<div class="flex items-end justify-between gap-3">
			<span class="game-label flex items-center gap-2">
				<StatusIcon {icon} class="size-5" />{label}
			</span>
			<span
				class={[
					'game-text text-3xl leading-none tabular-nums',
					over ? 'text-(--orb-danger)' : 'text-white'
				]}
			>
				{amount(of.used)}<span class="ml-1.5 text-base text-orb-subtle"
					>/ {amount(of.most)}{unit}</span
				>
			</span>
		</div>
		<Blocks lit={lit(of)} of={BLOCKS} tone={over ? 'var(--orb-danger)' : undefined} />
	</div>
{/snippet}

<div class="flex flex-col gap-5">
	<div class="flex flex-wrap gap-3">
		{@render room('cargo', 'Hold', hold, ' t')}
		{@render room('passengers', 'Passengers', seats)}
	</div>
	{#if escorted}
		<p class="m-0 flex items-center gap-2 text-sm text-orb-muted">
			<StatusIcon icon="escorts" class="size-5 text-orb-highlight" />
			{amount(escorted)} t of the hold is aboard your escorts. Lose one, and what no longer fits goes
			adrift.
		</p>
	{/if}

	<div class="grid gap-4 md:grid-cols-[minmax(0,1fr)_17rem]">
		<section class="m-0 flex min-w-0 flex-col gap-3">
			<h3 class="game-heading m-0">In the hold</h3>
			<div class="hold grid gap-2">
				{#each stacks as stack (stack.key)}
					<button
						class="game-tile game-card square"
						aria-pressed={stack.key === picked?.key}
						onclick={() => (pickedKey = stack.key)}
					>
						<span class="flex w-full items-start justify-between">
							<StatusIcon icon={stack.icon} class="size-9" />
							{#if stack.warning}
								<span class="size-2 bg-(--orb-warning)" title={stack.warning}></span>
							{/if}
						</span>
						<span class="game-text mt-auto text-xl leading-none text-white tabular-nums">
							{stack.amount}
						</span>
						<span class="line-clamp-2 text-sm leading-tight">{stack.name}</span>
						{#if stack.takes}
							<span class="text-xs leading-tight text-orb-muted">{stack.takes}</span>
						{/if}
					</button>
				{/each}
				{#each { length: Math.max(0, SQUARES - stacks.length) }, at (at)}
					<div class="square border border-dashed border-border-faint" aria-hidden="true"></div>
				{/each}
			</div>
		</section>

		<section class="m-0 flex min-w-0 flex-col items-start gap-3">
			{#if picked}
				{@const { good } = picked}
				<StatusIcon icon={picked.icon} class="size-16 text-orb-highlight" />
				<h3 class="game-title game-title-small m-0">{picked.name}</h3>
				<div class="game-text text-3xl leading-none text-white tabular-nums">
					{picked.amount}
				</div>
				{#if picked.takes}
					<p class="m-0 text-sm text-orb-muted">{picked.takes}, as your ship is built for it.</p>
				{/if}
				{#if picked.warning}
					<span class="game-tag game-tag-warning whitespace-normal!">{picked.warning}</span>
				{/if}
				<p class="m-0 text-orb-highlight">{picked.about}</p>
				{#if picked.value}
					<p class="m-0 text-sm text-orb-muted">{picked.value}</p>
				{/if}
				<button
					class="game-btn-danger"
					title="Puts all of it out of the hold, to drift where you are."
					disabled={!good || landed}
					onclick={() => good && onjettison(good)}
				>
					Jettison
				</button>
				{#if !good}
					<p class="m-0 text-sm text-orb-muted">Only trade goods can be jettisoned.</p>
				{:else if landed}
					<p class="m-0 text-sm text-orb-muted">You can jettison this once you’ve left the port.</p>
				{/if}
			{:else}
				<p class="m-0 text-orb-muted">The hold is empty.</p>
			{/if}
		</section>
	</div>

	{#if travellers.length}
		<section class="m-0 flex flex-col gap-3">
			<h3 class="game-heading m-0">Passengers aboard</h3>
			<ul class="m-0 grid list-none gap-2 p-0 md:grid-cols-2">
				{#each travellers as { mission, cargo } (mission.id)}
					<li class="game-item m-0 flex items-center gap-3">
						<StatusIcon icon="passengers" class="size-7" />
						<div class="min-w-0">
							<div class="game-text text-white">{cargoText(cargo)}</div>
							<div class="text-sm text-orb-muted">{mission.title}</div>
						</div>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if holdings.storage.length}
		<section class="m-0 flex flex-col gap-3">
			<h3 class="game-heading m-0">Stored elsewhere</h3>
			<ul class="m-0 grid list-none gap-2 p-0 md:grid-cols-2">
				{#each holdings.storage as store (store.port)}
					<li class="game-item m-0">
						<div class="game-text text-white">{storeName(store)}</div>
						<div class="text-sm text-orb-muted">
							{stacked(store.spares)
								.map(({ spare, count }) => spareName(spare) + (count > 1 ? ` × ${count}` : ''))
								.join(', ')}
						</div>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<p class="m-0 flex items-center gap-2 text-sm text-orb-muted">
		<StatusIcon icon={specialty} class="size-5 text-orb-highlight" />
		Specialty cargo is {CARGO_GROUPS[specialty].name.toLowerCase()}: {specs.specialtyRoom} t takes 1
		t of space{escorted ? ' in your own ship. Escorts have ordinary holds' : ''}. {minedRoomText(
			ship.shipClass
		)}
	</p>
</div>

<style>
	.hold {
		grid-template-columns: repeat(auto-fill, minmax(7rem, 1fr));
	}

	.square {
		min-height: 7.5rem;
	}
</style>
