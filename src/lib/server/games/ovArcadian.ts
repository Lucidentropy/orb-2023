import {
	askedTo,
	cardsOf,
	deckOf,
	deckProblem,
	giftFrom,
	INVITE_MS,
	OPPONENTS,
	playerOf,
	prizeFor,
	seatedAt,
	withCard
} from '$lib/data/orbitalVelocity/arcadian';
import { isCard } from '$lib/data/orbitalVelocity/arcadianCards';
import { turnAt } from '$lib/data/orbitalVelocity/barLife';
import { HECTOR } from '$lib/data/orbitalVelocity/hector';
import { isDerelict } from '$lib/data/orbitalVelocity/projects';
import { counted } from '$lib/data/orbitalVelocity/record';
import {
	BATTLE,
	playTurn,
	readDiscards,
	readOrders,
	startBattle,
	viewOf,
	type Battle
} from '$lib/orbitalVelocity/arcadian';
import type { PilotSave, SystemObject } from '$lib/types/orbitalVelocity';
import type { BattleEvent, BattleOrder, CardInvite } from '$lib/types/ovArcadian';
import { CardDuels, keptDuels, type DuelHooks } from './ovDuels';

/** What outlasts a connection, by pilot. */
export const keptGames = () => ({
	battles: new Map<string, { battle: Battle; port: string }>(),
	/** Who each pilot has beaten, so that nobody can be played for cards over and over. */
	beaten: new Map<string, Set<string>>(),
	/** Who each pilot asked to a bar. */
	invites: new Map<string, CardInvite[]>(),
	/** When each pilot who isn't connected left. */
	away: new Map<string, number>(),
	...keptDuels(),
	dealt: 0
});

interface Hooks extends DuelHooks {
	kept: ReturnType<typeof keptGames>;
	placeOf(id: string): { system: { id: string }; port: SystemObject } | null;
	/** The named pilot who flies a ship in a pilot's system. */
	flierOf(id: string, ship: string): string | undefined;
	/** Sends a ship to a port with a bar that the pilot can land at too, and says which, if there is one. */
	meetAt(id: string, ship: string, until: number): SystemObject | null;
	keep(id: string, save: PilotSave): void;
}

/** How long a pilot who lost the connection has to come back to their game, in ms. */
const KEPT_MS = 30 * 60_000;

/** The card games going on in bars. A game is lost when its pilot leaves the port. */
export class CardTables {
	private duels: CardDuels;

	constructor(private hooks: Hooks) {
		const { kept } = hooks;
		this.duels = new CardDuels(
			hooks,
			kept,
			(id) => {
				const table = kept.battles.get(id);
				return !!table && table.port === hooks.placeOf(id)?.port.id;
			},
			() => ++kept.dealt
		);
	}

	step(now: number): void {
		this.duels.step(now);
	}

	rivalOf(id: string): string | null | undefined {
		return this.duels.rivalOf(id);
	}

	private get kept() {
		return this.hooks.kept;
	}

	/** Keeps a pilot's game for a while, in case they only lost the connection. */
	dropped(id: string): void {
		const { away, battles, beaten, invites, ended, watchers } = this.kept;
		const now = Date.now();
		away.set(id, now);
		for (const [gone, since] of away)
			if (now - since > KEPT_MS)
				for (const map of [away, battles, beaten, invites, ended, watchers]) map.delete(gone);
		this.duels.dropped(id);
	}

	/** Deals a pilot who has come back into the game they were in, or ends it if they're elsewhere. */
	back(id: string): void {
		this.kept.away.delete(id);
		this.duels.back(id);
		const table = this.kept.battles.get(id);
		if (!table) return;
		if (table.port !== this.hooks.placeOf(id)?.port.id) return this.left(id);
		this.hooks.send(id, { type: 'battle', view: viewOf(table.battle) });
	}

	/** Leaving the port in the middle of a game is giving up, unless nothing has been played yet. */
	left(id: string): void {
		this.duels.left(id);
		const save = this.hooks.saveOf(id);
		const turn = this.kept.battles.get(id)?.battle.turn;
		this.kept.battles.delete(id);
		if (turn && save)
			this.hooks.keep(id, { ...save, record: counted(save.record, { duelsLost: 1 }) });
	}

