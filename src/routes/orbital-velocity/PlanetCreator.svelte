<script lang="ts">
	import { onMount } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { afterPaint } from '$lib/client/afterPaint';
	import { PLANET_STYLES, type PlanetStyle } from '$lib/data/orbitalVelocity/addedObjects';
	import { SURFACE_TYPES, type SurfaceType } from '$lib/data/orbitalVelocity/lookTuning';
	import { AXIS_CONTROL, OBJECT_FIELDS } from '$lib/data/orbitalVelocity/objectTuning';
	import { PHENOMENA, startingPhenomenon } from '$lib/data/orbitalVelocity/phenomena';
	import { STARTING_SKY } from '$lib/data/orbitalVelocity/skyTuning';
	import { PHENOMENON_SIZES, shownLook } from '$lib/data/orbitalVelocity/spaceObjects';
	import { randomSky } from '$lib/data/orbitalVelocity/systems/generate';
	import { toStored } from '$lib/data/orbitalVelocity/tuning';
	import { readCreationSeed, readSystemSeed } from '$lib/orbitalVelocity/creationSeed';
	import {
		FRESH_ORIGIN,
		isPlain,
		packPhenomenon,
		packPlanet,
		packRolledPhenomenon,
		packRolledPlanet,
		packScenery,
		PLAIN_ORIGIN,
		type Origin,
		type Roll,
		type TunedPlanet
	} from '$lib/orbitalVelocity/lookCode';
	import { range } from '$lib/orbitalVelocity/randomLook';
	import { rolledLook, rolledPhenomenon } from '$lib/orbitalVelocity/rollLook';
	import type {
		AsteroidField,
		PhenomenonId,
		PhenomenonLook,
		Planet,
		PlanetLook,
		SystemLight,
		SystemSky
	} from '$lib/types/orbitalVelocity';
	import { gapTurn } from './brokenPlanet';
	import {
		brokenSeed,
		creationOf,
		newPhenomenonSeed,
		newSeedOf,
		phenomenonFor,
		phenomenonFrom,
		plainSeedLike,
		planetFrom,
		randomLight,
		randomRocks,
		rollAgain,
		sceneryFor,
		sceneryOf,
		seedOf,
		tunedPlanet,
		withSeed
	} from './creatorRandom';
	import { groupThrow, oneThrow } from './creatorDice';
	import { CreatorView, STARTING_LIGHT, type Creation } from './creatorView';
	import { graphics, isCalm } from './graphics';
	import LookEditor from './LookEditor.svelte';
	import { newMenuSeed, planetRoom } from './menuPlanet';
	import PhenomenonEditor from './PhenomenonEditor.svelte';
	import { Pinch } from './pinch';
	import { PlayerOptions } from './playerOptions.svelte';
	import { dragPose, posedAxis, restingPose } from './pose';
	import SceneryEditor from './SceneryEditor.svelte';
	import { Stage } from './stage';
	import { setDice } from './ui/dice';
	import LikePlanet from './ui/LikePlanet.svelte';
	import LoadingBar from './ui/LoadingBar.svelte';
	import TuneGroup from './ui/TuneGroup.svelte';
	import TuneSlider from './ui/TuneSlider.svelte';
	import TuneTabs from './ui/TuneTabs.svelte';
	import { viewScale } from './view';
	import { easeZoom, wheelFactor } from './zoom';

	interface Props {
		header: { hidden: boolean; toggle: () => void };
		onclose: () => void;
		opened: { seed: string; system: string };
		onseed: (seed: string, system: string) => void;
	}

	let { header, onclose, opened, onseed }: Props = $props();

	interface Step {
		seed: number;
		origin: Origin;
		start: TunedPlanet | null;
		now: TunedPlanet | null;
		phenomenon: PhenomenonLook | null;
		sky: SystemSky;
		light: SystemLight;
		rocks: AsteroidField | null;
		systemSeed: number;
	}

	type Kind = 'planet' | 'star' | 'phenomenon';

	const FARTHEST = 0.04;
	const CLOSEST = 25;
	const SEED_WAIT = 300;
	const COPIED_MS = 2000;
	const ADDRESS_WAIT = 400;
	const AWAKE_MS = 5000;
	const MOST_STEPS = 50;

	const SPIN_CONTROL = OBJECT_FIELDS.flatMap(([key, field]) =>
		key === 'spin' && field.kind === 'number' ? [field] : []
	)[0];
	const AXES = OBJECT_FIELDS.flatMap(([, field]) =>
		field.kind === 'direction' ? field.labels : []
	);
	const PLANET_TYPES = SURFACE_TYPES.filter(({ type }) => type !== 'star');
	const PHENOMENON_TYPES = Object.entries(PHENOMENA) as [
		PhenomenonId,
		(typeof PHENOMENA)[PhenomenonId]
	][];
	const RANDOM_STAR = 'star';
	const STAR_STYLES = (Object.keys(PLANET_STYLES) as PlanetStyle[]).filter(
		(style) => style !== RANDOM_STAR && shownLook(style).surface.type === 'star'
	);
	const BROKEN_STYLE = 'shatteredWorld';
	const isPhenomenon = (type: string): type is PhenomenonId => Object.hasOwn(PHENOMENA, type);

	let object: Creation;
	let pose = restingPose([0, 1, 0]);

	let tab = $state<Kind | 'system'>('planet');
	let seed = $state(0);
	let keepType = $state(false);
	let origin = $state.raw(PLAIN_ORIGIN);
	let start = $state.raw<TunedPlanet | null>(null);
	let now = $state.raw<TunedPlanet | null>(null);
	let phenomenon = $state.raw<PhenomenonLook | null>(null);
	let copied = $state('');
	let systemSeed = $state(0);

	let sky = $state.raw(STARTING_SKY);
	let light = $state.raw(STARTING_LIGHT);
	let rocks = $state.raw<AsteroidField | null>(null);

	const type = $derived(phenomenon?.phenomenon ?? now?.look.surface.type ?? '');
	const kindOf = (type: string): Kind =>
		isPhenomenon(type) ? 'phenomenon' : type === 'star' ? 'star' : 'planet';
	const kind = $derived(kindOf(type));
	const types = $derived<[string, string][]>(
		kind === 'phenomenon'
			? PHENOMENON_TYPES.map(([id, { name }]) => [id, name])
			: kind === 'star'
				? [
						[RANDOM_STAR, 'Random star'],
						...STAR_STYLES.map((style): [string, string] => [style, PLANET_STYLES[style]])
					]
				: [
						...PLANET_TYPES.map(({ type, name }): [string, string] => [type, name]),
						[BROKEN_STYLE, PLANET_STYLES[BROKEN_STYLE]]
					]
	);
	const pickedType = $derived(
		(kind === 'star' && STAR_STYLES.find((style) => now && sameStar(style, now.look))) ||
			(kind === 'planet' && now?.look.features?.broken ? BROKEN_STYLE : type)
	);
	const lastSeeds: Partial<Record<Kind, string>> = {};
	const firstPhenomenon = $derived(
		phenomenon && phenomenonFrom(phenomenon.phenomenon, phenomenon.settings.seed, origin)
	);
	const firstPlanet = $derived(start && planetFrom(seed, origin));
	const plainSeed = $derived(
		phenomenon ? `${phenomenon.phenomenon}-${phenomenon.settings.seed}` : `${seed}`
	);
	const plain = $derived(isPlain(origin));
	const code = $derived.by(() => {
		if (phenomenon && firstPhenomenon)
			return plain
				? packPhenomenon(firstPhenomenon, phenomenon)
				: packRolledPhenomenon(origin, firstPhenomenon, phenomenon);
		if (!firstPlanet || !now) return '';
		return plain ? packPlanet(firstPlanet, now) : packRolledPlanet(origin, firstPlanet, now);
	});
	const untouchedCode = $derived.by(() => {
		if (!plain) return null;
		if (firstPhenomenon) return packPhenomenon(firstPhenomenon, firstPhenomenon);
		return firstPlanet && packPlanet(firstPlanet, firstPlanet);
	});
	const shownSeed = $derived(type && `${plainSeed}~${code}`);
	const likedSeed = $derived(code === untouchedCode ? plainSeed : shownSeed);
	const firstScenery = $derived(sceneryFor(systemSeed));
	const systemCodes = $derived([
		packScenery(firstScenery, firstScenery),
		packScenery(firstScenery, { sky, light, rocks })
	]);
	const shownSystem = $derived(`${systemSeed}~${systemCodes[1]}`);
	const system = $derived(systemSeed || systemCodes[0] !== systemCodes[1] ? shownSystem : '');

	$effect(() => {
		if (!now && !phenomenon) return;
		const [wanted, around] = [shownSeed, system];
		const timer = setTimeout(() => onseed(wanted, around), ADDRESS_WAIT);
		return () => clearTimeout(timer);
	});

	let steps = $state.raw<Step[]>([]);
	let editing = false;
	let typing = false;

	let canvas: HTMLCanvasElement;
	let cover: HTMLCanvasElement;
	let width = $state(0);
	let height = $state(0);
	let progress = $state(0);
	let trouble = $state('');
	let dragging = $state(false);
	let view: CreatorView | null = null;
	let near = 1;
	let nearGoal = 1;
	let snapWanted = false;
	let touchedAt = 0;
	let seedTimer: ReturnType<typeof setTimeout> | undefined;
	let copiedTimer: ReturnType<typeof setTimeout> | undefined;

	const touch = new MediaQuery('pointer: coarse');

	function remember() {
		steps = [
			...steps,
			{ seed, origin, start, now, phenomenon, sky, light, rocks, systemSeed }
		].slice(-MOST_STEPS);
		editing = false;
	}

	function edit(change: () => void) {
		if (!editing) remember();
		editing = true;
		change();
	}

	function once(change: () => void) {
		remember();
		change();
	}

	async function throwDice(change: () => void | Promise<void>) {
		remember();
		editing = true;
		await change();
		editing = false;
	}

	setDice({
		one: (roll) => throwDice(() => roll(oneThrow)),
		group: (roll) => throwDice(() => roll(groupThrow()))
	});

	/** Slow far more often than not. */
	const randomSpin = () =>
		toStored(SPIN_CONTROL, Number((range(-1, 1) ** 5 * SPIN_CONTROL.max).toFixed(1)));

	function undo() {
		const last = steps.at(-1);
		if (!last) return;
		steps = steps.slice(0, -1);
		editing = false;
		if (last.phenomenon) {
			if (last.phenomenon.phenomenon === phenomenon?.phenomenon) {
				origin = last.origin;
				tunePhenomenon(last.phenomenon);
			} else showPhenomenon(last.phenomenon, last.origin);
		} else if (last.now) {
			const { look, spin, axis } = last.now;
			const turned = JSON.stringify(axis) !== JSON.stringify(now?.axis);
			const same = !phenomenon && last.seed === seed && last.origin.fresh === origin.fresh;
			origin = last.origin;
			if (!same) showPlanet(last.seed, last.now, origin);
			else tune(turned ? { look, spin, axis } : { look, spin });
		}
		systemSeed = last.systemSeed;
		if (last.sky !== sky) setSky(last.sky);
		if (last.light !== light) setLight(last.light);
		if (last.rocks !== rocks) setRocks(last.rocks);
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.key.toLowerCase() !== 'z' || !(event.ctrlKey || event.metaKey)) return;
		if (event.shiftKey || event.altKey || typing) return;
		event.preventDefault();
		undo();
	}

	function put(next: Creation) {
		clearTimeout(seedTimer);
		object = next;
		pose = restingPose(next.axis);
		if (next.kind === 'planet') pose.turn = gapTurn(next, Date.now() / 1000);
		touchedAt = performance.now();
		if (tab !== 'system') tab = kind;
		view?.show(next);
	}

	function showPlanet(wanted: number, tuned?: TunedPlanet, from = FRESH_ORIGIN) {
		if (phenomenon) nearGoal = 1;
		seed = wanted;
		phenomenon = null;
		origin = from;
		start = planetFrom(wanted, { ...from, rolls: [] });
		now = tuned ?? start;
		put(tunedPlanet(wanted, now));
	}

	function showPhenomenon(look: PhenomenonLook, from = PLAIN_ORIGIN) {
		nearGoal = 1;
		start = now = null;
		origin = from;
		phenomenon = look;
		put(phenomenonFor(look));
	}

	function open(text: string): boolean {
		const wanted = readCreationSeed(text.trim());
		const made = wanted && creationOf(wanted);
		if (!made) return false;
		if ('look' in made) showPhenomenon(made.look, made.origin);
		else showPlanet(wanted.seed, made.tuned, made.origin);
		return true;
	}

	function pickTab(wanted: typeof tab) {
		if (wanted === 'system' || wanted === kind) return;
		lastSeeds[kind] = shownSeed;
		once(() => {
			const last = lastSeeds[wanted];
			if (last && open(last)) return;
			if (wanted === 'phenomenon') showPhenomenon(startingPhenomenon(PHENOMENON_TYPES[0][0]));
			else showPlanet(newSeedOf(wanted));
		});
	}

	/** Whether a star has a ready-made one's settings, whatever its seed and colors. */
	function sameStar(style: PlanetStyle, { surface }: PlanetLook): boolean {
		const settings = Object.entries(shownLook(style).surface);
		return settings.every(
			([key, value]) =>
				key === 'seed' || key === 'colors' || surface[key as keyof typeof surface] === value
		);
	}

	function showStar(style: PlanetStyle) {
		const seed = plainSeedLike(newMenuSeed(), 'star');
		const made = { ...planetFrom(seed, PLAIN_ORIGIN), look: shownLook(style) };
		showPlanet(seed, made, PLAIN_ORIGIN);
	}

	function pickType(wanted: string) {
		if (isPhenomenon(wanted)) return showPhenomenon(startingPhenomenon(wanted));
		if (wanted === RANDOM_STAR) return showPlanet(newSeedOf('star'));
		const style = STAR_STYLES.find((style) => style === wanted);
		if (style) return showStar(style);
		keepType = true;
		if (wanted === BROKEN_STYLE) return showPlanet(brokenSeed());
		showPlanet(seedOf(wanted as SurfaceType));
	}

	function stepType(by: number) {
		const at = types.findIndex(([id]) => id === pickedType);
		once(() => pickType(types[(at + by + types.length) % types.length][0]));
	}

	function newSeed() {
		if (kind === 'phenomenon') seedPhenomenon(newPhenomenonSeed());
		else if (keepType && pickedType === BROKEN_STYLE) showPlanet(brokenSeed());
		else
			showPlanet(
				keepType && now && kind === 'planet' ? seedOf(now.look.surface.type) : newSeedOf(kind)
			);
	}

	function seedPhenomenon(next: number) {
		if (phenomenon) tunePhenomenon(withSeed(phenomenon, next));
	}

	/** Shattered planets stay shattered, and others stay whole, so that the type stays the same. */
	function roll(kind: Roll[0]) {
		let next = rollAgain(origin, kind);
		if (phenomenon) tunePhenomenon(rolledPhenomenon(phenomenon, origin.version, next.roll));
		else if (now) {
			const { look } = now;
			const rolled = () => rolledLook(look, origin.version, next.roll);
			while (!rolled().features?.broken !== !look.features?.broken) next = rollAgain(origin, kind);
			tune({ look: rolled() });
		}
		origin = next.origin;
	}

	function randomEverything() {
		if (phenomenon) {
			roll('effects');
			roll('colors');
			seedPhenomenon(newPhenomenonSeed());
		} else if (pickedType === BROKEN_STYLE) showPlanet(brokenSeed());
		else if (now) showPlanet(seedOf(now.look.surface.type));
	}

	function showSystem(wanted: number, scenery = sceneryFor(wanted)) {
		systemSeed = wanted;
		setSky(scenery.sky);
		setLight(scenery.light);
		setRocks(scenery.rocks);
	}

	function openSystem(text: string): boolean {
		const wanted = readSystemSeed(text.trim());
		const made = wanted && sceneryOf(wanted);
		if (made) showSystem(wanted.seed, made);
		return !!made;
	}

	const newSystem = () => showSystem(newMenuSeed() || 1);

	function load(text: string, opener: (text: string) => boolean): boolean {
		const before = steps;
		remember();
		const opened = opener(text);
		if (!opened) steps = before;
		return opened;
	}

	function typeSeed(input: HTMLInputElement, shown: string, opener: (text: string) => boolean) {
		if (input.value.trim() === shown || !load(input.value, opener)) input.value = shown;
	}

	async function copySeed(text: string) {
		await navigator.clipboard.writeText(text);
		copied = text;
		clearTimeout(copiedTimer);
		copiedTimer = setTimeout(() => (copied = ''), COPIED_MS);
	}

	function tune(changes: Partial<TunedPlanet>) {
		if (!now || object.kind !== 'planet') return;
		const planet = object;
		const next = { ...now, ...changes };
		now = next;
		touchedAt = performance.now();
		const reseeded = next.look.surface.seed !== planet.surface.seed;
		const apply = () => Object.assign(planet, structuredClone(next.look), { spin: next.spin });
		clearTimeout(seedTimer);
		if (reseeded) seedTimer = setTimeout(apply, SEED_WAIT);
		else apply();
		if (changes.axis) pose = restingPose(changes.axis);
	}

	function tunePhenomenon(look: PhenomenonLook) {
		phenomenon = look;
		touchedAt = performance.now();
		Object.assign(object, structuredClone(look));
	}

	function turnAxis(index: number, value: number) {
		const axis = now?.axis.with(index, value) as Planet['axis'];
		if (axis.some((part) => part !== 0)) tune({ axis });
	}

	function setSky(next: typeof sky) {
		sky = next;
		touchedAt = performance.now();
		view?.setSky(next);
	}

	function setLight(next: typeof light) {
		light = next;
		touchedAt = performance.now();
		view?.setLight(next);
	}

	function setRocks(next: AsteroidField | null) {
		rocks = next;
		touchedAt = performance.now();
		view?.setRocks(next);
	}

	function zoomBy(factor: number) {
		nearGoal = Math.max(FARTHEST, Math.min(CLOSEST, nearGoal * factor));
		touchedAt = performance.now();
	}

	const pinch = new Pinch();
	let drag: { id: number; x: number; y: number } | null = null;

	function onpointerdown(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (pinch.down(event)) {
			drag = null;
			return;
		}
		if (event.button || drag) return;
		drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
		dragging = true;
		event.currentTarget.setPointerCapture(event.pointerId);
	}

	function onpointermove(event: PointerEvent) {
		if (pinch.on) {
			zoomBy(pinch.move(event).by);
			return;
		}
		if (drag?.id !== event.pointerId) return;
		touchedAt = performance.now();
		dragPose(pose, event.clientX - drag.x, event.clientY - drag.y);
		drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
	}

	function endDrag(event: PointerEvent) {
		pinch.up(event);
		if (drag?.id === event.pointerId) drag = null;
		dragging = !!drag;
	}

	function wheel(node: HTMLElement) {
		const onwheel = (event: WheelEvent) => {
			event.preventDefault();
			zoomBy(wheelFactor(event));
		};
		node.addEventListener('wheel', onwheel, { passive: false });
		return () => node.removeEventListener('wheel', onwheel);
	}

	function fit(): number {
		const size =
			object.kind === 'planet'
				? {
						width: object.radius * 2 * planetRoom(object),
						height: object.radius * 2 * planetRoom(object)
					}
				: PHENOMENON_SIZES[object.phenomenon];
		return Math.min((width * 0.9) / size.width, (height * 0.9) / size.height);
	}

	function saveScreenshot() {
		const name = phenomenon ? plainSeed : `planet-${seed}`;
		const stamp = new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-');
		canvas.toBlob((blob) => {
			if (!blob) return;
			const link = document.createElement('a');
			link.href = URL.createObjectURL(blob);
			link.download = `orbital-velocity-${name}-${stamp}.png`;
			link.click();
			setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
		}, 'image/png');
	}

	onMount(() => {
		let gone = false;
		let frame = 0;
		new PlayerOptions().load(null);
		Object.assign(graphics, { asteroids: true, nebula: 100 });
		openSystem(opened.system);
		if (!open(opened.seed)) showPlanet(newSeedOf('planet'));

		const begin = async () => {
			await afterPaint();
			if (gone) return;
			const stage = Stage.create(canvas);
			if (!stage) {
				trouble =
					"Showing the planet needs WebGL 2, which this browser has turned off or doesn't have.";
				return;
			}
			const made = new CreatorView(stage, cover, width * viewScale(), object, sky, light, rocks);
			view = made;
			let last = performance.now();
			let due = 0;
			const loop = (time: number) => {
				frame = requestAnimationFrame(loop);
				if (progress < 1) {
					progress = made.progress;
					touchedAt = time;
					return;
				}
				const idle = !snapWanted && !made.busy && time - touchedAt > AWAKE_MS;
				if (graphics.pauseUnfocused && idle && !document.hasFocus()) return;
				const gap = graphics.frameLimit && 1000 / graphics.frameLimit;
				if (gap && time < due - 1) return;
				due = time - due > gap ? time + gap : due + gap;
				const dt = Math.min(0.05, Math.max(0, time - last) / 1000);
				last = time;
				near = easeZoom(near, nearGoal, dt);
				object.axis = posedAxis(pose);
				object.turn = pose.turn;
				made.draw(width, height, fit() * near, near === nearGoal);
				if (!snapWanted) return;
				snapWanted = false;
				saveScreenshot();
			};
			frame = requestAnimationFrame(loop);
		};
		void begin();
		return () => {
			gone = true;
			cancelAnimationFrame(frame);
			clearTimeout(seedTimer);
			clearTimeout(copiedTimer);
			view?.dispose();
		};
	});
