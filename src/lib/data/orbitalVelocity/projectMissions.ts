import { hashText } from '$lib/orbitalVelocity/random';
import type { MissionOffer, StarSystem, SystemObject } from '$lib/types/orbitalVelocity';
import { MISSIONS, offerOf, placeAt } from './missions';
import {
	deliveriesTo,
	isDerelict,
	isFinished,
	projectIds,
	projectPort,
	PROJECTS
} from './projects';
import { pathBetween } from './systems';

/**
 * The deliveries for unfinished projects on a port's board. Every port within its range of jumps has
 * one, and a new one each time any pilot's delivery comes in.
 */
export function projectOffersAt(system: StarSystem, port: SystemObject): MissionOffer[] {
	if (isDerelict(port)) return [];
	return projectIds().flatMap((id) => {
		const to = projectPort(id);
		if (!to || isFinished(id)) return [];
		const { title, about, closes, needs, nearest, reach, supplies, tons, bonus, since } =
			PROJECTS[id];
		const jumps = to.system === system ? 0 : (pathBetween(system, to.system)?.length ?? Infinity);
		if (jumps < nearest || jumps > reach) return [];
		const count = deliveriesTo(id);
		const name = supplies[(hashText(port.id) + count) % supplies.length];
		return offerOf({
			id: `project:${id}:${port.id}:${count}${since ? `:${since}` : ''}`,
			kind: 'project',
			project: id,
			title,
			description: `${about} It takes ${needs} deliveries of supplies, and every pilot’s deliveries count. This one is ${tons} t of ${name}.`,
			done: `${closes ? 'The repair crew' : 'The dock crew'} carries the ${name} off before you’ve finished signing for it.`,
			from: placeAt({ system, port }),
			to: placeAt(to),
			cargo: { kind: 'goods', name, tons, pickup: 'start' },
			pay: MISSIONS.fee + jumps * MISSIONS.perJump + bonus,
			jumps
		});
	});
}
