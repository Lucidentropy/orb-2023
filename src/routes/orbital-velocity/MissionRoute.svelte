<script lang="ts">
	import { distanceOf, endOf, planetAt, portAt } from '$lib/data/orbitalVelocity/missions';
	import { findSystem } from '$lib/data/orbitalVelocity/systems';
	import { sightAt } from '$lib/data/orbitalVelocity/tours';
	import type { Mission, MissionOffer, MissionPlace } from '$lib/types/orbitalVelocity';

	interface Props {
		mission: MissionOffer | Mission;
	}

	let { mission }: Props = $props();

	interface Stop {
		what: string;
		name: string;
		/** Null where nobody knows. */
		system: string | null;
		done: boolean;
	}

	/** Everywhere the mission goes, in order, starting where it's taken. */
	let stops = $derived.by(() => {
		const { from, to, back, ships, scan, patrol, search, tour, tow, cargo } = mission;
		const taken = 'deadline' in mission ? mission : null;
		const list: Stop[] = [];
		const add = (what: string, place: MissionPlace | null, done: boolean) => {
			const there = portAt(place);
			if (there) list.push({ what, name: there.port.name, system: there.system.name, done });
		};
		add('From', from, true);
		if (ships)
			list.push({
				what: ships.goal === 'board' ? 'Board' : 'Destroy',
				name: ships.name,
				system: findSystem(ships.system)?.name ?? 'Unknown',
				done: !!taken?.shipsDone
			});
		if (scan)
			list.push({
				what: 'Survey',
				name: planetAt(scan)?.name ?? 'Unknown',
				system: findSystem(scan.system)?.name ?? 'Unknown',
				done: !!taken?.scanDone
			});
		if (patrol) {
			list.push({
				what: 'Scan',
				name: 'Passing ships',
				system: findSystem(patrol.system)?.name ?? 'Unknown',
				done: !!taken?.patrolDone
			});
		}
		if (tow)
			list.push({
				what: 'Find',
				name: tow.name,
				system: findSystem(tow.system)?.name ?? 'Unknown',
				done: !!taken?.towed
			});
		if (search) {
			const found = taken?.found ?? 0;
			if (found) add('Last seen', search.trail[found - 1], true);
			if (found < search.trail.length)
				list.push({
					what: 'Find',
					name: search.who[0].toUpperCase() + search.who.slice(1),
					system: null,
					done: false
				});
		}
		for (const stop of tour?.stops ?? [])
			list.push({
				what: 'See',
				name: sightAt(stop)?.name ?? 'Unknown',
				system: findSystem(stop.system)?.name ?? 'Unknown',
				done: !!taken?.seen?.includes(stop.object)
			});
		add(
			cargo?.pickup === 'travel'
				? 'Pick up'
				: cargo?.kind === 'passengers'
					? 'Drop off'
					: tow
						? 'Tow to'
						: 'Deliver',
			to,
			!!taken?.visited
		);
		if (back) add(tour ? 'Back to' : 'Get paid', endOf(mission), false);
		return list;
	});
	let next = $derived('deadline' in mission ? stops.findIndex(({ done }) => !done) : -1);
	let jumps = $derived(distanceOf(mission, 'Same system'));
</script>

<ol class="m-0 flex list-none p-0" aria-label="Route">
	{#each stops as { what, name, system, done }, i (i)}
		<li class="m-0 flex min-w-0 flex-1 flex-col last:flex-none last:max-w-2/5">
			<span class="game-label">{what}</span>
			<span class="my-1.5 flex h-5 items-center">
				<i class={['dot', done && 'done', i === next && 'next']}></i>
				{#if i < stops.length - 1}
					<span class="line"></span>
					{#if i === 0 && !mission.tour}
						<span class="px-2 text-sm whitespace-nowrap text-orb-muted">{jumps}</span>
						<span class="line"></span>
					{/if}
				{/if}
			</span>
			<span class="game-text pr-3 text-lg leading-tight text-white">{name}</span>
			<span class="pr-3 text-sm text-orb-muted"
				>{system ? `${system} system` : 'Nobody knows where'}</span
			>
		</li>
	{/each}
</ol>

<style>
	.dot {
		width: 0.75rem;
		height: 0.75rem;
		flex-shrink: 0;
		margin: 0 0.25rem;
		border: 2px solid var(--orb-highlight);
		transform: rotate(45deg);
	}

	.done {
		background: var(--orb-highlight);
	}

	.next {
		border-color: var(--game-mission);
	}

	.line {
		height: 2px;
		flex: 1;
		background: var(--orb-border);
	}
</style>
