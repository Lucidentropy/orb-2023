import { deckOf } from '$lib/data/orbitalVelocity/arcadian';
import { STARTER_DECK } from '$lib/data/orbitalVelocity/arcadianCards';
import { hasBar } from '$lib/data/orbitalVelocity/bars';
import { isUncharted } from '$lib/data/orbitalVelocity/farSide';
import {
	BATTLE,
	eventsFor,
	fromAcross,
	playerAcross,
	playTurn,
	readDiscards,
	readOrders,
	rivalOf,
	startDuel,
	viewOf,
	watchedEvents,
	watchedView,
	type Battle,
	type Move,
	type Played
} from '$lib/orbitalVelocity/arcadian';
import type {
	OrbitalVelocityServerMessage,
	PilotSave,
	SystemObject
} from '$lib/types/orbitalVelocity';
import type {
	BattleEvent,
	BattleOrder,
	BattleSide,
	CardRival,
	DuelEnd
} from '$lib/types/ovArcadian';

/** How long a challenge waits for an answer, and how long someone who said no is left alone, in ms. */
export const ASK_MS = 60_000;
const DECLINED_MS = 60_000;
/** How long a player has once the other one has ended their turn, in ms. */
export const TURN_MS = 90_000;
/** How long someone who lost the connection has to come back, in ms. */
export const AWAY_MS = 2 * 60_000;
/** How many turns in a row someone can let go by before they've lost. */
const MOST_MISSED = 2;

/** A game between two players. `me` is the one who asked for it. */
export interface Duel {
	battle: Battle;
	/** The port each of them has to stay in. */
	ports: Record<BattleSide, string>;
	players: Record<BattleSide, string>;
	moves: Partial<Record<BattleSide, Move>>;
	/** When the turn goes on without whoever hasn't ended it. */
	until: number | null;
	missed: Record<BattleSide, number>;
	/** When each player lost their connection, or null for one who's there. */
	away: Record<BattleSide, number | null>;
}

interface Ask {
	from: CardRival;
	to: CardRival;
	starter: boolean;
	until: number;
}

/** Someone watching a game, from behind one of its players. */
interface Watcher {
	duel: Duel;
	side: BattleSide;
	port: string;
	/** When they were last seen out of the bar, or null while they're in it. */
	gone: number | null;
}

type Ended = Extract<OrbitalVelocityServerMessage, { type: 'battle'; over: unknown }>;

/** What outlasts a connection, by pilot. */
export const keptDuels = () => ({
	duels: new Map<string, Duel>(),
	watchers: new Map<string, Watcher>(),
	/** How a game went that ended while its player wasn't connected. */
	ended: new Map<string, { port: string; message: Ended }>()
});

export interface DuelHooks {
	saveOf(id: string): PilotSave | null;
	placeOf(id: string): { system: { id: string }; port: SystemObject } | null;
	/** How a pilot looks to others, or null for one who isn't connected. */
	playerOf(id: string): CardRival | null;
	/** Whether a pilot is in the bar of the port they're at. */
	inBar(id: string): boolean;
	/** Whether a pilot in port is up to something they can't leave for a game. */
	isTiedUp(id: string): boolean;
	refuse(id: string, text: string): void;
	send(id: string, message: OrbitalVelocityServerMessage): void;
}

const SIDES = ['me', 'foe'] as const;
const across = (side: BattleSide): BattleSide => (side === 'me' ? 'foe' : 'me');

const DECKS = { own: 'with your own decks', starter: 'with starter decks' };

/** Challenges between players in any two ports with a bar, and the card games that come of them. Nothing is at stake in them. */
export class CardDuels {
	private asks: Ask[] = [];
	private declined = new Map<string, number>();

	constructor(
		private hooks: DuelHooks,
		private kept: ReturnType<typeof keptDuels>,
		/** Whether a pilot is playing someone who isn't a player. */
		private isPlaying: (id: string) => boolean,
		private nextId: () => number
	) {}

	has(id: string): boolean {
		return this.kept.duels.has(id);
	}

	/** Who a pilot is playing: another player's ID, null for someone who isn't one, or undefined without a game. */
	rivalOf(id: string): string | null | undefined {
		const seat = this.seatOf(id);
		if (seat) return seat.duel.players[across(seat.side)];
		return this.isPlaying(id) ? null : undefined;
	}

