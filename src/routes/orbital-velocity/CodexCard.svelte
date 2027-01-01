<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { CodexEntry } from '$lib/data/orbitalVelocity/codexTypes';
	import {
		ammoPicture,
		captainPicture,
		shipPicture,
		weaponPicture
	} from '$lib/data/orbitalVelocity/pictures';
	import CodexThumb from './CodexThumb.svelte';
	import { pixelShip } from './shipPixels';
	import ShowCard from './ui/ShowCard.svelte';
	import type { StatusIconId } from './ui/StatusIcon.svelte';

	interface Props {
		entry: CodexEntry;
		/** Shown where there's no picture. */
		icon: StatusIconId;
		onpick: () => void;
		/** The line under the name. */
		note: Snippet;
	}

	let { entry, icon, onpick, note }: Props = $props();

	/** Ships and weapons fill the card, as they do in the shops. */
	const image = $derived.by(() => {
		const { picture } = entry;
		if (picture?.kind === 'ship') return shipPicture(picture.id);
		if (picture?.kind === 'weapon') return weaponPicture(picture.id);
		return undefined;
	});
	const shot = $derived(entry.picture?.kind === 'ammo' && !!ammoPicture(entry.picture.id));

	/** What a captain flies, shown behind them. */
	const flown = $derived(entry.flies && captainPicture(entry.id, entry.flies));
	const portrait = $derived(entry.picture?.kind === 'helmet' || entry.picture?.kind === 'pilot');
</script>

{#snippet thumb()}
	<span class={['thumbnail', portrait && 'portrait', flown && 'flying', shot && 'shot']}>
		{#if flown}
			{#await pixelShip(flown) then src}<img class="ship" {src} alt="" draggable="false" />{/await}
		{/if}
		<CodexThumb picture={entry.picture} {icon} />
	</span>
{/snippet}

<ShowCard
	large
	headings
	backdropTag
	frameless
	name={entry.name}
	tag={entry.tag}
	adminTag={entry.secret}
	corner={entry.corner}
	{image}
	art={image ? undefined : thumb}
	{onpick}
	{note}
/>

<style>
	/* Between the word behind it and the name. */
	.thumbnail {
		position: relative;
		top: 21%;
		display: block;
		width: 60%;
		margin: 0 auto;
	}

	.portrait {
		top: 13%;
	}

	/* Small enough to end above the name, as mines and bombs are as tall as their picture. */
	.shot {
		top: 4%;
		width: 70%;
	}

	/* A pixel of the ship is as large as one of the head, which has 64 of them across. */
	.flying {
		width: 100%;
	}

	.flying > :global(.thumb) {
		position: relative;
		width: 58%;
	}

	.ship {
		position: absolute;
		top: 8%;
		right: -2%;
		width: calc(58% * 56 / 64);
		image-rendering: pixelated;
	}

	.thumbnail > :global(.thumb) {
		background: none;
	}

	.thumbnail > :global(.thumb > svg) {
		width: 66%;
		height: 66%;
	}
</style>
