<script module lang="ts">
	import { planetLook } from '$lib/data/orbitalVelocity/lookTuning';
	import { phenomenonLook } from '$lib/data/orbitalVelocity/phenomena';
	import { objectProps } from '$lib/data/orbitalVelocity/objectTuning';
	import { setOrbit } from '$lib/data/orbitalVelocity/orbits';
	import { stationLook } from '$lib/data/orbitalVelocity/stationTuning';
	import { SYSTEMS } from '$lib/data/orbitalVelocity/systems';
	import type {
		DefenseTurret,
		ObjectOrbit,
		ObjectProps,
		PhenomenonLook,
		PlanetLook,
		StarSystem,
		StationLook,
		SystemObject
	} from '$lib/types/orbitalVelocity';

	interface Edited {
		props: ObjectProps;
		look: PlanetLook | StationLook | PhenomenonLook;
		orbit: ObjectOrbit | null;
		/** Only stations have any. */
		defenses: DefenseTurret[];
	}

	function lookOf(object: SystemObject): Edited['look'] {
		if (object.kind === 'planet') return planetLook(object);
		return object.kind === 'station' ? stationLook(object) : phenomenonLook(object);
	}

	const edited = (object: SystemObject): Edited => ({
		props: objectProps(object),
		look: lookOf(object),
		orbit: object.orbit && { ...object.orbit },
		defenses: object.kind === 'station' ? structuredClone(object.defenses ?? []) : []
	});

	/** What's in the file, as the systems themselves change while editing. */
	const saved = $state<Record<string, Edited>>(
		Object.fromEntries(
			SYSTEMS.flatMap(({ objects }) => objects.map((object) => [object.id, edited(object)]))
		)
	);

	/** Notes a new object as saved, once it has been added to its file. */
	export function addSaved(object: SystemObject) {
		saved[object.id] = edited(object);
	}

	/** Notes an object's new orbit as saved, but not what else may have been changed about it. */
	function addSavedOrbit(object: SystemObject) {
		const { orbit, props } = edited(object);
		const before = saved[object.id];
		saved[object.id] = { ...before, orbit, props: { ...before.props, x: props.x, y: props.y } };
	}
</script>

