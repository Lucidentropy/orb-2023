<script lang="ts" module>
	import type { FrameSummary } from './frameStats';
	import type { Census } from './npcCombat';

	/** What the numbers at the bottom show. */
	export type SandboxCounts = Census &
		FrameSummary & {
			particles: number;
			/** Null while there's no connection. */
			latency: number | null;
			ship: Record<'shield' | 'hull' | 'fuel' | 'heat', number>;
		};

	type Tab = 'scene' | 'ships' | 'mission' | 'players' | 'you' | 'simulation' | 'tests';

	const shown = $state<{ tab: Tab; numbers: boolean }>({ tab: 'scene', numbers: false });
</script>

<script lang="ts">
	import { tick } from 'svelte';
	import { ANOMALIES } from '$lib/data/orbitalVelocity/anomalies';
	import { SIGNAL_KINDS } from '$lib/data/orbitalVelocity/signals';
	import { STORY_EVENTS } from '$lib/data/orbitalVelocity/storyEvents';
	import type {
		SandboxCondition,
		SandboxPilot,
		SandboxPlayer,
		ShipSpawn,
		ShownSandbox,
		SpawnKill
	} from '$lib/types/orbitalVelocity';
	import { SANDBOX_SCENARIOS } from '$lib/data/orbitalVelocity/sandboxScenarios';
	import SandboxGuests from './SandboxGuests.svelte';
	import SandboxMission from './SandboxMission.svelte';
	import SandboxPilotTab from './SandboxPilotTab.svelte';
	import SandboxSpawner from './SandboxSpawner.svelte';
	import SandboxTests, { revealTest } from './SandboxTests.svelte';
	import SandboxWorld, { selectSceneTool } from './SandboxWorld.svelte';
	import type { RunOrder, TimeControl } from './timeControl.svelte';
	import TuneTabs from './ui/TuneTabs.svelte';

	const SPEEDS = [
		{ id: 0, label: 'Pause' },
		{ id: 0.25, label: '0.25x' },
		{ id: 1, label: '1×' },
		{ id: 2, label: '2×' },
		{ id: 5, label: '5×' },
		{ id: 10, label: '10×' }
	];
	const AHEAD: { label: string; title: string; order: RunOrder }[] = [
		{ label: '+1 s', title: 'Goes on for a second, then pauses', order: { seconds: 1 } },
		{ label: '+10 s', title: 'Skips 10 seconds ahead, then pauses', order: { seconds: 10 } },
		{ label: '+1 min', title: 'Skips a minute ahead, then pauses', order: { seconds: 60 } },
		{
			label: 'End fight',
			title: 'Skips to when one side has nobody left, then pauses',
			order: { seconds: 600, until: 'fight' }
		}
	];

	interface Props {
		scene: ShownSandbox | null;
		time: TimeControl;
		/** Runs ahead, only in this window. */
		onrun: (order: RunOrder) => void;
		/** What the pilot has now. */
		pilot: SandboxPilot;
		onpilot: (change: Record<string, unknown>) => void;
		oncondition: (condition: SandboxCondition) => void;
		now: SandboxCounts | null;
		/** Changes the Sandbox, here and in every other game that's there. */
		onsend: (command: { do: string } & Record<string, unknown>) => void;
		/** How many others are connected. */
		others: number;
		/** Brings in simulated players around the ship. */
		onjoin: (command: Partial<SandboxPlayer> & { count: number }) => void;
		onspawn: (spawn: ShipSpawn) => void;
		onkill: (which: SpawnKill) => void;
		onchange: () => void;
		onrepair: () => void;
		/** Jumps out and back, or calls that off. */
		onjump: () => void;
		/** Destroys the pilot's ship, with an escape pod aboard or whatever it's fitted with. */
		ondestroy: (pod: boolean) => void;
		onoutfit: () => void;
		onclose: () => void;
	}

	let {
		scene,
		time,
		onrun,
		pilot,
		onpilot,
		oncondition,
		now,
		onsend,
		others,
		onjoin,
		onspawn,
		onkill,
		onchange,
		onrepair,
		onjump,
		ondestroy,
		onoutfit,
		onclose
	}: Props = $props();

	const ms = (time: number | null) => (time === null ? '–' : `${time.toFixed(1)} ms`);

	let numbers = $derived<[string, string | number][]>(
		now
			? [
					['Ships', now.attacking + now.allies + now.waiting + now.leaving + now.craft + now.down],
					['Spawned', now.spawned],
					['Destroyed', now.destroyed],
					['Attacking', now.attacking],
					['Allies', now.allies],
					['Waiting', now.waiting],
					['FPS', now.fps],
					['1% low', Math.round(now.low)],
					['Worst', ms(now.worst)],
					['Leaving', now.leaving],
					['Craft', now.craft],
					['No power', now.down],
					['GPU', ms(now.gpu)],
					['Script', ms(now.script)],
					['Shots', now.shots],
					['Particles', now.particles.toLocaleString('en-US')],
					['Draws', now.draws],
					['Triangles', now.triangles.toLocaleString('en-US')]
				]
			: []
	);

	let ships = $derived(
		now ? now.attacking + now.allies + now.waiting + now.leaving + now.craft + now.down : 0
	);
	let tabs = $derived<[Tab, string, number?][]>([
		['scene', 'Scene'],
		['ships', 'Ships'],
		['mission', 'Mission'],
		['players', 'Players', ...(others > 0 ? [others] : [])] as [Tab, string, number?],
		['you', 'Pilot'],
		['simulation', 'Simulation'],
		['tests', 'Tests']
	]);
	let flags = $derived(scene?.flags ?? {});
	let alerts = $derived<Tab[]>(SANDBOX_SCENARIOS.some(({ id }) => id in flags) ? ['tests'] : []);

	interface Tool {
		id: string;
		tab: Tab;
		label: string;
		detail: string;
		path?: string;
		target?: string;
		prepare?: () => void;
	}

	const sections: Tool[] = [
		{ id: 'presets', tab: 'scene', label: 'Scene presets', detail: 'Planets, stations, phenomena' },
		{
			id: 'activity',
			tab: 'scene',
			label: 'System activity',
			detail: 'Traffic, law, faction, gravity, civil war, raids and system events'
		},
		{
			id: 'rules',
			tab: 'scene',
			label: 'Sandbox rules',
			detail: 'Free purchases and losses, fade, click to fly'
		},
		{
			id: 'triggers',
			tab: 'scene',
			label: 'Event triggers',
			detail: 'Anomaly, event dialog, hidden signal'
		},
		{
			id: 'setups',
			tab: 'scene',
			label: 'Saved setups',
			detail: 'Save, load, replace or forget a scene'
		},
		{
			id: 'spawn',
			tab: 'ships',
			label: 'Spawn ships',
			detail: 'Ship class, faction, stance, arrival, distance and quantity'
		},
		{
			id: 'captains',
			tab: 'ships',
			label: 'Captains',
			detail: 'Bring in named pilots and their escorts'
		},
		{ id: 'behavior', tab: 'ships', label: 'Behavior classes', detail: 'Bring in NPCs by role' },
		{
			id: 'cleanup',
			tab: 'ships',
			label: 'Ship cleanup',
			detail: 'Remove ships or turn on a heavy hunter raid'
		},
		{
			id: 'mission',
			tab: 'mission',
			label: 'Mission setup',
			detail: 'Authored quests, generated jobs, pirates, deadlines and restart'
		},
		{
			id: 'guests',
			tab: 'players',
			label: 'Simulated players',
			detail: 'Multiplayer, connection lag, packet drops and ship selection'
		},
		{
			id: 'condition',
			tab: 'you',
			label: 'Ship condition',
			detail: 'Change, repair, outfit, jump, destroy, shield, hull, fuel and heat'
		},
		{
			id: 'ailments',
			tab: 'you',
			label: 'Damage & ailments',
			detail: 'Fire, worn parts and timed status effects'
		},
		{
			id: 'pilot',
			tab: 'you',
			label: 'Pilot',
			detail: 'Credits, day, faction standing, licenses and reset'
		},
		{ id: 'cosmetics', tab: 'you', label: 'Travelling merchant', detail: 'Cosmetics' },
		{
			id: 'inventory',
			tab: 'you',
			label: 'Cargo, escorts, history',
			detail: 'Items, cargo, escorts, story flags, surveys and spares'
		},
		{
			id: 'clock',
			tab: 'simulation',
			label: 'Clock',
			detail: 'Game speed, pause, time step and end fight'
		},
		{ id: 'reset', tab: 'simulation', label: 'Scene cleanup', detail: 'Reset scene or clear all' }
	];

	const scenarioTools: Tool[] = SANDBOX_SCENARIOS.map(({ id, label, about, group, subgroup }) => ({
		id: 'test-' + id,
		tab: 'tests',
		label,
		detail: about,
		path: [group, subgroup].filter(Boolean).join(' / '),
		prepare: () => revealTest(group, subgroup)
	}));
	scenarioTools.push({
		id: 'controller',
		tab: 'tests',
		label: 'Controller test',
		detail: 'Inspect gamepad buttons and sticks',
		prepare: () => revealTest('Controller')
	});

	function sceneTool(
		kind: 'anomaly' | 'event' | 'signal' | 'savedName',
		id: string,
		label: string,
		path: string,
		detail = ''
	): Tool {
		return {
			id: kind + '-' + id,
			tab: 'scene',
			label,
			detail,
			path,
			target: kind === 'savedName' ? 'setups' : kind,
			prepare: () => selectSceneTool(kind, id)
		};
	}

	const sceneTools = [
		...Object.entries(ANOMALIES).map(([id, { name, description }]) =>
			sceneTool('anomaly', id, name, 'Anomaly', description)
		),
		...Object.entries(STORY_EVENTS).map(([id, { title }]) =>
			sceneTool('event', id, title, 'Event dialog')
		),
		...Object.entries(SIGNAL_KINDS).map(([id, { name }]) =>
			sceneTool('signal', id, name, 'Hidden signal')
		)
	];

	let finding = $state(false);
	let query = $state('');
	let field = $state<HTMLInputElement>();
	let finderButton: HTMLButtonElement;
	let content = $state<HTMLDivElement>();
	let activeSections = $derived(sections.filter(({ tab }) => tab === shown.tab));
	let results = $derived.by(() => {
		const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
		const available = now ? sections : sections.filter(({ tab }) => tab !== 'you');
		if (!words.length) return available;
		return [
			...available,
			...scenarioTools,
			...sceneTools,
			...(scene?.saved ?? []).map((name) => sceneTool('savedName', name, name, 'Saved setup'))
		]
			.map((tool) => {
				const title = tool.label.toLowerCase();
				const category = [tool.path, tabs.find(([id]) => id === tool.tab)?.[1], tool.id]
					.join(' ')
					.toLowerCase();
				const detail = tool.detail.toLowerCase();
				const matches = words.map((word) =>
					title.includes(word) ? 3 : category.includes(word) ? 2 : detail.includes(word) ? 1 : 0
				);
				return { tool, matches };
			})
			.filter(({ matches }) => matches.every(Boolean))
			.sort(
				(a, b) =>
					b.matches.reduce<number>((sum, score) => sum + score, 0) -
					a.matches.reduce<number>((sum, score) => sum + score, 0)
			)
			.map(({ tool }) => tool);
	});

	async function toggleFinder() {
		finding = !finding;
		await tick();
		if (finding) {
			field?.focus();
			field?.select();
		} else finderButton.focus();
	}

	function closeFinderOnEscape(event: KeyboardEvent) {
		if (event.key !== 'Escape') return;
		event.stopPropagation();
		event.preventDefault();
		void toggleFinder();
	}

	async function jumpTo(tool: Tool) {
		tool.prepare?.();
		shown.tab = tool.tab;
		finding = false;
		await tick();
		const target = document.getElementById('sandbox-tool-' + (tool.target ?? tool.id));
		if (!target || !content?.contains(target)) return;
		content.scrollTop +=
			target.getBoundingClientRect().top - content.getBoundingClientRect().top - 12;
		target.focus({ preventScroll: true });
	}
