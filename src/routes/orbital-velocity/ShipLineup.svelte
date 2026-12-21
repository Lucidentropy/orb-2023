<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { fade, fly } from 'svelte/transition';
	import { codexSections } from '$lib/data/orbitalVelocity/codex';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { SHIP_MAKERS } from '$lib/data/orbitalVelocity/makers';
	import { hangarBay, shipBars } from '$lib/data/orbitalVelocity/shipBars';
	import { SHIP_ACCENTS, SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import type { ShipClassId, ShipState } from '$lib/types/orbitalVelocity';
	import { isCalm } from './graphics';
	import { nextFrame } from './pause';
	import PrevNext from './PrevNext.svelte';
	import { ShipRenderer } from './shipRenderer';
	import { Stage } from './stage';
	import StatBars from './StatBars.svelte';
	import { VIEW_TILT } from './view';

	/** Space between ships and before the first, and the least width a ship gets, for its name. */
	const GAP = 56;
	const NARROWEST = 128;
	/** Pixels the pointer moves before a click becomes a drag. */
	const SLACK = 5;
	/** The fastest the line keeps going after a drag, in pixels a second. */
	const FASTEST = 4000;
	/** The most a small ship is enlarged when it's picked. */
	const CLOSEST = 5;
	/** Width of the details beside the ships, and how wide the view has to be for them to fit there. */
	const DETAILS = 400;
	const WIDE = 900;
	/** How ships lie in the line, seen the way the game shows them. */
	const LYING = { angle: Math.PI / 2, tilt: VIEW_TILT };
	/** Radians a second a picked ship turns, and radians it turns for each pixel of a drag. */
	const SPIN = 0.45;
	const DRAG_TURN = 0.009;
	/** The camera swings between these leans, from above to a little below, and back in this many seconds. */
	const SWING = [VIEW_TILT, (112 * Math.PI) / 180];
	const SWING_TIME = 26;
	/** Seconds after a drag before a ship turns by itself again. */
	const REST = 1.5;
	/** How far the wheel zooms a picked ship out and in, against the size it opens at. */
	const WHEEL_ZOOM = [0.6, 8];

	interface Props {
		/** Shows hidden ships too. */
		admin: boolean;
		onclose: () => void;
	}

	let { admin, onclose }: Props = $props();

	/** Every ship from shortest to longest, with its middle along the line and its picture's size in the game's pixels. */
	const line = untrack(() => {
		let end = GAP;
		const slots = codexSections(admin)
			.find(({ id }) => id === 'ships')!
			.entries.map((entry) => ({ entry, ship: SHIPS[entry.id as ShipClassId] }))
			.sort((a, b) => a.ship.stats.length - b.ship.stats.length)
			.map(({ entry, ship }) => {
				const { length } = ship.stats;
				const room = Math.max(length, NARROWEST);
				const middle = end + room / 2;
				end += room + GAP;
				// The largest ships are much longer than they're wide.
				return { entry, ship, middle, w: length * 1.2, h: length * (length > 700 ? 0.65 : 1.2) };
			});
		return { slots, length: end };
	});
	const { slots } = line;
	type Slot = (typeof slots)[number];

	let root: HTMLElement;
	let width = $state(0);
	let height = $state(0);
	let loaded = $state(false);
	let trouble = $state('');
	let picked = $state<number | null>(null);
	let dragging = $state(false);

	/** The ship that's drawn live, which stays so until it lies in the line again. */
	let turning = $state<number | null>(null);
	let pose = { ...LYING };
	/** Seconds it has turned by itself, how fast it does from 0 to 1, and seconds left before it starts again. */
	let turned = 0;
	let pace = 0;
	let rest = 0;

	/** What's in the middle of the view, how much it's enlarged, and how far it's moved aside for the details. */
	let view = $state({ x: 0, zoom: 1, shift: 0, rise: 0 });
	let goal = { x: 0, zoom: 1 };
	/** Pixels a second the line keeps going after a drag. */
	let speed = 0;

	const wide = $derived(width >= WIDE);
	const slot = $derived(picked === null ? null : slots[picked]);
	const facts = $derived(
		slot
			? [
					['Length', slot.ship.stats.length.toLocaleString('en-US')],
					...slot.entry.facts.filter(([label]) =>
						['Tier', 'Price', 'Retro thrusters'].includes(label)
					),
					['Hangar bay', hangarBay(slot.ship)]
				]
			: []
	);

	/** Keeps the ends of the line at the edges of the view. */
	const within = (x: number) =>
		Math.max(width / 2, Math.min(Math.max(width / 2, line.length - width / 2), x));

	/** How far under the middle of the line a name goes. */
	const nameAt = ({ ship: { stats } }: Slot) =>
		Math.min(stats.length * 0.45 + 12, 60 + stats.length * 0.25, Math.max(60, height / 2 - 72));

	/** Enlarges small ships most, and shrinks those too long for the view until they fit. */
	function zoomFor({ ship: { stats } }: Slot): number {
		const across = wide ? width - DETAILS : width;
		const fits = Math.min(across * 0.9, height * 1.15) / (stats.length * 1.05);
		const room = Math.min(across * 0.55, height * (wide ? 0.8 : 0.35));
		return Math.min(CLOSEST, fits, Math.max(1.25, room / stats.length));
	}

	function pick(index: number) {
		picked = index;
		speed = 0;
		goal = { x: slots[index].middle, zoom: zoomFor(slots[index]) };
	}

	function close() {
		picked = null;
		goal = { x: within(goal.x), zoom: 1 };
		root.focus({ preventScroll: true });
	}

	/** Goes to the next ship along. */
	function step(by: number) {
		if (picked !== null) return pick((picked + by + slots.length) % slots.length);
		const next =
			by > 0
				? slots.find(({ middle }) => within(middle) > goal.x + 1)
				: slots.findLast(({ middle }) => within(middle) < goal.x - 1);
		speed = 0;
		if (next) goal.x = within(next.middle);
	}

	function onkeydown(event: KeyboardEvent) {
		const { key } = event;
		if (key === 'Escape' && picked !== null) close();
		else if (key === 'ArrowRight' || key === 'ArrowLeft') step(key === 'ArrowRight' ? 1 : -1);
		else if (picked === null && (key === 'Home' || key === 'End')) {
			speed = 0;
			goal.x = within(key === 'Home' ? 0 : line.length);
		} else return;
		event.preventDefault();
	}

	function onwheel(event: WheelEvent) {
		event.preventDefault();
		const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 32 : 1;
		if (picked !== null) {
			const opened = zoomFor(slots[picked]);
			const [least, most] = WHEEL_ZOOM.map((share) => share * opened);
			const zoom = goal.zoom * Math.exp(-event.deltaY * unit * 0.0015);
			goal.zoom = Math.max(least, Math.min(most, zoom));
			return;
		}
		speed = 0;
		goal.x = within(goal.x + (event.deltaX || event.deltaY) * unit);
	}

	let drag: { id: number; from: [number, number]; last: [number, number]; at: number } | null =
		null;

	function onpointerdown(event: PointerEvent) {
		if (event.button || drag) return;
		const at: [number, number] = [event.clientX, event.clientY];
		drag = { id: event.pointerId, from: at, last: at, at: event.timeStamp };
		speed = 0;
	}

	function onpointermove(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (drag?.id !== event.pointerId) return;
		if (!event.buttons) return endDrag(event);
		if (!dragging) {
			const [x, y] = [event.clientX - drag.from[0], event.clientY - drag.from[1]];
			if ((picked === null ? Math.abs(x) : Math.hypot(x, y)) < SLACK) return;
			// Taken only once it moves, so that clicks still reach the ships.
			event.currentTarget.setPointerCapture(event.pointerId);
			dragging = true;
			root.focus({ preventScroll: true });
			if (picked === null) goal.x = view.x;
		}
		const [lastX, lastY] = drag.last;
		drag.last = [event.clientX, event.clientY];
		if (picked !== null) {
			pose.angle -= (event.clientX - lastX) * DRAG_TURN;
			pose.tilt -= (event.clientY - lastY) * DRAG_TURN;
			pose.tilt = Math.max(0, Math.min(Math.PI, pose.tilt));
			return;
		}
		const moved = (lastX - event.clientX) / view.zoom;
		const seconds = Math.max(1, event.timeStamp - drag.at) / 1000;
		speed = speed * 0.6 + (moved / seconds) * 0.4;
		goal.x = view.x = within(goal.x + moved);
		drag.at = event.timeStamp;
	}

	function endDrag(event: PointerEvent) {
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
			else goal.x = within(goal.x);
		});
	});

	/** Eases the view to where it's going. */
	function follow() {
		let frame = 0;
		let last = performance.now();
		const move = (now: number) => {
			const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
			last = now;
			if (!drag && speed) {
				goal.x = within(goal.x + speed * dt);
				speed *= Math.exp(-dt * 3);
				if (Math.abs(speed) < 8) speed = 0;
			}
			const open = picked !== null;
			const goals = {
				...goal,
				shift: open && wide ? -DETAILS / 2 : 0,
				rise: open && !wide ? -height * 0.2 : 0
			};
			const share = isCalm() ? 1 : 1 - Math.exp(-dt * 9);
			for (const key of ['x', 'zoom', 'shift', 'rise'] as const) {
				const left = goals[key] - view[key];
				if (left) view[key] = Math.abs(left) < 0.002 ? goals[key] : view[key] + left * share;
			}
			turn(dt);
			frame = requestAnimationFrame(move);
		};
		frame = requestAnimationFrame(move);
		return () => cancelAnimationFrame(frame);
	}

	/** Moves the live ship: around by itself while it's picked, and back in line once it isn't. */
	function turn(dt: number) {
		if (!stage || !ships?.ready) return;
		if (picked !== null && turning !== picked) {
			pose = { ...LYING };
			turned = pace = rest = 0;
		}
		const index = picked ?? turning;
		if (index === null) return;
		if (picked === null) {
			const share = isCalm() ? 1 : 1 - Math.exp(-dt * 9);
			const around = LYING.angle - pose.angle;
			pose.angle += (around - Math.round(around / (Math.PI * 2)) * Math.PI * 2) * share;
			pose.tilt += (LYING.tilt - pose.tilt) * share;
			const off = Math.abs(Math.sin((pose.angle - LYING.angle) / 2)) + Math.abs(view.zoom - 1);
			if (off + Math.abs(pose.tilt - LYING.tilt) < 0.02) {
				turning = null;
				return;
			}
		} else if (dragging) {
			rest = REST;
			pace = 0;
		} else if (rest > 0) rest -= dt;
		else if (!isCalm()) {
			pace += (1 - pace) * (1 - Math.exp(-dt * 2));
			turned += dt * pace;
			pose.angle += SPIN * dt * pace;
			const swing = 0.5 - 0.5 * Math.cos((turned / SWING_TIME) * Math.PI * 2);
			const tilt = SWING[0] + (SWING[1] - SWING[0]) * swing;
			pose.tilt += (tilt - pose.tilt) * (1 - Math.exp(-dt * 1.5 * pace));
		}
		drawLive(index);
		turning = index;
	}

	let screen: HTMLCanvasElement;
	let stage: Stage | null = null;
	let ships: ShipRenderer | null = null;
	const pictures: HTMLCanvasElement[] = [];

	/** Draws a ship in the middle of what's being drawn. The live one is kept apart, so it can turn on its own. */
	function drawShip({ ship }: Slot, angle: number, live = false) {
		const state: ShipState = {
			shipClass: ship.id,
			x: 0,
			y: 0,
			vx: 0,
			vy: 0,
			angle,
			thrust: false,
			boost: false,
			retro: false,
			landed: null,
			jumping: false
		};
		const paint = {
			accent: SHIP_ACCENTS.own,
			faction: ship.faction ? FACTIONS[ship.faction].color : SHIP_ACCENTS.own
		};
		ships!.draw(live ? 'live' : ship.id, state, 0, 0, paint);
	}

	/** Draws a ship's picture for the line. */
	function drawPicture(index: number) {
		if (!stage || !ships?.ready) return;
		const { w, h } = slots[index];
		const scale = window.devicePixelRatio || 1;
		const canvas = pictures[index];
		canvas.width = Math.round(w * scale);
		canvas.height = Math.round(h * scale);
		const ctx = canvas.getContext('2d')!;
		ctx.setTransform(scale, 0, 0, scale, 0, 0);
		stage.print(ctx, () => {
			stage!.translate(w / 2, h / 2);
			drawShip(slots[index], LYING.angle);
		});
	}

	/** Draws a ship as it's posed now, straight on the screen and right over its picture. */
	function drawLive(index: number) {
		const scale = window.devicePixelRatio || 1;
		const [w, h] = [Math.round(width * scale), Math.round(height * scale)];
		if (screen.width !== w) screen.width = w;
		if (screen.height !== h) screen.height = h;
		stage!.begin(scale);
		stage!.translate(
			width / 2 + view.shift + (slots[index].middle - view.x) * view.zoom,
			height / 2 + view.rise
		);
		stage!.zoom(view.zoom);
		ships!.viewTilt = pose.tilt;
		ships!.leaning = false;
		// Undoes how the renderer evens out headings for the game's own view, so the ship turns steadily.
		const heading = Math.atan2(Math.sin(pose.angle) / Math.cos(VIEW_TILT), Math.cos(pose.angle));
		drawShip(slots[index], heading, true);
		ships!.viewTilt = VIEW_TILT;
		ships!.leaning = true;
	}

	onMount(() => {
		root.focus({ preventScroll: true });
		goal.x = view.x = within(0);
		let gone = false;
		const start = async () => {
			stage = Stage.create(screen, true);
			if (!stage) {
				trouble =
					"Showing the ships needs WebGL 2, which this browser has turned off or doesn't have.";
				return;
			}
			ships = new ShipRenderer(stage, SHIPS);
			await ships.start();
			for (let i = 0; i < slots.length && !gone; i++) {
				drawPicture(i);
				loaded = true;
				await nextFrame();
			}
		};
		start().catch((err) => {
			console.error('[orbital-velocity] ship line-up failed:', err);
			trouble = "The ships couldn't be drawn.";
		});
		return () => {
			gone = true;
			ships?.dispose();
			stage?.dispose();
			stage = null;
		};
	});
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<section
	bind:this={root}
	bind:clientWidth={width}
	bind:clientHeight={height}
	class="lineup absolute inset-0 z-30 m-0 overflow-hidden rounded-none border-0 p-0 outline-none"
	aria-label="Ships"
	tabindex="-1"
	{onkeydown}
	{@attach follow}
