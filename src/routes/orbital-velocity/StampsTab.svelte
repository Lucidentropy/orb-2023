<script lang="ts">
	import { dateOf } from '$lib/data/orbitalVelocity/calendar';
	import { STAR_STAMPS, STAR_STAMP_IDS, STATION_STAMPS } from '$lib/data/orbitalVelocity/stamps';
	import type { PilotHoldings, StampId, StarStampKind } from '$lib/types/orbitalVelocity';
	import StampView from './ui/StampView.svelte';

	interface Props {
		holdings: PilotHoldings;
	}

	let { holdings }: Props = $props();

	const PAGES = [
		{
			heading: 'Stars',
			about: 'One for each kind of star, for the first time you fly into a system that has it.',
			stamps: STAR_STAMP_IDS.map((id) => {
				const { name, about } = STAR_STAMPS[id.slice(5) as StarStampKind];
				return { id, name, about, hint: 'Not seen yet' };
			})
		},
		{
			heading: 'Faraway stations',
			about: 'One for each station a long way from Home, for landing there.',
			stamps: STATION_STAMPS.map(({ id, name, system, jumps, region }) => ({
				id,
				name,
				about: `${name.includes(system) ? '' : `${system}, `}${jumps} jumps from Home`,
				hint: `${region}, ${jumps} jumps from Home`
			}))
		}
	];

	const heldOf = (stamps: { id: StampId }[]) =>
		stamps.filter(({ id }) => holdings.stamps[id] !== undefined).length;
</script>

<div class="flex flex-col gap-6">
	{#each PAGES as { heading, about, stamps } (heading)}
		<section class="m-0 flex flex-col gap-3">
			<div class="flex items-end gap-4">
				<div class="game-title">
					{heldOf(stamps)}<span class="ml-1.5 text-xl text-orb-subtle">/ {stamps.length}</span>
				</div>
				<div class="min-w-0 flex-1">
					<h3 class="game-heading m-0">{heading}</h3>
					<p class="m-0 text-sm text-orb-muted">{about}</p>
				</div>
			</div>
			<ul class="shelf m-0 grid list-none gap-2 p-0">
				{#each stamps as stamp (stamp.id)}
					{@const day = holdings.stamps[stamp.id]}
					{@const held = day !== undefined}
					<li
						class={[
							'game-item m-0 flex flex-col items-center gap-2 text-center',
							held && 'game-item-on'
						]}
					>
						<StampView id={stamp.id} {held} class="w-24" />
						<div class="flex flex-col gap-0.5">
							{#if held || stamp.id.startsWith('star:')}
								<div
									class={['game-text leading-tight', held ? 'text-white' : 'text-orb-highlight']}
								>
									{stamp.name}
								</div>
							{/if}
							<div
								class={['text-sm leading-tight', held ? 'text-orb-highlight' : 'text-orb-muted']}
							>
								{held ? stamp.about : stamp.hint}
							</div>
							{#if day}
								<div class="text-sm leading-tight text-orb-subtle">{dateOf(day)}</div>
							{/if}
						</div>
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</div>

<style>
	.shelf {
		grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr));
	}
</style>
