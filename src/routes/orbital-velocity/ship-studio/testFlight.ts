import { afterPaint } from '$lib/client/afterPaint';
import { placePlanet } from '$lib/data/orbitalVelocity/planets';
import { AFTERBURNER } from '$lib/data/orbitalVelocity/outfits';
import { SHIP_ACCENTS, SHIPS } from '$lib/data/orbitalVelocity/ships';
import { showSystem, shownLook } from '$lib/data/orbitalVelocity/spaceObjects';
import {
	brake,
	fly,
	INERTIA_DAMPENING,
	keepInSystem,
	shortestTurn
} from '$lib/orbitalVelocity/flight';
import type { ShipClassId, ShipState } from '$lib/types/orbitalVelocity';
import { Effects } from '../effects/effects';
import { shipLightAt } from '../lighting';
import { nextFrame } from '../pause';
import { ShipRenderer } from '../shipRenderer';
import { Stage } from '../stage';
import { SystemScene } from '../systemScene';

const OWN = 'own';
const EDGE = 6000;
const TRAFFIC = 7;
/** The longest ship in traffic, in pixels. */
const TRAFFIC_LENGTH = 260;
const ARRIVED = 250;

export interface Controls {
	left: boolean;
	right: boolean;
	thrust: boolean;
	reverse: boolean;
	boost: boolean;
	/** Where the mouse is held, from the middle of the view. */
	toward: { x: number; y: number } | null;
}

interface Passerby {
	id: string;
	ship: ShipState;
	goal: { x: number; y: number };
}

const between = (least: number, most: number) => least + Math.random() * (most - least);
const somewhere = () => {
	const [angle, distance] = [between(0, Math.PI * 2), between(300, 1500)];
	return { x: Math.sin(angle) * distance, y: Math.cos(angle) * distance };
};
const still = (shipClass: ShipClassId, x: number, y: number): ShipState => ({
	shipClass,
	x,
	y,
	vx: 0,
	vy: 0,
	angle: 0,
	thrust: false,
	boost: false,
	retro: false,
	landed: null,
	jumping: false
});

/** One ship beside a plain moon, with others passing by that nothing can be done to. */
export class TestFlight {
	private system = showSystem([
		placePlanet('test-moon', {
			name: 'Test moon',
			description: '',
			landable: false,
			shipyard: false,
			x: 0,
			y: 0,
			radius: 200,
			spin: 0.02,
			axis: [0.2, 0.9, 0.35],
			look: shownLook('crateredRock')
		})
	]);
	private scene: SystemScene;
	private ships: ShipRenderer;
	private effects: Effects;
	private traffic: Passerby[];
	me: ShipState;

	private constructor(
		private stage: Stage,
		id: ShipClassId
	) {
		const widest = Math.max(window.innerWidth, 1) * Math.min(2, window.devicePixelRatio);
		this.scene = new SystemScene(stage, this.system, widest, nextFrame);
		this.ships = new ShipRenderer(stage, SHIPS);
		this.ships.lazy = true;
		this.effects = new Effects(stage);
		this.me = still(id, 0, -320 - SHIPS[id].stats.length / 2);
		this.me.angle = Math.PI / 2;
		const small = Object.values(SHIPS).filter(
			({ special, flags, stats }) =>
				!special && !flags.stationary && stats.maxSpeed > 0 && stats.length <= TRAFFIC_LENGTH
		);
		this.traffic = Array.from({ length: TRAFFIC }, (_, i) => {
			const { x, y } = somewhere();
			const ship = still(small[Math.floor(Math.random() * small.length)].id, x, y);
			ship.angle = between(0, Math.PI * 2);
			return { id: `traffic-${i}`, ship, goal: somewhere() };
		});
	}

	static async create(
		canvas: HTMLCanvasElement,
		id: ShipClassId,
		active: () => boolean
	): Promise<TestFlight | null> {
		await afterPaint();
		if (!active()) return null;
		const stage = Stage.create(canvas);
		if (!stage) throw new Error('The test flight needs WebGL 2.');
		const flight = new TestFlight(stage, id);
		try {
			await Promise.all([flight.ships.start([id]), flight.effects.start()]);
			if (active()) return flight;
			flight.dispose();
			return null;
		} catch (error) {
			flight.dispose();
			throw error;
		}
	}