</script>

<div class="game-frame game-sidebar game-sandbox" role="region" aria-label="Sandbox">
	<div class="sandbox-header">
		<h2 class="game-title game-title-small">Sandbox</h2>
		<button
			class="game-btn-secondary game-btn-small sandbox-find"
			bind:this={finderButton}
			aria-expanded={finding}
			aria-controls={finding ? 'sandbox-finder' : undefined}
			onclick={toggleFinder}>{finding ? 'Close finder' : 'Find tool'}</button
		>
		<div class="sandbox-camera" role="group" aria-label="Camera">
			<button
				class="game-btn-secondary game-btn-small grow px-1"
				title="Fits everything here in the view"
				onclick={() => onsend({ do: 'view', ids: 'all' })}>See all</button
			>
			<button
				class="game-btn-secondary game-btn-small grow px-1"
				title="Moves the view back to your ship"
				onclick={() => onsend({ do: 'view' })}>My ship</button
			>
		</div>

		<button
			class="game-btn-secondary game-btn-icon"
			aria-label="Minimize Sandbox"
			title="Minimize Sandbox"
			onclick={onclose}>&times;</button
		>
	</div>
	{#if time.busy}
		<div class="sandbox-run">
			<span class="text-white tabular-nums">{Math.floor(time.done)} s ahead</span>
			<button class="game-btn-secondary game-btn-small" onclick={() => time.stop()}>Stop</button>
		</div>
	{/if}
	<TuneTabs
		{tabs}
		{alerts}
		bind:tab={shown.tab}
		label="Parts of the Sandbox"
		sticky={false}
		onpick={() => (finding = false)}
	/>
	{#if finding}
		<form
			id="sandbox-finder"
			role="search"
			class="sandbox-finder"
			onsubmit={(event) => {
				event.preventDefault();
				if (results[0]) void jumpTo(results[0]);
			}}
		>
			<input
				class="game-field"
				type="search"
				aria-label="Find a Sandbox tool or test"
				placeholder="Find a tool, test, or event…"
				onkeydown={closeFinderOnEscape}
				bind:this={field}
				bind:value={query}
			/>
			<div class="sandbox-results">
				{#each results as tool (tool.id)}
					<button
						type="button"
						class="sandbox-result"
						onkeydown={closeFinderOnEscape}
						onclick={() => jumpTo(tool)}
					>
						<span>{tool.label}</span>
						<small
							>{tabs.find(([id]) => id === tool.tab)?.[1]}{tool.path
								? ' / ' + tool.path
								: ''}</small
						>
						{#if tool.detail}<span class="sandbox-result-detail">{tool.detail}</span>{/if}
					</button>
				{:else}
					<p class="m-0 px-2 py-3" role="status">No matching tools or tests.</p>
				{/each}
			</div>
		</form>
	{:else}
		{#if activeSections.length > 2 && (shown.tab !== 'you' || now)}
			<div class="sandbox-section-nav">
				<select
					class="game-field"
					aria-label="Jump to section"
					value=""
					onchange={(event) => {
						const control = event.currentTarget;
						const tool = activeSections.find(({ id }) => id === control.value);
						control.value = '';
						if (tool) void jumpTo(tool);
					}}
				>
					<option value="" disabled>Jump to section</option>
					{#each activeSections as { id, label } (id)}
						<option value={id}>{label}</option>
					{/each}
				</select>
			</div>
		{/if}
		{#key shown.tab}
			<div class="sandbox-content" role="tabpanel" bind:this={content}>
				{#if shown.tab === 'scene'}
					<SandboxWorld {scene} {onsend} />
				{:else if shown.tab === 'ships'}
					<SandboxSpawner {scene} {onsend} {onspawn} {onkill} />
				{:else if shown.tab === 'mission'}
					<SandboxMission {scene} {onsend} />
				{:else if shown.tab === 'players'}
					<SandboxGuests {scene} {onsend} {onjoin} />
				{:else if shown.tab === 'simulation'}
					<section class="sandbox-section">
						<h3 class="game-heading" id="sandbox-tool-clock" tabindex="-1">Clock</h3>
						<label class="sandbox-control">
							<span>Game speed</span>
							<select
								class="game-field"
								value={String(time.speed)}
								onchange={(event) => time.setSpeed(Number(event.currentTarget.value))}
							>
								{#if !SPEEDS.some(({ id }) => id === time.speed)}
									<option value={String(time.speed)}>{time.speed}&times;</option>
								{/if}
								{#each SPEEDS as { id, label } (id)}
									<option value={String(id)}>{label}</option>
								{/each}
							</select>
						</label>
						<div class="sandbox-actions">
							{#each AHEAD as { label, title, order } (label)}
								<button
									class="game-btn-secondary game-btn-small grow px-1"
									{title}
									disabled={time.busy}
									onclick={() => onrun(order)}>{label}</button
								>
							{/each}
						</div>
					</section>
					<section class="sandbox-section">
						<h3 class="game-heading" id="sandbox-tool-reset" tabindex="-1">Scene cleanup</h3>
						<div class="sandbox-actions">
							<button
								class="game-btn-secondary game-btn-small grow px-1"
								title="Takes away spawned ships and wrecks, and puts placed ships back where they were"
								onclick={() => onsend({ do: 'reset' })}>Reset scene</button
							>
							<button
								class="game-btn-danger game-btn-small grow px-1"
								title="Takes everything away"
								onclick={() => onsend({ do: 'clear' })}>Clear all</button
							>
						</div>
					</section>
				{:else if shown.tab === 'tests'}
					<SandboxTests {flags} {onsend} />
				{:else if now}
					<SandboxPilotTab
						{pilot}
						{onpilot}
						ship={now.ship}
						{oncondition}
						{onchange}
						{onrepair}
						{onjump}
						{ondestroy}
						{onoutfit}
					/>
				{/if}
			</div>
		{/key}
	{/if}
	{#if now}
		<footer class="sandbox-telemetry">
			{#if shown.numbers}
				<dl class="sandbox-numbers">
					{#each numbers as [label, value] (label)}
						<div class="flex items-baseline justify-between gap-2">
							<dt class="game-label">{label}</dt>
							<dd class="m-0 text-white tabular-nums">{value}</dd>
						</div>
					{/each}
				</dl>
			{/if}
			<div class="sandbox-status">
				<div class="sandbox-metrics tabular-nums">
					<span>{ships} ships</span>
					<span>{now.fps} FPS</span>
					<span>Latency {now.latency === null ? '-' : now.latency + ' ms'}</span>
					<span>Worst {ms(now.worst)}</span>
				</div>
				<button
					class="game-btn-secondary game-btn-small"
					aria-expanded={shown.numbers}
					onclick={() => (shown.numbers = !shown.numbers)}
					>{shown.numbers ? 'Less' : 'All numbers'}</button
				>
			</div>
		</footer>
	{/if}
</div>
