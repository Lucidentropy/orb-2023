<script lang="ts">
	import { crewHelmet } from '$lib/data/orbitalVelocity/helmets';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import {
		escortHold,
		ESCORT_ORDERS,
		ESCORTS,
		flyingOf,
		missionEscorts,
		missionTows,
		reviveFee,
		termsOf
	} from '$lib/data/orbitalVelocity/hiredEscorts';
	import { shipPicture } from '$lib/data/orbitalVelocity/pictures';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import { findSystem } from '$lib/data/orbitalVelocity/systems';
	import type { EscortOrder, FormationId, Mission, SavedEscort } from '$lib/types/orbitalVelocity';
	import FormationPicker from './FormationPicker.svelte';
	import type { EscortNow } from './npcCombat';
	import Key from './ui/Key.svelte';
	import { keyName } from './controls.svelte';
	import Blocks from './ui/Blocks.svelte';
	import HelmetView from './ui/HelmetView.svelte';
	import StatusIcon, { type StatusIconId } from './ui/StatusIcon.svelte';

	interface Props {
		escorts: SavedEscort[];
		missions: Mission[];
		/** How each one in the system is doing, by its ID. Those that aren't out have no entry. */
		now: Record<string, EscortNow>;
		order: EscortOrder;
		onorder: (order: EscortOrder) => void;
		formation: FormationId;
		discipline: number;
		onformation: (changes: { formation?: FormationId; discipline?: number }) => void;
		ondismiss: (id: string) => void;
		/** Pays to have a disabled one flying again, which takes a port. */
		onrevive: (id: string) => void;
		landed: boolean;
		credits: number;
	}

	let {
		escorts,
		missions,
		now,
		order,
		onorder,
		formation,
		discipline,
		onformation,
		ondismiss,
		onrevive,
		landed,
		credits
	}: Props = $props();

	const ORDER_ICONS: Record<EscortOrder, StatusIconId> = {
		engage: 'fire',
		form: 'escorts',
		hold: 'hold'
	};
	const BLOCKS = 20;
	const lit = (share: number) => (share > 0 ? Math.max(1, Math.round(share * BLOCKS)) : 0);
	const percent = (share: number) => `${Math.round(share * 100)}%`;
	let along = $derived(missions.filter(({ escorts, tow }) => escorts || tow));
</script>

