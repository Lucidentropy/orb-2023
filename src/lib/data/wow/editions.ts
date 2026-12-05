import type { WowEdition, WowEditionConfig } from '$lib/types/wow';
import { wowDefaultRankNames, wowRankIcons, wowRankNames } from './ranks';

export const WOW_REGION = 'us';
export const WOW_LOCALE = 'en_US';

export const max_level = 90;

export const WOW_EDITIONS: Record<WowEdition, WowEditionConfig> = {
	retail: {
		id: 'retail',
		realmSlug: 'stormreaver',
		guildSlug: 'orb',
		namespace: '',
		wowheadPath: '',
		rankNames: wowRankNames,
		rankIcons: wowRankIcons,
		inactiveRanks: [4, 5],
		minActiveLevel: 40,
		showUnknownLogins: false,
		features: {
			itemLevel: true,
			achievementPoints: true,
			decor: true,
			altDetection: true,
			model3d: true,
			progress: true
		}
	},
	forever: {
		id: 'forever',
		// WoW Forever has no realms; this stands in for one in URLs and cache keys.
		realmSlug: 'forever',
		guildSlug: 'clan-orb',
		namespace: 'forever-',
		wowheadPath: 'forever/',
		rankNames: wowDefaultRankNames,
		// Borrows the retail icon that suits each default rank.
		rankIcons: {
			0: wowRankIcons[0], // crown
			1: wowRankIcons[2], // crossed swords
			2: wowRankIcons[5], // shield with a V
			3: wowRankIcons[3], // sword
			4: wowRankIcons[7] // sprout
		},
		inactiveRanks: [],
		minActiveLevel: 1,
		// Blizzard has no profile, so no login date, for many low level characters.
		showUnknownLogins: true,
		realmLabel: 'PvE',
		features: {
			itemLevel: false,
			achievementPoints: false,
			decor: false,
			altDetection: false,
			model3d: false,
			progress: false
		}
	}
};
