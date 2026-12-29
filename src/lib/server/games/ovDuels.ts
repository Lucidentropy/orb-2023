import { deckOf } from '$lib/data/orbitalVelocity/arcadian';
import { isDerelict } from '$lib/data/orbitalVelocity/projects';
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
	type Battle,
	type Move,
	type Played
} from '$lib/orbitalVelocity/arcadian';
import type {
	OrbitalVelocityServerMessage,
	PilotSave,
	SystemObject
} from '$lib/types/orbitalVelocity';
import type { BattleOrder, BattleSide, CardRival, DuelEnd } from '$lib/types/ovArcadian';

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
	port: string;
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
	until: number;
}

type Ended = Extract<OrbitalVelocityServerMessage, { type: 'battle'; over: unknown }>;

/** What outlasts a connection, by pilot. */
export const keptDuels = () => ({
	duels: new Map<string, Duel>(),
	/** How a game went that ended while its player wasn't connected. */
	ended: new Map<string, { port: string; message: Ended }>()
});

export interface DuelHooks {
	saveOf(id: string): PilotSave | null;
	placeOf(id: string): { port: SystemObject } | null;
	/** How a pilot looks to others, or null for one who isn't connected. */
	playerOf(id: string): CardRival | null;
	/** Whether a pilot is in the bar of the port they're at. */
	inBar(id: string): boolean;
	refuse(id: string, text: string): void;
	send(id: string, message: OrbitalVelocityServerMessage): void;
}

const SIDES = ['me', 'foe'] as const;
const across = (side: BattleSide): BattleSide => (side === 'me' ? 'foe' : 'me');

/** Challenges between players in the same bar, and the card games that come of them. Nothing is at stake in them. */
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

	challenge(id: string, who: unknown): void {
		const { hooks } = this;
		const from = hooks.playerOf(id);
		const to = typeof who === 'string' && who !== id ? hooks.playerOf(who) : null;
		if (!from) return;
		if (!to) return hooks.refuse(id, 'They’ve already left');
		if (this.asks.some((ask) => ask.from.id === to.id && ask.to.id === id))
			return this.answer(id, to.id, true);
		const now = Date.now();
		const problem = this.problemWith(from, to);
		if (problem) return hooks.refuse(id, problem);
		if ((this.declined.get(`${id}:${to.id}`) ?? 0) > now)
			return hooks.refuse(id, `${to.name} just said no. Give them a minute`);
		const before = this.asks.filter((ask) => ask.from.id === id);
		this.asks = [
			...this.asks.filter((ask) => ask.from.id !== id),
			{ from, to, until: now + ASK_MS }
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
		this.start(from, to);
	}

	/** Lets challenges and turns run out. */
	step(now: number): void {
		if (this.asks.length) this.checkAsks(now);
		for (const [key, until] of this.declined) if (until <= now) this.declined.delete(key);
		for (const duel of new Set(this.kept.duels.values())) this.checkDuel(duel, now);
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
		const seat = this.seatOf(id);
		if (!seat) return;
		const { duel, side } = seat;
		if (duel.port !== port) return this.left(id);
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
		const [own, theirs] = [hooks.placeOf(from.id)?.port, hooks.placeOf(to.id)?.port];
		if (!own || isDerelict(own) || !hooks.inBar(from.id)) return 'You’re not in the bar';
		if (this.isBusy(from.id)) return 'Finish or forfeit the game you’re in first';
		if (theirs?.id !== own.id || !hooks.inBar(to.id)) return `${to.name} has left the bar`;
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
			if (this.hooks.inBar(ask.from.id)) this.hooks.refuse(ask.from.id, why);
	}

	private tellAsks(ids: string[]): void {
		for (const id of new Set(ids)) {
			const asks = this.asks.flatMap(({ from, to }) => {
				if (from.id !== id && to.id !== id) return [];
				const mine = from.id === id;
				const { id: other, name, helmet } = mine ? to : from;
				return [{ id: other, name, helmet, mine }];
			});
			this.hooks.send(id, { type: 'card-asks', asks });
		}
	}

	private start(from: CardRival, to: CardRival): void {
		const [mine, theirs] = [this.hooks.saveOf(from.id), this.hooks.saveOf(to.id)];
		if (!mine || !theirs) return;
		const settled = this.asks.filter((ask) =>
			[ask.from.id, ask.to.id].some((id) => id === from.id || id === to.id)
		);
		this.asks = this.asks.filter((ask) => !settled.includes(ask));
		this.tellAsks(settled.flatMap((ask) => [ask.from.id, ask.to.id]));
		const duel: Duel = {
			battle: startDuel(
				this.nextId(),
				playerAcross(from, deckOf(mine)),
				playerAcross(to, deckOf(theirs)),
				Math.random
			),
			port: this.hooks.placeOf(from.id)!.port.id,
			players: { me: from.id, foe: to.id },
			moves: {},
			until: null,
			missed: { me: 0, foe: 0 },
			away: { me: null, foe: null }
		};
		for (const side of SIDES) {
			this.kept.ended.delete(duel.players[side]);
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
		const { battle, players, port, away } = duel;
		const turns = Math.min(battle.turn + 1, BATTLE.turns);
		for (const side of SIDES) {
			const id = players[side];
			this.kept.duels.delete(id);
			if (why === 'left' && side !== winner) continue;
			const rival = rivalOf(side === 'me' ? battle.opponent : battle.host!);
			const message: Ended = {
				type: 'battle',
				over: {
					opponent: rival.id,
					rival,
					won: side === winner,
					...(winner ? {} : { even: true }),
					...(why ? { why } : {}),
					turns,
					card: null
				},
				events: played ? eventsFor(side, played) : []
			};
			if (away[side] === null) this.hooks.send(id, message);
			else this.kept.ended.set(id, { port, message: { ...message, events: [] } });
		}
	}
}
