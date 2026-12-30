import { BLAST_EMBERS, BLAST_SMOKE, SHOT_SPARKS } from '$lib/data/orbitalVelocity/weaponEffects';
import { WEAPONS } from '$lib/data/orbitalVelocity/weapons';
import { breakupSeconds, leavesHulk, missingPieces } from '$lib/data/orbitalVelocity/salvage';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { bigEnough } from '$lib/data/orbitalVelocity/sizeClasses';
import type { LinearColor, ShipState, Weapon } from '$lib/types/orbitalVelocity';
import { rotation } from './debris';
import type { Effects } from './effects/effects';
import type { LoosePiece, ShipRenderer } from './shipRenderer';
import { drawBoom, type DrawnBoom } from './shotDrawing';
import type { Stage } from './stage';

/** How much of a ship's hull is holes and burns at the first scratch, and with no hull left. */
const SCARS: [number, number] = [0.015, 0.3];
/** The share of its hull a ship has left when it starts to spark, smoke and burn. */
const SPARKING = 0.75;
const SMOKING = 0.55;
const BURNING = 0.3;
const POPPING = 0.15;
/** How much of a derelict's hull is holes and burns. */
const DERELICT_DAMAGE = 0.38;
/** Seconds the pieces left over from a ship float around before they're gone, and the last of those they fade over. */
const REMAINS_SECONDS = 16;
const REMAINS_FADE = 5;
/** The chance a ship leaves pieces behind rather than going up altogether. */
const LEAVES_PIECES = 0.65;
/** The share of pieces that come off before the last blast, and that are left after it. */
const EARLY_PIECES = 0.4;
const KEPT_PIECES = 0.7;
/** Share of their speed away from the wreck that loose pieces lose each second. */
const PIECE_DRAG = 0.4;

/** Escape pods leave a capital ship from this many seconds before its last blast until just before it. */
const PODS = { from: 4.2, until: 0.25, least: 14, every: 14, most: 80, inAll: 200 };
/** How a pod flies: how hard it's thrown out, how fast it speeds up, and the seconds it's seen for. */
const POD_FLIGHT = { kick: 120, acceleration: 230, seconds: [2.2, 4], fades: 0.6 };
const POD_PAINT: LinearColor = [1, 0.72, 0.4];
const POD_FLAME: LinearColor = [1, 0.62, 0.28];

const FIRE: LinearColor = [1, 0.45, 0.12];
const SMOKE: LinearColor = [0.16, 0.15, 0.14];
const SPARK: LinearColor = [1, 0.72, 0.38];
const ARC: LinearColor = [0.7, 0.85, 1];
/** The weapon a ship's own explosions are drawn as. */
const BLAST: Weapon = { ...WEAPONS['flak-turret'], color: [1, 0.55, 0.2] };
const FLASH: Weapon = { ...BLAST, type: 'energy', color: [1, 0.92, 0.8] };
/** The red flash of a ship failing: when its power goes, and again just before its last blast. */
const FAILING: Weapon = { ...BLAST, type: 'energy', color: [1, 0.06, 0.03] };
/** Seconds before the last blast that the red flash comes. */
const FAIL_WARNING = 0.45;

/** How a blast of this size fades, as the weapons' blasts do. */
const boomSeconds = (blast: number) => 0.6 + blast / 220;

/** A place on a ship, in pixels to its right and toward its nose from its middle. */
interface Spot {
	right: number;
	ahead: number;
}

interface Piece {
	/** Its place in the renderer's list. */
	index: number;
	x: number;
	y: number;
	vx: number;
	vy: number;
	axis: number[];
	angle: number;
	spin: number;
	/** Seconds into the breakup it comes off, or null once it's loose. */
	at: number | null;
	/** Where it is on the ship until then. */
	on: Spot;
	/** Seconds it's still on fire for. */
	burning: number;
	radius: number;
}

interface Pod {
	x: number;
	y: number;
	vx: number;
	vy: number;
	angle: number;
	age: number;
	seconds: number;
	size: number;
	seed: number;
}

