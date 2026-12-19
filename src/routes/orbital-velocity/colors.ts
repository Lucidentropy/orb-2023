import type { LinearColor } from '$lib/types/orbitalVelocity';

const DISPLAY_GAMMA = 2.2;

const toLinear = (part: number) => Number((part ** DISPLAY_GAMMA).toFixed(4));

export function toHex(color: LinearColor): string {
	const parts = color.map((part) => Math.round(part ** (1 / DISPLAY_GAMMA) * 255));
	return '#' + parts.map((part) => part.toString(16).padStart(2, '0')).join('');
}

export function fromHex(hex: string): LinearColor {
	const part = (at: number) => toLinear(parseInt(hex.slice(at, at + 2), 16) / 255);
	return [part(1), part(3), part(5)];
}

export interface ColorShift {
	/** Degrees around the color wheel. */
	hue: number;
	/** Added to the color's saturation, 0 to 1. */
	saturation: number;
	/** Multiplies how light it looks. */
	lightness: number;
}

export function shiftColor(color: LinearColor, shift: ColorShift): LinearColor {
	const [r, g, b] = color.map((part) => part ** (1 / DISPLAY_GAMMA));
	const max = Math.max(r, g, b);
	const min = Math.min(r, g, b);
	const spread = max - min;
	let hue = 0;
	if (spread) {
		if (max === r) hue = (g - b) / spread;
		else if (max === g) hue = (b - r) / spread + 2;
		else hue = (r - g) / spread + 4;
	}
	const middle = (max + min) / 2;
	const saturation = spread ? spread / (1 - Math.abs(2 * middle - 1)) : 0;

	const clamp = (value: number) => Math.min(1, Math.max(0, value));
	const light = clamp(middle * shift.lightness);
	const reach = clamp(saturation + shift.saturation) * Math.min(light, 1 - light);
	const turned = hue * 60 + shift.hue + 720;
	const part = (offset: number) => {
		const k = (offset + turned / 30) % 12;
		return toLinear(clamp(light - reach * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
	};
	return [part(0), part(8), part(4)];
}
