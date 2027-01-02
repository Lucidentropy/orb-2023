<script lang="ts">
	import { CAREERS } from '$lib/data/orbitalVelocity/careers';
	import { clockText } from '$lib/data/orbitalVelocity/cargoTraits';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import {
		cantTake,
		cargoText,
		distanceOf,
		factsOf,
		isLate,
		MISSION_KINDS,
		MISSIONS,
		nextStep,
		outmatches,
		shipsFor,
		tagsOf,
		timeLeft
	} from '$lib/data/orbitalVelocity/missions';
	import { deliveriesTo, PROJECTS } from '$lib/data/orbitalVelocity/projects';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { TESTER_MISSIONS } from '$lib/data/orbitalVelocity/testerMissions';
	import { classLabel, SIZE_CLASSES, sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import type { Mission, MissionKind, MissionOffer, PilotSave } from '$lib/types/orbitalVelocity';
	import { tick } from 'svelte';
	import MissionRoute from './MissionRoute.svelte';
	import Meter from './ui/Meter.svelte';
	import StatusIcon, { type StatusIconId } from './ui/StatusIcon.svelte';
	import PlaceIcon from './ui/PlaceIcon.svelte';
	import PlaceTabs, { type PlaceTab } from './ui/PlaceTabs.svelte';

	interface Props {
		/** Null until the server has sent the board. */
		offers: MissionOffer[] | null;
		pilot: Pick<
			PilotSave,
			'ship' | 'credits' | 'cargo' | 'missions' | 'spares' | 'escorts' | 'day'
		>;
		onaccept: (id: string) => void;
		onabandon: (id: string) => void;
		/** Starts any mission in the game. Left out for anyone who isn't a tester. */
		onstart?: (id: string) => void;
	}

	let { offers, pilot, onaccept, onabandon, onstart }: Props = $props();

	const ICONS: Record<MissionKind, StatusIconId> = {
		bulk: 'freight',
		smuggling: 'contraband',
		delivery: 'freight',
		passengers: 'passengers',
		repair: 'equipmentSpare',
		project: 'crew',
		bounty: 'weapons',
		strike: 'weapons',
		capture: 'escorts',
		salvage: 'cargo',
		service: 'standing',
		survey: 'survey',
		patrol: 'contraband',
		search: 'missions',
		tour: 'passengers',
		escort: 'escorts',
		tow: 'engines',
		story: 'notes'
	};
	const KINDS = Object.keys(ICONS);
	/** Facts that the route, the price and a community goal's bar already show. */
	const SHOWN = [
		'Destroy',
		'Board',
		'Patrol',
		'Sights',
		'Pick up at',
		'Goes to',
		'Paid at',
		'Pays',
		'Deliveries so far'
	];
	/** Facts to hurry for, which stand out. Their tags aren't needed next to them. */
	const HURRY = ['Deadline', 'Time'];
	const HURRY_TAGS = ['Deadline', 'Timed'];
	/** Longer facts than this get a row to themselves. */
	const LONG = 30;
	const boardMinutes = Math.round(MISSIONS.boardMs / 60_000);

	let tab = $state<'board' | 'taken' | 'tester'>('board');
	let pickedId = $state<string | null>(null);
	/** Whether the jobs for other classes of ship show too. */
	let everything = $state(false);

	/** The missions a pilot had when a tester's was asked for, until it's there. */
	let before = $state.raw<string[] | null>(null);

	function start(id: string) {
		before = pilot.missions.map((mission) => mission.id);
		onstart?.(id);
	}

	/** Opens a tester's mission once the server has started it. */
	$effect(() => {
		const started = before && pilot.missions.find(({ id }) => !before?.includes(id));
		if (!started) return;
		before = null;
		if (tab !== 'tester') return;
		tab = 'taken';
		pickedId = started.id;
	});

	let own = $derived(sizeClassOf(SHIPS[pilot.ship.shipClass]));

	/** Jobs of a kind together, the ones that can be taken now first. */
	const sorted = (list: MissionOffer[]) =>
		list.toSorted(
			(a, b) =>
				Number(!!cantTake(pilot, a)) - Number(!!cantTake(pilot, b)) ||
				KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind)
		);
	const madeFor = (sizeClass: MissionOffer['sizeClass']) =>
		sorted(
			(offers ?? []).filter(
				(offer) =>
					offer.sizeClass === sizeClass &&
					!offer.career &&
					!['project', 'smuggling'].includes(offer.kind)
			)
		);
	const madeForCareers = (mine: boolean): Group[] =>
		CAREERS.filter(({ id }) => (id === SHIPS[pilot.ship.shipClass].career) === mine).map(
			({ id, name }) => ({
				name: `For ${name} ships`,
				list: sorted((offers ?? []).filter(({ career }) => career === id))
			})
		);
	let community = $derived(sorted((offers ?? []).filter(({ kind }) => kind === 'project')));

	let smuggling = $derived(sorted((offers ?? []).filter(({ kind }) => kind === 'smuggling')));

	interface Group {
		name: string;
		list: (MissionOffer | Mission)[];
	}

	let fitting = $derived<Group[]>(
		[
			{ name: community.length > 1 ? 'Community goals' : 'Community goal', list: community },
			...madeForCareers(true),
			{ name: 'Smuggling', list: smuggling },
			{ name: `For size ${own.letter} ships`, list: madeFor(own.id) },
			{ name: 'For any ship', list: madeFor(null) }
		].filter(({ list }) => list.length)
	);
	let others = $derived<Group[]>(
		[
			...SIZE_CLASSES.filter(({ id }) => id !== own.id).map((sizeClass) => ({
				name: classLabel(sizeClass),
				list: madeFor(sizeClass.id)
			})),
			...madeForCareers(false)
		].filter(({ list }) => list.length)
	);
	const countOf = (groups: Group[]) => groups.reduce((sum, { list }) => sum + list.length, 0);

	let tabs = $derived<PlaceTab<typeof tab>[]>([
		{
			id: 'board',
			label: 'Job board',
			note: offers ? `${countOf(fitting)} for your ship` : 'Work from this port'
		},
		{
			id: 'taken',
			label: 'Your missions',
			note: `${pilot.missions.length} of ${MISSIONS.most} taken`
		},
		...(onstart
			? [
					{
						id: 'tester' as const,
						label: 'Tester Missions',
						note: 'Start any mission',
						tone: 'tester' as const
					}
				]
			: [])
	]);

	let shown = $derived<Group[]>(
		tab === 'taken'
			? [{ name: 'Your missions', list: pilot.missions }]
			: everything
				? [...fitting, ...others]
				: fitting
	);
	let list = $derived(shown.flatMap((group) => group.list));
	let picked = $derived(list.find(({ id }) => id === pickedId) ?? list[0] ?? null);
	let mine = $derived(pilot.missions.find(({ id }) => id === picked?.id) ?? null);
	let why = $derived(picked && tab === 'board' ? cantTake(pilot, picked) : null);
	let facts = $derived(
		picked
			? factsOf(picked, pilot.day).filter(
					([label, value]) => !SHOWN.includes(label) && value !== 'No deadline'
				)
			: []
	);
	let warnings = $derived(
		picked
			? tagsOf(picked, pilot.ship.shipClass).filter(
					({ label, warning }) => warning && !HURRY_TAGS.includes(label)
				)
			: []
	);

	let contract = $state<HTMLElement>();

	/** On a phone the job shows over the list, which can be scrolled past it. */
	async function pick(id: string) {
		pickedId = id;
		await tick();
		contract?.scrollIntoView({ block: 'nearest' });
	}

	const late = (mission: MissionOffer | Mission) =>
		'deadline' in mission && isLate(mission, pilot.day);

	/** What a job carries or who it's after, and how far it is. */
	const summary = (mission: MissionOffer) => {
		const { cargo, ships, kind } = mission;
		return [
			cargo ? cargoText(cargo) : ships ? ships.name : MISSION_KINDS[kind],
			distanceOf(mission, 'Same system')
		].join(' · ');
	};

	/** How long there is for a job, or nothing if there's no hurry. */
	function hurry(mission: MissionOffer | Mission): string | null {
		if (mission.seconds)
			return clockText('secondsLeft' in mission ? (mission.secondsLeft ?? 0) : mission.seconds);
		return mission.days === null ? null : timeLeft(mission, pilot.day).replace(' once taken', '');
	}
