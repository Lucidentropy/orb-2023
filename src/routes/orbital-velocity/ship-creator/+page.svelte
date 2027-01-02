<script lang="ts">
	import { invalidate, replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount, untrack } from 'svelte';
	import GameFrame from '$lib/components/GameFrame.svelte';
	import PageMeta from '$lib/components/PageMeta.svelte';
	import { generateShip } from '$lib/data/orbitalVelocity/shipCreator';
	import {
		CHOICES,
		choicesFor,
		cleanSeed,
		DEFAULT_SEED,
		DETAIL_RANGES,
		FORM_RANGES,
		GENERATOR_VERSION,
		MAX_DRIVES,
		MAX_LENGTH,
		MIN_LENGTH,
		SEED_LENGTH,
		readShipSettings,
		rerollShip,
		shipQuery,
		type ShipOverrides,
		type ShipSection,
		type ShipSettings
	} from '$lib/data/orbitalVelocity/shipCreator/settings';
	import { SHIP_STUDIO_PATH } from '$lib/data/orbitalVelocity/screens';
	import { HEADER_COOKIE, HIDDEN_HEADER } from '$lib/data/orbitalVelocity/viewSize';
	import { setDice, type Roll, type Throw } from '../ui/dice';
	import TuneSlider from '../ui/TuneSlider.svelte';
	import TuneTabs from '../ui/TuneTabs.svelte';
	import { orbitBy, VIEWS, type Orbit } from './orbit';
	import type { ShipPreview } from './preview';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let settings = $state.raw<ShipSettings>(
		untrack(
			() =>
				data.opened ?? {
					seed: DEFAULT_SEED,
					overrides: {}
				}
		)
	);
	let unsupported = $state(untrack(() => !data.opened));
	let seedDraft = $state(untrack(() => settings.seed));
	let seedField: HTMLInputElement;
	let keepOverrides = $state(false);
	let copied = $state('');
	const TABS = [
		['hull', 'Hull'],
		['drives', 'Drives'],
		['detail', 'Details'],
		['color', 'Paint']
	] as const;
	let tab = $state<ShipSection>('hull');
	let history = $state.raw<ShipSettings[]>([]);
	let editing: keyof ShipOverrides | null = null;
	const ship = $derived(generateShip(settings));
	const plan = $derived(ship.plan);
	const newParts = $derived(Number(plan.version) >= 4);
	const yardDetails = $derived(Number(plan.version) >= 3);
	const formed = $derived(Number(plan.version) >= 5);
	const current = $derived(plan.version === GENERATOR_VERSION);
	const query = $derived(shipQuery(settings).toString());

	function remember() {
		history = [...history.slice(-49), settings];
	}

	function endEdit() {
		editing = null;
	}

	function undo() {
		const before = history.at(-1);
		if (!before) return;
		history = history.slice(0, -1);
		settings = before;
		seedDraft = before.seed;
		copied = '';
		endEdit();
	}

	function keydown(event: KeyboardEvent) {
		if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.key.toLowerCase() !== 'z')
			return;
		if (
			(event.target as HTMLElement).closest(
				'input:not([type="range"]), textarea, [contenteditable]'
			)
		)
			return;
		if (!history.length) return;
		event.preventDefault();
		undo();
	}

	function configure(key: keyof ShipOverrides, value: string | number) {
		const next = shipQuery(settings);
		next.set(key, String(value));
		if (next.toString() === query) return;
		if (editing !== key) remember();
		editing = key;
		copied = '';
		settings = readShipSettings(next)!;
	}

	function entropy() {
		const [seed] = crypto.getRandomValues(new Uint32Array(1));
		return seed.toString(36).padStart(7, '0');
	}

	const generate = () => useSeed(entropy());

	function useSeed(seed: string) {
		if (!unsupported) remember();
		seedDraft = cleanSeed(seed);
		settings = { seed: seedDraft, overrides: keepOverrides ? settings.overrides : {} };
		unsupported = false;
		copied = '';
		endEdit();
	}

	function shuffle(section: ShipSection) {
		remember();
		settings = rerollShip(settings, section, entropy());
		copied = '';
		endEdit();
	}

	function reset() {
		remember();
		settings = { seed: settings.seed, version: settings.version, overrides: {} };
		copied = '';
		endEdit();
	}

	function refit() {
		remember();
		const {
			hull,
			role,
			meters,
			beam,
			depth,
			wings,
			span,
			deck,
			drives,
			mount,
			nozzle,
			cockpit,
			engine,
			intakes,
			kit,
			detail,
			turrets,
			livery,
			wear,
			rounding,
			rake,
			waist,
			finish,
			cladding,
			grain,
			sheen,
			seams
		} = plan;
		settings = {
			seed: settings.seed,
			rolls: settings.rolls,
			overrides: {
				hull,
				role,
				meters,
				beam,
				depth,
				wings,
				span,
				deck,
				drives,
				mount,
				nozzle,
				...(newParts ? { cockpit, engine, intakes } : {}),
				...(formed ? { rounding, rake, waist, finish, cladding, grain, sheen, seams } : {}),
				kit,
				detail,
				turrets,
				livery,
				wear
			}
		};
		seedDraft = settings.seed;
		copied = '';
		endEdit();
	}

	const oneThrow: Throw = {
		number: ({ min, max }, now) => {
			if (max <= min) return min;
			const pick = min + Math.floor(Math.random() * (max - min));
			return pick < now ? pick : pick + 1;
		},
		color: (start) => start
	};
	setDice({
		one: (roll: Roll) => {
			endEdit();
			roll(oneThrow);
			endEdit();
		},
		group: async (roll) => {
			endEdit();
			await roll(oneThrow);
			endEdit();
		}
	});

	const SIZE_STEPS = 300;
	const sizeRatio = MAX_LENGTH / MIN_LENGTH;
	const sizeToStep = (meters: number) =>
		Math.round((SIZE_STEPS * Math.log(meters / MIN_LENGTH)) / Math.log(sizeRatio));
	const stepToSize = (step: number) => Math.round(MIN_LENGTH * sizeRatio ** (step / SIZE_STEPS));

	function address() {
		const url = new URL(page.url);
		url.search = query;
		return url;
	}

	$effect(() => {
		if (unsupported) return;
		const search = query;
		const timer = setTimeout(() => {
			if (location.search !== `?${search}`) replaceState(address(), page.state);
		}, 180);
		return () => clearTimeout(timer);
	});

	async function copy() {
		try {
			await navigator.clipboard.writeText(settings.seed);
			copied = 'Seed copied';
		} catch {
			seedDraft = settings.seed;
			seedField.value = settings.seed;
			seedField.focus();
			seedField.select();
			copied = 'Seed selected';
		}
	}

	function toggleHeader() {
		const value = data.hideHeader ? '' : HIDDEN_HEADER;
		document.cookie = `${HEADER_COOKIE}=${value}; path=/orbital-velocity; max-age=${value ? 31536000 : 0}; samesite=lax`;
		void invalidate('orbital-velocity:view');
	}

	type View = keyof typeof VIEWS;
	let view = $state<View | null>('Orbit');
	let orbit: Orbit = VIEWS.Orbit;
	let zoom = $state(1);
	let spinning = $state(false);
	let dragging = $state<number | null>(null);
	let dragPoint: [number, number] = [0, 0];
	let surface: HTMLDivElement;
	let canvas: HTMLCanvasElement;
	let preview = $state.raw<ShipPreview | null>(null);
	let width = $state(0);
	let height = $state(0);
	let trouble = $state('');
	let frame: number | null = null;
	let previousFrame = 0;

	function setView(next: View) {
		view = next;
		orbit = VIEWS[next];
		spinning = false;
		queueDraw();
	}

	function startDrag(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (event.button !== 0 || dragging !== null || !preview) return;
		event.preventDefault();
		event.currentTarget.setPointerCapture(event.pointerId);
		dragging = event.pointerId;
		dragPoint = [event.clientX, event.clientY];
		spinning = false;
	}

	function move(event: PointerEvent) {
		if (dragging !== event.pointerId) return;
		orbit = orbitBy(
			orbit,
			event.clientX - dragPoint[0],
			event.clientY - dragPoint[1],
			Math.min(width, height)
		);
		dragPoint = [event.clientX, event.clientY];
		view = null;
		queueDraw();
	}

	function endDrag(event: PointerEvent) {
		if (dragging === event.pointerId) dragging = null;
	}

	function spin() {
		if (!spinning && (view === 'Top' || Math.abs(orbit.elevation) > 1.45)) setView('Orbit');
		previousFrame = 0;
		spinning = !spinning;
		queueDraw();
	}

	function magnify(scale: number) {
		zoom = Math.max(0.55, Math.min(2.1, scale));
	}

	function wheel(event: WheelEvent) {
		if (!preview) return;
		event.preventDefault();
		const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1);
		magnify(zoom * Math.exp(-Math.max(-180, Math.min(180, delta)) * 0.0015));
	}

	function queueDraw() {
		if (frame === null) frame = requestAnimationFrame(draw);
	}

	function draw(now: number) {
		frame = null;
		if (!preview || !width || !height || trouble) return;
		try {
			if (spinning) {
				const elapsed = previousFrame ? Math.min(40, now - previousFrame) : 0;
				orbit = { ...orbit, azimuth: (orbit.azimuth + elapsed * 0.00064) % (2 * Math.PI) };
				view = null;
			}
			previousFrame = now;
			preview.draw(ship, width, height, orbit, zoom);
			if (spinning) queueDraw();
		} catch (error) {
			console.error('[orbital-velocity] ship preview:', error);
			trouble = 'Could not draw the ship preview.';
		}
	}

	onMount(() => {
		let active = true;
		const lost = () => (trouble = 'The preview lost its graphics context. Reload to reopen it.');
		canvas.addEventListener('webglcontextlost', lost);
		surface.addEventListener('wheel', wheel, { passive: false });
		import('./preview')
			.then(({ ShipPreview }) => ShipPreview.create(canvas, () => active))
			.then((made) => {
				if (active) preview = made;
			})
			.catch((error: unknown) => {
				if (active)
					trouble = error instanceof Error ? error.message : 'Could not start the preview.';
			});
		return () => {
			active = false;
			canvas.removeEventListener('webglcontextlost', lost);
			surface.removeEventListener('wheel', wheel);
			if (frame !== null) cancelAnimationFrame(frame);
			preview?.dispose();
		};
	});

	$effect(() => {
		if (preview && ship && width && height && zoom && !trouble) queueDraw();
	});
