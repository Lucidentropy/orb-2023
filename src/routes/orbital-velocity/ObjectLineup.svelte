<script lang="ts">
	import EntryDetails from './ui/EntryDetails.svelte';
	import ScreenHeader from './ui/ScreenHeader.svelte';
	import { onMount, untrack } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { fade, fly } from 'svelte/transition';
	import {
		OBJECT_GROUPS,
		objectLine,
		type ObjectGroup
	} from '$lib/data/orbitalVelocity/spaceObjects';
	import { planetLook } from '$lib/data/orbitalVelocity/lookTuning';
	import { AXIS_CONTROL, OBJECT_FIELDS } from '$lib/data/orbitalVelocity/objectTuning';
	import { randomColors, randomLook } from '$lib/orbitalVelocity/randomLook';
	import type { Planet, PlanetLook } from '$lib/types/orbitalVelocity';
	import { graphics, isCalm } from './graphics';
	import LookEditor from './LookEditor.svelte';
	import type { Cover } from './loadingScreen.svelte';
	import { nextFrame } from './pause';
	import { Pinch } from './pinch';
	import PrevNext from './ui/PrevNext.svelte';
	import { drawObjectPoster } from './objectPoster';
	import { randomProps } from './randomize';
	import { Stage } from './stage';
	import { SystemScene } from './systemScene';
	import TuneSlider from './ui/TuneSlider.svelte';
	import { viewScale } from './view';

	/** Pixels the pointer moves before a click becomes a drag. */
	const SLACK = 5;
	/** The fastest the line keeps going after a drag, in pixels a second. */
	const FASTEST = 4000;
	/** The most a small object is enlarged when it's picked. */
	const CLOSEST = 4;
	/** Width of the details beside the objects, and how wide the view has to be for them to fit there. */
	const DETAILS = 400;
	const WIDE = 900;
	/** Radians a second a picked object turns, and radians it turns for each pixel of a drag. */
	const SPIN = 0.25;
	const DRAG_TURN = 0.009;
	/** The furthest an axis can lean to or from the viewer. */
	const STEEPEST = 1.55;
	/** Seconds after a drag before an object turns by itself again. */
	const REST = 1.5;
	/** How far the wheel zooms a picked object out and in, against the size it opens at. */
	const WHEEL_ZOOM = [0.4, 4];
	/** How tall a part of the line the view shows, and the least and most that enlarges it. */
	const LINE_HEIGHT = 900;
	const LINE_ZOOM = [0.6, 3];
	/** Milliseconds a new seed waits before the planet is drawn with it, so sliding through seeds stays smooth. */
	const SEED_WAIT = 300;

	interface Props {
		/** Hides the screen until it's lifted. */
		cover: Cover | null;
		onclose: () => void;
	}

	let { cover, onclose }: Props = $props();

	$effect(() => {
		if (progress === 1 || trouble) cover?.lift();
		else cover?.report(progress);
	});

	const { slots, length, system } = objectLine(graphics.asteroids);
	type Slot = (typeof slots)[number];
	const groups = [...new Set(slots.map(({ group }) => group))];

	/** How far each object is turned by hand, with the axis or phase it started with. */
	const poses = slots.map(({ shown }) => ({
		turn: 0,
		...restingPose(shown.axis),
		phase: 'phase' in shown ? shown.phase : 0
	}));

	function restingPose([x, y, z]: Planet['axis']) {
		const flat = Math.hypot(x, y);
		const across = flat ? [x / flat, y / flat] : [0, 1];
		return { lean: 0, start: Math.atan2(z, flat), across };
	}

	interface Tuned {
		look: PlanetLook;
		spin: number;
		axis: Planet['axis'];
	}

	const planetAt = (index: number | null): Planet | null => {
		const shown = index === null ? null : slots[index].shown;
		return shown && 'kind' in shown && shown.kind === 'planet' ? shown : null;
	};
	const SPIN_CONTROL = OBJECT_FIELDS.flatMap(([key, field]) =>
		key === 'spin' && field.kind === 'number' ? [field] : []
	)[0];
	const AXES = OBJECT_FIELDS.flatMap(([, field]) =>
		field.kind === 'direction' ? field.labels : []
	);

	/** How each planet started out, and how it's set now. Null for everything else. */
	const starting = slots.map((_, i): Tuned | null => {
		const planet = planetAt(i);
		return planet && { look: planetLook(planet), spin: planet.spin, axis: [...planet.axis] };
	});
	let tuned = $state.raw([...starting]);

	let root: HTMLElement;
	let screen: HTMLCanvasElement;
	let width = $state(0);
	let height = $state(0);
	let progress = $state(0);
	let trouble = $state('');
	let picked = $state<number | null>(null);
	let dragging = $state(false);
	/** Seconds left before a picked object turns by itself again. */
	let rest = 0;

	/** What's in the middle of the view, how much it's enlarged, and how far it's moved aside for the details. */
	let view = $state({ x: 0, zoom: 1, shift: 0, rise: 0 });
	let goal = { x: 0, zoom: 1 };
	/** How much the line is enlarged while nothing is picked. */
	const lineZoom = $derived(Math.max(LINE_ZOOM[0], Math.min(LINE_ZOOM[1], height / LINE_HEIGHT)));
	/** Pixels a second the line keeps going after a drag. */
	let speed = 0;

	const wide = $derived(width >= WIDE);
	const slot = $derived(picked === null ? null : slots[picked]);
	const now = $derived(picked === null ? null : tuned[picked]);
	const start = $derived(picked === null ? null : starting[picked]);
	const changed = $derived(JSON.stringify(now) !== JSON.stringify(start));

	let seedTimer: ReturnType<typeof setTimeout> | undefined;

	/** Changes the picked planet, only for as long as the line-up is open. */
	function tune(changes: Partial<Tuned>) {
		const planet = planetAt(picked);
		if (picked === null || !planet || !now) return;
		const next = { ...now, ...changes };
		tuned = tuned.with(picked, next);
		const reseeded = next.look.surface.seed !== planet.surface.seed;
		const apply = () => Object.assign(planet, structuredClone(next.look), { spin: next.spin });
		clearTimeout(seedTimer);
		if (reseeded) seedTimer = setTimeout(apply, SEED_WAIT);
		else apply();
		if (changes.axis) Object.assign(poses[picked], restingPose(changes.axis));
	}

	/** Leaves the axis alone if it would end up pointing nowhere. */
	function turnAxis(index: number, value: number) {
		const axis = now?.axis.with(index, value) as Planet['axis'];
		if (axis.some((part) => part !== 0)) tune({ axis });
	}

	function randomize() {
		if (!now) return;
		const { spin, axis } = randomProps({ kind: 'planet' });
		tune({ look: randomLook(now.look), spin, axis });
	}

	const refocus = () => root.focus({ preventScroll: true });

	/** Keeps the ends of the line at the edges of the view, or all of it in the middle if it fits. */
	function within(x: number): number {
		const half = width / 2 / lineZoom;
		return half * 2 >= length ? length / 2 : Math.max(half, Math.min(length - half, x));
	}

	/** How far under the middle of the line a name goes, in pixels on screen. */
	const nameAt = (slot: Slot) =>
		Math.min((slot.height / 2) * view.zoom + 16, Math.max(60, height / 2 - 72));

	/** Fits an object in the room beside or above the details. */
	function zoomFor(slot: Slot): number {
		const across = (wide ? width - DETAILS : width) * 0.85;
		const down = height * (wide ? 0.75 : 0.34);
		return Math.min(CLOSEST, across / slot.width, down / slot.height);
	}

	function pick(index: number) {
		picked = index;
		speed = rest = 0;
		goal = { x: slots[index].middle, zoom: zoomFor(slots[index]) };
	}

	function close() {
		picked = null;
		goal = { x: within(goal.x), zoom: lineZoom };
		root.focus({ preventScroll: true });
	}

	/** Goes to the next object along. */
	function step(by: number) {
		if (picked !== null) return pick((picked + by + slots.length) % slots.length);
		const next =
			by > 0
				? slots.find(({ middle }) => within(middle) > goal.x + 1)
				: slots.findLast(({ middle }) => within(middle) < goal.x - 1);
		speed = 0;
		if (next) goal.x = within(next.middle);
	}

	/** Goes to where a group starts, or picks its first object if one is picked. */
	function goTo(group: ObjectGroup) {
		const index = slots.findIndex((slot) => slot.group === group);
		if (picked !== null) return pick(index);
		speed = 0;
		goal.x = within(slots[index].middle - slots[index].room / 2 - 40 + width / 2 / lineZoom);
	}

	function onkeydown(event: KeyboardEvent) {
		const { key, target } = event;
		// Sliders and lists use the arrows themselves.
		if (key !== 'Escape' && target instanceof Element && target.closest('input, select')) return;
		if (key === 'Escape' && picked !== null) close();
		else if (key === 'ArrowRight' || key === 'ArrowLeft') step(key === 'ArrowRight' ? 1 : -1);
		else if (picked === null && (key === 'Home' || key === 'End')) {
			speed = 0;
			goal.x = within(key === 'Home' ? 0 : length);
		} else return;
		event.preventDefault();
	}

	function onwheel(event: WheelEvent) {
		event.preventDefault();
		const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 32 : 1;
		if (picked !== null) {
			zoomPicked(slots[picked], Math.exp(-event.deltaY * unit * 0.0015));
			return;
		}
		speed = 0;
		goal.x = within(goal.x + ((event.deltaX || event.deltaY) * unit) / view.zoom);
	}

	function zoomPicked(slot: Slot, by: number) {
		const [least, most] = WHEEL_ZOOM.map((share) => share * zoomFor(slot));
		goal.zoom = Math.max(least, Math.min(most, goal.zoom * by));
	}

	const pinch = new Pinch();
	const touch = new MediaQuery('pointer: coarse');

	let drag: { id: number; from: [number, number]; last: [number, number]; at: number } | null =
		null;

	function onpointerdown(event: PointerEvent) {
		if (pinch.down(event)) {
			drag = null;
			dragging = true;
			speed = 0;
			return;
		}
		if (event.button || drag) return;
		const at: [number, number] = [event.clientX, event.clientY];
		drag = { id: event.pointerId, from: at, last: at, at: event.timeStamp };
		speed = 0;
	}

	function onpointermove(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (pinch.on) {
			const { by } = pinch.move(event);
			if (picked !== null) zoomPicked(slots[picked], by);
			return;
		}
		if (drag?.id !== event.pointerId) return;
		if (!event.buttons) return endDrag(event);
		if (!dragging) {
			const [x, y] = [event.clientX - drag.from[0], event.clientY - drag.from[1]];
			if ((picked === null ? Math.abs(x) : Math.hypot(x, y)) < SLACK) return;
			// Taken only once it moves, so that clicks still reach the objects.
			event.currentTarget.setPointerCapture(event.pointerId);
			dragging = true;
			root.focus({ preventScroll: true });
			if (picked === null) goal.x = view.x;
		}
		const [lastX, lastY] = drag.last;
		drag.last = [event.clientX, event.clientY];
		if (picked !== null) {
			const pose = poses[picked];
			pose.turn += (event.clientX - lastX) * DRAG_TURN;
			const lean = pose.start + pose.lean + (event.clientY - lastY) * DRAG_TURN;
			pose.lean = Math.max(-STEEPEST, Math.min(STEEPEST, lean)) - pose.start;
			return;
		}
		const moved = (lastX - event.clientX) / view.zoom;
		const seconds = Math.max(1, event.timeStamp - drag.at) / 1000;
		speed = speed * 0.6 + (moved / seconds) * 0.4;
		goal.x = view.x = within(goal.x + moved);
		drag.at = event.timeStamp;
	}

	function endDrag(event: PointerEvent) {
		pinch.up(event);
		if (!drag && !pinch.on) dragging = false;
		if (drag?.id !== event.pointerId) return;
		if (!dragging || isCalm() || event.timeStamp - drag.at > 80) speed = 0;
		speed = Math.max(-FASTEST, Math.min(FASTEST, speed));
		drag = null;
		dragging = false;
	}

	$effect(() => {
		// Fits the new size of the view.
		void [width, height];
		untrack(() => {
			if (picked !== null) goal = { x: slots[picked].middle, zoom: zoomFor(slots[picked]) };
			else goal = { x: within(goal.x), zoom: lineZoom };
		});
	});

	/** Eases the view to where it's going. */
	function follow(dt: number) {
		if (!drag && speed) {
			goal.x = within(goal.x + speed * dt);
			speed *= Math.exp(-dt * 3);
			if (Math.abs(speed) < 8) speed = 0;
		}
		const open = picked !== null;
		const goals = {
			...goal,
			shift: open && wide ? -DETAILS / 2 : 0,
			rise: open && !wide ? 30 - height * 0.2 : 0
		};
		const share = isCalm() ? 1 : 1 - Math.exp(-dt * 9);
		for (const key of ['x', 'zoom', 'shift', 'rise'] as const) {
			const left = goals[key] - view[key];
			if (left) view[key] = Math.abs(left) < 0.002 ? goals[key] : view[key] + left * share;
		}
	}

	/** Turns the picked object, and the others back to how they were. */
	function turn(dt: number) {
		if (dragging) rest = REST;
		else rest = Math.max(0, rest - dt);
		const share = isCalm() ? 1 : 1 - Math.exp(-dt * 9);
		poses.forEach((pose, i) => {
			if (i === picked) {
				if (!rest && !isCalm()) pose.turn += SPIN * dt;
			} else if (pose.turn || pose.lean) {
				pose.turn -= Math.round(pose.turn / (Math.PI * 2)) * Math.PI * 2;
				pose.turn = Math.abs(pose.turn) < 0.002 ? 0 : pose.turn * (1 - share);
				pose.lean = Math.abs(pose.lean) < 0.002 ? 0 : pose.lean * (1 - share);
			} else return;
			const { shown } = slots[i];
			const up = pose.start + pose.lean;
			const flat = Math.cos(up);
			shown.axis = [pose.across[0] * flat, pose.across[1] * flat, Math.sin(up)];
			if ('kind' in shown) shown.turn = pose.turn;
			else shown.phase = pose.phase + pose.turn;
		});
	}

	function draw(stage: Stage, scene: SystemScene) {
		const scale = viewScale();
		const [w, h] = [Math.round(width * scale), Math.round(height * scale)];
		if (!w || !h) return;
		if (screen.width !== w) screen.width = w;
		if (screen.height !== h) screen.height = h;
		stage.begin(scale);
		const x = view.x - length / 2 - view.shift / view.zoom;
		scene.draw(x, -view.rise / view.zoom, width, height, { x: 0, y: 0 }, view.zoom);
		if (drag || Math.abs(goal.x - view.x) > 1 || Math.abs(goal.zoom - view.zoom) > 0.01) return;
		const off = ({ middle }: Slot) => Math.abs(middle - view.x);
		const { shown } = slot ?? slots.reduce((a, b) => (off(b) < off(a) ? b : a));
		if ('kind' in shown && shown.kind === 'planet')
			scene.sharpen(shown, shown.radius * view.zoom * scale);
	}

	/** How far along the poster is, from 0 to 1, or null when none is being drawn. */
	let printing = $state<number | null>(null);
	/** A finished poster that the browser wouldn't open by itself. */
	let poster = $state('');

	/**
	 * Draws a PNG of everything on the line, then opens it in a new window. It's drawn while this page
	 * is in front, as the planets are made a frame at a time, so the window opens at the end. If the
	 * browser won't allow that so long after the click, the button opens it instead.
	 */
	async function makePoster() {
		if (poster) {
			window.open(poster, '_blank');
			poster = '';
			return;
		}
		trouble = '';
		printing = 0;
		try {
			const blob = await drawObjectPoster((share) => (printing = share));
			const url = URL.createObjectURL(blob);
			if (!window.open(url, '_blank')) poster = url;
		} catch (err) {
			console.error('[orbital-velocity] space objects poster failed:', err);
			trouble = "The poster couldn't be drawn.";
		} finally {
			printing = null;
		}
	}

	onMount(() => {
		root.focus({ preventScroll: true });
		[width, height] = [root.clientWidth, root.clientHeight];
		goal = { x: within(0), zoom: lineZoom };
		view = { ...view, ...goal };
		const stage = Stage.create(screen);
		if (!stage) {
			trouble =
				"Showing the objects needs WebGL 2, which this browser has turned off or doesn't have.";
			return;
		}
		const scene = new SystemScene(stage, system, root.clientWidth * viewScale(), nextFrame);
		let last = performance.now();
		let frame = requestAnimationFrame(function move(now) {
			frame = requestAnimationFrame(move);
			const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
			last = now;
			follow(dt);
			turn(dt);
			progress = scene.progress;
			if (progress === 1) draw(stage, scene);
		});
		return () => {
			clearTimeout(seedTimer);
			cancelAnimationFrame(frame);
			scene.dispose();
			stage.dispose();
		};
	});
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<section
	bind:this={root}
	bind:clientWidth={width}
	bind:clientHeight={height}
	class="absolute inset-0 z-30 m-0 overflow-hidden rounded-none border-0 bg-black p-0 outline-none"
	aria-label="Space objects"
	tabindex="-1"
	{onkeydown}
