import { BLAST_SMOKE, IMPACTS } from '$lib/data/orbitalVelocity/weaponEffects';
import type { LinearColor } from '$lib/types/orbitalVelocity';
import type { Effects } from './effects/effects';
import type { ShotHit } from './shots';

/**
 * Throws up what a hit knocks loose, which depends on the kind of damage and on whether it landed
 * on a shield, a bare hull or a rock. Blasts make their own fire, so their hits add little.
 */
export function showImpact(effects: Effects, hit: ShotHit, on: 'shield' | 'hull' | 'rock'): void {
	const { x, y, weapon, angle, share } = hit;
	const { shield, hull, count, speed, tint } = IMPACTS[weapon.type];
	const color = tint
		? (weapon.color.map((part, i) => (part + tint[i]) / 2) as LinearColor)
		: weapon.color;
	// Bigger weapons throw more, though not in step with their damage.
	const weight = Math.min(4, 0.6 + Math.sqrt(weapon.damage.hull + weapon.damage.shield) / 5);
	const amount = (weapon.blast ? 0.3 : 1) * Math.max(0.3, share) * weight;
	effects.burst(on === 'shield' ? shield : hull, {
		x,
		y,
		// Off a shield it scatters back the way it came. A hull throws it wider.
		heading: angle + Math.PI,
		color,
		count: count * amount,
		speed: speed * (on === 'shield' ? 0.8 : 1) * (0.8 + weight / 4),
		size: 0.8 + weight / 4
	});
	if (on === 'hull' && (weapon.type === 'kinetic' || weapon.type === 'explosive'))
		effects.burst(BLAST_SMOKE, {
			x,
			y,
			heading: angle + Math.PI,
			color: [0.22, 0.21, 0.2],
			count: 2 * amount,
			speed: 40,
			size: 0.4 + weight / 5
		});
}
