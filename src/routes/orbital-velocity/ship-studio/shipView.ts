import { afterPaint } from '$lib/client/afterPaint';
import { movesOf } from '$lib/data/orbitalVelocity/partMoves';
import { SHIP_ACCENTS, SHIPS } from '$lib/data/orbitalVelocity/ships';
import type { ShipClassId, ShipLook, ShipState } from '$lib/types/orbitalVelocity';
import { ShipRenderer } from '../shipRenderer';
import { Stage } from '../stage';
import type { Animation } from './animations';
import { Animator } from './animator';
import { PERSPECTIVE, shipLength, type Framing } from './framing';

const DAMAGE = 0.3;
const PAINT = { accent: SHIP_ACCENTS.own, faction: SHIP_ACCENTS.own };

/** Draws one ship of the game at a time, from any side and at full detail. */
export class ShipView {
	private classes = { ...SHIPS };
	private renderer: ShipRenderer;
	private animator: Animator;
	private shown: ShipClassId | null = null;
	private moves = '';
	private details = '';

	private constructor(private stage: Stage) {
		this.renderer = new ShipRenderer(stage, this.classes);
		this.renderer.leaning = false;
		this.renderer.finest = true;
		this.animator = new Animator(stage, this.renderer, this.classes);
	}

	static async create(canvas: HTMLCanvasElement, active: () => boolean): Promise<ShipView | null> {
		await afterPaint();
		if (!active()) return null;
		const stage = Stage.create(canvas, true);
		if (!stage) throw new Error('The Ship Studio needs WebGL 2.');
		const view = new ShipView(stage);
		try {
			await Promise.all([view.renderer.start([]), stage.shotModels.start()]);
			if (active()) return view;
			view.dispose();
			return null;
		} catch (error) {
			view.dispose();
			throw error;
		}
	}

	/** `level` is one of the model's detail levels, or null for the one the game would draw at this size. */
	draw(
		id: ShipClassId,
		look: ShipLook,
		width: number,
		height: number,
		framing: Framing,
		level: number | null,
		wireframe: boolean,
		animations: ReadonlySet<Animation>
	): void {
		const { stage, renderer, classes } = this;
		renderer.level = level;
		renderer.wireframe = wireframe;
		renderer.finest = level === 0;
		const { canvas } = stage;
		const pixels = Math.min(2, window.devicePixelRatio);
		const [w, h] = [Math.round(width * pixels), Math.round(height * pixels)];
		if (canvas.width !== w || canvas.height !== h) {
			canvas.width = w;
			canvas.height = h;
		}
		const moves = movesOf(id);
		const details = JSON.stringify(look.details);
		if (this.shown !== id || this.moves !== moves || this.details !== details) {
			if (this.shown) renderer.forget(this.shown);
			if (this.shown !== id) this.animator.reset(this.shown);
			this.shown = id;
			this.moves = moves;
			this.details = details;
			classes[id] = { ...SHIPS[id], look: { ...look }, stats: { ...SHIPS[id].stats } };
		}
		const { wear, seed, damage } = SHIPS[id].look;
		Object.assign(classes[id].look, {
			wear,
			seed,
			damage: animations.has('damage') ? Math.max(damage, DAMAGE) : damage
		});
		const length = shipLength(width, height, framing.zoom);
		classes[id].stats.length = length;
		const state: ShipState = {
			shipClass: id,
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
		stage.begin(pixels);
		this.animator.draw(id, state, width, height, framing, animations, (weapons) =>
			renderer.draw(
				id,
				state,
				width / 2 + framing.x,
				height / 2 + framing.y,
				PAINT,
				undefined,
				weapons,
				undefined,
				{
					heading: framing.azimuth,
					tilt: Math.PI / 2 - framing.elevation,
					inverseDepth: PERSPECTIVE / length,
					rotate: (x, y, z) => [x, y, z]
				}
			)
		);
	}

	dispose(): void {
		this.renderer.dispose();
		this.stage.dispose();
	}
}
