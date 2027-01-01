import {
	acrossTable,
	cardPosition,
	newPuckMatch,
	PUCK_MULTIPLAYER,
	stepPuck,
	type TablePoint
} from '$lib/orbitalVelocity/puckTable';
import type { PuckMatch, PuckMessage, PuckPlayer } from '$lib/types/ovPuck';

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
	targets: [TablePoint, TablePoint];
	state: PuckMatch['state'];
	seated: [boolean, boolean];
	started: number;
	updated: number;
}

const SIDES = [0, 1] as const;
const INVITE_MS = 30_000;
const TAKE_SEAT_MS = 5_000;
const INVITE_DELAY_MS = 3_000;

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
		if (action.match !== match.id || !action.aim || typeof action.aim !== 'object') return;
		const side = match.players[0].id === id ? 0 : 1;
		const { x, y } = action.aim as Partial<TablePoint>;
		if (
			typeof x !== 'number' ||
			typeof y !== 'number' ||
			!Number.isFinite(x) ||
			!Number.isFinite(y)
		)
			return;
		const point = cardPosition({ x, y }, 0);
		match.targets[side] = side === 0 ? point : acrossTable(point);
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
			if (gone !== undefined) {
				this.end(match, match.players[gone].id);
				continue;
			}
			if (match.state.winner !== null || !match.seated.every(Boolean)) {
				match.updated = now;
				continue;
			}
			stepPuck(
				match.state,
				match.targets,
				(now - match.updated) / 1000,
				undefined,
				undefined,
				PUCK_MULTIPLAYER.pace
			);
			match.updated = now;
			for (const player of match.players)
				this.send(player.id, { type: 'puck-state', match: match.id, state: match.state });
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
		const state = newPuckMatch();
		const match: Match = {
			id: this.nextId++,
			bar: from.bar,
			players: [from, to],
			targets: state.cards.map(({ x, y }) => ({ x, y })) as Match['targets'],
			seated: [true, to.atTable],
			state,
			started: now,
			updated: now
		};
		for (const side of SIDES) {
			const { id } = match.players[side];
			const rival = match.players[side === 0 ? 1 : 0];
			this.matches.set(id, match);
			this.send(id, { type: 'puck-start', match: { id: match.id, side, rival, state } });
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