	challenge(id: string, who: unknown, starter: boolean): void {
		const { hooks } = this;
		const from = hooks.playerOf(id);
		const to = typeof who === 'string' && who !== id ? hooks.playerOf(who) : null;
		if (!from) return;
		if (!to) return hooks.refuse(id, 'They’ve already left');
		const theirs = this.asks.find((ask) => ask.from.id === to.id && ask.to.id === id);
		if (theirs?.starter === starter) return this.answer(id, to.id, true);
		if (theirs)
			return hooks.refuse(
				id,
				`${to.name} has already asked you, ${DECKS[theirs.starter ? 'starter' : 'own']}`
			);
		const now = Date.now();
		const problem = this.problemWith(from, to);
		if (problem) return hooks.refuse(id, problem);
		if ((this.declined.get(`${id}:${to.id}`) ?? 0) > now)
			return hooks.refuse(id, `${to.name} just said no. Give them a minute`);
		const before = this.asks.filter((ask) => ask.from.id === id);
		this.asks = [
			...this.asks.filter((ask) => ask.from.id !== id),
			{ from, to, starter, until: now + ASK_MS }
		];
		this.tellAsks([id, to.id, ...before.map((ask) => ask.to.id)]);
	}

	withdraw(id: string): void {
		const own = this.asks.filter((ask) => ask.from.id === id);
		this.asks = this.asks.filter((ask) => ask.from.id !== id);
		this.tellAsks([id, ...own.map((ask) => ask.to.id)]);
	}

	answer(id: string, who: unknown, yes: boolean): void {
		const { hooks } = this;
		const ask = this.asks.find((one) => one.from.id === who && one.to.id === id);
		if (!ask) {
			this.tellAsks([id]);
			return hooks.refuse(id, 'They’re not asking anymore');
		}
		const { from, to } = ask;
		if (!yes) {
			this.asks = this.asks.filter((one) => one !== ask);
			this.declined.set(`${from.id}:${id}`, Date.now() + DECLINED_MS);
			this.tellAsks([id, from.id]);
			return hooks.refuse(from.id, `${to.name} doesn’t feel like a game right now`);
		}
		if (this.isBusy(id)) return hooks.refuse(id, 'Finish or forfeit the game you’re in first');
		const problem = this.problemWith(from, to);
		if (problem) return hooks.refuse(id, `${from.name} can’t play right now`);
		this.start(ask);
	}

	/** Shows a pilot the game that another player in their bar is in, or with null stops showing it. */
	watch(id: string, who: unknown): void {
		const { hooks, kept } = this;
		if (who === null) {
			if (kept.watchers.delete(id)) hooks.send(id, { type: 'battle', off: true });
			return;
		}
		if (this.isBusy(id)) return hooks.refuse(id, 'Finish or forfeit the game you’re in first');
		const seat = typeof who === 'string' ? this.seatOf(who) : null;
		if (!seat) return hooks.refuse(id, 'That game is over');
		const port = hooks.placeOf(id)?.port.id;
		if (!port || port !== seat.duel.ports[seat.side] || !hooks.inBar(id))
			return hooks.refuse(id, 'They’re not in this bar');
		const watcher = { ...seat, port, gone: null };
		kept.watchers.set(id, watcher);
		this.showWatcher(id, watcher);
	}

	stopWatching(id: string): void {
		this.kept.watchers.delete(id);
	}

	/** Lets challenges and turns run out. */
	step(now: number): void {
		if (this.asks.length) this.checkAsks(now);
		for (const [key, until] of this.declined) if (until <= now) this.declined.delete(key);
		for (const duel of new Set(this.kept.duels.values())) this.checkDuel(duel, now);
		for (const [id, watcher] of this.kept.watchers) {
			if (this.hooks.inBar(id) && this.hooks.placeOf(id)?.port.id === watcher.port)
				watcher.gone = null;
			else if (now - (watcher.gone ??= now) >= AWAY_MS) this.stopWatching(id);
		}
	}

	/** What a player does in the game they're in. */
	handle(id: string, update: Record<string, unknown>): void {
		const { duel, side } = this.seatOf(id)!;
		if (update.concede === true) return this.finish(duel, across(side), 'forfeit');
		if (!('orders' in update)) return this.show(duel, side);
		if (duel.moves[side]) return this.tellTurn(duel, side);
		const seen = side === 'me' ? duel.battle : fromAcross(duel.battle);
		const orders = readOrders(seen, update.orders);
		if (!orders) {
			this.show(duel, side);
			return this.hooks.refuse(id, 'Those orders don’t work');
		}
		const discarded = readDiscards(seen, update.discard, update.orders as BattleOrder[]);
		duel.moves[side] = { orders, discarded };
		duel.missed[side] = 0;
		if (duel.moves[across(side)]) return this.play(duel);
		duel.until = Date.now() + TURN_MS;
		for (const one of SIDES) this.tellTurn(duel, one);
	}