<script lang="ts">
	import { AXIS_CONTROL, OBJECT_FIELDS } from '$lib/data/orbitalVelocity/objectTuning';
	import LookEditor from './LookEditor.svelte';
	import OrbitEditor from './OrbitEditor.svelte';
	import PhenomenonEditor from './PhenomenonEditor.svelte';
	import { randomLook } from '$lib/orbitalVelocity/randomLook';
	import { randomProps, randomStationLook } from './randomize';
	import { setRemoved } from './removeObject';
	import { saveTuning } from './saveTuning';
	import StationLookEditor from './StationLookEditor.svelte';
	import TunePanel from './ui/TunePanel.svelte';
	import TuneSlider from './ui/TuneSlider.svelte';
	import TuneTabs from './ui/TuneTabs.svelte';
	import { DEFENSE_NUMBERS, newTurret } from '$lib/data/orbitalVelocity/defenses';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { WEAPONS } from '$lib/data/orbitalVelocity/weapons';
	import { OUTFITS } from '$lib/data/orbitalVelocity/outfits';

	interface Props {
		system: StarSystem;
		object: SystemObject;
		/** Goes up whenever an object changes, as the objects themselves aren't reactive. */
		revision: number;
		onselect: (object: SystemObject) => void;
		/** Called after every change made here. */
		onedit: () => void;
		/** Called once the object has been taken out of the system. */
		onremoved: (object: SystemObject) => void;
		/** ID of where the ship is landed, which has to stay. */
		landed: string | null;
		/** Called when a control is let go, so the keys fly the ship again. */
		onrelease: () => void;
		/** Part of a bigger panel, rather than a panel of its own. */
		inline?: boolean;
	}

	let {
		system,
		object,
		revision,
		onselect,
		onedit,
		onremoved,
		landed,
		onrelease,
		inline = false
	}: Props = $props();

	let tab = $state<'object' | 'orbit' | 'look' | 'defenses'>('object');

	let current = $derived.by<Edited>(() => {
		void revision;
		return edited(object);
	});
	let values = $derived(current.props);
	let look = $derived(current.look);
	let savedLook = $derived(saved[object.id].look);
	let changed = $derived(JSON.stringify(current) !== JSON.stringify(saved[object.id]));
	/** The part being edited, which is all that Reset and Randomize change. */
	let part = $derived<keyof Edited>(tab === 'object' ? 'props' : tab);
	let resettable = $derived(
		JSON.stringify(current[part]) !== JSON.stringify(saved[object.id][part])
	);
	/** An orbit decides where the object is. */
	let fields = $derived(
		OBJECT_FIELDS.filter(([key]) => !current.orbit || (key !== 'x' && key !== 'y'))
	);
	let options = $derived(
		system.objects.map((each) => ({
			id: each.id,
			name: (each === object ? values.name : each.name) || each.id
		}))
	);

	/** Changes one turret, or takes it away when `changes` is null. */
	function changeTurret(index: number, changes: Partial<DefenseTurret> | null) {
		const turrets = edited(object).defenses;
		if (changes) Object.assign(turrets[index], changes);
		else turrets.splice(index, 1);
		apply({ defenses: turrets });
	}

	function addTurret() {
		if (object.kind !== 'station') return;
		apply({
			defenses: [...edited(object).defenses, newTurret(object, edited(object).defenses.length)]
		});
	}

	function apply(changes: Partial<ObjectProps> | Edited['look'] | Pick<Edited, 'defenses'>) {
		Object.assign(object, changes);
		onedit();
	}

	function changeOrbit(orbit: ObjectOrbit | null) {
		setOrbit(object, orbit);
		onedit();
	}

	function reset() {
		const { props, look, orbit, defenses } = $state.snapshot(saved[object.id]) as Edited;
		if (part === 'orbit') changeOrbit(orbit);
		else if (part === 'defenses') apply({ defenses });
		else if (part === 'look') apply(look);
		else {
			// An orbit decides where the object is, so its own place can wait until that ends.
			const { orbit: current } = object;
			setOrbit(object, null);
			apply(props);
			if (current) changeOrbit(current);
		}
	}

	/** Leaves the axis alone if it would end up pointing nowhere. */
	function turnAxis(index: number, value: number) {
		const axis: ObjectProps['axis'] = [...values.axis];
		axis[index] = value;
		if (axis.some((part) => part !== 0)) apply({ axis });
	}

	function randomize() {
		if (part === 'props') apply(randomProps(object));
		else if (object.kind === 'planet') apply(randomLook(object));
		else if (object.kind === 'station') apply(randomStationLook(object));
	}

	/** The object that was asked about, so picking another one takes the question back. */
	let removing = $state.raw<SystemObject | null>(null);
	let refusal = $state('');

	async function remove() {
		refusal = '';
		try {
			const moved = await setRemoved(system, object, true);
			moved.forEach(addSavedOrbit);
			onremoved(object);
		} catch (err) {
			refusal = err instanceof Error ? err.message : 'That failed.';
		}
		removing = null;
	}

	async function save() {
		const { id } = object;
		const sent = edited(object);
		await saveTuning('objects', { id, ...sent });
		saved[id] = sent;
	}
</script>

<TunePanel
	title="Objects"
	{inline}
	noun="object"
	{options}
	selected={object.id}
	onselect={(id) => {
		onselect(system.objects.find((each) => each.id === id)!);
		onrelease();
	}}
	{changed}
	problem={!values.name.trim()
		? 'Needs a name'
		: !values.description.trim()
			? 'Needs a description'
			: ''}
	onsave={save}
	{resettable}
	onrandomize={tab === 'orbit' ||
	tab === 'defenses' ||
	(tab === 'look' && object.kind === 'phenomenon')
		? undefined
		: randomize}
	onreset={reset}
