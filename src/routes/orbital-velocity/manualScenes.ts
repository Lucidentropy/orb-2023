import { afterPaint } from '$lib/client/afterPaint';
import { ASTEROID_MATERIALS } from '$lib/data/orbitalVelocity/asteroids';
import { DEFAULT_LIGHT } from '$lib/data/orbitalVelocity/lighting';
import { hardpointsOf, type MountedWeapon } from '$lib/data/orbitalVelocity/outfits';
import { startingPhenomenon } from '$lib/data/orbitalVelocity/phenomena';
import { SHIP_ACCENTS, SHIPS } from '$lib/data/orbitalVelocity/ships';
import { placeStation } from '$lib/data/orbitalVelocity/stations';
import { findSystem } from '$lib/data/orbitalVelocity/systems';
import { HOME_SYSTEM } from '$lib/data/orbitalVelocity/systems/home';
import { WEAPONS } from '$lib/data/orbitalVelocity/weapons';
import { Jump } from '$lib/orbitalVelocity/jump';
import { onShip, zoneAt } from '$lib/orbitalVelocity/shieldStrain';
import type {
	Asteroid,
	Phenomenon,
	Planet,
	SavedShip,
	ShipClassId,
	WeaponId
} from '$lib/types/orbitalVelocity';
import { AsteroidRenderer } from './asteroidRenderer';
import { Crates } from './crates';
import { Effects } from './effects/effects';
import { graphics, isCalm } from './graphics';
import { HyperspaceRenderer, type TunnelShot } from './hyperspace';
import { ImpactFlares, showImpact } from './impacts';
import { PLAIN_SUNLIGHT, colorLeft, sunlightAt } from './lighting';
import { RIGHT, VIEW, type Cast, type Clip } from './manualClips';
import { gentle } from './pause';
import { PhenomenonRenderer } from './phenomenonRenderer';
import { PingRings } from './pingRings';
import { Pings } from './pings';
import { PlanetRenderer } from './planetRenderer';
import { Probes } from './probes';
import { Condition } from './shipCondition';
import { ShipRenderer, weaponSize } from './shipRenderer';
import { Shots } from './shots';
import { drawEchoes, drawSignalMark, type EchoRing } from './signals';
import { SpaceBackdrop } from './spaceBackdrop';
import { Stage } from './stage';
import { StationRenderer } from './stationRenderer';
import { drawBrackets } from './targeting';

const { w, h } = VIEW;
const STEP = 1 / 60;
const SIGNAL = { x: 521, y: 132 };
const bearing = (from: Cast, to: Cast) => Math.atan2(to.x - from.x, from.y - to.y);
const station = HOME_SYSTEM.objects.find(
	(object) => object.kind === 'station' && object.id === 'orb-station'
)!;
const planets = HOME_SYSTEM.objects.filter((object): object is Planet => object.kind === 'planet');
const prime = { ...planets.find(({ id }) => id === 'orb-prime')!, x: 666, y: 157, radius: 177 };
const sun = {
	...planets.find(({ surface }) => surface.type === 'star')!,
	x: 144,
	y: 135,
	radius: 107
};
const pulsar: Phenomenon = {
	...startingPhenomenon('neutron-star'),
	id: 'manual-pulsar',
	kind: 'phenomenon',
	name: 'Neutron star',
	description: '',
	x: 626,
	y: 153,
	radius: 9,
	axis: [0.39, 0.88, 0.26],
	spin: 0,
	landable: false,
	shipyard: false,
	outfitter: false,
	postOffice: false,
	orbit: null
};
const SETTINGS = {
	station: { ...station, x: 174, y: 144, radius: 96 },
	approach: { ...station, x: 724, y: 166, radius: 76 },
	refinery: placeStation('refinery', {
		id: 'manual-refinery',
		name: 'Refinery',
		x: 170,
		y: 132,
		radius: 97
	}),
	prime,
	sun,
	pulsar
} as const;
const SYSTEM = {
	...HOME_SYSTEM,
	objects: [],
	light: { ...DEFAULT_LIGHT, global: true, angle: -1.25 }
};
const LIGHT = { sun: PLAIN_SUNLIGHT, star: null };
const ROCK: Asteroid = {
	x: 543,
	y: 173,
	radius: 57,
	shape: 0,
	axis: [0.25, 0.87, 0.4],
	spin: 0.18,
	phase: 1.2,
	color: ASTEROID_MATERIALS.metal,
	material: 'metal'
};

