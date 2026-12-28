/** A distance for a label. Each pixel of space counts as a meter: "640 m", "3.2 km". */
export function distanceText(pixels: number): string {
	const meters = Math.round(pixels);
	if (meters < 1000) return `${meters} m`;
	return `${(meters / 1000).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km`;
}

/** A speed for a label: "340 m/s". */
export const speedText = (pixels: number): string =>
	`${Math.round(pixels).toLocaleString('en-US')} m/s`;
