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
	isManeuver,
	maneuver,
	playTurn,
	readDiscards,
	readOrders,
	startBattle,
	viewOf,
	type Battle
} from '$lib/orbitalVelocity/arcadian';
import type {
	OrbitalVelocityServerMessage,
	PilotSave,
	SystemObject
} from '$lib/types/orbitalVelocity';
import type { BattleEvent, BattleOrder, CardInvite } from '$lib/types/ovArcadian';

interface Hooks {
	saveOf(id: string): PilotSave | null;
	placeOf(id: string): { system: { id: string }; port: SystemObject } | null;
	/** The named pilot who flies a ship in a pilot's system. */
	flierOf(id: string, ship: string): string | undefined;
	/** Sends a ship to a port with a bar that the pilot can land at too, and says which, if there is one. */
	meetAt(id: string, ship: string, until: number): SystemObject | null;
	keep(id: string, save: PilotSave): void;
	refuse(id: string, text: string): void;
	send(id: string, message: OrbitalVelocityServerMessage): void;
}

/** The card games going on in bars. A game is lost when its pilot leaves the port. */
export class CardTables {
	private battles = new Map<string, { battle: Battle; port: string }>();
	/** Who each pilot has beaten, so that nobody can be played for cards over and over. */
	private beaten = new Map<string, Set<string>>();
	/** Who each pilot asked to a bar. */
	private invites = new Map<string, CardInvite[]>();
	private dealt = 0;

	constructor(private hooks: Hooks) {}

	forget(id: string): void {
		this.battles.delete(id);
		this.beaten.delete(id);
		this.invites.delete(id);
	}

	/** Leaving the port in the middle of a game is giving up, unless nothing has been played yet. */
	left(id: string): void {
		const save = this.hooks.saveOf(id);
		const turn = this.battles.get(id)?.battle.turn;
		this.battles.delete(id);
		if (turn && save)
			this.hooks.keep(id, { ...save, record: counted(save.record, { duelsLost: 1 }) });
	}

	handle(id: string, update: Record<string, unknown>): void {
		const save = this.hooks.saveOf(id);
		if (!save) return;
		if ('deck' in update) return this.setDeck(id, save, update.deck);
		if ('hailed' in update) return this.hailed(id, save, update.hailed);
		if ('meet' in update) return this.meet(id, update.meet);
		if ('play' in update) return this.play(id, save, update.play);
		const place = this.hooks.placeOf(id);
		const table = this.battles.get(id);
		if (!table || table.port !== place?.port.id) {
			this.battles.delete(id);
			this.hooks.send(id, { type: 'battle', off: true });
			return this.hooks.refuse(id, 'That game is over');
		}
		const { battle } = table;
		if (update.concede === true && !battle.turn) {
			this.battles.delete(id);
			return this.hooks.send(id, { type: 'battle', off: true });
		}
		if (update.concede === true) return this.finish(id, save, battle, false, []);
		if (isManeuver(update.maneuver)) maneuver(battle, update.maneuver, Math.random);
		if ('orders' in update) {
			const orders = battle.tell === null ? readOrders(battle, update.orders) : null;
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
		const opponent = typeof ship === 'string' && playerOf(this.hooks.flierOf(id, ship))?.id;
		if (!opponent) return this.hooks.refuse(id, 'They don’t play');
		const now = Date.now();
		const until = now + INVITE_MS;
		const port = this.hooks.meetAt(id, ship as string, until)?.id;
		const invite = port ? { opponent, port, until } : null;
		if (invite) {
			const others = this.invites
				.get(id)
				?.filter((one) => one.opponent !== opponent && one.until > now);
			this.invites.set(id, [...(others ?? []), invite]);
		}
		this.hooks.send(id, { type: 'meet', ship: ship as string, invite });
	}

	private play(id: string, save: PilotSave, who: unknown): void {
		const place = this.hooks.placeOf(id);
		if (typeof who !== 'string' || !Object.hasOwn(OPPONENTS, who)) return;
		const opponent = OPPONENTS[who];
		const table = this.battles.get(id);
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
				askedTo(this.invites.get(id) ?? [], place.port.id, now)
			).includes(opponent)
		)
			return this.hooks.refuse(id, `${opponent.name} isn’t here`);
		if (this.beaten.get(id)?.has(gameOf(place.port, who, now)))
			return this.hooks.refuse(id, `${opponent.name} has had enough for now`);
		const battle = startBattle(++this.dealt, opponent, deckOf(save), Math.random);
		this.battles.set(id, { battle, port: place.port.id });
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
		const port = this.battles.get(id)!.port;
		this.battles.delete(id);
		const prize = won ? prizeFor(save, opponent) : { save, card: null };
		if (won) {
			const beaten = this.beaten.get(id) ?? new Set();
			this.beaten.set(id, beaten.add(gameOf({ id: port }, opponent.id, Date.now())));
		}
		this.hooks.send(id, {
			type: 'battle',
			over: { opponent: opponent.id, won, turns: turn + 1, card: prize.card },
			events
		});
		const record = counted(save.record, won ? { duelsWon: 1 } : { duelsLost: 1 });
		this.hooks.keep(id, { ...prize.save, record });
	}
}

const gameOf = (port: { id: string }, opponent: string, now: number) =>
	`${port.id}:${turnAt(now)}:${opponent}`;
