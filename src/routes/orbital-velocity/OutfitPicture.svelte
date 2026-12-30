<script lang="ts">
	import { outfitIcon } from '$lib/data/orbitalVelocity/outfitIcons';
	import { weaponPicture } from '$lib/data/orbitalVelocity/pictures';
	import type { Outfit, SavedShip } from '$lib/types/orbitalVelocity';
	import { storesOf } from './outfitting';
	import AmmoIcon from './ui/AmmoIcon.svelte';

	interface Props {
		outfit: Outfit;
		ship: SavedShip;
		/** Its size. Drawings take up less of it than pictures do. */
		class?: string;
	}

	let { outfit, ship, class: extra = 'size-10' }: Props = $props();

	let held = $derived(
		outfit.mount === 'secondary' && outfit.weapon ? storesOf(ship, outfit) : null
	);
	let src = $derived(outfit.weapon && !held ? weaponPicture(outfit.weapon) : undefined);
</script>

<span class={['flex shrink-0 items-center justify-center', extra]} style:color={held?.tone}>
	{#if src}
		<img class="size-full object-contain" {src} alt="" loading="lazy" draggable="false" />
	{:else if held}
		<AmmoIcon shape={held.ammo.shape} class="size-3/5" />
	{:else}
		<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class="size-3/5">
			<path d={outfitIcon(outfit)} fill-rule="evenodd" />
		</svg>
	{/if}
</span>
