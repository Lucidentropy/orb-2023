<script module lang="ts">
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import type { ShipClassId, ShipTuning } from '$lib/types/orbitalVelocity';

	function tuned(id: ShipClassId): ShipTuning {
		const { stats, exhaust, look, specs, flags } = SHIPS[id];
		return structuredClone({ stats, exhaust, look, specs, flags });
	}

	/** What's in the files, as `SHIPS` itself changes while tuning. */
	const saved = $state(
		Object.fromEntries(
			(Object.keys(SHIPS) as ShipClassId[]).map((id) => [id, tuned(id)])
		) as Record<ShipClassId, ShipTuning>
	);
</script>

<script lang="ts">
	import {
		EXHAUST_COLORS,
		EXHAUST_NUMBERS,
		FLAGS,
		SPEC_NUMBERS,
		STAT_NUMBERS
	} from '$lib/data/orbitalVelocity/shipTuning';
	import { CARGO_GROUPS, isCargoGroup } from '$lib/data/orbitalVelocity/cargoGroups';
	import type { NumberControl } from '$lib/data/orbitalVelocity/tuning';
	import type { Snippet } from 'svelte';
	import type { FactionId } from '$lib/types/orbitalVelocity';
	import { randomShipLook } from './randomize';
	import { saveTuning } from './saveTuning';
	import ShipLookEditor from './ShipLookEditor.svelte';
	import TuneColor from './ui/TuneColor.svelte';
	import TunePanel from './ui/TunePanel.svelte';
	import TuneSlider from './ui/TuneSlider.svelte';
	import TuneTabs from './ui/TuneTabs.svelte';

	interface Props {
		shipClass: ShipClassId;
		onswap: (id: ShipClassId) => void;
		/** Called when a control is let go, so the keys fly the ship again. */
		onrelease: () => void;
		/** Called with whether the engines should look like they're on, to see them while tuning. */
		onburn: (on: boolean) => void;
		/** Whose markings the ship is shown with. */
		faction: FactionId | null;
		onfaction: (id: FactionId | null) => void;
		/** Shown in the Codex rather than at the side of the game. */
		inline?: boolean;
		/** The test ships, shown in a tab of their own. */
		tests?: Snippet;
		onclose?: () => void;
	}

	let {
		shipClass,
		onswap,
		onrelease,
		onburn,
		faction,
		onfaction,
		inline = false,
		tests,
		onclose
	}: Props = $props();

	const keysOf = <T extends object>(record: T) => Object.keys(record) as (keyof T)[];

	let tab = $state<keyof ShipTuning | 'tests'>('stats');
	let burn = $state(true);
	let current = $derived(tuned(shipClass));
	let changed = $derived(JSON.stringify(current) !== JSON.stringify(saved[shipClass]));
	/** Reset only changes the open tab. */
	let resettable = $derived(
		tab !== 'tests' && JSON.stringify(current[tab]) !== JSON.stringify(saved[shipClass][tab])
	);

	$effect(() => {
		onburn(tab === 'exhaust' && burn);
		return () => onburn(false);
	});

	/** Replaces the part rather than changing it in place, which is how the renderer notices. */
	function set<Part extends keyof ShipTuning>(part: Part, changes: Partial<ShipTuning[Part]>) {
		const ship: ShipTuning = SHIPS[shipClass];
		ship[part] = { ...ship[part], ...changes };
		current = tuned(shipClass);
	}

	async function save() {
		const id = shipClass;
		const sent = tuned(id);
		await saveTuning('ships', { shipClass: id, ...sent });
		saved[id] = sent;
	}
</script>

{#snippet sliders<Part extends 'stats' | 'exhaust' | 'specs'>(
	part: Part,
	controls: Partial<Record<keyof ShipTuning[Part], NumberControl>>
)}
	{#each Object.entries(controls) as [key, control] (key)}
		<TuneSlider
			id="{part}-{key}"
			control={control as NumberControl}
			value={current[part][key as keyof ShipTuning[Part]] as number}
			onchange={(value) => set(part, { [key]: value } as Partial<ShipTuning[Part]>)}
			{onrelease}
		/>
	{/each}
{/snippet}

<TunePanel
	title="Tune ship"
	noun="ship"
	{inline}
	{onclose}
	options={Object.values(SHIPS)}
	selected={shipClass}
	onselect={(id) => {
		onswap(id as ShipClassId);
		onrelease();
	}}
	{changed}
	{resettable}
	onsave={save}
	onreset={() => {
		if (tab !== 'tests') set(tab, $state.snapshot(saved[shipClass][tab]) as ShipTuning[typeof tab]);
	}}
	onrandomize={tab === 'look' ? () => set('look', randomShipLook(SHIPS[shipClass])) : undefined}
>
	<TuneTabs
		tabs={[
			...(tests ? [['tests', 'Tests'] as const] : []),
			['stats', 'Ship'],
			['exhaust', 'Engines'],
			['look', 'Visual'],
			['specs', 'Stats'],
			['flags', 'Flags']
		]}
		bind:tab
	/>
	{#if tab === 'tests'}
		{@render tests?.()}
	{:else if tab === 'stats'}
		{@render sliders('stats', STAT_NUMBERS)}
	{:else if tab === 'exhaust'}
		<label class="game-check text-white">
			<input type="checkbox" class="game-check-box" bind:checked={burn} onchange={onrelease} />
			Keep the engines burning
		</label>
		{#each keysOf(EXHAUST_COLORS) as key (key)}
			<TuneColor
				id="exhaust-{key}"
				label={EXHAUST_COLORS[key]}
				value={current.exhaust[key]}
				onchange={(color) => set('exhaust', { [key]: color })}
				{onrelease}
			/>
		{/each}
		{@render sliders('exhaust', EXHAUST_NUMBERS)}
	{:else if tab === 'look'}
		<ShipLookEditor
			{shipClass}
			look={current.look}
			{faction}
			{onfaction}
			onchange={(changes) => set('look', changes)}
			{onrelease}
		/>
	{:else}
		<p class="m-0 text-orb-muted">
			{tab === 'specs'
				? 'Fuel does nothing yet. Mass decides what bounces off what, and how far out the ship has to be to jump. A ship only has as many hardpoints as its model has places for.'
				: 'Retro thrusters and inertia dampeners work in flight. Stationary ships crawl and turn very slowly and jump from wherever they are. Ships that can’t be targeted are passed by Tab, clicks, turrets and shots. The color flags decide how ships nobody is playing are painted, and special ships always keep their own colors. The hangar bay flags do nothing yet.'}
		</p>
		{#if tab === 'specs'}
			{@render sliders('specs', SPEC_NUMBERS)}
			<label class="flex flex-col gap-1 text-white">
				Specialty cargo
				<select
					class="game-field"
					value={current.specs.specialty}
					onchange={(e) => {
						const specialty = e.currentTarget.value;
						if (isCargoGroup(specialty)) set('specs', { specialty });
						onrelease();
					}}
				>
					{#each Object.entries(CARGO_GROUPS) as [id, { name }] (id)}
						<option value={id}>{name}</option>
					{/each}
				</select>
			</label>
		{:else}
			{#each keysOf(FLAGS) as key (key)}
				<label class="game-check text-white">
					<input
						type="checkbox"
						class="game-check-box"
						checked={current.flags[key]}
						onchange={(e) => {
							set('flags', { [key]: e.currentTarget.checked });
							onrelease();
						}}
					/>
					{FLAGS[key]}
				</label>
			{/each}
		{/if}
	{/if}
</TunePanel>
