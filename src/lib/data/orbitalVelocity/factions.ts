import { applyCodexEdits } from './codexEdits';
import liveries from './factionLiveries.json';
import type { Faction, FactionId, Palette } from '$lib/types/orbitalVelocity';

/** The paint schemes saved from the Codex, by faction. */
export const FACTION_LIVERIES = liveries as unknown as Partial<Record<FactionId, Palette[]>>;

const faction = (id: FactionId, name: string, color: Faction['color']): Faction => ({
	id,
	name,
	color,
	liveries: FACTION_LIVERIES[id] ?? []
});

/** Stand-ins until the game has real factions. A ship shows its faction's color on its markings. */
export const FACTIONS: Record<FactionId, Faction> = {
	blue: faction('blue', 'Blue', [0.03, 0.16, 0.6]),
	red: faction('red', 'Red', [0.5, 0.02, 0.015]),
	gold: faction('gold', 'Gold', [0.6, 0.32, 0.02]),
	white: faction('white', 'White', [0.75, 0.76, 0.78]),
	pirates: faction('pirates', 'Pirates', [0.22, 0.02, 0.34])
};

applyCodexEdits('faction', FACTIONS);
