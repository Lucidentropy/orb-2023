import { FOREVER_SPECS, WOW_CLASSES, wowRaceNames } from '$lib/data/wow/classes';
import { wowRankIcons, wowRankNames } from '$lib/data/wow/ranks';
import { characterPath } from '$lib/wow/characters';
import type { WowCharacter, WowFaction, WowRealm } from '$lib/types/wow';

const specs = [...Object.values(WOW_CLASSES).flatMap((c) => c.specs), ...FOREVER_SPECS];

export const SPEC_ROLE = Object.fromEntries(specs.map((s) => [s.name, s.role]));
const wowSpecAbbrev = Object.fromEntries(specs.map((s) => [s.name, s.abbrev]));

export function wowClassColor(id?: number) {
	return (id && WOW_CLASSES[id]?.color) || '#888888';
}

export function wowClassName(id?: number) {
	return id ? WOW_CLASSES[id]?.name || `Class ${id}` : 'Unknown Class';
}

export function wowRaceName(id?: number) {
	return id ? wowRaceNames[id] || `Race ${id}` : 'Unknown Race';
}

export function wowSpecName(name?: string | null, abbreviated = false): string | null {
	if (!name) return null;
	return abbreviated ? (wowSpecAbbrev[name] ?? name) : name;
}

export function wowRankName(rank?: number, names = wowRankNames) {
	return typeof rank === 'number' ? names[rank] || `Rank ${rank}` : 'Unknown';
}

export function wowRankIcon(rank?: number, size = 30, icons = wowRankIcons): string {
	const paths = rank != null ? icons[rank] : null;
	if (!paths) return '';
	return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" style="display:inline-block;vertical-align:-0.2em;filter:drop-shadow(0 1px 1px rgba(0,0,0,0.8));" xmlns="http://www.w3.org/2000/svg">${paths}</svg>`;
}

export function factionName(faction: WowFaction | null | undefined) {
	if (!faction) return 'Unknown';
	return faction.name || faction.type || 'Unknown';
}

export function realmName(
	realm: WowRealm | null | undefined,
	wowData?: { meta?: { realm?: string } }
) {
	if (!realm) return wowData?.meta?.realm || 'Unknown';
	return realm.name || wowData?.meta?.realm || 'Unknown';
}

/** "Nov 2004" from a guild's created_timestamp. */
export function foundedDate(timestamp?: number): string {
	if (!timestamp) return '';
	return new Date(timestamp).toLocaleDateString('en-US', {
		month: 'short',
		year: 'numeric',
		timeZone: 'America/Los_Angeles'
	});
}

export function wowCharUrl(character: WowCharacter): string | null {
	const realm = character?.realm?.slug;
	const name = character?.name;
	if (!realm || !name) return null;
	return characterPath(realm, name);
}

export function wowCharLink(character: WowCharacter): string {
	const url = wowCharUrl(character);
	const name = character?.name ?? String(character ?? 'Unknown');
	const color = wowClassColor(character?.playable_class?.id ?? undefined);
	if (!url) return name;
	return `<a href="${url}" style="color:${color};text-decoration:none;">${name}</a>`;
}

/** An item quality color for a Mythic+ key level, climbing from uncommon at +2 to legendary at +12. */
export function wowKeyColor(level: number): string {
	if (level >= 12) return wowQualityColor('LEGENDARY');
	if (level >= 8) return wowQualityColor('EPIC');
	if (level >= 5) return wowQualityColor('RARE');
	return wowQualityColor('UNCOMMON');
}

export function wowQualityColor(quality?: string): string {
	switch (quality) {
		case 'POOR':
			return '#9d9d9d';
		case 'COMMON':
			return '#ffffff';
		case 'UNCOMMON':
			return '#1eff00';
		case 'RARE':
			return '#0070dd';
		case 'EPIC':
			return '#a335ee';
		case 'LEGENDARY':
			return '#ff8000';
		case 'ARTIFACT':
			return '#e6cc80';
		case 'HEIRLOOM':
			return '#00ccff';
		default:
			return '#9d9d9d';
	}
}
