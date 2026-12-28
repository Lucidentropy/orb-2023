import type { FactionId, PilotSave, StarSystem, SystemObject } from '$lib/types/orbitalVelocity';
import { FACTIONS } from './factions';
import { GOODS } from './goods';
import { isHostileTo, portFaction } from './law';
import { caughtWith } from './prison';
import { factionOf } from './regions';

type Pilot = Parameters<typeof caughtWith>[0] & Pick<PilotSave, 'standing'>;

/** What a pilot should know before landing at a port that lets them in. */
export function landingWarnings(
	pilot: Pilot,
	port: SystemObject,
	system: StarSystem,
	atTruce: (faction: FactionId) => boolean = () => false
): string[] {
	const warnings: string[] = [];
	const found = caughtWith(pilot, port).map((good) => GOODS[good].name.toLowerCase());
	if (found.length)
		warnings.push(
			`They search pilots they don’t trust, and you’d be arrested for the ${found.join(' and ')} aboard`
		);
	const around = new Set([portFaction(port, system), factionOf(system)]);
	for (const faction of around)
		if (faction && isHostileTo(pilot.standing, faction) && !atTruce(faction))
			warnings.push(
				`${FACTIONS[faction].name} has you down as hostile, and its warships attack on sight`
			);
	return warnings;
}