const weapons = (ship: ShipClassId, first: WeaponId, secondary?: WeaponId): MountedWeapon[] => {
	const points = hardpointsOf(ship);
	const [gun, turret, launcher] = ['gun', 'turret', 'secondary'].map((mount) =>
		points.findIndex((point) => point.mount === mount)
	);
	const main = gun >= 0 ? gun : turret;
	return [
		{ ...points[main], index: main, weapon: WEAPONS[first] },
		...(secondary && launcher >= 0
			? [{ ...points[launcher], index: launcher, weapon: WEAPONS[secondary] }]
			: [])
	];
};

const sizeOf = (cast: Cast) => cast.length / SHIPS[cast.shipClass].stats.length;
const fitOf = (shipClass: ShipClassId): SavedShip => ({
	shipClass,
	mounts: [],
	outfits: [],
	stats: {}
});

export async function openManualStage(): Promise<ManualStage | null> {
	await afterPaint();
	const canvas = document.createElement('canvas');
	canvas.setAttribute('aria-hidden', 'true');
	const stage = Stage.create(canvas, true);
	return stage && new ManualStage(stage);
}

export class ManualStage {
	private ships: ShipRenderer;
	private effects: Effects;
	private sky: SpaceBackdrop;
	private stations: StationRenderer;
	private planets: PlanetRenderer;
	private phenomena: PhenomenonRenderer;
	private rocks: AsteroidRenderer;
	private tunnel: HyperspaceRenderer;
	private rings: PingRings;
	private probes: Probes;
	private crates = new Crates();
	private shots = new Shots();
	private pings = new Pings();
	private flares = new ImpactFlares();
	private clip?: Clip;
	private elapsed = 0;
	private clockBase = 0;
	private gunner: MountedWeapon[] = [];
	private condition: Condition | null = null;
	private jump: Jump | null = null;
	private pingCount = 0;
	private echoes: EchoRing[] = [];
	private launched = false;
	private disposed = false;

	private base?: Promise<unknown>;
	private stationAssets?: Promise<void>;
	private planetAssets?: Promise<void>;
	private starAssets?: Promise<void>;
	private shotAssets?: Promise<unknown>;
	private rockAssets?: Promise<void>;
	private ringAssets?: Promise<void>;
	private tunnelAssets?: Promise<void>;
	private mounted = new Map<Clip, MountedWeapon[]>();

	constructor(private stage: Stage) {
		this.ships = new ShipRenderer(stage, SHIPS);
		this.ships.lazy = true;
		this.ships.finest = true;
		this.effects = new Effects(stage);
		this.sky = new SpaceBackdrop(stage, HOME_SYSTEM.sky);
		this.stations = new StationRenderer(stage, {
			...SYSTEM,
			objects: [SETTINGS.station, SETTINGS.approach, SETTINGS.refinery]
		});
		this.planets = new PlanetRenderer(stage, { objects: [prime, sun] });
		this.phenomena = new PhenomenonRenderer(stage, { objects: [pulsar] });
		this.rocks = new AsteroidRenderer(stage, {
			...SYSTEM,
			asteroids: {
				seed: 5,
				counts: { huge: 0, large: 1, medium: 1, small: 1 },
				materials: {},
				placed: []
			}
		});
		this.tunnel = new HyperspaceRenderer(stage);
		this.rings = new PingRings(stage);
		this.probes = new Probes(stage);
	}

	get canvas(): HTMLCanvasElement {
		return this.stage.canvas;
	}

	get lost(): boolean {
		return this.stage.lost;
	}

	async prepare(clip: Clip): Promise<void> {
		await (this.base ??= Promise.all([
			this.ships.start([]),
			this.sky.start(1280, gentle, 1280),
			this.effects.start()
		]));
		if (this.disposed) return;
		const { action, setting } = clip;
		const tasks: Promise<unknown>[] = clip.hosts.map((id) => this.ships.prepare(id));
		if (setting === 'station' || setting === 'approach' || setting === 'refinery')
			tasks.push((this.stationAssets ??= this.stations.start(gentle)));
		if (setting === 'prime' || setting === 'sun')
			tasks.push((this.planetAssets ??= this.planets.start(gentle, true)));
		if (setting === 'pulsar') tasks.push((this.starAssets ??= this.phenomena.start(gentle)));
		if (
			action === 'mine' ||
			action === 'collect' ||
			action === 'cut' ||
			action === 'raid' ||
			action === 'fight'
		) {
			tasks.push((this.rockAssets ??= this.rocks.start(gentle)));
			tasks.push(
				(this.shotAssets ??= Promise.all([
					this.stage.blasts.start(),
					this.stage.shotModels.start()
				]))
			);
			if (!this.mounted.has(clip) && action !== 'collect') {
				const main =
					action === 'mine' ? 'mining-laser' : action === 'cut' ? 'salvage-cutter' : 'laser';
				this.mounted.set(
					clip,
					weapons(
						clip.hosts[0],
						main,
						action === 'raid' || action === 'fight' ? 'missile' : undefined
					)
				);
			}
		}
		if (action === 'ping' || action === 'echoes')
			tasks.push((this.ringAssets ??= this.rings.start()));
		if (action === 'jump' || action === 'arrival')
			tasks.push((this.tunnelAssets ??= this.tunnel.start()));
		await Promise.all(tasks);
	}

