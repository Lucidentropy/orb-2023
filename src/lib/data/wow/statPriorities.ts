// Secondary stat guidance per spec, from Wowhead's Midnight Season 2 stat priority guides.
// Refresh with each major patch. Equal stats share one entry, written "Haste = Critical Strike".

export interface WowStatPriority {
	/** The hero talent tree or situation the order applies to. */
	label: string;
	order: string[];
}

const DPS_INT = ['Intellect', 'Haste', 'Mastery', 'Critical Strike', 'Versatility'];

const same = (labels: string[], order: string[]): WowStatPriority[] =>
	labels.map((label) => ({ label, order }));

/** Keyed by Blizzard specialization id. */
export const STAT_PRIORITIES: Record<number, WowStatPriority[]> = {
	// Death Knight
	250: [
		{ label: "San'layn", order: ['Strength', 'Haste', 'Mastery = Critical Strike = Versatility'] },
		{ label: 'Deathbringer', order: ['Strength', 'Critical Strike', 'Mastery = Versatility', 'Haste'] }
	],
	251: same(
		['Deathbringer', 'Rider of the Apocalypse'],
		['Strength', 'Critical Strike', 'Mastery', 'Haste', 'Versatility']
	),
	252: same(
		["San'layn", 'Rider of the Apocalypse'],
		['Strength', 'Critical Strike', 'Mastery', 'Haste', 'Versatility']
	),
	// Demon Hunter
	577: same(
		['Fel-Scarred', 'Aldrachi Reaver'],
		['Agility', 'Critical Strike', 'Mastery', 'Haste', 'Versatility']
	),
	581: same(
		['Aldrachi Reaver', 'Annihilator'],
		['Item Level (Agility, Stamina)', 'Haste', 'Critical Strike', 'Versatility', 'Mastery']
	),
	1480: same(
		['Annihilator', 'Void-Scarred'],
		['Intellect', 'Mastery', 'Haste', 'Critical Strike', 'Versatility']
	),
	// Druid
	102: [
		{
			label: 'Keeper of the Grove',
			order: ['Intellect', 'Mastery', 'Haste = Critical Strike', 'Versatility']
		},
		{ label: "Elune's Chosen", order: ['Intellect', 'Mastery', 'Haste', 'Critical Strike', 'Versatility'] }
	],
	103: [
		{ label: 'Druid of the Claw', order: ['Agility', 'Mastery', 'Haste', 'Critical Strike', 'Versatility'] },
		{ label: 'Wildstalker', order: ['Agility', 'Mastery', 'Critical Strike', 'Haste', 'Versatility'] }
	],
	104: same(['Guardian'], ['Agility', 'Haste', 'Versatility', 'Critical Strike', 'Mastery']),
	105: same(
		['Keeper of the Grove', 'Wildstalker'],
		['Intellect', 'Haste', 'Mastery', 'Versatility', 'Critical Strike']
	),
	// Evoker
	1467: same(
		['Flameshaper', 'Scalecommander'],
		['Intellect', 'Critical Strike', 'Mastery', 'Haste', 'Versatility']
	),
	1468: [
		{ label: 'Raid', order: ['Intellect', 'Critical Strike', 'Mastery', 'Haste', 'Versatility'] },
		{ label: 'Mythic+', order: ['Intellect', 'Critical Strike', 'Haste', 'Mastery', 'Versatility'] }
	],
	1473: same(
		['Chronowarden', 'Scalecommander'],
		['Intellect', 'Mastery', 'Critical Strike', 'Haste', 'Versatility']
	),
	// Hunter
	253: [
		{
			label: 'Pack Leader',
			order: ['Weapon Damage', 'Agility', 'Mastery', 'Critical Strike', 'Haste', 'Versatility']
		},
		{
			label: 'Dark Ranger (single target)',
			order: ['Weapon Damage', 'Agility', 'Critical Strike', 'Mastery', 'Haste', 'Versatility']
		},
		{
			label: 'Dark Ranger (AoE)',
			order: ['Weapon Damage', 'Agility', 'Mastery', 'Critical Strike', 'Haste', 'Versatility']
		}
	],
	254: same(
		['Sentinel', 'Dark Ranger'],
		['Agility', 'Critical Strike', 'Mastery', 'Versatility', 'Haste']
	),
	255: [
		{ label: 'Pack Leader', order: ['Agility', 'Mastery', 'Critical Strike = Haste', 'Versatility'] },
		{ label: 'Sentinel', order: ['Agility', 'Mastery', 'Critical Strike', 'Haste', 'Versatility'] }
	],
	// Mage
	62: [
		{ label: 'Spellslinger', order: DPS_INT },
		{ label: 'Sunfury', order: ['Intellect', 'Haste', 'Versatility', 'Critical Strike', 'Mastery'] }
	],
	63: same(
		['Sunfury', 'Frostfire'],
		['Intellect', 'Haste', 'Mastery', 'Versatility', 'Critical Strike']
	),
	64: same(
		['Frostfire', 'Spellslinger'],
		['Intellect', 'Mastery', 'Critical Strike', 'Haste', 'Versatility']
	),
	// Monk
	268: [
		{
			label: 'Defensive',
			order: ['Item Level (Agility, Armor, Stamina)', 'Versatility = Critical Strike = Mastery', 'Haste']
		},
		{
			label: 'Offensive',
			order: ['Item Level (Agility)', 'Critical Strike', 'Versatility = Mastery', 'Haste']
		}
	],
	270: [
		{ label: 'Raid', order: ['Intellect', 'Haste', 'Critical Strike', 'Versatility', 'Mastery'] },
		{ label: 'Mythic+', order: ['Intellect', 'Haste', 'Mastery', 'Critical Strike', 'Versatility'] }
	],
	269: same(
		['Shado-Pan', 'Conduit of the Celestials'],
		['Agility', 'Haste = Critical Strike = Mastery', 'Versatility']
	),
	// Paladin
	65: same(
		['Herald of the Sun', 'Lightsmith'],
		['Intellect', 'Mastery', 'Haste = Critical Strike', 'Versatility']
	),
	66: [
		{ label: 'Survivability', order: ['Strength', 'Haste', 'Mastery', 'Critical Strike', 'Versatility'] },
		{ label: 'Damage', order: ['Strength', 'Haste', 'Critical Strike', 'Mastery', 'Versatility'] }
	],
	70: same(
		['Templar', 'Herald of the Sun'],
		['Strength', 'Mastery', 'Haste', 'Critical Strike', 'Versatility']
	),
	// Priest
	256: [
		{ label: 'Oracle', order: DPS_INT },
		{ label: 'Voidweaver (raid)', order: ['Haste', 'Intellect', 'Mastery', 'Critical Strike', 'Versatility'] },
		{ label: 'Voidweaver (dungeons)', order: DPS_INT }
	],
	257: [
		{
			label: 'Archon (raid)',
			order: ['Intellect', 'Critical Strike', 'Versatility = Mastery', 'Haste']
		},
		{
			label: 'Oracle (raid)',
			order: ['Intellect', 'Haste to ~20%', 'Critical Strike', 'Versatility = Mastery', 'Haste']
		},
		{
			label: 'Archon (Mythic+)',
			order: ['Intellect', 'Versatility', 'Critical Strike', 'Haste', 'Mastery']
		},
		{
			label: 'Oracle (Mythic+)',
			order: ['Intellect', 'Haste to ~30%', 'Versatility', 'Critical Strike', 'Haste', 'Mastery']
		}
	],
	258: same(['Archon', 'Voidweaver'], DPS_INT),
	// Rogue
	259: same(
		['Fatebound', 'Deathstalker'],
		['Agility', 'Critical Strike', 'Haste', 'Mastery', 'Versatility']
	),
	260: same(
		['Trickster', 'Fatebound'],
		['Agility', 'Haste', 'Critical Strike', 'Versatility', 'Mastery']
	),
	261: [
		{
			label: 'Deathstalker',
			order: ['Agility', 'Mastery', 'Haste to ~700', 'Versatility', 'Critical Strike']
		},
		{
			label: 'Trickster (single target)',
			order: ['Agility', 'Mastery', 'Haste to ~700', 'Critical Strike', 'Versatility']
		},
		{
			label: 'Trickster (Mythic+)',
			order: ['Agility', 'Mastery', 'Haste to ~700', 'Versatility', 'Critical Strike']
		}
	],
	// Shaman
	262: same(
		['Farseer', 'Stormbringer'],
		['Mastery to 1,200', 'Haste = Critical Strike', 'Versatility', 'Intellect']
	),
	263: [
		{
			label: 'Stormbringer',
			order: ['Agility', 'Critical Strike = Mastery', 'Haste', 'Versatility']
		},
		{ label: 'Totemic', order: ['Agility', 'Mastery = Haste', 'Critical Strike', 'Versatility'] }
	],
	264: same(
		['Farseer', 'Totemic'],
		['Intellect', 'Critical Strike', 'Haste = Versatility', 'Mastery']
	),
	// Warlock
	265: same(
		['Hellcaller', 'Soul Harvester'],
		['Intellect', 'Haste', 'Critical Strike', 'Mastery', 'Versatility']
	),
	266: same(
		['Diabolist', 'Soul Harvester'],
		['Intellect', 'Haste = Critical Strike', 'Mastery', 'Versatility']
	),
	267: same(
		['Diabolist', 'Hellcaller'],
		['Intellect', 'Haste', 'Mastery = Critical Strike', 'Versatility']
	),
	// Warrior
	71: same(
		['Colossus', 'Slayer'],
		['Strength', 'Critical Strike', 'Haste', 'Mastery', 'Versatility']
	),
	72: same(
		['Mountain Thane', 'Slayer'],
		['Strength', 'Haste', 'Mastery', 'Critical Strike', 'Versatility']
	),
	73: same(['Protection'], ['Strength', 'Haste', 'Critical Strike', 'Versatility', 'Mastery'])
};

