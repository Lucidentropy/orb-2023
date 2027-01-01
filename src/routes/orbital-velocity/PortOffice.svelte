<script lang="ts">
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import {
		discountAt,
		pardonCost,
		portFaction,
		RANKS,
		rankWith,
		ratingOf,
		salaryOf,
		SALARY_CAP,
		TRIBUTE_DISCOUNT
	} from '$lib/data/orbitalVelocity/law';
	import {
		LICENSE_STANDING,
		LICENSE_TECH,
		licenseRefused,
		SOLD_LICENSES,
		techOf
	} from '$lib/data/orbitalVelocity/prices';
	import { STANDING_LIMIT, standingName } from '$lib/data/orbitalVelocity/record';
	import { tributeDue } from '$lib/data/orbitalVelocity/tribute';
	import { toHex } from '$lib/orbitalVelocity/colors';
	import type {
		LicenseId,
		PilotHoldings,
		ShipClassId,
		SystemObject
	} from '$lib/types/orbitalVelocity';
	import PlaceIcon from './ui/PlaceIcon.svelte';
	import RatingBadge from './ui/RatingBadge.svelte';
	import StatusIcon, { type StatusIconId } from './ui/StatusIcon.svelte';

	interface Props {
		port: SystemObject;
		holdings: PilotHoldings;
		/** The ship they fly, as some licenses are only for one class. */
		shipClass: ShipClassId;
		/** The pilot can buy what they can’t afford. */
		freeShops: boolean;
		onlicense: (license: LicenseId) => void;
		onpardon: () => void;
	}

	let { port, holdings, shipClass, freeShops, onlicense, onpardon }: Props = $props();

	let faction = $derived(portFaction(port));
	let level = $derived(Math.round((faction && holdings.standing[faction]) || 0));
	let rank = $derived(rankWith(holdings.standing, faction));
	/** Pirates don't give out ranks. */
	let ranks = $derived(faction === 'pirates' ? [] : RANKS);
	let next = $derived(ranks.find(({ from }) => from > level));
	let pardon = $derived(pardonCost(port, holdings.standing));
	let discount = $derived(discountAt(port, holdings.standing));
	let licensing = $derived(techOf(port) >= LICENSE_TECH);
	let salary = $derived(salaryOf(holdings));
	let tribute = $derived(tributeDue(holdings.dominated));
	let rating = $derived(ratingOf(holdings.record));

	const ICONS: Partial<Record<LicenseId, StatusIconId>> = {
		'heavy-weapons': 'weapons',
		'heavy-ships': 'escorts',
		'capital-ships': 'standing'
	};
	const percent = (share: number) => `${Math.round(share * 100)}%`;
	const signed = (amount: number) => `${amount > 0 ? '+' : ''}${amount}`;
	/** How far along the scale a standing is, from the left. */
	const along = (standing: number) => percent((standing + STANDING_LIMIT) / (2 * STANDING_LIMIT));
</script>

