<script module lang="ts">
	/** Each picture on a 24 by 24 grid. */
	const ICONS = {
		career: 'M12 2l9 6v4l-9-6-9 6V8zM12 9l9 6v4l-9-6-9 6v-4z',
		stats: 'M3 12h4v9H3zM10 3h4v18h-4zM17 8h4v13h-4z',
		skills: 'M2 5h20v14H2zM4 7v10h16V7zM6 9h5v6H6zM13 9.5h5V11h-5zM13 13h5v1.5h-5z',
		achievements:
			'M7 2h10v2h4v4a4 4 0 0 1-4.3 4A5 5 0 0 1 13 14.9V18h4v3H7v-3h4v-3.1A5 5 0 0 1 7.3 12 4 4 0 0 1 3 8V4h4zM5 6v2a2 2 0 0 0 2 2V6zM17 6v4a2 2 0 0 0 2-2V6z',
		artifacts:
			'M9 1h6v3h-2v2.2c3 .5 5 2.7 5.5 5.8H20v3h-1.3l1.3 5H4l1.3-5H4v-3h1.5c.5-3.1 2.5-5.3 5.5-5.8V4H9zM12 8c-2.3 0-4 1.6-4.4 4h8.8C16 9.600 14.300 8 12 8zM7.3 15l-.7 3h10.8l-.7-3zM8 21h8v2H8z',
		stamps:
			'M3 2h2v1h3V2h2v1h4V2h2v1h3V2h2v20h-2v-1h-3v1h-2v-1h-4v1H8v-1H5v1H3zM6 6v9h12V6zM12 7l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.2-2.4 1.2.5-2.6-1.9-1.8 2.6-.4zM6 17v1.5h5V17z',
		weapons:
			'M11 1h2v3.1A8 8 0 0 1 19.9 11H23v2h-3.1A8 8 0 0 1 13 19.9V23h-2v-3.1A8 8 0 0 1 4.1 13H1v-2h3.1A8 8 0 0 1 11 4.1zM12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM12 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
		guns: 'M11 1h2v9h2v5h2v7H7v-7h2v-5h2z',
		turrets: 'M20.5 3L22 5l-6.3 4.7A6.5 6.5 0 0 1 18 15H5a6.5 6.5 0 0 1 9-5.7zM3 17h18v4H3z',
		shield:
			'M12 1l9 3.5V11c0 6-4 10-9 12-5-2-9-6-9-12V4.5zM12 3.2L5 5.9V11c0 4.7 3 8 7 9.8 4-1.8 7-5.1 7-9.8V5.9z',
		hull: 'M7 2h10l4 6v8l-4 6H7l-4-6V8zM8 4L5.5 8H11V4zM13 4v4h5.5L16 4zM5 10v4h6v-4zM13 10v4h6v-4zM5.5 16L8 20h3v-4zM13 16v4h3l2.5-4z',
		cargo:
			'M12 1l10 5v12l-10 5L2 18V6zM12 3.3L6 6.3l6 3 6-3zM4 7.9v8.9l7 3.5V11zM20 7.9L13 11v9.3l7-3.5z',
		crew: 'M9 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM2 21v-3c0-3 3-5 7-5s7 2 7 5v3zM16 4a3.5 3.5 0 0 1 0 7c-.6 0-1.1-.1-1.6-.4a6 6 0 0 0 0-6.2c.5-.3 1-.4 1.6-.4zM18 21v-3c0-1.9-.7-3.5-2-4.7 3.5.2 6 2 6 4.7v3z',
		escorts: 'M12 1l4 10-4-2-4 2zM5.5 12l4 10-4-2-4 2zM18.5 12l4 10-4-2-4 2z',
		hold: 'M5 3h5v18H5zM14 3h5v18h-5z',
		standing: 'M4 1h2v2h13l-3.5 5 3.5 5H6v10H4z',
		missions: 'M12 1l11 11-11 11L1 12zM12 4L4 12l8 8 8-8zM11 7h2v6h-2zM11 15h2v2h-2z',
		survey:
			'M12 5a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM1 1h5v2H3v3H1zM18 1h5v5h-2V3h-3zM1 18h2v3h3v2H1zM21 18h2v5h-5v-2h3z',
		notes: 'M4 2h11l5 5v15H4zM6 4v16h12V8h-4V4zM8 11h8v1.5H8zM8 15h6v1.5H8z',
		log: 'M5 1h15v18H6.5a1.5 1.5 0 0 0 0 3H20v1.5H6A3 3 0 0 1 3 20.5V3a2 2 0 0 1 2-2zM5 3v14.3a3.5 3.5 0 0 1 1.5-.3H7V3zM10 6v1.8h7V6zM10 10v1.8h5V10z',
		signal:
			'M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM6.3 4.8l1.4 1.4a8.2 8.2 0 0 0 0 11.6l-1.4 1.4a10.2 10.2 0 0 1 0-14.4zM17.7 4.8a10.2 10.2 0 0 1 0 14.4l-1.4-1.4a8.2 8.2 0 0 0 0-11.6zM3.4 2l1.5 1.4a12.2 12.2 0 0 0 0 17.2L3.4 22a14.2 14.2 0 0 1 0-20zM20.6 2a14.2 14.2 0 0 1 0 20l-1.5-1.4a12.2 12.2 0 0 0 0-17.2z',
		talk: 'M2 3h20v14H11l-5 5v-5H2zM6 7v1.8h12V7zM6 11v1.8h8V11z',
		fire: 'M13 1c1 4 6 6 6 13a7 7 0 0 1-14 0c0-3 1.5-5 3-6.5 0 2 .5 3 1.5 4C10 7.5 10.5 4 13 1zM12 13c-2 2-3 3-3 4.5a3 3 0 0 0 6 0C15 16 13.5 15 12 13z',
		flares:
			'M11 1h2v7h-2zM11 16h2v7h-2zM1 11h7v2H1zM16 11h7v2h-7zM4.9 3.5l4.6 4.6-1.4 1.4-4.6-4.6zM15.9 14.5l4.6 4.6-1.4 1.4-4.6-4.6zM19.1 3.5l1.4 1.4-4.6 4.6-1.4-1.4zM8.1 14.5l1.4 1.4-4.6 4.6-1.4-1.4z',
		blind:
			'M3.4 2L22 20.6 20.6 22l-4-4A12 12 0 0 1 12 19C6 19 2.5 14.5 1 12a19 19 0 0 1 4.7-5.1L2 3.4zM12 5c6 0 9.5 4.5 11 7a19 19 0 0 1-3.6 4.2L16 12.8A4 4 0 0 0 11.2 8L8.8 5.6A11 11 0 0 1 12 5z',
		reboot: 'M11 1h2v10h-2zM7 3.7v2.5a7.5 7.5 0 1 0 10 0V3.7a9.7 9.7 0 1 1-10 0z',
		pin: 'M3 2h6v10a3 3 0 0 0 6 0V2h6v10a9 9 0 0 1-18 0zM5 4v3h2V4zM17 4v3h2V4z',
		mirror:
			'M14 2h3v20h-3zM2 6h7V3l4 5-4 5v-3H2zM13 14v3H6v3l-4.5-4.5L6 11v3zM19 4h2v3h-2zM19 10h2v3h-2zM19 16h2v3h-2z',
		plates:
			'M2 3h9v8H2zM13 3h9v8h-9zM2 13h9v8H2zM13 13h9v8h-9zM4 5v1.5h1.5V5zM15 5v1.5h1.5V5zM4 15v1.5h1.5V15zM15 15v1.5h1.5V15z',
		crack:
			'M12 1l9 4v7c0 5-4 9-9 11l1-6-3-3 3-4-2-3zM10 2L3 5v7c0 5 3 8.5 7 10.5l.5-5-3-3.5 3-4-2-3z',
		drink: 'M2 3h20l-9 10v6h5v2H6v-2h5v-6zM6.5 5l1.8 2h7.4l1.8-2z',
		dice: 'M3 3h18v18H3zM7.5 5.7a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM12 10.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM16.5 14.7a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6z',
		cards:
			'M1 7.500l8-3 1.500 4V19l-3.500 1.300zM11.500 2H23v18H11.500zM13.500 4v14H21V4zM17.200 7l2.600 4-2.600 4-2.600-4z',
		lock: 'M7 10V7a5 5 0 0 1 10 0v3h2v12H5V10zM9 10h6V7a3 3 0 0 0-6 0zM11 14v4h2v-4z',
		held: 'M9 16.2L4.8 12 3 13.8l6 6L21 7.8 19.2 6z',
		minerals: 'M7 3l8-1 6 7-2 9-8 4-8-5-1-8zM8 5l-3.5 4.5L10 11l4-6.8zM12 12l-1 7.5 6.5-3L19 10z',
		liquids:
			'M6 2h12v3h-1v4h1v3h-1v4h1v3h-1v3H7v-3H6v-3h1v-4H6V9h1V5H6zM12 7c-2 2.5-3 4-3 5.5a3 3 0 0 0 6 0C15 11 14 9.5 12 7z',
		provisions:
			'M13 6c.3-2 1.5-3.5 4-4 0 2.5-1.5 4-4 4zM12 7c5-2 9 .5 9 5.5S17 22 14.5 22c-1 0-1.7-.5-2.5-.5s-1.5.5-2.5.5C7 22 3 17.5 3 12.5S7 5 12 7z',
		equipment:
			'M10 1h4l.6 3 2.2.9L19.3 3.2l2.5 2.5L20 8.3l1 2.2 3 .5v3l-3 .6-1 2.2 1.8 2.5-2.5 2.5-2.5-1.8-2.2 1L14 23h-4l-.6-3-2.2-.9-2.5 1.7-2.5-2.5L4 15.7l-1-2.2-3-.5v-3l3-.6L4 7.2 2.2 4.7l2.5-2.5L7.2 4l2.2-1zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
		valuables:
			'M6 3h12l5 6-11 13L1 9zM7 5L4.5 8H8l1.5-3zM11.5 5L10 8h4l-1.5-3zM14.5 5L16 8h3.5L17 5zM5 10l5.5 6.5L8 10zM10 10l2 7 2-7zM16 10l-2.5 6.5L19 10z',
		contraband: 'M12 1l11 21H1zM11 8v7h2V8zM11 17v2.5h2V17z',
		salvage:
			'M10 1h4v5h-4zM8 7h8v3H8zM7 10l2 2-3 4 4 4-2 2-5-6zM17 10l-2 2 3 4-4 4 2 2 5-6z',
		fish: 'M2 5l5 4c2-2.5 4.5-4 8-4 4 0 7 4 8 7-1 3-4 7-8 7-3.5 0-6-1.5-8-4l-5 4 2-7zM17.5 9a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z',
		equipmentSpare:
			'M21.5 6.5L18 10l-3-1-1-3 3.5-3.5A6.5 6.5 0 0 0 9 10.5L2 17.5a3 3 0 0 0 4.5 4.5l7-7a6.5 6.5 0 0 0 8-8.5z',
		passengers: 'M12 2a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zM4 22v-4c0-3 3.5-5 8-5s8 2 8 5v4z',
		freight: 'M2 6h20v14H2zM4 8v10h7V8zM13 8v10h7V8zM8 2h8v3h-8z',
		engines: 'M7 2h10l2 9H5zM8 13h8l-1 4h-1.5L12 23l-1.5-6H9z',
		steering:
			'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zM12 4.5A7.5 7.5 0 0 0 4.7 10H9l3-1.5 3 1.5h4.3A7.5 7.5 0 0 0 12 4.5zM4.6 13a7.5 7.5 0 0 0 5.9 6.3L9 14.5zM19.4 13L15 14.5l-1.5 4.8a7.5 7.5 0 0 0 5.9-6.3z',
		generator: 'M12 1l9 4v7c0 5-4 9-9 11-5-2-9-6-9-11V5zM12 3.2L5 6.3V12c0 3.8 3 7 7 8.8z',
		range: 'M1 4h2v16H1zM21 4h2v16h-2zM9 7v3h6V7l5 5-5 5v-3H9v3l-5-5z',
		weight:
			'M12 1.500a4.500 4.500 0 0 1 4.200 6H19L22 22H2L5 7.500h2.800a4.500 4.500 0 0 1 4.200-6zM12 3.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z',
		controls:
			'M1 5h22v14H1zM3 7v10h18V7zM5 9h2v2H5zM9 9h2v2H9zM13 9h2v2h-2zM17 9h2v2h-2zM7 13h10v2H7z',
		internals:
			'M8 1h2v3h4V1h2v3h4v4h3v2h-3v4h3v2h-3v4h-4v3h-2v-3h-4v3H8v-3H4v-4H1v-2h3v-4H1V8h3V4h4zM6 6v12h12V6zM9 9h6v6H9z'
	};
	export type StatusIconId = keyof typeof ICONS;
</script>

<script lang="ts">
	import type { ClassValue } from 'svelte/elements';

	interface Props {
		icon: StatusIconId;
		class?: ClassValue;
	}

	let { icon, class: extra = 'size-5' }: Props = $props();
</script>

<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class={['shrink-0', extra]}>
	<path d={ICONS[icon]} fill-rule="evenodd" />
</svg>
