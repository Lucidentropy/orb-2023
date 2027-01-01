import { motionOf } from '$lib/data/orbitalVelocity/orbits';
import { isCloud, isSun, lightSourceOf, shiningRadius } from '$lib/data/orbitalVelocity/phenomena';
import { systemRadius } from '$lib/data/orbitalVelocity/systemEdge';
import { heatColor, novaNow } from '$lib/orbitalVelocity/starChanges';
import type { LinearColor, Planet, StarSystem, SystemObject } from '$lib/types/orbitalVelocity';
import { AsteroidRenderer } from './asteroidRenderer';
import type { ChaseCamera, PlanetOccluder, ViewRotation } from './chaseCamera';
import type { SkyGlow } from './fog';
import { Glare } from './glare';
import { sunlightAt, type Sunlight } from './lighting';
import { gentle, nextFrame, type Pause } from './pause';
import { PhenomenonRenderer } from './phenomenonRenderer';
import { companionPlace, PlanetRenderer } from './planetRenderer';
import { raySeed } from './rays';
import { SpaceBackdrop } from './spaceBackdrop';
import type { Stage } from './stage';
import { StationRenderer } from './stationRenderer';

/** Pixels past a star's edge at which its light on the sky is down to a quarter. */
const GLOW_REACH = 1300;

const NOVA_COLOR: LinearColor = [1, 0.88, 0.7];

/** Everything that's drawn for one system: its sky, asteroids, planets and stations. */
export class SystemScene {
	/** Whether everything has finished generating, or failed to. */
	ready = false;
	private disposed = false;
	private finished = new Set<string>();
	private backdrop: SpaceBackdrop;
	asteroids: AsteroidRenderer;
	private phenomena: PhenomenonRenderer;
	private planets: PlanetRenderer;
	private stations: StationRenderer;
	private glare: Glare | null = null;
	/** The objects that `updateObjects` has already seen to. */
	private known: Set<SystemObject>;

	/**
	 * `width` is the widest the view can get, in device pixels, or 0 to go without a sky. `pause` is waited for between steps of
	 * the work, so it decides how much loading gets in the way of everything else. Everything is drawn
	 * once out of sight if `rehearsed`, so that the first real frame isn't slow.
	 */
	constructor(
		private stage: Stage,
		private system: StarSystem,
		width: number,
		pause: Pause,
		private rehearsed = false
	) {
		this.known = new Set(system.objects);
		this.backdrop = new SpaceBackdrop(stage, system.sky);
		this.asteroids = new AsteroidRenderer(stage, system);
		this.phenomena = new PhenomenonRenderer(stage, system);
		this.planets = new PlanetRenderer(stage, system);
		this.stations = new StationRenderer(stage, system);
		void this.start(width, pause)
			.catch((err) => console.error('[orbital-velocity] scene failed:', err))
			.finally(() => (this.ready = true));
	}

	private async start(width: number, pause: Pause): Promise<void> {
		const parts = {
			backdrop: async () => {
				if (width) await this.backdrop.start(width, pause);
			},
			phenomena: () => this.phenomena.start(pause),
			planets: () => this.planets.start(pause),
			stations: () => this.stations.start(pause),
			asteroids: () => this.asteroids.start(pause),
			glare: async () => {
				await pause();
				if (!this.disposed) this.glare = new Glare(this.stage);
			}
		};
		const run = async ([name, start]: [string, () => Promise<void>]) => {
			if (this.disposed) return;
			try {
				await start();
			} catch (err) {
				// Throwing a scene away while it's still being made fails whatever was underway.
				if (!this.disposed) console.error(`[orbital-velocity] ${name} failed:`, err);
			}
			this.finished.add(name);
		};
		await Promise.all(Object.entries(parts).map(run));
		if (this.rehearsed) await this.rehearse(pause);
	}

	/** Draws each thing once on a small picture, as graphics cards leave some of their work until then. */
	private async rehearse(pause: Pause): Promise<void> {
		const spare = document.createElement('canvas').getContext('2d');
		if (!spare) return;
		const { width: w, height: h } = spare.canvas;
		const steps = [
			() => this.backdrop.draw(0, 0, w, h, { x: 0, y: 0 }),
			() => this.asteroids.rehearse(w, h),
			...this.system.objects.map(
				(object) => () => this.drawObject(object, object.x, object.y, w, h)
			)
		];
		for (const step of steps) {
			await pause();
			if (this.disposed) return;
			this.stage.print(spare, step);
		}
		await pause();
	}

