<script lang="ts">
	import { untrack } from 'svelte';
	import type { CodexEntry } from '$lib/data/orbitalVelocity/codex';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { REGIONS } from '$lib/data/orbitalVelocity/regions';
	import { findSystem, STARTING_SYSTEM, SYSTEMS } from '$lib/data/orbitalVelocity/systems';
	import { charted, type SystemEdit } from '$lib/data/orbitalVelocity/systems/galaxy';
	import {
		ASTEROID_AMOUNTS,
		SYSTEM_LAYOUT,
		type AddedSystem,
		type SystemLayout
	} from '$lib/data/orbitalVelocity/systems/layout';
	import { toHex } from '$lib/orbitalVelocity/colors';
	import type { StarSystem } from '$lib/types/orbitalVelocity';
	import LightEditor from './LightEditor.svelte';
	import TrafficEditor from './TrafficEditor.svelte';
	import PrevNext from './ui/PrevNext.svelte';

	/** Map units kept around the systems, with room for their names. */
	const PADDING = 45;
	/** Above this many map units across, only the picked system and those it links to are named. */
	const NAMES_FROM = 1800;
	/** How many systems it isn't linked to are listed with a system, the nearest first. */
	const NEARBY = 14;

	interface Props {
		/** Shows every system. */
		admin: boolean;
		/** Shows the controls for changing the map, which write the game's source files. */
		local: boolean;
		current: StarSystem;
		/** IDs of the systems the player has been to. Only those show for everyone else. */
		explored: string[];
		/** The system to show first. */
		start?: string;
		entries: CodexEntry[];
		onrelease: () => void;
	}

	let { admin, local, current, explored, start, entries, onrelease }: Props = $props();

	let editing = $state(false);
	const editor = $derived(local && editing);

	type Node = Required<Pick<SystemEdit, 'name' | 'map' | 'links'>> &
		Pick<SystemEdit, 'region' | 'faction' | 'reference' | 'rocks'> & { id: string };

	const nodeOf = ({ id, name, map, links, faction, reference }: StarSystem): Node => {
		const recipe = SYSTEM_LAYOUT.added.find((one) => one.id === id);
		const region = (charted(id) ?? recipe)?.region;
		const rocks = charted(id)?.rocks;
		return { id, name, map: { ...map }, links: [...links], region, faction, reference, rocks };
	};
	let nodes = $state(SYSTEMS.map(nodeOf));
	let recipes = $state<Record<string, AddedSystem>>(
		Object.fromEntries(SYSTEM_LAYOUT.added.map((recipe) => [recipe.id, structuredClone(recipe)]))
	);
	let removed = $state([...SYSTEM_LAYOUT.removed]);
	type Snapshot = { nodes: Node[]; recipes: Record<string, AddedSystem>; removed: string[] };
	const snapshot = (): Snapshot => $state.snapshot({ nodes, recipes, removed }) as Snapshot;
	/** The map as it was saved, to go back to. */
	let baseline = $state.raw(untrack(snapshot));
	/** Earlier versions of the map, for Undo, newest last. */
	let history = $state.raw<Snapshot[]>([]);
	const changed = $derived(
		JSON.stringify({ nodes, recipes, removed }) !== JSON.stringify(baseline)
	);
	let saving = $state(false);
	let problem = $state('');

	let picked = $state(untrack(() => start ?? current.id));
	let dragging = $state<string | null>(null);
	let svg = $state<SVGSVGElement>();

	const shown = $derived(
		admin || local ? nodes : nodes.filter(({ id }) => id === current.id || explored.includes(id))
	);
	const index = $derived(
		Math.max(
			0,
			shown.findIndex(({ id }) => id === picked)
		)
	);
	const node = $derived(shown[index]);
	const entry = $derived(entries.find(({ id }) => id === node?.id));
	const byId = $derived(new Map(nodes.map((one) => [one.id, one])));
	/** The systems it's linked to, then the nearest others. */
	const neighbors = $derived.by(() => {
		if (!node) return [];
		const far = ({ map }: Node) => Math.hypot(map.x - node.map.x, map.y - node.map.y);
		const others = nodes.filter(({ id }) => id !== node.id).sort((a, b) => far(a) - far(b));
		const linked = others.filter(({ id }) => node.links.includes(id));
		return [...linked, ...others.filter((one) => !linked.includes(one)).slice(0, NEARBY)];
	});
	const colorOf = ({ region }: Node) => {
		const known = REGIONS.find(({ id }) => id === region);
		return known && toHex(known.color);
	};
	/** Where the names of a system's planets and stations come from. */
	const sources = $derived(
		(charted(node?.id ?? '')?.worlds ?? []).flatMap(({ name, reference }) =>
			reference ? [{ name, reference }] : []
		)
	);
	/** Each pair once, though both ends list the link. */
	const lines = $derived(
		shown.flatMap((from, i) =>
			shown.slice(i + 1).flatMap((to) => (from.links.includes(to.id) ? [{ from, to }] : []))
		)
	);

	/** The part of the map that's in view, all of it to begin with. */
	let frame = $state(untrack(fitted));
	let panning: { x: number; y: number; from: typeof frame; perPixel: number } | null = null;

	function fitted() {
		if (!shown.length) return { x: -100, y: -100, w: 200, h: 200 };
		const xs = shown.map(({ map }) => map.x);
		const ys = shown.map(({ map }) => map.y);
		const [x, y] = [Math.min(...xs) - PADDING, Math.min(...ys) - PADDING];
		return { x, y, w: Math.max(...xs) + PADDING - x, h: Math.max(...ys) + PADDING - y };
	}

	/** Zooms by `by` (over 1 is out) around a point on the map, the middle if not given. */
	function zoom(by: number, at = { x: frame.x + frame.w / 2, y: frame.y + frame.h / 2 }) {
		frame = {
			x: at.x - (at.x - frame.x) * by,
			y: at.y - (at.y - frame.y) * by,
			w: frame.w * by,
			h: frame.h * by
		};
	}

	/** The wheel zooms around the pointer. Attached by hand, as the page mustn't scroll too. */
	function wheelZoom(element: SVGSVGElement) {
		const wheel = (event: WheelEvent) => {
			event.preventDefault();
			const at = toMap(event, false);
			if (at) zoom(Math.exp(Math.max(-100, Math.min(100, event.deltaY)) * 0.002), at);
		};
		element.addEventListener('wheel', wheel, { passive: false });
		return () => element.removeEventListener('wheel', wheel);
	}

	function startPan(event: PointerEvent) {
		if (event.target !== svg && !(event.target instanceof SVGLineElement)) return;
		const scale = svg?.getScreenCTM()?.a;
		if (!scale) return;
		panning = { x: event.clientX, y: event.clientY, from: frame, perPixel: 1 / scale };
		svg?.setPointerCapture(event.pointerId);
	}

	function remember() {
		history = [...history.slice(-49), snapshot()];
	}

	function restore(to: Snapshot) {
		const copy = structuredClone(to);
		nodes = copy.nodes;
		recipes = copy.recipes;
		removed = copy.removed;
		if (!byId.has(picked)) pick(current.id);
	}

	function undo() {
		const last = history.at(-1);
		if (!last) return;
		history = history.slice(0, -1);
		restore(last);
	}

	function discard() {
		remember();
		restore(baseline);
	}
	/** Keeps names and dots the same size on screen at any zoom. */
	const unit = $derived(Math.max(frame.w, frame.h) / 500);

	function pick(id: string) {
		picked = id;
		problem = '';
	}

	function toMap(event: MouseEvent, round = true): { x: number; y: number } | null {
		const matrix = svg?.getScreenCTM()?.inverse();
		if (!matrix) return null;
		const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix);
		return round ? { x: Math.round(at.x), y: Math.round(at.y) } : { x: at.x, y: at.y };
	}

	function press(event: PointerEvent, id: string) {
		event.stopPropagation();
		if (editor && event.shiftKey && picked !== id) {
			toggleLink(picked, id);
			return;
		}
		pick(id);
		if (!editor) return;
		remember();
		dragging = id;
		svg?.setPointerCapture(event.pointerId);
	}

	function move(event: PointerEvent) {
		if (panning) {
			const { x, y, from, perPixel } = panning;
			frame = {
				...from,
				x: from.x - (event.clientX - x) * perPixel,
				y: from.y - (event.clientY - y) * perPixel
			};
			return;
		}
		const one = dragging && byId.get(dragging);
		const at = one && toMap(event);
		if (!one || !at) return;
		one.map = at;
	}

	function toggleLink(a: string, b: string) {
		const [from, to] = [byId.get(a), byId.get(b)];
		if (!from || !to) return;
		remember();
		const linked = from.links.includes(b);
		from.links = linked ? from.links.filter((id) => id !== b) : [...from.links, b];
		to.links = linked ? to.links.filter((id) => id !== a) : [...to.links, a];
	}

	function add() {
		remember();
		let count = 1;
		while (byId.has(`new-system-${count}`)) count++;
		const id = `new-system-${count}`;
		const map = { x: Math.round(frame.x + frame.w / 2), y: Math.round(frame.y + frame.h / 2) };
		const links = node ? [node.id] : [];
		if (node) node.links = [...node.links, id];
		nodes.push({ id, name: `New system ${count}`, map, links: [...links], region: node?.region });
		recipes[id] = {
			id,
			name: `New system ${count}`,
			map,
			links,
			seed: Math.floor(Math.random() * 1000),
			planets: [1, 3],
			stations: [1, 2],
			asteroids: 'some'
		};
		pick(id);
	}

	function remove(id: string) {
		remember();
		nodes = nodes.filter((one) => one.id !== id);
		for (const one of nodes) one.links = one.links.filter((link) => link !== id);
		if (recipes[id]) delete recipes[id];
		else removed.push(id);
		pick(current.id);
	}

	const textOf = ({ links, reference, ...node }: Node) =>
		JSON.stringify([
			...[node.id, node.name, node.map.x, node.map.y, node.region, node.faction, node.rocks],
			[...links].sort(),
			reference || undefined
		]);

	/** What changed from the systems as they're defined in code, kept alongside the earlier changes. */
	function layout(): SystemLayout {
		const edits = { ...SYSTEM_LAYOUT.edits };
		for (const id of removed) delete edits[id];
		for (const { id, ...edit } of nodes) {
			if (recipes[id]) continue;
			const was = findSystem(id);
			const same = was && textOf(nodeOf(was)) === textOf({ id, ...edit });
			if (!same) edits[id] = { ...edit, reference: edit.reference?.trim() || undefined };
		}
		const added = Object.values(recipes).map((recipe) => {
			const { name, map, links, region, faction, reference } = byId.get(recipe.id)!;
			return {
				...recipe,
				...{ name, map, links, region, faction },
				reference: reference?.trim() || undefined
			};
		});
		return { edits, added, removed };
	}

	async function save() {
		saving = true;
		problem = '';
		try {
			const res = await fetch('/api/orbital-velocity/map', {
				method: 'PUT',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(layout()),
				signal: AbortSignal.timeout(10000)
			});
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			baseline = snapshot();
			history = [];
		} catch (err) {
			problem = `Couldn't save: ${err instanceof Error ? err.message : err}`;
		} finally {
			saving = false;
		}
	}
