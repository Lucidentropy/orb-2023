<script module lang="ts">
	import type { AmmoShape } from '$lib/data/orbitalVelocity/ammo';

	/** Each shape on a 24 by 24 grid, pointing up. */
	const SHAPES: Record<AmmoShape | 'power', string> = {
		rocket: 'M12 2l3 5v9h-6V7zM9 12l-3 5h3zM15 12l3 5h-3zM10.5 18h3L12 22z',
		missile:
			'M12 1l2 4v13h-4V5zM10 7L6.5 10.5H10zM14 7l3.5 3.5H14zM10 14l-4 4.5h4zM14 14l4 4.5h-4zM10.5 20h3v2.5h-3z',
		pack: 'M5 4l2 4v11H3V8zM12 2l2 4v13h-4V6zM19 4l2 4v11h-4V8zM3 20.5h18V22H3z',
		torpedo: 'M12 1c3.5 0 5 3 5 6v10H7V7c0-3 1.5-6 5-6zM7 18.5h10L19 23H5z',
		bomb: 'M12 23c-4 0-6-3.5-6-7.5S9 8 9 8h6s3 3.5 3 7.5-2 7.5-6 7.5zM7 1h10l-2 5.5H9z',
		mine: 'M12 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM11 1h2v4h-2zM11 19h2v4h-2zM1 11h4v2H1zM19 11h4v2h-4z',
		slug: 'M12 1l2.5 7v8h-5V8zM8 17.5h8V19H8zM9.5 20.5h5V23h-5z',
		shell: 'M12 2c3 2.5 4.5 5.5 4.5 9v4h-9v-4c0-3.5 1.5-6.5 4.5-9zM7 16.5h10V22H7z',
		flak: 'M6 5c1.5 1.5 2 3 2 5v4H4v-4c0-2 .5-3.5 2-5zM12 2c1.5 1.5 2 3 2 5v7h-4V7c0-2 .5-3.5 2-5zM18 5c1.5 1.5 2 3 2 5v4h-4v-4c0-2 .5-3.5 2-5zM4 15.5h16V20H4z',
		power: 'M14 1L4 14h6l-1 9 11-14h-7z'
	};
</script>

<script lang="ts">
	interface Props {
		shape: AmmoShape | 'power';
		class?: string;
	}

	let { shape, class: extra = 'size-5' }: Props = $props();
</script>

<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class={['shrink-0', extra]}>
	<path d={SHAPES[shape]} />
</svg>