interface Wreck {
	ship: ShipState;
	length: number;
	/** A ship still shown as wrecked once its remains have faded is `gone`, so that it doesn't go up again. */
	phase: 'damaged' | 'derelict' | 'breaking' | 'remains' | 'gone';
	hull: number;
	since: number;
	seconds: number;
	spots: Spot[];
	pieces: Piece[];
	/** Whether what's left of it after the last blast is still there. */
	leaves: boolean;
	/** Whether its hull stays behind as a wreck, which is drawn elsewhere, and only the rest flies off. */
	hulk: boolean;
	seen: boolean;
	/** Whether it has flashed red ahead of its last blast. */
	warned: boolean;
	/** How many escape pods have left it. */
	pods: number;
}

const random = (low: number, high: number) => low + Math.random() * (high - low);
const happens = (perSecond: number, dt: number) => Math.random() < perSecond * dt;

/**
 * What damage looks like on ships, and how they go: smoke, sparks and fire as the hull wears down,
 * a dark derelict once it's gone, then blasts and pieces coming off until a last big one. All of it
 * is only how things look. Whether a ship is derelict or breaking up is decided elsewhere.
 */
export class Wrecks {
	private wrecks = new Map<string, Wreck>();
	private booms: DrawnBoom[] = [];
	private pods: Pod[] = [];

	constructor(private renderer: ShipRenderer) {}

	/**
	 * Keeps up with a ship that is damaged, derelict or breaking up, for this frame. `hull` is the
	 * share it has left. A ship that stops being shown is forgotten.
	 */
	show(id: string, ship: ShipState, hull: number, down: 'derelict' | 'wrecked' | null): void {
		let wreck = this.wrecks.get(id);
		if (!wreck) {
			if (hull >= 1 && !down) return;
			wreck = {
				ship,
				length: SHIPS[ship.shipClass].stats.length,
				phase: 'damaged',
				hull,
				since: 0,
				seconds: 0,
				spots: [],
				pieces: [],
				leaves: leavesHulk(ship.shipClass) || Math.random() < LEAVES_PIECES,
				hulk: leavesHulk(ship.shipClass),
				seen: true,
				warned: false,
				pods: 0
			};
			this.wrecks.set(id, wreck);
		}
		if (wreck.phase === 'remains' || wreck.phase === 'gone') {
			wreck.seen = true;
			return;
		}
		Object.assign(wreck, { ship, hull, seen: true });
		if (down === 'wrecked' && wreck.phase !== 'breaking') this.breakUp(id, wreck);
		else if (down === 'derelict' && wreck.phase === 'damaged') {
			wreck.phase = 'derelict';
			wreck.since = 0;
			this.failFlash(wreck, 0.8);
		} else if (!down && wreck.phase !== 'damaged') wreck.phase = 'damaged';
	}

	/** Forgets a ship altogether, as when it's put back together. */
	forget(id: string): void {
		this.wrecks.delete(id);
		this.renderer.wreck(id, null);
	}

	clear(): void {
		for (const id of this.wrecks.keys()) this.renderer.wreck(id, null);
		this.wrecks.clear();
		this.booms = [];
		this.pods = [];
	}

	/** Every ship it's keeping up with, so the renderer keeps their looks. */
	ids(): string[] {
		return [...this.wrecks.keys()];
	}

	isBreaking(id: string): boolean {
		return this.wrecks.get(id)?.phase === 'breaking';
	}

	/** Where a ship that went up is by now, while its pieces are still around. */
	lastPlace(id: string): ShipState | null {
		const wreck = this.wrecks.get(id);
		return wreck?.phase === 'remains' ? wreck.ship : null;
	}

	/** What's left of ships that are gone, to draw where they are. */
	remains(): [string, ShipState][] {
		return [...this.wrecks].flatMap(([id, { phase, leaves, ship }]) =>
			phase === 'remains' && leaves ? [[id, ship]] : []
		);
	}

	/** Places on the hull for fires and sparks, picked once per ship. */
	private spotsOf(wreck: Wreck): Spot[] {
		if (wreck.spots.length) return wreck.spots;
		const half = wreck.length / 2;
		const wanted = Math.min(12, 4 + Math.round(wreck.length / 40));
		const { angle } = wreck.ship;
		for (let tries = 0; tries < 80 && wreck.spots.length < wanted; tries++) {
			const spot = { right: random(-0.7, 0.7) * half, ahead: random(-0.9, 0.9) * half };
			const [dx, dy] = this.offset(spot, angle);
			if (this.renderer.covers(wreck.ship, dx, dy)) wreck.spots.push(spot);
		}
		if (!wreck.spots.length) wreck.spots.push({ right: 0, ahead: 0 });
		return wreck.spots;
	}

