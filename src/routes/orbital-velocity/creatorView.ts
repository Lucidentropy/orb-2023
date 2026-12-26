import { DEFAULT_LIGHT } from '$lib/data/orbitalVelocity/lighting';
import { savedClasses } from '$lib/data/orbitalVelocity/systemClasses';
import type {
	AsteroidField,
	Phenomenon,
	Planet,
	StarSystem,
	SystemObject,
	SystemLight,
	SystemSky
} from '$lib/types/orbitalVelocity';
import { graphics, isCalm } from './graphics';
import { nextFrame } from './pause';
import type { Stage } from './stage';
import { SystemScene } from './systemScene';
import { viewScale } from './view';

export type Creation = Planet | Phenomenon;

const FADE_MS = 700;
const SETTLE_MS = 250;
const STILL = { x: 0, y: 0 };

export const STARTING_LIGHT: SystemLight = { ...DEFAULT_LIGHT, global: true };

export const systemOf = (
	object: Creation,
	sky: SystemSky,
	light: SystemLight,
	asteroids: AsteroidField | null
): StarSystem => ({
	id: 'creator',
	name: '',
	map: { x: 0, y: 0 },
	links: [],
	objects: [object],
	light,
	traffic: null,
	classes: savedClasses({}),
	sky,
	asteroids
});

function whenSettled(make: () => Promise<void>): { ask: () => void; stop: () => void } {
	let timer: ReturnType<typeof setTimeout> | undefined;
	let busy = false;
	let again = false;
	const run = async () => {
		again = true;
		if (busy) return;
		busy = true;
		try {
			while (again) {
				again = false;
				await make();
			}
		} catch (err) {
			console.error('[orbital-velocity] planet creator failed to redraw:', err);
		} finally {
			busy = false;
		}
	};
	return {
		ask: () => {
			clearTimeout(timer);
			timer = setTimeout(run, SETTLE_MS);
		},
		stop: () => clearTimeout(timer)
	};
}

export class CreatorView {
	private system: StarSystem;
	private scene: SystemScene;
	private next: Creation | null = null;
	private swapping = false;
	private disposed = false;
	private last: [w: number, h: number, zoom: number] | null = null;
	private sky = whenSettled(async () => {
		await this.loaded();
		await this.scene.remakeSky(this.width, true);
	});
	private rocks = whenSettled(async () => {
		await this.loaded();
		await this.scene.remakeAsteroids();
	});

	constructor(
		private stage: Stage,
		private cover: HTMLCanvasElement,
		private width: number,
		private shown: Creation,
		sky: SystemSky,
		light: SystemLight,
		asteroids: AsteroidField | null
	) {
		this.system = systemOf(shown, sky, light, asteroids);
		this.scene = new SystemScene(stage, this.system, width, nextFrame);
	}

	get progress(): number {
		return this.scene.progress;
	}

	get busy(): boolean {
		return this.swapping;
	}

	private async loaded(): Promise<void> {
		while (!this.scene.ready && !this.disposed) await nextFrame();
	}

	show(object: Creation): void {
		this.shown = this.next = object;
		void this.swap();
	}

	private async swap(): Promise<void> {
		if (this.swapping) return;
		this.swapping = true;
		const { objects } = this.system;
		try {
			await this.loaded();
			while (this.next && !this.disposed) {
				const fresh = this.next;
				this.next = null;
				this.fadeFrom(objects);
				objects.splice(0, objects.length, fresh);
				await this.scene.updateObjects();
				if (fresh.kind === 'phenomenon' && !this.next) this.fadeFrom([]);
			}
		} catch (err) {
			console.error('[orbital-velocity] planet creator failed:', err);
		} finally {
			this.swapping = false;
		}
	}

	private fadeFrom(objects: SystemObject[]): void {
		const { cover, last, stage } = this;
		if (this.disposed || !last || stage.lost || isCalm()) return;
		const now = this.system.objects;
		this.system.objects = objects;
		this.paint(...last);
		this.system.objects = now;
		cover.width = stage.canvas.width;
		cover.height = stage.canvas.height;
		cover.getContext('2d')?.drawImage(stage.canvas, 0, 0);
		for (const running of cover.getAnimations()) running.cancel();
		cover.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, easing: 'ease-in-out' });
	}

	setLight(light: SystemLight): void {
		this.system.light = light;
	}

	setSky(sky: SystemSky): void {
		this.system.sky = sky;
		this.sky.ask();
	}

	setRocks(asteroids: AsteroidField | null): void {
		this.system.asteroids = asteroids;
		this.rocks.ask();
	}

	draw(w: number, h: number, zoom: number, steady: boolean): void {
		const { stage, scene, shown } = this;
		const { canvas } = stage;
		const scale = viewScale();
		const [columns, rows] = [Math.round(w * scale), Math.round(h * scale)];
		if (!columns || !rows || stage.lost) return;
		if (canvas.width !== columns) canvas.width = columns;
		if (canvas.height !== rows) canvas.height = rows;
		this.last = [w, h, zoom];
		this.paint(w, h, zoom);
		if (steady && shown.kind === 'planet')
			scene.sharpen(shown, shown.radius * zoom * scale * graphics.planetDetail);
	}

	private paint(w: number, h: number, zoom: number): void {
		this.stage.begin(viewScale());
		this.scene.draw(0, 0, w, h, STILL, zoom);
		this.scene.drawFront(0, 0, w, h, zoom);
	}

	dispose(): void {
		this.disposed = true;
		this.sky.stop();
		this.rocks.stop();
		this.scene.dispose();
		this.stage.dispose();
	}
}