	/** Puts a player who has connected again back at their table, or tells them how their game ended. */
	back(id: string): void {
		this.tellAsks([id]);
		const port = this.hooks.placeOf(id)?.port.id;
		const ended = this.kept.ended.get(id);
		this.kept.ended.delete(id);
		if (ended?.port === port && ended) this.hooks.send(id, ended.message);
		const watcher = this.kept.watchers.get(id);
		if (watcher?.port === port && watcher) this.showWatcher(id, watcher);
		else this.stopWatching(id);
		const seat = this.seatOf(id);
		if (!seat) return;
		const { duel, side } = seat;
		if (duel.ports[side] !== port) return this.left(id);
		duel.away[side] = null;
		this.show(duel, side);
		this.tellTurn(duel, across(side));
	}

	dropped(id: string): void {
		const seat = this.seatOf(id);
		if (!seat) return;
		seat.duel.away[seat.side] = Date.now();
		this.tellTurn(seat.duel, across(seat.side));
	}

	/** Leaving the port is giving up. */
	left(id: string): void {
		this.stopWatching(id);
		const seat = this.seatOf(id);
		if (seat) this.finish(seat.duel, across(seat.side), 'left');
	}

	private seatOf(id: string): { duel: Duel; side: BattleSide } | null {
		const duel = this.kept.duels.get(id);
		return duel ? { duel, side: duel.players.me === id ? 'me' : 'foe' } : null;
	}

	private isBusy(id: string): boolean {
		return this.has(id) || this.isPlaying(id);
	}

	/** Why two players can't start a game, as the one who asks for it is told, or null if they can. */
	private problemWith(from: CardRival, to: CardRival): string | null {
		const { hooks } = this;
		const [own, theirs] = [hooks.placeOf(from.id), hooks.placeOf(to.id)];
		if (!own || !hasBar(own.port) || hooks.isTiedUp(from.id)) return 'You’re not in a bar';
		if (this.isBusy(from.id)) return 'Finish or forfeit the game you’re in first';
		if (!theirs || !hasBar(theirs.port)) return `${to.name} isn’t in a port with a bar`;
		if (
			own.port.id !== theirs.port.id &&
			(isUncharted(own.system.id) || isUncharted(theirs.system.id))
		)
			return `You can’t reach ${to.name} from here`;
		if (hooks.isTiedUp(to.id)) return `${to.name} is busy`;
		return this.isBusy(to.id) ? `${to.name} is in a game already` : null;
	}

	private checkAsks(now: number): void {
		const over = this.asks.flatMap((ask) => {
			const why =
				now >= ask.until ? `${ask.to.name} didn’t answer` : this.problemWith(ask.from, ask.to);
			return why ? [{ ask, why }] : [];
		});
		if (!over.length) return;
		this.asks = this.asks.filter((ask) => !over.some((one) => one.ask === ask));
		this.tellAsks(over.flatMap(({ ask }) => [ask.from.id, ask.to.id]));
		for (const { ask, why } of over)
			if (this.hooks.placeOf(ask.from.id)) this.hooks.refuse(ask.from.id, why);
	}

	private tellAsks(ids: string[]): void {
		for (const id of new Set(ids)) {
			const own = this.hooks.placeOf(id)?.port.id;
			const asks = this.asks.flatMap(({ from, to, starter }) => {
				if (from.id !== id && to.id !== id) return [];
				const mine = from.id === id;
				const { id: other, name, helmet } = mine ? to : from;
				const port = this.hooks.placeOf(other)?.port;
				const where = port && port.id !== own ? { port: port.name } : {};
				return [{ id: other, name, helmet, mine, starter, ...where }];
			});
			this.hooks.send(id, { type: 'card-asks', asks });
		}
	}