	/** Where a spot on a ship turned to `angle` is, in pixels from its middle. */
	private offset({ right, ahead }: Spot, angle: number): [number, number] {
		const [s, c] = [Math.sin(angle), Math.cos(angle)];
		return [c * right + s * ahead, s * right - c * ahead];
	}

	private placeOf(wreck: Wreck, spot: Spot): { x: number; y: number } {
		const [dx, dy] = this.offset(spot, wreck.ship.angle);
		return { x: wreck.ship.x + dx, y: wreck.ship.y + dy };
	}

	private anySpot(wreck: Wreck): { x: number; y: number } {
		const spots = this.spotsOf(wreck);
		return this.placeOf(wreck, spots[Math.floor(Math.random() * spots.length)]);
	}

	/** A blast of light, embers and smoke. */
	boom(effects: Effects, x: number, y: number, blast: number, vx = 0, vy = 0): void {
		const seconds = boomSeconds(blast);
		this.booms.push({ x, y, weapon: BLAST, blast, left: seconds, seconds, seed: Math.random() });
		effects.burst(BLAST_EMBERS, {
			x,
			y,
			vx,
			vy,
			color: FIRE,
			count: Math.min(120, 8 + blast * 0.5),
			speed: 70 + blast * 2,
			size: 0.7 + blast / 120
		});
		effects.burst(BLAST_SMOKE, {
			x,
			y,
			vx,
			vy,
			color: SMOKE,
			count: Math.min(50, 3 + blast * 0.25),
			speed: 25 + blast * 0.7,
			size: 0.5 + blast / 80
		});
	}

	/** A bright red flash over the whole ship, `strength` times its usual size. */
	private failFlash(wreck: Wreck, strength: number): void {
		const { x, y } = wreck.ship;
		const blast = Math.min(700, Math.max(90, wreck.length * 1.4)) * strength;
		const flash = { x, y, weapon: FAILING, flash: true };
		this.booms.push({ ...flash, blast, left: 0.6, seconds: 0.6 });
		this.booms.push({ ...flash, blast: blast * 0.5, left: 0.25, seconds: 0.25 });
	}

	private breakUp(id: string, wreck: Wreck): void {
		wreck.phase = 'breaking';
		wreck.since = 0;
		wreck.warned = false;
		wreck.pods = 0;
		wreck.seconds = breakupSeconds(wreck.length);
		const centers = this.renderer.piecesOf(id, wreck.ship);
		const { x, y, vx, vy, angle } = wreck.ship;
		const [s, c] = [Math.sin(angle), Math.cos(angle)];
		const off = wreck.hulk ? missingPieces(id, centers.length, 1) : null;
		const pieces = centers.map(({ x: dx, y: dy, radius }, index) => {
			const z = random(-1, 1);
			const around = random(0, Math.PI * 2);
			const flat = Math.sqrt(1 - z * z);
			return {
				index,
				x: x + dx,
				y: y + dy,
				vx,
				vy,
				axis: [Math.cos(around) * flat, z, Math.sin(around) * flat],
				angle: 0,
				spin: random(0.6, 2.4) * (Math.random() < 0.5 ? -1 : 1),
				at: Math.random() < EARLY_PIECES ? random(0.15, 0.9) * wreck.seconds : wreck.seconds,
				on: { right: c * dx + s * dy, ahead: s * dx - c * dy },
				burning: 0,
				radius
			};
		});
		wreck.pieces = off ? pieces.filter(({ index }) => off.has(index)) : pieces;
	}

	/** Sends out the escape pods that should have left a capital ship by now, off to both sides of it. */
	private bail(wreck: Wreck): void {
		const { ship, length, seconds, since } = wreck;
		if (!bigEnough(SHIPS[ship.shipClass], 'capital')) return;
		const start = Math.max(0, seconds - PODS.from);
		const share = Math.min(1, (since - start) / (seconds - PODS.until - start));
		if (share <= 0) return;
		const all = Math.min(PODS.most, PODS.least + Math.round(length / PODS.every));
		for (; wreck.pods < Math.floor(all * share); wreck.pods++) {
			if (this.pods.length >= PODS.inAll) continue;
			const spots = this.spotsOf(wreck);
			const spot = spots[Math.floor(Math.random() * spots.length)];
			const side = spot.right < 0 || (!spot.right && Math.random() < 0.5) ? -1 : 1;
			const angle = ship.angle + side * (Math.PI / 2 + random(-0.7, 0.7));
			const kick = POD_FLIGHT.kick * random(0.6, 1.4);
			this.pods.push({
				...this.placeOf(wreck, { ...spot, ahead: spot.ahead + random(-0.08, 0.08) * length }),
				vx: ship.vx + Math.sin(angle) * kick,
				vy: ship.vy - Math.cos(angle) * kick,
				angle,
				age: 0,
				seconds: random(POD_FLIGHT.seconds[0], POD_FLIGHT.seconds[1]),
				size: random(0.8, 1.2) * (8 + length / 130),
				seed: Math.random()
			});
		}
	}