/** Rating at which each secondary stat starts losing value; every further step costs another 10%. */
export const DIMINISHING_RETURNS: Record<string, number> = {
	'Critical Strike': 1380,
	Haste: 1320,
	Mastery: 1380,
	Versatility: 1620
};

/** Each spec's mastery spell, so its description can be fetched from Blizzard. */
export const MASTERY_SPELLS: Record<number, number> = {
	250: 77513,
	251: 77514,
	252: 77515,
	577: 185164,
	581: 203747,
	1480: 1238855,
	102: 393014,
	103: 77493,
	104: 155783,
	105: 77495,
	1467: 362980,
	1468: 363510,
	1473: 406380,
	253: 76657,
	254: 193468,
	255: 263135,
	62: 190740,
	63: 12846,
	64: 1246752,
	268: 117906,
	270: 117907,
	269: 115636,
	65: 183997,
	66: 76671,
	70: 267316,
	256: 271534,
	257: 77485,
	258: 343690,
	259: 76803,
	260: 76806,
	261: 76808,
	262: 168534,
	263: 77223,
	264: 77226,
	265: 77215,
	266: 77219,
	267: 77220,
	71: 262111,
	72: 76856,
	73: 76857
};

/** Masteries Blizzard's spell API has no entry for. */
export const MASTERY_FALLBACKS: Record<number, { name: string; description: string }> = {
	262111: {
		name: 'Mastery: Deep Wounds',
		description:
			'Mortal Strike, Colossus Smash, Cleave and Bladestorm inflict Deep Wounds, dealing Bleed damage over 6 sec and increasing the damage the enemy takes from you.'
	}
};
