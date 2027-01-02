import type { MountedWeapon } from '$lib/data/orbitalVelocity/outfits';
import { SHIP_ACCENTS, SHIPS } from '$lib/data/orbitalVelocity/ships';
import { showSystem } from '$lib/data/orbitalVelocity/spaceObjects';
import { WEAPONS } from '$lib/data/orbitalVelocity/weapons';
import type {
	ShipClass,
	ShipClassId,
	ShipEngine,
	ShipRetro,
	ShipState,
	WeaponId
} from '$lib/types/orbitalVelocity';
import { AsteroidRenderer } from '../asteroidRenderer';
import type { ProjectedPoint, ShipCameraView } from '../chaseCamera';
import { isCalm } from '../graphics';
import { colorLeft, PLAIN_SUNLIGHT } from '../lighting';
import { weaponSize, type ShipRenderer, type ShownWeapon } from '../shipRenderer';
import { drawBeacon, drawTorch } from '../shotDrawing';
import { Shots, type Muzzle } from '../shots';
import type { EffectCamera, Stage } from '../stage';
import { gunsOf, isTool, shapeOf, type Animation } from './animations';
import { PERSPECTIVE, shipLength, type Framing } from './framing';
import { projector } from './pickPart';

const WRECK_ID = 'studio-wreck';
const WRECK: ShipClassId = 'light-freighter';
/** How long the wreck is, against the ship that cuts it up. */
const WRECK_LENGTH = 0.55;
/** Where its middle is in the ship's model, just ahead of the nose. */
const WRECK_AT = 1.16;
const WRECK_PAINT = { accent: SHIP_ACCENTS.trader, faction: SHIP_ACCENTS.trader };
const TARGET_ID = 'studio-target';
/** Seconds between two hits on the shield, and what makes them. */
const HIT_EVERY = 0.3;
const HIT_BY: WeaponId[] = ['laser', 'autocannon', 'heavy-laser', 'plasma-cannon'];
const BOOST = 1.7;
/** How far a retro thruster's flame reaches, against the size of its nozzle. */
const RETRO_REACH = 16;
/** Lines of light from the nozzle, each longer than the last, that make up a flame. */
const FLAME_LAYERS = 12;
/** Seconds for a flame to mostly light up or die down. */
const FLAME_TIME = 0.12;

const FLAT: ShipCameraView = {
	heading: 0,
	tilt: 0,
	inverseDepth: 0,
	rotate: (x, y, z) => [x, y, z]
};
const SIDE: ShipCameraView = { ...FLAT, tilt: Math.PI / 2 };

/** Runs a ship's engines, gear and guns in the Ship Studio's view, from any side. */
export class Animator {
	private shots = new Shots();
	private rocks: AsteroidRenderer;
	private last = 0;
	private nextHit = 0;
	private armed: { id: ShipClassId; guns: MountedWeapon[] } | null = null;
	private nozzles: {
		id: ShipClassId;
		details: unknown;
		engines: ShipEngine[];
		retros: ShipRetro[];
	} | null = null;
	private flames = { engines: 0, retros: 0, boost: 0 };
	/** Where barrels end, in the system's pixels from the ship, and how high up in its model. */
	private barrels: [x: number, y: number, z: number][] = [];

	constructor(
		private stage: Stage,
		private renderer: ShipRenderer,
		private classes: Record<ShipClassId, ShipClass>
	) {
		this.rocks = new AsteroidRenderer(stage, showSystem([]));
	}

	reset(id: ShipClassId | null): void {
		this.shots.clear();
		this.armed = null;
		this.nozzles = null;
		if (id) this.renderer.geared.delete(id);
	}

	private nozzlesOf(id: ShipClassId) {
		const { details } = this.classes[id].look;
		if (this.nozzles?.id !== id || this.nozzles.details !== details) {
			const { engines, retros = [] } = shapeOf(id, details);
			this.nozzles = { id, details, engines, retros };
		}
		return this.nozzles;
	}

	private gunsOf(id: ShipClassId): MountedWeapon[] {
		if (this.armed?.id !== id) {
			const { length } = SHIPS[id].stats;
			const size = weaponSize(length) / (length / 2);
			this.armed = { id, guns: gunsOf(id).map((gun) => ({ ...gun, size: gun.size ?? size })) };
		}
		return this.armed.guns;
	}

