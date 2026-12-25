<script lang="ts">
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import type { LossCost } from '$lib/data/orbitalVelocity/shipLoss';
	import type { DamageEntry, DeathReport } from '$lib/types/orbitalVelocity';
	import GameWindow from './ui/GameWindow.svelte';

	interface Props {
		/** What the lost ship was called. */
		ship: string;
		report: DeathReport;
		/** The pilot got away in an escape pod. */
		pod: boolean;
		/** How well the internals work after coming back, 0 to 1, and how well they would without a pod. */
		internals: number;
		without: number;
		/** What it took to get the ship back. */
		cost: LossCost;
		/** The Sandbox's sidebar is open beside it. */
		aside: boolean;
		/** The port the ship comes back at, or null if there's none. */
		port: string | null;
		/** The system that port is in, if it's another one. */
		away: string | null;
		/** Respawn has been pressed, and that system is still loading. */
		returning: boolean;
		onrespawn: () => void;
		/** Brings the ship back where it was destroyed instead, for admins. */
		onhere?: () => void;
	}

	let {
		ship,
		report,
		pod,
		internals,
		without,
		cost,
		aside,
		port,
		away,
		returning,
		onrespawn,
		onhere
	}: Props = $props();

	/** How many sources of damage are listed. */
	const LISTED = 4;

	const points = (amount: number) => Math.round(amount).toLocaleString('en-US');
	const percent = (share: number) => `${Math.round(share * 100)}%`;
	const about = ({ detail, weapon, name }: DamageEntry) =>
		[detail, weapon !== name && weapon].filter(Boolean).join(' · ');

	/** Without what would show as 0. */
	let entries = $derived(report.entries.filter(({ shield, hull }) => shield + hull >= 0.5));
	let listed = $derived(entries.slice(0, LISTED));
	let others = $derived(entries.slice(LISTED));
	let totals = $derived<[string, number][]>([
		['Damage', report.shield + report.hull],
		['Shield', report.shield],
		['Hull', report.hull]
	]);

	function onkeydown(event: KeyboardEvent) {
		if (event.key !== 'Enter' || event.repeat || event.target !== event.currentTarget) return;
		event.preventDefault();
		onrespawn();
	}
</script>

<!-- The window takes the focus rather than its button, or a pilot still holding Space to fire would press it. -->
<div
	role="alertdialog"
	aria-label="Your ship was destroyed"
	tabindex="-1"
	class="outline-none"
	{onkeydown}
	{@attach (node) => node.focus({ preventScroll: true })}
>
	<GameWindow title="Your ship was destroyed" kicker={ship} size="small" {aside}>
		<div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
			{#if report.killer}
				<div class="min-w-0">
					<p class="game-label m-0">Killed by</p>
					<p class="m-0 text-xl leading-tight text-white">{report.killer.name}</p>
					{#if about(report.killer)}
						<p class="m-0 text-sm text-orb-muted">{about(report.killer)}</p>
					{/if}
				</div>
			{/if}
			<dl class="game-item m-0 grid shrink-0 grid-cols-3 gap-4">
				{#each totals as [label, amount] (label)}
					<div>
						<dt class="game-label">{label}</dt>
						<dd class="m-0 text-lg leading-tight text-white tabular-nums">{points(amount)}</dd>
					</div>
				{/each}
			</dl>
		</div>
		{#if listed.length > 1}
			<h3 class="game-heading">What hit you</h3>
			<ul class="m-0 flex list-none flex-col gap-1 p-0">
				{#each listed as entry (`${entry.name}|${entry.detail}|${entry.weapon}`)}
					<li class="m-0 flex items-baseline justify-between gap-3 leading-tight">
						<span class="min-w-0">
							<span class="text-white">{entry.name}</span>
							{#if about(entry)}
								<span class="ml-1 text-sm text-orb-muted">{about(entry)}</span>
							{/if}
						</span>
						<span class="shrink-0 text-white tabular-nums">{points(entry.shield + entry.hull)}</span
						>
					</li>
				{/each}
				{#if others.length}
					<li class="m-0 flex justify-between gap-3 text-sm text-orb-muted">
						<span>{others.length} more</span>
						<span class="tabular-nums"
							>{points(others.reduce((sum, { shield, hull }) => sum + shield + hull, 0))}</span
						>
					</li>
				{/if}
			</ul>
		{/if}
		<p class="m-0 text-orb-highlight">
			{#if pod}You got out in the escape pod.{/if}
			{port
				? `Your ship will be waiting at ${port}${away ? ` in the ${away} system` : ''}, ${pod && !away ? 'the closest port' : 'the last port you landed at'}`
				: `There’s no port to go to, so your ship comes back ${pod ? 'where the pod is' : 'right here'}`},
			with its internals at {percent(internals)}{pod ? ` instead of ${percent(without)}` : ''}.
			{port ? 'Land there to mend them.' : 'Landing at a port mends them.'}
		</p>
		{#if cost.fee || cost.tons}
			<p class="m-0 text-(--orb-warning)">
				{#if cost.fee}Getting it back cost you {formatCredits(cost.fee)}.{/if}
				{#if cost.tons}You lost the {cost.tons} t of goods in your hold.{/if}
			</p>
		{/if}
		{#snippet actions()}
			{#if onhere}
				<button
					class="game-btn-secondary"
					title="Only admins have this. Brings the ship back without going to a port"
					onclick={onhere}>Respawn here</button
				>
			{/if}
			<button class="game-btn-primary" disabled={returning} onclick={onrespawn}
				>{returning ? 'On the way…' : 'Respawn'}</button
			>
		{/snippet}
	</GameWindow>
</div>
