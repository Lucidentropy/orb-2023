<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { database, film, refresh as refreshIcon, server, tasks } from 'svelte-awesome/icons';
	import AdminSectionTitle from '$lib/components/admin/AdminSectionTitle.svelte';
	import type { JobRun, JobSummary } from '$lib/types/admin';
	import { canManageAdmin } from '$lib/admin';

	const JOB_ICONS: Record<string, typeof tasks> = {
		'wow-refresh': refreshIcon,
		'screenshot-sync': film,
		'cache-purge': database,
		'session-purge': server
	};

	let { jobs, form }: { jobs: JobSummary[]; form: { message?: string; done?: string } | null } = $props();

	let refreshing = $state(false);

	function when(value: Date | string): string {
		return new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
	}

	function took(run: JobRun): string {
		if (!run.finishedAt) return 'Running…';
		const ms = new Date(run.finishedAt).getTime() - new Date(run.startedAt).getTime();
		return ms < 1000 ? `${ms} ms` : ms < 60000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms / 60000)} min`;
	}

	function result(run: JobRun): { text: string; tone: string } {
		if (!run.finishedAt) return { text: 'Running', tone: 'text-orb-highlight' };
		return run.ok ? { text: 'OK', tone: 'text-success' } : { text: 'Failed', tone: 'text-danger' };
	}

	function describe(details: Record<string, unknown>): string {
		const entries = Object.entries(details);
		if (entries.length && entries.every(([, value]) => value === 0)) return 'No changes';
		return entries
			.map(([k, v]) => `${k.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()} ${v}`)
			.join(' · ');
	}

	async function refresh() {
		refreshing = true;
		await invalidateAll();
		refreshing = false;
	}

	const readOnly = $derived(!canManageAdmin());
</script>

<div class="flex flex-col gap-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<AdminSectionTitle icon={tasks} title="Jobs" />
		<button type="button" class="btn-secondary btn-lg" onclick={refresh} disabled={refreshing}>{refreshing ? 'Refreshing…' : 'Refresh'}</button>
	</div>

	{#if form?.message}
		<div class="alert-danger" role="alert">{form.message}</div>
	{:else if form?.done}
		<div class="alert-success" role="status">{form.done}</div>
	{/if}

	{#each jobs as job (job.id)}
		{@const lastRun = job.runs[0]}
		<section class="admin-section">
			<div class="flex flex-col items-start gap-4">
				<AdminSectionTitle icon={JOB_ICONS[job.id] ?? tasks} title={job.label} about={job.about}>
					<dl class="m-0 grid gap-2 text-sm">
						<div class="flex items-baseline gap-2">
							<dt class="text-orb-muted">Schedule</dt>
							<dd class="m-0 font-semibold text-white">{job.schedule}</dd>
						</div>
						<div>
							<dt class="flex items-center gap-2 text-orb-muted">
								{#if lastRun && !lastRun.finishedAt}
									<span class="size-2 rounded-full bg-current text-orb-highlight motion-safe:animate-pulse" aria-hidden="true"></span>
									<span class="font-semibold text-orb-highlight">Running</span>
								{:else}
									Last run
									{#if lastRun}<span class="font-semibold {result(lastRun).tone}">{result(lastRun).text}</span>{/if}
								{/if}
							</dt>
							<dd class="m-0 text-orb-muted">
								{#if lastRun}
									Started <time datetime={new Date(lastRun.startedAt).toISOString()}>{when(lastRun.startedAt)}</time>
								{:else}
									No runs recorded yet
								{/if}
							</dd>
						</div>
					</dl>
				</AdminSectionTitle>
				<form method="POST" action="?/run" class="pl-[1.875rem]" use:enhance={() => async ({ update }) => update({ reset: false })}>
					<fieldset disabled={readOnly} class="contents">
						<input type="hidden" name="job" value={job.id} />
						<button class="btn-secondary btn-lg">Run now</button>
					</fieldset>
				</form>
			</div>

			{#if job.runs.length}
				<div class="min-w-0 overflow-x-auto">
					<table class="admin-table min-w-[36rem] table-fixed">
						<colgroup>
							<col class="w-52" />
							<col class="w-24" />
							<col class="w-24" />
							<col class="w-24" />
							<col />
						</colgroup>
						<thead>
							<tr><th>Started</th><th>By</th><th>Took</th><th>Result</th><th>Details</th></tr>
						</thead>
						<tbody>
							{#each job.runs as run (run.id)}
								<tr>
									<td class="text-white">{when(run.startedAt)}</td>
									<td class="text-orb-muted">{run.trigger === 'manual' ? 'Admin' : 'Schedule'}</td>
									<td class="tabular-nums text-white">{took(run)}</td>
									<td class={result(run).tone}>{result(run).text}</td>
									<td class="break-words {run.error ? 'text-danger' : 'text-orb-muted'}">{run.error ?? (describe(run.details) || '—')}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{:else}
				<p class="m-0 text-sm text-orb-muted">No runs recorded yet.</p>
			{/if}
		</section>
	{/each}
</div>