</script>

<svelte:window onkeydown={keydown} />

<PageMeta
	title="Procedural ships"
	description="Generate and inspect procedural Orbital Velocity ships."
	noindex
/>

{#snippet choice(key: keyof typeof CHOICES, label: string, disabled = false, legacyCount?: number)}
	{@const choices = choicesFor(key, plan.version).slice(0, newParts ? undefined : legacyCount)}
	{@const index = choices.findIndex(([value]) => value === plan[key])}
	<TuneSlider
		id="ship-{key}"
		control={{ label, min: 0, max: choices.length - 1, step: 1 }}
		value={Math.max(0, index)}
		display={(choices[index] ?? choices[0])[1]}
		{disabled}
		onchange={(value) => configure(key, choices[value][0])}
		onrelease={endEdit}
	/>
{/snippet}

{#snippet count(
	key: 'drives' | 'turrets' | keyof typeof FORM_RANGES | keyof typeof DETAIL_RANGES,
	label: string,
	range: readonly [number, number],
	unit = '',
	disabled = false
)}
	<TuneSlider
		id="ship-{key}"
		control={{ label: unit ? `${label} (${unit})` : label, min: range[0], max: range[1], step: 1 }}
		{disabled}
		value={plan[key]}
		onchange={(value) => configure(key, Math.round(value))}
		onrelease={endEdit}
	/>
{/snippet}