>
	<div
		class={[
			'absolute inset-0 touch-none select-none',
			dragging ? 'cursor-grabbing' : 'cursor-grab'
		]}
		role="group"
		aria-label="Every kind of planet, station and phenomenon, and some asteroids"
		{onwheel}
		{onpointerdown}
		{onpointermove}
		onpointerup={endDrag}
		onpointercancel={endDrag}
	>
		<canvas
			bind:this={screen}
			class="pointer-events-none absolute inset-0 size-full"
			aria-hidden="true"
		></canvas>
		<div
			class="absolute top-1/2 left-1/2 size-0"
			style:transform="translate({view.shift - view.x * view.zoom}px, {view.rise}px) scale({view.zoom})"
		>
			{#each slots as entry, i (entry.group + entry.id)}
				<button
					class="object absolute"
					style:left="{entry.middle}px"
					style:width="{entry.room}px"
					style:height="{Math.max(150, entry.height)}px"
					aria-label={entry.name}
					aria-pressed={picked === i}
					onclick={() => (picked === i ? close() : pick(i))}
					onfocus={(e) => {
						if (picked === null && e.currentTarget.matches(':focus-visible'))
							goal.x = within(entry.middle);
					}}
				>
					<span
						class={[
							'name pointer-events-none absolute left-1/2 text-base tracking-wider whitespace-nowrap',
							picked !== null && 'opacity-0'
						]}
						style:top="calc(50% + {nameAt(entry) / view.zoom}px)"
						style:scale={1 / view.zoom}
						aria-hidden="true">{entry.name}</span
					>
					{#if picked === i && tuned[i]}
						<span
							class="seed pointer-events-none absolute left-1/2 font-mono text-xs whitespace-nowrap text-orb-muted"
							style:top="calc(50% + {nameAt(entry) / view.zoom}px)"
							style:scale={1 / view.zoom}
							aria-hidden="true">Seed {tuned[i].look.surface.seed}</span
						>
					{/if}
				</button>
			{/each}
		</div>
	</div>

	<ScreenHeader
		title="Space objects"
		hint={trouble ||
			(progress < 1
				? 'Loading…'
				: picked !== null
					? `Drag to turn it, ${touch.current ? 'pinch' : 'scroll'} to zoom.`
					: `One of every kind of thing out there. Drag ${touch.current ? '' : 'or scroll '}to see the rest.`)}
		alert={!!trouble}
		{onclose}
	>
		{#snippet tools()}
			<button
				class="game-btn-secondary max-sm:hidden"
				disabled={progress < 1 || printing !== null}
				onclick={makePoster}
				>{printing !== null
					? `Drawing poster… ${Math.round(printing * 100)}%`
					: poster
						? 'Open poster'
						: 'Generate poster'}</button
			>
		{/snippet}
		{#each groups as group (group)}
			<button class="game-btn-secondary game-btn-small" onclick={() => goTo(group)}
				>{OBJECT_GROUPS[group]}</button
			>
		{/each}
	</ScreenHeader>

	{#if slot && picked !== null}
		<aside
			class={[
				'z-10',
				wide
					? 'game-frame absolute! top-18 right-4 w-96 p-4'
					: 'absolute inset-x-0 bottom-0 flex max-h-1/2 flex-col bg-linear-to-t from-black/90 from-60% to-transparent px-4 pt-6 pb-16 [text-shadow:0_0_4px_black,0_0_10px_black]',
				wide && now && 'bottom-16'
			]}
			aria-label="About the {slot.name}"
			transition:fly={{ x: wide ? 40 : 0, y: wide ? 0 : 40, duration: isCalm() ? 0 : 200 }}
		>
			<div class="flex min-h-0 flex-col gap-3 overflow-x-hidden overflow-y-auto pr-2">
				<PrevNext index={picked} count={slots.length} noun="object" onpick={pick} />
				<EntryDetails
					name={slot.name}
					tags={[{ label: OBJECT_GROUPS[slot.group] }]}
					description={slot.description}
					facts={slot.facts}
				/>
				{#if now && start}
					<div class="flex flex-col gap-2 game-rule">
						<LookEditor
							look={now.look}
							saved={start.look}
							onchange={(look) => tune({ look })}
							onrelease={refocus}
						/>
						<h4 class="game-heading mt-2 game-rule">Turning</h4>
						<TuneSlider
							id="shown-spin"
							control={SPIN_CONTROL}
							value={now.spin}
							onchange={(spin) => tune({ spin })}
							onrelease={refocus}
						/>
						{#each AXES as label, i (label)}
							<TuneSlider
								id="shown-axis-{i}"
								control={{ label, ...AXIS_CONTROL }}
								value={now.axis[i]}
								onchange={(value) => turnAxis(i, value)}
								onrelease={refocus}
							/>
						{/each}
					</div>
				{/if}
			</div>
			{#if now && start}
				<div
					class={[
						'game-window-foot mt-3',
						wide
							? '-mx-4 -mb-4 justify-end! px-4 py-3'
							: 'border-0! bg-none! bg-transparent! p-0! pb-2!'
					]}
				>
					<button class="game-btn-secondary game-btn-small" onclick={randomize}
						>Randomize all</button
					>
					<button
						class="game-btn-secondary game-btn-small"
						onclick={() => tune({ look: randomColors(now.look) })}>Randomize colors</button
					>
					<button
						class="game-btn-secondary game-btn-small"
						disabled={!changed}
						onclick={() => tune(start)}>Reset</button
					>
				</div>
			{/if}
		</aside>
	{/if}

	<div class="absolute right-4 bottom-4 z-10 flex gap-2">
		{#if picked !== null}
			<button
				class="game-btn-secondary"
				transition:fade={{ duration: isCalm() ? 0 : 100 }}
				onclick={close}>All objects</button
			>
		{/if}
	</div>
</section>

<style>
	.object {
		top: 0;
		padding: 0;
		border: 0;
		background: none;
		cursor: inherit;
		transform: translate(-50%, -50%);
	}

	.object:focus-visible {
		outline: 1px solid var(--orb-highlight);
	}

	.name {
		transform: translateX(-50%);
		transform-origin: 0 0;
		color: var(--orb-highlight);
		text-shadow: 0 0 4px black;
		transition: opacity 0.2s ease;
	}

	.seed {
		transform: translate(-50%, 1.75rem);
		transform-origin: 0 0;
		text-shadow: 0 0 4px black;
	}

	.object:hover .name {
		color: white;
	}

	@media (prefers-reduced-motion: reduce) {
		.name {
			transition: none;
		}
	}
</style>
