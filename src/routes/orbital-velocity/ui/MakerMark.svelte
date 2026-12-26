<script module lang="ts">
	import type { ShipMakerId } from '$lib/types/orbitalVelocity';

	/** Each maker's mark, as shapes on a 48 by 48 grid. */
	const MARKS: Record<ShipMakerId, string[]> = {
		sund: [
			'M17.5 8.5a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0 -13 0zM21.5 8.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0z',
			'M21.5 14h5v29h-5z',
			'M13 18h22v5H13z',
			'M4 27l10 3-4 2.6C12.5 37 17.5 39 24 39s11.5-2 14-6.4L34 30l10-3-1 10.5-2.8-1.9C36.5 42 31 45.5 24 45.5S11.5 42 7.8 35.6L5 37.5z'
		],
		hallam: ['M24 2l19 11v22L24 46 5 35V13zM15 14v20h6v-7h6v7h6V14h-6v7h-6v-7z'],
		vey: ['M1 7h9.5L24 32.5 37.5 7H47L24 47z', 'M15.5 7H21l3 6.5L27 7h5.5L24 23.5z'],
		corran: [
			'M24 2l19 6v15c0 11.5-8 18.5-19 23C13 41.5 5 34.5 5 23V8zM24 10l-12 8.5v6L24 16l12 8.5v-6zM24 21.5L12 30l2.8 4.3L24 27.8l9.2 6.5L36 30z'
		],
		tessaly: [
			'M41.62 9.216A23 23 0 0 1 9.216 41.62L12.43 37.79A18 18 0 0 0 37.79 12.43z',
			'M6.381 38.78A23 23 0 0 1 38.78 6.381L35.57 10.21A18 18 0 0 0 10.21 35.57z',
			'M14 24a10 10 0 1 0 20 0a10 10 0 1 0 -20 0zM19.5 24a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0z',
			'M26.13 14.98L30.67 6.072L34.59 8.07L30.05 16.98z',
			'M21.87 33.02L17.33 41.93L13.41 39.93L17.95 31.02z'
		],
		nightjar: [
			'M24 1c3.5 4.5 5 7 5 9.5a5 5 0 0 1-10 0C19 8 20.5 5.5 24 1z',
			'M7 18h34c0 10-5 16-14 17.5V41h8v5H13v-5h8v-5.5C12 34 7 28 7 18z'
		],
		marlow: [
			'M13 43.05A22 22 0 1 1 35 43.05L33 39.59A18 18 0 1 0 15 39.59z',
			'M9.5 24a14.5 14.5 0 1 0 29 0a14.5 14.5 0 1 0 -29 0zM19 13v22h10V13z',
			'M18.7 15h10.6v3H18.7zM18.7 22.5h10.6v3H18.7zM18.7 30h10.6v3H18.7z',
			'M19 38h2.5v8H19zM26.5 38H29v8h-2.5z'
		],
		meridian: [
			'M24 1l7 16-7 7zM47 24l-16 7-7-7zM24 47l-7-16 7-7zM1 24l16-7 7 7z',
			'M33.39 6.341A20 20 0 0 1 41.66 14.61L39.45 15.78A17.5 17.5 0 0 0 32.22 8.548z',
			'M41.66 33.39A20 20 0 0 1 33.39 41.66L32.22 39.45A17.5 17.5 0 0 0 39.45 32.22z',
			'M14.61 41.66A20 20 0 0 1 6.341 33.39L8.548 32.22A17.5 17.5 0 0 0 15.78 39.45z',
			'M6.341 14.61A20 20 0 0 1 14.61 6.341L15.78 8.548A17.5 17.5 0 0 0 8.548 15.78z'
		],
		harrow: ['M1 13h12v-4h34v6c-8 1-13 5-14 11v5l7 4v7H11v-7l7-4v-5C9 26 2 21 1 13z']
	};
</script>

<script lang="ts">
	import type { ClassValue } from 'svelte/elements';
	import { SHIP_MAKERS } from '$lib/data/orbitalVelocity/makers';
	import { toHex } from '$lib/orbitalVelocity/colors';

	interface Props {
		maker: ShipMakerId;
		class?: ClassValue;
	}

	let { maker, class: extra = 'size-5' }: Props = $props();
</script>

<svg
	viewBox="0 0 48 48"
	fill={toHex(SHIP_MAKERS[maker].drive.color)}
	aria-hidden="true"
	class={['shrink-0', extra]}
>
	{#each MARKS[maker] as shape (shape)}
		<path d={shape} fill-rule="evenodd" />
	{/each}
</svg>
