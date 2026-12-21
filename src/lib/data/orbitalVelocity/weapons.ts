import type { ParticleStyle, Weapon, WeaponId } from '$lib/types/orbitalVelocity';

export const WEAPONS: Record<WeaponId, Weapon> = {
	laser: {
		id: 'laser',
		guidance: 'bolt',
		look: 'gun',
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
		guidance: 'bolt',
		look: 'turret',
		flash: 3,
		reload: 0.42,
		life: 0.7,
		speed: 1050,
		damage: { shield: 5, hull: 5 },
		spread: 0.03,
		impact: 40,
		color: [0.2, 1, 0.25],
		length: 18,
		width: 2
	},
	'particle-beam': {
		id: 'particle-beam',
		guidance: 'beam',
		look: 'emitter',
		reload: 0.1,
		life: 0.09,
		speed: 6000,
		damage: { shield: 2, hull: 3 },
		spread: 0,
		impact: 12,
		color: [0.3, 0.55, 1],
		length: 0,
		width: 2.4,
		flash: 1.5
	},
	rocket: {
		id: 'rocket',
		guidance: 'rocket',
		look: 'pod',
		reload: 0.8,
		life: 2.2,
		speed: 1000,
		acceleration: 600,
		damage: { shield: 14, hull: 22 },
		spread: 0.02,
		impact: 160,
		color: [1, 0.45, 0.08],
		length: 12,
		width: 4,
		blast: 30
	},
	missile: {
		id: 'missile',
		guidance: 'missile',
		look: 'launcher',
		reload: 1.6,
		life: 3.5,
		speed: 750,
		acceleration: 450,
		homing: 3.2,
		damage: { shield: 22, hull: 34 },
		spread: 0.05,
		impact: 220,
		color: [1, 0.85, 0.5],
		length: 14,
		width: 3.5,
		blast: 45
	},
	bomb: {
		id: 'bomb',
		guidance: 'bomb',
		look: 'rack',
		reload: 1.2,
		life: 8,
		speed: 0,
		damage: { shield: 30, hull: 60 },
		spread: 0,
		impact: 400,
		color: [1, 0.25, 0.6],
		length: 6,
		width: 6,
		blast: 110
	}
};

/** How far a shot gets from the ship that fired it, in pixels. */
export function rangeOf({ life, speed, acceleration = 0, guidance, blast = 0 }: Weapon): number {
	if (guidance === 'bomb') return blast;
	const most = acceleration ? Math.min(life, speed / acceleration) : 0;
	return acceleration ? (acceleration * most ** 2) / 2 + speed * (life - most) : life * speed;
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
