import type { ParticleStyle, Weapon, WeaponId } from '$lib/types/orbitalVelocity';

export const WEAPONS: Record<WeaponId, Weapon> = {
	laser: {
		id: 'laser',
		reload: 0.24,
		life: 0.75,
		speed: 1150,
		damage: { shield: 5, hull: 6 },
		spread: 0.012,
		impact: 50,
		color: [1, 0.12, 0.06],
		length: 24,
		width: 2.2
	},
	'laser-turret': {
		id: 'laser-turret',
		reload: 0.42,
		life: 0.7,
		speed: 1050,
		damage: { shield: 5, hull: 5 },
		spread: 0.03,
		impact: 40,
		color: [0.2, 1, 0.25],
		length: 18,
		width: 2
	}
};

/** How far a shot gets from the ship that fired it, in pixels. */
export function rangeOf({ life, speed }: Weapon): number {
	return life * speed;
}

/** Thrown up where a shot lands. */
export const SHOT_SPARKS: ParticleStyle = {
	life: [0.12, 0.45],
	speed: [0.2, 1],
	spread: 1.1,
	size: [1.5, 0.4],
	drag: 2,
	brightness: 1.4,
	heat: 0.6,
	opacity: 0
};
