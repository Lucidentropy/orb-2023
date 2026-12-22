import {
	coverOf,
	landingAt,
	reachOf,
	spreadOf,
	SURVEY,
	type ProbeScan
} from '$lib/data/orbitalVelocity/survey';
import type { LinearColor, Planet } from '$lib/types/orbitalVelocity';
import { ScanShells, type ShellLook } from './scanShell';
import type { Stage } from './stage';

const PROBE_COLOR: LinearColor = [0.45, 0.75, 1];
/** Seconds a landing's flash lasts, and a scan's lines after it has spread all the way. */
const FLASH = 0.45;
const LINGER = 1.6;
/** Seconds an abandoned scan takes to fade. */
const FADE = 2;
/** How far a probe for the near side swings out, as a share of the way to where it lands. */
const SWING = 0.45;
/** Where a probe for the far side turns, in planet radii: out past where it goes in, and to the side. */
const AROUND = { out: 1.3, aside: 2.5 };
/** The share of a flight that's the way down, and how small and faint a probe is at the end of it. */
const DESCENT = { share: 0.45, size: 0.3, light: 0.4 };
/** How much of a probe's slowing down is braking; the rest of the flight is at a steady speed. */
const BRAKING = 0.8;

type Spot = [number, number, number];

interface Probe {
	x: number;
	y: number;
	vx: number;
	vy: number;
	planet: Planet;
	/** How far down toward the ground it is, 0 to 1. */
	low: number;
	/** Where it comes down on the planet's ball. */
	at: Spot;
	/** Where it started, and how long the flight takes. */
	from: [number, number];
	since: number;
	time: number;
	/** The point its curve bends toward and where the curve ends, both from the planet's middle. */
	bend: [number, number];
	end: [number, number];
}

interface Survey {
	planet: Planet;
	reach: number;
	scans: ProbeScan[];
	cover: number;
	/** When a probe last landed. */
	lastAt: number;
	/** When it reached full cover, or null. */
	doneAt: number | null;
}

interface Flash {
	planet: Planet;
	dx: number;
	dy: number;
	since: number;
}

/**
 * Survey probes: launching them at a place on a planet, flying them there, and the scans they
 * leave. Every launch is a pair, one for the place aimed at and one for the place straight through
 * the planet from it. They're only in this browser, like shots. Times are in seconds.
 */
export class Probes {
	private flying: Probe[] = [];
	private surveys = new Map<string, Survey>();
	private flashes: Flash[] = [];
	private readyAt = 0;
	/** The grade of the probe system that launched last. */
	private grade = 1;
	private shells: ScanShells;

	constructor(stage: Stage) {
		this.shells = new ScanShells(stage);
	}

	/** Whether there's anything in flight or on a planet. */
	get busy(): boolean {
		return this.flying.length > 0 || this.surveys.size > 0;
	}

	ready(now: number): boolean {
		return now >= this.readyAt;
	}

	/**
	 * Sends a pair of probes from a ship: one to a place (`dx`, `dy`) from a planet's middle and one
	 * to the opposite side of the planet. `grade` is the ship's probe system. False while reloading.
	 */
	launch(
		from: { x: number; y: number },
		planet: Planet,
		dx: number,
		dy: number,
		grade: number,
		now: number
	): boolean {
		if (!this.ready(now)) return false;
		const at = landingAt(planet, dx, dy);
		if (!at) return false;
		this.readyAt = now + SURVEY.reload;
		this.grade = grade;
		const near = at[2] >= 0;
		const other: Spot = [-at[0], -at[1], -at[2]];
		// The two curve to opposite sides of the ship.
		const side = this.fly(from, planet, near ? other : at, true, 0, now);
		this.fly(from, planet, near ? at : other, false, -side, now);
		return true;
	}

