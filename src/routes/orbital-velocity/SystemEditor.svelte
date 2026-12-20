<script module lang="ts">
	import { planetLook } from '$lib/data/orbitalVelocity/lookTuning';
	import { phenomenonLook } from '$lib/data/orbitalVelocity/phenomena';
	import { objectProps } from '$lib/data/orbitalVelocity/objectTuning';
	import { setOrbit } from '$lib/data/orbitalVelocity/orbits';
	import { stationLook } from '$lib/data/orbitalVelocity/stationTuning';
	import { SYSTEMS } from '$lib/data/orbitalVelocity/systems';
	import type {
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
	}

	function lookOf(object: SystemObject): Edited['look'] {
		if (object.kind === 'planet') return planetLook(object);
		return object.kind === 'station' ? stationLook(object) : phenomenonLook(object);
	}

	const edited = (object: SystemObject): Edited => ({
		props: objectProps(object),
		look: lookOf(object),
		orbit: object.orbit && { ...object.orbit }
	});

	/** What's in the file, as the systems themselves change while editing. */
	const saved = $state<Record<string, Edited>>(
		Object.fromEntries(
			SYSTEMS.flatMap(({ objects }) => objects.map((object) => [object.id, edited(object)]))
		)
	);
</script>

<script lang="ts">
	import { AXIS_CONTROL, OBJECT_FIELDS } from '$lib/data/orbitalVelocity/objectTuning';
	import LookEditor from './LookEditor.svelte';
	import OrbitEditor from './OrbitEditor.svelte';
	import PhenomenonEditor from './PhenomenonEditor.svelte';
	import { randomLook } from '$lib/orbitalVelocity/randomLook';
	import { randomProps, randomStationLook } from './randomize';
	import { saveTuning } from './saveTuning';
	import StationLookEditor from './StationLookEditor.svelte';
	import TunePanel from './TunePanel.svelte';
	import TuneSlider from './TuneSlider.svelte';
	import TuneTabs from './TuneTabs.svelte';

	interface Props {
		system: StarSystem;
		object: SystemObject;
		/** Goes up whenever an object changes, as the objects themselves aren't reactive. */
		revision: number;
		onselect: (object: SystemObject) => void;
		/** Called after every change made here. */
		onedit: () => void;
		/** Called when a control is let go, so the keys fly the ship again. */
		onrelease: () => void;
	}

	let { system, object, revision, onselect, onedit, onrelease }: Props = $props();

	let tab = $state<'object' | 'orbit' | 'look'>('object');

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

	function apply(changes: Partial<ObjectProps> | Edited['look']) {
		Object.assign(object, changes);
		onedit();
	}

	function changeOrbit(orbit: ObjectOrbit | null) {
		setOrbit(object, orbit);
		onedit();
	}

	function reset() {
		const { props, look, orbit } = $state.snapshot(saved[object.id]) as Edited;
		if (part === 'orbit') changeOrbit(orbit);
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

	async function save() {
		const { id } = object;
		const sent = edited(object);
		await saveTuning('objects', { id, ...sent });
		saved[id] = sent;
	}
</script>

<TunePanel
	title="Edit objects"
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
	onrandomize={tab === 'orbit' || (tab === 'look' && object.kind === 'phenomenon')
		? undefined
		: randomize}
	onreset={reset}
>
	<TuneTabs
		tabs={[
			['object', 'Object'],
			['orbit', 'Orbit'],
			['look', 'Look']
		]}
		bind:tab
	/>
	{#if tab === 'look' && 'surface' in look && 'surface' in savedLook}
		<LookEditor {look} saved={savedLook} onchange={apply} {onrelease} />
	{:else if tab === 'look' && 'powered' in look && object.kind === 'station'}
		<StationLookEditor stationClass={object.stationClass} {look} onchange={apply} {onrelease} />
	{:else if tab === 'look' && 'phenomenon' in look}
		<PhenomenonEditor {look} onchange={apply} {onrelease} />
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
				<label class="flex flex-col gap-1 text-orb-muted">
					{field.label}
					{#if field.long}
						<textarea
							class="field-input px-2 py-1"
							rows="3"
							maxlength={field.maxLength}
							value={String(values[key])}
							oninput={(e) => apply({ [key]: e.currentTarget.value })}
						></textarea>
					{:else}
						<input
							type="text"
							class="field-input px-2 py-1"
							maxlength={field.maxLength}
							value={values[key]}
							oninput={(e) => apply({ [key]: e.currentTarget.value })}
						/>
					{/if}
				</label>
			{:else if field.kind === 'flag'}
				<label class="check">
					<input
						type="checkbox"
						class="check-input"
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
	{/if}
</TunePanel>
