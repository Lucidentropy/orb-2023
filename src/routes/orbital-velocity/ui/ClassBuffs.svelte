<script lang="ts">
	import { classBuffs } from '$lib/data/orbitalVelocity/classBuffs';
	import type { ShipClassId } from '$lib/types/orbitalVelocity';
	import HoverTip from './HoverTip.svelte';

	interface Props {
		ship: ShipClassId;
		/** Leaves the names to the tips. */
		iconsOnly?: boolean;
	}

	let { ship, iconsOnly = false }: Props = $props();

	let buffs = $derived(classBuffs(ship));
</script>

{#if buffs.length}
	<ul
		class={[
			'm-0 list-none gap-y-2 p-0',
			iconsOnly ? 'flex flex-wrap gap-x-2' : 'grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-x-3'
		]}
		aria-label="Class bonuses"
	>
		{#each buffs as { id, name, about, shape, tone } (id)}
			<li class="m-0">
				<HoverTip reachable class="inline-flex">
					<button type="button" class="buff">
						<span class="icon" style:color={tone}>
							<svg viewBox="0 0 24 24" class="size-5" aria-hidden="true">
								<path d={shape} fill="currentColor" fill-rule="evenodd" />
							</svg>
						</span>
						<span class={[iconsOnly && 'sr-only']}>{name}</span>
						<span class="sr-only">{about}</span>
					</button>
					{#snippet tip()}
						<span class="block border border-border bg-bg-deep px-3 py-1.5 text-orb-highlight">
							<span class="block text-white">{name}</span>
							{about}
						</span>
					{/snippet}
				</HoverTip>
			</li>
		{/each}
	</ul>
{/if}

<style>
	.buff {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0;
		border: 0;
		background: none;
		color: white;
		font: inherit;
		text-align: left;
		cursor: help;
	}

	.icon {
		display: flex;
		width: 2rem;
		height: 2rem;
		flex-shrink: 0;
		align-items: center;
		justify-content: center;
		border: 2px solid var(--orb-highlight);
		background: rgb(4 8 14 / 0.82);
	}
</style>
