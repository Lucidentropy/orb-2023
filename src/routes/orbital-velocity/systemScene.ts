import { motionOf } from '$lib/data/orbitalVelocity/orbits';
import type { StarSystem, SystemObject } from '$lib/types/orbitalVelocity';
import { AsteroidRenderer } from './asteroidRenderer';
import { sunlightAt } from './lighting';
import type { Pause } from './pause';
import { PlanetRenderer } from './planetRenderer';
import { SpaceBackdrop } from './spaceBackdrop';
import { StationRenderer } from './stationRenderer';

/** Everything that's drawn for one system: its sky, asteroids, planets and stations. */
export class SystemScene {
	/** Whether everything has finished generating, or failed to. */
	ready = false;
	private disposed = false;
	private finished = new Set<string>();
	private backdrop: SpaceBackdrop;
	readonly asteroids: AsteroidRenderer;
	private planets: PlanetRenderer;
	private stations: StationRenderer;

	/**
	 * `width` is the widest the view can get, in device pixels. `pause` is waited for between steps of
	 * the work, so it decides how much loading gets in the way of everything else. Everything is drawn
	 * once out of sight for `view`, so that the first real frame isn't slow.
	 */
	constructor(
		private system: StarSystem,
		width: number,
		pause: Pause,
		private view: HTMLCanvasElement | null = null
	) {
		this.backdrop = new SpaceBackdrop(system.sky);
		this.asteroids = new AsteroidRenderer(system);
		this.planets = new PlanetRenderer(system);
		this.stations = new StationRenderer(system);
		void this.start(width, pause)
			.catch((err) => console.error('[orbital-velocity] scene failed:', err))
			.finally(() => (this.ready = true));
	}

	private async start(width: number, pause: Pause): Promise<void> {
		const parts = {
			backdrop: () => this.backdrop.start(width, pause),
			planets: () => this.planets.start(pause),
			stations: () => this.stations.start(pause),
			asteroids: () => this.asteroids.start(pause)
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
		if (this.view) await this.rehearse(this.view, pause);
	}

	/** Draws each thing once on a spare canvas, as graphics cards leave some of their work until then. */
	private async rehearse(view: HTMLCanvasElement, pause: Pause): Promise<void> {
		const spare = document.createElement('canvas');
		spare.width = view.width;
		spare.height = view.height;
		const ctx = spare.getContext('2d');
		const [w, h] = [view.clientWidth, view.clientHeight];
		if (!ctx || !spare.width || !w) return;
		const still = { x: 0, y: 0 };
		const steps = [
			() => this.backdrop.draw(ctx, 0, 0, w, h, still),
			() => this.asteroids.rehearse(ctx, w, h),
			...this.system.objects.map(
				(object) => () => this.drawObject(ctx, object, object.x, object.y, w, h)
			)
		];
		for (const step of steps) {
			await pause();
			if (this.disposed) return;
			step();
		}
		await pause();
	}

	private drawObject(
		ctx: CanvasRenderingContext2D,
		object: SystemObject,
		x: number,
		y: number,
		w: number,
		h: number
	): void {
		const sun = sunlightAt(this.system, object);
		if (object.kind === 'planet') this.planets.draw(ctx, object, x, y, w, h, sun);
		else this.stations.draw(ctx, object, x, y, w, h, sun);
	}

	/** How much has been generated, 0 to 1. Each planet counts as much as the whole sky. */
	get progress(): number {
		if (this.ready) return 1;
		const { planets, stations } = this;
		const parts = [
			{ name: 'backdrop', size: 1, made: 0 },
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
	 * sky larger, which is too far away to get any closer.
	 */
	draw(
		ctx: CanvasRenderingContext2D,
		x: number,
		y: number,
		w: number,
		h: number,
		velocity: { x: number; y: number },
		zoom = 1
	): number {
		this.backdrop.draw(ctx, x, y, w, h, velocity);
		const [wide, tall] = [w / zoom, h / zoom];
		ctx.save();
		ctx.scale(zoom, zoom);
		const rocks = this.asteroids.draw(ctx, x, y, wide, tall);
		for (const object of this.backToFront()) this.drawObject(ctx, object, x, y, wide, tall);
		ctx.restore();
		return rocks;
	}

	/** Draws one object close up, with whatever is behind it, onto a 2D canvas scaled to `w` by `h` CSS pixels. */
	portrait(ctx: CanvasRenderingContext2D, object: SystemObject, w: number, h: number): void {
		const zoom = (h * 0.34) / object.radius;
		ctx.save();
		ctx.scale(zoom, zoom);
		this.draw(ctx, object.x, object.y, w / zoom, h / zoom, { x: 0, y: 0 });
		ctx.restore();
	}

	/** Objects on leaning orbits pass behind and in front of others. At the same depth, stations are on top. */
	private backToFront(): SystemObject[] {
		const layer = ({ kind }: SystemObject) => (kind === 'planet' ? 0 : 1);
		return this.system.objects.toSorted(
			(a, b) => motionOf(a).depth - motionOf(b).depth || layer(a) - layer(b)
		);
	}

	dispose(): void {
		this.disposed = true;
		this.backdrop.dispose();
		this.asteroids.dispose();
		this.planets.dispose();
		this.stations.dispose();
	}
}