	handle(id: string, update: Record<string, unknown>): void {
		const save = this.hooks.saveOf(id);
		if (!save) return;
		if ('deck' in update) return this.setDeck(id, save, update.deck);
		if ('hailed' in update) return this.hailed(id, save, update.hailed);
		if ('meet' in update) return this.meet(id, update.meet);
		if ('challenge' in update)
			return this.duels.challenge(id, update.challenge, update.starter === true);
		if ('watch' in update) return this.duels.watch(id, update.watch);
		if ('answer' in update) return this.duels.answer(id, update.answer, update.yes === true);
		if (update.withdraw === true) return this.duels.withdraw(id);
		if ('play' in update) return this.play(id, save, update.play);
		if (this.duels.has(id)) return this.duels.handle(id, update);
		const place = this.hooks.placeOf(id);
		const table = this.kept.battles.get(id);
		if (!table || table.port !== place?.port.id) {
			this.kept.battles.delete(id);
			this.hooks.send(id, { type: 'battle', off: true });
			return this.hooks.refuse(id, 'That game is over');
		}
		const { battle } = table;
		if (update.concede === true && !battle.turn) {
			this.kept.battles.delete(id);
			return this.hooks.send(id, { type: 'battle', off: true });
		}
		if (update.concede === true) return this.finish(id, save, battle, false, []);
		if ('orders' in update) {
			const orders = readOrders(battle, update.orders);
			if (orders) {
				const discarded = readDiscards(battle, update.discard, update.orders as BattleOrder[]);
				const { events, won } = playTurn(battle, orders, Math.random, discarded);
				if (won !== null) return this.finish(id, save, battle, won, events);
				return this.hooks.send(id, { type: 'battle', view: viewOf(battle), events });
			}
			this.hooks.refuse(id, 'Those orders don’t work');
		}
		this.hooks.send(id, { type: 'battle', view: viewOf(battle) });
	}

	private setDeck(id: string, save: PilotSave, deck: unknown): void {
		if (deck !== null) {
			if (!Array.isArray(deck) || deck.length > 100 || !deck.every(isCard)) return;
			const problem = deckProblem(deck, cardsOf(save));
			if (problem) return this.hooks.refuse(id, `That deck can’t be played. ${problem}`);
		}
		this.hooks.keep(id, { ...save, cards: { ...save.cards, deck } });
	}

	private hailed(id: string, save: PilotSave, ship: unknown): void {
		if (typeof ship !== 'string') return;
		const pilot = ship === HECTOR ? HECTOR : this.hooks.flierOf(id, ship);
		const card = pilot && giftFrom(pilot, save);
		if (card) this.hooks.keep(id, withCard(save, card));
	}

	private meet(id: string, ship: unknown): void {
		const flier = typeof ship === 'string' ? this.hooks.flierOf(id, ship) : undefined;
		const opponent = playerOf(flier)?.id;
		if (!opponent) return this.hooks.refuse(id, flier ? 'They don’t play' : 'They’ve already left');
		const now = Date.now();
		const until = now + INVITE_MS;
		const port = this.hooks.meetAt(id, ship as string, until)?.id;
		const invite = port ? { opponent, port, until } : null;
		if (invite) {
			const others = this.kept.invites
				.get(id)
				?.filter((one) => one.opponent !== opponent && one.until > now);
			this.kept.invites.set(id, [...(others ?? []), invite]);
		}
		this.hooks.send(id, { type: 'meet', ship: ship as string, invite });
	}

	private play(id: string, save: PilotSave, who: unknown): void {
		const place = this.hooks.placeOf(id);
		if (typeof who !== 'string' || !Object.hasOwn(OPPONENTS, who)) return;
		const opponent = OPPONENTS[who];
		if (this.duels.has(id))
			return this.hooks.refuse(id, 'Finish or forfeit the game you’re in first');
		const table = this.kept.battles.get(id);
		if (table && table.port === place?.port.id) {
			this.hooks.send(id, { type: 'battle', view: viewOf(table.battle) });
			return this.hooks.refuse(id, 'Finish or forfeit the game you’re in first');
		}
		const now = Date.now();
		if (
			!place ||
			isDerelict(place.port) ||
			!seatedAt(
				place.system,
				place.port,
				now,
				askedTo(this.kept.invites.get(id) ?? [], place.port.id, now)
			).includes(opponent)
		)
			return this.hooks.refuse(id, `${opponent.name} isn’t here`);
		if (this.kept.beaten.get(id)?.has(gameOf(place.port, who, now)))
			return this.hooks.refuse(id, `${opponent.name} has had enough for now`);
		const battle = startBattle(++this.kept.dealt, opponent, deckOf(save), Math.random);
		this.duels.stopWatching(id);
		this.kept.battles.set(id, { battle, port: place.port.id });
		this.hooks.send(id, { type: 'battle', view: viewOf(battle) });
	}

	private finish(
		id: string,
		save: PilotSave,
		battle: Battle,
		won: boolean,
		events: BattleEvent[]
	): void {
		const { opponent, turn } = battle;
		const port = this.kept.battles.get(id)!.port;
		this.kept.battles.delete(id);
		const prize = won ? prizeFor(save, opponent) : { save, card: null };
		if (won) {
			const beaten = this.kept.beaten.get(id) ?? new Set();
			this.kept.beaten.set(id, beaten.add(gameOf({ id: port }, opponent.id, Date.now())));
		}
		this.hooks.send(id, {
			type: 'battle',
			over: {
				opponent: opponent.id,
				won,
				turns: Math.min(turn + 1, BATTLE.turns),
				card: prize.card
			},
			events
		});
		const record = counted(save.record, won ? { duelsWon: 1 } : { duelsLost: 1 });
		this.hooks.keep(id, { ...prize.save, record });
	}
}

const gameOf = (port: { id: string }, opponent: string, now: number) =>
	`${port.id}:${turnAt(now)}:${opponent}`;
