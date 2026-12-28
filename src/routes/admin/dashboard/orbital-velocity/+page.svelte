<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import Icon from 'svelte-awesome';
	import { bug, caretDown, check } from 'svelte-awesome/icons';
	import AdminSectionTitle from '$lib/components/admin/AdminSectionTitle.svelte';
	import PageMeta from '$lib/components/PageMeta.svelte';
	import ActivateUsers from './ActivateUsers.svelte';
	import {
		ISSUE_AREAS,
		ISSUE_HAPPENS,
		ISSUE_KINDS,
		ISSUE_SEVERITIES
	} from '$lib/data/orbitalVelocity/issueReports';

	let { data } = $props();
	let saving = $state<number | null>(null);
	let failed = $state<number | null>(null);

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
		wontfix: "Won't fix",
		duplicate: 'Duplicate'
	};

	type Report = (typeof data.reports)[number];

	const labelOf = (choices: { id: string; label: string }[], id: string) =>
		choices.find((choice) => choice.id === id)?.label ?? id;

	const about = (report: Report) =>
		[
			labelOf(ISSUE_KINDS, report.kind),
			labelOf(ISSUE_SEVERITIES, report.severity),
			labelOf(ISSUE_HAPPENS, report.happens),
			report.areas.map((area) => labelOf(ISSUE_AREAS, area)).join(', ')
		]
			.filter(Boolean)
			.join(' · ');

	function cardOf(report: Report): string[] {
		const card = report.context.graphicsCard as { renderer?: string } | null | undefined;
		return card?.renderer ? [`Graphics card: ${card.renderer}`] : [];
	}

	const contextOf = (report: Report) =>
		Object.entries(CONTEXT_LABELS)
			.filter(([key]) => (report.context[key] ?? '') !== '')
			.map(([key, label]) => `${label}: ${String(report.context[key])}`)
			.concat(cardOf(report))
			.join(' · ');

	const when = (date: string) =>
		new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

	async function setStatus(id: number, status: 'open' | 'fixed') {
		saving = id;
		failed = null;
		try {
			const res = await fetch('/api/orbital-velocity/reports', {
				method: 'PATCH',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ id, status })
			});
			if (res.ok) await invalidateAll();
			else failed = id;
		} catch {
			failed = id;
		} finally {
			saving = null;
		}
	}
</script>

<PageMeta
	title="Orbital Velocity"
	description="Manage Orbital Velocity access and review issue reports from the game."
	noindex
/>

{#snippet statusButton(id: number, status: 'open' | 'fixed', label: string)}
	<div class="flex shrink-0 items-center gap-3">
		<button
			class="btn-ghost btn-sm"
			disabled={saving !== null}
			onclick={() => setStatus(id, status)}
		>
			{label}
		</button>
		{#if failed === id}
			<span class="text-sm text-danger" role="alert">That didn't save. Try again.</span>
		{/if}
	</div>
{/snippet}

{#snippet body(report: Report)}
	<p class="m-0 text-sm text-orb-muted">
		{about(report)}
		{#if report.status !== 'open'}
			· <span class="text-success">{STATUS_LABELS[report.status] ?? report.status}</span>
		{/if}
	</p>
	{#if report.details}
		<p class="m-0 max-w-4xl text-sm break-words whitespace-pre-wrap">{report.details}</p>
	{/if}
	<p class="m-0 text-xs break-words text-orb-subtle">
		#{report.id} · {report.reporter} · {when(report.createdAt)}{report.mayMessage
			? ' · Orbot may message them'
			: ''}
	</p>
	<p class="m-0 text-xs break-words text-orb-subtle">{contextOf(report)}</p>
	<details class="text-xs text-orb-subtle">
		<summary class="cursor-pointer">Everything that was sent</summary>
		<pre class="m-0 mt-2 max-h-96 overflow-auto">{JSON.stringify(report.context, null, 2)}</pre>
	</details>
{/snippet}

<ActivateUsers {data} />

<div class="admin-section-wide">
	<AdminSectionTitle
		icon={bug}
		title="Issue reports"
		about="Sent from the game with Report issue, newest first."
	/>

	{#if data.reports.length}
		<ul class="m-0 list-none divide-y divide-border-faint p-0">
			{#each data.reports as report (report.id)}
				<li class="m-0 {report.status === 'open' ? 'py-5' : 'py-3'} first:pt-0">
					{#if report.status === 'open'}
						<div class="flex flex-col gap-2">
							<div class="flex items-start justify-between gap-4">
								<p class="m-0 min-w-0 text-base break-words text-white">{report.summary}</p>
								{@render statusButton(report.id, 'fixed', 'Mark as done')}
							</div>
							{@render body(report)}
						</div>
					{:else}
						<details class="group">
							<summary
								class="flex cursor-pointer list-none items-center gap-2 text-base text-orb-muted"
							>
								<span class="inline-flex text-success" aria-hidden="true">
									<Icon data={check} scale={0.8} />
								</span>
								<span class="min-w-0 break-words">{report.summary}</span>
								<span
									class="inline-flex transition-transform group-open:rotate-180"
									aria-hidden="true"
								>
									<Icon data={caretDown} scale={0.8} />
								</span>
							</summary>
							<div class="mt-2 flex flex-col gap-2">
								{@render body(report)}
								{@render statusButton(report.id, 'open', 'Reopen')}
							</div>
						</details>
					{/if}
				</li>
			{/each}
		</ul>
		{#if data.reports.length === data.limit}
			<p class="m-0 text-sm text-orb-muted">Only the newest {data.limit} are shown.</p>
		{/if}
	{:else}
		<p class="m-0 text-sm text-orb-muted">No reports yet.</p>
	{/if}
</div>
