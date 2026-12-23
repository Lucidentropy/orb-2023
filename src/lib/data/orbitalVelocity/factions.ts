import { applyCodexEdits } from './codexEdits';
import liveries from './factionLiveries.json';
import type { Faction, FactionId, FactionLaw, Palette } from '$lib/types/orbitalVelocity';

/** The paint schemes saved from the Codex, by faction. */
export const FACTION_LIVERIES = liveries as unknown as Partial<Record<FactionId, Palette[]>>;

/** What a faction's law comes to where it doesn't say otherwise. */
const USUAL_LAW: FactionLaw = {
	start: 0,
	hostile: -50,
	hunted: -80,
	fine: 1.5,
	leastFine: 2000,
	penalties: { caught: -6, robbed: -5, disabled: -5, destroyed: -10, boarded: -3, captured: -8 },
	odds: 2,
	skill: 1,
	jam: {}
};

type LawChanges = Partial<Omit<FactionLaw, 'penalties'>> & {
	penalties?: Partial<FactionLaw['penalties']>;
};

const faction = (
	id: FactionId,
	name: string,
	color: Faction['color'],
	law: LawChanges = {}
): Faction => ({
	id,
	name,
	color,
	liveries: FACTION_LIVERIES[id] ?? [],
	law: { ...USUAL_LAW, ...law, penalties: { ...USUAL_LAW.penalties, ...law.penalties } }
});

/** Stand-ins until the game has real factions. A ship shows its faction's color on its markings. */
export const FACTIONS: Record<FactionId, Faction> = {
	// A navy: well drilled, hard to hit with radar missiles, and willing to fight outnumbered.
	blue: faction('blue', 'Blue', [0.03, 0.16, 0.6], {
		odds: 3,
		skill: 1.1,
		jam: { radar: 0.2 },
		penalties: { destroyed: -12 }
	}),
	// Quick to take offense and slow to forget. It fines lightly, because it would rather shoot.
	red: faction('red', 'Red', [0.5, 0.02, 0.015], {
		start: -5,
		hostile: -35,
		hunted: -65,
		fine: 1,
		odds: 2.5,
		skill: 1.05,
		penalties: { disabled: -8, destroyed: -14, captured: -12 }
	}),
	// Traders: slow to anger and careful in a fight, but smuggling past them costs dearly.
	gold: faction('gold', 'Gold', [0.6, 0.32, 0.02], {
		hostile: -60,
		hunted: -90,
		fine: 2.5,
		leastFine: 4000,
		odds: 1,
		skill: 0.95,
		penalties: { caught: -9, robbed: -9 }
	}),
	// The settled core: strict about everything, with a jammer on every warship.
	white: faction('white', 'White', [0.75, 0.76, 0.78], {
		hostile: -40,
		hunted: -70,
		fine: 2,
		leastFine: 3000,
		odds: 1.5,
		jam: { heat: 0.15, radar: 0.15 },
		penalties: { caught: -8, boarded: -5 }
	}),
	// They only pick on what they can beat, and don't fly as well as those who drill for it.
	pirates: faction('pirates', 'Pirates', [0.22, 0.02, 0.34], { start: -20, odds: 0.8, skill: 0.9 })
};

/** The standing a new pilot has with each faction that doesn't start them at 0. */
export const STARTING_STANDING = Object.fromEntries(
	Object.values(FACTIONS).flatMap(({ id, law }) => (law.start ? [[id, law.start]] : []))
) as Partial<Record<FactionId, number>>;

applyCodexEdits('faction', FACTIONS);
