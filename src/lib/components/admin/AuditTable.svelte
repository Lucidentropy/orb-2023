<script lang="ts">
	import { AUDIT_ACTIONS, type AuditAction } from '$lib/data/admin/auditActions';
	import type { AuditEntry } from '$lib/types/admin';

	let { entries, showIp = true }: { entries: AuditEntry[]; showIp?: boolean } = $props();

	function when(value: Date | string): string {
		return new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
	}

	function label(action: string): string {
		return AUDIT_ACTIONS[action as AuditAction] ?? action;
	}

	/** `{ from: 'guest', to: 'member' }` → "from guest · to member"; `[old, new]` pairs read as "old → new". */
	function describe(details: Record<string, unknown>): string {
		return Object.entries(details)
			.map(([key, value]) => {
				const text = Array.isArray(value) ? value.map((v) => v ?? 'none').join(' → ') : String(value);
				return `${key.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()} ${text}`;
			})
			.join(' · ');
	}
</script>

{#snippet person(id: string | null, name: string | null)}
	{#if id}
		<a href="/admin/dashboard/users/{id}" class="text-white">{name}</a>
	{:else if name}
		<span class="text-orb-muted" title="This account no longer exists">{name}</span>
	{:else}
		<span class="text-orb-subtle">—</span>
	{/if}
{/snippet}

<div class="overflow-x-auto">
	<table class="admin-table min-w-[52rem]">
		<thead>
			<tr>
				<th>When</th>
				<th>Action</th>
				<th>By</th>
				<th>Account</th>
				{#if showIp}<th>IP address</th>{/if}
				<th>Details</th>
			</tr>
		</thead>
		<tbody>
			{#each entries as entry (entry.id)}
				{@const failed = entry.action.endsWith('_failed')}
				<tr>
					<td class="whitespace-nowrap text-white">{when(entry.at)}</td>
					<td class="whitespace-nowrap {failed ? 'text-warning' : entry.action.startsWith('admin_') ? 'text-white' : 'text-orb-highlight'}">
						{label(entry.action)}
					</td>
					<td>{@render person(entry.actorId, entry.actorName)}</td>
					<td>
						{#if entry.actorId && entry.targetId === entry.actorId}
							<span class="text-orb-subtle">Own account</span>
						{:else}
							{@render person(entry.targetId, entry.targetName)}
						{/if}
					</td>
					{#if showIp}<td class="font-mono text-orb-highlight">{entry.ip ?? '—'}</td>{/if}
					<td class="text-orb-muted">{describe(entry.details) || '—'}</td>
				</tr>
			{:else}
				<tr><td colspan={showIp ? 6 : 5} class="py-10 text-center text-orb-muted">Nothing recorded yet.</td></tr>
			{/each}
		</tbody>
	</table>
</div>
