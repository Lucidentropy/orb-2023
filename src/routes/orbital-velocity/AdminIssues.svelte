<script lang="ts">
	import {
		ISSUE_AREAS,
		ISSUE_HAPPENS,
		ISSUE_KINDS,
		ISSUE_SEVERITIES
	} from '$lib/data/orbitalVelocity/issueReports';
	import type { StoredReport } from '$lib/server/games/reports';
	import GameWindow from './ui/GameWindow.svelte';
	import { openIssues } from './openIssues.svelte';
	import LoadingBar from './ui/LoadingBar.svelte';

	interface Props {
		onclose: () => void;
	}

	let { onclose }: Props = $props();

	const LIMIT = 500;
	const TIMEOUT_MS = 15_000;
	const ADDRESS = '/api/orbital-velocity/reports';

	const CONTEXT_LABELS = {
		system: 'System',
		landed: 'Landed at',
		ship: 'Ship',
		shield: 'Shield',
		hull: 'Hull',
		version: 'Version',
		browser: 'Browser'
	};

	const STATUS_LABELS: Record<string, string> = {
		fixed: 'Done',
		wontfix: 'Won’t fix',
		duplicate: 'Duplicate'
	};

	let reports = $state.raw<StoredReport[] | null>(null);
	let unavailable = $state(false);
	let saving = $state<number | null>(null);
	let failed = $state<number | null>(null);

	const open = $derived(reports?.filter(({ status }) => status === 'open').length ?? 0);

	async function load() {
		unavailable = false;
		try {
			const res = await fetch(`${ADDRESS}?status=all&limit=${LIMIT}`, {
				signal: AbortSignal.timeout(TIMEOUT_MS)
			});
			if (!res.ok) throw new Error(`Status ${res.status}`);
			const loaded: StoredReport[] = await res.json();
			reports = loaded;
			openIssues.show(loaded);
		} catch {
			unavailable = true;
		}
	}

	void load();

	const labelOf = (choices: { id: string; label: string }[], id: string) =>
		choices.find((choice) => choice.id === id)?.label ?? id;

	const about = (report: StoredReport) =>
		[
			labelOf(ISSUE_KINDS, report.kind),
			labelOf(ISSUE_SEVERITIES, report.severity),
			labelOf(ISSUE_HAPPENS, report.happens),
			report.areas.map((area) => labelOf(ISSUE_AREAS, area)).join(', ')
		]
			.filter(Boolean)
			.join(' · ');

	function cardOf(report: StoredReport): string[] {
		const card = report.context.graphicsCard as { renderer?: string } | null | undefined;
		return card?.renderer ? [`Graphics card: ${card.renderer}`] : [];
	}

	const contextOf = (report: StoredReport) =>
		Object.entries(CONTEXT_LABELS)
			.filter(([key]) => (report.context[key] ?? '') !== '')
			.map(([key, label]) => `${label}: ${String(report.context[key])}`)
			.concat(cardOf(report))
			.join(' · ');

	const when = (date: string) =>
		new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

	function fixMessageOf({ fixMessage }: StoredReport): string {
		if (!fixMessage) return '';
		const { sentAt, problem } = fixMessage;
		if (problem) return ` · Orbot couldn’t tell them it’s fixed: ${problem}`;
		if (sentAt) return ` · Orbot told them it’s fixed, ${when(sentAt)}`;
		return ' · Orbot tells them it’s fixed after the next update';
	}

	async function setStatus(id: number, status: 'open' | 'fixed') {
		saving = id;
		failed = null;
		try {
			const res = await fetch(ADDRESS, {
				method: 'PATCH',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ id, status }),
				signal: AbortSignal.timeout(TIMEOUT_MS)
			});
			if (!res.ok) throw new Error(`Status ${res.status}`);
			await load();
		} catch {
			failed = id;
		} finally {
			saving = null;
		}
	}
</script>

{#snippet statusButton(id: number, status: 'open' | 'fixed', label: string)}
	<div class="flex shrink-0 items-center gap-3">
		{#if failed === id}
			<span class="text-sm text-(--orb-danger)" role="alert">That didn’t save. Try again.</span>
		{/if}
		<button
			class="game-btn-secondary game-btn-small"
			disabled={saving !== null}
			onclick={() => setStatus(id, status)}>{label}</button
		>
	</div>
{/snippet}

{#snippet body(report: StoredReport)}
	<p class="m-0 text-orb-muted">
		{about(report)}
		{#if report.status !== 'open'}
			· <span class="text-(--orb-success)">{STATUS_LABELS[report.status] ?? report.status}</span>
		{/if}
	</p>
	{#if report.details}
		<p class="m-0 wrap-anywhere whitespace-pre-wrap">{report.details}</p>
	{/if}
	<p class="m-0 text-sm wrap-anywhere text-orb-subtle">
		#{report.id} · {report.reporter} · {when(report.createdAt)}{report.mayMessage
			? ' · Orbot may message them'
			: ''}{fixMessageOf(report)}
	</p>
	<p class="m-0 text-sm wrap-anywhere text-orb-subtle">{contextOf(report)}</p>
	<details class="text-sm text-orb-subtle">
		<summary class="cursor-pointer hover:text-white">Everything that was sent</summary>
		<pre class="m-0 mt-2 max-h-96 overflow-auto">{JSON.stringify(report.context, null, 2)}</pre>
	</details>
{/snippet}

<GameWindow title="Issues" kicker="Admins only" tone="admin" {onclose}>
	{#if reports}
		{#if unavailable}
			<p class="game-error m-0" role="alert">
				The list may be out of date.
				<button class="game-btn-secondary game-btn-small ml-2" onclick={load}>Try again</button>
			</p>
		{/if}
		{#if reports.length}
			<p class="m-0 text-orb-muted">
				{open} open. Sent from the game with Report issue, newest first.
			</p>
			<ul class="m-0 list-none p-0">
				{#each reports as report (report.id)}
					<li
						class={[
							'm-0 border-t border-border-faint',
							report.status === 'open' ? 'flex flex-col gap-1.5 py-4' : 'py-2.5'
						]}
					>
						{#if report.status === 'open'}
							<div class="flex items-start justify-between gap-4">
								<h3 class="m-0 min-w-0 text-lg leading-snug wrap-anywhere text-white">
									{report.summary}
								</h3>
								{@render statusButton(report.id, 'fixed', 'Mark as done')}
							</div>
							{@render body(report)}
						{:else}
							<details class="group">
								<summary
									class="flex cursor-pointer list-none items-center gap-2 text-orb-highlight hover:text-white"
								>
									<span class="text-(--orb-success)" aria-hidden="true">✓</span>
									<span class="min-w-0 wrap-anywhere">{report.summary}</span>
									<span
										class="text-xs transition-transform group-open:rotate-180"
										aria-hidden="true">▼</span
									>
								</summary>
								<div class="mt-2 flex flex-col items-start gap-1.5">
									{@render body(report)}
									{@render statusButton(report.id, 'open', 'Reopen')}
								</div>
							</details>
						{/if}
					</li>
				{/each}
			</ul>
			{#if reports.length === LIMIT}
				<p class="m-0 text-orb-muted">Only the newest {LIMIT} are shown.</p>
			{/if}
		{:else}
			<p class="game-empty">No reports yet</p>
		{/if}
	{:else if unavailable}
		<div class="game-empty" role="alert">
			The reports couldn’t be loaded.
			<button class="game-btn-secondary" onclick={load}>Try again</button>
		</div>
	{:else}
		<LoadingBar label="Loading the reports" progress={null} />
	{/if}
</GameWindow>
