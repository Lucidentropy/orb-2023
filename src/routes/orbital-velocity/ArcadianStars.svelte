<script lang="ts" module>
	/** Who has been beaten, and in which turn of the bar's talk, as they won't play again until the next. */
	const beaten = new Set<string>();
</script>

<script lang="ts">
	import {
		askedTo,
		CAPTAIN_CARD_IDS,
		cardsOf,
		chanceOf,
		deckOf,
		OPPONENTS,
		opponentsAt
	} from '$lib/data/orbitalVelocity/arcadian';
	import { ACES, CARD_GAME, CARD_IDS, DECK_SIZE } from '$lib/data/orbitalVelocity/arcadianCards';
	import { newTalkIn, turnAt } from '$lib/data/orbitalVelocity/barLife';
	import { captainPicture } from '$lib/data/orbitalVelocity/pictures';
	import { isDerelict } from '$lib/data/orbitalVelocity/projects';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { BATTLE } from '$lib/orbitalVelocity/arcadian';
	import type {
		OrbitalVelocityClientMessage,
		PilotHelmet,
		PilotHoldings,
		ShipClassId,
		StarSystem,
		SystemObject
	} from '$lib/types/orbitalVelocity';
	import type { CardAsk, CardInvite, CardTable, DuelClock } from '$lib/types/ovArcadian';
	import type { BarGuest } from '$lib/types/ovBars';
	import ArcadianBattle from './ArcadianBattle.svelte';
	import ArcadianDeck from './ArcadianDeck.svelte';
	import Difficulty from './ui/Difficulty.svelte';
	import HelmetView from './ui/HelmetView.svelte';
	import HoverTip from './ui/HoverTip.svelte';
	import PrizeChance from './ui/PrizeChance.svelte';

	type Change = Extract<OrbitalVelocityClientMessage, { type: 'cards' }>;
	type Ask = Change extends infer One ? (One extends Change ? Omit<One, 'type'> : never) : never;

	interface Props {
		star: StarSystem;
		port: SystemObject;
		holdings: Pick<PilotHoldings, 'cards' | 'crew' | 'record'>;
		shipClass: ShipClassId;
		helmet: PilotHelmet;
		/** The game that's on, or how the last one ended. */
		table: CardTable | null;
		/** Who said they'd come to a bar for a game. */
		invites: CardInvite[];
		/** Challenges between the pilot and other players here. */
		asks: CardAsk[];
		/** How far the turn is in a game with another player. */
		duel: DuelClock | null;
		/** The other players in the bar. */
		guests: BarGuest[];
		/** Why the last thing the pilot tried didn't work. */
		refused: string;
		onask: (change: Ask) => void;
		/** The pilot has seen how the game ended. */
		ondone: () => void;
		now: number;
		/** Puts the game aside for the rest of the bar. */
		onleave: () => void;
		/** The pilot is building their deck. */
		sorting: boolean;
	}

	let {
		star,
		port,
		holdings,
		shipClass,
		helmet,
		table,
		invites,
		asks,
		duel,
		guests,
		refused,
		onask,
		ondone,
		now,
		onleave,
		sorting = $bindable()
	}: Props = $props();

	$effect(() => () => (sorting = false));

	let turn = $derived(turnAt(now));
	let players = $derived(
		isDerelict(port) ? [] : opponentsAt(star, port, turn, now, askedTo(invites, port.id, now))
	);
	let owned = $derived(cardsOf(holdings));
	let found = $derived(Object.keys(owned).length);
	let met = $derived(CAPTAIN_CARD_IDS.filter((id) => owned[id]).length);
	let changed = $derived(holdings.cards.deck && deckOf(holdings) === holdings.cards.deck);
	const gameOf = (id: string) => `${port.id}:${turn}:${id}`;

	$effect(() => {
		if (table?.over?.won && !table.over.rival) beaten.add(gameOf(table.over.opponent));
	});
</script>