</script>

{#snippet tabIcon(id: typeof tab)}
	{#if id === 'board'}
		<PlaceIcon place="missions" class="size-7" />
	{:else if id === 'taken'}
		<StatusIcon icon="missions" class="size-7" />
	{:else}
		<StatusIcon icon="survey" class="size-7" />
	{/if}
{/snippet}

{#snippet testerMissions()}
	<div class="game-tone-tester flex flex-col gap-5">
		<p class="m-0 text-orb-muted">
			Pick one to start it from here. Most are made up to suit your ship. If it can’t take one, go back
			to the port’s main page, press Q and pick Tester, then Change ship.
		</p>
		{#each TESTER_MISSIONS as { name, missions } (name)}
			<section class="flex flex-col gap-1.5">
				<h3 class="game-heading mb-1">{name}</h3>
				<ul class="m-0 grid list-none gap-1.5 p-0 sm:grid-cols-2 lg:grid-cols-4" aria-label={name}>
					{#each missions as mission (mission.id)}
						<li class="m-0 grid">
							<button class="game-tile" onclick={() => start(mission.id)}>
								<StatusIcon icon={ICONS[mission.kind]} class="size-7" />
								<span class="min-w-0 flex-1">
									<span class="game-text block text-lg leading-tight text-white">{mission.name}</span>
									<span class="block text-sm text-orb-muted">{mission.about}</span>
								</span>
							</button>
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	</div>
{/snippet}

{#snippet job(mission: MissionOffer | Mission, fits: boolean)}
	{@const no = tab === 'board' ? cantTake(pilot, mission) : null}
	{@const time = hurry(mission)}
	<li class="m-0">
		<button
			class={['game-tile', mission.kind === 'project' && 'game-tile-community']}
			aria-pressed={mission.id === picked?.id}
			onclick={() => pick(mission.id)}
		>
			<StatusIcon
				icon={ICONS[mission.kind]}
				class={[
					'size-7',
					mission.kind === 'project' && 'text-(--game-community)',
					no ? 'opacity-40' : outmatches(mission, pilot.ship.shipClass) && 'risky'
				]}
			/>
			<span class="min-w-0 flex-1">
				{#if mission.kind === 'project' && tab === 'taken'}
					<span class="block text-sm text-(--game-community)">{MISSION_KINDS.project}</span>
				{/if}
				<span
					class={['game-text block text-lg leading-tight', no ? 'text-orb-muted' : 'text-white']}
				>
					{mission.title}
				</span>
				<span class="flex items-baseline justify-between gap-3 text-sm">
					<span class="min-w-0 text-orb-muted">
						{summary(mission)}{#if time}&nbsp;· <span
								class={late(mission) ? 'text-(--orb-danger)' : 'text-(--orb-warning)'}>{time}</span
							>{/if}
					</span>
					<span
						class={[
							'text-base whitespace-nowrap tabular-nums',
							no ? 'text-orb-muted' : 'text-white'
						]}
					>
						{formatCredits(mission.pay)}
					</span>
				</span>
				{#if no && fits}<span class="block text-sm text-orb-subtle">{no}</span>{/if}
			</span>
		</button>
	</li>
{/snippet}

{#snippet jobs({ name, list }: Group, fits = true)}
	<section class="flex flex-col gap-1.5">
		{#if tab === 'board'}<h3 class="game-heading mb-1">{name}</h3>{/if}
		<ul class="m-0 flex list-none flex-col gap-1.5 p-0" aria-label={name}>
			{#each list as mission (mission.id)}
				{@render job(mission, fits)}
			{/each}
		</ul>
	</section>
{/snippet}

{#snippet nothing()}
	<span class="block">Nothing for a size {own.letter} ship right now.</span>
	<span class="block">
		The board changes every {boardMinutes} minutes, and the bar may have work too.
	</span>
{/snippet}

{#snippet otherClasses()}
	<button
		class="game-btn-secondary game-btn-small self-start"
		aria-expanded={everything}
		onclick={() => (everything = !everything)}
	>
		{everything ? 'Hide other sizes' : 'Other sizes of ship'}
		<span class="game-tab-count">{countOf(others)}</span>
	</button>
{/snippet}

<div class="flex flex-1 flex-col gap-4">
	<PlaceTabs {tabs} bind:tab label="Missions" icon={tabIcon} />
	{#if tab === 'tester'}
		{@render testerMissions()}
	{:else if tab === 'board' && !offers}
		<p class="game-empty">Waiting for the mission board.</p>
	{:else if !list.length}
		<div class="game-empty gap-4">
			{#if tab === 'taken'}
				<StatusIcon icon="missions" class="size-20 text-orb-subtle opacity-50" />
				<p class="m-0">You haven't taken any missions.</p>
			{:else}
				<p class="m-0">{@render nothing()}</p>
				{#if others.length}<div>{@render otherClasses()}</div>{/if}
			{/if}
		</div>
	{:else}
		<div class="grid items-start gap-5 md:grid-cols-[22rem_1fr]">
			<div class="flex min-w-0 flex-col gap-4 max-md:order-last">
				{#if tab === 'taken'}
					{@render jobs(shown[0])}
				{:else}
					{#each fitting as group (group.name)}
						{@render jobs(group)}
					{:else}
						<p class="m-0 text-orb-muted">{@render nothing()}</p>
					{/each}
					{#if others.length}
						{@render otherClasses()}
					{/if}
					{#if everything}
						{#each others as group (group.name)}
							{@render jobs(group, false)}
						{/each}
					{/if}
				{/if}
			</div>
			{#if picked}
				<article
					bind:this={contract}
					class={[
						'contract game-well flex flex-col md:sticky md:top-0',
						picked.kind === 'project' && 'community'
					]}
				>
					<header class="flex items-center gap-4 p-4">
						<StatusIcon
							icon={ICONS[picked.kind]}
							class={[
								'size-12',
								picked.kind === 'project' ? 'text-(--game-community)' : 'text-orb-highlight'
							]}
						/>
						<div class="min-w-0">
							<p class="game-label m-0 flex flex-wrap items-center gap-2">
								{#if picked.kind === 'project'}
									<span class="game-tag game-tag-community">{MISSION_KINDS.project}</span>
									{shipsFor(picked)}
								{:else}
									{MISSION_KINDS[picked.kind]} · {shipsFor(picked)}
								{/if}
							</p>
							<h3 class="game-text text-2xl leading-tight text-white">{picked.title}</h3>
						</div>
					</header>
					{#if picked.project && PROJECTS[picked.project]}
						{@const { needs } = PROJECTS[picked.project]}
						{@const count = deliveriesTo(picked.project)}
						<div class="community-bar flex flex-col gap-1.5 p-4">
							<p class="game-label m-0">So far, from all pilots</p>
							<p class="m-0 text-white tabular-nums">{count} of {needs} deliveries</p>
							<Meter value={count} most={needs} />
						</div>
					{/if}
					<div class="route p-4"><MissionRoute mission={picked} /></div>
					<div class="flex flex-col gap-4 p-4">
						{#if warnings.length}
							<div class="flex flex-wrap gap-2">
								{#each warnings as { label } (label)}
									<span class="game-tag game-tag-warning">{label}</span>
								{/each}
							</div>
						{/if}
						<p class="m-0 text-lg text-orb-highlight">{picked.description}</p>
						{#if mine && tab === 'taken'}
							<p class="m-0 text-white">
								{late(mine)
									? 'This one ran out of time. It goes off your list the next time you land or jump.'
									: `Next: ${nextStep(mine).text}.`}
							</p>
						{/if}
						{#if facts.length}
							<dl class="m-0 grid grid-cols-2 gap-2">
								{#each facts as [label, value] (label)}
									<div class={['game-readout', value.length > LONG && 'col-span-full']}>
										<dt class="game-label">{label}</dt>
										<dd
											class={[
												'm-0 leading-tight',
												HURRY.includes(label) ? 'text-(--orb-warning)' : 'text-white'
											]}
										>
											{value}
										</dd>
									</div>
								{/each}
							</dl>
						{/if}
					</div>
					<footer class="game-window-foot p-4">
						<div>
							<p class="game-label m-0">Pays</p>
							<p class="m-0 text-3xl leading-tight text-white tabular-nums">
								{formatCredits(picked.pay)}
							</p>
						</div>
						{#if tab === 'board'}
							<div class="ml-auto flex flex-col items-end gap-1.5">
								<button
									class="game-btn-primary"
									disabled={!!why}
									onclick={() => onaccept(picked.id)}
								>
									Take this mission
								</button>
								{#if why}<p class="m-0 text-right text-sm text-orb-muted">{why}</p>{/if}
							</div>
						{:else if mine?.canAbort}
							<button class="game-btn-danger ml-auto" onclick={() => onabandon(picked.id)}>
								Give up this mission
							</button>
						{/if}
					</footer>
				</article>
			{/if}
		</div>
	{/if}
</div>

<style>
	.contract {
		border-top: 2px solid var(--orb-highlight);
	}

	.community {
		border-top: 4px solid var(--game-community);
	}

	.community > header {
		background: color-mix(in srgb, var(--game-community) 14%, transparent);
	}

	.community-bar {
		--orb-highlight: var(--game-community);
	}

	.route {
		border-block: 1px solid var(--orb-border-faint);
		background: var(--game-bar);
	}

	button :global(.risky) {
		color: var(--orb-warning);
	}
</style>
