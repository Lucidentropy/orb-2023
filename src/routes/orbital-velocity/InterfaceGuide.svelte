<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import { fromHex, toHex } from '$lib/orbitalVelocity/colors';
	import EntryDetails from './ui/EntryDetails.svelte';
	import GameWindow from './ui/GameWindow.svelte';
	import Meter from './ui/Meter.svelte';
	import PrevNext from './ui/PrevNext.svelte';
	import Segmented from './ui/Segmented.svelte';
	import ShowRail from './ui/ShowRail.svelte';
	import ShowStage from './ui/ShowStage.svelte';
	import Gauges from './ui/Gauges.svelte';
	import StatBars from './ui/StatBars.svelte';
	import Toggle from './ui/Toggle.svelte';
	import TuneColor from './ui/TuneColor.svelte';
	import TuneSlider from './ui/TuneSlider.svelte';
	import TuneTabs from './ui/TuneTabs.svelte';
	import {
		drawBars,
		drawCourse,
		drawCredits,
		drawOwnShip,
		drawSystemName,
		drawTarget,
		readHudPalette
	} from './hud';

	let { onclose }: { onclose: () => void } = $props();

	const TABS = [
		['adjust', 'Adjust'],
		['controls', 'Controls'],
		['content', 'Content'],
		['instruments', 'Instruments']
	] as const;
	let tab = $state<(typeof TABS)[number][0] | null>('adjust');

	const COLORS = [
		['--orb-highlight', 'Highlight: text, lines, lit edges'],
		['--orb-bg-deep', 'Window surface'],
		['--orb-bg-mid', 'Raised surface'],
		['--orb-accent', 'Accent'],
		['--orb-link', 'Links'],
		['--orb-success', 'Success'],
		['--orb-warning', 'Warning'],
		['--orb-danger', 'Danger and low bars'],
		['--game-course', 'Plotted course'],
		['--game-community', 'Community goals'],
		['--game-tool', 'Sandbox: headings and what’s on'],
		['--game-ink', 'Instrument numbers'],
		['--game-shield', 'Shield'],
		['--game-hull', 'Hull'],
		['--game-fuel', 'Fuel'],
		['--game-afterburner', 'Fuel while the afterburner burns'],
		['--game-power', 'Weapon power'],
		['--game-heat', 'Heat'],
		['--game-disabled', 'Ships without power'],
		['--game-radar-ship', 'Radar: ships'],
		['--game-radar-object', 'Radar: planets and stations'],
		['--game-radar-player', 'Radar: other pilots']
	] as const;

	const SIZES = [
		['--game-control', { label: 'Control height (rem)', min: 1.75, max: 3, step: 0.125 }],
		['--game-control-small', { label: 'Small control (rem)', min: 1.25, max: 2.25, step: 0.125 }],
		['--game-pad', { label: 'Window padding (rem)', min: 0.5, max: 2, step: 0.125 }],
		['--game-gap', { label: 'Gap (rem)', min: 0.25, max: 1.5, step: 0.125 }],
		['--game-gap-lg', { label: 'Large gap (rem)', min: 0.5, max: 2, step: 0.125 }]
	] as const;

	let root = $state<HTMLElement | null>(null);
	/** What the tokens are right now, as hex colors and rem amounts. */
	let values = $state<Record<string, string>>({});
	/** Only the ones changed here. */
	let changed = $state<Record<string, string>>({});
	let quality = $state('high');
	let on = $state(true);
	let at = $state(0);
	let picked = $state(0);
	const goods = ['One', 'Two', 'Three', 'Four', 'Five'].map((name) => ({ id: name, name }));
	let good = $state(0);

	const toHexColor = (color: string) => {
		const context = document.createElement('canvas').getContext('2d')!;
		context.fillStyle = color;
		return context.fillStyle;
	};

	function read(from: HTMLElement) {
		const probe = document.createElement('span');
		from.append(probe);
		const style = getComputedStyle(probe);
		const found: Record<string, string> = {};
		for (const [token] of COLORS) {
			probe.style.color = `var(${token})`;
			found[token] = toHexColor(style.color);
		}
		for (const [token] of SIZES) found[token] = style.getPropertyValue(token).trim();
		probe.remove();
		values = found;
	}

	const find: Attachment<HTMLElement> = (element) => {
		root = element.closest<HTMLElement>('.game-ui');
		if (root) read(root);
	};

	function set(token: string, value: string) {
		root?.style.setProperty(token, value);
		values[token] = value;
		changed[token] = value;
	}

	function reset() {
		for (const token of Object.keys(changed)) root?.style.removeProperty(token);
		changed = {};
		if (root) read(root);
	}

	let css = $derived(
		Object.entries(changed)
			.map(([token, value]) => `${token}: ${value};`)
			.join('\n')
	);

	/** The flight instruments with made-up readings, drawn the way the game draws them. */
	const instruments: Attachment<HTMLCanvasElement> = (canvas) => {
		void css;
		const ctx = canvas.getContext('2d')!;
		const palette = readHudPalette(canvas);
		const place = { x: 4, y: 4, width: 192 };
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		place.y += drawSystemName(ctx, 'Home', place, palette) + 4;
		place.y +=
			drawBars(
				ctx,
				[
					{ label: 'Shield', value: 22, most: 30, color: palette.shield, warns: 'empty' },
					{ label: 'Hull', value: 8, most: 40, color: palette.hull, warns: 'empty' },
					{ label: 'Fuel', value: 300, most: 400, color: palette.fuel, note: '3 jumps' },
					{ label: 'Power', value: 0.8, most: 1, color: palette.power, warns: 'empty' },
					{ label: 'Heat', value: 0.4, most: 1, color: palette.heat, warns: 'full', note: '40%' }
				],
				place,
				palette
			) + 4;
		place.y +=
			drawCourse(
				ctx,
				{ destination: 'Ashfall', jumps: 2, next: 'Tidewrack', status: 'Fly 1,200 further out' },
				place,
				palette
			) + 4;
		place.y +=
			drawTarget(
				ctx,
				{ name: 'Orb Prime', owner: 'Crown Registry', detail: 'Planet', distance: 1240, wire: null },
				place,
				palette,
				0,
				60
			) + 4;
		place.y +=
			drawOwnShip(
				ctx,
				{
					name: 'Meridian Courier',
					detail: 'Light',
					trouble: false,
					speed: 180,
					wire: null,
					condition: { shield: 0.7, hull: 0.2 },
					parts: { engines: 1, steering: 1, weapons: 1, generator: 1, internals: 1 }
				},
				place,
				palette,
				60
			) + 4;
		drawCredits(ctx, { shown: 12_450, gained: false, glow: 0 }, place, palette);
	};