	private drawObject(
		object: SystemObject,
		x: number,
		y: number,
		w: number,
		h: number,
		face?: ViewRotation
	): void {
		const sun = sunlightAt(this.system, object);
		if (object.kind === 'planet') return this.planets.draw(object, x, y, w, h, sun, face);
		// The wormhole in a gate is behind the gate.
		if (object.kind === 'phenomenon' || object.gateway)
			this.phenomena.draw(object, x, y, w, h, sun, face);
		if (object.kind === 'station') this.stations.draw(object, x, y, w, h, sun, face);
	}

	/** The glare of stars, over everything else. It follows how brightly each lights ships. */
	private shine(
		x: number,
		y: number,
		w: number,
		h: number,
		objects = this.system.objects,
		face?: ViewRotation
	): void {
		const { glare } = this;
		if (!glare) return;
		for (const object of objects) {
			const at = [w / 2 + object.x - x, h / 2 + object.y - y] as const;
			if (object.kind === 'planet' && object.surface.type === 'star') {
				const { colors, oblate, companion, companionHeat } = object.surface;
				const light = lightSourceOf(object)!.light;
				const axis = face ? face(...object.axis) : object.axis;
				const [ax, ay] = axis.map((part) => part / Math.hypot(...axis));
				const own = raySeed(object.id);
				const squash: [number, number, number] = [ax, ay, oblate];
				glare.draw(...at, object.radius * 1.05, colors.light, light * 0.55, own, squash);
				const seconds = Date.now() / 1000;
				const nova = novaNow(object.surface, seconds)?.flare ?? 0;
				const strength = nova * 2.5 + (companionHeat ? companion * 0.5 : 0);
				if (!strength) continue;
				const [cx, cy] = companionPlace(object, seconds, face);
				const color = companionHeat ? heatColor(companionHeat) : NOVA_COLOR;
				const size = object.radius * Math.max(companion * 1.05, 0.08);
				glare.draw(at[0] + cx, at[1] + cy, size, color, strength, own + 17);
			}
		}
	}

	/**
	 * The star that lights the sky of a view around (`x`, `y`): the brightest one from there, less
	 * whatever the next one gives, so that the light never jumps from one star to another.
	 */
	private skyGlow(
		x: number,
		y: number,
		w: number,
		h: number,
		zoom: number,
		camera?: ChaseCamera
	): SkyGlow | null {
		let best: SkyGlow | null = null;
		let [most, next] = [0, 0];
		for (const object of this.system.objects) {
			const source = isSun(object) && lightSourceOf(object);
			if (!source) continue;
			const reach = shiningRadius(object) + GLOW_REACH;
			const away = Math.hypot(object.x - x, object.y - y) / reach;
			const seen = source.light / (1 + away * away) ** 2;
			if (seen <= most) {
				next = Math.max(next, seen);
				continue;
			}
			[most, next] = [seen, most];
			const at = camera?.glow(object, reach) ?? {
				x: w / 2 + (object.x - x) * zoom,
				y: h / 2 + (object.y - y) * zoom,
				reach: reach * zoom
			};
			best = {
				...at,
				color: source.color,
				strength: source.light
			};
		}
		return best && { ...best, strength: best.strength * (1 - next / most) };
	}

	/** How much has been generated, 0 to 1. Each planet counts as much as the whole sky. */
	get progress(): number {
		if (this.ready) return 1;
		const { phenomena, planets, stations } = this;
		const parts = [
			{ name: 'backdrop', size: 1, made: 0 },
			{ name: 'phenomena', size: phenomena.count / 4, made: phenomena.made / 4 },
			{ name: 'planets', size: planets.count, made: planets.made },
			{ name: 'stations', size: stations.count / 4, made: stations.made / 4 },
			{ name: 'asteroids', size: 1, made: 0 }
		];
		const total = parts.reduce((sum, { size }) => sum + size, 0);
		const made = parts.reduce(
			(sum, part) => sum + (this.finished.has(part.name) ? part.size : part.made),
			0
		);
		return Math.min(0.99, made / total);
	}

