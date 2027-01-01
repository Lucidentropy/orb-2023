import { AILMENTS, OTHER_EFFECTS, type EffectNow } from '$lib/data/orbitalVelocity/ailments';
import { classBuffs } from '$lib/data/orbitalVelocity/classBuffs';
import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
import { scoopRate } from '$lib/data/orbitalVelocity/stars';
import type { Toughness } from '$lib/orbitalVelocity/combat';
import { heatEffects, heatShare } from '$lib/orbitalVelocity/heat';
import type { AilmentKind, FactionId, ShipClassId } from '$lib/types/orbitalVelocity';

/** Sunshine that's worth an icon. */
const LEAST_SUNSHINE = 0.03;

interface Circumstances {
	shipClass: ShipClassId;
	ship: Pick<Toughness, 'ailments' | 'burning' | 'heat'>;
	/** How much light reaches a fuel scoop, or 0 without one. */
	sunshine: number;
	/** Factions that leave the pilot alone for a while, with the seconds left. */
	truces: [FactionId, number][];
	/** The share of extra damage a commander deals. */
	hardened?: number;
}

/** Lists what's affecting the own ship, its class's bonuses first, and remembers how long each thing had when it set in. */
export class ActiveEffects {
	private full = new Map<string, number>();

	now({ shipClass, ship, sunshine, truces, hardened = 0 }: Circumstances): EffectNow[] {
		const effects: EffectNow[] = classBuffs(shipClass).map((effect) =>
			effect.id === 'class:battle-hardened'
				? { ...effect, note: `+${Math.round(hardened * 100)}%` }
				: effect
		);
		const timed = (left: number) => (left > 0 ? left : null);
		for (const kind of Object.keys(ship.ailments) as AilmentKind[]) {
			const { left, level } = ship.ailments[kind]!;
			effects.push({
				id: kind,
				...AILMENTS[kind],
				good: false,
				left: timed(left),
				full: 0,
				note: `${kind === 'slow' ? '−' : ''}${Math.round(level * 100)}%`
			});
		}
		if (ship.burning.left > 0)
			effects.push({
				id: 'burning',
				...OTHER_EFFECTS.burning,
				good: false,
				left: ship.burning.left,
				full: 0
			});
		if (heatEffects(ship.heat).hot)
			effects.push({
				id: 'heat',
				...OTHER_EFFECTS[ship.heat.over ? 'overheated' : 'hot'],
				good: false,
				left: null,
				full: 0,
				note: `${Math.round(heatShare(ship.heat) * 100)}%`
			});
		if (sunshine > LEAST_SUNSHINE) {
			const times = scoopRate(sunshine).toFixed(1);
			effects.push({
				id: 'sunshine',
				...OTHER_EFFECTS.sunshine,
				about: `Your fuel scoop fills ${times} times as fast here as far from a star.`,
				good: true,
				left: null,
				full: 0,
				note: `${times}×`
			});
		}
		for (const [faction, left] of truces) {
			const { name } = FACTIONS[faction];
			effects.push({
				id: `truce:${faction}`,
				...OTHER_EFFECTS.truce,
				about: `It’s with ${name}. Their ships won’t start a fight with you until it runs out.`,
				good: true,
				left,
				full: 0
			});
		}
		const ids = new Set(effects.map(({ id }) => id));
		for (const id of this.full.keys()) if (!ids.has(id)) this.full.delete(id);
		return effects.map((effect) => {
			const full = Math.max(this.full.get(effect.id) ?? 0, effect.left ?? 0);
			this.full.set(effect.id, full);
			return { ...effect, full };
		});
	}
}
