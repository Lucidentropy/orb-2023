// Blizzard doesn't say which demon a warlock has out, so each spec shows the one it's built around.
// Display ids are the creatures' 3D models, from their Wowhead NPC pages.
export const WARLOCK_DEMONS: Record<string, { creature: string; displayId: number }> = {
	Demonology: { creature: 'Felguard', displayId: 64802 },
	Destruction: { creature: 'Imp', displayId: 64799 },
	Affliction: { creature: 'Felhunter', displayId: 113609 }
};

export const HUNTER_CLASS_ID = 3;
export const WARLOCK_CLASS_ID = 9;
