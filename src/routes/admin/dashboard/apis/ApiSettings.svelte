<script lang="ts">
	import { clockO, cogs, cubes, database, exchange, refresh } from 'svelte-awesome/icons';
	import AdminSectionTitle from '$lib/components/admin/AdminSectionTitle.svelte';
	import type { ApiSettingGroup } from '$lib/types/admin';

	const GROUP_ICONS: Record<string, typeof cogs> = { ttl: database, timeout: clockO, interval: refresh, poll: exchange, batch: cubes };

	let { groups, userAgent }: { groups: ApiSettingGroup[]; userAgent: string } = $props();

	const UNITS: [number, string][] = [
		[24 * 60 * 60 * 1000, 'day'],
		[60 * 60 * 1000, 'hour'],
		[60 * 1000, 'minute'],
		[1000, 'second']
	];

	/** 21600000 → "6 hours"; values that don't divide evenly fall back to the next unit down. */
	function duration(ms: number): string {
		for (const [size, name] of UNITS) {
			if (ms >= size && ms % size === 0) return `${ms / size} ${name}${ms / size === 1 ? '' : 's'}`;
		}
		return `${ms} ms`;
	}

	/** `wow.characterEmbed` → service "WoW", setting "character embed". */
	function split(key: string): { service: string; setting: string } {
		const [first, ...rest] = key.split('.');
		const words = (text: string) => text.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
		const service = first === 'wow' ? 'WoW' : words(first).replace(/^./, (c) => c.toUpperCase());
		return { service, setting: rest.length ? words(rest.join(' ')) : '—' };
	}
</script>

<div class="flex flex-col gap-6">
	<AdminSectionTitle icon={cogs} title="API settings">
		<p class="m-0 text-sm text-orb-muted">
			Read only for now, from <code>src/lib/apiConfig.ts</code>. Requests send the user agent <code class="text-white">{userAgent}</code>.
		</p>
	</AdminSectionTitle>

	{#each groups as group (group.id)}
		<section class="admin-section">
			<AdminSectionTitle icon={GROUP_ICONS[group.id] ?? cogs} title={group.label} about={group.about} />
			<div class="min-w-0 overflow-x-auto">
				<table class="admin-table min-w-[28rem]">
					<thead>
						<tr><th>Service</th><th>Setting</th><th>Value</th><th><span class="sr-only">Edit</span></th></tr>
					</thead>
					<tbody>
						{#each group.rows as row (row.key)}
							{@const name = split(row.key)}
							<tr>
								<td class="text-white">{name.service}</td>
								<td class="text-orb-muted">{name.setting}</td>
								<td class="tabular-nums text-white" title={group.unit === 'ms' ? `${row.value.toLocaleString()} ms` : undefined}>
									{group.unit === 'ms' ? duration(row.value) : row.value}
								</td>
								<td class="text-right">
									<button type="button" class="btn-secondary btn-lg" disabled title="Editing isn't wired up yet">Edit</button>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>
	{/each}
</div>
