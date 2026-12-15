// Gross crew values after Title Update 1.73. Weekly bonuses follow the host.
// https://gtaside.com/tips/gta5/heists/
// https://gta.wiki/w/Scope_Out_Kortz_Center
type Amount = number | [number, number];
type Requirements = { players: string; setup: string };
type Target = [name: string, normal: Amount, hard: Amount, requirements?: Requirements];

export function formatTake(amount: Amount, multiplier = 1) {
	return (Array.isArray(amount) ? amount : [amount])
		.map(value => '$' + Math.round(value * multiplier).toLocaleString('en-US'))
		.join('–');
}

const fourPlayer = { players: '4', setup: '$25,000' };

type Heist = {
	name: string;
	note: string;
	elite?: string;
	eliteBonus: string;
	eliteGoals: string[];
	soloCooldown?: number;
	secondaryLoot?: string[][];
	multiplier: number;
	requirements?: Requirements;
	targets: Target[];
};

export const heists: Heist[] = [
	{
		name: 'Apartments',
		eliteBonus: '$50,000 Fleeca · $100,000 each other finale',
		eliteGoals: [
			'Fleeca · Under 5:20 · Keep vehicle damage below 6%.',
			'Prison Break · Under 4:40 (extraction) · Keep Rashkovsky’s damage at 1% or less.',
			'Humane Labs · Under 11:00 · Keep vehicle damage below 2%.',
			'Series A · Under 6:30 · Get 75 enemy kills as a team.',
			'Pacific Standard · Under 10:15 · Finish without calling in NOOSE.'
		],
		note: 'Each finale has its own weekly bonus.',
		multiplier: 1.5,
		targets: [
			// Apply the weekly multiplier before rounding to whole dollars.
			['The Fleeca Job', 201250, 201250 * 1.25, { players: '2', setup: '$11,500' }],
			['The Prison Break', 700000, 875000, fourPlayer],
			['The Humane Labs Raid', 945000, 1181250, fourPlayer],
			['Series A Funding', 707000, 883750, fourPlayer],
			['The Pacific Standard Job', 1500000, 1875000, fourPlayer]
		]
	},
	{
		name: 'Doomsday',
		eliteBonus: '$50,000 per act on Normal or Hard',
		eliteGoals: [
			'Act I · Under 5:30 · Get 78 enemy kills as a team.',
			'Act II · Under 15:00 · Keep Avenger damage below 5%.',
			'Act III · Under 30:00 · Land 150 headshots as a team and fail no hacks.'
		],
		requirements: { players: '2–4', setup: '$25,000 per act' },
		note: 'The weekly bonus applies separately to each act.',
		multiplier: 1.222,
		targets: [
			['Act I · The Data Breaches', 877500, 1096875],
			['Act II · The Bogdan Problem', 1282500, 1603125],
			['Act III · The Doomsday Scenario', 1620000, 2025000]
		]
	},
	{
		name: 'Diamond Casino',
		eliteBonus: '$50,000 Normal · $100,000 Hard',
		eliteGoals: [
			'Silent & Sneaky · Stay undetected and fail no hacks.',
			'The Big Con · Stay undetected.',
			'Aggressive · Land 80 headshots as a team.'
		],
		elite: '15:00',
		requirements: { players: '2–4', setup: '$25,000' },
		note: 'Potential vault take. Changing targets or approaches does not reset the weekly bonus.',
		multiplier: 1.86,
		targets: [
			['Cash', 1480500, 1628550],
			['Artwork', 1645000, 1809500],
			['Gold', 1809500, 1990450],
			['Diamonds (event only)', 2303000, 2533300]
		]
	},
	{
		name: 'Cayo Perico',
		eliteBonus: '$50,000 Normal · $100,000 Hard',
		eliteGoals: ['Fill every player’s loot bag.', 'Complete all hacks without a failure.'],
		elite: '15:00',
		soloCooldown: 144,
		secondaryLoot: [
			['Gold', '$295,500–$300,000', '66.7%', 'Compound storage requires two players'],
			['Cocaine', '$178,200–$182,250', '50%', 'Two stacks fill a bag'],
			['Weed', '$117,450–$121,500', '37.5%', 'Partial stacks allowed'],
			['Painting', '$141,750–$162,000', '50%', 'Take a whole painting'],
			['Cash', '$70,875–$74,925', '25%', 'Four stacks fill a bag']
		],
		requirements: { players: '1–4', setup: '$100,000' },
		note: 'No weekly bonus. The first playthrough as host has a one-time target, the Madrazo Files ($1,100,000 on Normal).',
		multiplier: 1,
		targets: [
			['Sinsimito Tequila', 400000, 440000],
			['Ruby Necklace', 560000, 616000],
			['Bearer Bonds', 616000, 677600],
			['Pink Diamond', 910000, 1001000],
			['Panther Statue (event only)', 1900000, 2090000]
		]
	},
	{
		name: 'Kortz Center',
		eliteBonus: '$50,000 Normal · $100,000 Hard',
		eliteGoals: [
			'Keep loot losses below $15,000.',
			'Finish with shooting accuracy above 90%.',
			'Collect every item on the Buyer’s Request list.'
		],
		elite: '17:00',
		soloCooldown: 144,
		requirements: { players: '1–4', setup: '$100,000' },
		note: 'The first setup each week is free. The first painting sold that week pays 4×. La Dernière Débauche only appears on the first playthrough ($1,925,000 on Normal).',
		multiplier: 4,
		targets: [
			['Standard paintings', [304500, 317000], [334950, 348700]],
			['The Outcome of Endeavour (Fine Art Collector Tier 3 required)', 365000, 401500]
		]
	}
];