	private reset(clip: Clip): void {
		const { action, hosts } = clip;
		this.clip = clip;
		this.clockBase += this.elapsed + 60;
		this.elapsed = 0;
		this.pingCount = 0;
		this.echoes = [];
		this.launched = false;
		this.shots = new Shots();
		this.shots.owner = 'manual-0';
		this.shots.ignoreRocks = action !== 'mine';
		this.pings = new Pings();
		this.flares = new ImpactFlares();
		this.probes.clear();
		this.effects.clear();
		this.ships.keep(new Set());
		this.crates.clear();
		this.gunner = this.mounted.get(clip) ?? [];
		if (this.rockAssets) this.rocks.replace(action === 'mine' ? [{ ...ROCK }] : []);
		const fit = hosts[1] && fitOf(hosts[1]);
		this.condition = fit && (action === 'raid' || action === 'fight') ? new Condition(fit) : null;
		if (fit && this.condition) this.condition.set({ shield: 0.48, hull: 0.42 }, fit);
		this.jump = null;
		if (action === 'jump' || action === 'arrival') {
			const cast = clip.frame(0)[0];
			const from = { ...HOME_SYSTEM, objects: [] };
			const to = findSystem('ashfall') ?? HOME_SYSTEM;
			const moving = { ...cast, angle: RIGHT, x: 1600 };
			this.jump = new Jump(from, to, moving, { jumpDistance: 1000, time: 0.8, minimumTunnel: 1.5 });
			if (action === 'arrival')
				for (let i = 0; i < 480 && this.jump.phase !== 'arrive'; i++)
					this.jump.step(STEP, SHIPS[cast.shipClass].stats);
		}
		if (action === 'collect' || action === 'cut') {
			this.crates.receive(
				Array.from({ length: 3 }, (_, i) => ({
					id: 'scrap-' + i,
					by: '',
					age: 0,
					good: action === 'collect' ? ('ore' as const) : ('scrap' as const),
					tons: 4,
					x: 557 - i * 34,
					y: 165 + (i - 1) * 24,
					vx: -10,
					vy: (i - 1) * 9
				})),
				true,
				'manual-0'
			);
		}
	}

	private muzzle(host: Cast, drawn = false) {
		const size = sizeOf(host);
		const muzzle: Parameters<Shots['addFlashes']>[3] = (mount, shot) => {
			const [x, y] = this.ships.muzzle('manual-0', host, mount, shot, drawn);
			return [x * size, y * size];
		};
		return muzzle;
	}

