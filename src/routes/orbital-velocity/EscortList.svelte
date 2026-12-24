<script lang="ts">
	import { crewHelmet } from '$lib/data/orbitalVelocity/helmets';
	import { ESCORT_ORDERS, ESCORTS, termsOf } from '$lib/data/orbitalVelocity/hiredEscorts';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import type { EscortOrder, SavedEscort } from '$lib/types/orbitalVelocity';
	import type { EscortNow } from './npcCombat';
	import HelmetView from './ui/HelmetView.svelte';
	import Meter from './ui/Meter.svelte';
	import Segmented from './ui/Segmented.svelte';

	interface Props {
		escorts: SavedEscort[];
		/** How each one in the system is doing, by its ID. Those that aren't out have no entry. */
		now: Record<string, EscortNow>;
		order: EscortOrder;
		onorder: (order: EscortOrder) => void;
		ondismiss: (id: string) => void;
	}

	let { escorts, now, order, onorder, ondismiss }: Props = $props();

	const percent = (share: number) => `${Math.round(share * 100)}%`;
</script>

<div class="flex max-w-2xl flex-col gap-4">
	{#if !escorts.length}
		<p class="m-0 text-orb-muted">
			Nobody flies with you. Pilots can be hired in a port's bar, for a contract or for good, and a
			ship without power can be captured by boarding it (B). Up to {ESCORTS.most} can fly with you.
		</p>
	{:else}
		<section class="m-0 flex flex-col gap-2">
			<h3 class="game-heading m-0">Orders</h3>
			<div class="flex flex-wrap items-center gap-x-3 gap-y-1">
				<Segmented
					label="What your escorts do"
					options={ESCORT_ORDERS}
					value={order}
					onpick={onorder}
				/>
				<span class="text-sm text-orb-muted">
					{ESCORT_ORDERS.find(({ id }) => id === order)?.does}.
				</span>
			</div>
			<p class="m-0 text-sm text-orb-subtle">
				E changes their orders in flight, and T sends them after the ship you have targeted.
			</p>
		</section>
		<section class="m-0 flex flex-col gap-3">
			<h3 class="game-heading m-0">Flying with you</h3>
			<ul class="m-0 flex list-none flex-col gap-3 p-0">
				{#each escorts as escort (escort.id)}
					{@const ship = SHIPS[escort.shipClass]}
					{@const state = now[escort.id]}
					<li class="m-0 flex flex-col gap-1.5">
						<div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
							<div class="flex min-w-0 items-center gap-3">
								<HelmetView
									helmet={crewHelmet(escort.look, escort.faction, escort.shipClass)}
									class="size-14 shrink-0"
								/>
								<div class="min-w-0">
									<div class="game-text text-white">{escort.name}</div>
									<div class="text-sm text-orb-muted">
										{ship.name}, {sizeClassOf(ship).name.toLowerCase()} · {termsOf(escort)}
									</div>
								</div>
							</div>
							<button class="game-btn-danger game-btn-small" onclick={() => ondismiss(escort.id)}>
								Let go
							</button>
						</div>
						{#if state?.down}
							<p class="m-0 text-sm text-(--orb-danger)">
								No power. The crew needs about {ESCORTS.restartSeconds} seconds to get it back, and gets
								left behind if you jump first.
							</p>
						{:else if state}
							<dl class="m-0 grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1">
								<dt class="text-sm text-orb-muted">Shield</dt>
								<dd class="m-0"><Meter value={state.shield} most={1} /></dd>
								<dd class="m-0 text-right text-sm text-white tabular-nums">
									{percent(state.shield)}
								</dd>
								<dt class="text-sm text-orb-muted">Hull</dt>
								<dd class="m-0"><Meter value={state.hull} most={1} /></dd>
								<dd
									class={[
										'm-0 text-right text-sm tabular-nums',
										state.hull < 0.25 ? 'text-(--orb-danger)' : 'text-white'
									]}
								>
									{percent(state.hull)}
								</dd>
							</dl>
						{/if}
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</div>
