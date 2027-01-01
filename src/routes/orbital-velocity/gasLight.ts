import type { GasClouds, LinearColor } from '$lib/types/orbitalVelocity';
import { glowOf } from './fog';
import type { ShipLight } from './lighting';

/** How far the light leans toward the viewer, next to 1 across the system. */
const LIFT = 0.42;
/** Lightning, as shown on ships. */
const FLASH: LinearColor = [0.5, 0.66, 1];

/** The one light in a system full of gas, which the gas and everything in it share. */
export interface GasLight {
	/** Points at the light: x right, y up the screen. */
	from: [number, number];
	key: LinearColor;
	/** What's left on the side away from it. Each part is around 1 where it's as bright as usual. */
	dim: LinearColor;
	/** How much of this there is next to the system's usual light, 0 to 1. */
	strength: number;
}

const mix = (one: LinearColor, other: LinearColor, share: number): LinearColor =>
	one.map((part, i) => part + (other[i] - part) * share) as LinearColor;

export function gasLightOf({ seed, amount, color, accent, mix: own }: GasClouds): GasLight {
	const angle = ((seed * 0.618) % 1) * Math.PI * 2;
	const [gas, other] = [glowOf(color), glowOf(accent)];
	return {
		from: [Math.sin(angle), Math.cos(angle)],
		key: gas.map((part) => 0.62 + part * 0.75) as LinearColor,
		dim: gas.map((part, i) => 0.12 + part * 0.35 + other[i] * 0.45) as LinearColor,
		strength: Math.max(0, Math.min(1, ((amount - 0.15) / 0.8) * (own?.light ?? 1)))
	};
}

/** Lights close by: where each is, one over its reach, and how bright it is. */
type Flashes = ArrayLike<number>;

/** What light a ship gets where the gas is this thick around it, 0 to 1, with the flashes near it. */
export function lightInGas(
	light: ShipLight,
	gas: GasLight,
	thick: number,
	{ x, y }: { x: number; y: number },
	flashes: Flashes
): ShipLight {
	const share = gas.strength * thick;
	const { sun } = light;
	const from = mix(sun.from, [...gas.from, LIFT], share);
	const length = Math.hypot(...from) || 1;
	const glow: LinearColor = [0, 0, 0];
	const side: LinearColor = [0, 0, 0.3];
	for (let i = 0; i < flashes.length; i += 4) {
		const [dx, dy] = [flashes[i] - x, flashes[i + 1] - y];
		const near = flashes[i + 3] / (1 + (dx * dx + dy * dy) * flashes[i + 2] ** 2) ** 2;
		if (near < 0.01) continue;
		const away = Math.hypot(dx, dy) || 1;
		side[0] += (dx / away) * near;
		side[1] -= (dy / away) * near;
		FLASH.forEach((part, at) => (glow[at] += part * near * 1.6));
	}
	const star = light.star?.color.map((part) => part * (1 - share * 0.7)) ?? [0, 0, 0];
	const flashed = Math.max(...glow) > Math.max(...star);
	const wide = Math.hypot(...side);
	return {
		...light,
		sun: {
			...sun,
			from: from.map((part) => part / length) as LinearColor,
			color: mix(sun.color, gas.key, share),
			sky: mix(sun.sky, gas.dim, share),
			lit: sun.lit + (1 - sun.lit) * share
		},
		star:
			light.star || flashed
				? {
						from: flashed ? (side.map((part) => part / wide) as LinearColor) : light.star!.from,
						color: star.map((part, i) => part + glow[i]) as LinearColor
					}
				: null
	};
}
