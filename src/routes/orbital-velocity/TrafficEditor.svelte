<script module lang="ts">
	import { SYSTEMS } from '$lib/data/orbitalVelocity/systems';
	import type { SystemTraffic } from '$lib/types/orbitalVelocity';

	/** What's in the files, as the systems themselves change while editing. */
	let saved = $state.raw<Record<string, SystemTraffic | null>>(
		Object.fromEntries(SYSTEMS.map(({ id, traffic }) => [id, traffic]))
	);
</script>

<script lang="ts">
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { systemTech } from '$lib/data/orbitalVelocity/prices';
	import { regionOf } from '$lib/data/orbitalVelocity/regions';
	import { tierOf } from '$lib/data/orbitalVelocity/ships';
	import {
		ARRIVAL_SECONDS,
		classOdds,
		SHIP_GROUPS,
		TRAFFIC_NUMBERS,
		usualWeight,
		WEIGHT
	} from '$lib/data/orbitalVelocity/traffic';
	import type { FactionId, ShipClass, ShipGroupId, StarSystem } from '$lib/types/orbitalVelocity';
	import { saveTuning } from './saveTuning';
	import TunePanel from './ui/TunePanel.svelte';
	import TuneSlider from './ui/TuneSlider.svelte';

	interface Props {
		system: StarSystem;
		/** Called when a control is let go, so the keys fly the ship again. */
		onrelease: () => void;
	}

	let { system, onrelease }: Props = $props();

	let traffic = $derived(system.traffic!);
	let start = $derived(saved[system.id]!);
	let changed = $derived(JSON.stringify(traffic) !== JSON.stringify(start));
	let odds = $derived(
		classOdds(traffic, systemTech(system), false, regionOf(system.id)?.maker)
			.filter(([ship]) => !ship.special)
			.toSorted(([a], [b]) => tierOf(a) - tierOf(b) || a.name.localeCompare(b.name))
	);
	let factionTotal = $derived(
		Object.values(traffic.factions).reduce((sum, weight) => sum + weight, 0)
	);

	const percent = (share: number) =>
		share > 0 && share < 0.01 ? '<1%' : `${Math.round(share * 100)}%`;

	function change(changes: Partial<SystemTraffic>) {
		traffic = { ...traffic, ...changes };
		system.traffic = traffic;
	}

	/** The other end moves along when they would cross. */
	function setWait(end: 0 | 1, seconds: number) {
		const [min, max] = traffic.every;
		change({
			every: end ? [Math.min(min, seconds), seconds] : [seconds, Math.max(max, seconds)]
		});
	}

	/** Leaves out classes at their usual weight, so they follow it if it changes. */
	function setShip(ship: ShipClass, weight: number) {
		const ships = { ...traffic.ships, [ship.id]: weight };
		if (Math.abs(weight - usualWeight(ship)) < WEIGHT.step / 2) delete ships[ship.id];
		change({ ships });
	}

	function setFaction(id: FactionId, weight: number) {
		const factions = { ...traffic.factions, [id]: weight };
		if (!weight) delete factions[id];
		change({ factions });
	}

	function setGroup(id: ShipGroupId, weight: number) {
		const groups = { ...traffic.groups, [id]: weight };
		if (!weight) delete groups[id];
		change({ groups });
	}

	async function save() {
		const { id } = system;
		const sent = traffic;
		await saveTuning('traffic', { id, traffic: sent });
		saved = { ...saved, [id]: sent };
	}
</script>

<TunePanel
	title="Traffic"
	noun="system"
	inline
	options={[system]}
	selected={system.id}
	onselect={onrelease}
	{changed}
	onsave={save}
	onreset={() => change(start)}
>
	<p class="m-0 text-orb-muted">
		Ships already here stay until they leave by themselves. Saving changes who arrives after that.
	</p>
	<h3 class="game-heading">How many</h3>
	<TuneSlider
		id="traffic-most"
		control={TRAFFIC_NUMBERS.most}
		note="A fleet counts as one"
		value={traffic.most}
		onchange={(most) => change({ most })}
		{onrelease}
	/>
	<TuneSlider
		id="traffic-soonest"
		control={{ ...ARRIVAL_SECONDS, label: 'Shortest wait (s)' }}
		note="Between two arrivals"
		value={traffic.every[0]}
		onchange={(seconds) => setWait(0, seconds)}
		{onrelease}
	/>
	<TuneSlider
		id="traffic-latest"
		control={{ ...ARRIVAL_SECONDS, label: 'Longest wait (s)' }}
		value={traffic.every[1]}
		onchange={(seconds) => setWait(1, seconds)}
		{onrelease}
	/>
	{#each ['fleets', 'pilots'] as const as key (key)}
		<TuneSlider
			id="traffic-{key}"
			control={TRAFFIC_NUMBERS[key]}
			value={traffic[key]}
			onchange={(value) => change({ [key]: value })}
			{onrelease}
		/>
	{/each}
	<h3 class="game-heading mt-3">Ship groups</h3>
	<p class="m-0 text-orb-muted">At 1 a group turns up as often as all the ships below together.</p>
	{#each Object.entries(SHIP_GROUPS) as [id, group] (id)}
		<TuneSlider
			id="group-{id}"
			control={{ ...WEIGHT, label: group.name }}
			value={traffic.groups?.[id as ShipGroupId] ?? 0}
			onchange={(value) => setGroup(id as ShipGroupId, value)}
			{onrelease}
		/>
	{/each}
	<h3 class="game-heading mt-3">Ships</h3>
	<p class="m-0 text-orb-muted">
		The share next to each is how often it comes on its own, with the groups counted in.
	</p>
	{#each odds as [ship, share] (ship.id)}
		<TuneSlider
			id="ship-{ship.id}"
			control={{ ...WEIGHT, label: ship.name }}
			note={percent(share)}
			value={traffic.ships[ship.id] ?? usualWeight(ship)}
			onchange={(value) => setShip(ship, value)}
			{onrelease}
		/>
	{/each}
	<h3 class="game-heading mt-3">Factions</h3>
	{#each Object.values(FACTIONS) as { id, name } (id)}
		<TuneSlider
			id="faction-{id}"
			control={{ ...WEIGHT, label: name }}
			note={percent((traffic.factions[id] ?? 0) / (factionTotal || 1))}
			value={traffic.factions[id] ?? 0}
			onchange={(value) => setFaction(id, value)}
			{onrelease}
		/>
	{/each}
</TunePanel>
