<script lang="ts">
	import { onMount } from 'svelte';
	import {
		canPick,
		DISSONANT,
		DISSONANT_PLACES,
		LIVABLE,
		sectorOf,
		visibilityOf
	} from '$lib/data/orbitalVelocity/dissonant';
	import { findSystem, lanesOf } from '$lib/data/orbitalVelocity/systems';
	import { hashText } from '$lib/orbitalVelocity/random';
	import type { StarSystem } from '$lib/types/orbitalVelocity';
	import CourseName from './CourseName.svelte';
	import { sectorColor } from './dissonance';
	import { isCalm } from './graphics';
	import Key from './ui/Key.svelte';
	import GameWindow from './ui/GameWindow.svelte';

	interface Props {
		current: StarSystem;
		course: StarSystem | null;
		/** Explorers' ships see farther, and make out more. */
		explorer: boolean;
		oncourse: (to: StarSystem | null) => void;
		onjump: () => void;
		onclose: () => void;
	}

	let { current, course, explorer, oncourse, onjump, onclose }: Props = $props();

	interface Spot {
		id: string;
		name: string;
		x: number;
		y: number;
		jumps: number;
		from: Spot | null;
		look: 'dissonant' | 'normal' | 'lit' | 'wormhole';
		/** Circled, as there's a wormhole in it. */
		ringed: boolean;
	}

	/** How far off the wormhole is drawn, in map units. Where it leads doesn't show. */
	const WORMHOLE_AWAY = 230;
	const LEAST_REACH = 300;

	const placeOf = (id: string) => DISSONANT_PLACES.get(id) ?? findSystem(id)!;

	let spots = $derived.by(() => {
		const { map, name, id } = current;
		const middle: Spot = {
			id,
			name,
			x: 0,
			y: 0,
			jumps: 0,
			from: null,
			look: 'dissonant',
			ringed: false
		};
		const found = [middle];
		const sight = explorer ? DISSONANT.sight.explorer : DISSONANT.sight.usual;
		for (const from of found) {
			const here = DISSONANT_PLACES.get(from.id);
			if (from.jumps >= sight || !here) continue;
			for (const next of from.jumps ? here.lanes : lanesOf(current)) {
				if (found.some((one) => one.id === next)) continue;
				const place = placeOf(next);
				const hidden = DISSONANT_PLACES.get(next);
				found.push({
					id: next,
					name: place.name,
					x: place.map.x - map.x,
					y: place.map.y - map.y,
					jumps: from.jumps + 1,
					from,
					look: !hidden ? 'normal' : explorer && next === LIVABLE ? 'lit' : 'dissonant',
					ringed: explorer && !!hidden?.wormhole
				});
			}
		}
		if (DISSONANT_PLACES.get(id)?.wormhole) {
			const way = hashText(`way:${id}`);
			found.push({
				id: 'wormhole',
				name: 'Wormhole',
				x: Math.cos(way) * WORMHOLE_AWAY,
				y: Math.sin(way) * WORMHOLE_AWAY,
				jumps: 1,
				from: middle,
				look: 'wormhole',
				ringed: false
			});
		}
		return found;
	});

	let width = $state(0);
	let height = $state(0);
	let now = $state(Date.now());
	const calm = isCalm();

	onMount(() => {
		const timer = setInterval(() => (now = Date.now()), calm ? 250 : 50);
		return () => clearInterval(timer);
	});

	let zoom = $derived(
		Math.min(
			...spots.map(({ x, y }) =>
				Math.min(
					(width / 2 - 70) / Math.max(LEAST_REACH, Math.abs(x)),
					(height / 2 - 50) / Math.max(LEAST_REACH, Math.abs(y))
				)
			)
		)
	);
	const at = ({ x, y }: { x: number; y: number }) => ({
		x: width / 2 + x * zoom,
		y: height / 2 + y * zoom
	});

	/** One that's two jumps away hangs from the one in between, and never shows without it. */
	function shownOf(spot: Spot): number {
		if (!spot.from || spot.look === 'wormhole') return 1;
		const own = visibilityOf(spot.id, current.id, now, calm);
		return spot.jumps > 1 ? Math.min(own, shownOf(spot.from)) : own;
	}

	const reachable = ({ jumps, look, id }: Spot) =>
		jumps === 1 && look !== 'wormhole' && canPick(id, current.id, now, calm);

	const nameOf = ({ look, name }: Spot) => (look === 'lit' ? 'Faint light' : name);

	function pick(spot: Spot) {
		if (reachable(spot)) oncourse(findSystem(spot.id));
	}

	let sector = $derived(sectorOf(current.id));
	let tint = $derived(sector?.color.join(' ') ?? '0 0 0');
</script>

