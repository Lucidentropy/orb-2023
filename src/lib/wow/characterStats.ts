// Turns the character statistics endpoint into the rows the character panel shows.
import { DIMINISHING_RETURNS } from '$lib/data/wow/statPriorities';
import { SPEC_ROLE, wowQualityColor } from '$lib/wow/format';
import type { WowRatingStat, WowSpecMastery, WowStatistics } from '$lib/types/wow';

/** What hovering a stat shows, worded as the in-game character sheet words it. */
export interface WowStatTip {
	title: string;
	value: string | null;
	text: string | null;
	/** Shown apart from the in-game wording, as a note of the site's own. */
	note?: string | null;
}

export interface WowSecondaryStat {
	label: string;
	/** Total percentage, base included. */
	percent: number;
	/** The part that comes from gear, used to weigh the stats against each other. */
	bonus: number;
	rating: number;
	/** Past the rating where the stat starts losing value. */
	capped: boolean;
	/** Item quality colour for how much rating this is, measured against diminishing returns. */
	color: string;
	tip: WowStatTip;
}

/** Health or a power pool, drawn as a full unit frame bar. */
export interface WowResourceBar {
	label: string;
	value: number;
	color: string;
	tip: string | null;
}

export interface WowStatRow {
	label: string;
	value: string;
	tip: WowStatTip;
}

const MAX_LEVEL = 90;
// Blizzard's armor constant for a max level target: reduction = armor / (armor + constant).
const ARMOR_CONSTANT = 3430;
const ARMOR_CAP = 85;
export const OVER_LIMIT = '#ff4500';
const HUNTER = 3;
// Warriors and paladins, the classes that tank with a shield; other tanks show Block as N/A.
const SHIELD_CLASSES = [1, 2];
// The game's ATTACK_POWER_MAGIC_NUMBER: this much attack power adds 1 weapon damage per second.
const ATTACK_POWER_PER_DPS = 3.5;

const whole = (n: number | undefined) => (n == null ? null : Math.round(n).toLocaleString());
const pct = (n: number | undefined) => (n == null ? null : `${n.toFixed(2)}%`);

/** What the main stat adds, as older in-game sheets worded it, with the character's own numbers. */
function primaryText(stat: string, s: WowStatistics) {
	const ap = s.attack_power ?? 0;
	const sp = s.spell_power ?? 0;
	if (stat === 'Intellect') {
		return sp ? `Increases Spell Power by ${whole(sp)}.` : 'Increases the magnitude of your spells';
	}
	if (!ap) return 'Increases the magnitude of your attacks and abilities';
	// Some specs, such as Retribution, turn attack power into spell power too.
	return sp > (s.intellect?.effective ?? 0) + 1
		? `Increases Attack Power by ${whole(ap)} and Spell Power by ${whole(sp)}.`
		: `Increases Attack Power by ${whole(ap)}.`;
}

// Blizzard's power names, mapped to the in-game sheet's description of each.
const POWER_TIP: Record<string, string> = {
	Mana: 'Maximum mana.  Mana is used to cast spells.',
	Rage: 'Maximum rage.  Rage is consumed when using abilities and is restored by attacking enemies or being damaged in combat.',
	Energy:
		'Maximum energy.  Energy is consumed when using abilities and is restored automatically over time.',
	Focus:
		'Maximum focus.  Focus is consumed when using abilities and is restored automatically over time.',
	'Runic Power': 'Maximum Runic Power.',
	'Astral Power': 'Maximum Astral Power.'
};

// The in-game unit frame colour for each power, from the game's PowerBarColor table.
const POWER_COLORS: Record<string, string> = {
	Mana: '#3f7bff',
	Rage: '#e52626',
	Energy: '#e8d43a',
	Focus: '#ff8040',
	'Runic Power': '#00d1ff',
	'Astral Power': '#4d85e6',
	Insanity: '#7a1fd6',
	Maelstrom: '#0080ff',
	Fury: '#c942fd',
	Pain: '#ff9c00'
};

// By class id; every other class gets the general wording.
const HASTE_TIP: Record<number, string> = {
	3: 'Increases attack speed and focus regeneration.',
	4: 'Increases attack speed and energy regeneration.',
	6: 'Increases attack speed and rune regeneration.',
	10: 'Increases attack speed, spell casting speed and energy regeneration.',
	11: 'Increases attack speed, spell casting speed and energy regeneration.'
};

const ratingLine = (label: string, rating: number | undefined, bonus: number | undefined) =>
	`${label}: ${Math.round(rating ?? 0).toLocaleString()} [+${(bonus ?? 0).toFixed(2)}%]`;