</script>

<svelte:window {onkeydown} />

{#snippet seedBox(
	label: string,
	shown: string,
	opener: (text: string) => boolean,
	renew: () => void,
	liked?: string
)}
	<div class="game-well mt-3 flex shrink-0 flex-col gap-2 p-3">
		<div class="flex items-center justify-between gap-2">
			<label class="game-label" for="creator-seed">{label}</label>
			{#if liked}<LikePlanet seed={liked} note="Its seed goes on our list of notable ones." />{/if}
		</div>
		<div class="flex items-center gap-2">
			<input
				id="creator-seed"
				class="game-field seed min-w-0 flex-1"
				autocomplete="off"
				spellcheck="false"
				title="Type or paste a seed and press Enter to see what it makes"
				value={shown}
				onfocus={(e) => e.currentTarget.select()}
				onchange={(e) => typeSeed(e.currentTarget, shown, opener)}
			/>
			<button
				class="game-btn-secondary game-btn-icon"
				aria-label="Copy the seed"
				title={copied === shown ? 'Copied' : 'Copy the seed'}
				onclick={() => copySeed(shown)}
			>
				<svg
					class="size-4"
					viewBox="0 0 16 16"
					fill="none"
					stroke="currentColor"
					stroke-width="1.5"
					aria-hidden="true"
				>
					{#if copied === shown}
						<path d="M3 8.5l3.2 3.2L13 4.8" />
					{:else}
						<rect x="5.5" y="5.5" width="8" height="8" />
						<path d="M10.5 5.5v-3h-8v8h3" />
					{/if}
				</svg>
			</button>
			<button class="game-btn-primary" onclick={() => once(renew)}>New</button>
		</div>
	</div>
{/snippet}

{#snippet foot(randoms: [string, () => void][])}
	<div class="game-window-foot -mx-4 mt-3 -mb-4 px-4 py-3">
		<span class="game-label">Randomize</span>
		<button
			class="game-btn-secondary game-btn-small"
			title="Undo the last change (Ctrl+Z)"
			disabled={!steps.length}
			onclick={undo}>Undo</button
		>
		<div class="flex w-full gap-2">
			{#each randoms as [label, change] (label)}
				<button class="game-btn-secondary game-btn-small flex-1 px-1!" onclick={() => once(change)}
					>{label}</button
				>
			{/each}
		</div>
	</div>
{/snippet}

<div class="game-ui relative flex h-full flex-col-reverse overflow-hidden bg-black md:flex-row">
	<aside
		class="side game-frame h-3/5 w-full shrink-0 p-4 md:h-full"
		aria-label="Planet Creator controls"
		inert={!type}
		oninput={(e) => (typing = (e.target as HTMLElement).matches('.game-field, [type=number]'))}
		onchange={() => (typing = editing = false)}
		onfocusout={() => (typing = false)}
	>
		<div class="flex items-center justify-between gap-2">
			<h1 class="game-title game-title-small">Planet Creator</h1>
			<button
				class="game-btn-secondary game-btn-icon"
				aria-label="Back to the title screen"
				title="Back to the title screen"
				onclick={onclose}>✕</button
			>
		</div>
		<div class="game-streak mb-3" aria-hidden="true"></div>
		<p class="m-0 mb-3 text-sm text-orb-muted">
			The procedural planet and star generator from Orbital Velocity.
		</p>

		<TuneTabs
			tabs={[
				['planet', 'Planet'],
				['star', 'Star'],
				['phenomenon', 'Phenomena'],
				['system', 'System']
			]}
			bind:tab
			onpick={pickTab}
		/>
		{#if tab === 'system'}
			{@render seedBox('System seed', shownSystem, openSystem, newSystem)}
		{:else}
			{@render seedBox('Seed', shownSeed, open, newSeed, likedSeed)}
		{/if}
		<div class="mt-3 flex min-h-0 flex-1 flex-col gap-2 overflow-x-hidden overflow-y-auto pr-2">
			{#if tab === 'system'}
				<SceneryEditor
					{sky}
					{light}
					{rocks}
					onsky={(next) => edit(() => setSky(next))}
					onlight={(next) => edit(() => setLight(next))}
					onrocks={(next) => edit(() => setRocks(next))}
				/>
			{:else}
				<label class="game-label" for="creator-type">Type</label>
				<div class="flex items-center gap-2">
					<button
						class="game-btn-secondary game-btn-icon"
						aria-label="Previous type"
						title="Previous type"
						onclick={() => stepType(-1)}>◀</button
					>
					<select
						id="creator-type"
						class="game-field min-w-0 flex-1"
						value={pickedType}
						onchange={(e) => {
							const { value } = e.currentTarget;
							once(() => pickType(value));
						}}
					>
						{#each types as [id, name] (id)}
							<option value={id}>{name}</option>
						{/each}
					</select>
					<button
						class="game-btn-secondary game-btn-icon"
						aria-label="Next type"
						title="Next type"
						onclick={() => stepType(1)}>▶</button
					>
				</div>
				{#if phenomenon}
					<PhenomenonEditor
						look={phenomenon}
						fixedKind
						onchange={(look) => edit(() => tunePhenomenon(look))}
						onrelease={() => {}}
					/>
				{:else if now && start}
					{#if kind === 'planet'}
						<label class="game-check">
							<input type="checkbox" class="game-check-box" bind:checked={keepType} />
							New seeds keep this type
						</label>
					{/if}
					<LookEditor
						look={now.look}
						saved={start.look}
						fixedType
						onchange={(look) => edit(() => tune({ look }))}
						onrelease={() => {}}
					/>
					<TuneGroup title="Turning">
						<TuneSlider
							id="creator-spin"
							control={SPIN_CONTROL}
							value={now.spin}
							random={randomSpin}
							onchange={(spin) => edit(() => tune({ spin }))}
							onrelease={() => {}}
						/>
						{#each AXES as label, i (label)}
							<TuneSlider
								id="creator-axis-{i}"
								control={{ label, ...AXIS_CONTROL }}
								value={now.axis[i]}
								onchange={(value) => edit(() => turnAxis(i, value))}
								onrelease={() => {}}
							/>
						{/each}
					</TuneGroup>
				{/if}
			{/if}
		</div>
		{#if tab === 'system'}
			{@render foot([
				['Everything', newSystem],
				['Sky', () => setSky(randomSky(Math.random))],
				['Light', () => setLight(randomLight(light))],
				['Asteroids', () => setRocks(randomRocks())]
			])}
		{:else}
			{@render foot([
				['Everything', randomEverything],
				...(phenomenon ? [] : [['Surface', () => roll('surface')] as [string, () => void]]),
				['Colors', () => roll('colors')],
				...(type === 'star' ? [] : [['Effects', () => roll('effects')] as [string, () => void]])
			])}
		{/if}
	</aside>

	<div class="relative min-h-0 min-w-0 flex-1" bind:clientWidth={width} bind:clientHeight={height}>
		<div
			class={['absolute inset-0 touch-none', dragging ? 'cursor-grabbing' : 'cursor-grab']}
			role="img"
			aria-label="The {type === 'star'
				? 'star'
				: phenomenon
					? 'phenomenon'
					: 'planet'} you're making"
			{onpointerdown}
			{onpointermove}
			onpointerup={endDrag}
			onpointercancel={endDrag}
			{@attach wheel}
		>
			<canvas
				bind:this={canvas}
				class={[
					'absolute inset-0 size-full',
					!isCalm() && 'transition-opacity duration-700',
					progress < 1 && 'opacity-0'
				]}
				aria-hidden="true"
			></canvas>
			<canvas
				bind:this={cover}
				class="pointer-events-none absolute inset-0 size-full opacity-0"
				aria-hidden="true"
			></canvas>
		</div>
		{#if trouble}
			<p
				class="absolute inset-0 m-0 flex items-center justify-center p-6 text-center text-white"
				role="alert"
			>
				{trouble}
			</p>
		{:else if progress < 1}
			<div class="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
				<div class="w-full max-w-sm"><LoadingBar label="Making a planet" {progress} /></div>
			</div>
		{/if}
		<div class="absolute top-3 right-4 flex gap-2">
			<button
				class="game-btn-secondary game-btn-icon"
				aria-label="Screenshot"
				title="Save the view as a picture"
				disabled={progress < 1}
				onclick={() => (snapWanted = true)}
			>
				<svg class="size-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
					<path
						fill-rule="evenodd"
						d="M5.5 2h5L12 4h3v10H1V4h3zM8 5.5a3.25 3.25 0 1 0 0 6.5 3.25 3.25 0 0 0 0-6.5zM8 7a1.75 1.75 0 1 1 0 3.5A1.75 1.75 0 0 1 8 7z"
					/>
				</svg>
			</button>
			<button
				class={[
					'game-btn-secondary game-btn-icon',
					header.hidden ? 'inline-flex' : 'hidden md:inline-flex'
				]}
				aria-label={header.hidden ? 'Show header' : 'Hide header'}
				title={header.hidden ? 'Show header' : 'Hide header'}
				onclick={header.toggle}><span aria-hidden="true">{header.hidden ? '▼' : '▲'}</span></button
			>
		</div>
		<p
			class="hint pointer-events-none absolute inset-x-0 bottom-16 m-0 text-center xl:bottom-5 text-orb-muted"
		>
			Drag to turn it, {touch.current ? 'pinch' : 'scroll'} to zoom
		</p>
		<button class="game-btn-secondary absolute! right-4 bottom-3" onclick={onclose}
			>Back to main menu</button
		>
	</div>
</div>

<style>
	@media (width >= 48rem) {
		.side {
			width: 30rem;
		}
	}

	.seed {
		min-height: 3rem;
		color: white;
		font-size: 1.25rem;
		text-overflow: ellipsis;
	}

	.hint {
		text-shadow: 0 0 4px black;
	}
</style>
