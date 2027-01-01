import type { CodexEntry } from './codexTypes';
import { DAMAGE_TYPES, damageRate, WEAPONS } from './weapons';

export interface CodexFact {
	label: string;
	value: string;
	/** The color of the value, if it has one of its own. */
	tone?: string;
}

/** The facts at the top of a page, large, by the section it's in. The rest go in groups. */
const KEYS: Record<string, string[]> = {
	outfitting: ['Price', 'Weight', 'Smallest ship', 'Fits'],
	ammunition: ['Price', 'Fired by'],
	sizes: ['Length'],
	makers: ['Run from', 'Drive color'],
	systems: ['Region', 'Run by', 'Traffic', 'Asteroids'],
	regions: ['Kind', 'Run by'],
	places: ['Kind', 'System', 'Landing', 'Fuel'],
	factions: ['Kind', 'Run from', 'Runs'],
	pilots: ['Ship', 'Flies for', 'Class', 'Tier', 'Behavior'],
	crew: ['Role'],
	goods: ['Usual price', 'Kind of cargo']
};
const WEAPON_KEYS = ['Range', 'Reload', 'Price'];
const TOOL_KEYS = ['What it does', ...WEAPON_KEYS, 'Weight'];

const GROUPS: { title: string; labels: string[] }[] = [
	{
		title: 'Fitting it',
		labels: ['Smallest ship', 'Weight', 'Fits', 'Only on', 'Classes', 'Not on', 'Ammunition']
	},
	{ title: 'Buying it', labels: ['Price', 'Illegal with'] },
	{ title: 'Where to find them', labels: ['In space', 'Stays', 'In a bar'] },
	{
		title: 'What they say',
		labels: [
			'When you come near',
			'When they leave',
			'Before a card game',
			'When they win',
			'When they lose'
		]
	},
	{ title: 'Who they are', labels: ['Wears', 'Their side', 'Against them', 'Counts toward'] },
	{ title: 'This page', labels: ['Rarity', 'Reference', 'Added', 'Modified'] }
];

/** What a weapon does to a ship, in place of the facts that say the same in one line. */
function damageKeys({ weapon, line }: CodexEntry): CodexFact[] {
	if (!weapon || !line?.tone) return [];
	const own = WEAPONS[weapon];
	const rate = damageRate(own);
	const each = own.pellets || own.salvo ? ', each' : '';
	return [
		{ label: 'Damage type', value: DAMAGE_TYPES[own.type].name, tone: line.tone },
		{ label: `Shield / hull damage${each}`, value: `${own.damage.shield} / ${own.damage.hull}` },
		{ label: 'A second', value: `${rate.shield.toFixed(0)} / ${rate.hull.toFixed(0)}` }
	];
}

/** Sorts the facts of a page into a few large ones and the rest under headings. */
export function layFacts(section: string, entry: CodexEntry) {
	const { facts, weapon, line, edit, values } = entry;
	const damage = damageKeys(entry);
	const isOutfit = edit === 'outfit';
	const mass = isOutfit && values?.mass;
	const all: CodexFact[] = [
		...(weapon && !damage.length && line ? [{ label: 'What it does', value: line.text }] : []),
		...facts.map(([label, value]) => ({ label, value })),
		...(mass ? [{ label: 'Weight', value: `${mass} t` }] : [])
	].filter(({ label }) => !damage.length || !['Damage', 'Damage type'].includes(label));
	const wanted = damage.length ? WEAPON_KEYS : weapon ? TOOL_KEYS : (KEYS[section] ?? []);
	const keys = [
		...damage,
		...wanted.flatMap((label) => all.find((fact) => fact.label === label) ?? [])
	];
	const rest = all.filter((fact) => !keys.includes(fact));
	const named = new Set(GROUPS.flatMap(({ labels }) => labels));
	const groups = [
		{
			title:
				damage.length || section === 'pilots' ? 'In a fight' : isOutfit ? 'Using it' : 'Details',
			facts: rest.filter(({ label }) => !named.has(label))
		},
		...GROUPS.map(({ title, labels }) => ({
			title,
			facts: labels.flatMap((label) => rest.filter((fact) => fact.label === label))
		}))
	].filter(({ facts }) => facts.length);
	return { keys, groups };
}
