<script lang="ts">
	import type { AnalyticsLive } from '$lib/types/analytics';
	import { fmt, plural, timeAgo } from './format';

	let { live, now }: { live: AnalyticsLive; now: number } = $props();

	const peak = $derived(Math.max(1, ...live.minutes));
	const lastHalfHour = $derived(live.minutes.reduce((n, v) => n + v, 0));
</script>

<div class="grid gap-8 lg:grid-cols-[16rem_1fr]">
	<div>
		<p class="field-label">Online now</p>
		<p class="m-0 font-mono text-5xl text-white">{fmt(live.active)}</p>
		<p class="body-secondary mt-1">{plural(live.active, 'visitor')} in the last 5 minutes</p>

		<div class="mt-6 mb-1 flex items-baseline justify-between font-mono text-xs text-orb-subtle">
			<span>Last 30 minutes</span>
			<span>{plural(lastHalfHour, 'view')}</span>
		</div>
		<div class="flex h-20 items-end gap-[2px] border-b border-border-faint" aria-hidden="true">
			{#each live.minutes as views, i (i)}
				<div
					class="flex-1 {i === live.minutes.length - 1 ? 'bg-success/80' : 'bg-orb-highlight/50'}"
					style:height="{views ? Math.max(8, (views / peak) * 100) : 0}%"
				></div>
			{/each}
		</div>
		<div class="mt-1 flex justify-between font-mono text-[10px] text-orb-subtle">
			<span>30m ago</span>
			<span>now</span>
		</div>
	</div>

	<div>
		<p class="field-label mb-1">Latest visits</p>
		{#if live.recent.length}
			<ul class="m-0 grid list-none gap-x-8 p-0 xl:grid-cols-2">
				{#each live.recent as hit (hit.at + hit.path)}
					<li class="flex gap-3 border-b border-border-faint py-2 text-sm">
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
	</div>
</div>