	private step(clip: Clip, t: number, dt: number): void {
		const { action } = clip;
		const [host, target] = clip.frame(t);
		if (action === 'raid' && target) host.angle = bearing(host, target);
		const { shots, condition } = this;
		if (this.gunner.length) {
			const shielded = (condition?.shield ?? 0) > 0;
			const finder = (x: number, y: number) => {
				if (!target || condition?.derelict) return null;
				const size = sizeOf(target);
				return this.ships.covers(target, (x - target.x) / size, (y - target.y) / size, shielded)
					? 'manual-1'
					: null;
			};
			shots.finder = finder;
			shots.ships = target
				? [
						{
							id: 'manual-1',
							...target,
							size: target.length,
							hostile: !condition?.derelict,
							shielded
						}
					]
				: [];
			shots.locked = target && !target.disabled ? 'manual-1' : null;
			if (target && action === 'cut')
				shots.wreck = { x: target.x, y: target.y, size: target.length };
			shots.fire(
				host,
				this.gunner,
				{
					guns: t > 0.035 && !condition?.derelict,
					secondaries: t > 0.28 && t < 0.45 && !condition?.derelict
				},
				dt,
				this.rocks,
				this.muzzle(host)
			);
			for (const hit of shots.step(dt, this.rocks, finder)) {
				if (hit.rock) showImpact(this.effects, hit, 'rock');
				else if (action === 'cut' && Math.random() < 0.3) showImpact(this.effects, hit, 'hull');
				else if (target && condition && hit.ship) {
					const size = sizeOf(target);
					const dx = (hit.x - target.x) / size;
					const dy = (hit.y - target.y) / size;
					const zone = zoneAt(
						...onShip(target.angle, SHIPS[target.shipClass].stats.length / 2, dx, dy)
					);
					const on = condition.hit(hit.weapon, hit.share, fitOf(target.shipClass), zone);
					if (on === 'shield') this.ships.hitShield('manual-1', target, dx, dy, 0.65, hit.weapon);
					this.flares.add(hit, on);
					showImpact(this.effects, hit, on);
				}
			}
		}
		if (action === 'collect' || action === 'cut')
			this.crates.step(
				dt,
				{ ...host, reach: host.length * 0.58, pull: action === 'collect' ? 72 : 0 },
				true,
				() => Infinity
			);
		if (action === 'probe' && t > 0.1 && !this.launched) {
			this.launched = true;
			this.probes.launch(
				host,
				prime,
				-prime.radius * 0.5,
				-prime.radius * 0.25,
				1,
				this.clockBase + this.elapsed
			);
		}
		if (action === 'probe') this.probes.step(dt, this.clockBase + this.elapsed);
		if (action === 'ping' || action === 'echoes') {
			const count = action === 'ping' ? Number(t > 0.36) : Math.min(3, Math.floor(t * 3.5) + 1);
			if (count > this.pingCount) {
				this.pings.send('manual-0', host, {
					strength: 1,
					reach: 620,
					finds: 410,
					rest: 15,
					ore: false
				});
				this.pingCount = count;
				const distance = Math.hypot(host.x - SIGNAL.x, host.y - SIGNAL.y);
				this.echoes.push({ x: host.x, y: host.y, near: distance - 1.5, far: distance + 1.5 });
			}
			this.pings.step(dt);
		}
		this.jump?.step(dt, SHIPS[host.shipClass].stats);
	}

