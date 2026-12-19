import type { ParticleStyle, ShipExhaust, TrailStyle } from '$lib/types/orbitalVelocity';

export function exhaustTrail(exhaust: ShipExhaust): TrailStyle {
	const { life, width, endWidth, falloff, brightness, heat } = exhaust;
	return { life, width: [width, endWidth], falloff, brightness, heat, opacity: 0.7 };
}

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
