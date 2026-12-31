import type { Orbit } from '../ship-creator/orbit';

export interface Framing extends Orbit {
	zoom: number;
	/** How far the ship is moved from the middle, in CSS pixels. */
	x: number;
	y: number;
}

/** How strong the perspective is, against the ship's length. */
export const PERSPECTIVE = 0.18;

/** How long the ship is drawn, in CSS pixels. */
export const shipLength = (width: number, height: number, zoom: number): number =>
	Math.min(width * 0.72, height * 0.78) * zoom;
