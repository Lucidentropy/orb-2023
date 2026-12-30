<script lang="ts">
	import { CAREERS, careerShips } from '$lib/data/orbitalVelocity/careers';
	import {
		CAREER_TRACKS,
		FIGHTING_CAREERS,
		tierReached,
		towardTier,
		UNLOCKED_FROM
	} from '$lib/data/orbitalVelocity/careerTracks';
	import { shipPicture } from '$lib/data/orbitalVelocity/pictures';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { shipPrice } from '$lib/data/orbitalVelocity/prices';
	import { tierOf } from '$lib/data/orbitalVelocity/ships';
	import type { CareerId, CareerTier, PilotHoldings } from '$lib/types/orbitalVelocity';
	import { CAREER_ICONS } from './careerIcons';
	import CombatRating from './CombatRating.svelte';
	import Blocks from './ui/Blocks.svelte';
	import StatusIcon from './ui/StatusIcon.svelte';
	import Toggle from './ui/Toggle.svelte';
	import TuneSlider from './ui/TuneSlider.svelte';

	interface Props {
		holdings: PilotHoldings;
	}

	let { holdings }: Props = $props();

	const BLOCKS = 12;
	const REPUTATION = { label: 'Reputation', min: 0, max: 6000, step: 5 };
	const whole = (value: number) => value.toLocaleString('en-US');

	/** Made-up progress, which is gone once the page closes. `met` has the tiers whose other condition is met. */
	let progress = $state(
		Object.fromEntries(
			CAREERS.map(({ id }) => [id, { reputation: 0, met: [] as number[] }])
		) as Record<CareerId, { reputation: number; met: number[] }>
	);
	let picked = $state<CareerId>(CAREERS[0].id);

	let career = $derived(CAREERS.find(({ id }) => id === picked)!);
	let track = $derived(CAREER_TRACKS[picked]);
	let mine = $derived(progress[picked]);
	let reached = $derived(reachedIn(picked));
	let ships = $derived(careerShips(career));

	function reachedIn(id: CareerId): number {
		return tierReached(CAREER_TRACKS[id], progress[id].reputation, progress[id].met);
	}

	function toNext(id: CareerId): number {
		const next = CAREER_TRACKS[id].tiers[reachedIn(id)];
		return next ? towardTier(next, progress[id].reputation) : 1;
	}

	const lit = (share: number) => Math.floor(share * BLOCKS);

	/** What keeps a tier from being reached, or null once it is. */
	function missing({ tier, reputation, needs }: CareerTier): string | null {
		if (tier <= reached) return null;
		if (mine.reputation < reputation) return `${whole(reputation - mine.reputation)} to go`;
		return needs && !mine.met.includes(tier)
			? `Still needs: ${needs}`
			: `Needs tier ${tier - 1} first`;
	}

	const add = (points: number) =>
		(mine.reputation = Math.min(REPUTATION.max, mine.reputation + points));
	const meet = (tier: number, on: boolean) =>
		(mine.met = on ? [...mine.met, tier] : mine.met.filter((one) => one !== tier));
	const reset = () => (progress[picked] = { reputation: 0, met: [] });
</script>