	private start({ from, to, starter }: Ask): void {
		const { hooks } = this;
		const [mine, theirs] = [hooks.saveOf(from.id), hooks.saveOf(to.id)];
		if (!mine || !theirs) return;
		const deck = (save: PilotSave) => (starter ? STARTER_DECK : deckOf(save));
		const settled = this.asks.filter((ask) =>
			[ask.from.id, ask.to.id].some((id) => id === from.id || id === to.id)
		);
		this.asks = this.asks.filter((ask) => !settled.includes(ask));
		this.tellAsks(settled.flatMap((ask) => [ask.from.id, ask.to.id]));
		const duel: Duel = {
			battle: startDuel(
				this.nextId(),
				playerAcross(from, deck(mine)),
				playerAcross(to, deck(theirs)),
				Math.random,
				starter
			),
			ports: {
				me: hooks.placeOf(from.id)!.port.id,
				foe: hooks.placeOf(to.id)!.port.id
			},
			players: { me: from.id, foe: to.id },
			moves: {},
			until: null,
			missed: { me: 0, foe: 0 },
			away: { me: null, foe: null }
		};
		for (const side of SIDES) {
			this.kept.ended.delete(duel.players[side]);
			this.stopWatching(duel.players[side]);
			this.kept.duels.set(duel.players[side], duel);
			this.show(duel, side);
		}
	}

	private checkDuel(duel: Duel, now: number): void {
		for (const side of SIDES) {
			const since = duel.away[side];
			if (since !== null && now - since >= AWAY_MS) return this.finish(duel, across(side), 'gone');
		}
		if (duel.until === null || now < duel.until) return;
		for (const side of SIDES) {
			if (duel.moves[side]) continue;
			if (++duel.missed[side] >= MOST_MISSED) return this.finish(duel, across(side), 'idle');
			duel.moves[side] = { orders: [], discarded: [] };
		}
		this.play(duel);
	}

	private play(duel: Duel): void {
		const { battle, moves } = duel;
		const { me, foe } = moves as Record<BattleSide, Move>;
		const played = playTurn(battle, me.orders, Math.random, me.discarded, foe);
		duel.moves = {};
		duel.until = null;
		if (played.won !== null)
			return this.finish(duel, played.even ? null : played.won ? 'me' : 'foe', undefined, played);
		for (const side of SIDES) this.show(duel, side, played);
		for (const [id, watcher] of this.kept.watchers)
			if (watcher.duel === duel) this.showWatcher(id, watcher, played);
	}

	private showWatcher(id: string, { duel: { battle }, side }: Watcher, played?: Played): void {
		this.hooks.send(id, {
			type: 'battle',
			view: watchedView(side === 'me' ? battle : fromAcross(battle)),
			...(played ? { events: watchedEvents(side, played) } : {})
		});
	}

	/** Shows a player the table from their side, and how far the turn is. */
	private show(duel: Duel, side: BattleSide, played?: Played): void {
		const seen = side === 'me' ? duel.battle : fromAcross(duel.battle);
		this.hooks.send(duel.players[side], {
			type: 'battle',
			view: viewOf(seen),
			...(played ? { events: eventsFor(side, played) } : {})
		});
		this.tellTurn(duel, side);
	}

	private tellTurn({ players, moves, until, away }: Duel, side: BattleSide): void {
		const rival = across(side);
		const since = away[rival];
		const end = since === null ? until : since + AWAY_MS;
		this.hooks.send(players[side], {
			type: 'duel',
			duel: {
				done: { me: !!moves[side], foe: !!moves[rival] },
				left: end === null ? null : Math.max(0, end - Date.now()),
				away: since !== null
			}
		});
	}

	private finish(duel: Duel, winner: BattleSide | null, why?: DuelEnd, played?: Played): void {
		const { battle, players, ports, away } = duel;
		const { ended, watchers } = this.kept;
		const turns = Math.min(battle.turn + 1, BATTLE.turns);
		const captains = { me: rivalOf(battle.host!), foe: rivalOf(battle.opponent) };
		const overFor = (side: BattleSide, events: BattleEvent[], watched = false): Ended => ({
			type: 'battle',
			over: {
				opponent: captains[across(side)].id,
				rival: captains[across(side)],
				...(watched ? { host: captains[side] } : {}),
				won: side === winner,
				...(winner ? {} : { even: true }),
				...(why ? { why } : {}),
				turns,
				card: null
			},
			events
		});
		for (const side of SIDES) {
			const id = players[side];
			this.kept.duels.delete(id);
			if (why === 'left' && side !== winner) continue;
			if (away[side] === null)
				this.hooks.send(id, overFor(side, played ? eventsFor(side, played) : []));
			else ended.set(id, { port: ports[side], message: overFor(side, []) });
		}
		for (const [id, watcher] of watchers) {
			if (watcher.duel !== duel) continue;
			const { side, port } = watcher;
			watchers.delete(id);
			if (this.hooks.playerOf(id))
				this.hooks.send(id, overFor(side, played ? watchedEvents(side, played) : [], true));
			else ended.set(id, { port, message: overFor(side, [], true) });
		}
	}
}
