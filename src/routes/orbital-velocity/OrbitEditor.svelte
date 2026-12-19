<script lang="ts">
	import {
		ORBIT_CONTROLS,
		orbitThrough,
		possibleParents,
		withSpeed
	} from '$lib/data/orbitalVelocity/orbits';
	import type { ObjectOrbit, SystemObject } from '$lib/types/orbitalVelocity';
	import TuneSlider from './TuneSlider.svelte';

	interface Props {
		object: SystemObject;
		orbit: ObjectOrbit | null;
		objects: SystemObject[];
		onchange: (orbit: ObjectOrbit | null) => void;
		onrelease: () => void;
	}

	let { object, orbit, objects, onchange, onrelease }: Props = $props();

	const NONE = 'none';
	const MIDDLE = 'middle';
	const STARTING_ORBIT = { distance: 0, speed: 0.01745, start: 0, tilt: 0, angle: 0 };
	const CONTROLS = Object.entries(ORBIT_CONTROLS) as [
		keyof typeof ORBIT_CONTROLS,
		(typeof ORBIT_CONTROLS)[keyof typeof ORBIT_CONTROLS]
	][];

	let period = $derived(orbit?.speed ? (Math.PI * 2) / Math.abs(orbit.speed) : null);

	function describe(seconds: number): string {
		const units: [number, string][] = [
			[86400, 'days'],
			[3600, 'hours'],
			[60, 'minutes']
		];
		const [size, unit] = units.find(([size]) => seconds >= size * 1.5) ?? [1, 'seconds'];
		return `${Number((seconds / size).toFixed(1))} ${unit}`;
	}

	/** Starts from where the object is now, so it doesn't jump. */
	function changeParent(choice: string) {
		if (choice === NONE) return onchange(null);
		const parent = choice === MIDDLE ? null : choice;
		onchange(orbitThrough({ ...STARTING_ORBIT, ...orbit, parent }, objects, object, Date.now()));
	}

	function change(key: keyof typeof ORBIT_CONTROLS, value: number) {
		if (!orbit) return;
		onchange(key === 'speed' ? withSpeed(orbit, value, Date.now()) : { ...orbit, [key]: value });
	}
</script>

<label class="flex flex-col gap-1 text-orb-muted">
	Orbits around
	<select
		class="field-input px-2 py-1"
		value={orbit ? (orbit.parent ?? MIDDLE) : NONE}
		onchange={(e) => {
			changeParent(e.currentTarget.value);
			onrelease();
		}}
	>
		<option value={NONE}>Nothing, stays in place</option>
		<option value={MIDDLE}>The middle of the system</option>
		{#each possibleParents(object, objects) as { id, name } (id)}
			<option value={id}>{name}</option>
		{/each}
	</select>
</label>
{#if orbit}
	{#each CONTROLS as [key, control] (key)}
		<TuneSlider
			id="orbit-{key}"
			{control}
			value={orbit[key]}
			onchange={(value) => change(key, value)}
			{onrelease}
		/>
	{/each}
	<p class="m-0 text-orb-muted">
		{period ? `Once around takes ${describe(period)}.` : 'Not moving.'} A negative speed goes counterclockwise.
	</p>
{/if}