{#snippet part(title: string, about: string)}
	<li class="col-span-2 m-0 md:col-span-3 lg:-order-1">
		<div class="text-white">{title}</div>
		<div class="text-sm text-orb-muted">{about}</div>
	</li>
{/snippet}

<div class="flex flex-col gap-5">
	<p class="m-0 text-orb-muted">
		This is all a draft. Nothing here is saved or changes the game, and ships of tier {UNLOCKED_FROM}
		and up can still be bought for now. Rewards marked Planned aren’t in the game yet.
	</p>

	<div class="grid grid-cols-2 gap-2 md:grid-cols-5" role="group" aria-label="Careers">
		{#each CAREERS as { id, name } (id)}
			<button class="game-tile" aria-pressed={picked === id} onclick={() => (picked = id)}>
				<StatusIcon icon={CAREER_ICONS[id]} class="size-7" />
				<span class="flex min-w-0 flex-1 flex-col gap-1">
					<span class="leading-tight text-white">{name}</span>
					<span class="text-sm leading-tight">Tier {reachedIn(id)}</span>
					<Blocks lit={lit(toNext(id))} of={BLOCKS} />
				</span>
			</button>
		{/each}
	</div>

	{#if FIGHTING_CAREERS.includes(picked)}
		<section class="m-0 flex flex-col gap-2">
			<h3 class="game-heading m-0">Your real combat rating</h3>
			<CombatRating record={holdings.record} />
		</section>
	{/if}

	<div class="grid items-start gap-5 md:grid-cols-2">
		<section class="m-0 flex flex-col gap-2">
			<h3 class="game-heading m-0">What earns reputation</h3>
			<ul class="m-0 flex list-none flex-col gap-1 p-0">
				{#each track.tasks as { name, points } (name)}
					<li class="game-item m-0 flex items-center gap-3">
						<span class="min-w-0 flex-1 leading-tight">{name}</span>
						<span class="text-white tabular-nums">+{points}</span>
						<span class="game-tone-admin">
							<button
								class="game-btn-secondary game-btn-small"
								aria-label="Add {points} for: {name}"
								onclick={() => add(points)}>Add</button
							>
						</span>
					</li>
				{/each}
			</ul>
		</section>

		<section class="game-tone-admin m-0 flex flex-col gap-2">
			<h3 class="game-heading m-0">Test controls</h3>
			<TuneSlider
				id="career-reputation"
				control={REPUTATION}
				value={mine.reputation}
				onchange={(value) => (mine.reputation = value)}
				onrelease={() => {}}
			/>
			{#each track.tiers as { tier, needs } (tier)}
				{#if needs}
					<Toggle
						kind="switch"
						label="Tier {tier} condition met: {needs}"
						checked={mine.met.includes(tier)}
						onchange={(on) => meet(tier, on)}
					/>
				{/if}
			{/each}
			<button class="game-btn-secondary game-btn-small w-fit" onclick={reset}>Reset</button>
		</section>
	</div>

	<section class="m-0 flex flex-col gap-2">
		<h3 class="game-heading m-0">
			{career.name}, {whole(mine.reputation)} reputation
		</h3>
		<ol class="m-0 grid list-none grid-cols-2 gap-2 p-0 md:grid-cols-3 lg:grid-cols-6">
			{@render part(
				`Tiers 1 to ${UNLOCKED_FROM - 1}: start with any of these`,
				'Anyone can buy these ships, at any reputation.'
			)}
			{#each track.tiers as step (step.tier)}
				{@const { tier, reputation, needs, rewards } = step}
				{@const on = tier <= reached}
				{@const lacks = missing(step)}
				{@const here = ships.filter((ship) => tierOf(ship) === tier)}
				{@const open = tier < UNLOCKED_FROM || on}
				{#if tier === UNLOCKED_FROM}
					{@render part(
						`Tiers ${UNLOCKED_FROM} to ${track.tiers.length}: earn these`,
						'These ships stay locked until you have the reputation.'
					)}
				{/if}
				<li
					class={[
						'game-item row-span-3 m-0 grid min-w-0 grid-rows-subgrid gap-3',
						on && 'game-item-on'
					]}
					aria-current={tier === reached}
				>
					<div class="flex items-center justify-between gap-2">
						<span
							class={['game-text text-xl', !open && 'opacity-60']}
							style:color="var(--game-tier-{tier})"
						>
							Tier {tier}
						</span>
						{#if !open}<StatusIcon icon="lock" class="size-4 text-orb-subtle" />{/if}
					</div>

					<div class="flex flex-col gap-2">
						{#each here as ship (ship.id)}
							<div class="flex flex-col items-center gap-1">
								<img
									src={shipPicture(ship.id)}
									alt=""
									class={[
										'object-contain',
										here.length > 1 ? 'size-16' : 'size-24',
										!open && 'opacity-40'
									]}
									draggable="false"
								/>
								<span class={['text-center leading-tight', open ? 'text-white' : 'text-orb-muted']}>
									{ship.name}
								</span>
								{#if tier < UNLOCKED_FROM}
									<span class="text-center text-sm leading-tight text-orb-highlight tabular-nums">
										{formatCredits(shipPrice(ship.id))}
									</span>
								{/if}
							</div>
						{:else}
							<div class="flex h-24 items-center justify-center text-orb-subtle">No ship yet</div>
						{/each}
						{#if tier >= UNLOCKED_FROM}
							<div class="text-sm leading-tight text-orb-muted">
								{on ? 'Unlocked' : 'Unlocks'} at {whole(reputation)} reputation{#if needs}, with:
									<span class="block text-orb-highlight">{needs}</span>{/if}
							</div>
						{:else if here.length}
							<div class="text-center text-sm leading-tight text-orb-muted">For sale to anyone</div>
						{/if}
					</div>

					<div class="game-rule flex flex-col gap-2">
						<div class="flex items-baseline justify-between gap-2">
							<span class="text-sm text-white">Rewards</span>
							<span class="text-sm text-orb-muted tabular-nums">{whole(reputation)}</span>
						</div>
						<Blocks lit={lit(towardTier(step, mine.reputation))} of={BLOCKS} />
						<div
							class={[
								'text-sm leading-tight',
								on
									? 'text-white'
									: mine.reputation >= reputation
										? 'text-(--orb-warning)'
										: 'text-orb-muted'
							]}
						>
							{lacks ?? 'Reached'}
						</div>
						<ul class="m-0 flex list-none flex-col gap-2 p-0">
							{#each rewards as { text, planned } (text)}
								<li class="m-0 text-sm leading-tight text-orb-highlight">
									{text}
									{#if planned}<span class="game-label block">Planned</span>{/if}
								</li>
							{/each}
						</ul>
					</div>
				</li>
			{/each}
		</ol>
	</section>
</div>
