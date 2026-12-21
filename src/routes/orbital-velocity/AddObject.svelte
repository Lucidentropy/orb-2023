<script lang="ts">
	import {
		PLANET_STYLES,
		placeAdded,
		type NewObject,
		type PlanetStyle
	} from '$lib/data/orbitalVelocity/addedObjects';
	import { PHENOMENA } from '$lib/data/orbitalVelocity/phenomena';
	import { STATIONS } from '$lib/data/orbitalVelocity/stations';
	import { addSaved } from './SystemEditor.svelte';
	import type {
		PhenomenonId,
		StarSystem,
		StationClassId,
		SystemObject
	} from '$lib/types/orbitalVelocity';

	interface Props {
		system: StarSystem;
		here: { x: number; y: number };
		onrelease: () => void;
		onadded: (object: SystemObject) => void;
	}

	let { system, here, onrelease, onadded }: Props = $props();

	let kind = $state<NewObject['kind']>('planet');
	let style = $state<PlanetStyle>('earthlike');
	let stationClass = $state<StationClassId>('ring');
	let phenomenon = $state<PhenomenonId>('comet');
	let name = $state('');
	let adding = $state(false);
	let failed = $state(false);

	const label = (id: string) => id[0].toUpperCase() + id.slice(1).replace(/-/g, ' ');

	let choice = $derived<NewObject>(
		kind === 'planet'
			? { kind, style }
			: kind === 'station'
				? { kind, stationClass }
				: { kind, phenomenon }
	);

	async function add() {
		adding = true;
		failed = false;
		try {
			const res = await fetch('/api/orbital-velocity/objects', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ system: system.id, choice, name, x: here.x, y: here.y })
			});
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			const { id, entry } = (await res.json()) as { id: string; entry: unknown };
			const object = placeAdded(id, entry);
			if (!object) throw new Error('Not an object');
			system.objects.push(object);
			addSaved(object);
			name = '';
			onadded(object);
		} catch (err) {
			console.error('[orbital-velocity] adding an object failed:', err);
			failed = true;
		} finally {
			adding = false;
		}
	}
</script>

<div class="flex flex-col gap-2">
	<p class="m-0 text-orb-muted">
		Adds an object where your ship is and saves it to this system's file. Its look, orbit and the
		rest can be changed in Objects afterwards.
	</p>
	<label class="flex flex-col gap-1 text-orb-muted">
		Kind
		<select class="field-input px-2 py-1" bind:value={kind} onchange={onrelease}>
			<option value="planet">Planet or star</option>
			<option value="station">Station</option>
			<option value="phenomenon">Phenomenon</option>
		</select>
	</label>
	<label class="flex flex-col gap-1 text-orb-muted">
		Style
		{#if kind === 'planet'}
			<select class="field-input px-2 py-1" bind:value={style} onchange={onrelease}>
				{#each Object.entries(PLANET_STYLES) as [id, styleName] (id)}
					<option value={id}>{styleName}</option>
				{/each}
			</select>
		{:else if kind === 'station'}
			<select class="field-input px-2 py-1" bind:value={stationClass} onchange={onrelease}>
				{#each Object.keys(STATIONS) as id (id)}
					<option value={id}>{label(id)}</option>
				{/each}
			</select>
		{:else}
			<select class="field-input px-2 py-1" bind:value={phenomenon} onchange={onrelease}>
				{#each Object.entries(PHENOMENA) as [id, { name: kindName }] (id)}
					<option value={id}>{kindName}</option>
				{/each}
			</select>
		{/if}
	</label>
	<label class="flex flex-col gap-1 text-orb-muted">
		Name
		<input type="text" class="field-input px-2 py-1" maxlength="60" bind:value={name} />
	</label>
	<p class="m-0 text-orb-subtle">At {Math.round(here.x)}, {Math.round(here.y)}</p>
	<div class="flex items-center gap-2">
		<button class="btn-primary" disabled={adding || !name.trim()} onclick={add}>Add</button>
		{#if failed}<span class="text-orb-muted" role="status">Couldn't add it</span>{/if}
	</div>
</div>