	/**
	 * Starts one probe on its curve. One for the near side swings out to `side` and comes down where
	 * it lands. One for the far side goes wide around the planet and in over the edge nearest to
	 * where it lands. Returns the side it went to, 1 or -1.
	 */
	private fly(
		from: { x: number; y: number },
		planet: Planet,
		at: Spot,
		hidden: boolean,
		side: number,
		now: number
	): number {
		const { radius } = planet;
		const [sx, sy] = [from.x - planet.x, from.y - planet.y];
		let end: [number, number];
		let bend: [number, number];
		if (hidden) {
			const flat = Math.hypot(at[0], at[1]);
			const away = Math.hypot(sx, sy) || 1;
			const [ux, uy] = flat > 0.02 ? [at[0] / flat, at[1] / flat] : [-sx / away, -sy / away];
			side = -uy * sx + ux * sy < 0 ? -1 : 1;
			end = [ux * radius, uy * radius];
			bend = [
				(ux * AROUND.out - uy * side * AROUND.aside) * radius,
				(uy * AROUND.out + ux * side * AROUND.aside) * radius
			];
		} else {
			end = [at[0] * radius, at[1] * radius];
			const [wx, wy] = [end[0] - sx, end[1] - sy];
			bend = [sx + wx / 2 - wy * side * SWING, sy + wy / 2 + wx * side * SWING];
		}
		const legs =
			Math.hypot(bend[0] - sx, bend[1] - sy) + Math.hypot(end[0] - bend[0], end[1] - bend[1]);
		const straight = Math.hypot(end[0] - sx, end[1] - sy);
		this.flying.push({
			x: from.x,
			y: from.y,
			vx: 0,
			vy: 0,
			low: 0,
			planet,
			at,
			from: [from.x, from.y],
			since: now,
			time: Math.max(0.3, (legs + straight) / 2 / SURVEY.speed),
			bend,
			end
		});
		return side;
	}

	/** Moves everything on, and returns the planets whose survey was finished just now. */
	step(dt: number, now: number): Planet[] {
		this.flying = this.flying.filter((probe) => {
			const { planet, from, bend, end, time } = probe;
			const share = (now - probe.since) / time;
			if (share >= 1) {
				this.land(probe, now);
				return false;
			}
			// It brakes all the way in, so it arrives slowly.
			const t = BRAKING * share * (2 - share) + (1 - BRAKING) * share;
			const pace = (BRAKING * 2 * (1 - share) + 1 - BRAKING) / time;
			probe.low = Math.max(0, (share - 1 + DESCENT.share) / DESCENT.share);
			// The curve ends on the planet, so it follows a planet that moves.
			const [bx, by] = [planet.x + bend[0], planet.y + bend[1]];
			const [ex, ey] = [planet.x + end[0], planet.y + end[1]];
			const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
			probe.x = a * from[0] + b * bx + c * ex;
			probe.y = a * from[1] + b * by + c * ey;
			probe.vx = 2 * ((1 - t) * (bx - from[0]) + t * (ex - bx)) * pace;
			probe.vy = 2 * ((1 - t) * (by - from[1]) + t * (ey - by)) * pace;
			return true;
		});
		this.flashes = this.flashes.filter(({ since }) => now - since < FLASH);

		const finished: Planet[] = [];
		for (const [id, survey] of this.surveys) {
			const { scans, reach } = survey;
			if (survey.doneAt !== null) {
				if (now - survey.doneAt > SURVEY.finish) this.surveys.delete(id);
				continue;
			}
			if (now - survey.lastAt > SURVEY.keep + FADE) {
				this.surveys.delete(id);
				continue;
			}
			if (now - survey.lastAt > SURVEY.sweep + 0.1) continue;
			survey.cover = coverOf(scans, reach, now);
			if (survey.cover < SURVEY.cover) continue;
			survey.doneAt = now;
			finished.push(survey.planet);
		}
		return finished;
	}

