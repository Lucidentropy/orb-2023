<script lang="ts">
	import { SYSTEMS } from '$lib/data/orbitalVelocity/systems';
	import type { StarSystem } from '$lib/types/orbitalVelocity';
	import { toHex } from './colors';
	import { skyTint } from './hyperspace';

	interface Props {
		/** Where the ship is. */
		current: StarSystem;
		/** The system it's set to jump to next. */
		course: StarSystem | null;
		/** IDs of the systems the player has been to. */
		explored: string[];
		oncourse: (system: StarSystem | null) => void;
		onjump: () => void;
		onclose: () => void;
	}

	let { current, course, explored, oncourse, onjump, onclose }: Props = $props();

	/** Screen pixels to a map unit at most, and the space kept around the systems. */
	const MAX_SCALE = 2.4;
	const PADDING = 90;

	let width = $state(0);
	let height = $state(0);
	let picked = $derived<StarSystem>(course ?? current);

	const xs = SYSTEMS.map(({ map }) => map.x);
	const ys = SYSTEMS.map(({ map }) => map.y);
	const [left, right] = [Math.min(...xs), Math.max(...xs)];
	const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
	/** Each pair once, though both ends list the link. */
	const links = SYSTEMS.flatMap((from, i) =>
		SYSTEMS.slice(i + 1)
			.filter(({ id }) => from.links.includes(id))
			.map((to) => ({ from, to }))
	);

	let scale = $derived(
		Math.min(
			MAX_SCALE,
			Math.max(0, width - PADDING * 2) / Math.max(1, right - left),
			Math.max(0, height - PADDING * 2) / Math.max(1, bottom - top)
		)
	);
	const place = ({ map }: StarSystem) => ({
		x: width / 2 + (map.x - (left + right) / 2) * scale,
		y: height / 2 + (map.y - (top + bottom) / 2) * scale
	});

	const isRoute = (a: StarSystem, b: StarSystem) =>
		(a === current && b === course) || (b === current && a === course);

	/** Systems next to this one become the course. Any other is only looked at. */
	function pick(system: StarSystem) {
		if (current.links.includes(system.id)) oncourse(system);
		else {
			oncourse(null);
			picked = system;
		}
	}
</script>

<div
	class="game-frame absolute! inset-2 z-20 m-auto max-h-176 max-w-5xl outline-none sm:inset-6"
	role="dialog"
	aria-label="Map"
	tabindex="-1"
	{@attach (node) => node.focus({ preventScroll: true })}
>
	<div class="px-5 pt-5">
		<div class="flex items-center justify-between">
			<h2 class="game-title">Map</h2>
			<button class="btn-secondary" onclick={onclose}>Close</button>
		</div>
		<div class="game-streak" aria-hidden="true"></div>
	</div>

	<div
		class="relative min-h-0 flex-1 overflow-hidden"
		bind:clientWidth={width}
		bind:clientHeight={height}
	>
		<svg class="absolute inset-0 h-full w-full" aria-hidden="true">
			<defs>
				{#each SYSTEMS as system (system.id)}
					<radialGradient id="sky-{system.id}">
						<stop offset="0" stop-color={toHex(skyTint(system))} stop-opacity="0.28" />
						<stop offset="1" stop-color={toHex(skyTint(system))} stop-opacity="0" />
					</radialGradient>
				{/each}
			</defs>
			{#each SYSTEMS as system (system.id)}
				{@const { x, y } = place(system)}
				<circle cx={x} cy={y} r={75 * scale} fill="url(#sky-{system.id})" />
			{/each}
			{#each links as { from, to } (from.id + to.id)}
				{@const [a, b] = [place(from), place(to)]}
				<line
					x1={a.x}
					y1={a.y}
					x2={b.x}
					y2={b.y}
					class={isRoute(from, to) ? 'stroke-emerald-400' : 'stroke-border-strong'}
					stroke-width={isRoute(from, to) ? 2.5 : 1.5}
				/>
			{/each}
		</svg>

		{#each SYSTEMS as system (system.id)}
			{@const { x, y } = place(system)}
			{@const known = explored.includes(system.id)}
			<button
				class="absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded border-0 bg-transparent p-0 shadow-none"
				style:left="{x}px"
				style:top="{y}px"
				aria-pressed={system === course}
				aria-label="{system.name}{system === current ? ', you are here' : ''}"
				onclick={() => pick(system)}
			>
				<span
					class={[
						'block h-3.5 w-3.5 rounded-full border-2',
						system === course ? 'border-emerald-400' : 'border-orb-highlight',
						known && (system === course ? 'bg-emerald-400' : 'bg-orb-highlight')
					]}
				></span>
				{#if system === current}
					<span class="absolute inset-1.5 rounded-full border border-white"></span>
				{/if}
				<span
					class={[
						'game-text absolute top-full left-1/2 -translate-x-1/2 text-base whitespace-nowrap uppercase',
						system === picked ? 'text-white' : 'text-orb-highlight'
					]}
				>
					{system.name}
				</span>
			</button>
		{/each}
	</div>

	<div
		class="flex flex-wrap items-end justify-between gap-3 border-t border-border-faint px-5 py-3"
		aria-live="polite"
	>
		<div>
			<p class="game-text m-0 text-lg text-white">
				{picked.name}
				<span class="text-orb-subtle">
					· {picked === current
						? 'You are here'
						: picked === course
							? '1 jump away'
							: 'No direct route from here'}
				</span>
			</p>
			<p class="m-0 text-orb-muted">
				{explored.includes(picked.id)
					? picked.objects.map(({ name }) => name).join(', ') || 'Empty space'
					: 'Not explored yet'}
			</p>
		</div>
		<div class="flex gap-2">
			{#if course}
				<button class="btn-secondary" onclick={() => oncourse(null)}>Clear course</button>
			{/if}
			<button class="btn-primary" disabled={!course} onclick={onjump}>Jump (J)</button>
		</div>
	</div>
</div>
