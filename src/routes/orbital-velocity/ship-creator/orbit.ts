export interface Orbit {
	azimuth: number;
	elevation: number;
}

const VERTICAL = Math.PI / 2;

export const VIEWS = {
	Orbit: { azimuth: 2.16, elevation: 0.62 },
	Top: { azimuth: 0, elevation: VERTICAL },
	Side: { azimuth: VERTICAL, elevation: 0 },
	Stern: { azimuth: 0, elevation: 0.14 }
} satisfies Record<string, Orbit>;

export function orbitBy(pose: Orbit, dx: number, dy: number, viewport: number): Orbit {
	const turn = (2 * Math.PI) / Math.min(560, Math.max(300, viewport * 0.82));
	return {
		azimuth: (pose.azimuth - dx * turn) % (2 * Math.PI),
		elevation: Math.max(-VERTICAL, Math.min(VERTICAL, pose.elevation - dy * turn * 0.64))
	};
}
