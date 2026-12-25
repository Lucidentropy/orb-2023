<script lang="ts">
	import { crewHelmet } from '$lib/data/orbitalVelocity/helmets';
	import { ESCORT_ORDERS, ESCORTS, termsOf } from '$lib/data/orbitalVelocity/hiredEscorts';
	import { shipPicture } from '$lib/data/orbitalVelocity/pictures';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import type { EscortOrder, SavedEscort } from '$lib/types/orbitalVelocity';
	import type { EscortNow } from './npcCombat';
	import Blocks from './ui/Blocks.svelte';
	import HelmetView from './ui/HelmetView.svelte';
	import Segmented from './ui/Segmented.svelte';
	import StatusIcon from './ui/StatusIcon.svelte';

	interface Props {
		escorts: SavedEscort[];
		/** How each one in the system is doing, by its ID. Those that aren't out have no entry. */
		now: Record<string, EscortNow>;
		order: EscortOrder;
		onorder: (order: EscortOrder) => void;
		ondismiss: (id: string) => void;
	}

	let { escorts, now, order, onorder, ondismiss }: Props = $props();

	const BLOCKS = 20;
	const lit = (share: number) => (share > 0 ? Math.max(1, Math.round(share * BLOCKS)) : 0);
	const percent = (share: number) => `${Math.round(share * 100)}%`;
</script>

{#snippet bar(label: string, share: number, tone: string)}
	<dt class="game-label">{label}</dt>
	<dd class="m-0"><Blocks lit={lit(share)} of={BLOCKS} {tone} /></dd>
	<dd
		class={[
			'game-text m-0 text-right leading-none tabular-nums',
			share < 0.25 ? 'text-(--orb-danger)' : 'text-white'
		]}
	>
		{percent(share)}
	</dd>
{/snippet}

<div class="flex flex-col gap-5">
	{#if escorts.length}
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
			<p class="m-0 text-sm text-orb-muted">
				<kbd class="game-key">E</kbd> changes their orders in flight, and
				<kbd class="game-key">T</kbd> sends them after your target.
			</p>
		</section>
	{/if}
	<section class="m-0 flex flex-col gap-3">
		<h3 class="game-heading m-0">Your wing, {escorts.length} of {ESCORTS.most}</h3>
		{#if !escorts.length}
			<p class="m-0 text-orb-muted">
				Nobody flies with you. Hire pilots in a port's bar, or capture a ship without power by
				boarding it (B).
			</p>
		{/if}
		<ul class="wing m-0 grid list-none gap-2 p-0">
			{#each escorts as escort (escort.id)}
				{@const ship = SHIPS[escort.shipClass]}
				{@const state = now[escort.id]}
				<li class="game-item game-item-on m-0 flex min-h-40 flex-col gap-3">
					<div class="flex items-center justify-between gap-2">
						<HelmetView
							helmet={crewHelmet(escort.look, escort.faction, escort.shipClass)}
							class="size-24 shrink-0"
						/>
						<img
							src={shipPicture(escort.shipClass)}
							alt=""
							class="size-24 object-contain"
							draggable="false"
						/>
					</div>
					<div>
						<div class="game-text text-lg leading-tight text-white">{escort.name}</div>
						<div class="text-sm text-orb-highlight">
							{ship.name}, {sizeClassOf(ship).name.toLowerCase()} · {ship.specs.cargo} t hold
						</div>
					</div>
					{#if state?.down}
						<p class="m-0 text-sm text-(--orb-danger)">
							No power. The crew needs about {ESCORTS.restartSeconds} seconds to get it back, and gets
							left behind if you jump first.
						</p>
					{:else if state}
						<dl class="m-0 grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1.5">
							{@render bar('Shield', state.shield, 'var(--game-shield)')}
							{@render bar('Hull', state.hull, 'var(--game-hull)')}
						</dl>
					{/if}
					<div class="mt-auto flex items-center justify-between gap-3">
						<span class="text-sm text-orb-muted">{termsOf(escort)}</span>
						<button class="game-btn-danger game-btn-small" onclick={() => ondismiss(escort.id)}>
							Let go
						</button>
					</div>
				</li>
			{/each}
			{#each { length: Math.max(0, ESCORTS.most - escorts.length) }, at (at)}
				<li
					class="m-0 flex min-h-40 flex-col items-center justify-center gap-2 border border-dashed border-border-faint text-orb-subtle"
				>
					<StatusIcon icon="escorts" class="size-10 opacity-50" />
					<span class="game-label">Free place</span>
				</li>
			{/each}
		</ul>
	</section>
</div>

<style>
	.wing {
		grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
	}
</style>
