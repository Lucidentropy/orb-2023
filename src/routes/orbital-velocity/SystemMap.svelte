<script lang="ts">
	import GameWindow from './ui/GameWindow.svelte';
	import { untrack } from 'svelte';
	import { pathBetween, SYSTEMS } from '$lib/data/orbitalVelocity/systems';
	import type { StarSystem } from '$lib/types/orbitalVelocity';
	import { toHex } from '$lib/orbitalVelocity/colors';
	import { skyTint } from './hyperspace';

	interface Props {
		/** Where the ship is. */
		current: StarSystem;
		/** The systems it's set to jump to, one after another. */
		route: StarSystem[];
		/** IDs of the systems the player has been to. */
		explored: string[];
		/** IDs of the systems an area map has filled in. */
		charted: string[];
		onroute: (route: StarSystem[]) => void;
		onjump: () => void;
		/** Jumps straight to the end of the course, from anywhere. Only given on the dev server. */
		onskip?: () => void;
		onclose: () => void;
	}

	let { current, route, explored, charted, onroute, onjump, onskip, onclose }: Props = $props();

	/** Screen pixels to a map unit. It scrolls where the smallest doesn't fit. */
	const SCALES = { min: 0.9, max: 2.4 };
	/** Space kept around the systems, with room for their names. */
	const PADDING = { side: 75, top: 34, bottom: 62 };

	let width = $state(0);
	let height = $state(0);
	let picked = $derived<StarSystem>(route.at(-1) ?? current);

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

	/** Pairs of systems with a gateway between them. */
	const gates = SYSTEMS.flatMap((from, i) =>
		SYSTEMS.slice(i + 1)
			.filter(({ id }) => from.objects.some(({ gateway }) => gateway?.system === id))
			.map((to) => ({ from, to }))
	);

	const [across, down] = [Math.max(1, right - left), Math.max(1, bottom - top)];
	let scale = $derived(
		Math.max(
			SCALES.min,
			Math.min(
				SCALES.max,
				(width - PADDING.side * 2) / across,
				(height - PADDING.top - PADDING.bottom) / down
			)
		)
	);
	let wide = $derived(Math.max(width, across * scale + PADDING.side * 2));
	let tall = $derived(Math.max(height, down * scale + PADDING.top + PADDING.bottom));
	const place = ({ map }: StarSystem) => ({
		x: wide / 2 + (map.x - (left + right) / 2) * scale,
		y: (tall + PADDING.top - PADDING.bottom) / 2 + (map.y - (top + bottom) / 2) * scale
	});

	/** Scrolls to where the ship is, once the size is known. */
	function showCurrent(node: HTMLElement) {
		if (!width || !height) return;
		const { x, y } = untrack(() => place(current));
		node.scrollTo(x - width / 2, y - height / 2);
	}

	const isRoute = (a: StarSystem, b: StarSystem) =>
		route.some((to, i) => {
			const from = route[i - 1] ?? current;
			return (a === from && b === to) || (b === from && a === to);
		});

	/** Adds a system to the end of the route, with any others on the way. One that's already on it becomes the end, or comes off if it was. */
	function pick(system: StarSystem) {
		const at = route.indexOf(system);
		if (at >= 0) return onroute(route.slice(0, at === route.length - 1 ? at : at + 1));
		const path = system === current ? null : pathBetween(route.at(-1) ?? current, system);
		if (path) onroute([...route, ...path]);
		else picked = system;
	}

	function note(system: StarSystem): string {
		const jumps = route.indexOf(system) + 1;
		if (jumps) return `${jumps} ${jumps === 1 ? 'jump' : 'jumps'} away`;
		return system === current ? 'You are here' : 'No way there from here';
	}
</script>

<GameWindow title="Map" size="wide" tall flush class="max-h-176" {onclose}>
	<div
		class="game-well relative min-h-0 flex-1 overflow-auto border-x-0 outline-none"
		role="group"
		aria-label="Systems"
		tabindex="-1"
		{@attach (node) => node.focus({ preventScroll: true })}
		bind:clientWidth={width}
		bind:clientHeight={height}
		{@attach showCurrent}
	>
		<svg class="block" width={wide} height={tall} aria-hidden="true">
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
			{#each gates as { from, to } (from.id + to.id)}
				{@const [a, b] = [place(from), place(to)]}
				<line
					x1={a.x}
					y1={a.y}
					x2={b.x}
					y2={b.y}
					class="stroke-orb-highlight/60"
					stroke-width="1.5"
					stroke-dasharray="3 7"
				/>
			{/each}
			{#each links as { from, to } (from.id + to.id)}
				{@const [a, b] = [place(from), place(to)]}
				<line
					x1={a.x}
					y1={a.y}
					x2={b.x}
					y2={b.y}
					class={isRoute(from, to) ? 'stroke-(--game-course)' : 'stroke-border-strong'}
					stroke-width={isRoute(from, to) ? 2.5 : 1.5}
				/>
			{/each}
		</svg>

		{#each SYSTEMS as system (system.id)}
			{@const { x, y } = place(system)}
			{@const known = explored.includes(system.id)}
			<button
				class="absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center border-0 bg-transparent p-0 shadow-none"
				style:left="{x}px"
				style:top="{y}px"
				aria-pressed={route.includes(system)}
				aria-label="{system.name}{system === current ? ', you are here' : ''}"
				onclick={() => pick(system)}
			>
				<span
					class={[
						'block h-3.5 w-3.5 rounded-full border-2',
						route.includes(system) ? 'border-(--game-course)' : 'border-orb-highlight',
						known && (route.includes(system) ? 'bg-(--game-course)' : 'bg-orb-highlight'),
						!known &&
							charted.includes(system.id) &&
							(route.includes(system) ? 'bg-(--game-course)/35' : 'bg-orb-highlight/35')
					]}
				></span>
				{#if route.length > 1 && route.includes(system)}
					<span class="absolute -top-1 -right-0.5 text-sm text-(--game-course)" aria-hidden="true">
						{route.indexOf(system) + 1}
					</span>
				{/if}
				{#if system === current}
					<span class="absolute inset-1.5 rounded-full border border-white"></span>
				{/if}
				<span
					class={[
						'absolute top-full left-1/2 -translate-x-1/2 text-base tracking-wider whitespace-nowrap uppercase',
						system === picked ? 'text-white' : 'text-orb-highlight'
					]}
				>
					{system.name}
				</span>
			</button>
		{/each}
	</div>

	{#snippet status()}
		<p class="m-0 text-lg text-white">
			{picked.name}
			<span class="text-orb-subtle">
				· {note(picked)}
			</span>
		</p>
		<p class="m-0 text-orb-muted">
			{#if !explored.includes(picked.id) && charted.includes(picked.id)}
				Not visited yet. Your area map shows:
			{/if}
			{explored.includes(picked.id) || charted.includes(picked.id)
				? picked.objects.map(({ name }) => name).join(', ') || 'Empty space'
				: 'Not explored yet'}
		</p>
		<p class="m-0 text-orb-subtle">
			Pick more systems to add jumps, or the last one again to take it off. Dotted lines are
			gateways, which you fly into instead.
		</p>
	{/snippet}
	{#snippet actions()}
		{#if route.length}
			<button class="game-btn-secondary" onclick={() => onroute([])}>Clear course</button>
		{/if}
		{#if onskip}
			<button class="game-btn-secondary" disabled={!route.length} onclick={onskip}
				>Jump to the end</button
			>
		{/if}
		<button class="game-btn-primary" disabled={!route.length} onclick={onjump}>
			Jump <kbd class="game-key">J</kbd>
		</button>
	{/snippet}
</GameWindow>
