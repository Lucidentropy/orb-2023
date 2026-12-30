import { ASTEROID_MATERIALS } from '$lib/data/orbitalVelocity/asteroids';
import { LOCK_KINDS, lockOf } from '$lib/data/orbitalVelocity/jamming';
import { DEFAULT_LIGHT } from '$lib/data/orbitalVelocity/lighting';
import { canCarry, hardpointsOf, type MountedWeapon } from '$lib/data/orbitalVelocity/outfits';
import { missingPieces } from '$lib/data/orbitalVelocity/salvage';
import { SHIP_ACCENTS, SHIPS } from '$lib/data/orbitalVelocity/ships';
import { SIZE_CLASSES, sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
import { outfitClass } from '$lib/data/orbitalVelocity/systemClasses';
import { HOME_SYSTEM } from '$lib/data/orbitalVelocity/systems/home';
import { weaponReach } from '$lib/data/orbitalVelocity/weaponModels';
import { rangeOf, WEAPONS } from '$lib/data/orbitalVelocity/weapons';
import { hashText } from '$lib/orbitalVelocity/random';
import { onShip, zoneAt } from '$lib/orbitalVelocity/shieldStrain';
import type {
	Asteroid,
	DamageType,
	Outfit,
	ShipClass,
	ShipClassId,
	ShipState,
	Weapon
} from '$lib/types/orbitalVelocity';
import { AsteroidRenderer } from './asteroidRenderer';
import { Crates } from './crates';
import { Effects } from './effects/effects';
import { ImpactFlares, showImpact } from './impacts';
import { colorLeft, PLAIN_SUNLIGHT } from './lighting';
import { sceneOf, type Scene } from './outfitScenes';
import { nextFrame } from './pause';
import { harms, RangeTrial, targetInTime, type RangeMeter } from './rangeTrial';
import { ShipRenderer, weaponSize, type ShipPaint, type ShownWeapon } from './shipRenderer';
import { Shots, type SeenShip, type ShotHit } from './shots';
import type { Stage } from './stage';

/** Half the length of the weapon that's shown, as a share of the view's height. */
const WEAPON_SHARE = 0.14;
/** The least and most pixels between a weapon and what it fires at. */
const GAP = [170, 300];
/** The most seconds between two shots of a weapon shown on its own. Those that take longer are hurried along. */
const PATIENCE = 2.6;
/** Seconds that the target's shield is up, and then down, for a weapon shown on its own. */
const SHIELD_CYCLE = 3.4;
/** Radius of the rock that mining tools are shown on, and seconds until there's a new one. */
const ROCK = 46;
const NEW_ROCK = 1.4;
/** The longest step the range takes at once, in seconds. */
const STEP = 1 / 60;
/** Lengths of what most weapons are shown firing at, and of what main batteries are. */
const TARGET = { usual: 96, heavy: 230 };
/** Lengths of the ships that equipment is shown on, and their share of the view. */
const HOST = { least: 60, length: 90, most: 140, fills: 0.38, near: 0.6 };
/** How long a ship that a weapon is tried on can be next to what it fires at, and hardpoints that a size class off counts as. */
const TRIAL = { longest: 1.6, perClass: 5 };
/** The most that ships in a fight are magnified, the least pixels between them, and how far apart they are for weapons that need a distance. */
const CLOSE = { zoom: 3, apart: 110, far: 240 };
/** How wide a ship is about, against its length, for one that lies across the view. */
const BEAM = 0.35;
/** Targets longer than this lie across the view, where there's more room for them. */
const BROADSIDE = 150;
/** Height of one of the lines under the ships, and the room around them, in CSS pixels. */
const METER = { line: 16, around: 8 };
const STARS = 44;

const PAINT: Record<'own' | 'other', ShipPaint> = {
	own: { accent: SHIP_ACCENTS.own, faction: SHIP_ACCENTS.own },
	other: { accent: SHIP_ACCENTS.other, faction: SHIP_ACCENTS.other }
};

const LIGHT = { sun: PLAIN_SUNLIGHT, star: null };

/** What shoots at the ship to show what stops each kind of damage. */
const ATTACKERS: Record<DamageType, keyof typeof WEAPONS> = {
	kinetic: 'autocannon',
	energy: 'laser',
	thermal: 'plasma-cannon',
	explosive: 'rocket',
	emp: 'ion-cannon'
};

const SOLD = Object.values(SHIPS).filter(({ special, notSold }) => !special && !notSold);

/** The ship closest to a length, out of those that `suits` says yes to. */
function shipNear(length: number, suits: (ship: ShipClass) => boolean = () => true): ShipClass {
	const off = ({ stats }: ShipClass) => Math.abs(stats.length - length);
	const fits = SOLD.filter(suits);
	return (fits.length ? fits : SOLD).reduce((a, b) => (off(b) < off(a) ? b : a));
}

/** The ship that the weapons shown on their own are drawn with. What's drawn is cut off at its size. */
const HOLDER = shipNear(200);

/**
 * The ship that equipment is shown on, a different one for most of them. What needs a ship built for
 * it is on the longest that is.
 */
function hostFor(outfit: Outfit): ShipClass {
	if (outfit.needs) {
		const built = SOLD.filter(({ id }) => canCarry(id, outfit));
		if (built.length) return built.reduce((a, b) => (b.stats.length > a.stats.length ? b : a));
	}
	const fits = SOLD.filter(
		({ id, stats, specs }) =>
			canCarry(id, outfit) &&
			specs.guns > 0 &&
			stats.length >= HOST.least &&
			stats.length <= HOST.most
	);
	if (fits.length) return fits[hashText(outfit.id) % fits.length];
	return shipNear(HOST.length, ({ id }) => canCarry(id, outfit));
}

/**
 * A ship to try a weapon on, with only that on it: one of about the size it's made for, with few
 * hardpoints, and not much longer than the target, or else the shortest ship that can take it. It
 * lies across the view, at `angle`, if the weapon can only fire to the side.
 */
function trialFor(outfit: Outfit, weapon: Weapon, across: number) {
	const pointFor = (id: ShipClassId) =>
		hardpointsOf(id).findIndex(({ mount }) => mount === outfit.mount);
	const able = SOLD.filter(({ id }) => canCarry(id, outfit) && pointFor(id) >= 0);
	const near = able.filter(({ stats }) => stats.length <= across * TRIAL.longest);
	const rank = (id: string | null) => SIZE_CLASSES.findIndex((size) => size.id === id);
	const wanted = rank(outfitClass(outfit));
	const off = (ship: ShipClass) =>
		near.length
			? Math.abs(rank(sizeClassOf(ship).id) - wanted) * TRIAL.perClass +
				hardpointsOf(ship.id).length
			: ship.stats.length;
	const ship = (near.length ? near : able).reduce((a, b) => (off(b) < off(a) ? b : a));
	const index = pointFor(ship.id);
	const mounted: MountedWeapon = { ...hardpointsOf(ship.id)[index], index, weapon };
	const { facing = 0, arc = Math.PI, at } = mounted;
	const angle = Math.abs(facing) > arc ? -facing : 0;
	const { length } = ship.stats;
	const [c, s, half] = [Math.cos(angle), Math.sin(angle), length / 2];
	return {
		ship,
		mounted,
		angle,
		/** Where the weapon is from its middle, to the right and toward the target. */
		aside: (at[0] * c + at[1] * s) * half,
		ahead: (at[1] * c - at[0] * s) * half
	};
}

const still = (shipClass: ShipClassId, x: number, y: number, angle = 0): ShipState => ({
	shipClass,
	x,
	y,
	vx: 0,
	vy: 0,
	angle,
	thrust: false,
	boost: false,
	retro: false,
	landed: null,
	jumping: false
});

/** Seconds a wreck takes to come apart here. */
const WRECK_SECONDS = 14;

/** What a weapon is shown being used on. */
type Mark = 'ship' | 'ally' | 'rock' | 'crate' | 'wreck' | 'missiles' | 'self';

function markOf(weapon: Weapon): Mark {
	const { turret, seeker, damage, tractor, mends, repairs, rocks } = weapon;
	if (weapon.salvage) return 'wreck';
	if (repairs) return 'self';
	if (mends) return 'ally';
	if (tractor && !weapon.pullsShips) return 'crate';
	if (turret?.intercepts || seeker?.shots) return 'missiles';
	const pushes = !damage.shield && !damage.hull && !tractor;
	return rocks || pushes || turret?.targets === 'rocks' ? 'rock' : 'ship';
}

function targetFor({ mount }: Outfit, { seeker }: Weapon): ShipClass {
	const { smallest = 0, largest = Infinity } = seeker ?? {};
	const wanted = Math.max(smallest * 1.15, mount === 'heavy' ? TARGET.heavy : TARGET.usual);
	return shipNear(
		Math.min(wanted, largest),
		({ stats, specs }) => specs.guns > 1 && stats.length >= smallest && stats.length <= largest
	);
}

const targets = new Map<string, ShipClass>();

/** The most pixels to put between a weapon on a ship and its target, less if its shots spread a lot. */
const farthest = ({ spread }: Weapon, across: number): number =>
	Math.max(GAP[0], Math.min(GAP[1] * 3, (across * BEAM) / Math.max(spread, 0.001)));

/** What a weapon on a ship is tried on: the usual target, or a smaller one if that would take too long. */
function trialTarget(outfit: Outfit, weapon: Weapon): ShipClass {
	const usual = targetFor(outfit, weapon);
	if (!harms(weapon)) return usual;
	const known = targets.get(outfit.id);
	if (known) return known;
	const least = weapon.seeker?.smallest ?? 0;
	const { length } = usual.stats;
	const smaller = SOLD.filter(
		({ stats, specs }) => specs.shield > 0 && stats.length >= least && stats.length < length
	).sort((a, b) => b.stats.length - a.stats.length);
	const [near, most] = weapon.falloff ?? [1, 1];
	const found = targetInTime([usual, ...smaller], ({ stats }) => {
		const { ship, mounted } = trialFor(outfit, weapon, stats.length);
		const far = Math.min(rangeOf(weapon) * 0.8, farthest(weapon, stats.length));
		const wide = stats.length > BROADSIDE ? stats.length / 2 : (stats.length * BEAM) / 2;
		const reach = {
			flight: flightTime(weapon, far),
			hits: weapon.homing ? 1 : Math.min(1, wide / Math.max(1, weapon.spread * far)),
			share: near + (most - near) * (far / rangeOf(weapon))
		};
		return { shooter: ship.id, mounted, reach };
	});
	targets.set(outfit.id, found);
	return found;
}

/** Seconds a shot takes to get this far, about. */
function flightTime(weapon: Weapon, far: number): number {
	const { guidance, speed, acceleration, sprint, swirl } = weapon;
	if (guidance === 'beam') return 0.06;
	if (guidance === 'bomb') return 1.6;
	if (sprint) return sprint.delay + far / sprint.speed;
	const speeding = acceleration ? Math.min(speed / acceleration, 1.5) / 2 : 0;
	return (swirl?.seconds ?? 0) + speeding + far / Math.max(speed, 1);
}

/** Everything about what's being shown now. Places are in pixels from the middle of the view, before it's zoomed. */
interface Show {
	outfit: Outfit;
	scene: Scene | null;
	mark: Mark | null;
	zoom: number;
	host: ShipState;
	mounted: MountedWeapon | null;
	/** The weapon is drawn on its own, enlarged, rather than on a ship. */
	alone: boolean;
	target: ShipState | null;
	/** Where the target belongs, and how far to each side it drifts. */
	home: { x: number; y: number; sway: number };
	rock: Asteroid | null;
	rockGone: number;
	/** What both ships have left, for a weapon that's on one. */
	trial: RangeTrial | null;
	/** Pixels the ships are moved over to make room for the lines under them. */
	over: number;
	/** Hull damage the target has taken since its shield went down. */
	hurt: number;
	/** How far it has been dragged toward the weapon. */
	dragged: number;
	t: number;
}

/** Pixels at the top, right, bottom and left. */
export type Edges = [number, number, number, number];

/**
 * Shows one outfit at a time doing what it does, with the game's own ships, shots and rocks. Weapons
 * fire up the view at something they're meant for, drawn large on their own or, with `onShips`, on a
 * ship at the size they are in flight. Equipment is shown on a ship, or as a diagram from
 * `outfitScenes.ts`.
 */
export class OutfitRange {
	private ships: ShipRenderer;
	private effects: Effects;
	private rocks: AsteroidRenderer;
	private crates = new Crates();
	private flares = new ImpactFlares();
	/** What the outfit fires, and what's fired at it. */
	private own = new Shots();
	private foe = new Shots();
	private show: Show | null = null;
	private size: [number, number] = [0, 0];
	private around: Edges = [0, 0, 0, 0];
	private disposed = false;

	constructor(
		private stage: Stage,
		private onShips = false
	) {
		this.ships = new ShipRenderer(stage, SHIPS);
		this.effects = new Effects(stage);
		this.rocks = new AsteroidRenderer(stage, {
			...HOME_SYSTEM,
			light: { ...DEFAULT_LIGHT, global: true, angle: -0.45 },
			objects: [],
			asteroids: {
				seed: 5,
				counts: { huge: 0, large: 1, medium: 1, small: 1 },
				materials: {},
				placed: []
			}
		});
	}

	get ready(): boolean {
		return this.ships.ready;
	}

	/** Loads everything it draws with. `progress` hears how far along it is, from 0 to 1. */
	async start(progress: (share: number) => void = () => {}): Promise<void> {
		const parts = [
			this.ships.start([HOLDER.id]),
			this.effects.start(),
			this.rocks.start(nextFrame),
			this.stage.blasts.start(),
			this.stage.shotModels.start()
		];
		let done = 0;
		await Promise.all(parts.map((part) => part.then(() => progress(++done / parts.length))));
	}

	/** Whether the shown weapon fires faster here than it does in the game. */
	get hurried(): boolean {
		return this.own.reloadScale < 1;
	}

	/** The lines under the ship that fires and under its target, and what state that's in. */
	get meters(): { own: RangeMeter[]; foe: RangeMeter[]; state: string } | null {
		const trial = this.show?.trial;
		return trial ? { own: trial.ownMeters, foe: trial.foeMeters, state: trial.state } : null;
	}

	/**
	 * Starts showing an outfit in a space this many CSS pixels large. There's only sky in the pixels
	 * `around` that.
	 */
	set(outfit: Outfit, w: number, h: number, around: Edges = [0, 0, 0, 0]): void {
		this.size = [w, h];
		this.around = around;
		this.own = new Shots();
		this.foe = new Shots();
		this.flares = new ImpactFlares();
		this.effects.clear();
		this.ships.keep(new Set());
		this.rocks.replace([]);
		this.crates.clear();
		const weapon = outfit.weapon && WEAPONS[outfit.weapon];
		this.show = weapon ? this.armed(outfit, weapon, w, h) : this.fitted(outfit, w, h);
	}

	/** How wide a ship with its shield up is, from side to side. */
	private breadth(id: ShipClassId): number {
		const { length } = SHIPS[id].stats;
		const ship = still(id, 0, 0);
		const along = Array.from({ length: 19 }, (_, i) => ((i - 9) / 20) * length);
		for (let x = length; x > 0; x -= length / 100)
			if (along.some((y) => this.ships.covers(ship, x, y))) return x * 2;
		return length;
	}

	private armed(outfit: Outfit, weapon: Weapon, w: number, h: number): Show {
		const mark = markOf(weapon);
		this.ships.fit('host', []);
		const base = {
			outfit,
			scene: null,
			mark,
			alone: false,
			rock: null,
			rockGone: 0,
			trial: null,
			over: 0,
			hurt: 0,
			dragged: 0,
			t: 0
		};
		const slot: MountedWeapon = { index: 0, mount: outfit.mount ?? 'gun', at: [0, 0, 0], weapon };
		if (!this.onShips) this.own.reloadScale = Math.min(1, PATIENCE / weapon.reload);
		if (mark === 'self') {
			const shipClass = hostFor(outfit).id;
			const zoom = Math.min((h * 0.42) / HOST.length, (w * 0.8) / this.breadth(shipClass));
			const home = { x: 0, y: 0, sway: 0 };
			return { ...base, zoom, host: still(shipClass, 0, 0), mounted: slot, target: null, home };
		}
		const pick = this.onShips && mark === 'ship' ? trialTarget : targetFor;
		const ship = ['ship', 'ally', 'wreck'].includes(mark) ? pick(outfit, weapon) : null;
		const across = ship?.stats.length ?? ROCK * 2;
		const broadside = across > BROADSIDE;
		const trial = this.onShips ? trialFor(outfit, weapon, across) : null;
		const breadth = trial && ship ? this.breadth(ship.id) : across;
		const deep = broadside ? (trial ? breadth : across * 0.4) : across;
		const most = this.onShips ? Math.min(GAP[1], farthest(weapon, across)) : GAP[1];
		const gap = Math.max(GAP[0], Math.min(most, rangeOf(weapon) * 0.6));
		const thrown = weapon.guidance === 'bomb';
		const fight =
			trial && new RangeTrial(trial.ship.id, trial.mounted, mark === 'ship' ? ship!.id : null);
		const lines = fight ? Math.max(fight.ownMeters.length, fight.foeMeters.length) : 0;
		const under = lines && lines * METER.line + METER.around;
		const { aside, ahead } = trial ?? { aside: 0, ahead: 0 };
		const sides = trial ? [trial.ship.stats.length, this.breadth(trial.ship.id)] : [0, 0];
		const [long, wide] = trial?.angle ? sides.reverse() : sides;
		// Weapons further back on a ship are further from the target than its nose is.
		const reaches = rangeOf(weapon) * 0.9 - (long / 2 - ahead) - deep / 2;
		const [near, distant] = weapon.falloff ?? [1, 1];
		// Some are no good up close.
		const least = distant > near || weapon.swirl ? CLOSE.far : CLOSE.apart / CLOSE.zoom;
		const far = trial ? Math.max(40, Math.min(least, reaches)) : gap;
		const sways = !!(weapon.turret || (weapon.homing && weapon.guidance !== 'torpedo'));
		const room = w - under;
		const tall = broadside || !trial ? across : breadth;
		const zoom = trial
			? Math.min(
					CLOSE.zoom,
					(h - 34) / (far + deep * 1.1 + long),
					(h - 34 - CLOSE.apart) / (deep * 1.1 + long),
					room / Math.max(tall + (sways && !broadside ? 24 : 8), wide + Math.abs(aside) * 2 + 8)
				)
			: Math.min(
					h / (far + deep * 1.15 + 90),
					w / (across * (broadside ? 1.15 : 1) + (sways ? 90 : 20))
				);
		// Where the width leaves room above and below, they're further apart, and in the middle.
		const taken = deep * 1.1 + long + 34 / zoom;
		const apart = trial
			? Math.max(far, Math.min(h / zoom - taken, reaches, farthest(weapon, across)))
			: far;
		const half = Math.min(h / 2 / zoom, trial ? (apart + taken) / 2 : Infinity);
		const top = -half;
		const reach = (h * WEAPON_SHARE) / zoom;
		const host = trial
			? still(trial.ship.id, weapon.turret ? 0 : -aside, half - long / 2 - 14 / zoom, trial.angle)
			: still(HOLDER.id, 0, half - reach - 14 / zoom);
		const mounted = trial?.mounted ?? {
			...slot,
			size: reach / weaponReach(weapon.look) / (HOLDER.stats.length / 2)
		};
		const swings = trial ? Math.min(34, (room / zoom - tall) / 2 - 2) : 34;
		const home = { x: 0, y: top + deep * 0.55 + 12 / zoom, sway: sways && !broadside ? swings : 0 };
		if (thrown) {
			// Thrown just hard enough to drift all the way there.
			const slows = weapon.shot === 'mine' ? 1.6 : 0.6;
			const speed = ((host.y - ahead - home.y) * slows) / (0.8 * (1 - Math.exp(-1.7 * slows)));
			host.vy = -speed;
		}
		const target = ship && still(ship.id, home.x, home.y, broadside ? Math.PI / 2 : Math.PI);
		const over = under / 2 / zoom;
		const show: Show = {
			...base,
			trial: fight,
			over,
			alone: !trial,
			zoom,
			host,
			mounted,
			target,
			home
		};
		if (mark === 'rock') this.newRock(show);
		if (mark === 'crate') this.newCrate(show);
		return show;
	}

	private fitted(outfit: Outfit, w: number, h: number): Show {
		const scene = sceneOf(outfit);
		const ship = hostFor(outfit);
		const { length } = ship.stats;
		const fills = scene.kind === 'sketch' ? 0.22 : this.onShips ? HOST.near : HOST.fills;
		const zoom = Math.min((h * fills) / length, (w * 0.5) / length);
		const shot = scene.kind === 'guard' || scene.kind === 'jam';
		const host = still(ship.id, 0, shot ? (h * 0.18) / zoom : 0);
		this.ships.fit('host', [outfit.id]);
		return {
			outfit,
			scene,
			mark: null,
			zoom,
			host,
			mounted: null,
			alone: false,
			target: null,
			home: { x: 0, y: 0, sway: 0 },
			rock: null,
			rockGone: 0,
			trial: null,
			over: 0,
			hurt: 0,
			dragged: 0,
			t: 0
		};
	}

	private newRock(show: Show): void {
		const { x, y } = show.home;
		show.rockGone = 0;
		show.rock = {
			x,
			y,
			radius: ROCK,
			shape: Math.floor(Math.random() * 6),
			axis: [0.25, 0.9, 0.35],
			spin: 0.12,
			phase: Math.random() * 6,
			color: ASTEROID_MATERIALS.brown
		};
		this.rocks.replace([show.rock]);
	}

	private newCrate(show: Show): void {
		const { x, y } = show.home;
		show.rockGone = 0;
		const crate = { id: 'shown', by: '', age: 0, good: 'machinery' as const, tons: 20 };
		this.crates.receive([{ ...crate, x, y, vx: 0, vy: 0 }], true, 'host');
	}

	/** Moves everything on by this many seconds. */
	step(seconds: number): void {
		const { show } = this;
		if (!show || !this.ready) return;
		for (let left = Math.min(seconds, 0.1); left > 0.0001; left -= STEP) {
			const dt = Math.min(left, STEP);
			show.t += dt;
			if (show.mounted) this.stepWeapon(show, show.mounted, dt);
			else this.stepShip(show, dt);
		}
	}

	private get shieldUp(): boolean {
		const foe = this.show?.trial?.foe;
		if (foe) return foe.shield > 0;
		return !this.show || this.show.t % (SHIELD_CYCLE * 2) < SHIELD_CYCLE;
	}

	private seen(id: string, state: ShipState, more: Partial<SeenShip> = {}): SeenShip {
		const size = SHIPS[state.shipClass].stats.length;
		return { id, x: state.x, y: state.y, vx: state.vx, vy: state.vy, size, hostile: true, ...more };
	}

	private stepWeapon(show: Show, mounted: MountedWeapon, dt: number): void {
		const { own, foe, rocks, ships } = this;
		const { weapon } = mounted;
		const { host, target, home, mark, t, zoom, trial } = show;
		const shielded = this.shieldUp;
		if (target) {
			const pace = 0.9;
			target.x = home.x + Math.sin(t * pace) * home.sway;
			target.vx = Math.cos(t * pace) * pace * home.sway;
			show.dragged *= Math.exp(-dt * 0.8);
			target.y = home.y + show.dragged;
			if (shielded) show.hurt = 0;
			own.ships = [
				this.seen('target', target, {
					hostile: mark !== 'ally',
					mend: mark === 'ally',
					shielded: mark !== 'ally' && shielded
				})
			];
			own.locked = mark === 'ally' ? null : 'target';
		}
		own.ignoreRocks = mark !== 'rock';
		own.owner = 'host';
		if (mark === 'missiles') {
			this.attack(show, { ...WEAPONS.missile, speed: 260, acceleration: 260, reload: 0.9 }, dt, 24);
			// Left alone until they're well into the view.
			own.threats = foe.flying().filter(({ y }) => y > (-this.size[1] / zoom) * 0.24);
		}
		if (mark === 'rock') {
			const whole = rocks.within(home.x, home.y, 30).some(({ radius }) => radius > ROCK * 0.8);
			show.rockGone = whole ? 0 : show.rockGone + dt;
			if (show.rockGone > NEW_ROCK) this.newRock(show);
		}
		if (mark === 'crate') {
			const reach = SHIPS[host.shipClass].stats.length / 2;
			this.crates.step(dt, { ...host, reach, pull: 0 }, true, () => Infinity);
			show.rockGone = this.crates.count ? 0 : show.rockGone + dt;
			if (show.rockGone > NEW_ROCK) this.newCrate(show);
			own.haul = this.crates.crates[0] ?? null;
		}
		if (mark === 'wreck' && target) {
			const left = 1 - (t % WRECK_SECONDS) / WRECK_SECONDS;
			const count = ships.piecesOf('target', target).length;
			const gone = missingPieces('range', count, left);
			ships.wreck('target', { damage: 0.7, dark: true, loose: new Map(), gone, burning: 0.4 });
			const { length } = SHIPS[target.shipClass].stats;
			own.wreck = { x: target.x + Math.sin(t * 1.3) * length * 0.2, y: target.y, size: length };
		} else own.wreck = null;
		// A tractor beam lets go now and then, or there'd be nothing left to pull. A few bots are enough.
		const rests = weapon.tractor && t % 5 > 3.4;
		const enough = mark === 'self' && own.inFlight >= 3;
		const covers = (x: number, y: number) =>
			target && ships.covers(target, x - target.x, y - target.y, shielded && mark !== 'ally')
				? 'target'
				: null;
		const fires = !rests && !enough && (trial?.firing ?? true);
		if (trial) own.reloadScale = trial.reloadScale;
		own.finder = covers;
		const trigger = { guns: fires, secondaries: fires, loaded: trial?.loaded };
		own.fire(host, [mounted], trigger, dt, rocks, (shown, shot) =>
			mark === 'self' ? [0, 0] : this.muzzle(show, shown, shot)
		);
		if (trial?.step(own, dt, !own.inFlight)) return this.startOver();
		const hits = own.step(dt, rocks, covers);
		for (const hit of hits) {
			if (weapon.mends || weapon.repairs) continue;
			if (weapon.salvage) {
				if (Math.random() < 0.4) showImpact(this.effects, hit, 'hull');
				continue;
			}
			if (hit.hauls) {
				this.crates.haul(this.crates.crates[0], weapon.tractor ?? 0);
				continue;
			}
			if (weapon.pullsShips) show.dragged = Math.min(60, show.dragged + 1.6);
			const struck = hit.ship && target && trial ? this.strike(trial, target, hit) : null;
			if (!hit.weapon.damage.shield && !hit.weapon.damage.hull) continue;
			const on = hit.rock ? 'rock' : (struck ?? (hit.ship && shielded ? 'shield' : 'hull'));
			showImpact(this.effects, hit, on);
			if (!hit.ship || !target || on === 'rock') continue;
			this.flares.add(hit, on);
			const { x, y } = hit;
			if (on === 'shield')
				ships.hitShield('target', target, x - target.x, y - target.y, 0.6, hit.weapon);
			else show.hurt += hit.weapon.damage.hull * hit.share;
		}
	}

	private strike(trial: RangeTrial, target: ShipState, { x, y, weapon, share }: ShotHit) {
		const half = SHIPS[target.shipClass].stats.length / 2;
		const zone = zoneAt(...onShip(target.angle, half, x - target.x, y - target.y));
		return trial.hit(weapon, share, zone);
	}

	/** A fresh target for a cool ship. */
	private startOver(): void {
		this.own = new Shots();
		if (this.show) this.show.dragged = 0;
	}

	/** Fires at the shown ship or weapon from the top of the view. */
	private attack(show: Show, weapon: Weapon, dt: number, around: number): void {
		const { foe, rocks } = this;
		const { host, zoom } = show;
		const [w, h] = this.size;
		const from = still(HOLDER.id, 0, -(h / 2 + this.around[0]) / zoom - 20, Math.PI);
		// Guided ones start from either side, so one that loses its target goes by it.
		const swing = Math.sin(show.t * 2.3);
		const aside = (w / zoom) * (weapon.homing ? Math.sign(swing) * 0.3 : swing * 0.04);
		foe.ignoreRocks = true;
		foe.locked = 'host';
		foe.fire(from, [{ index: 0, mount: 'gun', at: [0, 0, 0], weapon }], true, dt, rocks, () => [
			aside,
			0
		]);
		const guard = show.scene?.kind === 'guard' ? show.scene : null;
		const shielded = guard ? guard.shield : true;
		const jam =
			show.scene?.kind === 'jam'
				? Object.fromEntries(LOCK_KINDS.map((kind) => [kind, 4]))
				: undefined;
		foe.ships = [this.seen('host', host, { shielded, jam })];
		const hits = foe.step(dt, rocks, (x, y) => {
			const inside = show.alone
				? Math.hypot(x - host.x, y - host.y) < around / zoom
				: this.ships.covers(host, x - host.x, y - host.y, shielded);
			return inside ? 'host' : null;
		});
		for (const hit of hits) {
			if (!hit.ship) continue;
			const on = shielded ? 'shield' : 'hull';
			showImpact(this.effects, hit, on);
			this.flares.add(hit, on);
			if (on === 'shield' && !show.alone)
				this.ships.hitShield('host', host, hit.x - host.x, hit.y - host.y, 0.6, hit.weapon);
		}
	}

	private stepShip(show: Show, dt: number): void {
		const { scene, outfit, host, t } = show;
		const { effects } = outfit;
		if (scene?.kind === 'guard') {
			const [type = 'kinetic'] = Object.keys(effects.resist ?? {}) as DamageType[];
			const all = Object.keys(effects.resist ?? {}) as DamageType[];
			const now = all[Math.floor(t / 4) % all.length] ?? (scene.shield ? 'energy' : type);
			this.attack(show, WEAPONS[ATTACKERS[now]], dt, 0);
		} else if (scene?.kind === 'jam') {
			const kinds = LOCK_KINDS.filter((kind) => effects.jam?.[kind]);
			const kind = kinds[Math.floor(t / 3) % kinds.length];
			const guided = Object.values(WEAPONS).find(
				(weapon) => weapon.homing && weapon.secondary && !weapon.salvo && lockOf(weapon) === kind
			);
			const weapon = guided ?? WEAPONS.missile;
			const slow = { speed: 260, acceleration: 260, reload: 1.1, sprint: undefined };
			this.attack(show, { ...weapon, ...slow, homing: 2.4 }, dt, 0);
		} else if (scene?.kind === 'mend') {
			const bots = WEAPONS['repair-bot'];
			const slot: MountedWeapon = { index: 0, mount: 'secondary', at: [0, 0, 0], weapon: bots };
			this.own.owner = 'host';
			this.own.fire(host, [slot], this.own.inFlight < 3, dt, this.rocks, () => [0, 0]);
			this.own.step(dt, this.rocks);
		} else if (scene?.kind === 'fly') this.fly(show, scene.how, dt);
		else if (scene?.kind === 'jump') {
			host.vy = scene.moving ? -SHIPS[host.shipClass].stats.maxSpeed * 0.8 : 0;
			host.y += host.vy * dt;
		}
	}

	/** Flies the ship around in a way that shows what an engine does. */
	private fly({ host, outfit, t }: Show, how: (Scene & { kind: 'fly' })['how'], dt: number): void {
		const { stats } = SHIPS[host.shipClass];
		const { effects } = outfit;
		const at = t % 5;
		host.boost = how === 'boost' && at > 1.8;
		host.thrust = how === 'retro' || how === 'damp' ? at < 2 : true;
		host.retro = how === 'retro' && at >= 2 && Math.hypot(host.vx, host.vy) > 6;
		const top = stats.maxSpeed * (host.boost ? 1.8 : 1) * (1 + (effects.speed ?? 0));
		const push = stats.acceleration * (host.boost ? 3 : 1) * (1 + (effects.acceleration ?? 0));
		if (how === 'nose') host.angle = [0, 1.9, -0.7, 3][Math.floor(t / 1.25) % 4];
		else if (how === 'turn')
			host.angle +=
				stats.turnRate * (1 + (effects.turning ?? 0)) * Math.sign(Math.sin(t * 1.6)) * dt;
		else if (how === 'click') host.angle = Math.sin(t * 0.8) * 1.2;
		else host.angle = Math.sin(t * 0.7) * 0.25;
		const [ax, ay] = [Math.sin(host.angle), -Math.cos(host.angle)];
		if (how === 'nose' || how === 'click') [host.vx, host.vy] = [ax * top * 0.8, ay * top * 0.8];
		else if (host.thrust) {
			host.vx += ax * push * dt;
			host.vy += ay * push * dt;
		} else if (how === 'retro' || how === 'damp') {
			const slows = Math.exp(-dt * (how === 'retro' ? 2.4 : 1.2));
			host.vx *= slows;
			host.vy *= slows;
		}
		const over = Math.hypot(host.vx, host.vy) / top;
		if (over > 1) {
			host.vx /= over;
			host.vy /= over;
		}
		host.x += host.vx * dt;
		host.y += host.vy * dt;
	}

	/** The weapon's holder without the speed that its bombs are thrown with, which would lean it. */
	private aimed(host: ShipState): ShipState {
		return { ...host, vx: 0, vy: 0 };
	}

	/** Where the end of the shown weapon's barrel is, from the middle of what holds it. */
	private muzzle({ alone, host }: Show, shown: ShownWeapon, shot: number, drawn = false) {
		return this.ships.muzzle(alone ? 'weapon' : 'host', this.aimed(host), shown, shot, drawn);
	}

	/**
	 * Goes on until there's something to see, for a picture that doesn't move: a shot on its way, or
	 * equipment partway through what it does.
	 */
	pose(outfit: Outfit, w: number, h: number, around?: Edges): void {
		this.set(outfit, w, h, around);
		const { show } = this;
		if (!show) return;
		const { mounted, host, home, mark } = show;
		// Things being shot at are caught at the first shots, before the hits pile up.
		let wait = show.scene?.kind === 'guard' || show.scene?.kind === 'jam' ? 0.8 : 2.2;
		if (mounted) {
			if (mark === 'missiles') wait = 1.1;
			for (let t = 0; t < 4 && !this.own.busy; t += STEP) this.step(STEP);
			if (mark !== 'missiles' && mark !== 'self')
				wait = flightTime(mounted.weapon, host.y - home.y) * 0.45;
			const { salvo } = mounted.weapon;
			if (salvo) wait = Math.max(wait, salvo.count * salvo.gap * 0.7);
		}
		for (let t = 0; t < wait; t += STEP) this.step(STEP);
		show.trial?.reset();
	}

	/** Draws the view, `scale` canvas pixels for each CSS pixel. Marks go on `ctx`, a canvas over it. */
	draw(scale: number, ink: string, ctx: CanvasRenderingContext2D | null, dt: number): void {
		this.stage.begin(scale);
		this.paint(ink, ctx, dt);
	}

	/** Draws the view with the stage as it's set, without particles or marks if `dt` is null. */
	paint(ink: string, ctx: CanvasRenderingContext2D | null, dt: number | null): void {
		const { show, stage, ships, effects, own, foe } = this;
		const [w, h] = this.size;
		if (!show || !this.ready) return;
		const { host, mounted, alone, target, zoom, scene, mark, t } = show;
		const [above, right, below, left] = this.around;
		const [wide, tall] = [(w + left + right) / zoom, (h + above + below) / zoom];
		// Ships that fly somewhere stay in the middle, with the stars going by.
		const follows = scene?.kind === 'fly' || scene?.kind === 'jump';
		const [midX, midY] = follows ? [host.x, host.y] : [show.over, 0];
		const camX = midX + (right - left) / 2 / zoom;
		const camY = midY + (below - above) / 2 / zoom;
		const [cx, cy] = [wide / 2 - camX, tall / 2 - camY];
		const showsShip = mounted ? !alone : scene?.kind !== 'sketch' || scene.ship;
		const held = mounted && { aim: own.aimOf(mounted.index), recoil: own.recoilOf(mounted.index) };
		stage.within(() => {
			stage.zoom(zoom);
			this.stars(wide, tall, camX, camY, host);
			stage.lights.draw();
			if (mark === 'rock') this.rocks.draw(camX, camY, wide, tall);
			if (dt !== null) {
				effects.begin(camX, camY, wide, tall);
				const now = performance.now();
				if (showsShip && scene?.kind !== 'hide')
					ships.exhaust(effects, 'host', mounted ? this.aimed(host) : host);
				own.smoke(effects, now, dt);
				foe.smoke(effects, now, dt);
				effects.draw();
			}
			if (target) this.drawTarget(show, target, cx, cy);
			if (showsShip)
				this.drawHost(show, cx, cy, mounted && mark !== 'self' ? [{ ...mounted, ...held! }] : []);
			else if (mounted) {
				const shown: ShownWeapon = {
					...mounted,
					mount: mounted.mount === 'secondary' ? 'gun' : mounted.mount,
					...held!,
					...(mounted.mount === 'secondary' && { aim: 0 })
				};
				stage.within(() => {
					stage.translate(cx + host.x, cy + host.y);
					ships.draw('weapon', this.aimed(host), 0, 0, PAINT.own, LIGHT, [shown], mounted.size);
				});
			}
			this.crates.addModels(stage, cx, cy, zoom, false);
			own.addShots(stage, cx, cy);
			foe.addShots(stage, cx, cy);
			this.flares.draw(stage.lights, cx, cy);
			if (mounted && mark !== 'self')
				stage.within(() => {
					stage.translate(cx + host.x, cy + host.y);
					own.addFlashes(
						stage,
						this.aimed(host),
						alone
							? ((h * WEAPON_SHARE) / zoom) * 0.5
							: weaponSize(SHIPS[host.shipClass].stats.length),
						(shown, shot) => this.muzzle(show, shown, shot, !alone)
					);
				});
			stage.shotModels.draw(PLAIN_SUNLIGHT.from, colorLeft(PLAIN_SUNLIGHT));
			stage.blasts.draw();
			stage.lights.draw();
		});
		if (!ctx) return;
		ctx.translate(left, above);
		if (scene?.kind === 'sketch') scene.draw({ ctx, w, h, t, ink, outfit: show.outfit });
		else if (scene?.kind === 'fly' && (scene.how === 'click' || scene.how === 'gather'))
			this.markFlight(ctx, scene.how, w, h, t, ink);
	}

	private drawTarget(show: Show, target: ShipState, cx: number, cy: number): void {
		const { ships, stage } = this;
		const { mark, t, hurt } = show;
		const foe = show.trial?.foe;
		const { specs } = SHIPS[target.shipClass];
		const shielded = this.shieldUp && mark !== 'ally';
		// An ally starts out battered, and is mended until it starts over.
		const damage =
			mark === 'ally'
				? 0.6 * Math.max(0, 1 - (t % 6) / 4)
				: foe
					? 1 - foe.health / foe.hull
					: Math.min(0.55, hurt / Math.max(specs.health, 1));
		ships.wreck('target', damage > 0.02 ? { damage, dark: !!foe?.derelict } : null);
		ships.strainShield('target', foe?.strain.heat ?? null, shielded);
		stage.within(() => {
			stage.translate(cx + target.x, cy + target.y);
			ships.draw(
				'target',
				target,
				0,
				0,
				mark === 'ally' ? PAINT.own : PAINT.other,
				LIGHT,
				undefined
			);
		});
	}

	private drawHost(show: Show, cx: number, cy: number, armed: ShownWeapon[]): void {
		const { ships, stage } = this;
		const { scene, host, outfit, t, mark } = show;
		const { length } = SHIPS[host.shipClass].stats;
		let [solid, scale, lift] = [1, 1, 0];
		if (scene?.kind === 'hide') {
			const [seconds, out, back, fade] = scene.quick ? [5, 1, 3.8, 0.35] : [6, 1.2, 4.6, 1.2];
			const at = t % seconds;
			const gone = Math.min(1, Math.max(0, (at - out) / fade));
			solid = Math.max(0.12, 1 - gone + Math.min(1, Math.max(0, (at - back) / 0.9)));
			solid = Math.min(1, solid);
		}
		if (scene?.kind === 'jump') {
			const seconds = 1.6 + 2 * (outfit.effects.jumpTime ?? 1);
			const at = t % seconds;
			const charge = Math.min(1, at / (seconds - 1.2));
			const away = Math.max(0, (at - (seconds - 1.2)) / 0.35);
			lift = away ** 2 * length * 3;
			solid = away > 1.2 ? 0 : Math.min(1, at * 3);
			scale = 1 + Math.min(0.4, away * 0.4);
			stage.lights.glow(
				cx + host.x,
				cy + host.y - lift,
				length * (0.4 + charge * 0.9),
				[0.4, 0.7, 1],
				away > 1.2 ? 0 : charge * 0.6
			);
			if (away > 0 && away < 2)
				stage.lights.add(
					'haze',
					cx + host.x,
					cy + host.y - lift,
					cx + host.x,
					cy + host.y + length,
					length * 0.16,
					[0.5, 0.8, 1],
					Math.max(0, 1.4 - away)
				);
			stage.lights.draw();
		}
		const mending = scene?.kind === 'mend' || mark === 'self';
		const hurt = mending ? 0.55 * Math.max(0, 1 - (t % 8) / 6.5) : 0;
		ships.wreck('host', hurt > 0.02 ? { damage: hurt, dark: false } : null);
		const places: [number, number, string][] = [[0, 0, 'host']];
		if (scene?.kind === 'hide' && scene.escorts)
			places.push([-length * 0.95, length * 0.6, 'left'], [length * 0.95, length * 0.6, 'right']);
		for (const [x, y, id] of places)
			stage.within(() => {
				stage.translate(cx + host.x + x, cy + host.y + y - lift);
				stage.zoom(scale * (id === 'host' ? 1 : 0.7));
				stage.alpha = solid;
				ships.draw(
					id,
					show.mounted ? this.aimed(host) : host,
					0,
					0,
					PAINT.own,
					LIGHT,
					armed.length ? armed : undefined
				);
			});
	}

	/** Stars behind everything, which streak past a ship that's moving. */
	private stars(w: number, h: number, x: number, y: number, { vx, vy }: ShipState): void {
		const { lights } = this.stage;
		const moving = this.show?.scene?.kind === 'fly' || this.show?.scene?.kind === 'jump';
		const wrap = (value: number, size: number) => ((value % size) + size) % size;
		const { zoom } = this.show!;
		for (let i = 0; i < STARS; i++) {
			const deep = 0.35 + 0.65 * ((i * 0.618) % 1);
			const sx = wrap(i * 0.7548 * w * 7 - x * deep, w);
			const sy = wrap(i * 0.5698 * h * 7 - y * deep, h);
			const [tx, ty] = moving ? [vx * 0.09 * deep, vy * 0.09 * deep] : [0, 0];
			lights.add(
				'line',
				sx,
				sy,
				sx + tx,
				sy + ty,
				(0.5 + deep * 0.4) / zoom,
				[0.6, 0.75, 1],
				deep * 0.5
			);
		}
	}

	/** Where a click sends the ship, or the gas a scoop takes in. */
	private markFlight(
		ctx: CanvasRenderingContext2D,
		how: 'click' | 'gather',
		w: number,
		h: number,
		t: number,
		ink: string
	): void {
		ctx.strokeStyle = ink;
		ctx.fillStyle = ink;
		if (how === 'click') {
			const angle = Math.sin(t * 0.8 + 0.4) * 1.2;
			const [x, y] = [w / 2 + Math.sin(angle) * h * 0.4, h / 2 - Math.cos(angle) * h * 0.4];
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.arc(x, y, 7 + (t % 1) * 9, 0, Math.PI * 2);
			ctx.globalAlpha = 1 - (t % 1);
			ctx.stroke();
			ctx.globalAlpha = 1;
			ctx.beginPath();
			ctx.arc(x, y, 3, 0, Math.PI * 2);
			ctx.fill();
			return;
		}
		for (let i = 0; i < 26; i++) {
			const through = ((t * 0.7 + i * 0.381) % 1) ** 2;
			const from = w / 2 + (((i * 0.618) % 1) - 0.5) * w * 0.9;
			ctx.globalAlpha = 0.7 * Math.min(1, through * 6) * (1 - through);
			ctx.beginPath();
			ctx.arc(from + (w / 2 - from) * through, (h / 2) * through, 2.2, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.globalAlpha = 1;
	}

	dispose(): void {
		if (this.disposed) return;
		this.disposed = true;
		this.show = null;
		this.ships.dispose();
		this.effects.dispose();
		this.rocks.dispose();
	}
}