	/**
	 * Draws the view around (`x`, `y`), `w` by `h` CSS pixels, and returns how many asteroids were in
	 * it. Stars stretch into lines at high speed, given in pixels per second. `zoom` makes all but the
	 * sky larger, which is too far away to get any closer. Without `sky`, only what's in front of it is drawn.
	 * `behind` draws what goes between the sky and everything else.
	 */
	draw(
		x: number,
		y: number,
		w: number,
		h: number,
		velocity: { x: number; y: number },
		zoom = 1,
		sky = true,
		behind?: () => void
	): number {
		this.backdrop.systemRadius = systemRadius(this.system);
		if (sky) this.backdrop.draw(x, y, w, h, velocity, this.skyGlow(x, y, w, h, zoom));
		behind?.();
		const [wide, tall] = [w / zoom, h / zoom];
		let rocks = 0;
		this.stage.within(() => {
			this.stage.zoom(zoom);
			rocks = this.asteroids.draw(x, y, wide, tall);
			for (const object of this.backToFront()) this.drawObject(object, x, y, wide, tall);
			this.shine(x, y, wide, tall);
		});
		return rocks;
	}

	drawChase(camera: ChaseCamera, w: number, h: number): PlanetOccluder[] {
		const occluders: PlanetOccluder[] = [];
		const objects = this.backToFront()
			.map((object) => ({ object, ...camera.project(object) }))
			.filter(({ scale }) => scale > 0)
			.sort((a, b) => b.depth - a.depth);
		for (const { object, x, y, scale, depth } of objects) {
			const radius = object.radius * scale;
			if (
				object.kind === 'planet' &&
				this.planets.shows(object) &&
				x + radius > 0 &&
				x - radius < w &&
				y + radius > 0 &&
				y - radius < h
			)
				occluders.push([x, y, radius, depth, object.radius]);
			this.stage.within(() => {
				this.stage.zoom(scale);
				this.stage.setClarity(camera.clarity(depth, isSun(object) ? 0.12 : 0.42));
				const view = [
					object.x + (w / 2 - x) / scale,
					object.y + (h / 2 - y) / scale,
					w / scale,
					h / scale
				] as const;
				const face = camera.face(object);
				this.drawObject(object, ...view, face);
				this.shine(...view, [object], face);
			});
		}
		return occluders.reverse();
	}

	/** Whether the nebula and stars have finished fading in. */
	get skyShown(): boolean {
		return this.backdrop.shown;
	}

	/** Draws only the nebula and stars around (`x`, `y`). */
	drawSky(x: number, y: number, w: number, h: number, camera?: ChaseCamera): void {
		const glow = camera && this.skyGlow(x, y, w, h, 1, camera);
		this.backdrop.systemRadius = systemRadius(this.system);
		this.backdrop.draw(x, y, w, h, { x: 0, y: 0 }, glow, camera?.heading);
	}

	/** Draws the asteroids that pass in front of the ships, after `draw` and the ships. */
	drawFront(x: number, y: number, w: number, h: number, zoom = 1): number {
		let rocks = 0;
		this.stage.within(() => {
			this.stage.zoom(zoom);
			rocks = this.asteroids.draw(x, y, w / zoom, h / zoom, true);
		});
		return rocks;
	}

	/**
	 * Draws one object close up, with whatever is behind it, on a 2D canvas scaled to `w` by `h` CSS
	 * pixels. `share` is its radius against the height, and `across` and `down` are where its middle is.
	 * Returns false while the object is still being made or fading in.
	 */
	portrait(
		ctx: CanvasRenderingContext2D,
		object: SystemObject,
		w: number,
		h: number,
		share = 0.34,
		across = 0.5,
		down = 0.5
	): boolean {
		const zoom = (h * share) / object.radius;
		const [x, y] = [object.x + ((0.5 - across) * w) / zoom, object.y + ((0.5 - down) * h) / zoom];
		this.stage.print(ctx, () => {
			this.stage.zoom(zoom);
			this.draw(x, y, w / zoom, h / zoom, { x: 0, y: 0 });
		});
		if (object.kind === 'planet') return this.planets.shows(object);
		return object.kind !== 'station' || this.stations.shows(object);
	}