	/** Draws a ship with what's `on`. `drawShip` draws the ship itself, with its weapons if they're in use. */
	draw(
		id: ShipClassId,
		ship: ShipState,
		width: number,
		height: number,
		framing: Framing,
		on: ReadonlySet<Animation>,
		drawShip: (weapons?: ShownWeapon[]) => void
	): void {
		const { stage, renderer } = this;
		const now = performance.now();
		const dt = Math.min(0.05, (now - this.last) / 1000);
		this.last = now;
		const length = shipLength(width, height, framing.zoom);
		const project = projector(width, height, framing);
		if (on.has('gear')) renderer.geared.add(id);
		else renderer.geared.delete(id);
		if (on.has('engines')) Object.assign(ship, { thrust: true, vy: -SHIPS[id].stats.maxSpeed });
		this.fadeFlames(on, dt);

		const armed = on.has('guns') || on.has('gear');
		if (armed) this.fire(id, ship, length, on, dt);
		else this.shots.clear();
		if (on.has('shield')) this.hitShield(id, ship, length, now / 1000);

		const tailNear = project(0, -1, 0)[2] > 0;
		const wreckNear = project(0, 1, 0)[2] > 0;
		if (on.has('wreck') && !wreckNear) this.drawWreck(length, framing, project);
		if (!tailNear) this.drawFlames(id, 'engines', project, length);
		drawShip(armed ? this.shown(id, length) : undefined);
		if (on.has('wreck') && wreckNear) this.drawWreck(length, framing, project);
		if (tailNear) this.drawFlames(id, 'engines', project, length);
		this.drawFlames(id, 'retros', project, length);
		this.drawLights(id, ship, length, width, height, framing);
		if (armed) this.drawShots(id, project, length, framing);
		stage.lights.draw();
	}

	private fadeFlames(on: ReadonlySet<Animation>, dt: number): void {
		const ease = 1 - Math.exp(-dt / FLAME_TIME);
		for (const one of ['engines', 'retros', 'boost'] as const)
			this.flames[one] += ((on.has(one) ? 1 : 0) - this.flames[one]) * ease;
	}

	private shown(id: ShipClassId, length: number): ShownWeapon[] {
		const { shots } = this;
		const scale = length / SHIPS[id].stats.length;
		return this.gunsOf(id).map((gun) => {
			const grip = shots.gripOf(gun.index, { x: 0, y: 0 });
			return {
				...gun,
				aim: shots.aimOf(gun.index),
				recoil: shots.recoilOf(gun.index),
				grip: grip && { x: grip.x * scale, y: grip.y * scale, slack: grip.slack * scale }
			};
		});
	}

	/** Fires what's on at a target that circles the ship, and puts its salvage tools on the wreck. */
	private fire(
		id: ShipClassId,
		ship: ShipState,
		length: number,
		on: ReadonlySet<Animation>,
		dt: number
	): void {
		const { shots, renderer } = this;
		const real = SHIPS[id].stats.length;
		const scale = length / real;
		const seconds = performance.now() / 1000;
		const way = isCalm() ? 0 : seconds * 0.35;
		const far = real / 2 + 150;
		const target = { x: Math.sin(way) * far, y: -Math.cos(way) * far };
		const guns = this.gunsOf(id);
		const firing = on.has('guns');
		shots.ships = firing ? [{ ...target, id: TARGET_ID, size: 10, hostile: true }] : [];
		shots.locked = firing ? TARGET_ID : null;
		shots.plots = guns.reduce<typeof shots.plots>((plots, { index, weapon }) => {
			if (firing && weapon.turret?.targets === 'rocks') plots[index] = target;
			return plots;
		}, []);
		const size = real * WRECK_LENGTH;
		shots.wreck = on.has('wreck')
			? { x: Math.sin(seconds * 0.9) * size * 0.16, y: (-WRECK_AT * real) / 2, size }
			: null;
		this.barrels = [];
		const muzzle: Muzzle = (weapon, shot) => {
			const [x, y] = renderer.muzzle(id, ship, weapon, shot, false, FLAT);
			const [, down] = renderer.muzzle(id, ship, weapon, shot, false, SIDE);
			this.barrels.push([x / scale, y / scale, (-down * 2) / length]);
			return [x / scale, y / scale];
		};
		const still = { ...ship, vx: 0, vy: 0 };
		const trigger = { guns: (gun: MountedWeapon) => firing && !isTool(gun), secondaries: false };
		shots.fire(still, guns, trigger, dt, this.rocks, muzzle);
		shots.step(dt, this.rocks);
	}