	draw(
		clip: Clip,
		fraction: number,
		seconds: number,
		marks: HTMLCanvasElement,
		restart = false
	): void {
		const { stage, canvas, ships, effects } = this;
		if (stage.lost || !marks.clientWidth || !marks.clientHeight) return;
		const density = Math.min(window.devicePixelRatio || 1, graphics.smoothing ? 1.6 : 1);
		const width = Math.round(marks.clientWidth * density);
		const height = Math.round(marks.clientHeight * density);
		for (const screen of [canvas, marks]) {
			if (screen.width !== width || screen.height !== height) {
				screen.width = width;
				screen.height = height;
			}
		}
		const scale = Math.min(width / w, height / h);
		const left = (width - w * scale) / 2;
		const top = (height - h * scale) / 2;
		const t = fraction * seconds;
		if (this.clip !== clip || t < this.elapsed || restart) this.reset(clip);
		const dt = t - this.elapsed;
		while (this.elapsed < t - 0.0001) {
			const step = Math.min(STEP, t - this.elapsed);
			this.elapsed += step;
			this.step(clip, this.elapsed / seconds, step);
		}

		const [wide, tall] = [width / scale, height / scale];
		const [padX, padY] = [left / scale, top / scale];
		const cast = clip.frame(fraction);
		const [host, target] = cast;
		const travel = Math.max(0, host.x - 350);
		const pan = clip.follow ? (0.9 * travel * travel) / (travel + 100) : 0;
		const [cx, cy] = [w / 2 + pan, h / 2];
		stage.begin(scale, left - pan * scale, top);
		if (clip.action === 'raid' && target) host.angle = bearing(host, target);
		const setting = clip.setting && SETTINGS[clip.setting];
		const sunlight =
			setting === pulsar
				? sunlightAt({ ...SYSTEM, objects: [pulsar] }, { ...host, radius: host.length / 2 })
				: PLAIN_SUNLIGHT;
		stage.within(() => {
			stage.translate(pan - padX, -padY);
			this.sky.draw(
				clip.speed ? pan : fraction * 610,
				(clip.setting === 'pulsar' ? 1500 : 0) + 130 * fraction,
				wide,
				tall,
				{ x: clip.follow ? host.vx : 0, y: clip.follow ? host.vy : 0 }
			);
			if (setting && setting.kind === 'planet') this.planets.draw(setting, cx, cy, wide, tall);
			if (setting && setting.kind === 'station')
				this.stations.draw(setting, cx, cy, wide, tall, sunlight);
			if (setting && setting.kind === 'phenomenon')
				this.phenomena.draw(setting, cx, cy, wide, tall, sunlight);
			if (clip.action === 'mine' || clip.action === 'collect') this.rocks.draw(cx, cy, wide, tall);
		});
		effects.begin(cx, cy, wide, tall);
		if (dt > 0 && !isCalm()) {
			cast.forEach((ship, i) => ships.exhaust(effects, 'manual-' + i, ship, sizeOf(ship)));
			this.shots.smoke(effects, performance.now(), Math.min(0.07, dt));
		}
		effects.draw();
		const jump = this.jump;
		let tunnelView: TunnelShot | null = null;
		if (jump)
			stage.within(() => {
				stage.translate(pan - padX, -padY);
				tunnelView = this.tunnel.draw(
					jump,
					Math.min(dt, 0.1),
					wide,
					tall,
					{ ...host, angle: jump.bearing },
					[host.x - pan + padX, host.y + padY],
					sizeOf(host)
				);
			});
		cast.forEach((ship, i) => {
			const id = 'manual-' + i;
			const condition = i === 1 ? this.condition : null;
			const damage = condition
				? Math.min(0.56, 1 - condition.health / condition.hull)
				: (ship.damage ?? 0);
			const dark = ship.disabled || condition?.derelict || false;
			ships.fill(id, ship.cargo ?? 0);
			ships.wreck(
				id,
				damage > 0.03 ? { damage, dark, burning: dark || damage > 0.66 ? 0.48 : 0 } : null
			);
			ships.strainShield(id, condition?.strain.heat ?? null, !dark && (condition?.shield ?? 1) > 0);
			const paint = SHIP_ACCENTS[ship.paint];
			const shown =
				i === 0
					? this.gunner.map((mount) => ({
							...mount,
							aim: this.shots.aimOf(mount.index),
							recoil: this.shots.recoilOf(mount.index)
						}))
					: undefined;
			stage.within(() => {
				const view = i === 0 && tunnelView ? tunnelView : null;
				stage.translate(view ? view.x + pan - padX : ship.x, view ? view.y - padY : ship.y);
				stage.zoom(view?.scale ?? sizeOf(ship));
				ships.draw(
					id,
					ship,
					0,
					0,
					{ accent: paint, faction: paint },
					setting === pulsar ? { sun: sunlight, star: null } : LIGHT,
					shown,
					undefined,
					view?.view
				);
			});
		});
		this.crates.addModels(stage, 0, 0, 1, isCalm());
		this.shots.addShots(stage, 0, 0);
		if (this.gunner.length)
			stage.within(() => {
				stage.translate(host.x, host.y);
				this.shots.addFlashes(stage, host, weaponSize(host.length), this.muzzle(host, true));
			});
		this.flares.draw(stage.lights, 0, 0);
		if (clip.action === 'probe') {
			this.probes.drawShells(0, 0, this.clockBase + this.elapsed, isCalm());
			this.probes.addLights(stage, 0, 0, this.clockBase + this.elapsed);
		}
		stage.shotModels.draw(PLAIN_SUNLIGHT.from, colorLeft(PLAIN_SUNLIGHT));
		stage.blasts.draw();
		stage.lights.draw();
		if (clip.action === 'ping' || clip.action === 'echoes')
			this.rings.draw(this.pings.waves, [], 0, 0, w, h);

		const hud = marks.getContext('2d');
		if (!hud) return;
		hud.setTransform(1, 0, 0, 1, 0, 0);
		hud.clearRect(0, 0, width, height);
		hud.setTransform(scale, 0, 0, scale, left - pan * scale, top);
		if (this.echoes.length) {
			const color = getComputedStyle(marks).getPropertyValue('--orb-highlight').trim();
			drawEchoes(hud, this.echoes, ({ x, y }) => [x, y], color);
			if (this.echoes.length === 3) {
				hud.strokeStyle = color;
				drawSignalMark(hud, SIGNAL.x, SIGNAL.y, 8);
			}
		}
		if (target && ['raid', 'target', 'fight', 'board'].includes(clip.action ?? '')) {
			const color = getComputedStyle(marks);
			hud.strokeStyle = color
				.getPropertyValue(
					target.disabled || this.condition?.derelict ? '--game-disabled' : '--orb-danger'
				)
				.trim();
			hud.lineWidth = 1.5;
			drawBrackets(hud, target.x, target.y, target.length * 0.57, 13);
		}
	}

	dispose(): void {
		this.disposed = true;
		for (const part of [
			this.ships,
			this.effects,
			this.sky,
			this.stations,
			this.planets,
			this.phenomena,
			this.rocks,
			this.tunnel
		])
			part.dispose();
		this.stage.dispose();
	}
}
