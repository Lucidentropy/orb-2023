<script lang="ts">
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { formatCredits, GOODS, onlyBought, tradeAt } from '$lib/data/orbitalVelocity/goods';
	import { MINERS } from '$lib/data/orbitalVelocity/mining';
	import { CARGO_GROUPS, SPECIALTY_ROOM } from '$lib/data/orbitalVelocity/cargoGroups';
	import type {
		CargoGroupId,
		FactionId,
		GoodId,
		MarketPrice,
		PilotHoldings,
		ShipClassId
	} from '$lib/types/orbitalVelocity';
	import { turnsText } from '$lib/data/orbitalVelocity/cargoTraits';
	import { aboard, bonusText, CREW } from '$lib/data/orbitalVelocity/crew';
	import Segmented from './ui/Segmented.svelte';

	const LEVELS = { low: 'Low', medium: 'Medium', high: 'High' };
	const AMOUNTS = [
		{ id: 1, label: '1 t' },
		{ id: 10, label: '10 t' },
		{ id: 0, label: 'Most' }
	];

	interface Props {
		/** Null until the server has said. */
		prices: MarketPrice[] | null;
		/** The server isn't giving prices, so nothing can be traded. */
		offline: boolean;
		holdings: PilotHoldings;
		/** What the pilot's ship holds more of. */
		specialty: CargoGroupId;
		/** Tons of a good that still fit in the hold. */
		room: (good: GoodId) => number;
		/** Buys tons, or sells them when it's below 0. */
		ontrade: (good: GoodId, tons: number) => void;
		ship: ShipClassId;
		faction: FactionId | null;
	}

	let { prices, offline, holdings, specialty, room, ontrade, ship, faction }: Props = $props();

	/** Tons per trade. 0 is as many as can be bought or sold. */
	let amount = $state(1);

	/** The most tons that fit and can be paid for, found by halving as the price rises with each ton. */
	function mostToBuy(price: MarketPrice): number {
		let [low, high] = [0, room(price.good)];
		while (low < high) {
			const mid = Math.ceil((low + high) / 2);
			if (tradeAt(price, mid).credits <= holdings.credits) low = mid;
			else high = mid - 1;
		}
		return low;
	}

	function buyTons(price: MarketPrice): number {
		const most = mostToBuy(price);
		return amount ? Math.min(amount, most) : most;
	}

	function sellTons(price: MarketPrice): number {
		const held = holdings.cargo[price.good] ?? 0;
		return amount ? Math.min(amount, held) : held;
	}

	const percent = (pressure: number) => `${pressure > 0 ? '+' : ''}${Math.round(pressure * 100)}%`;

	let trader = $derived(aboard(holdings.crew, ship).find((id) => CREW[id].bonus.kind === 'profit'));
	let full = $derived(!!prices?.length && prices.every(({ good }) => !room(good)));

	/** Goods in the hold that this port doesn't deal in. */
	let unsold = $derived(
		(Object.entries(holdings.cargo) as [GoodId, number][]).filter(
			([good]) => prices && !prices.some((price) => price.good === good)
		)
	);
</script>

<div class="flex flex-col gap-3">
	{#if !offline}
		<div class="flex flex-wrap items-center justify-between gap-2">
			<p class="m-0 text-orb-muted">Prices are per ton, and move as people buy and sell.</p>
			<Segmented
				label="Tons per trade"
				options={AMOUNTS}
				value={amount}
				onpick={(id) => (amount = id)}
			/>
		</div>
	{/if}
	{#if offline}
		<p class="game-error m-0" role="status">
			The market is offline. The server isn’t sending prices, so you can’t buy or sell for now. It
			opens again by itself once they’re back.
		</p>
	{:else if !prices}
		<p class="m-0 text-orb-muted">Waiting for the market's prices.</p>
	{:else if !prices.length}
		<p class="m-0 text-orb-muted">Nobody here buys or sells anything.</p>
	{:else}
		<ul class="m-0 flex list-none flex-col gap-1.5 p-0" aria-label="Goods">
			{#each prices as price (price.good)}
				{@const good = GOODS[price.good]}
				{@const held = holdings.cargo[price.good] ?? 0}
				{@const buy = buyTons(price)}
				{@const sell = sellTons(price)}
				<li
					class={[
						'game-item m-0 flex flex-wrap items-center gap-x-4 gap-y-2',
						held && 'game-item-on'
					]}
				>
					<span class="min-w-0 flex-1 basis-52">
						<span class="game-text block text-lg leading-tight text-white">
							{good.name}
							{#if CARGO_GROUPS[specialty].goods.includes(good.id)}
								<span
									class="game-tag ml-1 align-middle"
									title="Your ship is built for {CARGO_GROUPS[
										specialty
									].name.toLowerCase()}. It holds {SPECIALTY_ROOM} times as much while there’s nothing else in the hold."
									>Specialty</span
								>
							{/if}
						</span>
						<span class="text-sm text-orb-muted">
							{good.description}
							{#if good.turns}
								{good.turns.label} after {good.turns.days} days, and turns into {GOODS[
									good.turns.into
								].name.toLowerCase()}.
							{/if}
						</span>
					</span>
					<span class="game-tag w-20 justify-center">{LEVELS[price.level]}</span>
					<span class="w-28 text-right tabular-nums">
						<span class="block text-white">{formatCredits(price.price)}</span>
						{#if Math.abs(price.pressure) >= 0.01}
							<span class="text-sm text-orb-subtle">{percent(price.pressure)} from trading</span>
						{/if}
					</span>
					<span class="w-20 text-right text-orb-muted tabular-nums">
						{held ? `${held} t held` : 'None held'}
						{#if held && good.turns}
							<span class="block text-sm text-(--orb-warning)">
								{turnsText(good.id, holdings.ages)}
							</span>
						{/if}
					</span>
					<span class="flex min-w-32 justify-end gap-2">
						{#if !onlyBought(good.id)}
							<button
								class="game-btn-secondary game-btn-small"
								disabled={!buy}
								title={buy
									? `${buy} t for ${formatCredits(tradeAt(price, buy).credits)}`
									: undefined}
								onclick={() => ontrade(price.good, buy)}>Buy</button
							>
						{/if}
						<button
							class="game-btn-secondary game-btn-small"
							disabled={!sell}
							title={sell
								? `${sell} t for ${formatCredits(tradeAt(price, -sell).credits)}`
								: undefined}
							onclick={() => ontrade(price.good, -sell)}>Sell</button
						>
					</span>
				</li>
			{/each}
		</ul>
		{#if faction === MINERS.faction}
			<p class="m-0 text-orb-muted">
				{FACTIONS[faction].name} pays well for minerals, and thinks more of you for every load.
			</p>
		{/if}
		{#if trader}
			<p class="m-0 text-orb-muted">
				{CREW[trader].name} is with you: {bonusText(trader, holdings.crew.days[trader] ?? 0)}. That
				goes by what you paid for them.
			</p>
		{/if}
		{#if full}
			<p class="m-0 text-orb-muted">The hold is full. Sell something to make room.</p>
		{/if}
		{#if unsold.length}
			<p class="m-0 text-orb-muted">
				Nobody here buys your {unsold
					.map(([good, tons]) => `${GOODS[good].name.toLowerCase()} (${tons} t)`)
					.join(', ')}.
			</p>
		{/if}
	{/if}
</div>
