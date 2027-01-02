import { PUCK_TABLE, type PuckSide } from '$lib/orbitalVelocity/puckTable';
import type { PuckMessage, PuckNews, PuckPlay, PuckPlayer } from '$lib/types/ovPuck';

interface Visitor extends PuckPlayer {
	bar: string;
	atTable: boolean;
}

interface Invitation {
	from: Visitor;
	to: Visitor;
	until: number;
}

interface Match {
	id: number;
	bar: string;
	players: [Visitor, Visitor];
	turn: number;
	seated: [boolean, boolean];
	started: number;
}

const SIDES = [0, 1] as const;
const INVITE_MS = 30_000;
const TAKE_SEAT_MS = 5_000;
const INVITE_DELAY_MS = 3_000;

const isSide = (value: unknown): value is PuckSide => value === 0 || value === 1;

function readNumbers<Key extends string>(value: unknown, ...keys: Key[]) {
	if (!value || typeof value !== 'object') return null;
	const numbers = {} as Record<Key, number>;
	for (const key of keys) {
		const number = (value as Record<string, unknown>)[key];
		if (typeof number !== 'number' || !Number.isFinite(number)) return null;
		numbers[key] = number;
	}
	return numbers;
}

function readPlay(value: unknown): PuckPlay | null {
	const numbers = readNumbers(value, 'turn', 'pause');
	if (!numbers) return null;
	const { puck, score, serve, winner } = value as Record<string, unknown>;
	const moving = readNumbers(puck, 'x', 'y', 'vx', 'vy');
	const points = readNumbers(score, '0', '1');
	if (!moving || !points || !isSide(serve) || (winner !== null && !isSide(winner))) return null;
	if (![points[0], points[1]].every((n) => Number.isInteger(n) && n >= 0 && n <= PUCK_TABLE.win))
		return null;
	return { ...numbers, puck: moving, score: [points[0], points[1]], serve, winner };
}

function readNews(value: unknown): PuckNews | null {
	const clock = readNumbers(value, 'at');
	if (!clock) return null;
	const { card, echo, play } = value as Record<string, unknown>;
	const point = readNumbers(card, 'x', 'y', 'vx', 'vy');
	if (!point) return null;
	return {
		...clock,
		card: point,
		echo: readNumbers(echo, 'at', 'held') ?? undefined,
		play: readPlay(play) ?? undefined
	};
}

export class PuckTables {
	private invitations = new Map<string, Invitation>();
	private matches = new Map<string, Match>();
	private lastInvite = new Map<string, number>();
	private nextId = 1;

	constructor(
		private visitor: (id: string) => Visitor | null,
		private send: (id: string, message: PuckMessage) => void
	) {}

	handle(id: string, action: Record<string, unknown>, now = Date.now()) {
		if ('invite' in action) return this.invite(id, action.invite, now);
		if ('answer' in action) return this.answer(id, action.answer, action.yes === true, now);
		if (action.cancel === true) {
			const ask = this.invitations.get(id);
			if (ask?.from.id === id) this.clearInvitation(ask);
			return;
		}
		const match = this.matches.get(id);
		if (!match) return;
		if (action.leave === match.id) return this.end(match, id);
		if (action.match !== match.id) return;
		const news = readNews(action.news);
		if (!news) return;
		if (news.play) {
			if (news.play.turn > match.turn) match.turn = news.play.turn;
			else delete news.play;
		}
		const rival = match.players[match.players[0].id === id ? 1 : 0];
		this.send(rival.id, { type: 'puck-news', match: match.id, news });
	}

	tick(now: number) {
		for (const ask of new Set(this.invitations.values())) {
			if (
				now >= ask.until ||
				[ask.from, ask.to].some((one) => this.visitor(one.id)?.bar !== one.bar)
			)
				this.clearInvitation(ask, 'The invitation expired.');
		}
		for (const match of new Set(this.matches.values())) {
			const gone = SIDES.find((side) => {
				const here = this.visitor(match.players[side].id);
				if (here?.bar !== match.bar) return true;
				if (here.atTable) match.seated[side] = true;
				return !here.atTable && (match.seated[side] || now - match.started >= TAKE_SEAT_MS);
			});
			if (gone !== undefined) this.end(match, match.players[gone].id);
		}
	}

	left(id: string) {
		const ask = this.invitations.get(id);
		if (ask) this.clearInvitation(ask, 'The other pilot left the bar.');
		const match = this.matches.get(id);
		if (match) this.end(match, id);
	}

	dropped(id: string) {
		this.left(id);
		this.lastInvite.delete(id);
	}

	private invite(id: string, who: unknown, now: number) {
		const from = this.visitor(id);
		if (!from?.atTable || typeof who !== 'string' || who === id || this.matches.has(id)) return;
		if (now - (this.lastInvite.get(id) ?? -Infinity) < INVITE_DELAY_MS) return;
		this.lastInvite.set(id, now);
		const to = this.visitor(who);
		if (this.invitations.has(id)) return;
		if (to?.bar !== from.bar || this.matches.has(who) || this.invitations.has(who)) {
			this.send(id, { type: 'puck-invite', invite: null, note: 'That pilot is unavailable.' });
			return;
		}
		const ask = { from, to, until: now + INVITE_MS };
		this.invitations.set(id, ask);
		this.invitations.set(who, ask);
		this.send(id, { type: 'puck-invite', invite: { player: to, incoming: false } });
		this.send(who, { type: 'puck-invite', invite: { player: from, incoming: true } });
	}

	private answer(id: string, who: unknown, yes: boolean, now: number) {
		const ask = this.invitations.get(id);
		if (!ask || ask.to.id !== id || ask.from.id !== who) return;
		const from = this.visitor(ask.from.id);
		const to = this.visitor(id);
		if (!from?.atTable || from.bar !== ask.from.bar || to?.bar !== from.bar || now >= ask.until)
			return this.clearInvitation(ask, 'The invitation expired.');
		if (!yes) return this.clearInvitation(ask, `${to.name} declined the game.`);
		this.clearInvitation(ask);
		const match: Match = {
			id: this.nextId++,
			bar: from.bar,
			players: [from, to],
			turn: 0,
			seated: [true, to.atTable],
			started: now
		};
		for (const side of SIDES) {
			const { id } = match.players[side];
			const rival = match.players[side === 0 ? 1 : 0];
			this.matches.set(id, match);
			this.send(id, { type: 'puck-start', match: { id: match.id, side, rival } });
		}
	}

	private clearInvitation({ from, to }: Invitation, note?: string) {
		this.invitations.delete(from.id);
		this.invitations.delete(to.id);
		this.send(from.id, { type: 'puck-invite', invite: null, note });
		this.send(to.id, { type: 'puck-invite', invite: null });
	}

	private end(match: Match, leaving: string) {
		for (const { id } of match.players) {
			this.matches.delete(id);
			this.send(id, {
				type: 'puck-end',
				match: match.id,
				note: id === leaving ? undefined : 'The other pilot left the table.'
			});
		}
	}
}
