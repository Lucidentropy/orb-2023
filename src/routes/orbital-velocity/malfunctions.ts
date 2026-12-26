/** What damaged internals can knock out for a while. */
export type ShipSystem = 'radar' | 'scanners' | 'afterburner' | 'jump';

/** Internals above this work properly, and below it things start going wrong more and more often. */
const SOUND = 0.8;
/** Internals above this don't even flicker. */
const STEADY = 0.95;
/** Outages a second at the worst, and how long they last there, in seconds. */
const OUTAGES: Record<ShipSystem, { rate: number; seconds: [number, number] }> = {
	radar: { rate: 0.035, seconds: [1, 2.5] },
	scanners: { rate: 0.035, seconds: [1, 3] },
	afterburner: { rate: 0.08, seconds: [2, 7] },
	jump: { rate: 0.05, seconds: [5, 15] }
};
/** Bursts of scrambled instruments a second at the worst, and how long each lasts. */
const BURSTS = 0.9;
const BURST_SECONDS: [number, number] = [0.1, 0.6];
/** How fast a distortion comes and goes, a second, and how strong it is before text scrambles. */
const EASE = 2.5;
const LEGIBLE = 0.4;
/** Characters scrambled text is made of. */
const NOISE = '#%&*+/<=>?@[]\\^_{|}~0123456789ABCDEFGHJKLMNPRSTUVWXYZ▒░▓';
/** How often a scrambled character changes, in seconds. */
const FLICKER = 0.05;

const between = ([least, most]: [number, number]) => least + Math.random() * (most - least);

/**
 * Damaged internals, as the own ship feels them: systems that cut out for a few seconds at a time,
 * and bursts of interference across the instruments, both more often the worse the damage.
 */
export class Malfunctions {
	/** Seconds left of each outage. */
	private out = new Map<ShipSystem, number>();
	/** Seconds left of the current burst of interference, and how strong it is. */
	private burst = 0;
	private strength = 0;
	private clock = 0;
	/** Systems that went down since `failed` was last asked. */
	private fresh: ShipSystem[] = [];
	/** How badly the internals are damaged, 0 to 1, as of the last step. */
	damage = 0;
	/** Interference from outside, as from a weapon that scrambles instruments, 0 to 1. */
	jammed = 0;
	/** How badly a black hole, or something like it, throws the instruments off, 0 to 1. It eases toward `strain`. */
	distortion = 0;
	strain = 0;

	/** Moves outages and interference on, for internals working at `internals`, 0 to 1. */
	step(dt: number, internals: number): void {
		this.clock += dt;
		this.distortion += (this.strain - this.distortion) * Math.min(1, dt * EASE);
		if (this.distortion < 0.01 && !this.strain) this.distortion = 0;
		this.damage = Math.max(0, Math.min(1, (SOUND - internals) / SOUND));
		for (const [system, left] of this.out) {
			if (left - dt > 0) this.out.set(system, left - dt);
			else this.out.delete(system);
		}
		if (this.damage > 0)
			for (const [system, { rate, seconds }] of Object.entries(OUTAGES) as [
				ShipSystem,
				(typeof OUTAGES)[ShipSystem]
			][]) {
				if (this.out.has(system) || Math.random() > rate * this.damage * dt) continue;
				this.out.set(system, between(seconds) * (0.5 + this.damage));
				this.fresh.push(system);
			}
		this.burst = Math.max(0, this.burst - dt);
		const flicker = Math.max(0, Math.min(1, (STEADY - internals) / STEADY));
		if (!this.burst && flicker && Math.random() < BURSTS * flicker * flicker * dt) {
			this.burst = between(BURST_SECONDS);
			this.strength = 0.25 + Math.random() * 0.75 * Math.sqrt(flicker);
		}
	}

	/** Whether a system is out at the moment. */
	down(system: ShipSystem): boolean {
		return this.out.has(system);
	}

	/** The systems that went down since the last time. */
	failed(): ShipSystem[] {
		const fresh = this.fresh;
		this.fresh = [];
		return fresh;
	}

	/** How strong the interference across the instruments is now, 0 for none, up to 1. */
	get interference(): number {
		const garbled = Math.max(0, (this.distortion - LEGIBLE) / (1 - LEGIBLE)) * 0.6;
		return Math.max(this.burst ? this.strength : 0, this.jammed, garbled);
	}

	/** Puts everything right, as a port does. */
	clear(): void {
		this.out.clear();
		this.burst = 0;
		this.distortion = this.strain = 0;
		this.damage = 0;
	}

	/**
	 * Swaps some of a text's characters for noise that changes every few frames, while there's
	 * interference. The same text scrambles the same way within one flicker.
	 */
	scramble(text: string): string {
		const strength = this.interference;
		if (!strength) return text;
		const tick = Math.floor(this.clock / FLICKER);
		let out = '';
		for (let index = 0; index < text.length; index++) {
			const char = text[index];
			const roll = noise(index, tick, text.length);
			out +=
				char === ' ' || roll > strength * 0.6
					? char
					: NOISE[Math.floor(noise(index, tick + 7, 3) * NOISE.length)];
		}
		return out;
	}
}

/** A repeatable random number from 0 to 1 for a character at a moment. */
function noise(index: number, tick: number, salt: number): number {
	const value = Math.sin(index * 12.9898 + tick * 78.233 + salt * 37.719) * 43758.5453;
	return value - Math.floor(value);
}

/**
 * Draws interference over a part of the instruments: grain, and bands of what's drawn there torn
 * sideways, in `color`. `area` is in the canvas's CSS pixels.
 */
export function drawInterference(
	ctx: CanvasRenderingContext2D,
	area: { x: number; y: number; width: number; height: number },
	strength: number,
	color: string
): void {
	if (strength <= 0 || area.width <= 0 || area.height <= 0) return;
	const { canvas } = ctx;
	const scale = canvas.width / (canvas.clientWidth || canvas.width);
	ctx.save();
	ctx.setTransform(1, 0, 0, 1, 0, 0);
	const [x, y, w, h] = [area.x, area.y, area.width, area.height].map((n) => n * scale);
	const tears = 1 + Math.floor(strength * 4);
	for (let tear = 0; tear < tears; tear++) {
		const band = Math.max(2, Math.random() * h * 0.12);
		const top = y + Math.random() * (h - band);
		const shift = (Math.random() - 0.5) * w * 0.15 * strength;
		ctx.drawImage(canvas, x, top, w, band, x + shift, top, w, band);
	}
	ctx.globalAlpha = 0.35 * strength;
	ctx.fillStyle = color;
	const grains = Math.floor((w * h * strength) / 900);
	for (let grain = 0; grain < grains; grain++)
		ctx.fillRect(x + Math.random() * w, y + Math.random() * h, scale * 1.5, scale);
	ctx.restore();
}