>
	<TuneTabs
		tabs={[
			['object', 'Object'],
			['orbit', 'Orbit'],
			['look', 'Look'],
			...(object.kind === 'station' ? [['defenses', 'Defenses'] as const] : [])
		]}
		bind:tab
	/>
	{#if tab === 'look' && 'surface' in look && 'surface' in savedLook}
		<LookEditor {look} saved={savedLook} onchange={apply} {onrelease} />
	{:else if tab === 'look' && 'powered' in look && object.kind === 'station'}
		<StationLookEditor stationClass={object.stationClass} {look} onchange={apply} {onrelease} />
	{:else if tab === 'look' && 'phenomenon' in look}
		<PhenomenonEditor {look} onchange={apply} {onrelease} />
	{:else if tab === 'defenses'}
		<p class="m-0 text-orb-muted">
			Gun platforms around this station. They only shoot at rocks until factions take sides.
		</p>
		{#each current.defenses as turret, i (i)}
			<fieldset class="flex flex-col gap-2 border-t border-border-faint pt-2">
				<div class="flex items-center justify-between gap-2">
					<legend class="game-heading">Turret {i + 1}</legend>
					<button class="game-btn-secondary" onclick={() => changeTurret(i, null)}>Remove</button>
				</div>
				<label class="game-labelled">
					Weapon
					<select
						class="game-field"
						value={turret.weapon}
						onchange={(e) =>
							changeTurret(i, { weapon: e.currentTarget.value as DefenseTurret['weapon'] })}
					>
						{#each Object.keys(WEAPONS) as id (id)}
							<option value={id}
								>{Object.values(OUTFITS).find((outfit) => outfit.weapon === id)?.name ?? id}</option
							>
						{/each}
					</select>
				</label>
				<label class="game-labelled">
					Faction
					<select
						class="game-field"
						value={turret.faction}
						onchange={(e) =>
							changeTurret(i, { faction: e.currentTarget.value as DefenseTurret['faction'] })}
					>
						{#each Object.values(FACTIONS) as faction (faction.id)}
							<option value={faction.id}>{faction.name}</option>
						{/each}
					</select>
				</label>
				{#each Object.entries(DEFENSE_NUMBERS) as [key, control] (key)}
					<TuneSlider
						id="turret-{i}-{key}"
						{control}
						value={turret[key as keyof typeof DEFENSE_NUMBERS]}
						onchange={(value) => changeTurret(i, { [key]: value })}
						{onrelease}
					/>
				{/each}
				<label class="game-check">
					<input
						type="checkbox"
						class="game-check-box"
						checked={turret.broken}
						onchange={(e) => changeTurret(i, { broken: e.currentTarget.checked })}
					/>
					Destroyed
				</label>
			</fieldset>
		{/each}
		<button
			class="game-btn-secondary self-start"
			disabled={current.defenses.length >= 24}
			onclick={addTurret}>Add turret</button
		>
	{:else if tab === 'orbit'}
		<OrbitEditor
			{object}
			orbit={current.orbit}
			objects={system.objects}
			onchange={changeOrbit}
			{onrelease}
		/>
	{:else}
		{#each fields as [key, field] (key)}
			{#if field.kind === 'text'}
				<label class="game-labelled">
					{field.label}
					{#if field.long}
						<textarea
							class="game-field"
							rows="3"
							maxlength={field.maxLength}
							value={String(values[key] ?? '')}
							oninput={(e) => apply({ [key]: e.currentTarget.value })}
						></textarea>
					{:else}
						<input
							type="text"
							class="game-field"
							maxlength={field.maxLength}
							value={values[key]}
							oninput={(e) => apply({ [key]: e.currentTarget.value })}
						/>
					{/if}
				</label>
			{:else if field.kind === 'choice'}
				<label class="game-labelled">
					{field.label}
					<select
						class="game-field"
						value={String(values[key] ?? field.usual)}
						onchange={(e) => apply({ [key]: e.currentTarget.value })}
					>
						{#each Object.entries(field.options) as [value, label] (value)}
							<option {value}>{label}</option>
						{/each}
					</select>
				</label>
			{:else if field.kind === 'flag'}
				<label class="game-check">
					<input
						type="checkbox"
						class="game-check-box"
						checked={Boolean(values[key])}
						onchange={(e) => apply({ [key]: e.currentTarget.checked })}
					/>
					{field.label}
				</label>
			{:else if field.kind === 'number'}
				<TuneSlider
					id="edit-{key}"
					control={field}
					value={Number(values[key])}
					onchange={(value) => apply({ [key]: value })}
					{onrelease}
				/>
			{:else}
				{#each field.labels as label, i (label)}
					<TuneSlider
						id="edit-{key}-{i}"
						control={{ label, ...AXIS_CONTROL }}
						value={values.axis[i]}
						onchange={(value) => turnAxis(i, value)}
						{onrelease}
					/>
				{/each}
			{/if}
		{/each}
		<div class="mt-2 flex flex-wrap items-center gap-2 game-rule">
			{#if removing === object}
				<span class="text-white">Remove {values.name}?</span>
				<button class="game-btn-secondary" onclick={remove}>Yes</button>
				<button class="game-btn-secondary" onclick={() => (removing = null)}>No</button>
			{:else}
				<button
					class="game-btn-secondary"
					disabled={landed === object.id || !!object.gateway}
					onclick={() => {
						refusal = '';
						removing = object;
					}}>Remove</button
				>
			{/if}
			<span class="w-full text-orb-muted" role="status">
				{#if refusal}
					{refusal}
				{:else if object.gateway}
					Another system leads here, so it has to stay.
				{:else if landed === object.id}
					Take off first to remove it.
				{:else}
					It can be put back from Add object. Anything orbiting it stays in the system.
				{/if}
			</span>
		</div>
	{/if}
</TunePanel>
