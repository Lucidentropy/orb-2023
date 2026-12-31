<script module lang="ts">
	import type { StarStampKind, StationClassId } from '$lib/types/orbitalVelocity';

	/** Each station's outline on the 100 by 100 middle of its stamp. */
	const STATIONS: Partial<Record<StationClassId, string>> = {
		ring: 'M50 14a36 36 0 1 0 0 72 36 36 0 0 0 0-72zM50 23a27 27 0 1 1 0 54 27 27 0 0 1 0-54zM46 23h8v15h-8zM46 62h8v15h-8zM23 46h15v8H23zM62 46h15v8H62zM50 38a12 12 0 1 1 0 24 12 12 0 0 1 0-24z',
		outpost:
			'M47 8h6v20h-6zM36 28h28l8 14v16l-8 14H36l-8-14V42zM8 44h20v12H8zM72 44h20v12H72zM40 72h20v8H40zM46 80h8v12h-8z',
		depot:
			'M46 10h8v80h-8zM20 20h22v26H20zM58 20h22v26H58zM20 54h22v26H20zM58 54h22v26H58zM42 30h16v6H42zM42 64h16v6H42z',
		market:
			'M44 8h12v14H44zM18 22h64v14H18zM28 36h44v10H28zM10 46h80v14H10zM32 60h36v10H32zM40 70h20v20H40z',
		mine: 'M22 40l16-18 26-4 18 18 2 26-18 20-28 2-18-16zM46 12h8v7h-8zM36 4h28v8H36zM40 40h20v6H40zM36 52h28v6H36zM42 64h16v6H42z',
		observatory:
			'M16 24a40 40 0 0 0 68 0l-6-5a33 33 0 0 1-56 0zM47 10h6v36h-6zM43 6h14v8H43zM44 44h12v20H44zM26 64h48v10H26zM36 74h28v14H36z',
		relay:
			'M48 6h4v88h-4zM34 40h32v18H34zM10 20l30 16v5L10 32zM90 20L60 36v5l30-9zM10 80l30-18v-5L10 68zM90 80L60 62v-5l30 11z',
		refinery:
			'M12 62h76v14H12zM18 32h12v30H18zM36 20h12v42H36zM54 28h12v34H54zM72 38h10v24H72zM30 44h6v5h-6zM48 38h6v5h-6zM66 46h6v5h-6zM24 76h10v14H24zM66 76h10v14H66z',
		drydock:
			'M10 14h80v10H10zM10 76h80v10H10zM10 24h10v52H10zM80 24h10v52H80zM30 24h5v12h-5zM65 24h5v12h-5zM30 64h5v12h-5zM65 64h5v12h-5zM30 46l28-6 14 10-14 10-28-6z',
		hulk: 'M8 44l24-12 10 6 4-10 14 4-4 12 14-4 22 14-14 4 6 10-26 8-4-10-10 10-18-2 6-12-20-4zM16 24l8-4 4 8-8 2zM74 20l10 2-4 8zM22 78l10 2-4 8-8-2zM70 80l8-2 2 8z'
	};

	/** What a star's stamp is printed in: the sky, and the star. */
	const STARS: Record<StarStampKind, [string, string]> = {
		yellow: ['#1d3a6b', '#ffd45c'],
		orange: ['#27305f', '#ff9d42'],
		red: ['#1c2a4d', '#ff6a4a'],
		blue: ['#142a66', '#a9d2ff'],
		'red-dwarf': ['#2a1f3f', '#e8563f'],
		'white-dwarf': ['#1a2440', '#f1f6ff'],
		'red-giant': ['#3a1730', '#ff7043'],
		'blue-giant': ['#101f5c', '#7db6ff'],
		double: ['#25316b', '#ffc062'],
		feeding: ['#33204f', '#ff8a5c'],
		flattened: ['#123c5c', '#cfe6ff'],
		young: ['#3b2a26', '#ffcf87'],
		dusty: ['#22353b', '#e8f0ff'],
		nova: ['#4a1626', '#ffe9a8'],
		dimming: ['#2b2a3a', '#ffdf94'],
		'neutron-star': ['#0f1b4a', '#9fc4ff'],
		'black-hole': ['#2a1430', '#ff9e45'],
		microquasar: ['#231545', '#b9a2ff'],
		'planetary-nebula': ['#142f38', '#6fe0cf'],
		'lobed-nebula': ['#3a1d1d', '#ffb27a'],
		pinwheel: ['#35201a', '#ff9a52'],
		remnant: ['#152b3b', '#ff7d6a']
	};

	const INKS = ['#1f4b57', '#5a2f3c', '#33457a', '#5b4520', '#2f5138', '#4d3468'];

	/** The holes around the edge, on a stamp of 120 by 150. */
	const HOLES = [
		...Array.from({ length: 13 }, (_, i) => [i * 10, 0]),
		...Array.from({ length: 13 }, (_, i) => [i * 10, 150]),
		...Array.from({ length: 14 }, (_, i) => [0, (i + 1) * 10]),
		...Array.from({ length: 14 }, (_, i) => [120, (i + 1) * 10])
	];
	const SPECKS = [
		[8, 12],
		[27, 5],
		[88, 9],
		[95, 34],
		[5, 48],
		[92, 72],
		[12, 86],
		[70, 95],
		[38, 92],
		[74, 4]
	];
	const PINWHEEL = Array.from({ length: 40 }, (_, i) => {
		const [turn, far] = [i * 0.32, 5 + i * 1.05];
		return `${i ? 'L' : 'M'}${(50 + Math.cos(turn) * far).toFixed(1)} ${(50 + Math.sin(turn) * far).toFixed(1)}`;
	}).join('');