{#snippet fact(label: string, value: string)}
	<div class="flex items-baseline justify-between gap-3">
		<dt class="text-orb-highlight">{label}</dt>
		<dd class="m-0 text-right text-white tabular-nums">{value}</dd>
	</div>
{/snippet}

{#if faction}
	{@const { name, kind, color } = FACTIONS[faction]}
	<div class="grid items-start gap-5 md:grid-cols-[19rem_1fr]">
		<section
			class="record game-item m-0 flex flex-col gap-4 p-4!"
			style:--tint={toHex(color)}
			aria-label="Your record with {name}"
		>
			<div class="flex items-center gap-4">
				<span class="emblem game-text" aria-hidden="true"><span>{name[0]}</span></span>
				<div class="min-w-0 flex-1">
					<div class="game-label">Your record with</div>
					<h3 class="game-text m-0 text-xl leading-tight text-white">{name}</h3>
					<div class="text-sm text-orb-muted">{kind}</div>
				</div>
			</div>

			<div class="flex flex-col gap-2">
				<div class="flex items-end justify-between gap-3">
					<span class="game-text text-xl leading-none text-white">{standingName(level)}</span>
					<span
						class={[
							'game-text text-4xl leading-none tabular-nums',
							level < 0 ? 'text-(--orb-danger)' : 'text-white'
						]}
					>
						{signed(level)}
					</span>
				</div>
				<div class="scale" aria-hidden="true">
					<i
						class={['level', level < 0 && 'below']}
						style:left={along(Math.min(0, level))}
						style:right={along(-Math.max(0, level))}
					></i>
					<i class="middle"></i>
					{#each ranks as { from } (from)}
						<i class={['rank', level >= from && 'reached']} style:left={along(from)}></i>
					{/each}
				</div>
				{#if next}
					<p class="m-0 text-sm text-orb-muted">
						At +{next.from} you’re {next.title.toLowerCase()}
						{name}: {percent(next.discount)} off ships and outfits at its ports{next.salary
							? `, and ${formatCredits(next.salary)} a day while you have under ${formatCredits(SALARY_CAP)}`
							: ''}.
					</p>
				{/if}
			</div>

			{#if pardon}
				<div class="game-rule flex flex-col gap-2">
					<div class="game-text text-lg leading-tight text-(--orb-warning)">Settle up</div>
					<p class="m-0 text-sm text-orb-highlight">
						A clerk will lose your file for the right fee, which puts you back to neutral with {name}.
						What its allies and enemies think of you stays as it is.
					</p>
					<button
						class="game-btn-primary"
						disabled={!freeShops && pardon > holdings.credits}
						onclick={onpardon}
					>
						Pay {formatCredits(pardon)}
					</button>
				</div>
			{/if}

			<dl class="game-rule m-0 flex flex-col gap-1.5">
				{@render fact('Rank', rank ? rank.title.replace(/ of$/, '') : 'None')}
				{#if discount}
					{@render fact('Off ships and outfits here', percent(discount))}
				{/if}
				{#if holdings.dominated.includes(port.id) && discount < TRIBUTE_DISCOUNT}
					{@render fact('Off ships here, for paying you tribute', percent(TRIBUTE_DISCOUNT))}
				{/if}
				{#if salary}
					{@render fact('Pay from all your ranks', `${formatCredits(salary)} a day`)}
				{/if}
				{#if tribute}
					{@render fact(
						`Tribute from ${holdings.dominated.length === 1 ? '1 station' : `${holdings.dominated.length} stations`}`,
						`${formatCredits(tribute)} a day`
					)}
				{/if}
			</dl>

			<div class="game-rule flex items-center gap-3">
				<RatingBadge level={rating.level} class="size-10 text-white" />
				<div>
					<div class="game-label">Combat rating</div>
					<div class="game-text text-lg leading-tight text-white">{rating.name}</div>
				</div>
			</div>
		</section>

		<section class="m-0 flex flex-col gap-3">
			<h3 class="game-heading m-0">Licenses</h3>
			{#if !licensing}
				<div class="game-well flex flex-col items-center gap-4 px-6 py-12 text-center">
					<StatusIcon icon="lock" class="size-16 text-orb-subtle opacity-40" />
					<p class="m-0 max-w-sm text-lg text-orb-muted">
						This port is too small to have a licensing office. Try one of tech {LICENSE_TECH} or better.
					</p>
				</div>
			{:else}
				{#if level < LICENSE_STANDING}
					<p class="m-0 text-(--orb-warning)">
						{name} only licenses pilots it’s on friendly terms with, from +{LICENSE_STANDING}.
					</p>
				{/if}
				<ul class="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
					{#each SOLD_LICENSES.filter(({ from }) => !from || from.faction === faction) as { id, name: title, about, price, from } (id)}
						{@const held = holdings.licenses.includes(id)}
						{@const refused = licenseRefused(id, faction, level, shipClass)}
						{@const cost = Math.round(price * (1 - discount))}
						{@const icon = ICONS[id]}
						<li class={['game-item m-0 flex flex-col gap-3 p-4!', held && 'game-item-on']}>
							<div class={['flex items-center gap-3', held ? 'text-white' : 'text-orb-highlight']}>
								{#if icon}
									<StatusIcon {icon} class="size-9" />
								{:else}
									<PlaceIcon place="ammo" class="size-9" />
								{/if}
								<div class="game-text text-xl leading-tight text-white">{title}</div>
							</div>
							<div class="text-orb-highlight">{about}</div>
							{#if from && refused && !held}
								<div class="text-sm text-(--orb-warning)">{refused}.</div>
							{/if}
							<div class="mt-auto flex min-h-9 items-center justify-between gap-3">
								{#if held}
									<span class="stamp">Held</span>
								{:else}
									<span class="flex flex-wrap items-baseline gap-x-2 tabular-nums">
										<span class="game-text text-lg text-white"
											>{price ? formatCredits(cost) : 'Free'}</span
										>
										{#if cost < price}
											<s class="text-sm text-orb-subtle">{formatCredits(price)}</s>
										{/if}
									</span>
									<button
										class="game-btn-secondary"
										aria-label="{price ? 'Buy' : 'Get'} the {title}"
										disabled={!!refused || (!freeShops && cost > holdings.credits)}
										onclick={() => onlicense(id)}
									>
										{price ? 'Buy' : 'Get hired'}
									</button>
								{/if}
							</div>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	</div>
{/if}

<style>
	.record {
		border-top: 3px solid color-mix(in srgb, var(--tint) 75%, white);
		background: linear-gradient(
			color-mix(in srgb, var(--tint) 28%, transparent),
			var(--game-scrim) 9rem
		);
	}

	.emblem {
		display: grid;
		width: 2.75rem;
		height: 2.75rem;
		flex-shrink: 0;
		place-items: center;
		margin: 0.5rem;
		border: 1px solid white;
		background: color-mix(in srgb, var(--tint) 70%, black);
		color: white;
		font-size: 1.5rem;
		rotate: 45deg;
		text-shadow: 0 0 0.25rem black;
	}

	.emblem > span {
		rotate: -45deg;
	}

	.scale {
		position: relative;
		height: 0.625rem;
		margin-block: 0.25rem;
		background: var(--orb-border-faint);
	}

	.scale > i {
		position: absolute;
		inset-block: 0;
	}

	.scale > .level {
		background: var(--orb-highlight);
	}

	.scale > .below {
		background: var(--orb-danger);
	}

	.scale > .middle {
		inset-block: -0.25rem;
		left: calc(50% - 1px);
		width: 2px;
		background: white;
	}

	.scale > .rank {
		width: 0.5rem;
		height: 0.5rem;
		inset-block: 0.0625rem;
		margin-left: -0.25rem;
		border: 1px solid var(--orb-muted);
		background: var(--orb-bg-deep);
		rotate: 45deg;
	}

	.scale > .reached {
		border-color: var(--orb-bg-deep);
		background: white;
	}

	.stamp {
		margin-left: auto;
		padding: 0.125rem 0.75rem;
		border: 2px solid var(--orb-highlight);
		color: var(--orb-highlight);
		font-size: 1.125rem;
		letter-spacing: 0.16em;
		line-height: 1.4;
		rotate: -6deg;
		text-transform: uppercase;
	}
</style>