<GameWindow title="Map" size="full" flush {onclose}>
	<div
		class="map-inside game-well relative min-h-0 flex-1 overflow-hidden border-x-0 outline-none select-none"
		role="group"
		aria-label="Map of what’s around {current.name}"
		tabindex="-1"
		style:--sector={tint}
		{@attach (node) => node.focus({ preventScroll: true })}
		bind:clientWidth={width}
		bind:clientHeight={height}
	>
		{#if width && height}
			<svg class="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
				{#each spots.filter(({ from }) => from) as spot (spot.id)}
					{@const [a, b] = [at(spot.from!), at(spot)]}
					<line
						class={['lane', spot.look, course?.id === spot.id && 'course']}
						x1={a.x}
						y1={a.y}
						x2={b.x}
						y2={b.y}
						opacity={shownOf(spot) * (spot.jumps > 1 ? 0.55 : 0.95)}
					/>
				{/each}
			</svg>
			{#each spots as spot (spot.id)}
				{@const { x, y } = at(spot)}
				<button
					class="absolute flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center border-0 bg-transparent p-0 shadow-none"
					style:left="{x}px"
					style:top="{y}px"
					style:opacity={shownOf(spot)}
					disabled={!reachable(spot)}
					aria-pressed={course?.id === spot.id}
					aria-label="{nameOf(spot)}{spot === spots[0] ? ', you are here' : ''}{spot.ringed
						? ', has a wormhole'
						: ''}"
					onclick={() => pick(spot)}
				>
					<span class={['dot', spot.look, spot.jumps > 1 && 'far']}></span>
					{#if spot === spots[0]}
						<span class="absolute h-8 w-8 rounded-full border border-white/80"></span>
					{:else if spot.ringed}
						<span class="ring absolute h-6 w-6 rounded-full"></span>
					{/if}
					<span
						class={[
							'name absolute bottom-full left-1/2 -translate-x-1/2 whitespace-nowrap',
							spot.look,
							spot.jumps > 1 ? 'text-sm' : 'text-lg'
						]}>{nameOf(spot)}</span
					>
				</button>
			{/each}
		{/if}
		<div class="map-place absolute top-2 left-2 px-3 py-2">
			<p class="m-0 text-xl leading-tight text-white">{current.name}</p>
			{#if sector}
				<p class="m-0" style:color={sectorColor(sector)}>{sector.name}</p>
			{/if}
		</div>
	</div>

	{#snippet status()}
		<p class="m-0 text-lg text-white">
			{#if course}
				Course to <CourseName system={course} from={current.id} {now} />
				<span class="text-orb-muted">
					· {canPick(course.id, current.id, now, calm) ? '1 jump' : 'No lock on destination'}
				</span>
			{:else}
				<span class="text-orb-muted">No course set</span>
			{/if}
		</p>
	{/snippet}
	{#snippet actions()}
		{#if course}
			<button class="game-btn-secondary" onclick={() => oncourse(null)}>Clear course</button>
		{/if}
		<button
			class="game-btn-primary"
			disabled={!course || !canPick(course.id, current.id, now, calm)}
			onclick={onjump}
		>
			Jump <Key action="jump" />
		</button>
	{/snippet}
</GameWindow>

<style>
	.map-inside {
		background:
			radial-gradient(circle at 25% 30%, rgb(var(--sector) / 0.16), transparent 55%),
			radial-gradient(circle at 78% 70%, rgb(var(--sector) / 0.1), transparent 50%),
			radial-gradient(circle at 60% 20%, rgb(48 18 92 / 0.4), transparent 60%), #04020a;
	}

	.map-place {
		background: rgb(2 7 14 / 0.8);
	}

	.lane {
		stroke: #6d42b5;
		stroke-width: 2;
	}

	.lane.normal {
		stroke: #66ccff;
	}

	.lane.wormhole {
		stroke: #e07bff;
		stroke-dasharray: 0.5 7;
		stroke-linecap: round;
	}

	.lane.course {
		stroke: var(--game-course);
	}

	.dot {
		--color: #6233ad;
		width: 15px;
		height: 15px;
		border-radius: 50%;
		background: var(--color);
		box-shadow: 0 0 6px var(--color);
	}

	.dot.far {
		width: 10px;
		height: 10px;
	}

	.dot.normal {
		--color: #cfe2f0;
	}

	.dot.lit {
		--color: #7dffb2;
		box-shadow: 0 0 16px var(--color);
	}

	.dot.wormhole {
		--color: #e07bff;
	}

	.ring {
		border: 1.5px solid #e07bff;
	}

	.name {
		color: #ab8fe0;
		text-shadow:
			0 0 4px black,
			0 0 4px black;
	}

	.name.normal {
		color: white;
	}

	.name.lit {
		color: #c8ffde;
	}
</style>
