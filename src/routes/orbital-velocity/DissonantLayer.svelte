<script lang="ts">
	import {
		DISSONANT_PLACES,
		isSettled,
		LIVABLE,
		sectorOf
	} from '$lib/data/orbitalVelocity/dissonant';
	import { findSystem } from '$lib/data/orbitalVelocity/systems';

	interface Props {
		/** Screen pixels to a map unit. */
		zoom: number;
		/** Where the middle of the map's coordinates is on screen. */
		x?: number;
		y?: number;
	}

	let { zoom, x = 0, y = 0 }: Props = $props();

	const NAMES_FROM = 0.7;
	const places = [...DISSONANT_PLACES.values()];

	type Point = { x: number; y: number };
	const line = (a: Point, b: Point) => `M${a.x} ${a.y}L${b.x} ${b.y}`;

	const lanes = places
		.flatMap(({ id, map, lanes }) =>
			lanes.flatMap((next) => {
				const to = DISSONANT_PLACES.get(next);
				if (to) return id < next ? [line(map, to.map)] : [];
				const outside = findSystem(next);
				return outside ? [line(map, outside.map)] : [];
			})
		)
		.join('');
	const wormholes = places
		.flatMap(({ id, map, wormhole }) =>
			wormhole && id < wormhole ? [line(map, DISSONANT_PLACES.get(wormhole)!.map)] : []
		)
		.join('');
</script>

<svg
	class="pointer-events-none absolute top-0 left-0 h-px w-px overflow-visible"
	aria-hidden="true"
>
	<g transform="translate({x} {y}) scale({zoom})">
		<path class="lanes" d={lanes} />
		<path class="lanes wormholes" d={wormholes} />
		{#each places as { id, name, map } (id)}
			{@const look = id === LIVABLE ? 'livable' : isSettled(id) ? 'settled' : ''}
			<circle class={['pointer-events-auto', look]} cx={map.x} cy={map.y} r={(look ? 6 : 4) / zoom}>
				<title>{name}, {sectorOf(id)?.name}{id === LIVABLE ? ', the livable system' : ''}</title>
			</circle>
			{#if look || zoom >= NAMES_FROM}
				<text class={look} x={map.x} y={map.y - 10 / zoom} font-size={14 / zoom}>{name}</text>
			{/if}
		{/each}
	</g>
</svg>

<style>
	.lanes {
		fill: none;
		stroke: #6d42b5;
		stroke-width: 1.5;
		vector-effect: non-scaling-stroke;
		opacity: 0.7;
	}

	.wormholes {
		stroke: #e07bff;
		stroke-dasharray: 2 6;
	}

	circle {
		fill: #8a5be0;
	}

	circle.settled {
		fill: #c9b3ff;
	}

	circle.livable {
		fill: #7dffb2;
	}

	text {
		fill: #ab8fe0;
		text-anchor: middle;
	}

	text.settled {
		fill: white;
	}

	text.livable {
		fill: #c8ffde;
	}
</style>
