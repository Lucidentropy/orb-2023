<script lang="ts" module>
	import type { FactionId } from '$lib/types/orbitalVelocity';

	/** What was picked last, kept while the window is closed. */
	const rated = $state<{ faction: FactionId }>({ faction: 'blue' });
	const more = $state({
		open: false,
		counted: 'cargo:food',
		had: 'helmets:',
		escort: 'fighter' as ShipClassId
	});
</script>

<script lang="ts">
	import { AILMENTS } from '$lib/data/orbitalVelocity/ailments';
	import { dateOf } from '$lib/data/orbitalVelocity/calendar';
	import { CREW, CREW_IDS, SEASONED } from '$lib/data/orbitalVelocity/crew';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { GOODS } from '$lib/data/orbitalVelocity/goods';
	import { ACHIEVEMENTS, DEEDS, MILESTONES } from '$lib/data/orbitalVelocity/deeds';
	import { EARNED_HELMETS, HELMETS } from '$lib/data/orbitalVelocity/helmets';
	import { canEscort, ESCORTS } from '$lib/data/orbitalVelocity/hiredEscorts';
	import { LANGUAGES } from '$lib/data/orbitalVelocity/languages';
	import { STORY_STEPS } from '$lib/data/orbitalVelocity/missionStories';
	import { OUTFITS } from '$lib/data/orbitalVelocity/outfits';
	import { LICENSES } from '$lib/data/orbitalVelocity/prices';
	import { RECORD_GROUPS, STANDING_LIMIT, standingName } from '$lib/data/orbitalVelocity/record';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { surveyedPlanet } from '$lib/data/orbitalVelocity/survey';
	import { SYSTEMS } from '$lib/data/orbitalVelocity/systems';
	import type {
		AilmentKind,
		CrewId,
		LicenseId,
		SandboxCondition,
		SandboxPilot,
		ShipClassId
	} from '$lib/types/orbitalVelocity';
	import SandboxCosmetics from './SandboxCosmetics.svelte';
	import Toggle from './ui/Toggle.svelte';
	import TuneSlider from './ui/TuneSlider.svelte';

	interface Props {
		/** What the pilot has now. */
		pilot: SandboxPilot;
		onpilot: (change: Record<string, unknown>) => void;
		ship: Record<'shield' | 'hull' | 'fuel' | 'heat', number>;
		oncondition: (condition: SandboxCondition) => void;
		onchange: () => void;
		onrepair: () => void;
		/** Jumps out and back, or calls that off. */
		onjump: () => void;
		/** Destroys the pilot's ship, with an escape pod aboard or whatever it's fitted with. */
		ondestroy: (pod: boolean) => void;
		onoutfit: () => void;
	}

	let {
		pilot,
		onpilot,
		ship,
		oncondition,
		onchange,
		onrepair,
		onjump,
		ondestroy,
		onoutfit
	}: Props = $props();

	const STATES = [
		{ id: 'shield', label: 'Shield (%)' },
		{ id: 'hull', label: 'Hull (%)' },
		{ id: 'fuel', label: 'Fuel (%)' },
		{ id: 'heat', label: 'Heat (%)' }
	] as const;
	const LASTS = 20;

	/** The standing on the slider, until the pilot has it. */
	let dragged = $state<number | null>(null);
	let standing = $derived(dragged ?? Math.round(pilot.standing[rated.faction] ?? 0));
	let sending: ReturnType<typeof setTimeout> | undefined;
	$effect(() => {
		if (pilot.standing) dragged = null;
	});

	/** Sent once the slider has rested, as every change is saved. */
	function setStanding(level: number) {
		dragged = Math.round(level);
		const change = { standing: { [rated.faction]: dragged } };
		clearTimeout(sending);
		sending = setTimeout(() => onpilot(change), 250);
	}

	/** Sends a number that was typed in, or puts back the one there was if it isn't one. */
	function typed(key: 'credits' | 'day', input: HTMLInputElement) {
		const least = Number(input.min);
		if (Number.isNaN(input.valueAsNumber)) input.value = String(pilot[key]);
		else
			onpilot({
				[key]: Math.round(Math.max(least, Math.min(Number(input.max), input.valueAsNumber)))
			});
	}

	const holdLicense = (id: LicenseId, held: boolean) =>
		onpilot({
			licenses: held ? [...pilot.licenses, id] : pilot.licenses.filter((other) => other !== id)
		});

	type Choice = { group: string; items: [string, string][] };

	const COUNTED: Choice[] = [
		{
			group: 'Cargo, in tons',
			items: Object.values(GOODS).map(({ id, name }) => [`cargo:${id}`, name])
		},
		{
			group: 'Languages, 0 to 100',
			items: Object.entries(LANGUAGES).map(([id, { name }]) => [`languages:${id}`, name])
		},
		{
			group: 'Crew, in days aboard',
			items: CREW_IDS.map((id) => [`crew:${id}`, CREW[id].name])
		},
		...RECORD_GROUPS.map(({ heading, counts }) => ({
			group: heading,
			items: counts.map(([id, label]): [string, string] => [`record:${id}`, label])
		})),
		{
			group: 'Achievements so far',
			items: Object.values(DEEDS).flatMap(({ by, name }): [string, string][] =>
				'run' in by ? [[`runs:${by.run}`, name ?? by.run]] : []
			)
		}
	];

	const places = SYSTEMS.flatMap((system) =>
		system.objects.map(({ id, kind, name, landable }) => ({
			id,
			kind,
			landable,
			name: `${name}, ${system.name}`
		}))
	);
	const HAD: Choice[] = [
		{
			group: 'Helmets',
			items: EARNED_HELMETS.map((id) => [`helmets:${id}`, HELMETS[id].name])
		},
		{
			group: 'Crew',
			items: CREW_IDS.map((id) => [`crew:${id}`, CREW[id].name])
		},
		{
			group: 'Achievements and milestones',
			items: [...ACHIEVEMENTS, ...MILESTONES].map(({ id, name, how }) => [
				`deeds:${id}`,
				name ?? how
			])
		},
		{
			group: 'Story steps done',
			items: STORY_STEPS.map(({ id }) => [`bits:${id}`, id.replace('-', ' ')])
		},
		{
			group: 'Planets surveyed',
			items: places
				.filter(({ id }) => surveyedPlanet(id))
				.map(({ id, name }) => [`surveys:${id}`, name])
		},
		{
			group: 'Stations that pay tribute',
			items: places
				.filter(({ kind, landable }) => kind === 'station' && landable)
				.map(({ id, name }) => [`dominated:${id}`, name])
		},
		{
			group: 'Spare equipment',
			items: Object.entries(OUTFITS).map(([id, { name }]) => [`spares:${id}`, name])
		}
	];

	const escorting = Object.values(SHIPS)
		.filter(({ id }) => canEscort(id))
		.toSorted((a, b) => a.name.localeCompare(b.name));

	const split = (choice: string) => {
		const at = choice.indexOf(':');
		return [choice.slice(0, at) as keyof SandboxPilot, choice.slice(at + 1)] as const;
	};

	let count = $derived.by(() => {
		const [key, id] = split(more.counted);
		const counts = key === 'crew' ? pilot.crew.days : pilot[key];
		return (counts as Record<string, number>)[id] ?? 0;
	});

	function setCount(input: HTMLInputElement) {
		const [key, id] = split(more.counted);
		if (Number.isNaN(input.valueAsNumber)) input.value = String(count);
		else if (key === 'crew')
			setCrew(id as CrewId, Math.max(0, Math.min(SEASONED, Math.round(input.valueAsNumber))));
		else onpilot({ [key]: { [id]: Math.max(0, Math.round(input.valueAsNumber)) } });
	}

	const idOf = (one: string | { id: string }) => (typeof one === 'string' ? one : one.id);
	const listOf = (key: keyof SandboxPilot) =>
		(key === 'crew' ? Object.keys(pilot.crew.days) : pilot[key]) as (string | { id: string })[];

	/** Has someone in the crew with this many days behind them, or not at all. */
	function setCrew(id: CrewId, days: number | null) {
		const { crew } = pilot;
		const others = { ...crew.days };
		delete others[id];
		const seats = crew.seats.filter((one) => one !== id);
		onpilot({
			crew:
				days === null
					? { ...crew, days: others, seats }
					: { ...crew, days: { ...others, [id]: days }, seats: [...seats, id].slice(0, 5) }
		});
	}
	let has = $derived.by(() => {
		const [key, id] = split(more.had);
		return !!id && listOf(key).some((one) => idOf(one) === id);
	});

	function setHas(on: boolean) {
		const [key, id] = split(more.had);
		if (key === 'crew') return setCrew(id as CrewId, on ? 0 : null);
		const others = listOf(key).filter((one) => idOf(one) !== id);
		onpilot({ [key]: on ? [...others, key === 'spares' ? { id } : id] : others });
	}

	const asked = ({ shipClass, name, faction, jumps }: SandboxPilot['escorts'][number]) => ({
		ship: shipClass,
		name,
		...(faction && { faction }),
		...(jumps && { jumps })
	});
