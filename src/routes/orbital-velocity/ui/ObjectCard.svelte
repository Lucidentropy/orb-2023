<script lang="ts">
	import type { Snippet } from 'svelte';
	import { objectPicture } from '$lib/data/orbitalVelocity/pictures';
	import { typeOfTile } from '$lib/data/orbitalVelocity/spaceObjects';
	import ShowCard from './ShowCard.svelte';

	interface Props {
		/** The ready-made picture of its kind, by `tileOf` or `tileFor`. */
		tile: string;
		/** The word behind its picture, if that isn't the one for its kind. */
		type?: string;
		name: string;
		/** Whether only admins see it. */
		secret?: boolean;
		/** Whether it's the one being looked at. Left out for a card that opens something instead. */
		picked?: boolean;
		onpick: () => void;
		onmenu?: (event: MouseEvent) => void;
		/** The line under the name. */
		note: Snippet;
	}

	let {
		tile,
		type = typeOfTile(tile),
		name,
		secret = false,
		picked,
		onpick,
		onmenu,
		note
	}: Props = $props();
</script>

<ShowCard
	large
	headings
	backdropTag
	{name}
	tag={type}
	adminTag={secret}
	frameless
	{picked}
	{onpick}
	{onmenu}
	{note}
>
	{#snippet art()}
		<img src={objectPicture(tile)} alt="" loading="lazy" draggable="false" />
	{/snippet}
</ShowCard>

<style>
	/* Round things fill their pictures, so they're smaller than a ship to leave the words behind them in view. */
	img {
		position: relative;
		top: 17%;
		display: block;
		width: 76%;
		margin: 0 auto;
	}
</style>
