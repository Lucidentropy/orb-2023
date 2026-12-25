<PageMeta
	title="Orbital Velocity"
	description="Issue reports sent in from Orbital Velocity."
	noindex
/>

<script lang="ts">
	import { bug } from 'svelte-awesome/icons';
	import AdminSectionTitle from '$lib/components/admin/AdminSectionTitle.svelte';
	import PageMeta from '$lib/components/PageMeta.svelte';
	import {
		ISSUE_AREAS,
		ISSUE_HAPPENS,
		ISSUE_KINDS,
		ISSUE_SEVERITIES
	} from '$lib/data/orbitalVelocity/issueReports';

	let { data } = $props();

	const CONTEXT_LABELS = {
		system: 'System',
		landed: 'Landed at',
		ship: 'Ship',
		shield: 'Shield',
		hull: 'Hull',
		version: 'Version',
		browser: 'Browser'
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

	const contextOf = (report: Report) =>
		Object.entries(CONTEXT_LABELS)
			.filter(([key]) => (report.context[key] ?? '') !== '')
			.map(([key, label]) => `${label}: ${String(report.context[key])}`)
			.join(' · ');

	const when = (date: string) =>
		new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
</script>

<div class="flex flex-col gap-6">
	<AdminSectionTitle
		icon={bug}
		title="Issue reports"
		about="Sent from the game with Report issue, newest first."
	/>

	{#if data.reports.length}
		<ul class="m-0 list-none divide-y divide-border-faint p-0">
			{#each data.reports as report (report.id)}
				<li class="m-0 flex flex-col gap-2 py-5 first:pt-0">
					<p class="m-0 text-base break-words text-white">{report.summary}</p>
					<p class="m-0 text-sm text-orb-muted">
						{about(report)}
						{#if report.status !== 'open'}
							· <span class="text-success">{report.status}</span>
						{/if}
					</p>
					{#if report.details}
						<p class="m-0 max-w-4xl text-sm break-words whitespace-pre-wrap">{report.details}</p>
					{/if}
					<p class="m-0 text-xs break-words text-orb-subtle">
						#{report.id} · {report.reporter} · {when(report.createdAt)}
					</p>
					<p class="m-0 text-xs break-words text-orb-subtle">{contextOf(report)}</p>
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