	/**
	 * Draws the planet with this ID alone in the middle of a square canvas, `half` of its radii from there to each
	 * edge, lit from `from`. Returns false while the planet is still being made or fading in.
	 */
	globe(ctx: CanvasRenderingContext2D, id: string, half: number, from: LinearColor): boolean {
		const { planets, stage, system } = this;
		const planet = system.objects.find((object) => object.id === id);
		if (planet?.kind !== 'planet' || !planets.shows(planet)) return false;
		const size = 2 * half * planet.radius;
		const sun: Sunlight = { from, color: [1, 1, 1], sky: [1, 1, 1], shade: null, lit: 1 };
		stage.print(ctx, () => {
			stage.zoom(ctx.canvas.width / size);
			planets.draw(planet, planet.x, planet.y, size, size, sun);
		});
		return true;
	}

	/** Makes every planet's maps fine enough for a radius of this many pixels, even before they're first made. */
	sharpenAll(radius: number): void {
		this.planets.sharpen(radius);
	}

	/** Makes finer maps for a planet whose radius is this many pixels on screen, once everything is ready. */
	sharpen(planet: Planet, radius: number): void {
		if (this.ready) this.planets.sharpenOnly(planet, radius);
	}

	/** Objects on leaning orbits pass behind and in front of others. At the same depth, stations are on top. */
	private backToFront(): SystemObject[] {
		const layer = (object: SystemObject) => {
			if (object.kind === 'phenomenon') return isCloud(object) ? -2 : -1;
			return object.kind === 'planet' ? 0 : 1;
		};
		return this.system.objects.toSorted(
			(a, b) => motionOf(a).depth - motionOf(b).depth || layer(a) - layer(b)
		);
	}

	/** Makes the planets, stations and phenomena again, once an object has been added. */
	async remakeObjects(): Promise<void> {
		const next = {
			phenomena: new PhenomenonRenderer(this.stage, this.system),
			planets: new PlanetRenderer(this.stage, this.system),
			stations: new StationRenderer(this.stage, this.system)
		};
		await Promise.all([
			next.phenomena.start(gentle),
			next.planets.start(gentle),
			next.stations.start(gentle)
		]);
		if (this.disposed) return Object.values(next).forEach((one) => one.dispose());
		this.phenomena.dispose();
		this.planets.dispose();
		this.stations.dispose();
		Object.assign(this, next);
	}

	/**
	 * Follows objects that came or went, for the Sandbox, where many change at once: only what's new is
	 * made, and as fast as it can be. Those made again in place are followed by their renderers.
	 */
	async updateObjects(): Promise<void> {
		const { objects } = this.system;
		const fresh = objects.filter((object) => !this.known.has(object));
		this.known = new Set(objects);
		const remakes: Promise<void>[] = [this.planets.update(objects, nextFrame)];
		if (fresh.some(({ kind }) => kind === 'station')) {
			const stations = new StationRenderer(this.stage, this.system);
			remakes.push(
				stations.start(nextFrame).then(() => {
					if (this.disposed) return stations.dispose();
					this.stations.dispose();
					this.stations = stations;
				})
			);
		}
		if (fresh.some(({ kind }) => kind === 'phenomenon')) {
			const phenomena = new PhenomenonRenderer(this.stage, this.system);
			remakes.push(
				phenomena.start(nextFrame).then(() => {
					if (this.disposed) return phenomena.dispose();
					this.phenomena.dispose();
					this.phenomena = phenomena;
				})
			);
		}
		await Promise.all(remakes);
	}

	/** Makes the sky again, once it has changed. `width` is as for the constructor. It fades in unless it's `atOnce`. */
	async remakeSky(width: number, atOnce = false): Promise<void> {
		const next = new SpaceBackdrop(this.stage, this.system.sky);
		await next.start(width, gentle);
		if (this.disposed) return next.dispose();
		if (atOnce) next.skipFade();
		this.backdrop.dispose();
		this.backdrop = next;
	}

	/** Scatters the asteroids again, once their numbers have changed. */
	async remakeAsteroids(): Promise<void> {
		const next = new AsteroidRenderer(this.stage, this.system);
		await next.start(gentle);
		if (this.disposed) return next.dispose();
		this.asteroids.dispose();
		this.asteroids = next;
	}

	dispose(): void {
		this.disposed = true;
		this.phenomena.dispose();
		this.backdrop.dispose();
		this.asteroids.dispose();
		this.planets.dispose();
		this.stations.dispose();
	}
}
