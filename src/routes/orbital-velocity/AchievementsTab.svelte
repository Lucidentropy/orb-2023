<script lang="ts">
	import { ACHIEVEMENTS, isDone, MILESTONES, progressOf } from '$lib/data/orbitalVelocity/deeds';
	import { HELMETS, helmetOf } from '$lib/data/orbitalVelocity/helmets';
	import type { Deed, PilotHoldings } from '$lib/types/orbitalVelocity';
	import HelmetView from './ui/HelmetView.svelte';
	import Meter from './ui/Meter.svelte';

	interface Props {
		/** The pilot's name. */
		pilot: string;
		holdings: PilotHoldings;
	}

	let { pilot, holdings }: Props = $props();

	let { colors } = $derived(helmetOf(holdings.helmet, pilot));
	const doneOf = (deeds: Deed[]) => deeds.filter((deed) => isDone(deed, holdings)).length;
</script>

{#snippet list(deeds: Deed[])}
	<ul class="m-0 grid list-none gap-2 p-0 md:grid-cols-2">
		{#each deeds as deed (deed.id)}
			{@const { name, how, count, helmet } = deed}
			{@const done = isDone(deed, holdings)}
			<li class={['game-item m-0 flex items-center gap-3', done && 'game-item-on']}>
				{#if helmet}
					<HelmetView
						helmet={{ id: helmet, colors }}
						bare
						class={['size-16 shrink-0', !done && 'opacity-60 brightness-150 grayscale']}
					/>
				{/if}
				<div class="flex min-w-0 flex-1 flex-col gap-1">
					{#if name}
						<div class={['leading-tight', done ? 'text-white' : 'text-orb-highlight']}>{name}</div>
					{/if}
					<div
						class={[
							'leading-tight',
							!name && done ? 'text-white' : name && 'text-sm',
							name && 'text-orb-muted'
						]}
					>
						{how}
					</div>
					{#if !done && count > 1}
						<Meter value={progressOf(deed, holdings)} most={count} />
					{/if}
					<div class="flex justify-between gap-3 text-sm text-orb-muted">
						<span>{helmet ? `${HELMETS[helmet].name} helmet` : ''}</span>
						<span class={['shrink-0 tabular-nums', done && 'text-white']}>
							{done
								? 'Done'
								: `${progressOf(deed, holdings).toLocaleString('en-US')} of ${count.toLocaleString('en-US')}`}
						</span>
					</div>
				</div>
			</li>
		{/each}
	</ul>
{/snippet}

<div class="flex flex-col gap-6">
	<section class="m-0 flex flex-col gap-3">
		<h3 class="game-heading m-0">
			Achievements, {doneOf(ACHIEVEMENTS)} of {ACHIEVEMENTS.length}
		</h3>
		<p class="m-0 text-sm text-orb-muted">
			These are hard to pull off. The ones you do in a row, or without something going wrong, start
			over when it does.
		</p>
		{@render list(ACHIEVEMENTS)}
	</section>
	<section class="m-0 flex flex-col gap-3">
		<h3 class="game-heading m-0">Milestones, {doneOf(MILESTONES)} of {MILESTONES.length}</h3>
		<p class="m-0 text-sm text-orb-muted">These add up as you play.</p>
		{@render list(MILESTONES)}
	</section>
</div>