</script>

<div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_24rem]">
	<div class="flex min-w-0 flex-col gap-2">
		<div class="flex flex-wrap items-center justify-between gap-2">
			{#if shown.length}
				<PrevNext {index} count={shown.length} noun="system" onpick={(at) => pick(shown[at].id)} />
			{/if}
			{#if local}
				<div class="game-tone-admin flex flex-wrap items-center gap-2">
					<button
						class="game-btn-secondary"
						aria-pressed={editing}
						onclick={() => (editing = !editing)}>Edit</button
					>
					{#if editor}
						<button class="game-btn-secondary" onclick={add}>Add system</button>
						<button class="game-btn-secondary" disabled={!history.length} onclick={undo}
							>Undo</button
						>
					{/if}
					{#if editor || changed}
						<button class="game-btn-secondary" disabled={!changed} onclick={discard}
							>Discard changes</button
						>
						<button class="game-btn-primary" disabled={saving || !changed} onclick={save}
							>Save map</button
						>
						<span class="text-orb-muted" role="status"
							>{problem || (changed ? 'Not saved' : 'Saved')}</span
						>
					{/if}
				</div>
			{/if}
		</div>
		<svg
			bind:this={svg}
			class={['game-well block h-128 w-full', editor && 'touch-none']}
			viewBox="{frame.x} {frame.y} {frame.w} {frame.h}"
			role="application"
			aria-label="Map of the systems"
			onpointermove={move}
			onpointerdown={startPan}
			onpointerup={() => (dragging = panning = null)}
			onpointercancel={() => (dragging = panning = null)}
			{@attach wheelZoom}
		>
			{#each lines as { from, to } (`${from.id}-${to.id}`)}
				<line
					x1={from.map.x}
					y1={from.map.y}
					x2={to.map.x}
					y2={to.map.y}
					class="stroke-orb-muted"
					stroke-width={unit * 1.2}
				/>
			{/each}
			{#each shown as one (one.id)}
				<g
					class={editor ? 'cursor-grab' : 'cursor-pointer'}
					role="button"
					tabindex="-1"
					aria-label={one.name}
					onpointerdown={(event) => press(event, one.id)}
				>
					<circle
						cx={one.map.x}
						cy={one.map.y}
						r={unit * (one.id === picked ? 7 : 5)}
						class={one.id === picked ? 'fill-white' : 'fill-orb-highlight'}
						style:fill={one.id === picked ? null : colorOf(one)}
					/>
					{#if one.id === current.id}
						<circle
							cx={one.map.x}
							cy={one.map.y}
							r={unit * 11}
							class="fill-none stroke-white"
							stroke-width={unit}
						/>
					{/if}
					{#if frame.w < NAMES_FROM || one.id === picked || node?.links.includes(one.id)}
						<text
							x={one.map.x}
							y={one.map.y + unit * 22}
							text-anchor="middle"
							font-size={unit * 13}
							class={one.id === picked ? 'fill-white' : 'fill-orb-highlight'}>{one.name}</text
						>
					{/if}
				</g>
			{/each}
		</svg>
		<div class="flex flex-wrap items-center gap-2">
			<button
				class="game-btn-secondary game-btn-icon"
				aria-label="Zoom in"
				onclick={() => zoom(0.8)}>+</button
			>
			<button
				class="game-btn-secondary game-btn-icon"
				aria-label="Zoom out"
				onclick={() => zoom(1.25)}>−</button
			>
			<button class="game-btn-secondary" onclick={() => (frame = fitted())}>Show all</button>
			<span class="text-orb-muted"
				>Scroll to zoom, drag the space between systems to move around.</span
			>
		</div>
		<p class="m-0 text-orb-muted">
			{#if editor}
				Drag a system to move it. Shift-click another system to link it to the picked one, or to
				take the link away.
			{:else}
				{#if !admin}The systems you've been to.{/if}
				The ringed one is where you are.
			{/if}
		</p>
	</div>
	{#if node}
		<div class="flex min-w-0 flex-col gap-3">
			{#if editor}
				<label class="game-labelled">
					<span class="game-label">Name</span>
					<input class="game-field" bind:value={node.name} onfocus={remember} />
				</label>
				<div class="grid grid-cols-2 gap-2">
					<label class="game-labelled">
						<span class="game-label">Region</span>
						<select class="game-field" bind:value={node.region} onfocus={remember}>
							{#each REGIONS as region (region.id)}
								<option value={region.id}>{region.name}</option>
							{/each}
						</select>
					</label>
					<label class="game-labelled">
						<span class="game-label">Run by</span>
						<select class="game-field" bind:value={node.faction} onfocus={remember}>
							<option value={undefined}>Whoever runs the region</option>
							{#each Object.values(FACTIONS) as { id, name } (id)}
								<option value={id}>{name}</option>
							{/each}
						</select>
					</label>
					{#if !recipes[node.id]}
						<label class="game-labelled">
							<span class="game-label">Asteroids</span>
							<select class="game-field" bind:value={node.rocks} onfocus={remember}>
								{#each ASTEROID_AMOUNTS as amount (amount)}
									<option value={amount}>{amount}</option>
								{/each}
							</select>
						</label>
					{/if}
				</div>
				<label class="game-labelled">
					<span class="game-label">Name comes from (only admins see it)</span>
					<input
						class="game-field"
						maxlength="120"
						bind:value={node.reference}
						onfocus={remember}
					/>
				</label>
				{#if sources.length}
					<ul class="m-0 flex list-none flex-col p-0 text-orb-muted">
						{#each sources as { name, reference } (name)}
							<li>{name}: {reference}</li>
						{/each}
					</ul>
				{/if}
				{#if recipes[node.id]}
					{@const recipe = recipes[node.id]}
					<p class="m-0 text-orb-muted">
						Made up from a seed, as the other random systems are. Its planets and stations can be
						changed in the game once it's saved.
					</p>
					<div class="grid grid-cols-2 gap-2">
						<label class="game-labelled">
							<span class="game-label">Seed</span>
							<input class="game-field" type="number" bind:value={recipe.seed} onfocus={remember} />
						</label>
						<label class="game-labelled">
							<span class="game-label">Asteroids</span>
							<select class="game-field" bind:value={recipe.asteroids} onfocus={remember}>
								{#each ASTEROID_AMOUNTS as amount (amount)}
									<option value={amount}>{amount}</option>
								{/each}
							</select>
						</label>
						{#each [['planets', 'Planets'], ['stations', 'Stations']] as const as [key, label] (key)}
							<label class="game-labelled">
								<span class="game-label">{label}, fewest</span>
								<input
									class="game-field"
									type="number"
									min="0"
									max="12"
									bind:value={recipe[key][0]}
									onfocus={remember}
								/>
							</label>
							<label class="game-labelled">
								<span class="game-label">{label}, most</span>
								<input
									class="game-field"
									type="number"
									min="0"
									max="12"
									bind:value={recipe[key][1]}
									onfocus={remember}
								/>
							</label>
						{/each}
					</div>
				{/if}
				<fieldset class="m-0 flex flex-col gap-1 border-0 p-0">
					<legend class="game-label mb-1">Jumps to</legend>
					<div class="grid grid-cols-2 gap-x-4 gap-y-1">
						{#each neighbors as other (other.id)}
							<label class="game-check">
								<input
									class="game-check-box"
									type="checkbox"
									checked={node.links.includes(other.id)}
									onchange={() => toggleLink(node.id, other.id)}
								/>
								{other.name}
							</label>
						{/each}
					</div>
				</fieldset>
				{#if node.id !== STARTING_SYSTEM.id}
					<button class="game-btn-secondary self-start" onclick={() => remove(node.id)}
						>Remove {node.name}</button
					>
				{/if}
				{#if findSystem(node.id) && !recipes[node.id]}
					<div class="game-rule">
						<LightEditor inline system={findSystem(node.id)!} {onrelease} onasteroids={() => {}} />
					</div>
					<div class="game-rule">
						<TrafficEditor system={findSystem(node.id)!} {onrelease} />
					</div>
				{/if}
				<p class="m-0 text-orb-muted">
					Its planets, stations and other places are changed in the game, in Edit system and by
					right-clicking them.
				</p>
			{:else}
				<h3 class="game-title game-title-small">{node.name}</h3>
				{#if node.id === current.id}
					<p class="m-0 text-orb-muted">You're here.</p>
				{/if}
			{/if}
			{#if entry}
				<dl class="game-facts">
					{#each entry.facts.filter(([label]) => !editor || ['Added', 'Modified'].includes(label)) as [label, value] (label)}
						<dt>{label}</dt>
						<dd>{value}</dd>
					{/each}
				</dl>
			{/if}
		</div>
	{/if}
</div>