	private land({ planet, at, end }: Probe, now: number): void {
		const survey = this.surveys.get(planet.id) ?? {
			planet,
			reach: reachOf(planet, this.grade),
			scans: [],
			cover: 0,
			lastAt: now,
			doneAt: null
		};
		if (survey.doneAt !== null) return;
		// A planet that was edited is a new object with the same ID.
		survey.planet = planet;
		survey.scans.push({ at, since: now });
		survey.lastAt = now;
		this.surveys.set(planet.id, survey);
		// One for the far side lands out of sight, so its flash is at the edge it went over.
		this.flashes.push({ planet, dx: end[0], dy: end[1], since: now });
	}

	/** The share of a planet that's covered so far, or null if nothing has landed on it. */
	coverOf(planet: Planet): number | null {
		const survey = this.surveys.get(planet.id);
		return survey && survey.doneAt === null ? survey.cover : null;
	}

	/** Every planet with a survey under way, and how far along it is. */
	underWay(): { planet: Planet; cover: number }[] {
		return [...this.surveys.values()].flatMap(({ planet, cover, doneAt }) =>
			doneAt === null ? [{ planet, cover }] : []
		);
	}

	/** Forgets everything, as on leaving a system. */
	clear(): void {
		this.flying = [];
		this.flashes = [];
		this.surveys.clear();
	}

	/** Draws the scan lines over the planets, in a view whose system origin is at (`cx`, `cy`). */
	drawShells(cx: number, cy: number, now: number, calm: boolean): void {
		const shells: ShellLook[] = [...this.surveys.values()].map((survey) => {
			const { planet, reach, doneAt, lastAt } = survey;
			const scans = survey.scans.slice(-SURVEY.mostHits);
			const done = doneAt === null ? -1 : Math.min(1, (now - doneAt) / (SURVEY.finish * 0.6));
			const left =
				doneAt === null
					? 1 - Math.max(0, now - lastAt - SURVEY.keep) / FADE
					: Math.min(1, (SURVEY.finish - (now - doneAt)) / (SURVEY.finish * 0.3));
			return {
				x: cx + planet.x,
				y: cy + planet.y,
				radius: planet.radius,
				scans: scans.flatMap((scan) => [...scan.at, spreadOf(scan, reach, now)]),
				fresh: scans.map(({ since }) =>
					Math.max(0, Math.min(1, 1 - (now - since - SURVEY.sweep) / LINGER))
				),
				done,
				alpha: Math.max(0, Math.min(1, left))
			};
		});
		this.shells.draw(shells, calm ? 0 : now);
	}

	/** Adds the probes in flight and the flashes where they land to the stage's lights. */
	addLights(stage: Stage, cx: number, cy: number, now: number): void {
		const { lights } = stage;
		for (const { x, y, vx, vy, low } of this.flying) {
			const [px, py] = [cx + x, cy + y];
			// Further down is further from the eye, so it gets smaller and fainter.
			const size = 1 - (1 - DESCENT.size) * low;
			const light = 1 - (1 - DESCENT.light) * low;
			lights.add(
				'tongue',
				px,
				py,
				px - vx * 0.07 * size,
				py - vy * 0.07 * size,
				2.2 * size,
				PROBE_COLOR,
				0.9 * light
			);
			lights.add(
				'line',
				px - vx * 0.006 * size,
				py - vy * 0.006 * size,
				px,
				py,
				1.4 * size,
				[0.85, 0.95, 1],
				light
			);
			lights.glow(px, py, 11 * size, PROBE_COLOR, 0.5 * light);
		}
		for (const { planet, dx, dy, since } of this.flashes) {
			const age = (now - since) / FLASH;
			const [px, py] = [cx + planet.x + dx, cy + planet.y + dy];
			lights.glow(px, py, 5 + age * 12, PROBE_COLOR, (1 - age) * 0.6);
			lights.ring(px, py, 4 + age * 22, PROBE_COLOR, (1 - age) * 0.35);
		}
	}
}