{#if table}
	<ArcadianBattle
		{table}
		{holdings}
		{shipClass}
		{helmet}
		{refused}
		{duel}
		{now}
		asking={(id) => asks.some((ask) => ask.mine && ask.id === id)}
		{onask}
		{ondone}
		{onleave}
		canRepeat={(id) => !beaten.has(gameOf(id)) && players.includes(OPPONENTS[id])}
	/>
{:else if sorting}
	<ArcadianDeck {holdings} onchange={(deck) => onask({ deck })} />
{:else}
	<div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
		<div class="max-w-prose flex-1 basis-96">
			<h4 class="game-title game-title-small">{CARD_GAME}</h4>
			<p class="m-0 mt-2 text-orb-highlight">
				A turn-based game of actions and reactions, with two captains, two ships and a lot of guns.
				Everybody starts with {DECK_SIZE} cards. The rest are out there: in wrecks, in with your pay
				and at tables like this one. A few captains have a card that’s all their own, and the strongest
				ones belong to card sharks.
			</p>
		</div>
		<div class="flex items-center gap-4">
			<p class="m-0 text-right">
				<span class="game-label block">Your cards</span>
				<span class="text-white"
					>{found} of {CARD_IDS.length} found, {met} of {CAPTAIN_CARD_IDS.length} captain cards</span
				>
			</p>
			<button class="game-btn-secondary" onclick={() => (sorting = true)}>
				{changed ? 'Change deck' : 'Build a deck'}
			</button>
		</div>
	</div>
	{#if guests.length}
		<section>
			<h4 class="game-heading">Other players here</h4>
			<ul class="m-0 grid list-none gap-3 p-0 md:grid-cols-2">
				{#each guests as { id, name, helmet, doing, busy } (id)}
					{@const asked = asks.some((ask) => ask.mine && ask.id === id)}
					<li class="game-item m-0 flex items-center gap-3">
						<HelmetView {helmet} class="size-16 shrink-0" />
						<div class="min-w-0 flex-1">
							<p class="game-text m-0 truncate text-xl leading-tight text-(--game-pilot)">{name}</p>
							<p class="m-0 text-orb-muted">{doing}</p>
						</div>
						<button
							class="game-btn-secondary"
							disabled={busy || asked}
							onclick={() => onask({ challenge: id })}
						>
							{asked ? 'Asked' : busy ? 'In a game' : 'Ask to play'}
						</button>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
	{#if !players.length}
		<p class="game-empty">There’s nobody here to play with.</p>
	{:else}
		<ul class="m-0 grid list-none gap-3 p-0 md:grid-cols-2" aria-label="People to play with">
			{#each players as player (player.id)}
				{@const { id, name, about, level, helmet, shipClass, prize, shark, ace } = player}
				{@const chance = chanceOf(holdings, player)}
				{@const done = beaten.has(gameOf(id))}
				<li class="game-item m-0 flex gap-3">
					{#if prize && chance}
						<PrizeChance id={prize} {chance} {helmet} class="shrink-0 self-start" />
					{:else}
						<HelmetView {helmet} class="size-24 shrink-0" />
					{/if}
					<div class="flex min-w-0 flex-1 flex-col gap-1">
						<div class="flex items-start justify-between gap-2">
							<span class="game-text text-xl leading-tight text-white">{name}</span>
							<div class="-mt-2 -mb-8 flex shrink-0 flex-col items-center">
								{#if captainPicture(id, shipClass)}
									<img src={captainPicture(id, shipClass)} alt="" class="h-14 -scale-x-100" />
								{/if}
								<span class="text-sm leading-tight text-orb-muted">{SHIPS[shipClass].name}</span>
							</div>
						</div>
						{#if shark}
							<HoverTip class="flex w-fit items-center gap-x-2 text-white">
								<Difficulty {level} /> *
								<span class="sr-only">Card shark</span>
								{#snippet tip()}
									<span class="about">
										<span class="game-text block text-lg text-(--orb-warning)">Card shark</span>
										A unique player at this bar, and much harder to beat than usual. Their card is stronger
										too, and they play it.
										{#if ace}
											<span class="mt-2 block">
												<span class="text-(--orb-warning)">Their ace: {ACES[ace].name}.</span>
												{ACES[ace].text}
											</span>
										{/if}
									</span>
								{/snippet}
							</HoverTip>
						{:else}
							<Difficulty {level} />
						{/if}
						<span>{about}</span>
						{#if prize && chance}
							<span>
								<span class="text-(--orb-warning) tabular-nums">{Math.round(chance * 100)}%</span> chance
								to win their captain card
							</span>
						{:else if prize && owned[prize]}
							<span class="text-orb-muted">You have their captain card</span>
						{/if}
						<div class="mt-auto flex items-center justify-end gap-3 pt-1">
							{#if done}
								<span class="text-orb-muted">
									Has had enough. Ask again in {Math.ceil(newTalkIn(turn, now) / 60_000)} min
								</span>
							{:else}
								<button class="game-btn-secondary" onclick={() => onask({ play: id })}>
									Play {name}
								</button>
							{/if}
						</div>
					</div>
				</li>
			{/each}
		</ul>
	{/if}
	<section>
		<h4 class="game-heading">How it goes</h4>
		<ul class="m-0 grid list-none gap-x-6 gap-y-2 p-0 md:grid-cols-2">
			<li class="m-0">
				<span class="text-white">To win,</span> take their hull down to nothing. If both ships are
				still flying after {BATTLE.turns} turns, whoever has the larger share of their hull left wins.
			</li>
			<li class="m-0">
				<span class="text-white">Everyone gets one order a turn,</span> you and your three crew, each
				in a round of its own. Drag a card or an action to a square, or click both. When you end the
				turn, both ships carry out their orders at once, round by round.
			</li>
			<li class="m-0">
				<span class="text-white">Orders cost charge.</span> You start with {BATTLE.charge.start},
				get {BATTLE.charge.turn} each turn, and can hold {BATTLE.charge.most}. Anyone without an
				order charges {BATTLE.charge.order} more, which can be spent from the next round on. If the other
				ship drains it before then, the order comes to nothing.
			</li>
			<li class="m-0">
				<span class="text-white">Who does it matters.</span> Shots from the captain and the gunner do
				more, the engineer is better at repairs and cover, and electronics are cheaper from comms. The
				captain also has a way with captains, crew and tricks. Point at a name to see what they’re good
				at. Some cards make one of them better for the rest of the battle.
			</li>
			<li class="m-0">
				<span class="text-white">Some orders are always there.</span> Everyone can charge, brace, repair,
				or fire the lasers, autocannons and torpedoes. Those never run out.
			</li>
			<li class="m-0">
				<span class="text-white">Your hand</span> is up to {BATTLE.hand} cards from your own deck of
				{DECK_SIZE}, which do much more. You draw one a turn while you have fewer than that, and
				used ones don’t come back until the next game. You can only play one of the same card a
				turn. Right-click a card to discard it when the turn ends, which makes room to draw another.
			</li>
			<li class="m-0">
				<span class="text-white">Captain cards</span> have a helmet on them. Each belongs to one pilot
				and bends the rules in its own way, often for both ships. There’s only one of each, so use it
				when it counts.
			</li>
			<li class="m-0">
				<span class="text-white">The color of a square</span> is how much fire is coming at you in
				that round:
				<span class="strip" style:--tone="var(--orb-success)">green</span> is hardly any,
				<span class="strip" style:--tone="var(--orb-warning)">yellow</span> is some and
				<span class="strip" style:--tone="var(--orb-danger)">red</span> is a lot. Bracing halves what
				hits you. Point at a square to see all it means.
			</li>
			<li class="m-0">
				<span class="text-white">A dashed white border</span> is a target lock. Whatever you land then
				always hits, and does half as much again. Torpedoes take a while, so you can fire one now to
				land in a lock later.
			</li>
			<li class="m-0">
				<span class="text-white">An orange corner</span> is a round for big guns, the only kind in which
				cards like the Naval battery can fire. They’re expensive, and they never miss.
			</li>
			<li class="m-0">
				<span class="text-white">Everything has an answer.</span> Guns miss a ship that’s hard to hit,
				but torpedoes don’t. Decoys stop torpedoes, but not guns. Mirrors send cannon fire back, but
				not the small shots of a repeater. Fires go out with any repair. Point at a status under a ship
				to see what gets around it.
			</li>
			<li class="m-0">
				<span class="text-white">Electronic weapons</span> take a shield down when they hit. An EMP also
				stops their orders in the round after it, though what’s already on its way still lands.
			</li>
			<li class="m-0">
				<span class="text-white">Every third turn you pick a maneuver.</span> Close in and all damage
				goes up, theirs and yours. Pull away and it all goes down. Getting behind them gives you target
				locks, but watch what they’re doing first, as they lock on to you if it fails.
			</li>
			<li class="m-0">
				<span class="text-white">Winning can get you a card.</span> The better they are, the likelier
				it is. A captain with a card of their own hands it over half of the time, and always by the third
				time you beat them. Card sharks do it the first time, but they play that card themselves and
				have an ace that lasts all game.
			</li>
			<li class="m-0">
				<span class="text-white">Your game waits</span> if you go back to the bar. Taking off or forfeiting
				is a loss, unless nobody has had a turn yet.
			</li>
			<li class="m-0">
				<span class="text-white">You can ask people to play.</span> Hail a captain who plays, and they’ll
				meet you at a bar in the same system.
			</li>
			<li class="m-0">
				<span class="text-white">Other players can play you too.</span> Click one who’s in the same bar
				to ask. You both use your own deck, and nobody wins or loses anything but the game. A yellow
				square is then also where they have a target lock on you, and there are no maneuvers. Once one
				of you ends the turn, the other has a minute and a half to do the same.
			</li>
		</ul>
	</section>
{/if}

<style>
	.about {
		display: block;
		max-width: 18rem;
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--orb-highlight);
		border-radius: 0.375rem;
		background: var(--orb-bg-deep);
		color: white;
		line-height: 1.25;
	}

	.strip {
		display: inline-block;
		padding: 0 0.375rem;
		background: var(--tone);
		color: black;
		text-align: center;
	}
</style>