>
	<div
		class={[
			'absolute inset-0 touch-none select-none',
			dragging ? 'cursor-grabbing' : 'cursor-grab'
		]}
		role="group"
		aria-label="Every ship at its size in the game, from shortest to longest"
		{onwheel}
		{onpointerdown}
		{onpointermove}
		onpointerup={endDrag}
		onpointercancel={endDrag}
	>
		<div
			class={['line absolute top-1/2 left-1/2 size-0', !loaded && 'opacity-0']}
			style:transform="translate({view.shift - view.x * view.zoom}px, {view.rise}px) scale({view.zoom})"
		>
			{#each slots as { ship, entry, middle, w, h }, i (ship.id)}
				<button
					class={[
						'ship absolute flex items-center justify-center',
						picked !== null && picked !== i && 'opacity-15'
					]}
					style:left="{middle}px"
					style:width="{Math.max(NARROWEST, ship.stats.length)}px"
					style:height="{Math.max(NARROWEST, h * 0.8)}px"
					aria-label="{entry.name}, {sizeClassOf(ship).name}, {ship.stats.length} long"
					aria-pressed={picked === i}
					onclick={() => (picked === i ? close() : pick(i))}
					onfocus={(e) => {
						if (picked === null && e.currentTarget.matches(':focus-visible'))
							goal.x = within(middle);
					}}
				>
					<canvas
						class={['max-w-none shrink-0', turning === i && 'invisible']}
						style:width="{w}px"
						style:height="{h}px"
						aria-hidden="true"
						{@attach (canvas) => void (pictures[i] = canvas)}
					></canvas>
					<span
						class={[
							'name game-text pointer-events-none absolute left-1/2 text-base whitespace-nowrap text-white',
							picked !== null && 'opacity-0'
						]}
						style:top="calc(50% + {nameAt(slots[i])}px)"
						aria-hidden="true"
					>
						{entry.name}
						<span class="block text-sm text-orb-muted"
							>{ship.stats.length.toLocaleString('en-US')}</span
						>
					</span>
				</button>
			{/each}
		</div>
		<canvas
			bind:this={screen}
			class={['pointer-events-none absolute inset-0 size-full', turning === null && 'invisible']}
			aria-hidden="true"
		></canvas>
	</div>

	<header
		class="pointer-events-none absolute inset-x-0 top-0 bg-linear-to-b from-black/80 to-transparent px-5 pt-4 pb-8 sm:px-6"
	>
		<div class="w-fit">
			<h2 class="game-title">Ships</h2>
			<div class="game-streak" aria-hidden="true"></div>
			<p
				class="m-0 mt-2 text-sm text-orb-highlight text-shadow-sm text-shadow-black"
				role={trouble ? 'alert' : undefined}
			>
				{trouble ||
					(!loaded
						? 'Loading…'
						: picked !== null
							? 'Drag to turn the ship, scroll to zoom.'
							: 'Every ship at its size in the game. Drag to see the rest.')}
			</p>
		</div>
	</header>

	{#if slot && picked !== null}
		<aside
			class={[
				'game-frame absolute! z-10 p-5',
				wide ? 'top-4 right-4 bottom-16 w-96' : 'inset-x-3 bottom-16 max-h-1/2'
			]}
			aria-label="About the {slot.entry.name}"
			transition:fly={{ x: wide ? 40 : 0, y: wide ? 0 : 40, duration: isCalm() ? 0 : 200 }}
		>
			<div class="flex min-h-0 flex-col gap-3 overflow-x-hidden overflow-y-auto pr-2">
				<PrevNext index={picked} count={slots.length} noun="ship" onpick={pick} />
				<h3 class="game-title game-title-small">{slot.entry.name}</h3>
				<div class="flex gap-2">
					<span class="game-tag">{sizeClassOf(slot.ship).name}</span>
					{#if slot.ship.hidden}<span class="game-tag game-tag-warning">Hidden</span>{/if}
				</div>
				<p class="m-0 text-orb-highlight">{slot.entry.description}</p>
				<p class="m-0 text-orb-muted">
					Built by {SHIP_MAKERS[slot.ship.maker].name}. {SHIP_MAKERS[slot.ship.maker].description}
				</p>
				<dl class="m-0 grid grid-cols-[auto_1fr] gap-x-4 text-sm">
					{#each facts as [label, value] (label)}
						<dt class="text-orb-subtle">{label}</dt>
						<dd class="m-0 text-orb-highlight">{value}</dd>
					{/each}
				</dl>
				<StatBars stats={shipBars(slot.ship)} />
			</div>
		</aside>
	{/if}

	<div class="absolute right-4 bottom-4 z-10 flex gap-2">
		{#if picked !== null}
			<button
				class="game-btn-secondary"
				transition:fade={{ duration: isCalm() ? 0 : 100 }}
				onclick={close}>All ships</button
			>
		{/if}
		<button class="game-btn-secondary" onclick={onclose}>Close</button>
	</div>
</section>

<style>
	.lineup {
		background: radial-gradient(ellipse at center, var(--orb-bg-deep, #0a1220), black 75%);
	}

	.line {
		transition: opacity 0.4s ease;
	}

	.ship {
		top: 0;
		padding: 0;
		border: 0;
		background: none;
		cursor: inherit;
		transform: translate(-50%, -50%);
		transition: opacity 0.25s ease;
	}

	.ship:hover canvas {
		filter: brightness(1.25);
	}

	.ship:focus-visible {
		outline: 1px solid var(--orb-highlight);
	}

	.name {
		transform: translateX(-50%);
		text-shadow: 0 0 4px black;
		transition: opacity 0.2s ease;
	}

	@media (prefers-reduced-motion: reduce) {
		.line,
		.ship,
		.name {
			transition: none;
		}
	}
</style>
