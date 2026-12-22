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

interface Probe {
	x: number;
	y: number;
	vx: number;
	vy: number;
	planet: Planet;
	/** Where it was aimed, from the planet's middle, so it follows a planet that moves. */
	dx: number;
	dy: number;
	since: number;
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
 * leave. They're only in this browser, like shots. Times are in seconds.
 */
export class Probes {
	private flying: Probe[] = [];
	private surveys = new Map<string, Survey>();
	private flashes: Flash[] = [];
	private readyAt = 0;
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

	/** Sends a probe from a ship to a place (`dx`, `dy`) from a planet's middle. False while reloading. */
	launch(
		from: { x: number; y: number; vx: number; vy: number },
		planet: Planet,
		dx: number,
		dy: number,
		now: number
	): boolean {
		if (!this.ready(now)) return false;
		this.readyAt = now + SURVEY.reload;
		const { x, y } = from;
		this.flying.push({ x, y, vx: from.vx, vy: from.vy, planet, dx, dy, since: now });
		return true;
	}

	/** Moves everything on, and returns the planets whose survey was finished just now. */
	step(dt: number, now: number): Planet[] {
		this.flying = this.flying.filter((probe) => {
			if (now - probe.since > SURVEY.life) return false;
			const [tx, ty] = [probe.planet.x + probe.dx, probe.planet.y + probe.dy];
			const left = Math.hypot(tx - probe.x, ty - probe.y);
			const far = SURVEY.speed * dt;
			if (left <= far) {
				this.land(probe, now);
				return false;
			}
			probe.vx = ((tx - probe.x) / left) * SURVEY.speed;
			probe.vy = ((ty - probe.y) / left) * SURVEY.speed;
			probe.x += probe.vx * dt;
			probe.y += probe.vy * dt;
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

	private land({ planet, dx, dy }: Probe, now: number): void {
		const at = landingAt(planet, dx, dy);
		if (!at) return;
		const survey = this.surveys.get(planet.id) ?? {
			planet,
			reach: reachOf(planet),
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
		// One that swung around lands out of sight, so its flash is at the edge it went over.
		const out = Math.max(1, Math.hypot(dx, dy) / planet.radius);
		this.flashes.push({ planet, dx: dx / out, dy: dy / out, since: now });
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
		for (const { x, y, vx, vy } of this.flying) {
			const [px, py] = [cx + x, cy + y];
			lights.add('tongue', px, py, px - vx * 0.07, py - vy * 0.07, 2.2, PROBE_COLOR, 0.9);
			lights.add('line', px - vx * 0.006, py - vy * 0.006, px, py, 1.4, [0.85, 0.95, 1], 1);
			lights.glow(px, py, 11, PROBE_COLOR, 0.5);
		}
		for (const { planet, dx, dy, since } of this.flashes) {
			const age = (now - since) / FLASH;
			const [px, py] = [cx + planet.x + dx, cy + planet.y + dy];
			lights.glow(px, py, 10 + age * 26, PROBE_COLOR, (1 - age) * 0.9);
			lights.ring(px, py, 8 + age * 40, PROBE_COLOR, (1 - age) * 0.7);
		}
	}
}
