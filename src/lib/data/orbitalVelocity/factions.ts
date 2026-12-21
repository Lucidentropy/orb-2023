import { applyCodexEdits } from './codexEdits';
import type { Faction, FactionId } from '$lib/types/orbitalVelocity';

/** Stand-ins until the game has real factions. A ship shows its faction's color on its markings. */
export const FACTIONS: Record<FactionId, Faction> = {
	blue: { id: 'blue', name: 'Blue', color: [0.03, 0.16, 0.6] },
	red: { id: 'red', name: 'Red', color: [0.5, 0.02, 0.015] },
	gold: { id: 'gold', name: 'Gold', color: [0.6, 0.32, 0.02] },
	white: { id: 'white', name: 'White', color: [0.75, 0.76, 0.78] },
	pirates: { id: 'pirates', name: 'Pirates', color: [0.22, 0.02, 0.34] }
};

applyCodexEdits('faction', FACTIONS);
