import { CARDS } from '$lib/data/orbitalVelocity/arcadianCards';
import type { MountedWeapon } from '$lib/data/orbitalVelocity/outfits';
import { HOME_SYSTEM } from '$lib/data/orbitalVelocity/systems/home';
import { WEAPONS } from '$lib/data/orbitalVelocity/weapons';
import type { ShipState, Weapon, WeaponId } from '$lib/types/orbitalVelocity';
import type { BattleEvent, BattleSide, CardId, CardKind } from '$lib/types/ovArcadian';
import { AsteroidRenderer } from './asteroidRenderer';
import { Effects } from './effects/effects';
import { ImpactFlares, showImpact } from './impacts';
import { colorLeft, PLAIN_SUNLIGHT } from './lighting';
import { drawBoom, type DrawnBoom } from './shotDrawing';
import { Shots } from './shots';
import type { Stage } from './stage';

/** Seconds from firing until the shots land, whatever fires them. */
export const LANDS = 0.45;
const SHIP = 150;
const STEP = 1 / 60;
/** The largest blast, and the longest that smoke hangs around, so the table can be read again soon. */
const MOST_BLAST = 105;
const MOST_SMOKE = 1.4;

const ARMS: Partial<Record<CardKind, WeaponId>> = {
	cannon: 'heavy-laser',
	repeater: 'autocannon',
	torpedo: 'torpedo',
	heavy: 'naval-gun',
	crew: 'heavy-torpedo'
};
const BURSTS: Partial<Record<WeaponId, [count: number, gap: number]>> = {
	'pulse-laser': [3, 0.11],
	autocannon: [7, 0.06],
	'rotary-cannon': [16, 0.028],
	'point-defense': [12, 0.035],
	'scatter-gun': [2, 0.2],
	'ion-cannon': [2, 0.16],
	'particle-beam': [6, 0.1],
	'naval-gun': [2, 0.14]
};

export interface Berth {
	x: number;
	y: number;
	w: number;
	h: number;
}

interface Volley {
	shots: Shots;
	from: ShipState;
	mounted: MountedWeapon;
	left: number;
	shielded: boolean;
}

type Blast = DrawnBoom & { wait: number };

const other = (side: BattleSide): BattleSide => (side === 'me' ? 'foe' : 'me');

const armOf = (card: CardId): Weapon => {
	const { weapon, kind } = CARDS[card];
	return WEAPONS[weapon ?? ARMS[kind] ?? 'heavy-laser'];
};

