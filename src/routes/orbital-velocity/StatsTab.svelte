<script lang="ts">
	import { ACHIEVEMENTS, isDone } from '$lib/data/orbitalVelocity/deeds';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { CREDIT_COUNTS, RECORD_GROUPS, SPENT_COUNTS } from '$lib/data/orbitalVelocity/record';
	import { surveyCounts } from '$lib/data/orbitalVelocity/survey';
	import type { PilotHoldings, RecordId } from '$lib/types/orbitalVelocity';
	import CombatRating from './CombatRating.svelte';
	import Blocks from './ui/Blocks.svelte';
	import StatusIcon, { type StatusIconId } from './ui/StatusIcon.svelte';

	interface Props {
		holdings: PilotHoldings;
		/** Shows the combat rating too. */
		rated: boolean;
	}

	let { holdings, rated }: Props = $props();

	const BLOCKS = 40;
	const HEADLINES: { id: RecordId; label: string; icon: StatusIconId }[] = [
		{ id: 'shipsDestroyed', label: 'Ships destroyed', icon: 'weapons' },
		{ id: 'jumps', label: 'Jumps', icon: 'engines' },
		{ id: 'missionsDone', label: 'Missions done', icon: 'missions' },
		{ id: 'planetsSurveyed', label: 'Planets surveyed', icon: 'steering' }
	];
	const whole = (value: number) => Math.round(value).toLocaleString('en-US');
	const amountOf = (id: RecordId) => holdings.record[id] ?? 0;

	let headlines = $derived<{ label: string; icon: StatusIconId; count: number }[]>([
		...HEADLINES.map(({ id, label, icon }) => ({ label, icon, count: amountOf(id) })),
		{ label: 'Days flown', icon: 'notes', count: holdings.day },
		{ label: 'Systems seen', icon: 'standing', count: holdings.visited.length },
		{ label: 'Ships owned', icon: 'escorts', count: holdings.hangar.length + 1 },
		{
			label: 'Achievements',
			icon: 'achievements',
			count: ACHIEVEMENTS.filter((deed) => isDone(deed, holdings)).length
		}
	]);

	/** What's been done at least once, apart from the money and what's already in large at the top. */
	let deeds = $derived(
		RECORD_GROUPS.map(({ heading, counts }) => ({
			heading,
			counts: [
				...counts.flatMap(([id, label]) =>
					amountOf(id) && !CREDIT_COUNTS.has(id) && !HEADLINES.some((one) => one.id === id)
						? [[label, amountOf(id)] as const]
						: []
				),
				...(heading === 'Exploration'
					? surveyCounts(holdings.surveys).map(({ name, count }) => [name, count] as const)
					: [])
			]
		})).filter(({ counts }) => counts.length)
	);
	let money = $derived(
		RECORD_GROUPS.flatMap(({ counts }) => counts)
			.filter(([id]) => CREDIT_COUNTS.has(id) && amountOf(id))
			.map(([id, label]) => ({ label, amount: amountOf(id), spent: SPENT_COUNTS.has(id) }))
			.sort((a, b) => b.amount - a.amount)
	);
	let most = $derived(money[0]?.amount ?? 0);
	const total = (spent: boolean) =>
		money.reduce((sum, entry) => sum + (entry.spent === spent ? entry.amount : 0), 0);
</script>

{#snippet ledger(heading: string, spent: boolean)}
	{@const entries = money.filter((entry) => entry.spent === spent)}
	<section class="game-item m-0 flex min-w-0 flex-col gap-2">
		<div class="game-label">{heading}</div>
		<div class="game-text text-2xl leading-none text-white tabular-nums">
			{formatCredits(total(spent))}
		</div>
		{#each entries as { label, amount } (label)}
			<div>
				<div class="flex justify-between gap-3 text-sm">
					<span class="text-orb-muted">{label}</span>
					<span class="text-orb-highlight tabular-nums">{formatCredits(amount)}</span>
				</div>
				<Blocks lit={Math.max(1, Math.round((amount / most) * BLOCKS))} of={BLOCKS} />
			</div>
		{/each}
	</section>
{/snippet}

<div class="flex flex-col gap-5">
	{#if rated}<CombatRating record={holdings.record} />{/if}

	<dl class="m-0 grid grid-cols-2 gap-2 lg:grid-cols-4">
		{#each headlines as { label, icon, count } (label)}
			<div class="game-readout">
				<dt class="game-label flex items-center gap-2">
					<StatusIcon {icon} class="size-4" />{label}
				</dt>
				<dd class="game-text m-0 text-4xl leading-none text-white tabular-nums">
					{whole(count)}
				</dd>
			</div>
		{/each}
	</dl>

	{#if money.length}
		<section class="m-0 flex flex-col gap-2">
			<h3 class="game-heading m-0">Money</h3>
			<div class="grid items-start gap-2 md:grid-cols-2">
				{@render ledger('Earned', false)}
				{@render ledger('Spent', true)}
			</div>
		</section>
	{/if}

	{#each deeds as { heading, counts } (heading)}
		<section class="m-0 flex flex-col gap-2">
			<h3 class="game-heading m-0">{heading}</h3>
			<dl class="counts m-0 grid gap-2">
				{#each counts as [label, count] (label)}
					<div class="game-item flex flex-col justify-between gap-1">
						<dt class="text-sm leading-tight text-orb-muted">{label}</dt>
						<dd class="game-text m-0 text-xl leading-none text-white tabular-nums">
							{whole(count)}
						</dd>
					</div>
				{/each}
			</dl>
		</section>
	{/each}
</div>

<style>
	.counts {
		grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr));
	}
</style>
