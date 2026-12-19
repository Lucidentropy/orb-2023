import { motionOf } from '$lib/data/orbitalVelocity/orbits';
import type { StarSystem, SystemObject } from '$lib/types/orbitalVelocity';
import { AsteroidRenderer } from './asteroidRenderer';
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
	private asteroids: AsteroidRenderer;
	private planets: PlanetRenderer;
	private stations: StationRenderer;
	private objects: SystemObject[];

	/**
	 * `width` is the widest the view can get, in device pixels. `pause` is waited for between steps of
	 * the work, so it decides how much loading gets in the way of everything else.
	 */
	constructor(system: StarSystem, width: number, pause: Pause) {
		this.backdrop = new SpaceBackdrop(system.sky);
		this.asteroids = new AsteroidRenderer(system);
		this.planets = new PlanetRenderer(system);
		this.stations = new StationRenderer(system);
		this.objects = system.objects;
		void this.start(width, pause).then(() => (this.ready = true));
	}

	private async start(width: number, pause: Pause): Promise<void> {
		const parts = {
			backdrop: () => this.backdrop.start(width, pause),
			planets: () => this.planets.start(pause),
			stations: () => this.stations.start(pause),
			asteroids: () => this.asteroids.start(pause)
		};
		const started = Object.entries(parts).map(async ([name, start]) => {
			try {
				await start();
			} catch (err) {
				// Throwing a scene away while it's still being made fails whatever was underway.
				if (!this.disposed) console.error(`[orbital-velocity] ${name} failed:`, err);
			}
			this.finished.add(name);
		});
		await Promise.all(started);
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
	 * it. Stars stretch into lines at high speed, given in pixels per second.
	 */
	draw(
		ctx: CanvasRenderingContext2D,
		x: number,
		y: number,
		w: number,
		h: number,
		velocity: { x: number; y: number }
	): number {
		this.backdrop.draw(ctx, x, y, w, h, velocity);
		const rocks = this.asteroids.draw(ctx, x, y, w, h);
		for (const object of this.backToFront())
			if (object.kind === 'planet') this.planets.draw(ctx, object, x, y, w, h);
			else this.stations.draw(ctx, object, x, y, w, h);
		return rocks;
	}

	/** Objects on leaning orbits pass behind and in front of others. At the same depth, stations are on top. */
	private backToFront(): SystemObject[] {
		const layer = ({ kind }: SystemObject) => (kind === 'planet' ? 0 : 1);
		return this.objects.toSorted(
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
