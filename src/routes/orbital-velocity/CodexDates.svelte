<script lang="ts">
	import {
		DATED_KINDS,
		dateText,
		type DateBook,
		type DatedKind
	} from '$lib/data/orbitalVelocity/dates';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { SYSTEMS } from '$lib/data/orbitalVelocity/systems';
	import type { ShipClassId } from '$lib/types/orbitalVelocity';
	import Segmented from './ui/Segmented.svelte';

	type What = 'added' | 'modified' | 'removed';
	interface Row {
		what: What;
		kind: DatedKind;
		id: string;
		name: string;
		at: string;
		about: string;
	}

	let { dates }: { dates: DateBook } = $props();

	const WHATS: { id: What; label: string }[] = [
		{ id: 'added', label: 'Added' },
		{ id: 'modified', label: 'Modified' },
		{ id: 'removed', label: 'Removed' }
	];
	const KINDS: { id: DatedKind | 'all'; label: string }[] = [
		{ id: 'all', label: 'Everything' },
		...DATED_KINDS
	];
	const DAY = 24 * 3600_000;
	const MOST = 300;
	const kindName: Record<DatedKind, string> = { ships: 'Ship', systems: 'System', places: 'Place' };

	const dayOf = (time: number) => {
		const date = new Date(time);
		return new Date(time - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
	};
	let what = $state<What>('added');
	let kind = $state<DatedKind | 'all'>('all');
	let from = $state(dayOf(Date.now() - 7 * DAY));
	let to = $state(dayOf(Date.now()));

	const placed = new Map(
		SYSTEMS.flatMap((system) => system.objects.map((place) => [place.id, { system, place }]))
	);
	const systems = new Map(SYSTEMS.map((system) => [system.id, system]));

	function aboutOf(kind: DatedKind, id: string): string {
		if (kind === 'ships') return SHIPS[id as ShipClassId]?.reference ?? '';
		if (kind === 'systems') return systems.get(id)?.reference ?? '';
		const found = placed.get(id);
		return found
			? [`In ${found.system.name}`, found.place.reference].filter(Boolean).join(', ')
			: '';
	}

	const rows = $derived.by((): Row[] => {
		if (what === 'removed')
			return dates.removed.map(({ kind, id, name, added, removed }) => ({
				what,
				kind,
				id,
				name,
				at: removed,
				about: `Added ${dateText(added)}`
			}));
		return DATED_KINDS.flatMap(({ id: kind }) =>
			Object.entries(dates[kind])
				.filter(([, { added, modified }]) => what === 'added' || modified !== added)
				.map(([id, one]) => ({
					what,
					kind,
					id,
					name: one.name,
					at: one[what as 'added' | 'modified'],
					about: aboutOf(kind, id)
				}))
		);
	});
	const found = $derived.by(() => {
		const start = from ? new Date(`${from}T00:00`).getTime() : -Infinity;
		const end = to ? new Date(`${to}T00:00`).getTime() + DAY : Infinity;
		return rows
			.filter((row) => {
				const at = Date.parse(row.at);
				return (kind === 'all' || row.kind === kind) && at >= start && at < end;
			})
			.sort((a, b) => b.at.localeCompare(a.at) || a.name.localeCompare(b.name));
	});
</script>

<div class="flex flex-wrap items-end gap-4">
	<Segmented label="What happened" options={WHATS} value={what} onpick={(id) => (what = id)} />
	<Segmented label="What to list" options={KINDS} value={kind} onpick={(id) => (kind = id)} />
	<label class="game-labelled">
		<span class="game-label">From</span>
		<input class="game-field" type="date" max={to} bind:value={from} />
	</label>
	<label class="game-labelled">
		<span class="game-label">To</span>
		<input class="game-field" type="date" min={from} bind:value={to} />
	</label>
</div>
<p class="game-tone-admin m-0 text-orb-muted">
	{found.length.toLocaleString('en-US')}
	{what}{found.length > MOST ? `, the latest ${MOST} shown` : ''}. Only admins see this.
</p>
<ul class="m-0 flex list-none flex-col p-0">
	{#each found.slice(0, MOST) as row (`${row.kind}:${row.id}:${row.at}`)}
		<li
			class="m-0 grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-t border-border-faint py-1.5 sm:grid-cols-[14rem_6rem_minmax(0,1fr)_auto]"
		>
			<span class="truncate text-white">{row.name}</span>
			<span class="text-orb-muted max-sm:text-right">{kindName[row.kind]}</span>
			<span class="truncate text-orb-subtle">{row.about}</span>
			<span class="text-orb-highlight tabular-nums">{dateText(row.at)}</span>
		</li>
	{/each}
</ul>
