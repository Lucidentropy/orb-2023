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
	import { standingName } from '$lib/data/orbitalVelocity/record';
	import { tributeDue } from '$lib/data/orbitalVelocity/tribute';
	import type { LicenseId, PilotHoldings, SystemObject } from '$lib/types/orbitalVelocity';

	interface Props {
		port: SystemObject;
		holdings: PilotHoldings;
		/** The pilot can buy what they can’t afford. */
		freeShops: boolean;
		onlicense: (license: LicenseId) => void;
		onpardon: () => void;
	}

	let { port, holdings, freeShops, onlicense, onpardon }: Props = $props();

	let faction = $derived(portFaction(port));
	let level = $derived(Math.round((faction && holdings.standing[faction]) || 0));
	let rank = $derived(rankWith(holdings.standing, faction));
	let next = $derived(RANKS.find(({ from }) => from > level));
	let pardon = $derived(pardonCost(port, holdings.standing));
	let discount = $derived(discountAt(port, holdings.standing));
	let licensing = $derived(techOf(port) >= LICENSE_TECH);
	let salary = $derived(salaryOf(holdings));
	let tribute = $derived(tributeDue(holdings.dominated));
</script>

{#if faction}
	{@const name = FACTIONS[faction].name}
	<div class="flex max-w-2xl flex-col gap-4">
		<section class="m-0 flex flex-col gap-2">
			<h3 class="game-heading m-0">Your record with {name}</h3>
			<dl class="game-facts">
				<dt>Standing</dt>
				<dd class="tabular-nums">{standingName(level)}, {level > 0 ? '+' : ''}{level}</dd>
				<dt>Rank</dt>
				<dd>{rank ? rank.name : 'None'}</dd>
				{#if discount}
					<dt>Off ships and outfits here</dt>
					<dd class="tabular-nums">{Math.round(discount * 100)}%</dd>
				{/if}
				{#if holdings.dominated.includes(port.id) && discount < TRIBUTE_DISCOUNT}
					<dt>Off ships here, for paying you tribute</dt>
					<dd class="tabular-nums">{Math.round(TRIBUTE_DISCOUNT * 100)}%</dd>
				{/if}
				<dt>Combat rating</dt>
				<dd>{ratingOf(holdings.record).name}</dd>
				{#if salary}
					<dt>Pay from your ranks</dt>
					<dd class="tabular-nums">{formatCredits(salary)} a day</dd>
				{/if}
				{#if tribute}
					<dt>
						Tribute from {holdings.dominated.length === 1
							? '1 station'
							: `${holdings.dominated.length} stations`}
					</dt>
					<dd class="tabular-nums">{formatCredits(tribute)} a day</dd>
				{/if}
			</dl>
			{#if next}
				<p class="m-0 text-orb-muted">
					At +{next.from} you’re {next.title.toLowerCase()}
					{name}: {Math.round(next.discount * 100)}% off ships and outfits at its ports{next.salary
						? `, and ${formatCredits(next.salary)} a day while you have under ${formatCredits(SALARY_CAP)}`
						: ''}.
				</p>
			{/if}
		</section>

		{#if pardon}
			<section class="m-0 flex flex-col items-start gap-2">
				<h3 class="game-heading m-0">Settle up</h3>
				<p class="m-0 text-orb-highlight">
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
			</section>
		{/if}

		<section class="m-0 flex flex-col gap-2">
			<h3 class="game-heading m-0">Licenses</h3>
			{#if !licensing}
				<p class="m-0 text-orb-muted">
					This port is too small to have a licensing office. Try one of tech {LICENSE_TECH} or better.
				</p>
			{:else}
				{#if level < LICENSE_STANDING}
					<p class="m-0 text-orb-muted">
						{name} only licenses pilots it’s on friendly terms with, from +{LICENSE_STANDING}.
					</p>
				{/if}
				<ul class="m-0 flex list-none flex-col gap-2 p-0">
					{#each SOLD_LICENSES.filter(({ from }) => !from || from.faction === faction) as { id, name: title, about, price, from } (id)}
						{@const held = holdings.licenses.includes(id)}
						{@const refused = licenseRefused(id, faction, level)}
						{@const cost = Math.round(price * (1 - discount))}
						<li
							class={[
								'game-item m-0 flex flex-wrap items-center gap-x-3 gap-y-2',
								held && 'game-item-on'
							]}
						>
							<div class="min-w-0 flex-1 basis-56">
								<div class="text-lg leading-tight text-white">{title}</div>
								<div class="text-orb-highlight">{about}</div>
								{#if from && refused && !held}
									<div class="text-orb-muted">{refused}.</div>
								{/if}
							</div>
							{#if held}
								<span class="text-orb-muted">Held</span>
							{:else}
								<button
									class="game-btn-secondary"
									disabled={!!refused || (!freeShops && cost > holdings.credits)}
									onclick={() => onlicense(id)}
								>
									Buy · {formatCredits(cost)}
								</button>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	</div>
{/if}