	private flyPods(dt: number): void {
		if (!this.pods.length) return;
		for (const pod of this.pods) {
			pod.age += dt;
			pod.angle += Math.sin(pod.age * 3 + pod.seed * 6.28) * 0.25 * dt;
			const push = POD_FLIGHT.acceleration * (0.7 + pod.seed * 0.6) * dt;
			pod.vx += Math.sin(pod.angle) * push;
			pod.vy -= Math.cos(pod.angle) * push;
			pod.x += pod.vx * dt;
			pod.y += pod.vy * dt;
		}
		this.pods = this.pods.filter(({ age, seconds }) => age < seconds);
	}

	/** Lets a piece fly off from the middle of the ship, at about `speed` pixels per second. */
	private loosen(piece: Piece, wreck: Wreck, speed: number): void {
		const [dx, dy] = [piece.x - wreck.ship.x, piece.y - wreck.ship.y];
		const far = Math.hypot(dx, dy) || 1;
		const out = random(0.5, 1.3) * speed;
		const way = Math.atan2(dy, dx) + random(-0.5, 0.5);
		piece.vx += Math.cos(way) * out * (far > 1 ? 1 : 0.3);
		piece.vy += Math.sin(way) * out * (far > 1 ? 1 : 0.3);
		piece.at = null;
		piece.burning = random(2, 5);
	}

	/** The last blast, which throws what's left of the ship apart or leaves nothing. */
	private finish(effects: Effects, wreck: Wreck): void {
		// From here on it drifts by itself, apart from whatever was flying the ship.
		wreck.ship = { ...wreck.ship };
		const { x, y, vx, vy } = wreck.ship;
		const blast = Math.min(600, Math.max(70, wreck.length * 1.2));
		const seconds = boomSeconds(blast) * 1.4;
		const flash = { x, y, weapon: FLASH, flash: true };
		this.booms.push({ ...flash, blast: blast * 1.3, left: 0.5, seconds: 0.5 });
		this.boom(effects, x, y, blast, vx, vy);
		const last = { x, y, weapon: BLAST, seed: Math.random() };
		this.booms.push({ ...last, blast: blast * 0.7, left: seconds, seconds });
		effects.burst(SHOT_SPARKS, {
			x,
			y,
			vx,
			vy,
			color: SPARK,
			count: Math.min(160, 30 + wreck.length * 0.4),
			speed: 300 + wreck.length,
			size: 1.2
		});
		const speed = 25 + Math.sqrt(wreck.length) * 4;
		wreck.pieces = wreck.leaves ? wreck.pieces.filter(() => Math.random() < KEPT_PIECES) : [];
		for (const piece of wreck.pieces) {
			piece.spin *= random(1, 2);
			this.loosen(piece, wreck, piece.at === null ? speed * 0.5 : speed);
		}
		wreck.leaves &&= wreck.pieces.length > 0;
		wreck.phase = 'remains';
		wreck.since = 0;
	}

