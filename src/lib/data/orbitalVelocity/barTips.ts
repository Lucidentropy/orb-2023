import type { CrewId, StarSystem, SystemObject } from '$lib/types/orbitalVelocity';
import { SHARKS } from './arcadian';
import { CARD_GAME } from './arcadianCards';
import { CREW, CREW_IDS } from './crew';
import { fishBuyerAt } from './fishBuyers';
import { formatCredits } from './goods';
import { portsWithin, type Reach } from './missions';
import { wreckageOf } from './salvage';
import { findSystem, pathBetween, SYSTEMS } from './systems';

/** How far away the places are that it hears about, in jumps. */
const REACH = 6;

const where = ({ system, port, jumps }: Reach) => {
	if (!jumps) return `on ${port.name}, right here in this system`;
	return `on ${port.name} in the ${system.name} system, ${jumps === 1 ? 'one jump' : `${jumps} jumps`} from here`;
};

/** What the bartender knows about other bars nearby, all of it true: who buys fish, plays cards or might join. */
export function tipsNear(star: StarSystem, port: SystemObject, aboard: CrewId[]): string[] {
	const near = portsWithin(findSystem(star.id) ?? star, port, REACH);
	const tips: string[] = [];
	for (const place of near.filter(({ port }) => fishBuyerAt(port)).slice(0, 3)) {
		const { name, price } = fishBuyerAt(place.port)!;
		tips.push(`${name} buys space fish ${where(place)}. Pays ${formatCredits(price)} each.`);
	}
	const shark = near.find(({ port }) => SHARKS.some((one) => one.port === port.id));
	if (shark) {
		const { name } = SHARKS.find((one) => one.port === shark.port.id)!;
		tips.push(
			`If you play ${CARD_GAME}, stay away from ${name}. Or don’t. They’re ${where(shark)}.`
		);
	}
	for (const place of near) {
		const id = CREW_IDS.find((id) => {
			const { find } = CREW[id];
			return find.in === 'bar' && find.port === place.port.id && !aboard.includes(id);
		});
		if (!id) continue;
		tips.push(`${CREW[id].name} drinks ${where(place)}. Might want a ship to work on. Be nice.`);
		break;
	}
	const from = findSystem(star.id);
	const [wrecks] = SYSTEMS.filter((system) => system !== from && wreckageOf(system))
		.map((system) => ({ system, jumps: (from && pathBetween(from, system)?.length) || Infinity }))
		.filter(({ jumps }) => jumps <= REACH)
		.sort((a, b) => a.jumps - b.jumps);
	if (wrecks)
		tips.push(
			`There are old wrecks drifting around ${wrecks.system.name}, ${wrecks.jumps === 1 ? 'one jump' : `${wrecks.jumps} jumps`} from here. Somebody ought to cut them up.`
		);
	return tips;
}