	step(dt: number, controls: Controls): void {
		this.steer(dt, controls);
		for (const one of this.traffic) this.wander(one, dt);
	}

	private steer(dt: number, { left, right, thrust, reverse, boost, toward }: Controls): void {
		const { me } = this;
		const { flags, stats } = SHIPS[me.shipClass];
		const { acceleration, maxSpeed, turnRate } = stats;
		const turn = (to: number) => {
			const off = shortestTurn(me.angle, to);
			me.angle += Math.sign(off) * Math.min(Math.abs(off), turnRate * dt);
		};
		if (left) me.angle -= turnRate * dt;
		if (right) me.angle += turnRate * dt;
		if (toward) turn(Math.atan2(toward.x, -toward.y));
		me.boost = boost;
		me.thrust = thrust || boost || !!toward;
		me.retro = false;
		if (reverse && !me.thrust) {
			if (flags.hasRetroThrusters) me.retro = brake(me, acceleration, dt);
			else if (!left && !right && Math.hypot(me.vx, me.vy) > 1) turn(Math.atan2(-me.vx, me.vy));
		} else if (!me.thrust && flags.hasInertiaDampeners)
			brake(me, acceleration * INERTIA_DAMPENING, dt);
		const push = boost ? AFTERBURNER : { acceleration: 1, speed: 1 };
		const most = maxSpeed * push.speed;
		fly(me, acceleration * push.acceleration, most, dt);
		if (!boost && Math.hypot(me.vx, me.vy) > maxSpeed) brake(me, acceleration, dt);
		keepInSystem(me, EDGE);
	}

	private wander(one: Passerby, dt: number): void {
		const { ship, goal } = one;
		const { acceleration, maxSpeed, turnRate } = SHIPS[ship.shipClass].stats;
		const [dx, dy] = [goal.x - ship.x, goal.y - ship.y];
		if (Math.hypot(dx, dy) < ARRIVED) one.goal = somewhere();
		const pace = maxSpeed * 0.5;
		const off = shortestTurn(ship.angle, Math.atan2(dx - ship.vx, -(dy - ship.vy)));
		ship.angle += Math.sign(off) * Math.min(Math.abs(off), turnRate * dt);
		ship.thrust = Math.abs(off) < 0.5;
		fly(ship, acceleration * 0.6, pace, dt);
	}

	draw(width: number, height: number, zoom: number): void {
		const { stage, scene, ships, effects, system, me } = this;
		const { canvas } = stage;
		const pixels = Math.min(2, window.devicePixelRatio);
		const [w, h] = [Math.round(width * pixels), Math.round(height * pixels)];
		if (canvas.width !== w || canvas.height !== h) {
			canvas.width = w;
			canvas.height = h;
		}
		stage.begin(pixels);
		scene.draw(me.x, me.y, width, height, { x: 0, y: 0 }, zoom);
		effects.begin(me.x, me.y, width / zoom, height / zoom);
		for (const { id, ship } of this.traffic) ships.exhaust(effects, id, ship);
		ships.exhaust(effects, OWN, me);
		effects.draw();
		const place = (id: string, ship: ShipState, accent: (typeof SHIP_ACCENTS)['own']) =>
			stage.within(() => {
				stage.translate(width / 2, height / 2);
				stage.zoom(zoom);
				stage.translate(ship.x - me.x, ship.y - me.y);
				const light = shipLightAt(system, ship.x, ship.y);
				ships.draw(id, ship, 0, 0, { accent, faction: accent }, light);
			});
		for (const { id, ship } of this.traffic) place(id, ship, SHIP_ACCENTS.trader);
		place(OWN, me, SHIP_ACCENTS.own);
	}

	dispose(): void {
		this.scene.dispose();
		this.ships.dispose();
		this.effects.dispose();
		this.stage.dispose();
	}
}