/** Crit and haste are reported per attack type; the best one is what the character plays with. */
function best(...stats: (WowRatingStat | undefined)[]) {
	return stats.reduce<WowRatingStat | undefined>(
		(top, s) => ((s?.value ?? -1) > (top?.value ?? -1) ? s : top),
		undefined
	);
}

/** Rarer colours as the rating closes in on the point where it starts losing value. */
function ratingColor(share: number) {
	if (share > 1) return OVER_LIMIT;
	if (share >= 0.95) return wowQualityColor('LEGENDARY');
	if (share >= 0.75) return wowQualityColor('EPIC');
	if (share >= 0.5) return wowQualityColor('RARE');
	if (share >= 0.25) return wowQualityColor('UNCOMMON');
	return wowQualityColor('COMMON');
}

function armorText(armor: number | undefined, level: number | undefined) {
	if (armor == null || level !== MAX_LEVEL) return 'Reduces physical damage taken.';
	const reduction = Math.min(ARMOR_CAP, (armor / (armor + ARMOR_CONSTANT)) * 100);
	return `Physical Damage Reduction: ${reduction.toFixed(2)}%\n(Against an evenly matched enemy)`;
}

export function characterSheet(
	s: WowStatistics | null | undefined,
	{
		classId,
		specName,
		level,
		mastery
	}: {
		classId?: number;
		specName?: string | null;
		level?: number;
		mastery?: WowSpecMastery | null;
	} = {}
) {
	if (!s) return null;

	const primary = (
		[
			['Strength', s.strength],
			['Agility', s.agility],
			['Intellect', s.intellect]
		] as const
	).reduce((top, stat) => ((stat[1]?.effective ?? 0) > (top[1]?.effective ?? 0) ? stat : top));

	const row = (label: string, value: string | null, text: string | null): WowStatRow | null =>
		value === null ? null : { label, value, tip: { title: label, value, text } };

	const ap = s.attack_power ?? 0;
	const sp = s.spell_power ?? 0;
	const usesAp = primary[0] !== 'Intellect' && ap > 0;
	// Some specs, such as Retribution, turn attack power into spell power too.
	const usesSp = primary[0] === 'Intellect' || sp > (s.intellect?.effective ?? 0) + 1;
	const weapon = classId === HUNTER && specName !== 'Survival' ? 'ranged' : 'melee';
	const apText = `Increases damage with ${weapon} weapons by ${whole(ap / ATTACK_POWER_PER_DPS)} damage per second.${usesSp ? `\nIncreases Spell Power by ${whole(sp)}.` : ''}`;

	const power = s.power_type?.name ?? 'Power';
	const attributes = [
		row(primary[0], whole(primary[1]?.effective), primaryText(primary[0], s)),
		usesAp ? row('Attack Power', whole(ap), apText) : null,
		usesSp && sp ? row('Spell Power', whole(sp), 'Increases the damage and healing of spells.') : null,
		row(
			'Stamina',
			whole(s.stamina?.effective),
			s.health ? `Increases Health by ${whole(s.health)}` : null
		)
	].filter((r): r is WowStatRow => r !== null);

	const armor = row('Armor', whole(s.armor?.effective), armorText(s.armor?.effective, level));

	const bars: (WowResourceBar | null)[] = [
		s.health
			? {
					label: 'Health',
					value: s.health,
					color: '#1fbf3a',
					tip: 'Maximum health.  If your health reaches zero, you will die.'
				}
			: null,
		s.power
			? {
					label: power,
					value: s.power,
					color: POWER_COLORS[power] ?? '#3f7bff',
					tip: POWER_TIP[power] ?? null
				}
			: null
	];

	const crit = best(s.melee_crit, s.ranged_crit, s.spell_crit);
	const haste = best(s.melee_haste, s.ranged_haste, s.spell_haste);
	const vers = s.versatility_damage_done_bonus;
	const versTaken = s.versatility_damage_taken_bonus ?? 0;

	const secondary = [
		{
			label: 'Critical Strike',
			percent: crit?.value,
			bonus: crit?.rating_bonus,
			rating: crit?.rating_normalized,
			text: `Chance for extra effectiveness on attacks and heals.\n\n${ratingLine('Critical Strike Rating', crit?.rating_normalized, crit?.rating_bonus)}`
		},
		{
			label: 'Haste',
			percent: haste?.value,
			bonus: haste?.rating_bonus,
			rating: haste?.rating_normalized,
			text: `${(classId && HASTE_TIP[classId]) || 'Increases attack speed and spell casting speed.'}\n\n${ratingLine('Haste Rating', haste?.rating_normalized, haste?.rating_bonus)}`
		},
		{
			label: 'Mastery',
			percent: s.mastery?.value,
			bonus: s.mastery?.rating_bonus,
			rating: s.mastery?.rating_normalized,
			title: mastery ? `Mastery: ${mastery.name}` : undefined,
			text: [
				mastery?.description,
				ratingLine('Mastery Rating', s.mastery?.rating_normalized, s.mastery?.rating_bonus)
			]
				.filter(Boolean)
				.join('\n\n')
		},
		{
			label: 'Versatility',
			percent: vers,
			bonus: vers,
			rating: s.versatility,
			text: `Increases damage and healing done by ${(vers ?? 0).toFixed(2)}% and decreases damage taken by ${versTaken.toFixed(2)}%.\n\nVersatility Rating: ${Math.round(s.versatility ?? 0).toLocaleString()} [${(vers ?? 0).toFixed(2)}%/${versTaken.toFixed(2)}%]`
		}
	]
		.filter((r) => r.percent != null)
		.map((r): WowSecondaryStat => {
			const rating = r.rating ?? 0;
			const share = rating / (DIMINISHING_RETURNS[r.label] ?? Infinity);
			return {
				label: r.label,
				percent: r.percent!,
				bonus: r.bonus ?? 0,
				rating,
				capped: share > 1,
				color: ratingColor(share),
				tip: {
					title: r.title ?? r.label,
					value: `${r.percent!.toFixed(2)}%`,
					text: r.text,
					note: share > 1 ? 'This character is beyond the diminishing returns limit.' : null
				}
			};
		});

	const tertiaryRow = (
		label: string,
		stat: WowRatingStat | undefined,
		value: number | undefined,
		text: string
	): WowStatRow | null => {
		const shown = pct(value);
		if (shown === null) return null;
		return {
			label,
			value: shown,
			tip: {
				title: label,
				value: shown,
				text: `${text}\n\n${ratingLine(label, stat?.rating_normalized, stat?.rating_bonus)}`
			}
		};
	};

	const tertiary = [
		tertiaryRow(
			'Leech',
			s.lifesteal,
			s.lifesteal?.value ?? s.lifesteal?.rating_bonus,
			'Returns a portion of your damage and healing as healing to you.'
		),
		tertiaryRow(
			'Avoidance',
			s.avoidance,
			s.avoidance?.rating_bonus,
			'Reduces damage taken from area of effect attacks.'
		),
		tertiaryRow('Speed', s.speed, s.speed?.rating_bonus, 'Increases movement speed.')
	].filter((r): r is WowStatRow => r !== null);

	const avoidRow = (label: string, stat: WowRatingStat | undefined, text: string): WowStatRow | null =>
		stat?.value == null
			? null
			: { label, value: `${stat.value.toFixed(2)}%`, tip: { title: label, value: `${stat.value.toFixed(2)}%`, text } };

	const shieldTank = SPEC_ROLE[specName ?? ''] === 'Tank' && SHIELD_CLASSES.includes(classId ?? 0);
	const takenText = `Decreases damage taken by ${versTaken.toFixed(2)}%.\n\nVersatility Rating: ${Math.round(s.versatility ?? 0).toLocaleString()} [${(vers ?? 0).toFixed(2)}%/${versTaken.toFixed(2)}%]`;

	// The defensive view's corners, read clockwise from the top left like the offensive one.
	const defense = [
		avoidRow(
			'Dodge',
			s.dodge,
			`Dodge of ${whole(s.dodge?.rating_normalized)} adds ${(s.dodge?.rating_bonus ?? 0).toFixed(2)}% Dodge\n(Before diminishing returns)`
		),
		avoidRow(
			'Parry',
			s.parry,
			`Parry of ${whole(s.parry?.rating_normalized)} adds ${(s.parry?.rating_bonus ?? 0).toFixed(2)}% Parry\n(Before diminishing returns)`
		),
		{
			label: 'Versatility',
			value: `${versTaken.toFixed(2)}%`,
			tip: { title: 'Versatility', value: `${versTaken.toFixed(2)}%`, text: takenText }
		},
		shieldTank
			? avoidRow('Block', s.block, 'Chance to block an attack with your shield.')
			: {
					label: 'Block',
					value: 'N/A',
					tip: { title: 'Block', value: 'N/A', text: 'Only shield tanks can block.' }
				}
	].filter((r): r is WowStatRow => r !== null);

	return {
		attributes,
		armor,
		bars: bars.filter((b): b is WowResourceBar => b !== null),
		secondary,
		defense,
		tertiary
	};
}