{#snippet bar(label: string, share: number, tone: string)}
	<div class="flex min-w-40 flex-1 items-center gap-2">
		<dt class="game-label">{label}</dt>
		<dd class="m-0 flex-1"><Blocks lit={lit(share)} of={BLOCKS} {tone} /></dd>
		<dd
			class={[
				'game-text m-0 w-10 text-right leading-none tabular-nums',
				share < 0.25 ? 'text-(--orb-danger)' : 'text-white'
			]}
		>
			{percent(share)}
		</dd>
	</div>
{/snippet}

{#snippet down()}
	<p class="m-0 text-sm text-(--orb-danger)">
		No power. The crew needs about {ESCORTS.restartSeconds} seconds to get it back, and gets left behind
		if you jump first.
	</p>
{/snippet}

{#snippet health(state: EscortNow)}
	<dl class="m-0 flex flex-wrap gap-x-5 gap-y-1">
		{@render bar('Shield', state.shield, 'var(--game-shield)')}
		{@render bar('Hull', state.hull, 'var(--game-hull)')}
	</dl>
{/snippet}

<div class="flex flex-col gap-5">
	{#if flyingOf(escorts).length || along.some((mission) => mission.escorts)}
		<section class="m-0 flex flex-col gap-2">
			<h3 class="game-heading m-0">Orders</h3>
			<ul class="orders m-0 grid list-none gap-2 p-0" aria-label="What your escorts do">
				{#each ESCORT_ORDERS as { id, label, short } (id)}
					<li class="m-0">
						<button
							type="button"
							class="game-tile game-card min-h-24 items-center justify-center text-center"
							aria-pressed={id === order}
							onclick={() => onorder(id)}
						>
							<StatusIcon icon={ORDER_ICONS[id]} class="size-7 self-center" />
							<span class="flex w-full flex-col text-center">
								<span class="game-text text-lg leading-tight text-white">{label}</span>
								<span class="truncate text-sm text-orb-muted">{short}</span>
							</span>
						</button>
					</li>
				{/each}
			</ul>
			<p class="m-0 text-sm text-orb-muted">
				<Key action="order" unset="A key you can set in Options" /> changes their orders in flight, and
				<Key action="escorts" unset="another" /> sends them after your target.
			</p>
		</section>
	{/if}
	{#each along as mission (mission.id)}
		<section class="m-0 flex flex-col gap-2">
			<h3 class="game-heading m-0">Mission: {mission.title}</h3>
			<ul class="m-0 flex list-none flex-col gap-2 p-0">
				{#each [...missionEscorts([mission]), ...missionTows([mission])] as escort (escort.id)}
					{@const ship = SHIPS[escort.shipClass]}
					{@const state = now[escort.id]}
					<li class="game-item game-item-on m-0 flex items-center gap-3">
						<HelmetView
							helmet={crewHelmet(escort.look, escort.faction, escort.shipClass)}
							class="size-16 shrink-0"
						/>
						<div class="flex min-w-0 flex-1 flex-col gap-1.5">
							<div class="min-w-0">
								<div class="game-text text-lg leading-tight text-white">{escort.name}</div>
								<div class="text-sm text-orb-highlight">
									{ship.name}, {sizeClassOf(ship).name.toLowerCase()}{#if escort.tow}
										· {escort.tow.hooked
											? 'on your tow line'
											: `adrift in the ${findSystem(escort.tow.system)?.name} system`}
									{:else if escort.broken}
										· <span class="text-(--orb-danger)">badly damaged</span>{/if}
								</div>
							</div>
							{#if state?.down && !escort.tow}
								{@render down()}
							{:else if state}
								{@render health(state)}
							{/if}
						</div>
						<img
							src={shipPicture(escort.shipClass)}
							alt=""
							class="size-16 shrink-0 object-contain"
							draggable="false"
						/>
					</li>
				{/each}
			</ul>
			<p class="m-0 text-sm text-orb-muted">
				{#if mission.tow}
					Attach the tow line or let go of it by right-clicking the ship, or with
					<Key action="board" unset="a key you can set in Options" /> while it’s your target. If the ship
					is destroyed, the mission is over.
				{:else}
					They fly with you until the mission ends. Lose one, or leave one behind without power, and
					it’s over.
				{/if}
			</p>
		</section>
	{/each}
	<section class="m-0 flex flex-col gap-2">
		<h3 class="game-heading m-0">Your wing, {escorts.length} of {ESCORTS.most}</h3>
		{#if !escorts.length}
			<p class="m-0 text-orb-muted">
				Nobody flies with you. Hire pilots in a port's bar, or capture a ship without power by
				boarding it{keyName('board') && ` (${keyName('board')})`}.
			</p>
		{/if}
		{#if escorts.length}
			<ul class="m-0 flex list-none flex-col gap-2 p-0">
				{#each escorts as escort (escort.id)}
					{@const ship = SHIPS[escort.shipClass]}
					{@const state = now[escort.id]}
					{@const fee = reviveFee(escort.shipClass)}
					<li class={['game-item m-0 flex items-center gap-3', !escort.disabled && 'game-item-on']}>
						<HelmetView
							helmet={crewHelmet(escort.look, escort.faction, escort.shipClass)}
							class={['size-16 shrink-0', escort.disabled && 'opacity-40 grayscale']}
						/>
						<div class="flex min-w-0 flex-1 flex-col gap-1.5">
							<div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
								<div class="min-w-0">
									<div class="game-text text-lg leading-tight text-white">{escort.name}</div>
									<div class="text-sm text-orb-highlight">
										{ship.name}, {sizeClassOf(ship).name.toLowerCase()} · {escortHold(
											ship.id
										).toLocaleString('en-US')} t hold
									</div>
								</div>
								<div class="flex items-center gap-3">
									{#if termsOf(escort)}
										<span class="text-sm text-orb-muted">{termsOf(escort)}</span>
									{/if}
									<button
										class="game-btn-danger game-btn-small"
										onclick={() => ondismiss(escort.id)}
									>
										Let go
									</button>
								</div>
							</div>
							{#if escort.disabled}
								<div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
									<p class="m-0 text-sm text-orb-muted">
										<span class="game-text text-(--orb-danger)">Ship disabled.</span>
										{#if !landed}
											Land at a port to bring them back for {formatCredits(fee)}.
										{:else if fee > credits}
											You don't have enough credits to bring them back.
										{/if}
									</p>
									{#if landed}
										<button
											class="game-btn-primary game-btn-small"
											disabled={fee > credits}
											onclick={() => onrevive(escort.id)}
										>
											Bring back for {formatCredits(fee)}
										</button>
									{/if}
								</div>
							{:else if state?.down}
								{@render down()}
							{:else if state}
								{@render health(state)}
							{/if}
						</div>
						<img
							src={shipPicture(escort.shipClass)}
							alt=""
							class={['size-16 shrink-0 object-contain', escort.disabled && 'opacity-40 grayscale']}
							draggable="false"
						/>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
	<FormationPicker {formation} {discipline} onpick={onformation} />
</div>

<style>
	.orders {
		grid-template-columns: repeat(auto-fit, minmax(8.5rem, 1fr));
	}
</style>
