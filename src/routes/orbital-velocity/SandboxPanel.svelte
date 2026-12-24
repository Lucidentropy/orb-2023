<script lang="ts" module>
	import type { SandboxTest } from '$lib/data/orbitalVelocity/sandbox';
	import {
		SPAWN_ARRIVALS,
		SPAWN_DEFAULTS,
		SPAWN_KILLS,
		SPAWN_LIMITS,
		SPAWN_STANCES
	} from '$lib/data/orbitalVelocity/spawning';
	import { SPECIAL_PILOTS } from '$lib/data/orbitalVelocity/specialPilots';
	import type {
		SandboxDoing,
		SandboxPlayer,
		ShipClassId,
		ShipSpawn,
		SpawnKill
	} from '$lib/types/orbitalVelocity';
	import type { FrameSummary } from './frameStats';
	import type { Census } from './npcCombat';

	/** What the numbers at the bottom show. */
	export type SandboxCounts = Census & FrameSummary & { particles: number };

	/** Kinds of connection for simulated players. */
	const LINKS = {
		good: { label: 'Good connection', lag: 0, drops: 0 },
		slow: { label: 'Slow connection', lag: 250, drops: 0 },
		awful: { label: 'Awful connection', lag: 900, drops: 0 },
		drops: { label: 'Keeps dropping out', lag: 100, drops: 15 }
	};

	/** What was picked last, kept while the window is closed. */
	const picked = $state<ShipSpawn>({ ...SPAWN_DEFAULTS });
	const guest = $state<{ ship: ShipClassId | ''; doing: SandboxDoing; link: keyof typeof LINKS }>({
		ship: '',
		doing: 'circle',
		link: 'good'
	});
	const person = $state({ id: SPECIAL_PILOTS[0].id });
	const wanted = $state({ what: 'delivery', chased: false });
	const rated = $state<{ faction: FactionId }>({ faction: 'blue' });

	/** On a 24 by 24 grid: a ringed planet, a station and a comet. */
	const ICONS: Record<SandboxTest, string> = {
		planets: 'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM1 16L22 6l1 2L2 18z',
		stations:
			'M11 2h2v5h-2zM11 17h2v5h-2zM9 8h6v8H9zM1 9h6v6H1zM17 9h6v6h-6zM7 11h2v2H7zM15 11h2v2h-2z',
		phenomena: 'M17 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 7L2 13l10-2zM13 12L4 21l11-8z'
	};
</script>

<script lang="ts">
	import { dateOf } from '$lib/data/orbitalVelocity/calendar';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { ANOMALIES } from '$lib/data/orbitalVelocity/anomalies';
	import { LICENSES } from '$lib/data/orbitalVelocity/prices';
	import { STANDING_LIMIT, standingName } from '$lib/data/orbitalVelocity/record';
	import { SANDBOX_DOINGS, SANDBOX_TESTS } from '$lib/data/orbitalVelocity/sandbox';
	import { RANDOM_MISSIONS, SET_MISSIONS } from '$lib/data/orbitalVelocity/sandboxMissions';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import type {
		FactionId,
		LicenseId,
		SandboxPilot,
		SandboxScene
	} from '$lib/types/orbitalVelocity';
	import type { RunOrder, TimeControl } from './timeControl.svelte';
	import Segmented from './ui/Segmented.svelte';
	import Toggle from './ui/Toggle.svelte';
	import TuneSlider from './ui/TuneSlider.svelte';

	/** The numbers with a button of their own. */
	const QUICK = [1, 2, 3, 5, 10, 15];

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
		scene: SandboxScene | null;
		time: TimeControl;
		/** Runs ahead, only in this window. */
		onrun: (order: RunOrder) => void;
		/** What the pilot has now. */
		pilot: SandboxPilot;
		onpilot: (change: Partial<SandboxPilot> & { reset?: boolean }) => void;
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
		now,
		onsend,
		others,
		onjoin,
		onspawn,
		onkill,
		onchange,
		onrepair,
		ondestroy,
		onoutfit,
		onclose
	}: Props = $props();

	const byName = Object.values(SHIPS).toSorted((a, b) => a.name.localeCompare(b.name));
	const groups = [
		{ label: 'Ships', ships: byName.filter(({ special }) => !special) },
		{ label: 'Special ships', ships: byName.filter(({ special }) => special) }
	];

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

	const within = (value: number | null, low: number, high: number) =>
		Math.max(low, Math.min(high, Math.round(value ?? low)));

	function spawn(event: SubmitEvent) {
		event.preventDefault();
		picked.count = within(picked.count, 1, SPAWN_LIMITS.count);
		onspawn({ ...picked });
	}

	const people = SPECIAL_PILOTS.toSorted((a, b) => a.name.localeCompare(b.name));

	/** The standing on the slider, until the pilot has it. */
	let dragged = $state<number | null>(null);
	let standing = $derived(dragged ?? Math.round(pilot.standing[rated.faction] ?? 0));
	let sending: ReturnType<typeof setTimeout> | undefined;
	$effect(() => {
		if (pilot.standing) dragged = null;
	});

	/** Sent once the slider has rested, as every change is saved. */
	function setStanding(level: number) {
		dragged = within(level, -STANDING_LIMIT, STANDING_LIMIT);
		const change = { standing: { [rated.faction]: dragged } };
		clearTimeout(sending);
		sending = setTimeout(() => onpilot(change), 250);
	}

	/** Sends a number that was typed in, or puts back the one there was if it isn't one. */
	function typed(key: 'credits' | 'day', input: HTMLInputElement) {
		const least = Number(input.min);
		if (Number.isNaN(input.valueAsNumber)) input.value = String(pilot[key]);
		else onpilot({ [key]: within(input.valueAsNumber, least, Number(input.max)) });
	}

	const holdLicense = (id: LicenseId, held: boolean) =>
		onpilot({
			licenses: held ? [...pilot.licenses, id] : pilot.licenses.filter((other) => other !== id)
		});

	function join(count: number) {
		const { lag, drops } = LINKS[guest.link];
		onjoin({ count, doing: guest.doing, lag, drops, ...(guest.ship && { ship: guest.ship }) });
	}

	const startMission = () =>
		onsend({ do: 'mission', what: wanted.what, ...(wanted.chased && { hunter: true }) });
