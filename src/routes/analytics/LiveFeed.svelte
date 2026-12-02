<script lang="ts">
	import type { AnalyticsLive } from '$lib/types/analytics';
	import { fmt, timeAgo } from './format';

	let { live, now }: { live: AnalyticsLive; now: number } = $props();

	const peak = $derived(Math.max(1, ...live.minutes));
	const lastHalfHour = $derived(live.minutes.reduce((n, v) => n + v, 0));
</script>

<div class="mb-4">
	<div class="mb-1 flex items-baseline justify-between font-mono text-xs text-orb-subtle">
		<span>Last 30 minutes</span>
		<span>{fmt(lastHalfHour)} views</span>
	</div>
	<div class="flex h-10 items-end gap-[2px] border-b border-border-faint" aria-hidden="true">
		{#each live.minutes as views, i (i)}
			<div
				class="flex-1 {i === live.minutes.length - 1 ? 'bg-success/80' : 'bg-orb-highlight/50'}"
				style:height="{views ? Math.max(8, (views / peak) * 100) : 0}%"
			></div>
		{/each}
	</div>
</div>

{#if live.recent.length}
	<ul class="m-0 list-none divide-y divide-border-faint p-0">
		{#each live.recent as hit (hit.at + hit.path)}
			<li class="flex gap-3 py-2 text-sm">
				<span class="w-14 shrink-0 pt-0.5 font-mono text-xs text-orb-subtle">{timeAgo(hit.at, now)}</span>
				<div class="min-w-0 flex-1">
					<div class="flex items-center gap-2">
						<a href={hit.path} class="truncate">{hit.path}</a>
						{#if hit.entry && hit.returning !== null}
							<span class={hit.returning ? 'badge-neutral' : 'badge-success'}>
								{hit.returning ? 'Returning' : 'New'}
							</span>
						{/if}
					</div>
					<p class="m-0 truncate text-xs text-orb-subtle">
						{#if hit.entry}<span class="text-orb-muted">from {hit.referrer ?? 'direct'}</span> ·{/if}
						{hit.country ? `${hit.country} · ` : ''}{hit.browser} · {hit.os} · {hit.screen}{hit.language
							? ` · ${hit.language}`
							: ''}
					</p>
				</div>
			</li>
		{/each}
	</ul>
{:else}
	<p class="body-secondary">No visits yet.</p>
{/if}
