<script module lang="ts">
	/** Places to visit at a port, each on a 24 by 24 grid. */
	const PLACES = {
		shipyard:
			'M2 3h20v3h-2v16h-2V6h-5v3.5h-2V6H6v16H4V6H2zM12 10.5l2 4 4 3v1.5l-4-1-.8 2h-2.4l-.8-2-4 1v-1.5l4-3z',
		outfitter:
			'M20.5 5.5l-3.6 3.6-2-2 3.6-3.6a5.5 5.5 0 0 0-7.2 7L3 18.8 5.2 21l8.3-8.3a5.5 5.5 0 0 0 7-7.2zM3 4.5L4.5 3l4 2.5v2l2 2-1 1-2-2h-2zM14.5 15.5l1.5-1.5 5 5-1.8 1.8z',
		ammo: 'M6 2c1.8 1.6 2.5 3.6 2.5 6v7h-5V8C3.5 5.6 4.2 3.6 6 2zM12 2c1.8 1.6 2.5 3.6 2.5 6v7h-5V8C9.5 5.6 10.2 3.6 12 2zM18 2c1.8 1.6 2.5 3.6 2.5 6v7h-5V8c0-2.4.7-4.4 2.5-6zM2.5 17h19v5h-19zM5 18.7v1.6h14v-1.6z',
		fuel: 'M4 3h10v8h2.5v6.5h1.5V10L15.5 7.5 17 6l3 3v10.5h-5.5V13H14v7h1v2H3v-2h1zM6 5v5h6V5z',
		trade: 'M3 3h18l1.5 6h-21zM3 10.5h2V20h14v-9.5h2V22H3zM7 12h4.5v6H7zM12.8 13.5H17V18h-4.2z',
		missions:
			'M9 2h6v2h5v18H4V4h5zM6 6v14h12V6h-3v1.5H9V6zM8 10h1.8v1.8H8zM11.2 10H16v1.8h-4.8zM8 13.2h1.8V15H8zM11.2 13.2H16V15h-4.8zM8 16.4h1.8v1.8H8zM11.2 16.4H16v1.8h-4.8z',
		bar: 'M2.5 3h16.8l1.7-2h2.3l-3 3.6L13 12.7V20h4v2H7v-2h4v-7.3zM7 5l2 2.2h6.2L17.2 5z',
		arena: 'M12 2l2 4.5V15h-4V6.5zM7 16h10v2h-3.5v4h-3v-4H7zM2 4l4 2v9l-4 3zM22 4v14l-4-3V6z',
		office:
			'M12 2l10 5v2H2V7zM4 10.5h2.5V18H4zM8.5 10.5H11V18H8.5zM13 10.5h2.5V18H13zM17.5 10.5H20V18h-2.5zM2 19.5h20V22H2z'
	};

	export type Place = keyof typeof PLACES;
</script>

<script lang="ts">
	interface Props {
		place: Place;
		class?: string;
	}

	let { place, class: extra = 'size-6' }: Props = $props();
</script>

<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class={['shrink-0', extra]}>
	<path d={PLACES[place]} fill-rule="evenodd" />
</svg>
