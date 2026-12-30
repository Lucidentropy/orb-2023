import type { ManualScene } from '$lib/data/orbitalVelocity/howToPlay';
import type { ShipClassId, ShipState } from '$lib/types/orbitalVelocity';
import { SHIP_ACCENTS, SHIPS } from '$lib/data/orbitalVelocity/ships';
import { Autopilot } from '$lib/orbitalVelocity/autopilot';
import { fly, shortestTurn } from '$lib/orbitalVelocity/flight';

export const VIEW = { w: 800, h: 344 };
export const RIGHT = Math.PI / 2;

export interface Cast extends ShipState {
	/** Length on the stage, since the camera is closer to some of the ships in a shot. */
	length: number;
	paint: keyof typeof SHIP_ACCENTS;
	damage?: number;
	disabled?: boolean;
	cargo?: number;
}

type Setting = 'station' | 'approach' | 'prime' | 'refinery' | 'sun' | 'pulsar';
type Action =
	| 'raid'
	| 'target'
	| 'fight'
	| 'board'
	| 'mine'
	| 'collect'
	| 'cut'
	| 'ping'
	| 'echoes'
	| 'probe'
	| 'jump'
	| 'arrival'
	| 'course';

export interface Clip {
	hosts: ShipClassId[];
	setting?: Setting;
	action?: Action;
	still?: number;
	seconds?: number;
	follow?: boolean;
	speed?: (fraction: number) => number;
	frame: (t: number) => Cast[];
}

const ship = (
	shipClass: ShipClassId,
	x: number,
	y: number,
	length: number,
	options: Partial<Cast> = {}
): Cast => ({
	shipClass,
	x,
	y,
	length,
	angle: RIGHT,
	vx: 0,
	vy: 0,
	thrust: true,
	boost: false,
	retro: false,
	jumping: false,
	landed: null,
	paint: 'own',
	...options
});

const ease = (t: number) => t * t * (3 - 2 * t);
const shuttleStats = SHIPS.shuttle.stats;

/** Samples a stock Shuttlecraft at one flight tick per step for playback and scrubbing. */
function shuttleFlight(
	start: Cast,
	seconds: number,
	steer: (state: Cast, dt: number) => void
): Required<Pick<Clip, 'seconds' | 'frame' | 'speed'>> {
	const steps = Math.ceil(seconds * 60);
	const dt = seconds / steps;
	const state = { ...start };
	const track = [{ ...state }];
	for (let step = 0; step < steps; step++) {
		steer(state, dt);
		fly(state, shuttleStats.acceleration, shuttleStats.maxSpeed, dt);
		track.push({ ...state });
	}
	const at = (fraction: number) => Math.min(steps, Math.max(0, fraction * steps));
	return {
		seconds,
		frame: (fraction) => {
			const index = at(fraction);
			const before = track[Math.floor(index)];
			const after = track[Math.ceil(index)];
			const t = index % 1;
			return [
				{
					...before,
					x: before.x + (after.x - before.x) * t,
					y: before.y + (after.y - before.y) * t,
					angle: before.angle + shortestTurn(before.angle, after.angle) * t,
					vx: before.vx + (after.vx - before.vx) * t,
					vy: before.vy + (after.vy - before.vy) * t
				}
			];
		},
		speed: (fraction) => {
			const { vx, vy } = track[Math.round(at(fraction))];
			return Math.hypot(vx, vy);
		}
	};
}

const thrust = (state: Cast) => (state.thrust = true);
const coast = (state: Cast) => (state.thrust = false);

const powerIn = shuttleFlight(ship('shuttle', 145, 166, 120), 1.25, thrust);
const coastIn = shuttleFlight(powerIn.frame(1)[0], Math.PI / shuttleStats.turnRate, (state, dt) => {
	state.thrust = false;
	state.angle += shuttleStats.turnRate * dt;
});
const brakeIn = shuttleFlight(coastIn.frame(1)[0], powerIn.seconds, thrust);

const pilot = new Autopilot({ x: 529, y: 183 });
const cruiseToPrime = shuttleFlight(ship('shuttle', 164, 183, 91, { vx: 196 }), 4.8, (state, dt) =>
	pilot.steer(state, shuttleStats, dt, () => null)
);
const approachPrime = cruiseToPrime.frame(1)[0];