	private hitShield(id: ShipClassId, ship: ShipState, length: number, seconds: number): void {
		if (isCalm() || seconds < this.nextHit) return;
		this.nextHit = seconds + HIT_EVERY * (0.5 + Math.random());
		const way = Math.random() * Math.PI * 2;
		const [dx, dy] = [Math.sin(way), -Math.cos(way)];
		let far = length / 2;
		while (far > 0 && !this.renderer.covers(ship, dx * far, dy * far)) far -= length / 60;
		const { type, color, damage, blast, sting } =
			WEAPONS[HIT_BY[Math.floor(Math.random() * HIT_BY.length)]];
		const weapon = { type, color, damage, blast, sting };
		this.renderer.hitShield(id, ship, dx * far, dy * far, 0.9, weapon);
	}

	private drawWreck(
		length: number,
		{ azimuth, elevation }: Framing,
		project: ReturnType<typeof projector>
	): void {
		const { stage, renderer, classes } = this;
		const [x, y, near] = project(0, WRECK_AT, 0);
		const depth = Math.max(0.25, 1 - near * (PERSPECTIVE / 2));
		const { look, stats } = SHIPS[WRECK];
		if (classes[WRECK].look === look)
			classes[WRECK] = { ...SHIPS[WRECK], look: { ...look }, stats: { ...stats } };
		classes[WRECK].stats.length = length * WRECK_LENGTH;
		renderer.wreck(WRECK_ID, { damage: 0.65, dark: true, burning: 0 });
		const ship: ShipState = {
			shipClass: WRECK,
			x: 0,
			y: 0,
			vx: 0,
			vy: 0,
			angle: Math.PI / 2,
			thrust: false,
			boost: false,
			retro: false,
			landed: null,
			jumping: false
		};
		const view: ShipCameraView = {
			heading: azimuth + Math.PI / 2,
			tilt: Math.PI / 2 - elevation,
			inverseDepth: PERSPECTIVE / length / depth,
			rotate: (a, b, c) => [a, b, c]
		};
		stage.within(() => {
			stage.translate(x, y);
			stage.zoom(1 / depth);
			renderer.draw(WRECK_ID, ship, 0, 0, WRECK_PAINT, undefined, [], undefined, view);
		});
	}

	private drawFlames(
		id: ShipClassId,
		from: 'engines' | 'retros',
		project: ReturnType<typeof projector>,
		length: number
	): void {
		const { flames } = this;
		const { exhaust } = SHIPS[id];
		if (flames[from] < 0.01) return;
		const { engines, retros } = this.nozzlesOf(id);
		const flame = (
			[x, y, z]: readonly [number, number, number],
			radius: number,
			heading: number,
			reach: number,
			strength: number
		) => {
			const flicker = isCalm() ? 1 : 1 + (Math.random() * 2 - 1) * exhaust.flicker;
			const end = (far: number) =>
				project(x + Math.sin(heading) * far, y + Math.cos(heading) * far, z);
			const [ax, ay, near] = end(0);
			const wide = (radius * length) / 2 / Math.max(0.25, 1 - near * (PERSPECTIVE / 2));
			const { lights } = this.stage;
			lights.glow(ax, ay, wide * 2.2, exhaust.color, strength * 0.6);
			for (let i = 1; i <= FLAME_LAYERS; i++) {
				const share = (i / FLAME_LAYERS) ** 1.6;
				const [bx, by] = end(reach * flicker * share);
				const half = wide * (1.5 - share * 0.8);
				lights.add('soft', ax, ay, bx, by, half, exhaust.color, (strength * 1.5) / FLAME_LAYERS);
				if (share < 0.4)
					lights.add('soft', ax, ay, bx, by, half * 0.45, [1, 1, 1], strength / FLAME_LAYERS);
			}
		};
		const reach = exhaust.length * (1 + (BOOST - 1) * flames.boost);
		if (from === 'engines')
			for (const { at, radius } of engines)
				flame([at[0], at[1] + radius * 0.8, at[2]], radius, Math.PI, reach, flames.engines);
		else
			for (const { at, radius, heading } of retros)
				flame(at, radius * 1.3, heading, radius * RETRO_REACH, flames.retros);
		this.stage.lights.draw();
	}

