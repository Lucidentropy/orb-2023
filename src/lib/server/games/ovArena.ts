import { ARENA, isArenaShip, pointsFor, withBout } from '$lib/data/orbitalVelocity/arena';
import { formatCredits } from '$lib/data/orbitalVelocity/goods';
import { lentShip } from '$lib/data/orbitalVelocity/missions';
import {
	boardQuestShip,
	leaveQuestShip,
	NOT_YOURS,
	ownShipNote
} from '$lib/data/orbitalVelocity/questShip';
import { sql } from '$lib/server/db';
import type {
	ArenaBout,
	ArenaScore,
	OrbitalVelocityServerMessage,
	PilotSave,
	SystemObject
} from '$lib/types/orbitalVelocity';

/** How long a high score list is used before it's read again, in ms. */
const SCORES_MS = 30_000;

interface Bout extends ArenaBout {
	/** When the last wave was cleared, or the bout began. */
	since: number;
}

interface Hooks {
	saveOf(id: string): PilotSave | null;
	/** The port a pilot is landed at. */
	portOf(id: string): SystemObject | null;
	/** Keeps a save that has the pilot in another ship, and tells them why. */
	board(id: string, save: PilotSave, note: string): void;
	refuse(id: string, text: string): void;
	send(id: string, message: OrbitalVelocityServerMessage): void;
	/** Everyone playing who has an account. */
	members(): { id: string; name: string }[];
}

const scoreOf = (id: string, name: string, { record }: Pick<PilotSave, 'record'>): ArenaScore[] =>
	record.arenaScore ? [{ id, name, score: record.arenaScore, wave: record.arenaWave ?? 0 }] : [];

/**
 * The bouts going on in the arena, and its high scores. The fights run in the pilots' browsers, so
 * which waves they've cleared is taken on trust, with a least time for each. To the server and the
 * other pilots, whoever is fighting is still in port.
 */
export class Arena {
	private bouts = new Map<string, Bout>();
	private saved: ArenaScore[] = [];
	private readAt = 0;

	/** One that's `apart` leaves the saved scores alone. */
	constructor(
		private hooks: Hooks,
		private apart = false
	) {}

	fighting(id: string): boolean {
		return this.bouts.has(id);
	}

	handle(id: string, update: Record<string, unknown>): void {
		if ('enter' in update) this.enter(id, update.enter);
		else if (update.began === true) this.began(id);
		else if ('cleared' in update) this.cleared(id, update.cleared);
		else if (update.leave === true) this.leave(id);
		else if (update.scores === true) void this.sendScores(id);
	}

	/** A pilot's save once they've dropped out of the game, with what they'd won so far. */
	dropped(id: string, save: PilotSave): PilotSave {
		const bout = this.bouts.get(id);
		this.bouts.delete(id);
		return bout ? this.settled(save, bout) : save;
	}

	private enter(id: string, shipClass: unknown): void {
		const { hooks } = this;
		const save = hooks.saveOf(id);
		if (!save || !isArenaShip(shipClass) || this.bouts.has(id)) return;
		if (save.quest) return hooks.refuse(id, NOT_YOURS);
		if (!ARENA.ports.includes(hooks.portOf(id)?.id ?? ''))
			return hooks.refuse(id, 'There’s no arena here');
		const now = Date.now();
		this.bouts.set(id, { wave: 0, score: 0, prize: 0, since: now });
		hooks.board(
			id,
			boardQuestShip(save, lentShip({ shipClass }), null, now),
			'Your own ship is safe in port'
		);
		this.sendBout(id);
	}

	private began(id: string): void {
		const bout = this.bouts.get(id);
		if (bout && !bout.wave) bout.since = Date.now();
	}

	private cleared(id: string, wave: unknown): void {
		const bout = this.bouts.get(id);
		if (!bout || wave !== bout.wave + 1) return;
		const now = Date.now();
		const seconds = (now - bout.since) / 1000 - ARENA.pause;
		if (seconds < 0) return;
		this.bouts.set(id, {
			wave,
			score: bout.score + pointsFor(wave, seconds),
			prize: bout.prize + wave * ARENA.prize,
			since: now
		});
		this.sendBout(id);
	}

	private leave(id: string): void {
		const { hooks } = this;
		const bout = this.bouts.get(id);
		const save = hooks.saveOf(id);
		if (!bout || !save) return;
		this.bouts.delete(id);
		const { wave, score, prize } = bout;
		const best = score > (save.record.arenaScore ?? 0);
		const after = leaveQuestShip(this.settled(save, bout));
		const won = prize ? ` The arena paid you ${formatCredits(prize)}.` : '';
		hooks.board(id, after, `${ownShipNote(after)}${won}`);
		hooks.send(id, { type: 'arena', over: { wave, score, prize, best } });
		void this.sendScores(id);
	}

	private settled(save: PilotSave, bout: Bout): PilotSave {
		return {
			...save,
			credits: save.credits + bout.prize,
			record: withBout(save.record, bout)
		};
	}

	private sendBout(id: string): void {
		const { wave, score, prize } = this.bouts.get(id)!;
		this.hooks.send(id, { type: 'arena', bout: { wave, score, prize } });
	}

	private async sendScores(id: string): Promise<void> {
		await this.read();
		const playing = this.hooks.members().flatMap(({ id, name }) => {
			const save = this.hooks.saveOf(id);
			return save ? scoreOf(id, name, save) : [];
		});
		const known = new Set(playing.map(({ id }) => id));
		const scores = [...playing, ...this.saved.filter(({ id }) => !known.has(id))]
			.sort((a, b) => b.score - a.score)
			.slice(0, ARENA.listed);
		this.hooks.send(id, { type: 'arena', scores });
	}

	private async read(): Promise<void> {
		const now = Date.now();
		if (this.apart || now - this.readAt < SCORES_MS) return;
		this.readAt = now;
		try {
			this.saved = await sql<ArenaScore[]>`
				SELECT u.id, u.display_name AS name,
					(s.save->'record'->>'arenaScore')::float8 AS score,
					COALESCE((s.save->'record'->>'arenaWave')::float8, 0) AS wave
				FROM game_saves s
				JOIN users u ON u.id = s.user_id
				WHERE s.game = 'orbital-velocity' AND s.save->'record'->>'arenaScore' IS NOT NULL
				ORDER BY score DESC
				LIMIT ${ARENA.listed}
			`;
		} catch (err) {
			console.error('[orbital-velocity] reading the arena’s scores failed:', err);
		}
	}
}
