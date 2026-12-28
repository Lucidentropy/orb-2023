import type { FactionId } from '$lib/types/orbitalVelocity';

/** The planet each faction locks people up on. Its system gets patrols, prison transports and warnings. */
export const PRISON_PLACES = {
	blue: { system: 'picketline', object: 'picketline-1' },
	red: { system: 'slackwater', object: 'slackwater-3' },
	gold: { system: 'thimble', object: 'thimble-1' },
	green: { system: 'fallow', object: 'fallow-2' },
	rose: { system: 'longlisten', object: 'longlisten-2' },
	teal: { system: 'canopus', object: 'canopus-1' }
} satisfies Partial<Record<FactionId, { system: string; object: string }>>;

const bySystem = new Map(
	(Object.keys(PRISON_PLACES) as (keyof typeof PRISON_PLACES)[]).map((faction) => {
		const { system, object } = PRISON_PLACES[faction];
		return [system, { faction, object }] as const;
	})
);

/** Who runs the colony in a system and which planet it's on, or null if there isn't one. */
export const prisonIn = (
	system: string
): { faction: keyof typeof PRISON_PLACES; object: string } | null => bySystem.get(system) ?? null;
