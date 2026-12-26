<script lang="ts">
	import {
		ARTIFACT_MAKERS,
		ARTIFACTS,
		madeBy,
		MAKER_IDS
	} from '$lib/data/orbitalVelocity/artifacts';
	import { REGIONS } from '$lib/data/orbitalVelocity/regions';
	import type { ArtifactMakerId, PilotHoldings } from '$lib/types/orbitalVelocity';
	import ArtifactView from './ui/ArtifactView.svelte';

	interface Props {
		holdings: PilotHoldings;
	}

	let { holdings }: Props = $props();

	const heldOf = (maker: ArtifactMakerId) =>
		madeBy(maker).filter((id) => holdings.artifacts.includes(id));
	const placesOf = (maker: ArtifactMakerId) =>
		REGIONS.filter(({ kind }) => ARTIFACT_MAKERS[maker].regions.includes(kind))
			.map(({ name }) => name.replace(/^The /, 'the '))
			.join(' and ');
</script>

<div class="flex flex-col gap-6">
	<p class="m-0 text-orb-highlight">
		Some systems have a faint signal in them that comes and goes. Send out a ping (R) and an echo
		tells you how far off it is, as a ring on your radar. Echoes from three different spots pin it
		down.
	</p>
	{#each MAKER_IDS as maker (maker)}
		{@const { name, about, whole } = ARTIFACT_MAKERS[maker]}
		{@const held = heldOf(maker)}
		{@const all = madeBy(maker)}
		<section class="m-0 flex flex-col gap-3">
			<div class="flex items-end gap-4">
				<div class="game-title">
					{held.length}<span class="ml-1.5 text-xl text-orb-subtle">/ {all.length}</span>
				</div>
				<div class="min-w-0 flex-1">
					<h3 class="game-heading m-0">{held.length ? name : 'Someone else'}</h3>
					<p class="m-0 text-sm text-orb-muted">
						{held.length ? about : 'You haven’t found anything of theirs yet.'}
						{#if held.length < all.length}
							Their things turn up in {placesOf(maker)}.
						{/if}
					</p>
				</div>
			</div>
			<ul class="shelf m-0 grid list-none gap-2 p-0">
				{#each all as id (id)}
					{#if held.includes(id)}
						<li class="game-item game-item-on m-0 flex flex-col items-center gap-2 text-center">
							<ArtifactView {id} class="size-28" />
							<div class="game-text leading-tight text-white">{ARTIFACTS[id].name}</div>
							<div class="text-sm leading-snug text-orb-highlight">{ARTIFACTS[id].about}</div>
						</li>
					{:else}
						<li class="game-item m-0 flex flex-col items-center gap-2 text-center">
							<div
								class="game-title flex size-28 items-center justify-center text-orb-subtle opacity-50"
								aria-hidden="true"
							>
								?
							</div>
							<div class="text-sm text-orb-muted">Not found yet</div>
						</li>
					{/if}
				{/each}
			</ul>
			{#if held.length === all.length}
				<p class="m-0 text-white">{whole}</p>
			{/if}
		</section>
	{/each}
</div>

<style>
	.shelf {
		grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
	}
</style>
