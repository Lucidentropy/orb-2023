// Turns the character statistics endpoint into the rows the character panel shows.
import type { WowRatingStat, WowStatistics } from '$lib/types/wow';

export interface WowSecondaryStat {
	label: string;
	/** Total percentage, base included. */
	percent: number;
	/** The part that comes from gear, used to weigh the stats against each other. */
	bonus: number;
}

const whole = (n: number | undefined) => (n == null ? null : Math.round(n).toLocaleString());
const pct = (n: number | undefined) => (n == null ? null : `${n.toFixed(2)}%`);

/** Crit and haste are reported per attack type; the best one is what the character plays with. */
function best(...stats: (WowRatingStat | undefined)[]) {
	return stats.reduce<WowRatingStat | undefined>(
		(top, s) => ((s?.value ?? -1) > (top?.value ?? -1) ? s : top),
		undefined
	);
}

export function characterSheet(s: WowStatistics | null | undefined) {
	if (!s) return null;

	const primary = (
		[
			['Strength', s.strength],
			['Agility', s.agility],
			['Intellect', s.intellect]
		] as const
	).reduce((top, stat) => ((stat[1]?.effective ?? 0) > (top[1]?.effective ?? 0) ? stat : top));

	const attributes = [
		{ label: primary[0], value: whole(primary[1]?.effective) },
		{ label: 'Stamina', value: whole(s.stamina?.effective) },
		{ label: 'Health', value: whole(s.health) },
		{ label: 'Armor', value: whole(s.armor?.effective) },
		{ label: s.power_type?.name ?? 'Power', value: whole(s.power) }
	].filter((row): row is { label: string; value: string } => row.value !== null);

	const crit = best(s.melee_crit, s.ranged_crit, s.spell_crit);
	const haste = best(s.melee_haste, s.ranged_haste, s.spell_haste);
	const secondary = [
		{ label: 'Critical Strike', percent: crit?.value, bonus: crit?.rating_bonus },
		{ label: 'Haste', percent: haste?.value, bonus: haste?.rating_bonus },
		{ label: 'Mastery', percent: s.mastery?.value, bonus: s.mastery?.rating_bonus },
		{
			label: 'Versatility',
			percent: s.versatility_damage_done_bonus,
			bonus: s.versatility_damage_done_bonus
		}
	].filter((row): row is WowSecondaryStat => row.percent != null);

	const tertiary = [
		{ label: 'Leech', value: pct(s.lifesteal?.value ?? s.lifesteal?.rating_bonus) },
		{ label: 'Avoidance', value: pct(s.avoidance?.rating_bonus) },
		{ label: 'Speed', value: pct(s.speed?.rating_bonus) }
	].filter((row): row is { label: string; value: string } => row.value !== null);

	return { attributes, secondary, tertiary };
}