const still = (x: number, y: number, angle: number): ShipState => ({
	shipClass: 'shuttle',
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

export class ArcadianFight {
	private effects: Effects;
	private space: AsteroidRenderer;
	private flares = new ImpactFlares();
	private volleys: Volley[] = [];
	private blasts: Blast[] = [];
	private berths: Record<BattleSide, Berth> | null = null;
	private size: [number, number] = [1, 1];
	private zoom = 1;

	constructor(private stage: Stage) {
		this.effects = new Effects(stage);
		this.space = new AsteroidRenderer(stage, { ...HOME_SYSTEM, objects: [], asteroids: null });
	}

	async start(): Promise<void> {
		const { stage, effects } = this;
		await Promise.all([effects.start(), stage.blasts.start(), stage.shotModels.start()]);
		this.warm();
	}

	/** Draws a bit of everything and wipes it, as a graphics card can stall on what it hasn't drawn before. */
	private warm(): void {
		const { stage, effects } = this;
		if (stage.lost) return;
		const middle = { x: 0, y: 0, w: 1, h: 1 };
		this.burst(middle, 'rocket', 40);
		this.burst(middle, 'emp-missile', 40);
		this.volley(middle, 0, this.paced(WEAPONS.torpedo, 40), middle, false);
		this.volley(middle, 0, this.paced(WEAPONS.autocannon, 40), middle, false);
		for (let step = 0; step < 4; step++) this.step(0.05);
		this.draw(1, 0.05);
		stage.begin(1);
		effects.clear();
		this.volleys = [];
		this.blasts = [];
		this.flares = new ImpactFlares();
	}

	get busy(): boolean {
		return !!(this.volleys.length || this.blasts.length || this.effects.count);
	}

	place(w: number, h: number, berths: Record<BattleSide, Berth>): void {
		this.size = [w, h];
		this.berths = berths;
		this.zoom = Math.max(0.35, Math.min(1.5, berths.me.w / SHIP));
	}

	private at(side: BattleSide): Berth {
		const { x, y, w, h } = this.berths![side];
		const [wide, tall] = this.size;
		const { zoom } = this;
		return { x: (x - wide / 2) / zoom, y: (y - tall / 2) / zoom, w: w / zoom, h: h / zoom };
	}

	show(events: BattleEvent[]): void {
		if (!this.berths) return;
		for (const { side, what, card, braced } of events) {
			if (what === 'hit' || what === 'miss') this.fire(side, armOf(card!), what === 'hit', braced);
			else if (what === 'launch') this.send(side, armOf(card!));
			else if (what === 'play') this.play(side, card!);
			else if (what === 'intercepted') this.stop(side, armOf(card!));
			else if (what === 'jammed') this.burst(this.at(side), 'emp-missile', 60);
			else if (what === 'down') this.wreck(this.at(side));
		}
	}

	private fire(side: BattleSide, weapon: Weapon, hits: boolean, shielded = false): void {
		const [from, to] = [this.at(side), this.at(other(side))];
		const ahead = Math.sign(to.x - from.x);
		const guided = !!weapon.acceleration;
		// Torpedoes were sent off in an earlier round, and come back in from above.
		const start = guided
			? { x: from.x + (to.x - from.x) * 0.3, y: -this.size[1] / 2 / this.zoom - 30 }
			: { x: from.x + ahead * from.w * 0.42, y: from.y };
		const aside = hits ? 0 : (Math.random() < 0.5 ? -1 : 1) * to.h * 0.45;
		const goal = { x: to.x, y: to.y + aside };
		const angle = Math.atan2(goal.x - start.x, start.y - goal.y);
		const far = Math.hypot(goal.x - start.x, goal.y - start.y);
		this.volley(start, angle, this.paced(weapon, far), hits ? to : null, shielded);
	}

	private send(side: BattleSide, weapon: Weapon): void {
		const [from, to] = [this.at(side), this.at(other(side))];
		const ahead = Math.sign(to.x - from.x);
		const start = { x: from.x + ahead * from.w * 0.3, y: from.y - from.h * 0.1 };
		this.volley(start, ahead * 0.75, this.paced(weapon, 380), null, false);
	}

	private paced(weapon: Weapon, far: number): Weapon {
		const [, gap] = BURSTS[weapon.id] ?? [1, 1];
		const shown: Weapon = { ...weapon, reload: gap, turret: undefined, pierce: undefined };
		if (weapon.guidance === 'beam') return { ...shown, reach: Math.max(far, weapon.reach ?? 0) };
		if (weapon.blast) shown.blast = Math.min(MOST_BLAST, weapon.blast);
		if (weapon.smoke)
			shown.smoke = { ...weapon.smoke, life: Math.min(MOST_SMOKE, weapon.smoke.life) };
		if (weapon.acceleration) {
			const speed = (far / LANDS) * 1.35;
			return { ...shown, speed, acceleration: speed * 3, homing: 7, life: 2, swirl: undefined };
		}
		if (weapon.shot === 'rail') return shown;
		return { ...shown, speed: far / LANDS, life: 2 };
	}

	private volley(
		start: { x: number; y: number },
		angle: number,
		weapon: Weapon,
		at: Berth | null,
		shielded: boolean
	): void {
		const shots = new Shots();
		shots.ignoreRocks = true;
		if (at) {
			shots.ships = [{ id: 'target', x: at.x, y: at.y, size: 400, hostile: true, shielded }];
			shots.locked = 'target';
			// Beams land the moment they're fired, so it's needed from the start.
			shots.finder = (x, y) =>
				Math.hypot((x - at.x) / (at.w * 0.38), (y - at.y) / (at.h * 0.28)) < 1 ? 'target' : null;
		}
		this.volleys.push({
			shots,
			from: still(start.x, start.y, angle),
			mounted: { index: 0, mount: 'gun', at: [0, 0, 0], weapon },
			left: BURSTS[weapon.id]?.[0] ?? 1,
			shielded
		});
	}

	private play(side: BattleSide, card: CardId): void {
		const { electronic, effects = [] } = CARDS[card];
		if (!electronic) return;
		const own = effects.some(({ kind }) => kind === 'dodge');
		this.burst(this.at(own ? side : other(side)), 'emp-torpedo', 130);
	}

	private burst({ x, y }: Berth, id: WeaponId, blast: number, wait = 0, seconds = 0.8): void {
		const seed = Math.random();
		this.blasts.push({ weapon: WEAPONS[id], x, y, blast, left: seconds, seconds, seed, wait });
	}

	private stop(side: BattleSide, weapon: Weapon): void {
		const [from, to] = [this.at(other(side)), this.at(side)];
		const ahead = Math.sign(to.x - from.x);
		const start = { x: from.x + ahead * from.w * 0.3, y: from.y - from.h * 0.2 };
		const goal = { x: from.x + (to.x - from.x) * 0.35, y: -this.size[1] / 4 / this.zoom };
		const angle = Math.atan2(goal.x - start.x, start.y - goal.y);
		this.volley(start, angle, this.paced(WEAPONS['point-defense'], 500), null, false);
		this.burst({ ...goal, w: 0, h: 0 }, weapon.id, 55, 0.3);
	}

	private wreck(ship: Berth): void {
		for (let blast = 0; blast < 5; blast++) {
			const x = ship.x + (Math.random() - 0.5) * ship.w * 0.7;
			const y = ship.y + (Math.random() - 0.5) * ship.h * 0.4;
			this.burst({ ...ship, x, y }, 'rocket', 35 + Math.random() * 25, blast * 0.16);
		}
		this.burst(ship, 'heavy-torpedo', 130, 0.85, 1.4);
	}

	step(seconds: number): void {
		for (let left = Math.min(seconds, 0.1); left > 0.0001; left -= STEP)
			this.move(Math.min(left, STEP));
	}

	private move(dt: number): void {
		for (const volley of this.volleys) {
			const { shots, from, mounted, shielded } = volley;
			const firing = volley.left > 0;
			shots.fire(from, [mounted], firing, dt, this.space, () => [0, 0]);
			volley.left -= shots.takeFired().length;
			for (const hit of shots.step(dt, this.space)) {
				const on = shielded ? 'shield' : 'hull';
				showImpact(this.effects, hit, on);
				this.flares.add(hit, on);
			}
		}
		this.volleys = this.volleys.filter(({ shots, left }) => left > 0 || shots.busy);
		for (const blast of this.blasts) {
			if (blast.wait > 0) blast.wait -= dt;
			else blast.left -= dt;
		}
		this.blasts = this.blasts.filter(({ left }) => left > 0);
	}

	draw(scale: number, dt: number): void {
		const { stage, effects, zoom } = this;
		const [wide, tall] = [this.size[0] / zoom, this.size[1] / zoom];
		const [cx, cy] = [wide / 2, tall / 2];
		const now = performance.now();
		stage.begin(scale * zoom);
		effects.begin(0, 0, wide, tall);
		for (const { shots } of this.volleys) shots.smoke(effects, now, dt);
		effects.draw();
		for (const { shots, from } of this.volleys) {
			shots.addShots(stage, cx, cy);
			stage.within(() => {
				stage.translate(cx + from.x, cy + from.y);
				shots.addFlashes(stage, from, 16, () => [0, 0]);
			});
		}
		for (const blast of this.blasts) if (blast.wait <= 0) drawBoom(stage, cx, cy, blast);
		this.flares.draw(stage.lights, cx, cy);
		stage.shotModels.draw(PLAIN_SUNLIGHT.from, colorLeft(PLAIN_SUNLIGHT));
		stage.blasts.draw();
		stage.lights.draw();
	}

	dispose(): void {
		this.effects.dispose();
		this.space.dispose();
	}
}