</script>

{#snippet choices(list: Choice[])}
	{#each list as { group, items } (group)}
		<optgroup label={group}>
			{#each items as [id, label] (id)}
				<option value={id}>{label}</option>
			{/each}
		</optgroup>
	{/each}
{/snippet}

<h3 class="game-heading m-0" id="sandbox-tool-condition" tabindex="-1">Ship condition</h3>
<div class="grid grid-cols-4 gap-2">
	<button class="game-btn-secondary game-btn-small" onclick={onchange}>Change</button>
	<button class="game-btn-secondary game-btn-small" onclick={onrepair}>Repair</button>
	<button class="game-btn-secondary game-btn-small" onclick={onoutfit}>Outfit</button>
	<button
		class="game-btn-secondary game-btn-small"
		title="Jumps to hyperspace and back to where you are, without using fuel. Again calls it off"
		onclick={onjump}>Jump</button
	>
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
<div class="grid grid-cols-2 gap-x-5">
	{#each STATES as { id, label } (id)}
		<TuneSlider
			id="sandbox-{id}"
			control={{ label, min: 0, max: 100, step: 1 }}
			value={Math.round(ship[id] * 100)}
			onchange={(share) => oncondition({ [id]: Math.max(0, Math.min(100, share)) / 100 })}
			onrelease={() => {}}
		/>
	{/each}
</div>
<h3 class="game-heading m-0" id="sandbox-tool-ailments" tabindex="-1">Damage &amp; ailments</h3>
<div class="grid grid-cols-3 gap-2" role="group" aria-label="Apply ship damage or ailments">
	{#each Object.entries(AILMENTS) as [kind, { name, about }] (kind)}
		<button
			class="game-btn-secondary game-btn-small px-1"
			title="{about} For {LASTS} seconds"
			onclick={() => oncondition({ ailments: { [kind as AilmentKind]: LASTS } })}>{name}</button
		>
	{/each}
	<button
		class="game-btn-secondary game-btn-small px-1"
		title="The hull burns for {LASTS} seconds"
		onclick={() => oncondition({ fire: LASTS })}>On fire</button
	>
	<button
		class="game-btn-secondary game-btn-small px-1"
		title="Every part of the ship at 30%, with the hull as it is"
		onclick={() =>
			oncondition({
				parts: { engines: 0.3, steering: 0.3, weapons: 0.3, generator: 0.3, internals: 0.3 }
			})}>Worn parts</button
	>
</div>

<div class="mt-1 flex items-center justify-between gap-2">
	<h3 class="game-heading m-0 grow" id="sandbox-tool-pilot" tabindex="-1">Pilot</h3>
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

<SandboxCosmetics cosmetics={pilot.cosmetics} onchange={(cosmetics) => onpilot({ cosmetics })} />

<button
	class="game-btn-secondary game-btn-small self-start"
	id="sandbox-tool-inventory"
	aria-expanded={more.open}
	onclick={() => (more.open = !more.open)}>{more.open ? '−' : '+'} Cargo, escorts, history</button
>
{#if more.open}
	<div class="flex gap-2">
		<select class="game-field min-w-0 grow" aria-label="What to set" bind:value={more.counted}>
			{@render choices(COUNTED)}
		</select>
		<input
			class="game-field w-28 shrink-0"
			type="number"
			aria-label="How much"
			min="0"
			value={count}
			onchange={(e) => setCount(e.currentTarget)}
		/>
	</div>
	<div class="flex items-center gap-2">
		<select class="game-field min-w-0 grow" aria-label="What the pilot has" bind:value={more.had}>
			<option value="helmets:">Helmets, story, surveys, spares…</option>
			{@render choices(HAD)}
		</select>
		<div class="shrink-0">
			<Toggle label="Has it" checked={has} disabled={more.had === 'helmets:'} onchange={setHas} />
		</div>
	</div>
	<div class="flex items-center gap-2">
		<select class="game-field min-w-0 grow" aria-label="Escort" bind:value={more.escort}>
			{#each escorting as { id, name } (id)}
				<option value={id}>{name}</option>
			{/each}
		</select>
		<button
			class="game-btn-secondary game-btn-small"
			disabled={pilot.escorts.length >= ESCORTS.most}
			onclick={() => onpilot({ escorts: [...pilot.escorts.map(asked), { ship: more.escort }] })}
			>Add escort</button
		>
		<button
			class="game-btn-danger game-btn-small"
			disabled={!pilot.escorts.length}
			onclick={() => onpilot({ escorts: [] })}>Send off {pilot.escorts.length || ''}</button
		>
	</div>
{/if}
