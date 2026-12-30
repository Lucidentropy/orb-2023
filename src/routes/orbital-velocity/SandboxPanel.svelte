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

	type Tab = 'scene' | 'ships' | 'mission' | 'players' | 'you' | 'tests';

	const shown = $state<{ tab: Tab; numbers: boolean }>({ tab: 'scene', numbers: false });
</script>

<script lang="ts">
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
	import SandboxTests from './SandboxTests.svelte';
	import SandboxWorld from './SandboxWorld.svelte';
	import type { RunOrder, TimeControl } from './timeControl.svelte';
	import Segmented from './ui/Segmented.svelte';
	import TuneTabs from './ui/TuneTabs.svelte';

	const SPEEDS = [
		{ id: 0, label: 'Pause' },
		{ id: 0.25, label: '¼×' },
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
		['you', 'You'],
		['tests', 'Tests']
	]);
	let flags = $derived(scene?.flags ?? {});
	let alerts = $derived<Tab[]>(SANDBOX_SCENARIOS.some(({ id }) => id in flags) ? ['tests'] : []);
</script>

<div class="game-frame game-sidebar game-sandbox" role="region" aria-label="Sandbox">
	<div class="flex items-center justify-between gap-2">
		<h2 class="game-title game-title-small">Sandbox</h2>
		{#if time.busy}
			<span class="ml-auto text-white tabular-nums">{Math.floor(time.done)} s ahead</span>
			<button class="game-btn-secondary game-btn-small" onclick={() => time.stop()}>Stop</button>
		{/if}
		<button
			class="game-btn-secondary game-btn-icon"
			aria-label="Shrink to a button"
			title="Shrink to a button"
			onclick={onclose}>✕</button
		>
	</div>
	<div class="game-streak mb-2" aria-hidden="true"></div>
	<div class="mb-2 flex shrink-0 flex-col gap-2">
		<div class="flex gap-2">
			<Segmented
				label="Speed"
				options={SPEEDS}
				value={time.speed}
				onpick={(speed) => time.setSpeed(speed)}
			/>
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
		<div class="flex gap-2">
			{#each AHEAD as { label, title, order } (label)}
				<button
					class="game-btn-secondary game-btn-small grow px-1"
					{title}
					disabled={time.busy}
					onclick={() => onrun(order)}>{label}</button
				>
			{/each}
			<button
				class="game-btn-secondary game-btn-small grow px-1"
				title="Takes away spawned ships and wrecks, and puts placed ships back where they were"
				onclick={() => onsend({ do: 'reset' })}>Reset</button
			>
			<button
				class="game-btn-danger game-btn-small grow px-1"
				title="Takes everything away"
				onclick={() => onsend({ do: 'clear' })}>Clear all</button
			>
		</div>
	</div>
	<TuneTabs {tabs} {alerts} bind:tab={shown.tab} label="Parts of the Sandbox" sticky={false} />
	{#key shown.tab}
		<div class="flex min-h-0 grow flex-col gap-2 overflow-y-auto pt-2 pr-2" role="tabpanel">
			{#if shown.tab === 'scene'}
				<SandboxWorld {scene} {onsend} />
			{:else if shown.tab === 'ships'}
				<SandboxSpawner {scene} {onsend} {onspawn} {onkill} />
			{:else if shown.tab === 'mission'}
				<SandboxMission {scene} {onsend} />
			{:else if shown.tab === 'players'}
				<SandboxGuests {scene} {onsend} {onjoin} />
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
	{#if now}
		<div class="mt-2 shrink-0 border-t border-border-faint pt-2">
			{#if shown.numbers}
				<dl class="mt-0 mb-2 grid grid-cols-3 gap-x-5">
					{#each numbers as [label, value] (label)}
						<div class="flex items-baseline justify-between gap-2">
							<dt class="game-label">{label}</dt>
							<dd class="m-0 text-white tabular-nums">{value}</dd>
						</div>
					{/each}
				</dl>
			{/if}
			<div class="flex items-center justify-between gap-2">
				<span class="text-white tabular-nums"
					>{ships} ships · {now.fps} FPS · {now.latency ?? '–'} ms latency · worst {ms(
						now.worst
					)}</span
				>
				<button
					class="game-btn-secondary game-btn-small"
					aria-expanded={shown.numbers}
					onclick={() => (shown.numbers = !shown.numbers)}
					>{shown.numbers ? 'Less' : 'All numbers'}</button
				>
			</div>
		</div>
	{/if}
</div>
