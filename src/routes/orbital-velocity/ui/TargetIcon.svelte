<script module lang="ts">
	import { relicOf } from '$lib/data/orbitalVelocity/relics';
	import { starColor } from '$lib/data/orbitalVelocity/stars';
	import type { PhenomenonId, SystemObject } from '$lib/types/orbitalVelocity';

	/** Each picture on a 24 by 24 grid: the faint part, then what's drawn over it. */
	const ICONS = {
		world: [
			'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z',
			'M7 4.500A9 9 0 0 1 13 3.100l1 2.4-2.5 1.5-.5 2.5-3 1-.5 2.500L4.8 12.5 3.2 10.500A9 9 0 0 1 7 4.500zM14.5 10l3.5-1.5 2.8 1.500a9 9 0 0 1-3 9L15.5 17v-2.500L13 12.500zM7 15.500l3 .5 1.5 2-.5 2.900a9 9 0 0 1-5-2.700z'
		],
		rock: [
			'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z',
			'M12 3a9 9 0 0 1 0 18 9 9 0 0 1-7.5-4A9.5 9.5 0 0 0 17 6.5 9.5 9.5 0 0 0 16 3.9 9 9 0 0 0 12 3zM8.5 6a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.400zM5.8 11.800a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.600z'
		],
		gas: [
			'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z',
			'M7.2 4.400A9 9 0 0 1 16.8 4.400L18.4 5.700H5.600zM4 7.800H20A9 9 0 0 1 20.9 10.800H3.100A9 9 0 0 1 4 7.800zM3.2 14H20.800A9 9 0 0 1 20.2 15.800H3.800A9 9 0 0 1 3.2 14zM5.6 18.300H18.400A9 9 0 0 1 5.6 18.300z'
		],
		ringed: [
			'M12 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12z',
			'M12 6a6 6 0 0 1 5.9 4.800L6.3 14A6 6 0 0 1 12 6zM17.9 8.100c3-.3 5 .2 5.3 1.4.6 2-4 5-10 6.700S1.4 17.7.8 15.700c-.4-1.3 1.4-3.1 4.5-4.800l.1 1.700c-2 1.2-3.1 2.1-3 2.6.3.9 5 .6 10.3-.9s9.2-3.7 9-4.700c-.2-.5-1.5-.6-3.4-.4z'
		],
		star: [
			'M12 0l2 5.2 4.6-3-1.5 5.3 5.6-.5-4.4 3.400L23.4 12l-5.1 1.6 4.4 3.4-5.6-.5 1.5 5.3-4.6-3L12 24l-2-5.2-4.6 3 1.5-5.3-5.6.5 4.4-3.400L.6 12l5.1-1.600L1.3 7l5.6.5-1.5-5.3 4.6 3z',
			'M12 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12z'
		],
		neutronStar: [
			'M16 0L13.5 11h-3zM8 24l2.5-11h3zM12 5.500a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
			'M12 8.800a3.2 3.2 0 1 1 0 6.4 3.2 3.2 0 0 1 0-6.400z'
		],
		blackHole: [
			'M12 3.500a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17zM12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z',
			'M12 6.500A5.5 5.5 0 0 1 17.4 11c3.6.2 6.1.6 6.1 1s-4.4 1.8-11.5 1.800S.5 12.5.5 12s2.5-.8 6.1-1A5.5 5.5 0 0 1 12 6.500zM12 8a4 4 0 0 0-3.9 3h7.800A4 4 0 0 0 12 8zM7.3 15h9.400a5.5 5.5 0 0 1-9.4 0z'
		],
		wormhole: [
			'M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22zM12 2.600a9.4 9.4 0 1 0 0 18.8 9.4 9.4 0 0 0 0-18.800z',
			'M12 4.500c5 0 7.5 3.5 7.5 7 0 2.5-1.5 4.5-3.7 4.5 1.5-1 2-2.6 2-4.2 0-2.8-2.3-5-5.5-5C8.7 6.8 6.8 9 6.8 11.700c0 2.4 1.9 4.3 4.5 4.3 2 0 3.7-1.5 3.7-3.500S13.7 9.8 12 9.800c-1.2 0-2 .8-2 1.8 0-2.3 1.3-3.6 3-3.6 2.4 0 4.2 2 4.2 4.5 0 3.3-2.6 5.8-6 5.8-4 0-6.7-2.9-6.7-6.700C4.5 7.5 7.7 4.5 12 4.500z'
		],
		nebula: [
			'M7.5 5c1-2 3.5-3 5.5-2 2-.7 4.5.5 5 2.6 2.3.3 4 2.5 3.5 4.9 1.5 1.7 1.3 4.5-.5 5.9.1 2.6-2.3 4.6-4.9 4.1-1.6 1.7-4.5 1.7-6 0-2.5.6-4.7-1-5-3.500C2.9 15.9 2.2 13 3.7 11 2.9 8.2 4.7 5.3 7.5 5z',
			'M12 7l1.2 3.800L17 12l-3.8 1.200L12 17l-1.2-3.800L7 12l3.8-1.200zM7.5 7l.5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.500L5.5 9 7 8.500zM16.5 14.500l.5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.5-1.5-.5 1.5-.5z'
		],
		comet: [
			'M22.5 1.500L13.5 15.5 8.5 10.500zM15 1.500L9.5 9.5 7 12zM22.5 9L14.5 14.5 12 17z',
			'M8 11a5 5 0 1 1 0 10 5 5 0 0 1 0-10z'
		],
		station: [
			'M11.2 1h1.600v5h-1.600zM11.2 18h1.600v5h-1.600zM1 14.500l5.5-1.5 11 0 5.5 1.5-6 2.500H7z',
			'M9.5 5h5l1.5 4.5 7 2v2H1v-2l7-2zM9 18h6l-1.5 3h-3z'
		],
		shuttle: [
			'M9.5 13L2.5 19v2.500H9zM14.5 13l7 6v2.500H15z',
			'M12 1c2 1.8 3 4.5 3 8v12.500h-1.500V23h-3v-1.500H9V9c0-3.5 1-6.2 3-8zM12 4.500c-.8.9-1.2 2-1.4 3.200h2.800c-.2-1.2-.6-2.3-1.4-3.200zM11.3 11v7h1.400v-7z'
		],
		gate: [
			'M12 6.500a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11z',
			'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 5.200a6.8 6.8 0 1 0 0 13.6 6.8 6.8 0 0 0 0-13.600zM10 1h4v4h-4zM10 19h4v4h-4zM1 10h4v4H1zM19 10h4v4h-4z'
		],
		probe: [
			'M12.7 12.700l9.3 7.8-1.5 1.5-7.8-9.300zM2 21l7-7 1 1-7 7z',
			'M3.5 8A9.5 9.5 0 0 1 16 20.500zM13.8 8.800l1.4 1.4-3.5 3.5-1.4-1.400zM16 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4z'
		],
		crate: [
			'M3.5 7.500L11.2 11.500V21L3.5 17zM20.5 7.500L12.8 11.500V21l7.7-4z',
			'M12 2l8 4-8 4-8-4z'
		]
	};
	export type TargetIconId = keyof typeof ICONS;

	const PHENOMENON_ICONS: Record<PhenomenonId, TargetIconId> = {
		'neutron-star': 'neutronStar',
		'black-hole': 'blackHole',
		microquasar: 'blackHole',
		wormhole: 'wormhole',
		remnant: 'nebula',
		'planetary-nebula': 'nebula',
		'lobed-nebula': 'nebula',
		pinwheel: 'wormhole',
		comet: 'comet'
	};

	export function iconOf(object: SystemObject): TargetIconId {
		if (object.kind === 'phenomenon') return PHENOMENON_ICONS[object.phenomenon];
		if (object.kind === 'station') {
			if (object.gateway) return 'gate';
			if (object.stationClass === 'orbiter') return 'shuttle';
			return relicOf(object) ? 'probe' : 'station';
		}
		if (starColor(object)) return 'star';
		if (object.rings) return 'ringed';
		if (object.surface.type === 'terran') return 'world';
		return object.surface.type === 'gas' ? 'gas' : 'rock';
	}
</script>

<script lang="ts">
	interface Props {
		icon: TargetIconId;
	}

	let { icon }: Props = $props();
	let [faint, solid] = $derived(ICONS[icon]);
</script>

<svg
	viewBox="0 0 24 24"
	fill="currentColor"
	fill-rule="evenodd"
	aria-hidden="true"
	class="size-7 shrink-0"
>
	<path d={faint} opacity="0.4" />
	<path d={solid} />
</svg>