<GameFrame>
	<div class="game-ui creator h-full bg-bg-deep text-orb-highlight">
		<aside
			class="controls game-frame z-10 min-w-0 border-border-default bg-bg-deep"
			aria-label="Procedural ship controls"
			onchange={endEdit}
			onfocusout={endEdit}
		>
			<div class="control-layout flex flex-col gap-3 p-4">
				<header class="flex items-center justify-between gap-3">
					<h1 class="game-title game-title-small whitespace-nowrap">Procedural ships</h1>
					<a class="game-btn-secondary game-btn-small whitespace-nowrap" href={SHIP_STUDIO_PATH}
						>Ship Studio</a
					>
				</header>
				<div class="game-streak" aria-hidden="true"></div>
				{#if unsupported}
					<p class="m-0 text-sm text-orb-muted" role="status">
						This link uses an unsupported generator version.
					</p>
					<button class="game-btn-secondary" onclick={() => useSeed(seedDraft)}
						>Use current version</button
					>
				{/if}
				<TuneTabs tabs={TABS} bind:tab label="Ship settings" sticky={false} />
				<div class="game-well flex shrink-0 flex-col gap-2 p-3">
					<form
						class="game-labelled"
						onsubmit={(event) => {
							event.preventDefault();
							if (seedDraft.trim() && cleanSeed(seedDraft) !== settings.seed) useSeed(seedDraft);
						}}
					>
						<label class="game-label" for="ship-seed">Seed</label>
						<div class="flex items-center gap-2">
							<input
								id="ship-seed"
								class="game-field min-w-0 flex-1 font-mono text-base"
								bind:this={seedField}
								bind:value={seedDraft}
								maxlength={SEED_LENGTH}
								spellcheck="false"
								autocomplete="off"
								title="Type a seed and press Enter"
								onfocus={(event) => event.currentTarget.select()}
							/>
							<button
								class="game-btn-secondary game-btn-small shrink-0"
								type="button"
								title="Copy the seed"
								onclick={copy}>Copy</button
							>
							<button
								class="game-btn-primary game-btn-small shrink-0"
								type="button"
								onclick={generate}>New ship</button
							>
							<button type="submit" class="sr-only" tabindex="-1">Use seed</button>
						</div>
					</form>
					<label class="game-check">
						<input type="checkbox" class="game-check-box" bind:checked={keepOverrides} />
						<span>Keep overrides on new seeds</span>
					</label>
					{#if !current && !unsupported}
						<button class="game-btn-secondary game-btn-small self-start" onclick={refit}
							>Refit with new parts</button
						>
					{/if}
					{#if copied}<p class="m-0 text-xs text-orb-muted" role="status">{copied}</p>{/if}
				</div>

				<div
					class="tuning flex flex-col gap-2 pr-1"
					role="tabpanel"
					aria-label={TABS.find(([name]) => name === tab)?.[1]}
				>
					{#if tab === 'hull'}
						<TuneSlider
							id="ship-meters"
							control={{ label: 'Length', min: 0, max: SIZE_STEPS, step: 1 }}
							value={sizeToStep(plan.meters)}
							display={`${plan.meters.toLocaleString('en-US')} m`}
							onchange={(value) => configure('meters', stepToSize(value))}
							onrelease={endEdit}
						/>
						{@render choice('role', 'Role')}
						{@render choice('hull', 'Hull')}
						{#if yardDetails}
							{@render choice('deck', 'Deck profile')}
						{/if}
						{#if newParts}
							{@render choice('cockpit', 'Cockpit')}
						{/if}
						{@render count('beam', 'Hull width', FORM_RANGES.beam, '%')}
						{@render count('depth', 'Hull depth', FORM_RANGES.depth, '%')}
						{#if formed}
							{@render count('rounding', 'Shell rounding', FORM_RANGES.rounding, '%')}
							{@render count('rake', 'Prow taper', FORM_RANGES.rake, '%')}
							{@render count('waist', 'Waist taper', FORM_RANGES.waist, '%')}
						{/if}
						{@render choice('wings', 'Wings', false, 5)}
						{@render count('span', 'Wingspan', FORM_RANGES.span, '%', plan.wings === 'none')}
					{:else if tab === 'drives'}
						{@render count('drives', 'Main drives', [1, MAX_DRIVES])}
						{@render choice('mount', 'Drive layout', plan.drives === 1, 3)}
						{@render choice('nozzle', 'Nozzles', false, 5)}
						{#if newParts}
							{@render choice('engine', 'Engine housing')}
							{@render choice('intakes', 'Intakes')}
						{/if}
					{:else if tab === 'detail'}
						{#if yardDetails}
							{@render choice('kit', 'Equipment')}
							{@render count('detail', 'Detail density', DETAIL_RANGES.detail, '%')}
						{/if}
						{@render count('turrets', 'Turrets', [0, plan.turretLimit])}
					{:else}
						{@render choice('livery', 'Livery')}
						{#if current}
							{@render choice('scheme', 'Paint pattern')}
						{/if}
						{#if formed}
							{@render choice('finish', 'Surface finish')}
							{@render choice('cladding', 'Skin layout')}
							{@render count('grain', 'Texture strength', DETAIL_RANGES.grain, '%')}
							{@render count('sheen', 'Surface sheen', DETAIL_RANGES.sheen, '%')}
							{@render count(
								'seams',
								'Texture seams',
								DETAIL_RANGES.seams,
								'%',
								plan.finish !== 'legacy' && plan.finish !== 'blankets'
							)}
						{/if}
						{@render count('wear', 'Weathering', DETAIL_RANGES.wear, '%')}
					{/if}
				</div>
				<div class="game-window-foot -mx-4 -mb-4 mt-1 px-4 py-3">
					<span class="game-label">Randomize</span>
					<div class="flex gap-2">
						<button
							class="game-btn-secondary game-btn-small"
							onclick={reset}
							disabled={!Object.keys(settings.overrides).length && !settings.rolls}>Reset</button
						>
						<button
							class="game-btn-secondary game-btn-small"
							onclick={undo}
							disabled={!history.length}
							title="Undo the last change (Ctrl+Z)">Undo</button
						>
					</div>
					<div class="grid w-full grid-cols-3 gap-2">
						<button class="game-btn-secondary game-btn-small px-1!" onclick={generate}
							>Everything</button
						>
						{#each TABS as [section, name] (section)}
							<button
								class="game-btn-secondary game-btn-small px-1!"
								onclick={() => shuffle(section)}>{section === 'color' ? 'Colors' : name}</button
							>
						{/each}
					</div>
				</div>
			</div>
		</aside>

		<section
			class="hangar relative z-0 m-0 min-w-0 overflow-hidden rounded-none border-0 p-0"
			aria-label="Ship preview"
			bind:clientWidth={width}
			bind:clientHeight={height}
		>
			<div
				class={[
					'orbit-surface absolute inset-0',
					dragging !== null ? 'cursor-grabbing' : 'cursor-grab'
				]}
				role="group"
				aria-label="Drag to orbit the ship"
				bind:this={surface}
				onpointerdown={startDrag}
				onpointermove={move}
				onpointerup={endDrag}
				onpointercancel={endDrag}
				onlostpointercapture={endDrag}
			>
				<canvas
					bind:this={canvas}
					class={[
						'absolute inset-0 size-full transition-opacity motion-reduce:transition-none',
						!preview && 'opacity-0'
					]}
					aria-hidden="true"
				></canvas>
			</div>
			{#if trouble || !preview}
				<p
					class="pointer-events-none absolute inset-0 m-0 grid place-items-center p-6 text-center text-orb-muted"
					role="status"
				>
					{trouble || 'Starting ship preview…'}
				</p>
			{/if}

			<div
				class="pointer-events-none absolute top-4 right-4 left-4 flex items-start justify-between gap-3 sm:top-6 sm:right-6 sm:left-6"
			>
				<div class="min-w-0">
					<p class="m-0 font-display text-2xl leading-tight text-white">
						{CHOICES.hull[plan.hull]} · {CHOICES.role[plan.role]}
					</p>
					<p class="m-0 mt-1 text-xs text-orb-muted">
						Size {plan.size.letter} · {plan.size.name} · {plan.meters.toLocaleString('en-US')} m
					</p>
				</div>
				<button class="game-btn-secondary pointer-events-auto" onclick={toggleHeader}>
					{data.hideHeader ? 'Show header' : 'Hide header'}
				</button>
			</div>

			<div
				class="pointer-events-none absolute right-4 bottom-4 left-4 flex flex-wrap items-end justify-between gap-3 sm:right-6 sm:bottom-6 sm:left-6"
			>
				<div>
					<p class="m-0 text-xs text-orb-muted">
						{plan.drives}
						{plan.drives === 1 ? 'drive' : 'drives'} · {ship.shape.retros?.length ?? 0} maneuvering nozzles
						· {plan.turrets}
						{plan.turrets === 1 ? 'turret' : 'turrets'}
					</p>
					<p class="m-0 mt-1 text-xs text-orb-subtle">Drag to orbit · Scroll to zoom</p>
				</div>
				<div class="pointer-events-auto flex flex-wrap items-center gap-1.5">
					{#each Object.keys(VIEWS) as name (name)}
						<button
							class="game-btn-secondary"
							aria-pressed={view === name}
							onclick={() => setView(name as View)}>{name}</button
						>
					{/each}
					<button class="game-btn-secondary" aria-pressed={spinning} onclick={spin}>Spin</button>
					<button
						class="game-btn-secondary"
						aria-label="Zoom out"
						disabled={zoom <= 0.55}
						onclick={() => magnify(zoom / 1.18)}>−</button
					>
					<button
						class="game-btn-secondary"
						aria-label="Zoom in"
						disabled={zoom >= 2.1}
						onclick={() => magnify(zoom * 1.18)}>+</button
					>
				</div>
			</div>
		</section>
	</div>
</GameFrame>

<style>
	.creator a {
		text-decoration: none;
	}

	.creator {
		display: grid;
		grid-template-areas: 'preview' 'controls';
		grid-template-rows: minmax(24rem, 50vh) auto;
		overflow: auto;
	}

	.controls {
		grid-area: controls;
		border-top-width: 1px;
	}

	.orbit-surface {
		touch-action: none;
		user-select: none;
	}

	.hangar {
		grid-area: preview;
		background-color: #080d16;
		background-image:
			radial-gradient(ellipse at 51% 48%, transparent 15%, #080d16 78%),
			linear-gradient(#92bfeb16 1px, transparent 1px),
			linear-gradient(90deg, #92bfeb16 1px, transparent 1px),
			radial-gradient(ellipse at center, #182a41, #080d16 74%);
		background-size:
			auto,
			38px 38px,
			38px 38px,
			auto;
		background-position: center;
	}

	@media (min-width: 60rem) {
		.creator {
			grid-template-areas: 'controls preview';
			grid-template-columns: 23rem minmax(0, 1fr);
			grid-template-rows: minmax(0, 1fr);
			overflow: hidden;
		}

		.controls {
			min-height: 0;
			border-top-width: 0;
			border-right-width: 1px;
		}

		.control-layout {
			height: 100%;
			min-height: 0;
		}

		.tuning {
			min-height: 3rem;
			flex: 1;
			overflow: auto;
		}
	}
</style>
