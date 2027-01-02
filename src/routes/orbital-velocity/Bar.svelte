<script lang="ts" module>
	/** How much of the talk the pilot had heard when they last left a bar, so it carries on from there. */
	let left: { port: string; turn: number; heard: number } | null = null;
	/** The last card game with another player that they were brought to the table for. */
	let seated = 0;
</script>

<script lang="ts">
	import { dev } from '$app/environment';
	import { CARD_GAME } from '$lib/data/orbitalVelocity/arcadianCards';
	import { newTable } from '$lib/data/orbitalVelocity/barDice';
	import {
		newsAt,
		newTalkIn,
		noteId,
		remembered,
		ROUND_LINE,
		roundTip,
		tonguesAt,
		turnAt
	} from '$lib/data/orbitalVelocity/barLife';
	import { greet, HELLOS, roundAt } from '$lib/data/orbitalVelocity/barRounds';
	import { BAR_LOOKS } from '$lib/data/orbitalVelocity/barRooms';
	import { hasBar } from '$lib/data/orbitalVelocity/bars';
	import { menuAt } from '$lib/data/orbitalVelocity/bartender';
	import { BAR_THINGS } from '$lib/data/orbitalVelocity/barThings';
	import { tipsNear } from '$lib/data/orbitalVelocity/barTips';
	import { bonusText, CREW, CREW_IDS, crewInBar } from '$lib/data/orbitalVelocity/crew';
	import { fishBuyerAt } from '$lib/data/orbitalVelocity/fishBuyers';
	import type { Station } from '$lib/data/orbitalVelocity/flightMusic';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { crewHelmet, helmetOf } from '$lib/data/orbitalVelocity/helmets';
	import { cantTake } from '$lib/data/orbitalVelocity/missions';
	import { madeOut } from '$lib/data/orbitalVelocity/notes';
	import { PORT_SPOTS } from '$lib/data/orbitalVelocity/portSpots';
	import { findSystem } from '$lib/data/orbitalVelocity/systems';
	import { hashText } from '$lib/orbitalVelocity/random';
	import type {
		CrewId,
		EscortOffer,
		MissionOffer,
		OnlinePilot,
		OvOutcome,
		PilotHoldings,
		PortSpot,
		SavedEscort,
		StarSystem,
		SystemObject
	} from '$lib/types/orbitalVelocity';
	import type {
		BarGuest,
		BarStand,
		BarPerson,
		BarPlace,
		BarRoomId,
		BarSpot,
		BarThing,
		FarPlayer
	} from '$lib/types/ovBars';
	import type { LanguageId } from '$lib/types/ovLanguages';
	import type { PuckGame } from '$lib/orbitalVelocity/puckRally';
	import type { PuckAction, PuckInvite } from '$lib/types/ovPuck';
	import { onDestroy, untrack, type ComponentProps } from 'svelte';
	import ArcadianStars from './ArcadianStars.svelte';
	import BarDice from './BarDice.svelte';
	import BarJob from './BarJob.svelte';
	import BarRoom from './BarRoom.svelte';
	import BarScene from './BarScene.svelte';
	import Bartender from './Bartender.svelte';
	import BarTalk from './BarTalk.svelte';
	import PuckTable from './PuckTable.svelte';
	import Hires from './Hires.svelte';
	import type Missions from './Missions.svelte';

	interface Props {
		room: BarRoomId;
		/** What the bar is called. */
		name: string;
		/** What's on the radio there. */
		station: Pick<Station, 'name' | 'dial'>;
		/** The bar changes to the station with this ID. */
		onstation: (id: string) => void;
		description: string;
		/** The work people here have, or null until the server has sent it. */
		offers: MissionOffer[] | null;
		star: StarSystem;
		port: SystemObject;
		pilot: ComponentProps<typeof Missions>['pilot'] &
			Pick<PilotHoldings, 'cards' | 'crew' | 'fish' | 'record' | 'languages'>;
		cards: Omit<
			ComponentProps<typeof ArcadianStars>,
			| 'star'
			| 'port'
			| 'holdings'
			| 'shipClass'
			| 'now'
			| 'onleave'
			| 'sorting'
			| 'guests'
			| 'me'
			| 'elsewhere'
		>;
		puck: {
			wins: PilotHoldings['puckWins'];
			match: PuckGame | null;
			invite: PuckInvite | null;
			note: string;
			connected: boolean;
			onaction: (action: PuckAction) => boolean;
		};
		languages: PilotHoldings['languages'];
		/** The pilot overheard a language. */
		onlanguage: (language: LanguageId) => void;
		notes: PilotHoldings['notes'];
		/** Writes down one of the things said in this turn of the talk. */
		onnote: (turn: number, line: number) => void;
		talk: PilotHoldings['talk'];
		/** The pilot has heard all of this turn of the talk. */
		onheard: (turn: number) => void;
		/** Everyone else who's playing, as far as the server has said. */
		others: OnlinePilot[];
		hires: EscortOffer[] | null;
		escorts: SavedEscort[];
		dice: Extract<OvOutcome, { type: 'gambled' }> | null;
		onaccept: (id: string) => void;
		onrefuse: (id: string) => void;
		onhire: (id: string, keep: boolean) => void;
		onjoin: (id: CrewId) => void;
		/** Sells every space fish aboard to the buyer here. */
		onsellfish: () => void;
		/** The bars where the pilot has bought everyone a round. */
		rounds: PilotHoldings['rounds'];
		onround: () => void;
		/** What the pilot goes by. */
		me: string;
		ongamble: (stake: number, table: number) => void;
		/** The dice have stopped. */
		onsettled: () => void;
		onspot: (spot: PortSpot) => void;
		/** Where in the bar the pilot is. */
		place: BarPlace;
		/** Opens the radio. */
		onradio: () => void;
		/** The pilot is building their deck there. */
		sorting: boolean;
	}

	let {
		room,
		name,
		station,
		onstation,
		description,
		offers,
		star,
		port,
		pilot,
		cards,
		puck,
		languages,
		onlanguage,
		notes,
		onnote,
		talk,
		onheard,
		others,
		hires,
		escorts,
		dice,
		onaccept,
		onrefuse,
		onhire,
		onjoin,
		onsellfish,
		rounds,
		onround,
		me,
		ongamble,
		onsettled,
		onspot,
		place = $bindable(),
		onradio,
		sorting = $bindable()
	}: Props = $props();

	/** Where in the room another player is, by what they're up to. Left out for someone who isn't in the bar. */
	const STANDS: Partial<Record<PortSpot, BarStand>> = {
		room: 'room',
		person: 'room',
		pilots: 'room',
		bartender: 'room',
		talk: 'talk',
		dice: 'dice',
		puck: 'room',
		cards: 'cards',
		deck: 'cards',
		watch: 'cards'
	};
	let guests = $derived(
		others.flatMap(({ id, name, at, spot, rival, sandbox, helmet }): BarGuest[] => {
			const stand = spot && STANDS[spot];
			if (!stand || sandbox || at?.system !== star.id || at.landed !== port.id) return [];
			const busy = spot === 'cards' || spot === 'puck' || rival !== undefined;
			const doing = PORT_SPOTS[spot];
			return [
				{ id, name, stand, spot, helmet: helmetOf(helmet, name), doing, busy, watchable: !!rival }
			];
		})
	);
	const TIED_UP: (PortSpot | undefined)[] = ['puck', 'bout', 'cell'];
	let elsewhere = $derived(
		others.flatMap(({ id, name, at, spot, rival, sandbox, helmet }): FarPlayer[] => {
			if (sandbox || !at?.system || !at.landed || guests.some((guest) => guest.id === id))
				return [];
			const there = at.system === star.id ? star : findSystem(at.system);
			const place = there?.objects.find((object) => object.id === at.landed);
			if (!place || !hasBar(place)) return [];
			const busy = rival !== undefined || TIED_UP.includes(spot);
			return [{ id, name, helmet: helmetOf(helmet, name), port: place.name, busy }];
		})
	);

	let watching = $derived(!!(cards.table?.view ?? cards.table?.over)?.host);

	const TITLES = { dice: 'Space dice', cards: CARD_GAME };

	$effect(() => () => (place = null));

	$effect(() => {
		const view = cards.table?.view;
		if (!view?.rival || (view.id === seated && !view.host)) return;
		if (!view.host) seated = view.id;
		place = 'cards';
	});

	let puckSeated = 0;
	$effect(() => {
		if (!puck.match || puck.match.id === puckSeated) return;
		puckSeated = puck.match.id;
		place = 'puck';
	});
	$effect(() => {
		if (place !== 'puck') return;
		return () => {
			const { match, invite, onaction } = untrack(() => puck);
			if (match) onaction({ leave: match.id });
			if (invite && !invite.incoming) onaction({ cancel: true });
		};
	});

	/** How much of a turn of the talk the pilot has heard already. */
	function heardOf(turn: number): number {
		if (remembered(talk, Date.now()).some((past) => past.port === port.id && past.turn === turn))
			return Infinity;
		return left?.port === port.id && left.turn === turn ? left.heard : 0;
	}

	let now = $state(Date.now());
	/** What's been said stays up until the pilot asks for what's new. */
	let turn = $state(turnAt(Date.now()));
	// svelte-ignore state_referenced_locally
	let heard = $state(heardOf(turn));

	$effect(() => {
		const timer = setInterval(() => (now = Date.now()), 1000);
		return () => clearInterval(timer);
	});

	onDestroy(() => (left = { port: port.id, turn, heard }));

	function listenAgain() {
		turn = turnAt(Date.now());
		heard = heardOf(turn);
	}
	let tongues = $derived(tonguesAt(port, turn));
	let news = $derived(
		newsAt(star, port, turn).map(({ text, kind }, index) => {
			const language = tongues[index];
			const parts = madeOut({ text, language }, languages);
			return {
				language,
				worthKeeping: !!kind || parts.some(({ foreign }) => foreign),
				kept: notes.some(({ id }) => id === noteId(port, turn, index)),
				parts
			};
		})
	);
	/** The dice table they sit down at. Its rules last until they leave the bar. */
	const table = newTable();

	/** The person the pilot is talking to, by their ID. */
	let person = $derived(place?.startsWith('person:') ? place.slice('person:'.length) : null);
	let recruits = $derived(crewInBar(port.id, pilot));
	let aboard = $derived(CREW_IDS.filter((id) => id in pilot.crew.days));
	let buyer = $derived(fishBuyerAt(port));
	/** The pilot has sold some fish to the person who buys them. */
	let sold = $state(false);

	const isCrew = (id: string): id is CrewId => id in CREW;
	let recruiting = $derived(person && isCrew(person) ? person : null);
	let joined = $derived(!!recruiting && recruiting in pilot.crew.days);
	let ready = $derived(joined || recruits.some(({ id, ready }) => id === recruiting && ready));
	let selling = $derived(person === 'fish');
	let patron = $derived(offers?.find(({ id }) => id === person) ?? null);
	let hire = $derived(hires?.find(({ id }) => id === person) ?? null);

	$effect(() => {
		if (person && offers && hires && !people.some(({ id }) => id === person)) place = null;
	});

	$effect(() => {
		if (place === 'cards') onspot(!cards.table ? 'deck' : watching ? 'watch' : 'cards');
		else if (place === 'talk' || place === 'dice' || place === 'bartender' || place === 'puck')
			onspot(place);
		else onspot(hire ? 'pilots' : person ? 'person' : 'room');
	});

	function meet(id: string) {
		sold = false;
		place = `person:${id}`;
	}

	/** The regular whose talk the pilot is hearing, by their index. */
	let talker = $state<number | null>(null);

	/** What there is to see about something, which goes away by itself. */
	let said = $state.raw<{ from: BarThing | number; line: string } | null>(null);
	let order = Math.floor(Math.random() * 100);

	/** The regular who does the talking when the pilot has bought a round. */
	let regular = $derived(hashText(port.id));
	/** The turn of the talk in which they last bought one here, or null if they never have. */
	let bought = $derived(rounds.find((round) => round.port === port.id)?.turn ?? null);
	let tip = $derived(bought === null ? null : roundTip(star, port, bought));
	let tipKept = $derived(
		bought !== null && notes.some(({ id }) => id === noteId(port, bought, ROUND_LINE))
	);
	let keep = $derived(
		tip?.kind && said?.line === tip.text
			? { kept: tipKept, write: () => onnote(bought!, ROUND_LINE) }
			: undefined
	);

	/** The last round that a regular has said something about. */
	let thanked = untrack(() => bought);
	if (thanked !== null)
		untrack(() =>
			say(
				regular,
				HELLOS.map((line) => greet(line, me))
			)
		);
	$effect(() => {
		if (!tip || bought === thanked) return;
		thanked = bought;
		place = null;
		said = { from: regular, line: tip.text };
	});

	$effect(() => {
		if (!said || (keep && !keep.kept)) return;
		const timer = setTimeout(() => (said = null), 5000);
		return () => clearTimeout(timer);
	});

	/** Says the next of a few lines about something. */
	function say(from: BarThing | number, lines: string[]) {
		said = { from, line: lines[order++ % lines.length] };
	}

	/** How many looks a developer has stepped on from the bar's own. */
	let stepped = $state(0);
	let look = $derived.by(() => {
		const rooms = Object.keys(BAR_LOOKS) as BarRoomId[];
		return BAR_LOOKS[rooms[(rooms.indexOf(room) + stepped) % rooms.length]];
	});

	function step() {
		stepped++;
		onstation(look.station);
	}

	let people = $derived.by<BarPerson[]>(() => {
		const everyone: BarPerson[] = (offers ?? []).map(({ id, giver }) => ({
			id,
			name: giver?.name ?? 'Someone at the bar',
			look: giver?.look ?? 'They wave you over.',
			helmet: giver?.helmet,
			wants: 'Has work',
			mission: true
		}));
		const crew = recruits.map(({ id }) => id);
		if (recruiting && joined && !crew.includes(recruiting)) crew.push(recruiting);
		for (const id of crew)
			everyone.push({
				id,
				name: CREW[id].name,
				look: CREW[id].role,
				wants: 'Could join you',
				helmet: CREW[id].helmet
			});
		if (buyer)
			everyone.push({ id: 'fish', name: buyer.name, look: buyer.look, wants: 'Buys space fish' });
		for (const { id, name, about, look: seed, shipClass } of hires ?? [])
			everyone.push({
				id,
				name,
				look: about,
				wants: 'Pilot for hire',
				helmet: crewHelmet(seed, null, shipClass)
			});
		return everyone;
	});

	let waiting = $derived(!!cards.table?.view && !watching);
	let spots = $derived<ComponentProps<typeof BarScene>['spots']>({
		talk: { label: 'Listen in', visit: () => (place = 'talk') },
		cards: {
			label: `${CARD_GAME} card game`,
			note: waiting ? 'Your game is waiting' : undefined,
			news: waiting,
			visit: () => (place = 'cards')
		},
		dice: { label: 'Space dice', visit: () => (place = 'dice') },
		puck: { label: 'Cyberpuck 2070', visit: () => (place = 'puck') },
		radio: { label: 'Radio', note: `${station.name} ${station.dial}`, visit: onradio },
		bartender: { label: 'Bartender', visit: () => (place = 'bartender') }
	} satisfies Record<BarSpot, unknown>);
