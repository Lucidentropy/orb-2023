<script lang="ts">
	import { ACHIEVEMENTS, isDone, MILESTONES, progressOf } from '$lib/data/orbitalVelocity/deeds';
	import { HELMETS, helmetOf } from '$lib/data/orbitalVelocity/helmets';
	import { TITLES } from '$lib/data/orbitalVelocity/titles';
	import type { Deed, PilotHoldings } from '$lib/types/orbitalVelocity';
	import Blocks from './ui/Blocks.svelte';
	import HelmetView from './ui/HelmetView.svelte';
	import StatusIcon from './ui/StatusIcon.svelte';

	interface Props {
		/** The pilot's name. */
		pilot: string;
		holdings: PilotHoldings;
	}

	let { pilot, holdings }: Props = $props();

	const BLOCKS = 12;
	let { colors } = $derived(helmetOf(holdings.helmet, pilot));
	const doneOf = (deeds: Deed[]) => deeds.filter((deed) => isDone(deed, holdings)).length;
	const litFor = (deed: Deed) => {
		const share = progressOf(deed, holdings) / deed.count;
		return share > 0 ? Math.max(1, Math.floor(share * BLOCKS)) : 0;
	};
	const shareOf = (deed: Deed) =>
		isDone(deed, holdings) ? 2 : progressOf(deed, holdings) / deed.count;
	/** The ones that are done first, then whatever is closest to it. */
	const sorted = (deeds: Deed[]) => [...deeds].sort((a, b) => shareOf(b) - shareOf(a));
</script>

{#snippet shelf(heading: string, about: string, deeds: Deed[])}
	<section class="m-0 flex flex-col gap-3">
		<div class="flex items-end gap-4">
			<div class="game-title">
				{doneOf(deeds)}<span class="ml-1.5 text-xl text-orb-subtle">/ {deeds.length}</span>
			</div>
			<div class="min-w-0 flex-1">
				<h3 class="game-heading m-0">{heading}</h3>
				<p class="m-0 text-sm text-orb-muted">{about}</p>
			</div>
		</div>
		<ul class="shelf m-0 grid list-none gap-2 p-0">
			{#each sorted(deeds) as deed (deed.id)}
				{@const { name, how, count, helmet } = deed}
				{@const done = isDone(deed, holdings)}
				<li
					class={['game-item m-0 flex flex-col gap-2 text-center', done && 'game-item-on']}
					title={helmet && `Earns you the ${HELMETS[helmet].name} helmet`}
				>
					<div class="relative mx-auto flex size-24 items-center justify-center">
						{#if helmet}
							<HelmetView
								helmet={{ id: helmet, colors }}
								bare
								class={['size-24', !done && 'opacity-60 brightness-150 grayscale']}
							/>
						{:else}
							<StatusIcon
								icon="achievements"
								class={['size-14', done ? 'text-white' : 'text-orb-subtle opacity-50']}
							/>
						{/if}
						{#if done}
							<StatusIcon icon="held" class="absolute right-0 bottom-0 size-6 text-white" />
						{/if}
					</div>
					<div class="flex flex-1 flex-col gap-0.5">
						{#if name}
							<div class={['game-text leading-tight', done ? 'text-white' : 'text-orb-highlight']}>
								{name}
							</div>
						{/if}
						<div
							class={[
								'text-sm leading-tight',
								name ? 'text-orb-muted' : done ? 'text-white' : 'text-orb-highlight'
							]}
						>
							{how}
						</div>
						<div class="text-sm leading-tight text-orb-subtle">Title: {TITLES[deed.id]}</div>
					</div>
					{#if !done}
						<div class="flex flex-col gap-1">
							<Blocks lit={litFor(deed)} of={BLOCKS} />
							<div class="text-sm text-orb-muted tabular-nums">
								{progressOf(deed, holdings).toLocaleString('en-US')} of {count.toLocaleString(
									'en-US'
								)}
							</div>
						</div>
					{/if}
				</li>
			{/each}
		</ul>
	</section>
{/snippet}

<div class="flex flex-col gap-6">
	{@render shelf(
		'Achievements',
		'Hard to pull off. The ones you do in a row start over when something goes wrong.',
		ACHIEVEMENTS
	)}
	{@render shelf('Milestones', 'These add up as you play.', MILESTONES)}
</div>

<style>
	.shelf {
		grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
	}
</style>
