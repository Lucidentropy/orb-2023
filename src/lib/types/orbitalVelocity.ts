export interface ShipState {
	x: number;
	y: number;
	vx: number;
	vy: number;
	/** Radians, clockwise from up. */
	angle: number;
	thrust: boolean;
}

export type OrbitalVelocityClientMessage = { type: 'ship' } & ShipState;

/** `now` and each ship's `at` are server times in ms; `at` is when that update arrived. */
export type OrbitalVelocityServerMessage = {
	type: 'ships';
	now: number;
	ships: (ShipState & { id: string; at: number })[];
};