</script>

<GameWindow title="Interface" kicker="Every part, in one place" size="full" {onclose}>
	{#snippet status()}
		{Object.keys(changed).length
			? 'Changes here last until the page reloads. Copy them into gameUi.css to keep them.'
			: 'Each part here is the one the game uses.'}
	{/snippet}
	{#snippet actions()}
		<button class="game-btn-secondary" disabled={!Object.keys(changed).length} onclick={reset}
			>Reset</button
		>
	{/snippet}
	<div class="flex flex-col gap-4" {@attach find}>
		<TuneTabs tabs={TABS} bind:tab label="Parts of the interface" />
		{#if tab === 'adjust'}
			<div class="grid gap-6 lg:grid-cols-2">
				<div class="flex flex-col gap-2">
					<h3 class="game-heading">Colors</h3>
					{#each COLORS as [token, label] (token)}
						{#if values[token]}
							<TuneColor
								id="guide{token}"
								{label}
								value={fromHex(values[token])}
								onchange={(value) => set(token, toHex(value))}
								onrelease={() => {}}
							/>
						{/if}
					{/each}
				</div>
				<div class="flex flex-col gap-2">
					<h3 class="game-heading">Sizes</h3>
					{#each SIZES as [token, control] (token)}
						{#if values[token]}
							<TuneSlider
								id="guide{token}"
								{control}
								value={parseFloat(values[token])}
								onchange={(value) => set(token, `${value}rem`)}
								onrelease={() => {}}
							/>
						{/if}
					{/each}
					<h3 class="game-heading mt-4">To keep</h3>
					<p class="m-0 text-orb-muted">
						Borders, lit edges and panels are mixed from the highlight and the window surface, so
						those two change most of the game. The instruments read their colors when the game
						starts.
					</p>
					<textarea
						class="game-field h-40 font-mono"
						readonly
						aria-label="Changed tokens"
						placeholder="Nothing changed yet"
						value={css}
					></textarea>
				</div>
			</div>
		{:else if tab === 'controls'}
			<div class="grid gap-6 lg:grid-cols-2">
				<div class="flex flex-col gap-3">
					<h3 class="game-heading">Buttons</h3>
					<div class="flex flex-wrap items-center gap-2">
						<button class="game-btn-primary">Primary <kbd class="game-key">L</kbd></button>
						<button class="game-btn-secondary">Secondary</button>
						<button class="game-btn-secondary" aria-pressed="true">Pressed</button>
						<button class="game-btn-danger">Danger</button>
						<button class="game-btn-secondary" disabled>Disabled</button>
					</div>
					<div class="flex flex-wrap items-center gap-2">
						<button class="game-btn-secondary game-btn-small">Small</button>
						<button class="game-btn-primary game-btn-small">Small primary</button>
						<button class="game-btn-secondary game-btn-icon" aria-label="Close">✕</button>
						<PrevNext index={at} count={5} noun="thing" onpick={(to) => (at = to)} />
					</div>
					<h3 class="game-heading">Choices</h3>
					<Segmented
						label="Quality"
						options={[
							{ id: 'low', label: 'Low' },
							{ id: 'medium', label: 'Medium' },
							{ id: 'high', label: 'High' }
						]}
						value={quality}
						onpick={(id) => (quality = id)}
					/>
					<Toggle
						label="A switch, for a setting"
						kind="switch"
						checked={on}
						onchange={(to) => (on = to)}
					/>
					<Toggle label="A box, for one of several" checked={on} onchange={(to) => (on = to)} />
					<Toggle label="Not available" checked={false} disabled onchange={() => {}} />
					<h3 class="game-heading">Menu</h3>
					<div class="game-menu w-56">
						<button class="game-menu-item">Target</button>
						<button class="game-menu-item">Hail</button>
						<button class="game-menu-item" disabled>Land</button>
					</div>
				</div>
				<div class="flex flex-col gap-3">
					<h3 class="game-heading">Fields</h3>
					<label class="game-labelled">
						<span class="game-label">Label over a field</span>
						<input class="game-field" value="Text" />
					</label>
					<label class="game-row">
						<span class="text-orb-muted">Label beside a field</span>
						<select class="game-field w-40">
							<option>First</option>
							<option>Second</option>
						</select>
					</label>
					<TuneSlider
						id="guide-slider"
						control={{ label: 'A slider (km)', min: 0, max: 100, step: 1 }}
						value={40}
						onchange={() => {}}
						onrelease={() => {}}
					/>
					<p class="game-error m-0">What went wrong, in a sentence.</p>
					<h3 class="game-heading">Lists to pick from</h3>
					<div class="flex flex-col gap-1.5">
						{#each ['Picked', 'Not picked'] as label, i (label)}
							<button class="game-tile" aria-pressed={picked === i} onclick={() => (picked = i)}>
								<span class="flex-1">{label}</span>
								<span class="text-orb-muted">Detail</span>
							</button>
						{/each}
						<button class="game-tile game-card">
							<span class="block text-xl leading-tight text-white">A card</span>
							<span class="block text-orb-highlight">With a line under its name</span>
						</button>
					</div>
					<div class="game-item flex items-center gap-3">
						<span class="flex-1 text-white">An item with its own button</span>
						<button class="game-btn-secondary">Fit</button>
					</div>
					<div class="game-item game-item-on flex items-center gap-3">
						<span class="flex-1 text-white">The same, once it's on</span>
						<button class="game-btn-secondary">Remove</button>
					</div>
					<div class="game-well relative h-16">
						<button class="game-pin absolute top-5 left-6" aria-pressed="true">1</button>
						<button class="game-pin absolute top-5 left-16">2</button>
						<button class="game-pin game-pin-empty absolute top-5 left-26">3</button>
					</div>
				</div>
			</div>
		{:else if tab === 'content'}
			<div class="grid gap-6 lg:grid-cols-2">
				<div class="flex flex-col gap-3">
					<h3 class="game-heading">Type</h3>
					<span class="game-kicker">Kicker, over a title</span>
					<h2 class="game-title">Window title</h2>
					<div class="game-streak"></div>
					<h3 class="game-title game-title-small">Small title</h3>
					<h3 class="game-heading">Section heading</h3>
					<span class="game-label">Label</span>
					<p class="m-0 text-white">Names and numbers are white.</p>
					<p class="m-0 text-orb-highlight">Body text is the highlight color.</p>
					<p class="m-0 text-orb-muted">Secondary text is muted.</p>
					<p class="m-0 text-orb-subtle">Metadata is subtle.</p>
					<p class="m-0">Press <kbd class="game-key">M</kbd> for the map.</p>
					<div class="game-rule">A rule sets off what follows.</div>
				</div>
				<div class="flex flex-col gap-3">
					<h3 class="game-heading">An entry</h3>
					<EntryDetails
						name="Shuttle"
						tags={[{ label: 'Small craft' }, { label: 'Special', warning: true }]}
						description="A boxy little short-hop craft."
						note="Built by Hallam Yards."
						facts={[
							['Mass', '40 t'],
							['Crew', 2]
						]}
					/>
					<h3 class="game-heading">Amounts</h3>
					<Meter value={30} most={100} />
					<StatBars
						stats={[
							{ label: 'Speed', value: 320, most: 600 },
							{ label: 'Shield', value: 30, most: 200, was: 60 }
						]}
					/>
					<Gauges
						gauges={[
							{ label: 'Speed', value: 320, most: 600, was: 200 },
							{
								label: 'Hull',
								value: 80,
								most: 9000,
								was: 400,
								tone: 'var(--game-hull)',
								scale: 'wide'
							},
							{ label: 'Guns', value: 3, most: 12, was: 1, scale: 'count' }
						]}
					/>
					<div class="grid grid-cols-3 gap-2">
						<div class="game-readout">
							<span class="game-label">Cargo</span>
							<span class="game-text text-2xl leading-none text-white">40</span>
						</div>
					</div>
					<h3 class="game-heading">For sale</h3>
					<ShowStage
						id={goods[good].id}
						label="An empty pad"
						wall="Maker"
						meters={30}
						draw={() => {}}
						class="h-48"
					/>
					<ShowRail
						items={goods}
						picked={goods[good].id}
						label="Things for sale"
						onpick={(item) => (good = goods.indexOf(item))}
						picture={() => {}}
					>
						{#snippet note()}1,000 cr{/snippet}
					</ShowRail>
				</div>
			</div>
		{:else}
			<div class="grid gap-6 lg:grid-cols-[13rem_1fr]">
				<canvas
					class="block"
					width="200"
					height="620"
					aria-label="Sample instruments"
					{@attach instruments}
				></canvas>
				<div class="flex flex-col gap-3 text-orb-muted">
					<p class="m-0">
						The column at the top right of the flight view: the system’s name, radar, bars,
						hyperspace, target, your ship and credits, each in the same box with the bright corner
						that windows have. Each can be clicked, and has a lit left edge to show it.
					</p>
					<p class="m-0">
						Shield and hull turn red under a quarter. When the view is too short, the wireframes
						shrink, and then they go.
					</p>
				</div>
			</div>
		{/if}
	</div>
</GameWindow>
