<script lang="ts" module>
	/** How much of the talk the pilot had heard when they last left a bar, so it carries on from there. */
	let left: { port: string; turn: number; heard: number } | null = null;
</script>

<script lang="ts">
	import { CARD_GAME } from '$lib/data/orbitalVelocity/arcadianCards';
	import { newTable } from '$lib/data/orbitalVelocity/barDice';
	import {
		newsAt,
		newTalkIn,
		noteId,
		remembered,
		tonguesAt,
		turnAt
	} from '$lib/data/orbitalVelocity/barLife';
	import { bonusText, CREW, crewInBar } from '$lib/data/orbitalVelocity/crew';
	import { fishBuyerAt } from '$lib/data/orbitalVelocity/fishBuyers';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { cantTake } from '$lib/data/orbitalVelocity/missions';
	import { madeOut } from '$lib/data/orbitalVelocity/notes';
	import type {
		CrewId,
		EscortOffer,
		MissionOffer,
		OvOutcome,
		PilotHoldings,
		PortSpot,
		SavedEscort,
		StarSystem,
		SystemObject
	} from '$lib/types/orbitalVelocity';
	import type { LanguageId } from '$lib/types/ovLanguages';
	import { onDestroy, type ComponentProps } from 'svelte';
	import ArcadianStars from './ArcadianStars.svelte';
	import BarDice from './BarDice.svelte';
	import BarJob from './BarJob.svelte';
	import BarTalk from './BarTalk.svelte';
	import Hires from './Hires.svelte';
	import type Missions from './Missions.svelte';
	import PilotShot from './ui/PilotShot.svelte';
	import PlaceTabs, { type PlaceTab } from './ui/PlaceTabs.svelte';
	import StatusIcon, { type StatusIconId } from './ui/StatusIcon.svelte';

	interface Props {
		description: string;
		/** The work people here have, or null until the server has sent it. */
		offers: MissionOffer[] | null;
		star: StarSystem;
		port: SystemObject;
		pilot: ComponentProps<typeof Missions>['pilot'] &
			Pick<PilotHoldings, 'cards' | 'crew' | 'fish' | 'record' | 'languages'>;
		cards: Omit<
			ComponentProps<typeof ArcadianStars>,
			'star' | 'port' | 'holdings' | 'shipClass' | 'now' | 'onleave' | 'sorting'
		>;
		languages: PilotHoldings['languages'];
		/** The pilot overheard a language. */
		onlanguage: (language: LanguageId) => void;
		notes: PilotHoldings['notes'];
		/** Writes down one of the things said in this turn of the talk. */
		onnote: (turn: number, line: number) => void;
		talk: PilotHoldings['talk'];
		/** The pilot has heard all of this turn of the talk. */
		onheard: (turn: number) => void;
		hires: EscortOffer[] | null;
		escorts: SavedEscort[];
		dice: Extract<OvOutcome, { type: 'gambled' }> | null;
		onaccept: (id: string) => void;
		onrefuse: (id: string) => void;
		onhire: (id: string, keep: boolean) => void;
		onjoin: (id: CrewId) => void;
		/** Sells every space fish aboard to the buyer here. */
		onsellfish: () => void;
		ondismiss: (id: string) => void;
		ongamble: (stake: number, table: number) => void;
		/** The dice have stopped. */
		onsettled: () => void;
		onspot: (spot: PortSpot) => void;
		/** The pilot is on the card game's page. */
		atCards: boolean;
		/** The pilot is building their deck there. */
		sorting: boolean;
	}

	let {
		description,
		offers,
		star,
		port,
		pilot,
		cards,
		languages,
		onlanguage,
		notes,
		onnote,
		talk,
		onheard,
		hires,
		escorts,
		dice,
		onaccept,
		onrefuse,
		onhire,
		onjoin,
		onsellfish,
		ondismiss,
		ongamble,
		onsettled,
		onspot,
		atCards = $bindable(),
		sorting = $bindable()
	}: Props = $props();

	type Page = 'room' | 'talk' | 'pilots' | 'dice' | 'cards';
	const TITLES: Record<Page, string> = {
		room: 'The room',
		talk: 'Talk at the bar',
		pilots: 'Pilots for hire',
		dice: 'Space dice',
		cards: CARD_GAME
	};
	const ICONS: Record<Page, StatusIconId> = {
		room: 'crew',
		talk: 'talk',
		pilots: 'escorts',
		dice: 'dice',
		cards: 'cards'
	};

	let page = $state<Page>('room');
	$effect(() => {
		atCards = page === 'cards';
		return () => (atCards = false);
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

	/** The person the pilot is talking to. */
	let talkingTo = $state<string | null>(null);
	let patron = $derived(offers?.find(({ id }) => id === talkingTo) ?? null);
	let recruits = $derived(crewInBar(port.id, pilot));
	let recruiting = $state<CrewId | null>(null);
	let joined = $derived(!!recruiting && recruiting in pilot.crew.days);
	let buyer = $derived(fishBuyerAt(port));
	/** The pilot is talking to the person who buys fish, and has sold them some. */
	let selling = $state(false);
	let sold = $state(false);
	let ready = $derived(joined || recruits.some(({ id, ready }) => id === recruiting && ready));

	$effect(() => {
		if (page === 'room') onspot(patron || recruiting || selling ? 'person' : 'room');
		else if (page === 'cards') onspot(cards.table ? 'cards' : 'deck');
		else onspot(page);
	});

	let people = $derived((offers?.length ?? 0) + recruits.length + (buyer ? 1 : 0));
	let tabs = $derived<PlaceTab<Page>[]>([
		{
			id: 'room',
			label: 'The room',
			note: !offers
				? 'Looking around'
				: people
					? `${people} ${people === 1 ? 'person' : 'people'} to talk to`
					: 'Nobody needs a pilot',
			news: !!offers?.length || recruits.some(({ ready }) => ready) || (!!buyer && pilot.fish > 0)
		},
		{ id: 'talk', label: 'Talk', note: 'Listen in at the bar' },
		{
			id: 'pilots',
			label: 'Pilots for hire',
			note: !hires
				? 'Asking around'
				: hires.length
					? `${hires.length} looking for work`
					: 'Nobody today'
		},
		{ id: 'dice', label: 'Space dice', note: 'Play for credits' },
		{
			id: 'cards',
			label: CARD_GAME,
			note:
				cards.table?.view && page !== 'cards' ? 'Your game is waiting' : 'Ship battles with cards',
			news: !!cards.table?.view && page !== 'cards'
		}
	]);
</script>

{#snippet icon(id: Page)}
	<StatusIcon icon={ICONS[id]} class="size-8" />
{/snippet}

{#snippet personHead(name: string, about: string)}
	<header
		class="flex items-center gap-4 p-4 max-sm:flex-col-reverse max-sm:items-start max-sm:gap-2"
	>
		<StatusIcon icon="talk" class="size-10 text-orb-highlight max-sm:hidden" />
		<div class="min-w-0 flex-1">
			<h4 class="game-title game-title-small">{name}</h4>
			<p class="m-0 mt-1 text-orb-muted">{about}</p>
		</div>
		<button
			class="game-btn-secondary game-btn-small shrink-0 self-start"
			onclick={() => {
				talkingTo = recruiting = null;
				selling = false;
			}}
		>
			Back to the room
		</button>
	</header>
{/snippet}

<div class="px-4 sm:px-5">
	<PlaceTabs {tabs} bind:tab={page} label="Around the bar" {icon} />
</div>
<div
	class={[
		'flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 sm:px-5',
		page === 'dice' || (page === 'cards' && cards.table) ? 'py-2' : 'py-4'
	]}
	role="tabpanel"
	aria-label={TITLES[page]}
	{@attach (panel) => {
		if (page) panel.scrollTop = 0;
	}}
>
	<h3 class="sr-only">{TITLES[page]}</h3>
	{#if page === 'room'}
		{#if !recruiting && !patron && !selling}
			<p class="m-0 max-w-prose text-orb-highlight">{description}</p>
		{/if}
		{#if !offers}
			<p class="game-empty">Looking around the room.</p>
		{:else if recruiting}
			{@const { name, role, about, helmet, quote, find, bonus } = CREW[recruiting]}
			<article class="person game-well flex flex-col">
				{@render personHead(name, role)}
				<div class="flex flex-col items-start gap-4 px-4 pb-4 sm:flex-row sm:items-center">
					<PilotShot {helmet} class="w-44 shrink-0 sm:w-52" />
					<div class="flex max-w-prose flex-col gap-2">
						<p class="m-0 text-xl leading-snug text-white" role="status">
							“{ready || find.in !== 'bar' ? quote : find.waits}”
						</p>
						<p class="m-0 text-orb-muted">{about}</p>
						{#if joined}
							<p class="m-0 text-white">
								{name} is in your crew. The Crew tab in Ship status has who sits where.
							</p>
						{/if}
					</div>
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
				{@render personHead(buyer.name, buyer.look)}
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
		{:else if !offers.length && !recruits.length && !buyer}
			<p class="game-empty">Nobody here is looking for a pilot right now.</p>
		{:else if patron}
			<article class="person game-well flex flex-col">
				{@render personHead(
					patron.giver?.name ?? 'Someone at the bar',
					patron.giver?.look ?? 'They wave you over.'
				)}
				<BarJob
					offer={patron}
					day={pilot.day}
					own={pilot.ship.shipClass}
					why={cantTake(pilot, patron)}
					onaccept={() => onaccept(patron.id)}
					ondecline={() => onrefuse(patron.id)}
				/>
			</article>
		{:else}
			<ul
				class="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3"
				aria-label="People to talk to"
			>
				{#each recruits as { id } (id)}
					<li class="m-0">
						<button class="game-tile h-full" onclick={() => (recruiting = id)}>
							<span class="flex flex-col gap-1 py-1.5">
								<span class="game-text text-xl leading-tight text-white">{CREW[id].name}</span>
								<span class="text-orb-muted">{CREW[id].role}. Could join your crew.</span>
							</span>
						</button>
					</li>
				{/each}
				{#if buyer}
					<li class="m-0">
						<button
							class="game-tile h-full"
							onclick={() => {
								selling = true;
								sold = false;
							}}
						>
							<span class="flex flex-col gap-1 py-1.5">
								<span class="game-text text-xl leading-tight text-white">{buyer.name}</span>
								<span class="text-orb-muted">Buys space fish. {buyer.look}</span>
							</span>
						</button>
					</li>
				{/if}
				{#each offers as offer (offer.id)}
					<li class="m-0">
						<button class="game-tile h-full" onclick={() => (talkingTo = offer.id)}>
							<span class="flex flex-col gap-1 py-1.5">
								<span class="game-text text-xl leading-tight text-white">
									{offer.giver?.name ?? 'Someone at the bar'}
								</span>
								<span class="text-orb-muted">
									{offer.giver?.look ?? 'They wave you over.'}
								</span>
							</span>
						</button>
					</li>
				{/each}
			</ul>
		{/if}
	{:else if page === 'talk'}
		<div class="flex flex-1 flex-col md:min-h-0">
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
				/>
			{/key}
		</div>
	{:else if page === 'pilots'}
		<Hires pilots={hires} {escorts} credits={pilot.credits} {onhire} {ondismiss} />
	{:else if page === 'cards'}
		<ArcadianStars
			{star}
			{port}
			holdings={pilot}
			shipClass={pilot.ship.shipClass}
			{now}
			onleave={() => (page = 'room')}
			bind:sorting
			{...cards}
		/>
	{:else}
		<BarDice {table} credits={pilot.credits} {dice} {ongamble} {onsettled} />
	{/if}
</div>

<style>
	.person {
		border-top: 2px solid var(--orb-highlight);
	}
</style>
