import {
	acrossEnd,
	advancePuck,
	cardPosition,
	moveBlocker,
	newPuckMatch,
	otherSide,
	PUCK_MULTIPLAYER,
	PUCK_TABLE,
	scorePoint,
	settlePuck,
	startingCards,
	strikePuck,
	touchesBlocker,
	type PuckSide,
	type TablePoint
} from './puckTable';
import type { PuckMatch, PuckNews } from '$lib/types/ovPuck';

const STEP = 1 / 240;
const MOST_ELAPSED = 0.25;
const NEWS_MS = 30;
const CARD_LEAD = 0.02;
const FRAME_WAIT = 0.02;
const QUIET_NEWS_MS = 250;
const CARD_EASE = 0.015;
const PUCK_EASE = 0.05;
const HIT_WAIT = 0.2;
const POINT_WAIT = 2;

export type PuckGame = PuckMatch & { rally: PuckRally };

/**
 * Each browser decides its own blocker's hits and the points at its own end. A shot slows a little
 * on its way to the rival, to arrive on this screen when the news of their hit does.
 */
export class PuckRally {
	state = newPuckMatch();
	private rival: PuckSide;
	private rivalCard: PuckNews['card'];
	private coasting = 0;
	private turn = 0;
	private unsent = false;
	private tripSeconds = 0.08;
	private timed = false;
	private heard: { at: number; since: number } | null = null;
	private sent = { at: -Infinity, x: 0, y: 0 };
	private shot: { distance: number; lag: number } | null = null;
	private held = 0;
	private beyond = 0;
	private offset: TablePoint = { x: 0, y: 0 };

	constructor(private side: PuckSide) {
		this.rival = otherSide(side);
		this.rivalCard = this.state.cards[this.rival];
	}

	get shownPuck(): TablePoint {
		const { puck } = this.state;
		const { radius } = PUCK_TABLE;
		return {
			x: Math.max(radius, Math.min(1 - radius, puck.x + this.offset.x)),
			y: puck.y + this.offset.y
		};
	}

	step(target: TablePoint, elapsed: number) {
		const duration = Math.min(elapsed, MOST_ELAPSED);
		const steps = Math.ceil(duration / STEP);
		for (let i = 0; i < steps && this.state.winner === null; i++)
			this.advance(target, duration / steps);
		const fade = Math.exp(-duration / PUCK_EASE);
		this.offset = { x: this.offset.x * fade, y: this.offset.y * fade };
	}

	report(now: number): PuckNews | null {
		const { x, y, vx, vy } = this.state.cards[this.side];
		const moved = x !== this.sent.x || y !== this.sent.y;
		if (!this.unsent && now - this.sent.at < (moved ? NEWS_MS : QUIET_NEWS_MS)) return null;
		const news: PuckNews = { card: { x, y, vx, vy }, at: now };
		if (this.heard) news.echo = { at: this.heard.at, held: now - this.heard.since };
		if (this.unsent) {
			const { puck, score, pause, serve, winner } = this.state;
			news.play = {
				turn: this.turn,
				puck: { ...puck },
				score: [...score],
				pause: Math.max(0, pause),
				serve,
				winner
			};
		}
		this.heard = null;
		this.unsent = false;
		this.sent = { at: now, x, y };
		return news;
	}

	receive({ card, at, echo, play }: PuckNews, now: number) {
		if (echo) {
			const trip = Math.max(0, Math.min(0.6, (now - echo.at - echo.held) / 1000));
			this.tripSeconds += (trip - this.tripSeconds) * (this.timed ? 0.15 : 1);
			this.timed = true;
		}
		this.heard = { at, since: now };
		this.rivalCard = card;
		this.coast(CARD_LEAD);
		this.coasting = NEWS_MS / 1000;
		if (!play || play.turn < this.turn) return;
		const { turn, puck, score, pause, serve, winner } = play;
		const shown = this.shownPuck;
		const jump = { x: shown.x - puck.x, y: shown.y - puck.y };
		this.offset = pause > 0 || Math.hypot(jump.x, jump.y) > 0.6 ? { x: 0, y: 0 } : jump;
		Object.assign(this.state, { puck, score, pause, serve, winner, quiet: 0 });
		if (pause > 0) this.state.cards = startingCards();
		this.turn = turn;
		this.unsent = false;
		this.follow(null);
	}

	private advance(target: TablePoint, dt: number) {
		const { state, side, rival } = this;
		const { puck, cards } = state;
		if (state.pause > 0) {
			state.pause -= dt;
			return;
		}
		moveBlocker(cards[side], target, dt);
		if (this.coasting > 0) {
			this.coasting -= dt;
			this.coast(dt);
		}
		const ease = 1 - Math.exp(-dt / CARD_EASE);
		cards[rival].x += (this.rivalCard.x - cards[rival].x) * ease;
		cards[rival].y += (this.rivalCard.y - cards[rival].y) * ease;

		const before = { ...puck };
		const away = (side === 0 ? -puck.vy : puck.vy) > 0;
		let time = dt;
		if (this.shot && away) {
			const progress = 1 - this.distance() / this.shot.distance;
			const late =
				(this.tripSeconds + FRAME_WAIT) * Math.max(0, Math.min(1, progress)) - this.shot.lag;
			const wait = Math.max(0, Math.min(late, dt * 0.6));
			this.shot.lag += wait;
			time -= wait;
		}
		advancePuck(puck, time * PUCK_MULTIPLAYER.pace);
		if (away && this.held < HIT_WAIT && touchesBlocker(puck, cards[rival])) {
			Object.assign(puck, before);
			this.held += dt;
		}

		if (strikePuck(state, side)) {
			this.follow({ distance: Math.max(0.01, this.distance()), lag: 0 });
			return this.announce();
		}
		const scored = acrossEnd(puck);
		if (scored === side && (this.beyond += dt) < POINT_WAIT) Object.assign(puck, before);
		else if (scored !== null) {
			scorePoint(state, scored);
			this.follow(null);
			return this.announce();
		}
		const near = side === 0 ? puck.y > PUCK_TABLE.length / 2 : puck.y <= PUCK_TABLE.length / 2;
		if (near && settlePuck(state, dt)) {
			this.follow(null);
			this.announce();
		}
	}

	private coast(time: number) {
		const { x, y, vx, vy } = this.rivalCard;
		const ahead = cardPosition({ x: x + vx * time, y: y + vy * time }, this.rival);
		this.rivalCard = { ...ahead, vx, vy };
	}

	private announce() {
		if (!this.unsent) this.turn++;
		this.unsent = true;
	}

	private follow(shot: PuckRally['shot']) {
		this.shot = shot;
		this.held = this.beyond = 0;
	}

	private distance() {
		const { puck, cards } = this.state;
		const gap = (cards[this.rival].y - puck.y) * (this.side === 0 ? -1 : 1);
		return gap - PUCK_TABLE.radius - PUCK_TABLE.cardDepth / 2;
	}
}