export const CLIPS: Record<ManualScene, Clip[]> = {
	overview: [
		{
			hosts: ['shuttle'],
			setting: 'station',
			follow: true,
			...shuttleFlight(ship('shuttle', 266, 181, 121), 4.1, thrust)
		},
		{
			hosts: ['longhaul', 'battlecruiser'],
			frame: (t) => [
				ship('longhaul', 264 + t * 60, 200, 280, { angle: 1.2 + t * 0.26, cargo: 0.85, vx: 18 }),
				ship('battlecruiser', 556 + t * 87, 125, 216, { angle: 1.18 + t * 0.25, vx: 21 })
			]
		},
		{
			hosts: ['moth'],
			setting: 'refinery',
			frame: (t) => [
				ship('moth', 305 + t * 270, 232 - t * 58, 200, {
					angle: 1.34,
					cargo: 1,
					paint: 'trader',
					vx: 65,
					vy: -13
				})
			]
		},
		{
			hosts: ['gunboat', 'light-freighter'],
			action: 'raid',
			still: 0.36,
			frame: (t) => [
				ship('gunboat', 165 + t * 151, 187 - 16 * t, 96, { paint: 'other', vx: 27 }),
				ship('light-freighter', 500 + 76 * t, 180 - 13 * t, 163, {
					angle: 1.37,
					cargo: 0.8,
					paint: 'trader',
					vx: 12
				})
			]
		},
		{
			hosts: ['truncheon', 'cruiser', 'corvette'],
			setting: 'prime',
			frame: (t) => [
				ship('truncheon', 418 + 149 * t, 114, 88, { angle: 1.45, vx: 30 }),
				ship('cruiser', 251 + 158 * t, 180, 246, { damage: 0.7, angle: 1.38, vx: 34 }),
				ship('corvette', 146 + 155 * t, 248, 98, { angle: 1.42, vx: 33 })
			]
		},
		{
			hosts: ['pathfinder'],
			setting: 'pulsar',
			action: 'arrival',
			frame: (t) => [
				ship('pathfinder', 252 + 130 * ease(t), 229 - t * 28, 177, {
					angle: 1.15,
					thrust: t < 0.7,
					vx: 32
				})
			]
		}
	],
	sortie: [
		{
			hosts: ['shuttle'],
			setting: 'station',
			follow: true,
			...shuttleFlight(ship('shuttle', 197, 183, 81), 3.3, thrust)
		},
		{
			hosts: ['shuttle'],
			setting: 'prime',
			...cruiseToPrime
		},
		{
			hosts: ['shuttle'],
			setting: 'prime',
			frame: (t) => [
				ship(
					'shuttle',
					approachPrime.x + (666 - approachPrime.x) * ease(t),
					183,
					91 - 89 * ease(t),
					{
						angle: approachPrime.angle,
						thrust: false
					}
				)
			]
		}
	],
	flight: [
		{
			hosts: ['shuttle'],
			setting: 'approach',
			...powerIn
		},
		{
			hosts: ['shuttle'],
			setting: 'approach',
			...coastIn
		},
		{
			hosts: ['shuttle'],
			setting: 'approach',
			...brakeIn
		}
	],
	jump: [
		{
			hosts: ['shuttle'],
			setting: 'sun',
			action: 'course',
			...shuttleFlight(ship('shuttle', 300, 206, 91, { thrust: false, vx: 50 }), 4.5, coast)
		},
		{
			hosts: ['shuttle'],
			setting: 'sun',
			follow: true,
			...shuttleFlight(ship('shuttle', 310, 185, 101, { vx: 50 }), 3.6, thrust)
		},
		{
			hosts: ['shuttle'],
			action: 'jump',
			frame: () => [ship('shuttle', 400, 180, 103, { thrust: false })]
		}
	],
	trade: [
		{
			hosts: ['moth'],
			setting: 'refinery',
			frame: (t) => [
				ship('moth', 304 + t * 86, 226, 173, { paint: 'trader', angle: 1.19, thrust: false })
			]
		},
		{
			hosts: ['moth'],
			setting: 'refinery',
			frame: (t) => [ship('moth', 473 + t * 118, 222, 179, { cargo: 1, vx: 26, paint: 'trader' })]
		},
		{
			hosts: ['moth'],
			setting: 'station',
			frame: (t) => [
				ship('moth', 512 - t * 166, 184, 176, {
					cargo: 1,
					angle: -1.42,
					thrust: t < 0.75,
					vx: -30,
					paint: 'trader'
				})
			]
		}
	],
	salvage: [
		{
			hosts: ['miner'],
			action: 'mine',
			frame: (t) => [ship('miner', 297 + t * 18, 178, 136, { thrust: false })]
		},
		{
			hosts: ['miner'],
			action: 'collect',
			frame: (t) => [ship('miner', 312 + 251 * ease(t), 175, 136, { vx: 54 })]
		},
		{
			hosts: ['magpie', 'light-freighter'],
			action: 'cut',
			frame: (t) => [
				ship('magpie', 328 + t * 14, 177, 152, { thrust: false }),
				ship('light-freighter', 540 + t * 13, 174, 164, {
					angle: 2.27,
					damage: 0.8,
					disabled: true
				})
			]
		}
	],
	combat: [
		{
			hosts: ['truncheon', 'light-freighter'],
			action: 'target',
			frame: (t) => [
				ship('truncheon', 209 + t * 55, 183, 103, { vx: 25 }),
				ship('light-freighter', 509 + t * 45, 157, 161, { angle: 1.33, paint: 'other', vx: 15 })
			]
		},
		{
			hosts: ['truncheon', 'light-freighter'],
			action: 'fight',
			still: 0.38,
			frame: (t) => [
				ship('truncheon', 219 + t * 95, 177, 106, { vx: 22 }),
				ship('light-freighter', 523 + t * 46, 176, 162, { angle: 1.36, paint: 'other', vx: 12 })
			]
		},
		{
			hosts: ['truncheon', 'light-freighter'],
			action: 'board',
			frame: (t) => [
				ship('truncheon', 294 + 174 * ease(t), 225, 106, {
					angle: 1.28,
					thrust: t < 0.64,
					vx: 46 * (1 - t)
				}),
				ship('light-freighter', 537 + t * 20, 157, 162, {
					angle: 1.36,
					damage: 0.76,
					disabled: true,
					paint: 'other',
					vx: 5
				})
			]
		}
	],
	survey: [
		{
			hosts: ['scout'],
			action: 'ping',
			frame: () => [ship('scout', 320, 174, 104, { angle: 1.04, thrust: false })]
		},
		{
			hosts: ['scout'],
			action: 'echoes',
			frame: (t) => [
				ship('scout', 265 + 209 * t, 158 + Math.sin(t * Math.PI) * 63, 92, {
					angle: 1.12 + t * 0.76,
					vx: 40
				})
			]
		},
		{
			hosts: ['scout'],
			setting: 'prime',
			action: 'probe',
			frame: () => [ship('scout', 300, 183, 118, { angle: 1.45, thrust: false })]
		}
	]
};
