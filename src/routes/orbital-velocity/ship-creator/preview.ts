import { afterPaint } from '$lib/client/afterPaint';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import type { GeneratedShip } from '$lib/data/orbitalVelocity/shipCreator';
import type { ShipState } from '$lib/types/orbitalVelocity';
import { ShipRenderer, type ShownWeapon } from '../shipRenderer';
import { Stage } from '../stage';
import type { Orbit } from './orbit';

export class ShipPreview {
	// Only this renderer sees the replaced shuttle entry. It builds the preview without the catalog worker.
	private classes = { ...SHIPS };
	private renderer: ShipRenderer;
	private generated: GeneratedShip | null = null;
	private weapons: ShownWeapon[] = [];
	private state: ShipState = {
		shipClass: 'shuttle',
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

	constructor(private stage: Stage) {
		this.renderer = new ShipRenderer(stage, this.classes);
		this.renderer.leaning = false;
		this.renderer.finest = true;
	}

	static async create(
		canvas: HTMLCanvasElement,
		active: () => boolean
	): Promise<ShipPreview | null> {
		await afterPaint();
		if (!active()) return null;
		const stage = Stage.create(canvas, true);
		if (!stage) throw new Error('Ship previews require WebGL 2.');
		const view = new ShipPreview(stage);
		try {
			await view.renderer.start([]);
			if (active()) return view;
			view.dispose();
			return null;
		} catch (error) {
			view.dispose();
			throw error;
		}
	}

	draw(
		ship: GeneratedShip,
		width: number,
		height: number,
		{ azimuth, elevation }: Orbit,
		zoom: number
	) {
		const { stage, renderer, classes } = this;
		const { canvas } = stage;
		const pixels = Math.min(2, window.devicePixelRatio);
		const w = Math.round(width * pixels);
		const h = Math.round(height * pixels);
		if (canvas.width !== w || canvas.height !== h) {
			canvas.width = w;
			canvas.height = h;
		}
		if (this.generated !== ship) {
			this.generated = ship;
			// The class renderer otherwise reuses geometry when only the look has changed.
			renderer.forget('shuttle');
			const { model, look, plan, shape } = ship;
			const base = SHIPS.shuttle;
			classes.shuttle = {
				...base,
				model,
				look,
				meters: plan.meters,
				stats: { ...base.stats },
				specs: { ...base.specs, turrets: plan.turrets },
				flags: { ...base.flags, hasRetroThrusters: false }
			};
			this.weapons = shape.hardpoints.turrets.map((at) => ({
				at,
				mount: 'turret',
				aim: Math.atan2(at[0] * 0.55, 0.6),
				size: shape.hardpoints.size
			}));
		}
		const entry = classes.shuttle;
		const narrow = width < 520;
		stage.begin(pixels);
		entry.stats.length = Math.min(width * (narrow ? 0.66 : 0.72), height * 0.78) * zoom;
		const paint = { accent: ship.markings, faction: ship.markings };
		renderer.draw(
			'creator',
			this.state,
			width / 2,
			height * (narrow ? 0.4 : 0.5),
			paint,
			undefined,
			this.weapons,
			undefined,
			{
				heading: azimuth,
				tilt: Math.PI / 2 - elevation,
				inverseDepth: 0.18 / entry.stats.length,
				rotate: (x, y, z) => [x, y, z]
			}
		);
	}

	dispose() {
		this.renderer.dispose();
		this.stage.dispose();
	}
}
