import type { SceneCounts } from '../frameStats';

/** What the frame counter wants to know about a view that has no game around it. */
export const sceneOf = (width: number, height: number): SceneCounts => ({
	columns: width,
	rows: height,
	asteroids: 0,
	particles: 0,
	zoom: 1,
	shipLength: 0
});
