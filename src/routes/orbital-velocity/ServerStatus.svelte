<script lang="ts">
	import { formatCredits, GOODS } from '$lib/data/orbitalVelocity/goods';
	import { COUNTRIES } from '$lib/data/orbitalVelocity/flags';
	import { helmetOf } from '$lib/data/orbitalVelocity/helmets';
	import { PORT_SPOTS } from '$lib/data/orbitalVelocity/portSpots';
	import { stationAt } from '$lib/data/orbitalVelocity/projects';
	import { isShipClass, SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { EVENT_KINDS } from '$lib/data/orbitalVelocity/systemEvents';
	import { findSystem, SYSTEMS } from '$lib/data/orbitalVelocity/systems';
	import { readTitle, titled } from '$lib/data/orbitalVelocity/titles';
	import type { CountryId, DeedId, PilotHelmet, SystemEvent } from '$lib/types/orbitalVelocity';
	import type {
		GoalStatus,
		ServerStatus,
		TravellerStatus,
		WorldChange
	} from '$lib/types/ovServerStatus';
	import ServerEventForm from './ServerEventForm.svelte';
	import ServerGoalForm from './ServerGoalForm.svelte';
	import ConfirmButton from './ui/ConfirmButton.svelte';
	import GameWindow from './ui/GameWindow.svelte';
	import HelmetView from './ui/HelmetView.svelte';
	import LoadingBar from './ui/LoadingBar.svelte';
	import Meter from './ui/Meter.svelte';
	import TuneTabs from './ui/TuneTabs.svelte';

	interface Props {
		onclose: () => void;
	}

	let { onclose }: Props = $props();

	const REFRESH_MS = 5000;
	const MOST_PRICES = 15;
	const MINUTE = 60_000;
	const HOUR = 60 * MINUTE;
	const DAY = 24 * HOUR;

	const TONES: Record<(typeof EVENT_KINDS)[SystemEvent['kind']]['tone'], string> = {
		danger: 'var(--orb-danger)',
		warning: 'var(--orb-warning)',
		calm: 'var(--orb-highlight)'
	};

	let server = $state.raw<ServerStatus | null>(null);
	let failed = $state(false);
	let tab = $state<'players' | 'goals' | 'events' | 'travellers' | 'messages' | 'systems'>(
		'players'
	);
	let busy = $state(false);
	let refused = $state('');
	/** The form that's open: the section and the ID of what it changes, or null for a new one. */
	let editing = $state.raw<{
		what: 'goal' | 'event' | 'count' | 'roamer';
		id: string | null;
	} | null>(null);
	let count = $state<number | null>(0);
	let sendTo = $state('');
	/** Answers to anything asked before the last change was made are out of date. */
	let changes = 0;

	const destinations = SYSTEMS.filter(({ traffic }) => !!traffic).toSorted((a, b) =>
		a.name.localeCompare(b.name)
	);

	const isEditing = (what: NonNullable<typeof editing>['what'], id: string | null) =>
		editing?.what === what && editing.id === id;

	function edit(what: NonNullable<typeof editing>['what'], id: string | null) {
		refused = '';
		editing = { what, id };
	}

	async function change(what: WorldChange) {
		if (busy) return;
		busy = true;
		refused = '';
		try {
			const res = await fetch('/api/orbital-velocity/server-status', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(what),
				signal: AbortSignal.timeout(15_000)
			});
			const answer = await res.json();
			if (!res.ok) throw new Error(answer.message);
			changes++;
			server = answer;
			editing = null;
		} catch (err) {
			refused =
				err instanceof Error && err.name === 'Error' && err.message
					? err.message
					: 'The server didn’t answer, so check whether that worked';
		} finally {
			busy = false;
		}
	}

	$effect(() => {
		let asking = false;
		const refresh = async () => {
			if (document.hidden || asking) return;
			asking = true;
			const asked = changes;
			try {
				const res = await fetch('/api/orbital-velocity/server-status', {
					signal: AbortSignal.timeout(10_000)
				});
				if (!res.ok) throw new Error(`Status ${res.status}`);
				const answer = await res.json();
				if (asked === changes) server = answer;
				failed = false;
			} catch {
				failed = true;
			} finally {
				asking = false;
			}
		};
		void refresh();
		const timer = setInterval(refresh, REFRESH_MS);
		document.addEventListener('visibilitychange', refresh);
		return () => {
			clearInterval(timer);
			document.removeEventListener('visibilitychange', refresh);
		};
	});

	const whole = (count: number) => Math.round(count).toLocaleString('en-US');
	const now = $derived(server?.now ?? 0);
	const online = $derived(new Set(server?.online.map(({ id }) => id)));
	const champions = $derived(
		(server?.players ?? [])
			.filter(({ arenaScore }) => arenaScore)
			.toSorted((a, b) => b.arenaScore! - a.arenaScore!)
			.slice(0, 5)
	);
	const readouts = $derived(
		server
			? [
					['Online now', whole(server.online.length)],
					['Players', whole(server.playerCount)],
					['Server up for', lasting(now - server.startedAt)],
					['Version', server.version]
				]
			: []
	);

	/** The same object for the same helmet, so that it isn't drawn again with every refresh. */
	const helmets = new Map<string, PilotHelmet>();
	function sameHelmet(helmet: PilotHelmet | null | undefined, name: string): PilotHelmet {
		const own = helmetOf(helmet, name);
		const key = JSON.stringify(own);
		const known = helmets.get(key) ?? own;
		helmets.set(key, known);
		return known;
	}

	const tabs = $derived(
		server
			? ([
					['players', 'Players', server.playerCount],
					['goals', 'Community goals', server.goals.filter(({ ended }) => !ended).length],
					['events', 'Events', server.events.filter(({ start }) => start <= now).length],
					['travellers', 'Travelling captains', server.travellers.length],
					['messages', 'Messages', server.beacons.length],
					['systems', 'Systems and prices']
				] as const)
			: []
	);

	const nameOf = (system: string | null) => findSystem(system)?.name ?? system ?? 'Unknown';
	const shipName = (ship: string | null) => (isShipClass(ship) ? SHIPS[ship].name : (ship ?? ''));

	function lasting(ms: number): string {
		if (ms < MINUTE) return 'under a minute';
		if (ms < HOUR) return `${Math.floor(ms / MINUTE)} min`;
		if (ms < DAY) return `${Math.floor(ms / HOUR)} h ${Math.floor((ms % HOUR) / MINUTE)} min`;
		return `${Math.floor(ms / DAY)} d ${Math.floor((ms % DAY) / HOUR)} h`;
	}

	const clock = new Intl.DateTimeFormat(undefined, {
		weekday: 'short',
		hour: 'numeric',
		minute: '2-digit'
	});

	function progress({ ended, delivered, project: { needs } }: GoalStatus): string {
		if (ended) return 'Ended';
		return delivered >= needs ? 'Finished' : `${delivered} of ${needs} deliveries`;
	}

	const ago = (at: number) => (now - at < MINUTE ? 'Just now' : `${lasting(now - at)} ago`);

	function placeOf(systemId: string | null, landed: string | null): string {
		const port = findSystem(systemId)?.objects.find(({ id }) => id === landed);
		return port ? `${port.name}, ${nameOf(systemId)}` : nameOf(systemId);
	}

	function whereIs({ at, sandbox }: ServerStatus['online'][number]): string {
		if (sandbox) return 'In the Sandbox';
		if (!at) return 'Joining';
		if (!at.system) return 'In hyperspace';
		return placeOf(at.system, at.landed);
	}

	function doing({ at, live, spot }: ServerStatus['online'][number]): string {
		if (live && !live.connected) return 'Lost connection';
		if (live?.arena) return 'In the arena';
		if (!at?.system) return '';
		if (spot) return PORT_SPOTS[spot];
		return at.landed ? 'In port' : at.jumping ? 'Jumping' : 'Flying';
	}

	function whereabouts({ system, next, jumping, fighting, backAt, away }: TravellerStatus): string {
		if (away) return 'Sent away';
		if (backAt) return `Brought down, back in ${lasting(backAt - now)}`;
		if (!system) return 'Nowhere right now';
		if (fighting) return `In ${nameOf(system)}, in a fight`;
		if (jumping && next) return `Jumping from ${nameOf(system)} to ${nameOf(next)}`;
		return next ? `In ${nameOf(system)}, ${nameOf(next)} next` : `In ${nameOf(system)}`;
	}