</script>

{#snippet about(name: string, line: string)}
	<header class="p-4">
		<h4 class="game-title game-title-small">{name}</h4>
		<p class="m-0 mt-1 text-orb-muted">{line}</p>
	</header>
{/snippet}

{#if puck.invite?.incoming}
	{@const { id, name } = puck.invite.player}
	<div class="game-window-foot flex flex-wrap items-center gap-2 px-4 py-2">
		<p class="m-0 mr-auto text-white" role="status">{name} invites you to play Cyberpuck 2070.</p>
		<button class="game-btn-primary" onclick={() => puck.onaction({ answer: id, yes: true })}
			>Play</button
		>
		<button class="game-btn-secondary" onclick={() => puck.onaction({ answer: id, yes: false })}
			>Decline</button
		>
	</div>
{/if}
{#if place !== 'dice' && place !== 'cards'}
	<BarScene
		{look}
		{name}
		seed={stepped ? `${port.id}:${stepped}` : port.id}
		{spots}
		{guests}
		onguest={(id) => {
			const guest = guests.find((one) => one.id === id);
			if (guest?.watchable) cards.onask({ watch: id });
			else if (guest) cards.onpick(guest);
		}}
		said={said && { ...said, keep }}
		onlook={(id) => say(id, BAR_THINGS[id].lines)}
		dim={!!person || place === 'bartender' || place === 'puck'}
		listening={place === 'talk'}
		{talker}
		onswitch={dev ? step : undefined}
	>
		{#snippet children({ pixel, width, tableEnd, talkers, lines, high })}
			{#if place === 'talk'}
				{#key turn}
					<BarTalk
						seed={`${port.id}:${turn}`}
						lines={news}
						{languages}
						{onlanguage}
						onkeep={(line) => onnote(turn, line)}
						onheard={() => onheard(turn)}
						minutes={Math.ceil(newTalkIn(turn, now) / 60_000)}
						onlisten={listenAgain}
						bind:heard
						{talkers}
						bind:talker
						palette={look.palette}
						{pixel}
						{width}
					/>
				{/key}
			{:else if place === 'puck'}
				{#key puck.match?.id}
					<PuckTable {puck} {guests} {me} palette={look.palette} />
				{/key}
			{:else if place === 'bartender'}
				<Bartender
					menu={menuAt(port)}
					people={offers && people}
					onmeet={meet}
					tips={() => [
						...(tip && bought === turnAt(now) ? [tip.text] : []),
						...tipsNear(star, port, aboard)
					]}
					round={roundAt(port)}
					credits={pilot.credits}
					regular={bought === null ? null : me}
					served={bought === turnAt(now)}
					{onround}
					palette={look.palette}
					{pixel}
					{width}
				/>
			{:else}
				<BarRoom
					{description}
					palette={look.palette}
					people={offers && people}
					picked={person}
					onpick={meet}
					{pixel}
					{width}
					{tableEnd}
					{me}
					{guests}
					{lines}
					{high}
				>
					{#if hire}
						<Hires
							offer={hire}
							wing={escorts.length}
							credits={pilot.credits}
							palette={look.palette}
							{pixel}
							{onhire}
						/>
					{:else if recruiting}
						{@const { name, role, about: story, quote, find, bonus } = CREW[recruiting]}
						<article class="person game-well flex flex-col">
							{@render about(name, role)}
							<div class="flex max-w-prose flex-col gap-2 px-4 pb-4">
								<p class="m-0 text-xl leading-snug text-white" role="status">
									“{ready || find.in !== 'bar' ? quote : find.waits}”
								</p>
								<p class="m-0 text-orb-muted">{story}</p>
								{#if joined}
									<p class="m-0 text-white">
										{name} is in your crew. The Crew tab in Ship status has who sits where.
									</p>
								{/if}
							</div>
							<footer class="game-window-foot px-4 py-3">
								<div>
									<p class="game-label m-0">Aboard your ship</p>
									<p class="m-0 text-white">
										{bonusText(recruiting, 0)}, growing to {Math.round(bonus.to * 100)}%.
									</p>
								</div>
								{#if ready && !joined}
									<button
										class="game-btn-primary ml-auto"
										onclick={() => recruiting && onjoin(recruiting)}
									>
										Take {name.split(' ')[0]} aboard
									</button>
								{/if}
							</footer>
						</article>
					{:else if selling && buyer}
						<article class="person game-well flex flex-col">
							{@render about(buyer.name, buyer.look)}
							<p class="m-0 max-w-prose px-4 pb-4 text-xl leading-snug text-white" role="status">
								“{pilot.fish ? buyer.quote : sold ? buyer.thanks : buyer.empty}”
							</p>
							<footer class="game-window-foot px-4 py-3">
								<div>
									<p class="game-label m-0">Pays for a space fish</p>
									<p class="m-0 text-3xl leading-tight text-white tabular-nums">
										{formatCredits(buyer.price)}
									</p>
								</div>
								<div class="ml-auto flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
									{#if pilot.fish}
										<p class="m-0 text-orb-muted tabular-nums">
											{pilot.fish.toLocaleString('en-US')} aboard
										</p>
										<button
											class="game-btn-primary"
											onclick={() => {
												sold = true;
												onsellfish();
											}}
										>
											Sell all for {formatCredits(pilot.fish * buyer.price)}
										</button>
									{:else}
										<p class="m-0 text-orb-muted">You have no space fish.</p>
									{/if}
								</div>
							</footer>
						</article>
					{:else if patron}
						<article class="person game-well flex flex-col md:max-h-full">
							<BarJob
								offer={patron}
								name={patron.giver?.name ?? 'Someone at the bar'}
								look={patron.giver?.look ?? 'They wave you over.'}
								day={pilot.day}
								own={pilot.ship.shipClass}
								why={cantTake(pilot, patron)}
								onaccept={() => onaccept(patron.id)}
								ondecline={() => onrefuse(patron.id)}
							/>
						</article>
					{/if}
				</BarRoom>
			{/if}
		{/snippet}
	</BarScene>
{:else}
	<section
		class={[
			'flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 sm:px-5',
			place === 'dice' || (place === 'cards' && cards.table) ? 'py-2' : 'py-4'
		]}
		aria-label={TITLES[place]}
	>
		{#if place === 'cards'}
			<ArcadianStars
				{star}
				{port}
				holdings={pilot}
				shipClass={pilot.ship.shipClass}
				{me}
				{now}
				{guests}
				{elsewhere}
				onleave={() => (place = null)}
				bind:sorting
				{...cards}
			/>
		{:else}
			<BarDice {table} credits={pilot.credits} {dice} {ongamble} {onsettled} />
		{/if}
	</section>
{/if}

<style>
	.person {
		border-top: 2px solid var(--orb-highlight);
	}
</style>