</script>

<script lang="ts">
	import type { ClassValue } from 'svelte/elements';
	import { STATION_STAMPS } from '$lib/data/orbitalVelocity/stamps';
	import type { StampId } from '$lib/types/orbitalVelocity';

	interface Props {
		id: StampId;
		/** Whether the pilot has it. Without it there's only the space it goes in. */
		held: boolean;
		/** Whether they have it in gold, which is drawn instead. */
		gold?: boolean;
		class?: ClassValue;
	}

	let { id, held, gold = false, class: extra = 'w-24' }: Props = $props();

	const uid = $props.id();
	let star = $derived(id.startsWith('star:') ? (id.slice(5) as StarStampKind) : null);
	let place = $derived(STATION_STAMPS.findIndex((stamp) => stamp.id === id));
	let station = $derived(STATION_STAMPS[place]);
	let diner = $derived(station?.stationClass === 'diner');
	let [usual, ink] = $derived(
		star ? STARS[star] : [diner ? '#1b2a55' : INKS[place % INKS.length], '#f3ead2']
	);
	let sky = $derived(gold ? '#4a3208' : usual);
	let paper = $derived(gold ? '#f0c040' : '#efe6cf');
</script>

{#snippet ball(radius: number, x = 50, y = 50)}
	<circle cx={x} cy={y} r={radius * 1.5} fill={ink} opacity="0.18" />
	<circle cx={x} cy={y} r={radius * 1.22} fill={ink} opacity="0.3" />
	<circle cx={x} cy={y} r={radius} fill={ink} />
{/snippet}

{#snippet rays(from: number, to: number, count: number)}
	{#each { length: count }, i (i)}
		<path
			d="M50 {50 - from}V{50 - to}"
			stroke={ink}
			stroke-width="2.5"
			stroke-linecap="round"
			transform="rotate({(i * 360) / count} 50 50)"
		/>
	{/each}
{/snippet}

{#snippet spots()}
	<g fill={sky} opacity="0.45">
		<ellipse cx="42" cy="44" rx="4" ry="2.5" />
		<ellipse cx="57" cy="54" rx="3" ry="2" />
		<ellipse cx="46" cy="60" rx="2.5" ry="1.5" />
	</g>
{/snippet}

{#snippet jets(width: number)}
	<path
		d="M{50 - width} 0h{width * 2}L52 50 {50 + width} 100h-{width * 2}L48 50z"
		fill="#a9d2ff"
		opacity="0.75"
		transform="rotate(18 50 50)"
	/>
{/snippet}

{#snippet hole(radius: number)}
	<ellipse
		cx="50"
		cy="50"
		rx={radius * 2.4}
		ry={radius * 0.75}
		fill="none"
		stroke={ink}
		stroke-width="5"
	/>
	<circle cx="50" cy="50" r={radius * 1.25} fill={ink} />
	<circle cx="50" cy="50" r={radius} fill="#05060c" />
	<path
		d="M{50 - radius * 2.4} 50a{radius * 2.4} {radius * 0.75} 0 0 0 {radius * 4.8} 0"
		fill="none"
		stroke={ink}
		stroke-width="5"
	/>
{/snippet}

{#snippet landingField()}
	<ellipse cx="50" cy="78" rx="49" ry="17" fill="#36dbe0" />
	<ellipse cx="50" cy="76" rx="49" ry="17" fill={ink} />
	<ellipse cx="50" cy="76" rx="46" ry="15" fill="#33363f" />
	<g fill="none" stroke={ink} stroke-width="1.2">
		<ellipse cx="50" cy="76" rx="42" ry="13" stroke="#e0a83c" />
		<ellipse cx="50" cy="85" rx="9" ry="2.6" />
		<ellipse cx="76" cy="81" rx="7" ry="2.2" />
		<ellipse cx="24" cy="81" rx="7" ry="2.2" />
	</g>
	<path d="M25 78V60q0-6 6-6h40q6 0 6 6v18z" fill="#c9ced8" />
	<path d="M25 63h52v7H25z" fill="#ffc45e" />
	<path d="M32 63v7M39 63v7M46 63v7M56 63v7M63 63v7M70 63v7" stroke="#c9ced8" stroke-width="1.6" />
	<path d="M25 71.5h52V75H25zM29 54q1-4 5-4h34q4 0 5 4z" fill="#d8323a" />
	<path d="M23 59h56v2.5H23z" fill="#ff5b9a" />
	<path d="M46.5 64h9v14h-9z" fill={ink} />
	<path d="M48 65.5h6V78h-6z" fill="#ffc45e" />
	<path d="M31 41a10 8.5 0 0 1 20 0zM31.5 46.5h19q0 4-4 4h-11q-4 0-4-4z" fill="#e59a3c" />
	<path d="M30 41h22l-2 3H32z" fill="#6fbf3f" />
	<path d="M31 43.5h20v3H31z" fill="#6b3417" />
	<path d="M56 38h14l-2 10q-.5 2-3 2h-4q-2.5 0-3-2z" fill={ink} />
	<path d="M69.5 40.5q5-.5 4 3.5t-5 3" fill="none" stroke={ink} stroke-width="1.8" />
	<path
		d="M60 35q-2-3 0-5.5t0-5.5M66 35q-2-3 0-5.5t0-5.5"
		fill="none"
		stroke="#36dbe0"
		stroke-width="1.8"
		stroke-linecap="round"
	/>
	<path d="M13 40h2.5v32H13z" fill="#c9ced8" />
	<path d="M5 17h18v25H5z" fill="#e0a83c" />
	<path d="M6.5 18.5h15v22h-15z" fill="#a51f2b" />
	<path d="M10 27h8l-1.5 9.5h-5zM11 38h6" fill="none" stroke="#36dbe0" stroke-width="1.5" />
	<path d="M9.5 26q0-4 4.5-4t4.5 4z" fill={ink} />
	<circle cx="13" cy="21.5" r="1.5" fill="#ff5b9a" />
	<path
		d="M14 6v10M9 11h10M10.5 7.5l7 7M17.5 7.5l-7 7M15 22l2-3"
		stroke="#ffc45e"
		stroke-width="1.3"
	/>
{/snippet}

<svg viewBox="0 0 120 150" class={['shrink-0', extra]} aria-hidden="true">
	{#if held}
		<mask id="{uid}-edge">
			<rect width="120" height="150" fill="white" />
			{#each HOLES as [x, y] (`${x} ${y}`)}
				<circle cx={x} cy={y} r="3" />
			{/each}
		</mask>
		<clipPath id="{uid}-picture"><rect width="100" height="100" /></clipPath>
		<g mask="url(#{uid}-edge)">
			<rect width="120" height="150" fill={paper} />
			<rect x="10" y="10" width="100" height="130" fill={sky} />
			<svg x="10" y="14" width="100" height="100" viewBox="0 0 100 100">
				<g clip-path="url(#{uid}-picture)">
					{#each SPECKS as [x, y] (x)}
						<circle cx={x} cy={y} r="1" fill="white" opacity="0.7" />
					{/each}
					{#if diner}
						{@render landingField()}
					{:else if station}
						<circle cx="78" cy="84" r="44" fill="white" opacity="0.12" />
						<path
							d={STATIONS[station.stationClass] ?? STATIONS.ring}
							fill={ink}
							fill-rule={['ring', 'mine'].includes(station.stationClass) ? 'evenodd' : 'nonzero'}
							transform={station.stationClass === 'hulk'
								? `rotate(${place * 70} 50 50)`
								: undefined}
						/>
					{:else if star === 'yellow'}
						{@render ball(20)}
						{@render rays(33, 42, 12)}
					{:else if star === 'orange'}
						{@render ball(20)}
						{@render rays(33, 39, 8)}
					{:else if star === 'red'}
						{@render ball(20)}
						{@render spots()}
					{:else if star === 'blue'}
						{@render ball(20)}
						{@render rays(32, 46, 16)}
					{:else if star === 'red-dwarf'}
						{@render ball(11)}
						<path d="M60 42q10-10 14 0t-10 8" fill="none" stroke={ink} stroke-width="2.5" />
					{:else if star === 'white-dwarf'}
						{@render ball(6)}
						{@render rays(13, 26, 4)}
					{:else if star === 'red-giant'}
						{@render ball(36)}
						{@render spots()}
					{:else if star === 'blue-giant'}
						{@render ball(36)}
						{@render rays(46, 60, 20)}
					{:else if star === 'double'}
						{@render ball(17, 33, 42)}
						{@render ball(11, 71, 64)}
					{:else if star === 'feeding'}
						{@render ball(22, 34, 46)}
						<path d="M52 34q26-4 27 22a7 7 0 1 1-7-6q-4-8-18-2z" fill={ink} opacity="0.7" />
						<circle cx="73" cy="57" r="4" fill="white" />
					{:else if star === 'flattened'}
						<g transform="rotate(-14 50 50) translate(0 17.5) scale(1 0.65)">
							{@render ball(28)}
						</g>
					{:else if star === 'young' || star === 'dusty'}
						{@render ball(star === 'young' ? 17 : 9)}
						<g fill="none" stroke={ink} transform="rotate(-16 50 50)">
							{#each star === 'young' ? [30, 37, 44] : [24, 34, 46] as reach (reach)}
								<ellipse
									cx="50"
									cy="50"
									rx={reach}
									ry={reach * 0.28}
									stroke-width={star === 'young' ? 5 : 2.5}
									opacity="0.6"
								/>
							{/each}
						</g>
					{:else if star === 'nova'}
						{@render rays(16, 48, 24)}
						<circle
							cx="50"
							cy="50"
							r="38"
							fill="none"
							stroke={ink}
							stroke-width="2"
							opacity="0.6"
						/>
						{@render ball(13)}
					{:else if star === 'dimming'}
						{@render ball(24)}
						<path d="M14 60q20-16 38-6t36-8v14q-18 14-36 6t-38 8z" fill={sky} opacity="0.85" />
					{:else if star === 'neutron-star'}
						{@render jets(7)}
						{@render ball(7)}
					{:else if star === 'black-hole'}
						{@render hole(17)}
					{:else if star === 'microquasar'}
						{@render jets(4)}
						{@render hole(10)}
						<circle cx="86" cy="26" r="9" fill="#ff8a4a" />
					{:else if star === 'planetary-nebula'}
						<ellipse cx="50" cy="50" rx="40" ry="31" fill={ink} opacity="0.25" />
						<ellipse
							cx="50"
							cy="50"
							rx="33"
							ry="24"
							fill="none"
							stroke="#ff8f70"
							stroke-width="6"
						/>
						<ellipse cx="50" cy="50" rx="24" ry="16" fill="none" stroke={ink} stroke-width="6" />
						<circle cx="50" cy="50" r="3" fill="white" />
					{:else if star === 'lobed-nebula'}
						<g fill={ink} transform="rotate(35 50 50)">
							<circle cx="50" cy="26" r="23" opacity="0.55" />
							<circle cx="50" cy="74" r="23" opacity="0.55" />
							<circle cx="50" cy="28" r="15" opacity="0.6" />
							<circle cx="50" cy="72" r="15" opacity="0.6" />
							<ellipse cx="50" cy="50" rx="30" ry="4" opacity="0.7" />
						</g>
						<circle cx="50" cy="50" r="4" fill="white" />
					{:else if star === 'pinwheel'}
						<path d={PINWHEEL} fill="none" stroke={ink} stroke-width="6" stroke-linecap="round" />
						<circle cx="48" cy="50" r="3" fill="white" />
						<circle cx="54" cy="51" r="2.5" fill="white" />
					{:else if star === 'remnant'}
						<circle cx="50" cy="50" r="38" fill={ink} opacity="0.15" />
						<g fill="none" stroke-width="3">
							<circle cx="50" cy="50" r="38" stroke={ink} stroke-dasharray="26 5 12 4" />
							<circle cx="51" cy="49" r="31" stroke="#6fd0d6" stroke-dasharray="14 7 30 5" />
							<circle
								cx="49"
								cy="51"
								r="23"
								stroke={ink}
								stroke-dasharray="9 8 18 6"
								opacity="0.7"
							/>
						</g>
						<circle cx="50" cy="50" r="2" fill="white" />
					{/if}
				</g>
			</svg>
			<path d="M10 116h100" stroke={paper} stroke-width="2" />
			<text x="16" y="133" fill={paper} font-size="15" font-weight="700">ORB</text>
			<text x="104" y="133" fill={paper} font-size="15" font-weight="700" text-anchor="end">
				{station ? `${station.jumps} J` : '★'}
			</text>
			<g fill="none" stroke="#11131a" stroke-width="2" opacity="0.55">
				<circle cx="96" cy="28" r="19" />
				<circle cx="96" cy="28" r="13" />
				<path
					d="M2 18q9-6 18 0t18 0 18 0 20 0M2 28q9-6 18 0t18 0 18 0 20 0M2 38q9-6 18 0t18 0 18 0 20 0"
				/>
			</g>
		</g>
	{:else}
		<rect
			x="3"
			y="3"
			width="114"
			height="144"
			fill="black"
			fill-opacity="0.25"
			stroke="var(--orb-border)"
			stroke-width="2"
			stroke-dasharray="6 5"
		/>
	{/if}
</svg>
