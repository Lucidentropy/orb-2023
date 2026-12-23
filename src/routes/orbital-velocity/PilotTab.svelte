<script lang="ts">
	import { dateOf } from '$lib/data/orbitalVelocity/calendar';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import {
		LANGUAGE_IDS,
		LANGUAGES,
		LEARNING,
		SPEECH,
		skillName
	} from '$lib/data/orbitalVelocity/languages';
	import { RATINGS, ranksOf, ratingOf, salaryOf } from '$lib/data/orbitalVelocity/law';
	import { LICENSES } from '$lib/data/orbitalVelocity/prices';
	import { CREDIT_COUNTS, RECORD_GROUPS } from '$lib/data/orbitalVelocity/record';
	import { surveyCounts } from '$lib/data/orbitalVelocity/survey';
	import type { License, LicenseId, PilotHoldings } from '$lib/types/orbitalVelocity';
	import type { LanguageId } from '$lib/types/ovLanguages';

	interface Props {
		holdings: PilotHoldings;
	}

	let { holdings }: Props = $props();

	const licenses = Object.entries(LICENSES) as [LicenseId, License][];

	function whereFrom({ price, from }: License): string {
		if (price === null) return 'Earned from a mission';
		return from ? `${FACTIONS[from.faction].name}, from +${from.standing}` : 'Sold at Port offices';
	}

	const speakers = (language: LanguageId) =>
		Object.values(FACTIONS)
			.filter(({ id }) => SPEECH[id].language === language)
			.map(({ name }) => name)
			.join(' and ');

	let rating = $derived(ratingOf(holdings.record));
	let nextRating = $derived(RATINGS[rating.level + 1]);
	let ranks = $derived(ranksOf(holdings.standing));
	let salary = $derived(salaryOf(holdings));
</script>

<div class="flex flex-col gap-6">
	<div class="grid gap-6 lg:grid-cols-2">
		<section class="m-0 flex flex-col gap-3">
			<h3 class="game-heading m-0">Pilot</h3>
			<dl class="game-facts">
				<dt>Combat rating</dt>
				<dd>
					{rating.name}
					{#if nextRating}
						<span class="text-orb-muted tabular-nums">
							· {rating.points} of {nextRating.from} to {nextRating.name}
						</span>
					{/if}
				</dd>
				<dt>Ranks</dt>
				<dd>{ranks.length ? ranks.map(({ name }) => name).join(', ') : 'None'}</dd>
				{#if salary}
					<dt>Pay from ranks</dt>
					<dd class="tabular-nums">{formatCredits(salary)} a day</dd>
				{/if}
				<dt>Ships owned</dt>
				<dd class="tabular-nums">{holdings.hangar.length + 1}</dd>
				<dt>Date</dt>
				<dd class="tabular-nums">{dateOf(holdings.day)}, day {holdings.day}</dd>
			</dl>
		</section>

		<section class="m-0 flex flex-col gap-3">
			<h3 class="game-heading m-0">Licenses</h3>
			<ul class="m-0 flex list-none flex-col gap-2 p-0">
				{#each licenses as [id, license] (id)}
					{@const held = holdings.licenses.includes(id)}
					<li class={['game-item m-0 flex items-center gap-3', held && 'game-item-on']}>
						<div class="min-w-0 flex-1">
							<div class={['leading-tight', held ? 'text-white' : 'text-orb-muted']}>
								{license.name}
							</div>
							<div class={['text-sm', held ? 'text-orb-highlight' : 'text-orb-muted']}>
								{license.about}
							</div>
						</div>
						<span class={['shrink-0', held ? 'text-white' : 'text-orb-muted']}>
							{held ? 'Held' : whereFrom(license)}
						</span>
					</li>
				{/each}
			</ul>
			<p class="m-0 text-sm text-orb-muted">Licenses are yours, whichever ship you fly.</p>
		</section>
	</div>

	<section class="m-0 flex flex-col gap-3">
		<h3 class="game-heading m-0">Languages</h3>
		<ul class="m-0 grid list-none gap-2 p-0 md:grid-cols-2">
			{#each LANGUAGE_IDS as id (id)}
				{@const skill = holdings.languages[id] ?? 0}
				<li class={['game-item m-0 flex items-center gap-3', skill > 0 && 'game-item-on']}>
					<div class="min-w-0 flex-1">
						<div class={['leading-tight', skill ? 'text-white' : 'text-orb-muted']}>
							{LANGUAGES[id].name}
							<span class="text-sm text-orb-muted">· {speakers(id)}</span>
						</div>
						<div class="text-sm text-orb-muted">{LANGUAGES[id].about}</div>
					</div>
					<span
						class={['shrink-0 text-right tabular-nums', skill ? 'text-white' : 'text-orb-muted']}
					>
						{skillName(skill)}{skill ? ` · ${skill}%` : ''}
					</span>
				</li>
			{/each}
		</ul>
		<p class="m-0 text-sm text-orb-muted">
			You speak Common, and so do most people. Hail a ship and ask its crew to teach you some of
			their language. From {LEARNING.speaks}% you can try to win people over in it, and the more you
			know the better that goes.
		</p>
	</section>

	<div class="grid gap-6 md:grid-cols-3">
		{#each RECORD_GROUPS as { heading, counts } (heading)}
			<section class="m-0 flex flex-col gap-3">
				<h3 class="game-heading m-0">{heading}</h3>
				<dl class="game-facts">
					{#each counts as [id, label] (id)}
						{@const amount = holdings.record[id] ?? 0}
						<dt>{label}</dt>
						<dd class="tabular-nums">
							{CREDIT_COUNTS.has(id)
								? formatCredits(amount)
								: Math.round(amount).toLocaleString('en-US')}
						</dd>
					{/each}
					{#if heading === 'Exploration'}
						{#each surveyCounts(holdings.surveys) as { name, count } (name)}
							<dt>{name}</dt>
							<dd class="tabular-nums">{count}</dd>
						{/each}
					{/if}
				</dl>
			</section>
		{/each}
	</div>
</div>
