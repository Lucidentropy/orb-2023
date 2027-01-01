<script lang="ts">
	import type { CodexPicture } from '$lib/data/orbitalVelocity/codexTypes';
	import {
		ammoPicture,
		captainPicture,
		helmetPicture,
		objectPicture,
		shipPicture,
		weaponPicture
	} from '$lib/data/orbitalVelocity/pictures';
	import AmmoIcon from './ui/AmmoIcon.svelte';
	import MakerMark from './ui/MakerMark.svelte';
	import StatusIcon, { type StatusIconId } from './ui/StatusIcon.svelte';
	import TargetIcon, { iconOf } from './ui/TargetIcon.svelte';

	interface Props {
		picture?: CodexPicture;
		/** Shown where there's no picture. */
		icon: StatusIconId;
	}

	let { picture, icon }: Props = $props();

	const source = $derived.by(() => {
		if (picture?.kind === 'ship')
			return picture.captain
				? captainPicture(picture.captain, picture.id)
				: shipPicture(picture.id);
		if (picture?.kind === 'weapon') return weaponPicture(picture.id);
		if (picture?.kind === 'ammo') return ammoPicture(picture.id);
		if (picture?.kind === 'helmet') return helmetPicture(picture.id);
		if (picture?.kind === 'pilot') return helmetPicture(picture.helmet.id);
		if (picture?.kind === 'place') return objectPicture(picture.tile);
		return null;
	});
	const pixels = $derived(picture?.kind === 'helmet' || picture?.kind === 'pilot');
</script>

<span class="thumb" aria-hidden="true">
	{#if source}
		<img
			class={['size-full object-contain', pixels && '[image-rendering:pixelated]']}
			src={source}
			alt=""
			loading="lazy"
			draggable="false"
		/>
	{:else if picture?.kind === 'maker'}
		<MakerMark maker={picture.id} class="size-3/5" />
	{:else if picture?.kind === 'ammo'}
		<AmmoIcon shape={picture.shape} class="size-1/2" />
	{:else if picture?.kind === 'place' && 'kind' in picture.object}
		<span class="place"><TargetIcon icon={iconOf(picture.object)} /></span>
	{:else if picture?.kind === 'drawing'}
		<svg viewBox="0 0 24 24" fill="currentColor" class="size-1/2" style:color={picture.tone}>
			<path d={picture.shape} fill-rule="evenodd" />
		</svg>
	{:else if picture?.kind === 'color'}
		<span class="color" style:--shown={picture.color}></span>
	{:else}
		<StatusIcon {icon} class="size-2/5" />
	{/if}
</span>

<style>
	.thumb {
		display: flex;
		width: 100%;
		aspect-ratio: 1;
		align-items: center;
		justify-content: center;
		background: radial-gradient(closest-side, var(--game-lit), transparent);
		color: var(--orb-highlight);
	}

	.place {
		display: contents;
	}

	.place :global(svg) {
		width: 50%;
		height: 50%;
	}

	.color {
		width: 45%;
		height: 60%;
		background: var(--shown);
		box-shadow: 0 0 2rem color-mix(in srgb, var(--shown) 50%, transparent);
		transform: skewX(-12deg);
	}
</style>