	/** The beacons of its gear, and the flames in its claws. */
	private drawLights(
		id: ShipClassId,
		ship: ShipState,
		length: number,
		width: number,
		height: number,
		framing: Framing
	): void {
		const { stage, renderer } = this;
		const view: ShipCameraView = {
			...FLAT,
			heading: framing.azimuth,
			tilt: Math.PI / 2 - framing.elevation,
			inverseDepth: PERSPECTIVE / length
		};
		const scale = length / SHIPS[id].stats.length;
		stage.within(() => {
			stage.translate(width / 2 + framing.x, height / 2 + framing.y);
			stage.zoom(scale);
			for (const [i, [x, y]] of renderer.beacons(id, ship, view).entries()) {
				const way = isCalm() ? Math.PI / 2 : performance.now() / 260 + i * 1.6;
				drawBeacon(stage.lights, x / scale, y / scale, way);
			}
			for (const { at } of renderer.burns(id, ship, view))
				drawTorch(stage.lights, at[0] / scale, at[1] / scale, 1.3);
		});
	}

	private drawShots(
		id: ShipClassId,
		project: ReturnType<typeof projector>,
		length: number,
		framing: Framing
	): void {
		const { stage, shots, renderer } = this;
		const real = SHIPS[id].stats.length;
		const scale = length / real;
		const still: ShipState = {
			shipClass: id,
			x: 0,
			y: 0,
			vx: 0,
			vy: 0,
			angle: 0,
			thrust: false,
			boost: false,
			retro: false,
			landed: null,
			jumping: false
		};
		const flash: Muzzle = (weapon, shot) => {
			const [x, y] = renderer.muzzle(id, still, weapon, shot, true, FLAT);
			return [x / scale, y / scale];
		};
		stage.within(() => {
			stage.projectEffects(this.cameraFor(project, real, length, framing), 0, 0);
			shots.addShots(stage, 0, 0);
			shots.addFlashes(stage, still, weaponSize(real), flash);
			stage.shotModels.draw(PLAIN_SUNLIGHT.from, colorLeft(PLAIN_SUNLIGHT));
			stage.lights.draw();
		});
	}

	/** Shows shots in the view at the height of the barrel closest to them, as they only know of a flat system. */
	private cameraFor(
		project: ReturnType<typeof projector>,
		real: number,
		length: number,
		{ azimuth, elevation }: Framing
	): EffectCamera {
		const { barrels } = this;
		const heightAt = (x: number, y: number) => {
			let [height, least] = [0, Infinity];
			for (const [bx, by, z] of barrels) {
				const far = Math.hypot(bx - x, by - y);
				if (far < least) [height, least] = [z, far];
			}
			return height;
		};
		const place = ({ x, y }: { x: number; y: number }): ProjectedPoint => {
			const [sx, sy, near] = project((x * 2) / real, (-y * 2) / real, heightAt(x, y));
			const depth = Math.max(0.25, 1 - near * (PERSPECTIVE / 2));
			return { x: sx, y: sy, scale: length / real / depth, depth };
		};
		const tilt = Math.PI / 2 - elevation;
		const [ct, st] = [Math.cos(tilt), Math.sin(tilt)];
		const [c, s] = [Math.cos(azimuth), Math.sin(azimuth)];
		return {
			project: place,
			segment: (from, to) => [place(from), place(to)],
			rotate: (x, y, z) => [
				c * x + s * y,
				-s * ct * x + c * ct * y + st * z,
				s * st * x - c * st * y + ct * z
			]
		};
	}
}
