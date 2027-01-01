<script lang="ts">
	import { untrack } from 'svelte';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import {
		formatCredits,
		GOODS,
		homeOf,
		MARKET,
		onlyBought,
		tradeAt
	} from '$lib/data/orbitalVelocity/goods';
	import { MINERS } from '$lib/data/orbitalVelocity/mining';
	import { tonsInSpace } from '$lib/data/orbitalVelocity/missions';
	import { CARGO_GROUPS } from '$lib/data/orbitalVelocity/cargoGroups';
	import { RARE } from '$lib/data/orbitalVelocity/rareGoods';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import type {
		CargoGroupId,
		FactionId,
		GoodId,
		MarketPrice,
		PilotHoldings,
		ShipClassId
	} from '$lib/types/orbitalVelocity';
	import { turnsText } from '$lib/data/orbitalVelocity/cargoTraits';
	import { aboard, bonusText, costOf, CREW, tonsOwned } from '$lib/data/orbitalVelocity/crew';
	import PlaceIcon from './ui/PlaceIcon.svelte';
	import PlaceTabs, { type PlaceTab } from './ui/PlaceTabs.svelte';
	import Segmented from './ui/Segmented.svelte';
	import StatusIcon from './ui/StatusIcon.svelte';

	type Side = 'buy' | 'sell';

	const SECTIONS: { id: CargoGroupId; name: string }[] = [
		{ id: 'provisions', name: 'Provisions' },
		{ id: 'liquids', name: 'Liquids' },
		{ id: 'equipment', name: 'Equipment' },
		{ id: 'valuables', name: 'Valuables' },
		{ id: 'contraband', name: 'Contraband' },
		{ id: 'minerals', name: 'Metals and minerals' }
	];
	/** The most a price's bar shows, as a share of the usual price. */
	const WIDEST = 0.3;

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

	/** The biggest freighters mix several goods, so they get a step between a few tons and a full hold. */
	let amounts = $derived([
		{ id: 1, label: '1 t' },
		{ id: 10, label: '10 t' },
		...(SHIPS[ship].career === 'freight-baron' ? [{ id: 1000, label: '1,000 t' }] : []),
		{ id: 0, label: 'Most' }
	]);

	/** Tons per trade. 0 is as many as can be bought or sold. */
	let amount = $state(1);
	let wanted = $state<GoodId | null>(null);

	const soldHere = ({ good, left }: MarketPrice) =>
		GOODS[good].rare ? left !== undefined : !onlyBought(good);

	const holds = ({ good }: MarketPrice) => !!holdings.cargo[good];

	let forSale = $derived(prices?.filter(soldHere) ?? []);

	/** What the port pays, which for its own rare good is less than it asks. */
	let wantedHere = $derived(
		(prices ?? [])
			.filter((price) => !GOODS[price.good].rare || holds(price))
			.map((price) =>
				GOODS[price.good].rare ? { ...price, price: tradeAt(price, -1).credits } : price
			)
	);

	/** Opens on Sell for whoever brought something the port buys. */
	let side = $state<Side>(untrack(() => wantedHere.some(holds)) ? 'sell' : 'buy');
	let shown = $derived(side === 'buy' ? forSale : wantedHere);

	/** The most tons that are left, fit and can be paid for, found by halving as the price rises with each ton. */
	function mostToBuy(price: MarketPrice): number {
		let [low, high] = [0, Math.min(room(price.good), price.left ?? Infinity)];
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

	/** What selling tons brings in over what the pilot paid for them, below 0 for a loss. */
	const profitFrom = (price: MarketPrice, tons: number) =>
		tradeAt(price, -tons).credits -
		costOf(holdings.crew.paid, price.good, tons, tonsOwned(holdings, price.good));

	/** How far a price is from what the good usually costs, as a share. */
	const changeOf = ({ good, price }: MarketPrice) => price / GOODS[good].base - 1;

	const percent = (share: number) => {
		const rounded = Math.round(share * 100);
		return `${rounded > 0 ? '+' : rounded < 0 ? '−' : ''}${Math.abs(rounded)}%`;
	};

	const trendOf = (share: number) =>
		Math.round(share * 100) > 0 ? 'up' : Math.round(share * 100) < 0 ? 'down' : 'flat';

	const ARROWS = { up: '▲', down: '▼', flat: '' };

	let sections = $derived.by(() => {
		const mine = side === 'sell' ? shown.filter(holds) : [];
		const rest = shown.filter((price) => !mine.includes(price));
		return [
			{ id: 'mine', name: 'In your hold', goods: mine },
			{ id: 'rare', name: 'Rare goods', goods: rest.filter(({ good }) => GOODS[good].rare) },
			...SECTIONS.map((section) => ({
				...section,
				goods: CARGO_GROUPS[section.id].goods.flatMap(
					(id) => rest.find(({ good }) => good === id && !GOODS[good].rare) ?? []
				)
			}))
		].filter(({ goods }) => goods.length);
	});

	/** What stands out here: the best good to buy, the best to sell, and what the hold would bring. */
	let headlines = $derived.by(() => {
		const low = forSale.toSorted((a, b) => changeOf(a) - changeOf(b))[0];
		const high = wantedHere.toSorted((a, b) => changeOf(b) - changeOf(a))[0];
		return {
			low: low && trendOf(changeOf(low)) === 'down' ? low : null,
			high: high && trendOf(changeOf(high)) === 'up' ? high : null,
			hold: wantedHere.reduce(
				(sum, price) => sum + tradeAt(price, -(holdings.cargo[price.good] ?? 0)).credits,
				0
			)
		};
	});

	let tabs = $derived<PlaceTab<Side>[]>([
		{
			id: 'buy',
			label: 'Buy',
			note: forSale.length ? `Goods for sale: ${forSale.length}` : 'Nothing for sale'
		},
		{
			id: 'sell',
			label: 'Sell',
			note: headlines.hold
				? `Your cargo brings ${formatCredits(headlines.hold)}`
				: 'Nothing to sell here',
			news: headlines.hold > 0
		}
	]);

	let picked = $derived(shown.find(({ good }) => good === wanted) ?? sections[0]?.goods[0]);

	let trader = $derived(aboard(holdings.crew, ship).find((id) => CREW[id].bonus.kind === 'profit'));
	let full = $derived(!!prices?.length && prices.every(({ good }) => !room(good)));

	/** Goods in the hold that this port doesn't deal in. */
	let unsold = $derived(
		(Object.entries(holdings.cargo) as [GoodId, number][]).filter(
			([good]) => prices && !prices.some((price) => price.good === good)
		)
	);
</script>

{#snippet change(share: number)}
	{@const trend = trendOf(share)}
	<span class={['tabular-nums', trend]}>
		<span aria-hidden="true">{ARROWS[trend]}</span>
		{percent(share)}
	</span>
{/snippet}

{#snippet headline(label: string, price: MarketPrice | null, none: string)}
	<div class="game-readout">
		<dt class="game-label">{label}</dt>
		<dd class="m-0 flex items-baseline justify-between gap-2">
			{#if price}
				<span class="truncate text-lg leading-tight text-white">{GOODS[price.good].name}</span>
				{@render change(changeOf(price))}
			{:else}
				<span class="text-lg leading-tight text-orb-muted">{none}</span>
			{/if}
		</dd>
	</div>
{/snippet}

{#snippet tabIcon(id: Side)}
	{#if id === 'buy'}
		<PlaceIcon place="trade" class="size-8" />
	{:else}
		<StatusIcon icon="cargo" class="size-8" />
	{/if}
{/snippet}

{#if offline}
	<p class="game-empty text-(--orb-danger-muted)" role="status">
		<span>The market is offline.</span>
		<span>The server isn’t sending prices, so you can’t buy or sell for now.</span>
		<span>It opens again by itself once they’re back.</span>
	</p>
{:else if !prices}
	<p class="game-empty">Waiting for the market's prices.</p>
{:else if !prices.length}
	<p class="game-empty">Nobody here buys or sells anything.</p>
{:else}
	<PlaceTabs {tabs} bind:tab={side} label="Market" icon={tabIcon} />
	{#if picked}
		{@render board(picked)}
	{:else}
		<p class="game-empty">
			{side === 'buy' ? 'Nothing is for sale here.' : 'Nobody here buys anything.'}
		</p>
	{/if}
{/if}

{#snippet board(picked: MarketPrice)}
	<dl class="m-0 grid auto-cols-fr grid-flow-col gap-2 max-md:hidden">
		{#if side === 'buy'}
			{@render headline('Cheapest to buy', headlines.low, 'Nothing under the usual')}
		{:else}
			{@render headline('Pays the most over usual', headlines.high, 'Nothing over the usual')}
			<div class="game-readout">
				<dt class="game-label">Your cargo sells here for</dt>
				<dd class="m-0 text-lg leading-tight text-white tabular-nums">
					{formatCredits(headlines.hold)}
				</dd>
			</div>
		{/if}
	</dl>
	<div class="grid items-start gap-x-4 gap-y-3 md:grid-cols-[minmax(0,1fr)_19rem]">
		<div class="flex min-w-0 flex-col gap-3">
			<div class="board">
				<div class="line columns game-label" aria-hidden="true">
					<span>Goods</span>
					<span class="text-right">Held</span>
					<span class="text-right">Price a ton</span>
					<span class="text-right">Against usual</span>
					<span class="max-md:hidden"></span>
				</div>
				{#each sections as { id, name, goods } (id)}
					<section aria-label={name}>
						<h3 class="group">{name}</h3>
						{#each goods as price (price.good)}
							{@const held = holdings.cargo[price.good] ?? 0}
							{@const share = changeOf(price)}
							<button
								class="line quote"
								aria-pressed={price.good === picked.good}
								onclick={() => (wanted = price.good)}
							>
								<span class="truncate text-lg leading-tight">{GOODS[price.good].name}</span>
								<span class={['text-right tabular-nums', !held && 'none']}>
									{held ? `${held.toLocaleString('en-US')} t` : '–'}
								</span>
								<span class="price text-right text-lg leading-tight tabular-nums">
									{formatCredits(price.price)}
								</span>
								<span class="text-right">{@render change(share)}</span>
								<span class="swing max-md:hidden" aria-hidden="true">
									<i
										class={trendOf(share)}
										style:width="{(Math.min(WIDEST, Math.abs(share)) / WIDEST) * 50}%"
									></i>
								</span>
							</button>
						{/each}
					</section>
				{/each}
			</div>
			<div class="flex flex-col gap-1 text-orb-muted *:m-0">
				{#if side === 'sell' && faction === MINERS.faction}
					<p>
						{FACTIONS[faction].name} pays well for minerals, and thinks more of you for every load.
					</p>
				{/if}
				{#if side === 'sell' && trader}
					<p>
						{CREW[trader].name} is with you: {bonusText(trader, holdings.crew.days[trader] ?? 0)}.
						That goes by what you paid for them.
					</p>
				{/if}
				{#if side === 'sell' && unsold.length}
					<p>
						Nobody here buys your {unsold
							.map(([good, tons]) => `${GOODS[good].name.toLowerCase()} (${tons} t)`)
							.join(', ')}.
					</p>
				{/if}
			</div>
		</div>
		{@render order(picked)}
	</div>
{/snippet}

{#snippet order(price: MarketPrice)}
	{@const good = GOODS[price.good]}
	{@const held = holdings.cargo[good.id] ?? 0}
	{@const buy = buyTons(price)}
	{@const sell = sellTons(price)}
	{@const share = changeOf(price)}
	{@const least = Math.min(price.price, good.base * MARKET.levels.low)}
	{@const most = Math.max(price.price, good.base * MARKET.levels.high)}
	{@const along = (credits: number) =>
		`${(Math.log(credits / least) / Math.log(most / least)) * 100}%`}
	<section class="game-frame order" aria-label={side === 'buy' ? 'Buy' : 'Sell'}>
		<h3 class="game-title game-title-small max-md:hidden">{good.name}</h3>
		<div class="flex items-baseline justify-between gap-3">
			<span class="truncate text-lg text-white md:hidden">{good.name}</span>
			<span class="now text-white tabular-nums">{formatCredits(price.price)}</span>
			<span class="text-lg">{@render change(share)}</span>
		</div>
		<div class={good.rare ? 'hidden' : 'max-md:hidden'}>
			<div class="range" aria-hidden="true">
				<i class="usual" style:left={along(good.base)}></i>
				<i class={['here', trendOf(share)]} style:left={along(price.price)}></i>
			</div>
			<dl class="scale tabular-nums">
				<div>
					<dt class="game-label">Low</dt>
					<dd>{formatCredits(least)}</dd>
				</div>
				<div class="text-center">
					<dt class="game-label">Usual</dt>
					<dd>{formatCredits(good.base)}</dd>
				</div>
				<div class="text-right">
					<dt class="game-label">High</dt>
					<dd>{formatCredits(most)}</dd>
				</div>
			</dl>
		</div>
		<p class="m-0 text-orb-highlight max-md:hidden">
			{good.description}
			{#if good.turns}
				{good.turns.label} after {good.turns.days} days, and turns into {GOODS[
					good.turns.into
				].name.toLowerCase()}.
			{/if}
		</p>
		<dl class="game-facts tabular-nums max-md:hidden">
			<dt>In your hold</dt>
			<dd>{held.toLocaleString('en-US')} t</dd>
			<dt>Room for</dt>
			<dd>
				{room(good.id).toLocaleString('en-US')} t
				{#if CARGO_GROUPS[specialty].goods.includes(good.id)}
					<span class="game-tag ml-1">Specialty</span>
				{/if}
			</dd>
			{#if !good.rare && Math.abs(price.pressure) >= 0.01}
				<dt>From trading</dt>
				<dd>{percent(price.pressure)}</dd>
			{/if}
		</dl>
		{#if CARGO_GROUPS[specialty].goods.includes(good.id)}
			<p class="m-0 text-sm text-orb-muted max-md:hidden">
				Your ship is built for this: {tonsInSpace({ shipClass: ship }, good.id)} t takes 1 t of space.
			</p>
		{/if}
		{#if good.rare}
			<p class="m-0 text-orb-muted">
				{#if price.left !== undefined}
					{price.left} of {good.rare.stock} t left, for everyone. Only this port sells it, and an empty
					shelf takes a day to fill up again.
				{:else}
					It’s from {homeOf(good)?.name}.
				{/if}
				It sells for more the farther you take it, up to {RARE.farthest} jumps away.
			</p>
		{/if}
		{#if held && good.turns}
			<p class="m-0 text-(--orb-warning)">{turnsText(good.id, holdings.ages)}</p>
		{/if}
		<div class="amounts">
			<Segmented
				label="Tons per trade"
				options={amounts}
				value={amount}
				onpick={(id) => (amount = id)}
			/>
		</div>
		{#if side === 'buy'}
			<button
				class="game-btn-primary deal"
				disabled={!buy}
				onclick={() => ontrade(price.good, buy)}
			>
				<span>Buy {buy ? `${buy.toLocaleString('en-US')} t` : ''}</span>
				{#if buy}<span class="cost">{formatCredits(tradeAt(price, buy).credits)}</span>{/if}
			</button>
			{#if !buy}
				<p class="m-0 text-orb-muted">
					{price.left === 0
						? 'It’s sold out for now.'
						: full
							? 'The hold is full. Sell something to make room.'
							: room(good.id)
								? 'You can’t afford a ton of this.'
								: 'There’s no room for this in your hold.'}
				</p>
			{/if}
		{:else}
			<button
				class="game-btn-primary deal"
				disabled={!sell}
				onclick={() => ontrade(price.good, -sell)}
			>
				<span>Sell {sell ? `${sell.toLocaleString('en-US')} t` : ''}</span>
				{#if sell}<span class="cost">{formatCredits(tradeAt(price, -sell).credits)}</span>{/if}
			</button>
			{#if sell}
				{@const profit = profitFrom(price, sell)}
				<p class="m-0 flex justify-between gap-2 text-orb-muted">
					<span>{profit < 0 ? 'Loss' : 'Profit'} on {sell.toLocaleString('en-US')} t</span>
					<span class={['tabular-nums', profit > 0 ? 'up' : profit < 0 ? 'down' : 'flat']}>
						{profit > 0 ? '+' : profit < 0 ? '−' : ''}{formatCredits(Math.abs(profit))}
					</span>
				</p>
			{:else}
				<p class="m-0 text-orb-muted">You don’t have any of this.</p>
			{/if}
		{/if}
	</section>
{/snippet}

<style>
	.up {
		color: var(--orb-success);
	}

	.down {
		color: var(--orb-danger);
	}

	.flat {
		color: var(--orb-subtle);
	}

	.board {
		border: 1px solid var(--orb-border-faint);
		background: var(--game-well);
	}

	.line {
		display: grid;
		width: 100%;
		grid-template-columns: minmax(0, 1fr) 3.5rem 6rem 6.5rem 7rem;
		align-items: center;
		gap: 0.75rem;
		padding: 0 0.75rem;
	}

	.columns {
		min-height: 1.75rem;
		border-bottom: 1px solid var(--orb-border);
	}

	.group {
		padding: 0.125rem 0.75rem;
		background: var(--game-lit);
		color: var(--orb-highlight);
		font-size: 0.875rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}

	.quote {
		min-height: 1.875rem;
		border: 0;
		border-bottom: 1px solid var(--orb-border-faint);
		background: none;
		color: white;
		font-size: 1rem;
		text-align: left;
	}

	.quote .none {
		color: var(--orb-subtle);
	}

	.quote[aria-pressed='true'] {
		background: var(--orb-highlight);
		color: black;
	}

	.quote[aria-pressed='true'] :is(.up, .down, .flat, .none):not(i) {
		color: black;
	}

	.swing {
		position: relative;
		height: 0.625rem;
		background: linear-gradient(var(--orb-subtle), var(--orb-subtle)) center / 1px 100% no-repeat;
	}

	.swing > i {
		position: absolute;
		inset-block: 0.125rem;
		left: 50%;
		background: currentColor;
	}

	.swing > .down {
		right: 50%;
		left: auto;
	}

	.quote[aria-pressed='true'] .swing,
	.quote[aria-pressed='true'] .swing > i {
		background-color: transparent;
		color: black;
	}

	.quote[aria-pressed='true'] .swing > i {
		background: black;
	}

	.order {
		position: sticky;
		z-index: 1;
		bottom: 0;
		gap: 0.5rem;
		padding: 0.5rem;
		background: var(--orb-bg-deep);
	}

	.now {
		font-size: 1.125rem;
		line-height: 1;
	}

	.range {
		position: relative;
		height: 0.375rem;
		margin: 0.375rem 0 0.625rem;
		background: var(--orb-border-faint);
	}

	.range > i {
		position: absolute;
		width: 2px;
		transform: translateX(-50%);
	}

	.usual {
		inset-block: -0.125rem;
		background: var(--orb-subtle);
	}

	.here {
		inset-block: -0.375rem;
		background: currentColor;
	}

	.range > .here {
		width: 0.375rem;
	}

	.here.flat {
		color: white;
	}

	.scale {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		margin: 0;
	}

	.scale dd {
		margin: 0;
		color: var(--orb-highlight);
	}

	.amounts :global(.game-segmented) {
		width: 100%;
	}

	.amounts :global(.game-btn-filter) {
		flex: 1;
		justify-content: center;
	}

	.deal {
		justify-content: space-between;
	}

	.cost {
		letter-spacing: 0.02em;
		text-transform: none;
		font-variant-numeric: tabular-nums;
	}

	@media (width < 48rem) {
		.line {
			grid-template-columns: minmax(0, 1fr) 2.75rem 4.75rem 4rem;
			gap: 0.375rem;
			padding: 0 0.5rem;
		}
	}

	@media (width >= 48rem) {
		.order {
			top: 0;
			bottom: auto;
			gap: 0.75rem;
			padding: 1rem;
		}

		.now {
			font-size: 2rem;
		}
	}
</style>
