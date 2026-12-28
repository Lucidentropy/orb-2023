import { PHENOMENA, startingPhenomenon } from '$lib/data/orbitalVelocity/phenomena';
import type {
	Phenomenon,
	PhenomenonId,
	PhenomenonLook,
	StarSystem,
	Station,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { compileInBackground } from './compileProgram';
import { cropToView, drawCrop, startCrop } from './crop';
import { finishGpu, startGpu } from './gpuMeter';
import { isCalm } from './graphics';
import { PLAIN_SUNLIGHT, type Sunlight } from './lighting';
import type { Pause } from './pause';
import { PHENOMENON_FRAGMENTS, PHENOMENON_VERTEX } from './phenomenonShaders';
import { raySeed } from './rays';
import type { Stage } from './stage';
import { axisBasis, cameraBasis } from './view';
import type { ViewRotation } from './chaseCamera';

/** The wormhole that a gate holds open, as a share of the gate's radius. */
const GATE_HOLE = 0.6;
/** The resolution of soft ones, as a share of the view's. */
const SOFT_SCALE = 0.4;
/** Seconds after which the clock starts over, as shaders lose their precision with large numbers. */
const CLOCK_SECONDS = 7200;

type Placed = PhenomenonLook & Pick<SystemObject, 'id' | 'x' | 'y' | 'radius' | 'axis' | 'turn'>;

/** The wormhole inside a station that's a gateway, or null for any other station. */
function portalOf(station: Station): Placed | null {
	if (!station.gateway) return null;
	const { id, x, y, radius, axis, turn, colors } = station;
	const look = startingPhenomenon('wormhole');
	look.settings.bend = 0.6;
	look.colors.light = colors.lights;
	return { ...look, id, x, y, radius: radius * GATE_HOLE, axis, turn };
}

/** Draws black holes, wormholes and other things that aren't solid. */
export class PhenomenonRenderer {
	private programs = new Map<PhenomenonId, WebGLProgram>();
	private places = new Map<string, WebGLUniformLocation | null>();
	private disposed = false;
	private kinds: Set<PhenomenonId>;

	constructor(
		private stage: Stage,
		{ objects }: Pick<StarSystem, 'objects'>
	) {
		this.kinds = new Set(
			objects.flatMap((object): PhenomenonId[] => {
				if (object.kind === 'phenomenon') return [object.phenomenon];
				return object.gateway ? ['wormhole'] : [];
			})
		);
	}

	get count(): number {
		return this.kinds.size;
	}

	get made(): number {
		return this.programs.size;
	}

	async start(pause: Pause): Promise<void> {
		for (const kind of this.kinds) {
			await pause();
			if (this.disposed) return;
			const fragment = PHENOMENON_FRAGMENTS[kind];
			const program = await compileInBackground(this.stage.gl, PHENOMENON_VERTEX, fragment);
			this.programs.set(kind, program);
		}
	}

	/** Draws one, if it's in view, in a view `w` by `h` CSS pixels whose middle is at (`x`, `y`) in the system. */
	draw(
		object: Phenomenon | Station,
		x: number,
		y: number,
		w: number,
		h: number,
		sun: Sunlight = PLAIN_SUNLIGHT,
		face?: ViewRotation
	): void {
		const look = object.kind === 'station' ? portalOf(object) : object;
		const program = look && this.programs.get(look.phenomenon);
		if (!program) return;
		const { stage } = this;
		const { gl } = stage;
		const kind = PHENOMENA[look.phenomenon];
		const reach = kind.reach(look.settings);
		const size = look.radius * reach;
		const [cx, cy] = [w / 2 + look.x - x, h / 2 + look.y - y];
		if (cx + size < 0 || cy + size < 0 || cx - size > w || cy - size > h) return;
		startGpu(gl, 'phenomena');
		if (kind.soft) {
			const scale = stage.scale * SOFT_SCALE;
			const crop = cropToView(cx, cy, size, w, h, scale);
			if (crop) {
				startCrop(stage, crop, false);
				this.paint(program, look, reach, scale, [0, 0, 1, 1], sun, face);
				drawCrop(stage, crop, cx, cy, size);
			}
		} else {
			const behind = kind.bends ? stage.copy() : null;
			stage.startFull();
			const { scale, origin, width, height } = stage;
			const place = [
				((cx * scale + origin[0]) / width) * 2 - 1,
				1 - ((cy * scale + origin[1]) / height) * 2,
				((size * scale) / width) * 2,
				((size * scale) / height) * 2
			];
			this.paint(program, look, reach, scale, place, sun, face, behind);
		}
		finishGpu(gl);
	}

	private paint(
		program: WebGLProgram,
		{ id, phenomenon, settings, colors, radius, axis, turn }: Placed,
		reach: number,
		scale: number,
		place: number[],
		sun: Sunlight,
		face?: ViewRotation,
		behind: WebGLTexture | null = null
	): void {
		const { gl, width, height } = this.stage;
		const at = (name: string) => {
			const key = `${phenomenon} ${name}`;
			if (!this.places.has(key)) this.places.set(key, gl.getUniformLocation(program, name));
			return this.places.get(key)!;
		};
		gl.useProgram(program);
		if (behind) {
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, behind);
			gl.uniform1i(at('uBehind'), 0);
			gl.uniform2f(at('uView'), width, height);
		}
		const seconds = (Date.now() / 1000) % CLOCK_SECONDS;
		gl.uniform4fv(at('uPlace'), place);
		gl.uniform1f(at('uReach'), reach);
		gl.uniform1f(at('uUnit'), radius * scale);
		gl.uniform1f(at('uOwn'), raySeed(id));
		gl.uniform1f(at('uTime'), isCalm() ? seconds * 0.2 : seconds);
		gl.uniformMatrix3fv(at('uBasis'), false, cameraBasis(face, axisBasis(axis, turn)));
		gl.uniform3fv(at('uSun'), face ? face(...sun.from) : sun.from);
		gl.uniform3fv(at('uPrimary'), colors.primary);
		gl.uniform3fv(at('uSecondary'), colors.secondary);
		gl.uniform3fv(at('uFade'), colors.fade ?? colors.primary);
		gl.uniform3fv(at('uCore'), colors.core ?? colors.light);
		gl.uniform3fv(at('uLight'), colors.light);
		for (const [name, value] of Object.entries(settings))
			if (!name.startsWith('light'))
				gl.uniform1f(at('u' + name[0].toUpperCase() + name.slice(1)), value);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
	}

	dispose(): void {
		this.disposed = true;
	}
}
