import type {
	ParticleStyle,
	TrailStyle,
	Weapon,
	WeaponId,
	WeaponSmoke
} from '$lib/types/orbitalVelocity';
import { applyWeaponTuning } from './weaponTuning';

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
		length: 36,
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
		length: 30,
		width: 2,
		turret: { turn: 7, aim: 0.12 }
	},
	'point-defense': {
		id: 'point-defense',
		guidance: 'bolt',
		look: 'mini',
		reload: 0.09,
		life: 0.36,
		speed: 1500,
		damage: { shield: 1, hull: 2 },
		spread: 0.04,
		impact: 8,
		color: [1, 0.8, 0.35],
		length: 13,
		width: 1.3,
		turret: { turn: 12, gain: 90, aim: 0.16, prefers: 'small' }
	},
	'naval-gun': {
		id: 'naval-gun',
		guidance: 'bolt',
		look: 'battery',
		flash: 2.5,
		reload: 2.6,
		recoil: 1.1,
		life: 2.1,
		speed: 900,
		damage: { shield: 110, hull: 150 },
		spread: 0.008,
		impact: 1500,
		color: [1, 0.5, 0.16],
		length: 46,
		width: 6,
		blast: 45,
		turret: { turn: 0.35, gain: 0.5, aim: 0.03, prefers: 'large' }
	},
	'particle-beam': {
		id: 'particle-beam',
		guidance: 'beam',
		look: 'emitter',
		reload: 0.1,
		life: 0.13,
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
		blast: 30,
		smoke: { life: 0.7, width: 1.6, endWidth: 6, density: 0.65, color: [0.2, 0.18, 0.17] }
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
		blast: 45,
		seeker: { rocks: true, ships: true, smallest: 12, view: 1.6 },
		smoke: { life: 1.6, width: 1.8, endWidth: 9, density: 0.85, color: [0.24, 0.24, 0.26] }
	},
	'dart-missile': {
		id: 'dart-missile',
		guidance: 'missile',
		look: 'pod',
		reload: 0.45,
		life: 1.3,
		speed: 1900,
		acceleration: 2600,
		homing: 0.6,
		damage: { shield: 7, hull: 9 },
		spread: 0.11,
		impact: 90,
		color: [0.45, 0.8, 1],
		length: 11,
		width: 2.2,
		blast: 16,
		seeker: { rocks: true, ships: true, smallest: 12, view: 0.6 },
		smoke: { life: 0.45, width: 1, endWidth: 3.5, density: 0.6, color: [0.2, 0.24, 0.3] }
	},
	torpedo: {
		id: 'torpedo',
		guidance: 'torpedo',
		look: 'tube',
		reload: 5,
		life: 11,
		speed: 300,
		acceleration: 110,
		homing: 0.45,
		damage: { shield: 190, hull: 260 },
		spread: 0,
		impact: 2600,
		color: [1, 0.5, 0.2],
		length: 30,
		width: 9,
		blast: 150,
		seeker: { rocks: true, ships: true, smallest: 90, view: 1.2 },
		smoke: { life: 4.5, width: 4, endWidth: 20, density: 0.85, color: [0.2, 0.18, 0.17] }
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

applyWeaponTuning(WEAPONS);

export const smokeTrail = ({ life, width, endWidth, density }: WeaponSmoke): TrailStyle => ({
	life,
	width: [width, endWidth],
	falloff: 1.3,
	brightness: density,
	heat: 0,
	opacity: 0.9
});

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
