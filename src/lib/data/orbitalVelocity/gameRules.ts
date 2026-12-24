import type { GameRules } from '$lib/types/orbitalVelocity';

/** The game everyone plays. */
export const GAME_RULES: GameRules = {
	freeShops: false,
	freeLosses: false,
	allFade: false,
	allFlyByClick: false
};

/** What the Sandbox starts with, so that anything can be tried. */
export const SANDBOX_RULES: GameRules = {
	freeShops: true,
	freeLosses: true,
	allFade: true,
	allFlyByClick: true
};
