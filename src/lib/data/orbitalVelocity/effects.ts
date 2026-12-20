import type { ParticleStyle, ShipExhaust, TrailStyle } from '$lib/types/orbitalVelocity';

export function exhaustTrail(exhaust: ShipExhaust): TrailStyle {
	const { life, width, endWidth, falloff, brightness, heat } = exhaust;
	return { life, width: [width, endWidth], falloff, brightness, heat, opacity: 0.7 };
}

/** The short flame of a retro thruster. */
export const RETRO_TRAIL: TrailStyle = {
	life: 0.2,
	width: [0.9, 0.35],
	falloff: 1.3,
	brightness: 1.3,
	heat: 0.7,
	opacity: 0.4
};

/** Thrown up by a rock as it breaks. */
export const ROCK_DUST: ParticleStyle = {
	life: [0.5, 1.8],
	speed: [0.15, 1],
	spread: Math.PI,
	size: [0.7, 1.9],
	drag: 1.4,
	brightness: 0.8,
	heat: 0,
	opacity: 0.6
};

/** Speeds here are a share of the exhaust's own. */
export function exhaustSparks(exhaust: ShipExhaust): ParticleStyle {
	const { sparkLife, sparkSize, sparkSpread, sparkBrightness } = exhaust;
	return {
		life: [sparkLife * 0.35, sparkLife],
		speed: [0.5, 1],
		spread: sparkSpread,
		size: [sparkSize, sparkSize * 0.35],
		drag: 0.6,
		brightness: sparkBrightness,
		heat: 0.5,
		opacity: 0
	};
}
