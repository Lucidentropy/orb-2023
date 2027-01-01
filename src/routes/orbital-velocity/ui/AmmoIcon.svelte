<script module lang="ts">
	import type { AmmoShape } from '$lib/data/orbitalVelocity/ammo';

	/** Each shape on a 24 by 24 grid, pointing up. */
	export const SHAPES: Record<
		| AmmoShape
		| 'power'
		| 'craft'
		| 'claw'
		| 'burst'
		| 'fan'
		| 'cloak'
		| 'antiwarp'
		| 'repel'
		| 'decoy'
		| 'boost'
		| 'portal',
		string
	> = {
		burst:
			'M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM11 1h2v5h-2zM11 18h2v5h-2zM1 11h5v2H1zM18 11h5v2h-5zM4.9 3.5l3.6 3.6-1.4 1.4-3.6-3.6zM19.1 3.5l1.4 1.4-3.6 3.6-1.4-1.4zM7.1 15.5l1.4 1.4-3.6 3.6-1.4-1.4zM16.9 15.5l3.6 3.6-1.4 1.4-3.6-3.6z',
		fan: 'M11 1h2v9h-2zM2.2 4.6l1.7-1 5.3 7.6-1.7 1zM21.8 4.6l-1.7-1-5.3 7.6 1.7 1zM9 14h6v8H9z',
		cloak:
			'M12 4c5 0 9 4 11 8-2 4-6 8-11 8S3 16 1 12c2-4 6-8 11-8zM12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM20 2l2 2L4 22l-2-2z',
		antiwarp:
			'M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22zM12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM8 7.5l4 3 4-3v3l-2.5 1.5L16 13.5v3l-4-3-4 3v-3l2.5-1.5L8 10.500z',
		repel:
			'M12 9.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5zM12 1l3.500 4.500h-7zM12 23l3.500-4.500h-7zM1 12l4.500-3.500v7zM23 12l-4.500-3.500v7z',
		decoy:
			'M9 1l2 7 6 4v3l-6-1.500-.5 4.500 2.500 2v1H5v-1l2.500-2L7 13.500 1 15v-3l6-4zM17 5l1.500 5 4.500 3v2l-4-1-2-2.500-3-2zM18 16l2 4h-4z',
		boost: 'M12 1l6 8h-4v4h-4V9H6zM10 15h4v3h-4zM10.500 20h3v3h-3z',
		portal:
			'M12 1c5 0 8 5 8 11s-3 11-8 11-8-5-8-11S7 1 12 1zM12 4c-3 0-5 3.500-5 8s2 8 5 8 5-3.500 5-8-2-8-5-8zM12 7.500c1.500 0 2.500 2 2.500 4.500s-1 4.500-2.500 4.500-2.500-2-2.500-4.500 1-4.500 2.500-4.500z',
		rocket: 'M12 2l3 5v9h-6V7zM9 12l-3 5h3zM15 12l3 5h-3zM10.5 18h3L12 22z',
		missile:
			'M12 1l2 4v13h-4V5zM10 7L6.5 10.5H10zM14 7l3.5 3.5H14zM10 14l-4 4.5h4zM14 14l4 4.5h-4zM10.5 20h3v2.5h-3z',
		pack: 'M5 4l2 4v11H3V8zM12 2l2 4v13h-4V6zM19 4l2 4v11h-4V8zM3 20.5h18V22H3z',
		torpedo: 'M12 1c3.5 0 5 3 5 6v10H7V7c0-3 1.5-6 5-6zM7 18.5h10L19 23H5z',
		bomb: 'M12 23c-4 0-6-3.5-6-7.5S9 8 9 8h6s3 3.5 3 7.5-2 7.5-6 7.5zM7 1h10l-2 5.5H9z',
		mine: 'M12 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM11 1h2v4h-2zM11 19h2v4h-2zM1 11h4v2H1zM19 11h4v2h-4z',
		empMine:
			'M12 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM12.8 7.5L8.8 13h2.4l-.8 3.5L15 11h-2.6zM11 1h2v4h-2zM11 19h2v4h-2zM1 11h4v2H1zM19 11h4v2h-4z',
		charge:
			'M5 6h14v12H5zM8 9v6h8V9zM10.5 10.5h3v3h-3zM7 2h2v3H7zM15 2h2v3h-2zM7 19h2v3H7zM15 19h2v3h-2z',
		cluster: 'M12 1l3 5v5H9V6zM7 12l2 3v7H5v-7zM12 12l2 3v7h-4v-7zM17 12l2 3v7h-4v-7z',
		emp: 'M12 1l3.5 5v17h-7V6zM12.8 7L9.8 13h2l-.8 5 3.4-7h-2.2z',
		interceptor:
			'M12 1l2.5 5v10l3 4h-11l3-4V6zM2 3h2v7h3v2H4a2 2 0 0 1-2-2zM20 3h2v7a2 2 0 0 1-2 2h-3v-2h3z',
		snare:
			'M12 1l2.5 4.5V14h-5V5.5zM12 15.5c4 0 7 1.6 7 3.7S16 23 12 23s-7-1.7-7-3.8 3-3.7 7-3.7zM12 17.5c-2.7 0-4.5.9-4.5 1.7S9.3 21 12 21s4.5-.9 4.5-1.8-1.8-1.7-4.5-1.7z',
		bot: 'M8 7h8l3 3v5l-3 3H8l-3-3v-5zM9.5 10.5v4h5v-4zM3 1h2v5l2 1.5-1.5 1.5L3 7zM19 1h2v6l-2.5 2L17 7.5 19 6zM8.5 19.5h7V22h-7z',
		slug: 'M12 1l2.5 7v8h-5V8zM8 17.5h8V19H8zM9.5 20.5h5V23h-5z',
		shell: 'M12 2c3 2.5 4.5 5.5 4.5 9v4h-9v-4c0-3.5 1.5-6.5 4.5-9zM7 16.5h10V22H7z',
		flak: 'M6 5c1.5 1.5 2 3 2 5v4H4v-4c0-2 .5-3.5 2-5zM12 2c1.5 1.5 2 3 2 5v7h-4V7c0-2 .5-3.5 2-5zM18 5c1.5 1.5 2 3 2 5v4h-4v-4c0-2 .5-3.5 2-5zM4 15.5h16V20H4z',
		power: 'M14 1L4 14h6l-1 9 11-14h-7z',
		claw: 'M10 1h4v5h-4zM8 7h8v4H8zM7 12h3l-3 5 3 4-1.5 2L4 17zM17 12h-3l3 5-3 4 1.5 2L20 17z',
		craft: 'M12 1l2.5 8L22 14v3l-7.5-1.5L14 20l3 2v1H7v-1l3-2-.5-4.5L2 17v-3l7.5-5z'
	};
</script>

<script lang="ts">
	interface Props {
		shape: keyof typeof SHAPES;
		class?: string;
	}

	let { shape, class: extra = 'size-5' }: Props = $props();
</script>

<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class={['shrink-0', extra]}>
	<path d={SHAPES[shape]} fill-rule="evenodd" />
</svg>
