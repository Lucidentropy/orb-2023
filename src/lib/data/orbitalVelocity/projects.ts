import type { ProjectId, SharedProject, SystemObject } from '$lib/types/orbitalVelocity';
import { SYSTEMS } from './systems';

/** Stations that all players rebuild together, by delivering supplies to them. */
export const PROJECTS: Record<ProjectId, SharedProject> = {
	'tidewrack-depot': {
		port: 'tidewrack-station-2',
		needs: 10,
		nearest: 2,
		reach: 2,
		tons: 5,
		supplies: ['hull plating', 'air scrubbers', 'pipes and valves', 'power cable', 'airlock seals'],
		bonus: 800,
		derelict: {
			description:
				'A fuel depot that somebody shot full of holes. A repair crew is camped in the one dock that still holds air, waiting for supplies.',
			outfitter: false,
			powered: false,
			litWindows: 0,
			damage: 0.8,
			wear: 0.9
		},
		rebuilt: {
			description:
				'Round fuel tanks on a spine, with new plating wherever there used to be a hole. Pilots flew in everything it was rebuilt with.',
			outfitter: true,
			powered: true,
			litWindows: 1,
			damage: 0,
			wear: 0.25
		}
	}
};

export const PROJECT_IDS = Object.keys(PROJECTS) as ProjectId[];

/** The share of the damage that's mended by the time the last delivery comes in. */
const MENDED = 0.6;

const delivered = new Map<ProjectId, number>();

export const isProject = (value: unknown): value is ProjectId =>
	typeof value === 'string' && Object.hasOwn(PROJECTS, value);

/** How many deliveries a project has had, up to what it needs. */
export const deliveriesTo = (id: ProjectId): number => delivered.get(id) ?? 0;

export const isFinished = (id: ProjectId): boolean => deliveriesTo(id) >= PROJECTS[id].needs;

export const projectAt = (port: Pick<SystemObject, 'id'>): ProjectId | null =>
	PROJECT_IDS.find((id) => PROJECTS[id].port === port.id) ?? null;

/** Whether a port is waiting to be rebuilt. Pilots can dock there, but it has no services. */
export function isDerelict(port: Pick<SystemObject, 'id'>): boolean {
	const project = projectAt(port);
	return !!project && !isFinished(project);
}

/** The station a project rebuilds, or null if it's no longer in the game. */
export function projectPort(id: ProjectId) {
	for (const system of SYSTEMS) {
		const port = system.objects.find((object) => object.id === PROJECTS[id].port);
		if (port?.kind === 'station') return { system, port };
	}
	return null;
}

/** Sets how many deliveries a project has had, and changes its station to match. */
export function setDeliveries(id: ProjectId, count: number): void {
	const { needs, derelict, rebuilt } = PROJECTS[id];
	delivered.set(id, Math.max(0, Math.min(needs, count)));
	const station = projectPort(id)?.port;
	if (!station) return;
	const share = deliveriesTo(id) / needs;
	const damage = derelict.damage * (1 - share * MENDED);
	Object.assign(station, isFinished(id) ? rebuilt : { ...derelict, damage });
}

for (const id of PROJECT_IDS) setDeliveries(id, 0);
