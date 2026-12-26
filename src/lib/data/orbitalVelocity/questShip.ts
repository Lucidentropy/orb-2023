import type { PilotSave, QuestFlight, SavedShip } from '$lib/types/orbitalVelocity';
import { GOOD_IDS } from './goods';
import { shipNameOf } from './hangar';
import { fishFits, roomFor } from './missions';
import { spareMass } from './outfits';
import { MOST_SPARES } from './spares';

/** `awayMs` is how long a pilot can be gone, such as for a reload or a lost connection, and still be in the quest ship. */
export const QUEST_SHIP = { awayMs: 3 * 60_000 };

/** Why nothing can be done with a ship or crew that isn't the pilot's to change. */
export const NOT_YOURS = 'Not while you’re flying a borrowed ship';

/**
 * A pilot's save once they're in a ship that's only theirs for a while. Their own ship is set aside
 * with everything in it, the escorts that fly with it and the missions they had.
 */
export function boardQuestShip(
	save: PilotSave,
	ship: SavedShip,
	mission: string | null,
	now: number
): PilotSave {
	const { cargo, ages, fish, spares, escorts, missions, internals, day, lastPort } = save;
	const kept: QuestFlight['kept'] = {
		ship: save.ship,
		cargo,
		ages,
		fish,
		spares,
		escorts,
		missions,
		internals,
		day,
		lastPort
	};
	return {
		...save,
		ship,
		cargo: {},
		ages: {},
		fish: 0,
		spares: [],
		escorts: [],
		missions: [],
		internals: 1,
		quest: { mission, seenAt: now, kept }
	};
}

/**
 * A pilot's save once they're back in their own ship, without the mission that lent them the other.
 * What was in that ship comes along as far as it fits. The missions that waited get back the days
 * they missed.
 */
export function leaveQuestShip(save: PilotSave): PilotSave {
	const { quest } = save;
	if (!quest) return save;
	const { day, lastPort: _, ...kept } = quest.kept;
	const waited = save.day - day;
	const next: PilotSave = {
		...save,
		...kept,
		quest: null,
		cargo: { ...kept.cargo },
		ages: { ...kept.ages },
		spares: [...kept.spares],
		missions: [
			...kept.missions.map((mission) => ({
				...mission,
				deadline: mission.deadline === null ? null : mission.deadline + waited
			})),
			...save.missions.filter(({ id }) => id !== quest.mission)
		]
	};
	for (const spare of save.spares)
		if (next.spares.length < MOST_SPARES && spareMass(spare) <= roomFor(next, null))
			next.spares.push(spare);
	for (const good of GOOD_IDS) {
		const tons = Math.min(save.cargo[good] ?? 0, roomFor(next, good));
		if (!tons) continue;
		const held = next.cargo[good] ?? 0;
		const days = held * (next.ages[good] ?? 0) + tons * (save.ages[good] ?? 0);
		next.cargo[good] = held + tons;
		if (days) next.ages[good] = days / (held + tons);
	}
	for (let i = 0; i < save.fish && fishFits(next); i++) next.fish++;
	return next;
}

/** Whether the mission that lent a pilot their ship is over. A lost ship is only given back once they respawn. */
export const questOver = ({ quest, missions, loss }: PilotSave): boolean =>
	!!quest?.mission && !loss && !missions.some(({ id }) => id === quest.mission);

/** Tells a pilot that they're in their own ship again. */
export const ownShipNote = ({ ship }: Pick<PilotSave, 'ship'>): string =>
	`You’re back in your own ship, the ${shipNameOf(ship)}.`;

/**
 * A pilot's save as they come back to the game. One who left the game in a quest ship is in their
 * own again, where they left it, and the mission is off. `left` says whether that happened. A ship
 * lent for something other than a mission, such as the arena, doesn't wait for them at all.
 */
export function backInGame(save: PilotSave, now: number): { save: PilotSave; left: boolean } {
	const { quest } = save;
	const waits = quest?.mission && now - quest.seenAt <= QUEST_SHIP.awayMs && !questOver(save);
	if (!quest || waits) return { save, left: false };
	const { lastPort } = quest.kept;
	return {
		save: {
			...leaveQuestShip(save),
			system: lastPort.system,
			landed: lastPort.port,
			lastPort,
			loss: null,
			internals: 1
		},
		left: true
	};
}