</script>

<div class="game-frame game-sidebar" role="region" aria-label="Sandbox">
	<div class="flex items-start justify-between gap-2">
		<h2 class="game-title game-title-small">Sandbox</h2>
		<button
			class="game-btn-secondary game-btn-icon"
			aria-label="Close"
			title="Close"
			onclick={onclose}>✕</button
		>
	</div>
	<div class="game-streak mb-2" aria-hidden="true"></div>
	<div class="flex min-h-0 grow flex-col gap-2 overflow-y-auto pr-2">
		<div class="grid grid-cols-3 gap-2" role="group" aria-label="Show one of each">
			{#each SANDBOX_TESTS as { id, label, title } (id)}
				<button
					class="game-btn-secondary inline-flex gap-2 px-1"
					title="{title}, in place of whatever is here"
					onclick={() => onsend({ do: 'test', what: id })}
				>
					<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class="size-5 shrink-0">
						<path d={ICONS[id]} />
					</svg>
					{label}
				</button>
			{/each}
		</div>
		<div class="grid grid-cols-4 gap-2">
			<button
				class="game-btn-secondary game-btn-small px-1"
				title="Fits everything here in the view"
				onclick={() => onsend({ do: 'view', ids: 'all' })}>See all</button
			>
			<button
				class="game-btn-secondary game-btn-small px-1"
				title="Moves the view back to your ship"
				onclick={() => onsend({ do: 'view' })}>My ship</button
			>
			<button
				class="game-btn-secondary game-btn-small px-1"
				title="Takes away spawned ships and wrecks, and puts placed ships back where they were"
				onclick={() => onsend({ do: 'reset' })}>Reset</button
			>
			<button
				class="game-btn-danger game-btn-small px-1"
				title="Takes everything away"
				onclick={() => onsend({ do: 'clear' })}>Clear all</button
			>
		</div>

		<div class="mt-1 flex items-center justify-between gap-2">
			<h3 class="game-heading m-0 grow">Time</h3>
			{#if time.busy}
				<span class="shrink-0 text-white tabular-nums">{Math.floor(time.done)} s ahead</span>
				<button class="game-btn-secondary game-btn-small" onclick={() => time.stop()}>Stop</button>
			{/if}
		</div>
		<Segmented
			label="Speed"
			options={SPEEDS}
			value={time.speed}
			onpick={(speed) => time.setSpeed(speed)}
		/>
		<div class="grid grid-cols-4 gap-2" role="group" aria-label="Skip ahead">
			{#each AHEAD as { label, title, order } (label)}
				<button
					class="game-btn-secondary game-btn-small px-1"
					{title}
					disabled={time.busy}
					onclick={() => onrun(order)}>{label}</button
				>
			{/each}
		</div>

		<h3 class="game-heading mt-1 mb-0">Anomalies</h3>
		<div class="grid grid-cols-4 gap-2">
			{#each Object.entries(ANOMALIES) as [what, { name, description }] (what)}
				<button
					class="game-btn-secondary game-btn-small px-1"
					title={description}
					onclick={() => onsend({ do: 'anomaly', what })}>{name}</button
				>
			{/each}
		</div>

		<h3 class="game-heading mt-1 mb-0">Mission</h3>
		<div class="flex gap-2">
			<select class="game-field min-w-0 grow" aria-label="Mission" bind:value={wanted.what}>
				<optgroup label="Made up">
					{#each Object.entries(RANDOM_MISSIONS) as [id, label] (id)}
						<option value={id}>{label}</option>
					{/each}
				</optgroup>
				<optgroup label="Written">
					{#each Object.entries(SET_MISSIONS) as [id, label] (id)}
						<option value={id}>{label}</option>
					{/each}
				</optgroup>
			</select>
			<button
				class="game-btn-primary"
				title="Copies the mission’s places here, a screen apart, in place of whatever is here"
				onclick={startMission}>Set up</button
			>
		</div>
		<div class="flex flex-wrap items-center justify-between gap-2">
			<Toggle
				label="Pirates come after you"
				checked={wanted.chased}
				onchange={(on) => (wanted.chased = on)}
			/>
			<div class="flex gap-2">
				<button
					class="game-btn-secondary game-btn-small"
					title="The same mission from the beginning"
					disabled={!scene?.mission}
					onclick={() => onsend({ do: 'restart' })}>Restart</button
				>
				<button
					class="game-btn-secondary game-btn-small"
					title="Lets a day go by, for deadlines"
					onclick={() => onsend({ do: 'days', count: 1 })}>+1 day</button
				>
			</div>
		</div>
		{#if scene?.mission}
			<p class="m-0 truncate text-white" title={scene.mission.offer.title}>
				{scene.mission.offer.title}
			</p>
		{/if}

		<h3 class="game-heading mt-1 mb-0">Ships</h3>
		<form class="flex flex-col gap-2" onsubmit={spawn}>
			<div class="grid grid-cols-2 gap-2">
				<select class="game-field" aria-label="Ship" bind:value={picked.ship}>
					{#each groups as { label, ships } (label)}
						<optgroup {label}>
							{#each ships as { id, name } (id)}
								<option value={id}>{name}</option>
							{/each}
						</optgroup>
					{/each}
				</select>
				<select class="game-field" aria-label="Faction" bind:value={picked.faction}>
					{#each Object.values(FACTIONS) as { id, name } (id)}
						<option value={id}>{name}</option>
					{/each}
					<option value={null}>No faction</option>
				</select>
			</div>
			<Segmented
				label="What they do"
				options={SPAWN_STANCES}
				value={picked.stance}
				onpick={(id) => (picked.stance = id)}
			/>
			<Segmented
				label="How they arrive"
				options={SPAWN_ARRIVALS}
				value={picked.arrival}
				onpick={(id) => (picked.arrival = id)}
			/>
			<TuneSlider
				id="sandbox-distance"
				control={{ label: 'Distance', min: 0, max: SPAWN_LIMITS.distance, step: 50 }}
				value={picked.distance}
				onchange={(distance) => (picked.distance = within(distance, 0, SPAWN_LIMITS.distance))}
				onrelease={() => {}}
			/>
			<div class="flex gap-2" role="group" aria-label="Make">
				{#each QUICK as count (count)}
					<button
						class="game-btn-secondary min-w-0 flex-1 px-0 text-lg"
						type="button"
						aria-label="Make {count}"
						onclick={() => onspawn({ ...picked, count })}>{count}</button
					>
				{/each}
				<input
					class="game-field w-16"
					type="number"
					aria-label="How many"
					min="1"
					max={SPAWN_LIMITS.count}
					bind:value={picked.count}
				/>
				<button class="game-btn-primary" type="submit">Make</button>
			</div>
			<div class="flex gap-2">
				<select class="game-field min-w-0 grow" aria-label="Named pilot" bind:value={person.id}>
					{#each people as { id, name, ship } (id)}
						<option value={id}>{name} · {SHIPS[ship].name}</option>
					{/each}
				</select>
				<button
					class="game-btn-secondary"
					type="button"
					title="This pilot jumps in with any escorts and goes about their business, as in the game"
					onclick={() => onsend({ do: 'visit', pilot: person.id })}>Bring in</button
				>
			</div>
			<div class="grid grid-cols-3 gap-2">
				{#each SPAWN_KILLS as { id, label, title } (id)}
					<button
						class="game-btn-danger game-btn-small"
						type="button"
						{title}
						onclick={() => onkill(id)}>{label}</button
					>
				{/each}
			</div>
		</form>
		<div class="flex flex-wrap gap-x-5 gap-y-2">
			<Toggle
				label="Traffic"
				kind="switch"
				checked={!!scene?.traffic}
				onchange={(traffic) => onsend({ do: 'setting', traffic })}
			/>
			<Toggle
				label="Raid by heavy hunters"
				kind="switch"
				checked={!!scene?.raid}
				onchange={(raid) => onsend({ do: 'setting', raid })}
			/>
		</div>

		<div class="mt-1 flex items-center justify-between gap-2">
			<h3 class="game-heading m-0 grow">Simulated players</h3>
			<span class="shrink-0 text-white tabular-nums">{Math.max(0, others)} here</span>
		</div>
		<div class="grid grid-cols-2 gap-2">
			<select class="game-field" aria-label="What they do" bind:value={guest.doing}>
				{#each Object.entries(SANDBOX_DOINGS) as [id, label] (id)}
					<option value={id}>{label}</option>
				{/each}
			</select>
			<select class="game-field" aria-label="Their connection" bind:value={guest.link}>
				{#each Object.entries(LINKS) as [id, { label }] (id)}
					<option value={id}>{label}</option>
				{/each}
			</select>
		</div>
		<div class="flex gap-2">
			<select class="game-field min-w-0 grow" aria-label="Their ship" bind:value={guest.ship}>
				<option value="">Different ships</option>
				{#each byName.filter(({ flags }) => !flags.stationary) as { id, name } (id)}
					<option value={id}>{name}</option>
				{/each}
			</select>
			{#each [1, 5, 10] as count (count)}
				<button class="game-btn-secondary px-3" aria-label="Add {count}" onclick={() => join(count)}
					>+{count}</button
				>
			{/each}
			<button
				class="game-btn-danger game-btn-small"
				title="Every simulated player leaves"
				disabled={!scene?.players.length}
				onclick={() => onsend({ do: 'leave' })}>All leave</button
			>
		</div>

		<div class="mt-1 flex items-center justify-between gap-2">
			<h3 class="game-heading m-0 grow">Pilot</h3>
			<button
				class="game-btn-secondary game-btn-small"
				title="Back to what a new pilot has"
				onclick={() => onpilot({ reset: true })}>New pilot</button
			>
		</div>
		<div class="grid grid-cols-2 gap-2">
			<label class="flex items-center gap-2">
				<span class="game-label">Credits</span>
				<input
					class="game-field w-full min-w-0"
					type="number"
					min="0"
					max="1000000000"
					step="any"
					value={pilot.credits}
					onchange={(e) => typed('credits', e.currentTarget)}
				/>
			</label>
			<label class="flex items-center gap-2" title={dateOf(pilot.day)}>
				<span class="game-label">Day</span>
				<input
					class="game-field w-full min-w-0"
					type="number"
					min="1"
					max="100000"
					value={pilot.day}
					onchange={(e) => typed('day', e.currentTarget)}
				/>
			</label>
		</div>
		<div class="flex items-center gap-2">
			<select class="game-field min-w-0 grow" aria-label="Standing with" bind:value={rated.faction}>
				{#each Object.values(FACTIONS) as { id, name } (id)}
					<option value={id}>{name}</option>
				{/each}
			</select>
			<span class="shrink-0 text-white">{standingName(standing)}</span>
		</div>
		<TuneSlider
			id="sandbox-standing"
			control={{ label: 'Standing', min: -STANDING_LIMIT, max: STANDING_LIMIT, step: 1 }}
			value={standing}
			onchange={setStanding}
			onrelease={() => {}}
		/>
		<div class="flex flex-wrap gap-x-5 gap-y-2">
			{#each Object.entries(LICENSES) as [id, { name }] (id)}
				<Toggle
					label={name}
					checked={pilot.licenses.includes(id as LicenseId)}
					onchange={(held) => holdLicense(id as LicenseId, held)}
				/>
			{/each}
		</div>

		<h3 class="game-heading mt-1 mb-0">Your ship</h3>
		<div class="grid grid-cols-3 gap-2">
			<button class="game-btn-secondary game-btn-small" onclick={onchange}>Change</button>
			<button class="game-btn-secondary game-btn-small" onclick={onrepair}>Repair</button>
			<button class="game-btn-secondary game-btn-small" onclick={onoutfit}>Outfit</button>
		</div>
		<div class="grid grid-cols-2 gap-2">
			<button
				class="game-btn-danger game-btn-small"
				title="Blows up your ship, as it’s fitted"
				onclick={() => ondestroy(false)}>Destroy</button
			>
			<button
				class="game-btn-danger game-btn-small"
				title="Blows up your ship as if it had an escape pod"
				onclick={() => ondestroy(true)}>Destroy with pod</button
			>
		</div>
		<dl class="mt-auto mb-0 grid grid-cols-3 gap-x-5 pt-1">
			{#each numbers as [label, value] (label)}
				<div class="flex items-baseline justify-between gap-2">
					<dt class="game-label">{label}</dt>
					<dd class="m-0 text-white tabular-nums">{value}</dd>
				</div>
			{/each}
		</dl>
	</div>
</div>