	/** Smoke, sparks and fire for how badly a ship is hurt. */
	private smoulder(effects: Effects, wreck: Wreck, dt: number): void {
		const { hull, ship } = wreck;
		const derelict = wreck.phase !== 'damaged';
		const size = Math.min(4, Math.max(0.6, Math.sqrt(wreck.length / 60)));
		const spots = this.spotsOf(wreck);
		const motion = { vx: ship.vx * 0.7, vy: ship.vy * 0.7 };
		if (!derelict && hull < SPARKING && happens((SPARKING - hull) * 8 * size, dt))
			effects.burst(SHOT_SPARKS, {
				...this.anySpot(wreck),
				...motion,
				heading: random(0, Math.PI * 2),
				color: SPARK,
				count: random(5, 12),
				speed: 170,
				size: 0.9
			});
		if (derelict && happens(2.2 * size, dt))
			effects.burst(SHOT_SPARKS, {
				...this.anySpot(wreck),
				...motion,
				heading: random(0, Math.PI * 2),
				color: ARC,
				count: random(4, 10),
				speed: 220,
				size: 0.8
			});
		const smoke = derelict ? 0.6 : Math.max(0, SMOKING - hull) / SMOKING;
		const smokers = Math.min(spots.length, Math.ceil(smoke * 4));
		for (let i = 0; i < smokers && smoke > 0; i++)
			effects.burst(BLAST_SMOKE, {
				...this.placeOf(wreck, spots[i]),
				...motion,
				color: SMOKE,
				count: smoke * 14 * size * dt,
				speed: 18 + 6 * size,
				size: 0.45 + 0.15 * size,
				over: dt
			});
		const fire = derelict ? 0.7 : Math.max(0, BURNING - hull) / BURNING;
		const fires = Math.min(spots.length, Math.ceil(fire * 3));
		for (let i = 0; i < fires && fire > 0; i++)
			effects.burst(BLAST_EMBERS, {
				...this.placeOf(wreck, spots[spots.length - 1 - i]),
				...motion,
				color: FIRE,
				count: (8 + fire * 22) * size * dt,
				speed: 40 + 10 * size,
				size: 0.45 + 0.1 * size,
				over: dt
			});
		const pops = derelict ? 0.35 : hull < POPPING ? 1 : 0;
		if (pops && happens(pops * Math.sqrt(size), dt)) {
			const { x, y } = this.anySpot(wreck);
			this.boom(effects, x, y, Math.min(60, Math.max(10, wreck.length * 0.12)), ship.vx, ship.vy);
		}
	}

	/** Moves the loose pieces on, with smoke and fire off those still burning. */
	private drift(effects: Effects, wreck: Wreck, dt: number): void {
		const drag = Math.exp(-PIECE_DRAG * dt);
		for (const piece of wreck.pieces) {
			if (piece.at !== null) {
				Object.assign(piece, this.placeOf(wreck, piece.on), {
					vx: wreck.ship.vx,
					vy: wreck.ship.vy
				});
				continue;
			}
			piece.x += piece.vx * dt;
			piece.y += piece.vy * dt;
			piece.vx = wreck.ship.vx + (piece.vx - wreck.ship.vx) * drag;
			piece.vy = wreck.ship.vy + (piece.vy - wreck.ship.vy) * drag;
			piece.angle += piece.spin * dt;
			piece.burning = Math.max(0, piece.burning - dt);
			if (piece.burning > 0)
				effects.burst(BLAST_EMBERS, {
					x: piece.x,
					y: piece.y,
					vx: piece.vx * 0.5,
					vy: piece.vy * 0.5,
					color: FIRE,
					count: piece.burning * 6 * dt * Math.sqrt(piece.radius / 10 + 1),
					speed: 30,
					size: 0.5,
					over: dt
				});
		}
	}

	/** Where the loose pieces are for the renderer, from the middle of the ship. */
	private loose(wreck: Wreck): Map<number, LoosePiece> {
		const loose = new Map<number, LoosePiece>();
		wreck.pieces.forEach((piece) => {
			if (piece.at !== null) return;
			loose.set(piece.index, {
				dx: piece.x - wreck.ship.x,
				dy: piece.y - wreck.ship.y,
				tumble: rotation(piece.axis, piece.angle)
			});
		});
		return loose;
	}

