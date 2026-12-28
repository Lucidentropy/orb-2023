import { readPilotSave } from '$lib/data/orbitalVelocity/pilotSave';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { findSystem } from '$lib/data/orbitalVelocity/systems';
import { listGameCopies, restoreGameCopy } from '$lib/server/games/saves';
import type { PilotCopy } from '$lib/types/admin';

const GAME = 'orbital-velocity';
const COPY_ID = /^\d{1,18}$/;

/** The earlier copies there are of someone's pilot, newest first. None if they can't be read. */
export async function listPilotCopies(userId: string): Promise<PilotCopy[]> {
	try {
		return (await listGameCopies(userId, GAME)).map(
			({ id, createdAt, replaced, sentAt, sentFrom, save }) => {
				const { day, credits, ship, system, landed, record } = readPilotSave(save);
				const at = findSystem(system);
				return {
					id,
					createdAt: createdAt.toISOString(),
					replaced,
					sentAt: sentAt?.toISOString() ?? null,
					sentFrom,
					day,
					credits,
					ship: SHIPS[ship.shipClass].name,
					place: at?.objects.find((object) => object.id === landed)?.name ?? at?.name ?? system,
					minutes: record.minutesPlayed ?? 0
				};
			}
		);
	} catch (err) {
		console.error("[admin] reading a pilot's copies failed:", err);
		return [];
	}
}

/** Puts a copy of someone's pilot back. Returns when it was made, or null if there's no such copy. */
export async function restorePilot(userId: string, copyId: string): Promise<Date | null> {
	return COPY_ID.test(copyId) ? restoreGameCopy(userId, GAME, copyId) : null;
}