</script>

{#snippet heading(title: string, count?: number)}
	<h3 class="game-heading m-0">
		{title}
		{#if count !== undefined}
			<span class="text-orb-subtle tabular-nums">{whole(count)}</span>
		{/if}
	</h3>
{/snippet}

{#snippet pilotName(
	name: string,
	title: DeedId | null | undefined,
	helmet: PilotHelmet | null | undefined,
	country: CountryId | null | undefined
)}
	<HelmetView helmet={sameHelmet(helmet, name)} class="size-10 shrink-0" />
	{#if country}
		<img
			src={COUNTRIES[country].flag}
			alt={COUNTRIES[country].name}
			title={COUNTRIES[country].name}
			class="h-2 w-auto shrink-0"
		/>
	{/if}
	<span class="wrap-anywhere text-white">{titled(name, title)}</span>
{/snippet}

{#snippet empty(text: string)}
	<p class="m-0 text-orb-muted">{text}</p>
{/snippet}

{#snippet columns(names: string[])}
	<thead>
		<tr class="border-b border-border-faint text-sm text-orb-subtle">
			{#each names as name (name)}<th class="py-1 pr-3 font-normal">{name}</th>{/each}
		</tr>
	</thead>
{/snippet}

<GameWindow title="Server" size="full" kicker="Admins only" tone="admin" {onclose}>
	{#if server}
		<div class="sticky top-0 z-10 flex shrink-0 flex-col gap-3 bg-bg-deep pb-1">
			<dl class="m-0 grid shrink-0 grid-cols-2 gap-2 lg:grid-cols-4">
				{#each readouts as [label, value] (label)}
					<div class="game-readout">
						<dt class="game-label">{label}</dt>
						<dd class="game-text m-0 text-2xl leading-none text-white tabular-nums">{value}</dd>
					</div>
				{/each}
			</dl>
			<TuneTabs
				{tabs}
				bind:tab
				label="Parts of the server"
				large
				sticky={false}
				onpick={() => {
					editing = null;
					refused = '';
				}}
			/>
		</div>

		{#if tab === 'players'}
			<div class="flex min-w-0 flex-col gap-6">
				<section class="flex flex-col gap-2">
					{@render heading('Online now', server.online.length)}
					{#if server.online.length}
						<div class="overflow-x-auto">
							<table class="w-full border-collapse text-left">
								{@render columns(['Pilot', 'Ship', 'Where', 'Doing', 'Missions', 'Credits'])}
								<tbody>
									{#each server.online as pilot (pilot.id)}
										<tr class="border-b border-border-faint">
											<td class="py-1.5 pr-3"
												><div class="flex min-w-48 items-center gap-2.5">
													{@render pilotName(
														pilot.name,
														pilot.title,
														pilot.helmet,
														pilot.live?.country
													)}
													{#if pilot.live?.guest}
														<span class="text-sm text-orb-subtle">(guest)</span>
													{:else if pilot.live && !pilot.live.saves}
														<span class="text-sm text-orb-warning">(not being saved)</span>
													{/if}
												</div>
											</td>
											<td class="py-1.5 pr-3">{shipName(pilot.at?.shipClass ?? null)}</td>
											<td class="py-1.5 pr-3">{whereIs(pilot)}</td>
											<td class="py-1.5 pr-3">{doing(pilot)}</td>
											<td class="py-1.5 pr-3 tabular-nums">{pilot.live?.missions ?? ''}</td>
											<td class="py-1.5 pr-3 whitespace-nowrap tabular-nums">
												{pilot.live?.credits == null ? '' : formatCredits(pilot.live.credits)}
											</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
					{:else}
						{@render empty('Nobody is playing')}
					{/if}
				</section>

				<section class="flex flex-col gap-2">
					{@render heading('All players', server.playerCount)}
					{#if server.players.length}
						<div class="overflow-x-auto">
							<table class="w-full border-collapse text-left">
								{@render columns([
									'Pilot',
									'Ship',
									'Where',
									'Time played',
									'Last saved',
									'Credits'
								])}
								<tbody>
									{#each server.players as player (player.id)}
										<tr class="border-b border-border-faint">
											<td class="py-1.5 pr-3"
												><div class="flex min-w-48 items-center gap-2.5">
													{@render pilotName(
														player.name,
														readTitle(player.title),
														player.helmet,
														player.country
													)}
													{#if online.has(player.id)}
														<span class="text-sm text-(--orb-success)">online</span>
													{/if}
												</div>
											</td>
											<td class="py-1.5 pr-3">{shipName(player.ship)}</td>
											<td class="py-1.5 pr-3">{placeOf(player.system, player.landed)}</td>
											<td class="py-1.5 pr-3 whitespace-nowrap tabular-nums">
												{player.minutes ? lasting(player.minutes * MINUTE) : ''}
											</td>
											<td class="py-1.5 pr-3 whitespace-nowrap tabular-nums">
												{ago(player.savedAt)}
											</td>
											<td class="py-1.5 pr-3 whitespace-nowrap tabular-nums">
												{player.credits === null ? '' : formatCredits(player.credits)}
											</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
						{#if server.players.length < server.playerCount}
							{@render empty(`Only the last ${whole(server.players.length)} to play are listed`)}
						{/if}
					{:else}
						{@render empty('Nobody has a saved pilot yet')}
					{/if}
				</section>
			</div>
		{:else if tab === 'goals'}
			<section class="list">
				{#if isEditing('goal', null)}
					<ServerGoalForm
						goal={null}
						used={server.goals.flatMap(({ ended, project }) => (ended ? [] : [project.port]))}
						{busy}
						onsave={change}
						oncancel={() => (editing = null)}
					/>
				{:else}
					<button
						class="game-btn-secondary game-btn-small self-start"
						onclick={() => edit('goal', null)}>New goal</button
					>
				{/if}
				{#each server.goals as goal (goal.id)}
					{@const place = stationAt(goal.project.port)}
					{@const { needs, title } = goal.project}
					<div class={['item goal', goal.ended && 'opacity-70']}>
						<div class="row">
							<div class="min-w-0 flex-1">
								<p class="m-0 wrap-anywhere text-white">{title}</p>
								<p class="m-0 text-sm text-orb-subtle">
									<span class="text-(--game-community) tabular-nums">{progress(goal)}</span>
									· {place ? `${place.port.name}, ${place.system.name}` : 'A station that’s gone'}
									{#if goal.project.closes && !goal.ended && goal.delivered < needs}
										· Closed until it’s finished
									{/if}
								</p>
							</div>
							{#if editing?.id !== goal.id}
								<div class="controls">
									{#if goal.ended}
										<button
											class="game-btn-secondary game-btn-small"
											disabled={busy}
											onclick={() => change({ do: 'goal-end', id: goal.id, ended: false })}
											>Open again</button
										>
										{#if goal.added}
											<ConfirmButton
												label="Delete"
												question="Delete this goal for good?"
												disabled={busy}
												onconfirm={() => change({ do: 'goal-delete', id: goal.id })}
											/>
										{/if}
									{:else}
										<button
											class="game-btn-secondary game-btn-small"
											onclick={() => edit('goal', goal.id)}>Edit</button
										>
										<button
											class="game-btn-secondary game-btn-small"
											onclick={() => {
												count = goal.delivered;
												edit('count', goal.id);
											}}>Set deliveries</button
										>
										<ConfirmButton
											label="End"
											question="End it, with the station back to how it was before?"
											disabled={busy}
											onconfirm={() => change({ do: 'goal-end', id: goal.id, ended: true })}
										/>
									{/if}
								</div>
							{/if}
						</div>
						{#if !goal.ended}
							<Meter value={goal.delivered} most={needs} />
							{#if goal.pilots.length}
								<ul class="m-0 list-none p-0 text-sm">
									{#each goal.pilots as { name, deliveries, lastAt }, i (i)}
										<li class="flex justify-between gap-3">
											<span class="wrap-anywhere">{name ?? 'Deleted account'}</span>
											<span class="shrink-0 text-orb-subtle tabular-nums">
												{deliveries} delivered, last {ago(lastAt).toLowerCase()}
											</span>
										</li>
									{/each}
								</ul>
							{/if}
							{#if goal.project.base}
								<p class="m-0 text-sm text-orb-subtle">{goal.project.base} set by an admin</p>
							{/if}
						{/if}
						{#if isEditing('goal', goal.id)}
							<ServerGoalForm
								{goal}
								used={[]}
								{busy}
								onsave={change}
								oncancel={() => (editing = null)}
							/>
						{:else if isEditing('count', goal.id)}
							<div class="flex flex-wrap items-end gap-2">
								<label class="game-labelled w-28">
									<span class="game-label">Deliveries</span>
									<input class="game-field" type="number" min="0" max={needs} bind:value={count} />
								</label>
								<ConfirmButton
									label="Set"
									question={count
										? `Set it to ${count} of ${needs}?`
										: 'Start it over from nothing?'}
									yes="Yes"
									disabled={busy || count === null}
									onconfirm={() => change({ do: 'goal-count', id: goal.id, count: count ?? 0 })}
								/>
								<button class="game-btn-secondary game-btn-small" onclick={() => (editing = null)}
									>Cancel</button
								>
							</div>
						{/if}
					</div>
				{/each}
			</section>
		{:else if tab === 'events'}
			<section class="list">
				{#if isEditing('event', null)}
					<ServerEventForm
						event={null}
						{now}
						{busy}
						onsave={change}
						oncancel={() => (editing = null)}
					/>
				{:else}
					<button
						class="game-btn-secondary game-btn-small self-start"
						onclick={() => edit('event', null)}>New event</button
					>
				{/if}
				{#each server.events as event (event.id)}
					{@const coming = event.start > now}
					<div class="item">
						<div class="row">
							<div class="min-w-0 flex-1">
								<p
									class={['m-0 flex items-center gap-2', coming ? 'text-orb-muted' : 'text-white']}
								>
									<span
										class={['inline-block size-2.5 shrink-0', coming && 'opacity-50']}
										style:background={TONES[EVENT_KINDS[event.kind].tone]}
									></span>
									{EVENT_KINDS[event.kind].name} in {nameOf(event.system)}
								</p>
								<p class="m-0 text-sm text-orb-subtle tabular-nums">
									{coming
										? `${clock.format(event.start)}, for ${lasting(event.end - event.start)}`
										: `${lasting(event.end - now)} left`}
								</p>
							</div>
							{#if editing?.id !== event.id}
								<div class="controls">
									<button
										class="game-btn-secondary game-btn-small"
										onclick={() => edit('event', event.id)}>Edit</button
									>
									<ConfirmButton
										label={coming ? 'Call off' : 'End'}
										question={coming ? 'Call it off?' : 'End it now?'}
										disabled={busy}
										onconfirm={() => change({ do: 'event-end', id: event.id })}
									/>
								</div>
							{/if}
						</div>
						{#if isEditing('event', event.id)}
							<ServerEventForm
								{event}
								{now}
								{busy}
								onsave={change}
								oncancel={() => (editing = null)}
							/>
						{/if}
					</div>
				{:else}
					{@render empty('Nothing unusual')}
				{/each}
			</section>
		{:else if tab === 'travellers'}
			<section class="list">
				{#each server.travellers as traveller (traveller.id)}
					{@const gone = traveller.away || !!traveller.backAt}
					<div class="item">
						<div class="row">
							<div class="min-w-0 flex-1">
								<p class="m-0 text-(--game-roamer)">
									{traveller.name}
									{#if traveller.elite}<span class="game-tag">Elite</span>{/if}
								</p>
								<p
									class={[
										'm-0 text-sm',
										traveller.fighting ? 'text-(--orb-danger)' : 'text-orb-subtle'
									]}
								>
									{whereabouts(traveller)}
								</p>
							</div>
							{#if editing?.id !== traveller.id}
								<div class="controls">
									{#if gone}
										<button
											class="game-btn-secondary game-btn-small"
											disabled={busy}
											onclick={() => change({ do: 'roamer-back', id: traveller.id })}
											>Bring back</button
										>
									{/if}
									<button
										class="game-btn-secondary game-btn-small"
										onclick={() => {
											sendTo = '';
											edit('roamer', traveller.id);
										}}>Move</button
									>
									{#if !traveller.away}
										<button
											class="game-btn-secondary game-btn-small"
											disabled={busy}
											onclick={() => change({ do: 'roamer', id: traveller.id, system: null })}
											>Despawn</button
										>
									{/if}
								</div>
							{/if}
						</div>
						{#if isEditing('roamer', traveller.id)}
							<div class="flex flex-wrap items-end gap-2">
								<label class="game-labelled min-w-40 flex-1">
									<span class="game-label">Send to</span>
									<select class="game-field" bind:value={sendTo}>
										<option value="" disabled>Pick a system</option>
										{#each destinations as { id, name } (id)}
											<option value={id}>{name}</option>
										{/each}
									</select>
								</label>
								<button
									class="game-btn-primary game-btn-small"
									disabled={busy || !sendTo}
									onclick={() => change({ do: 'roamer', id: traveller.id, system: sendTo })}
									>Send</button
								>
								<button class="game-btn-secondary game-btn-small" onclick={() => (editing = null)}
									>Cancel</button
								>
							</div>
						{/if}
					</div>
				{/each}
			</section>
		{:else if tab === 'messages'}
			<section class="list">
				{#each server.beacons as beacon (beacon.id)}
					<div class="item">
						<div class="row">
							<div class="min-w-0 flex-1">
								<p class="m-0 wrap-anywhere text-white">{beacon.text}</p>
								<p class="m-0 text-sm text-orb-subtle">
									{beacon.name} · {nameOf(beacon.system)} · {ago(beacon.at)}
								</p>
							</div>
							<div class="controls">
								<ConfirmButton
									label="Delete"
									question="Delete this message for good?"
									disabled={busy}
									onconfirm={() => change({ do: 'beacon', id: beacon.id })}
								/>
							</div>
						</div>
					</div>
				{:else}
					{@render empty('No messages are out')}
				{/each}
			</section>
		{:else}
			<div class="grid gap-x-8 gap-y-6 xl:grid-cols-2">
				<section class="flex flex-col gap-2">
					{@render heading('Prices moved by trading', server.prices.length)}
					{#if server.prices.length}
						<table class="w-full border-collapse text-left">
							{@render columns(['Port', 'Cargo', 'Price', 'Moved'])}
							<tbody>
								{#each server.prices.slice(0, MOST_PRICES) as moved (`${moved.system}:${moved.port}:${moved.good}`)}
									<tr class="border-b border-border-faint">
										<td class="py-1.5 pr-3 text-white">
											{moved.port}
											<span class="text-sm text-orb-subtle">{nameOf(moved.system)}</span>
										</td>
										<td class="py-1.5 pr-3">{GOODS[moved.good].name}</td>
										<td class="py-1.5 pr-3 whitespace-nowrap tabular-nums">
											{formatCredits(moved.price)}
										</td>
										<td class="py-1.5 pr-3 whitespace-nowrap tabular-nums">
											{moved.moved > 0 ? '▲' : '▼'}
											{Math.round(Math.abs(moved.moved) * 100)}%
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
						{#if server.prices.length > MOST_PRICES}
							{@render empty(`And ${whole(server.prices.length - MOST_PRICES)} that moved less`)}
						{/if}
					{:else}
						{@render empty('Every price is where it started')}
					{/if}
				</section>
				<div class="flex min-w-0 flex-col gap-6">
					<section class="flex flex-col gap-2">
						{@render heading('Systems in use', server.systems.length)}
						{#if server.systems.length}
							<table class="w-full border-collapse text-left">
								{@render columns(['System', 'Players', 'Other ships', 'Crates adrift'])}
								<tbody>
									{#each server.systems as system (system.id)}
										<tr class="border-b border-border-faint">
											<td class="py-1.5 pr-3 text-white">{nameOf(system.id)}</td>
											<td class="py-1.5 pr-3 tabular-nums">{system.pilots}</td>
											<td class="py-1.5 pr-3 tabular-nums">{system.ships}</td>
											<td class="py-1.5 pr-3 tabular-nums">{system.crates}</td>
										</tr>
									{/each}
								</tbody>
							</table>
						{:else}
							{@render empty('The server only runs systems with a player in them')}
						{/if}
					</section>

					{#if champions.length}
						<section class="flex flex-col gap-2">
							{@render heading('Arena high scores')}
							{#each champions as { id, name, arenaScore } (id)}
								<div class="flex justify-between gap-3">
									<span class="wrap-anywhere text-white">{name}</span>
									<span class="tabular-nums">{whole(arenaScore ?? 0)}</span>
								</div>
							{/each}
						</section>
					{/if}
				</div>
			</div>
		{/if}
	{:else if !failed}
		<LoadingBar label="Asking the server…" progress={null} />
	{/if}
	{#if failed && !server}
		<p class="game-error m-0" role="alert">
			The server didn’t answer. Trying again every few seconds
		</p>
	{/if}
	{#snippet status()}
		{#if refused}
			<span class="game-error" role="alert">{refused}</span>
		{:else if failed}
			The server stopped answering, so this may be out of date
		{:else}
			Updates every 5 seconds
		{/if}
	{/snippet}
</GameWindow>

<style>
	.list {
		display: flex;
		flex-direction: column;
		gap: var(--game-gap);
		width: 100%;
		max-width: 60rem;
	}

	.item {
		display: flex;
		flex-direction: column;
		gap: var(--game-gap-sm);
		padding-bottom: var(--game-gap);
		border-bottom: 1px solid var(--orb-border-faint);
	}

	.row {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--game-gap-lg);
	}

	.controls {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: var(--game-gap-sm);
		max-width: 70%;
	}

	.goal :global(.game-progress-bar) {
		background: var(--game-community);
	}
</style>