	/**
	 * Moves everything on by `dt` seconds and tells the renderer how each ship looks. Returns the
	 * ships that went up in their last blast just now.
	 */
	step(dt: number, effects: Effects): string[] {
		const ended: string[] = [];
		for (const boom of this.booms) boom.left -= dt;
		this.booms = this.booms.filter(({ left }) => left > 0);
		this.flyPods(dt);
		for (const [id, wreck] of this.wrecks) {
			if (wreck.phase !== 'remains' && !wreck.seen) {
				this.forget(id);
				continue;
			}
			const { seen } = wreck;
			wreck.seen = false;
			wreck.since += dt;
			switch (wreck.phase) {
				case 'damaged': {
					if (wreck.hull >= 1) {
						this.forget(id);
						continue;
					}
					this.smoulder(effects, wreck, dt);
					const damage = SCARS[0] + (SCARS[1] - SCARS[0]) * Math.min(1, 1 - wreck.hull);
					this.renderer.wreck(id, { damage, dark: false });
					break;
				}
				case 'derelict':
					this.smoulder(effects, wreck, dt);
					this.renderer.wreck(id, { damage: DERELICT_DAMAGE, dark: true });
					break;
				case 'breaking': {
					const share = Math.min(1, wreck.since / wreck.seconds);
					const size = Math.min(4, Math.max(0.6, Math.sqrt(wreck.length / 60)));
					if (happens((2 + 9 * share) * Math.sqrt(size), dt)) {
						const { x, y } = this.anySpot(wreck);
						const blast = Math.min(140, Math.max(12, wreck.length * random(0.1, 0.28)));
						this.boom(effects, x, y, blast, wreck.ship.vx, wreck.ship.vy);
					}
					this.smoulder(effects, wreck, dt);
					for (const piece of wreck.pieces)
						if (piece.at !== null && piece.at < wreck.since) {
							this.loosen(piece, wreck, 12 + Math.sqrt(wreck.length) * 2);
							this.boom(effects, piece.x, piece.y, Math.max(10, piece.radius * 0.8));
						}
					this.drift(effects, wreck, dt);
					this.bail(wreck);
					if (!wreck.warned && wreck.since >= wreck.seconds - FAIL_WARNING) {
						wreck.warned = true;
						this.failFlash(wreck, 1);
					}
					if (wreck.since >= wreck.seconds) {
						this.finish(effects, wreck);
						ended.push(id);
					}
					this.renderer.wreck(id, {
						damage: DERELICT_DAMAGE + 0.45 * share,
						dark: true,
						loose: this.loose(wreck),
						whole: wreck.phase === 'breaking',
						shown: wreck.phase === 'breaking' || wreck.leaves ? 1 : 0
					});
					break;
				}
				case 'remains': {
					const { ship } = wreck;
					ship.x += ship.vx * dt;
					ship.y += ship.vy * dt;
					this.drift(effects, wreck, dt);
					const left = REMAINS_SECONDS - wreck.since;
					if (left <= 0 || !wreck.leaves) {
						if (seen) wreck.phase = 'gone';
						else this.forget(id);
						continue;
					}
					this.renderer.wreck(id, {
						damage: 0.85,
						dark: true,
						loose: this.loose(wreck),
						whole: false,
						shown: Math.min(1, left / REMAINS_FADE)
					});
					break;
				}
			}
		}
		return ended;
	}

	/** Adds the light of blasts and fires, where the middle of the system is at (`cx`, `cy`). */
	addLights(stage: Stage, cx: number, cy: number): void {
		const { lights } = stage;
		for (const boom of this.booms) drawBoom(stage, cx, cy, boom);
		for (const { x, y, angle, age, seconds, size, seed } of this.pods) {
			const left = Math.min(1, (seconds - age) / POD_FLIGHT.fades);
			const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
			const [px, py] = [cx + x, cy + y];
			const back = (far: number): [number, number] => [px - sin * far, py + cos * far];
			const shape = { length: size * left, width: size * 0.4 * left };
			const pose = { heading: angle, age, seed, lamp: 1, motor: left };
			stage.shotModels.add('standard', px, py, shape, POD_PAINT, pose);
			const trail = size * Math.min(6, 1 + age * 4);
			lights.add('haze', ...back(size), ...back(size + trail), size * 0.3, POD_FLAME, 0.4 * left);
			lights.add('tongue', ...back(size), ...back(size * 2.2), size * 0.28, POD_FLAME, 0.9 * left);
		}
		const flicker = () => 0.7 + Math.random() * 0.6;
		for (const wreck of this.wrecks.values()) {
			if (wreck.phase === 'remains' || wreck.phase === 'gone') continue;
			const fire = wreck.phase === 'damaged' ? Math.max(0, BURNING - wreck.hull) / BURNING : 0.7;
			if (!fire || !wreck.spots.length) continue;
			const fires = Math.min(wreck.spots.length, Math.ceil(fire * 3));
			const radius = Math.min(50, 6 + wreck.length * 0.05);
			for (let i = 0; i < fires; i++) {
				const { x, y } = this.placeOf(wreck, wreck.spots[wreck.spots.length - 1 - i]);
				lights.glow(cx + x, cy + y, radius, FIRE, 0.35 * fire * flicker());
			}
		}
	}
}
