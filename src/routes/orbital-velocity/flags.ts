import { COUNTRIES, FLAG, FLAG_SECONDS } from '$lib/data/orbitalVelocity/flags';
import type { CountryId } from '$lib/types/orbitalVelocity';

/** The pole's length in pixels, and the least and most of it there is on screen however far the view is zoomed. */
const POLE = 58;
const SHORTEST = 44;
const LONGEST = 90;
/** The flag's height as a share of the pole. */
const CLOTH = 0.46;
/** Pixels high that a flag's picture is kept at. */
const PICTURE = 96;
const STRIPS = 18;
/** How far past upright the pole swings before it settles. */
const SPRING = 1.9;

const poleAt = (near: number) => Math.min(LONGEST, Math.max(POLE * near, SHORTEST));

interface Raised {
	country: CountryId;
	/** Seconds since it started to rise. */
	age: number;
}

/** How far up a flag is after `age` seconds: 0 lies flat on the hull, 1 is upright, and it swings a little past that. */
export function liftOf(age: number): number {
	if (age <= 0 || age >= FLAG_SECONDS) return 0;
	const rising = age / FLAG.rises - 1;
	if (rising < 0) return 1 + (SPRING + 1) * rising ** 3 + SPRING * rising ** 2;
	const dropping = (age - FLAG.rises - FLAG.flies) / FLAG.drops;
	return dropping > 0 ? 1 - dropping ** 2 : 1;
}

/** The flags pilots have up, each on a pole that swings up from the cockpit like the one on a mailbox. */
export class Flags {
	private raised = new Map<string, Raised>();
	private pictures = new Map<CountryId, HTMLCanvasElement | null>();

	raise(id: string, country: CountryId): void {
		this.raised.set(id, { country, age: 0 });
		this.load(country);
	}

	isUp(id: string): boolean {
		return this.raised.has(id);
	}

	/** How far a ship's flag reaches above its cockpit on screen at a zoom of `near`, 0 without one. */
	heightOf(id: string, near: number): number {
		const flag = this.raised.get(id);
		return flag ? poleAt(near) * Math.min(1, liftOf(flag.age)) : 0;
	}

	step(dt: number): void {
		for (const [id, flag] of this.raised) {
			flag.age += dt;
			if (flag.age >= FLAG_SECONDS) this.raised.delete(id);
		}
	}

	clear(): void {
		this.raised.clear();
	}

	private load(country: CountryId): void {
		if (this.pictures.has(country)) return;
		this.pictures.set(country, null);
		const image = new Image();
		image.onload = () => {
			const picture = document.createElement('canvas');
			picture.height = PICTURE;
			picture.width = Math.round((PICTURE * image.width) / image.height);
			picture.getContext('2d')?.drawImage(image, 0, 0, picture.width, picture.height);
			this.pictures.set(country, picture);
		};
		image.onerror = () => this.pictures.delete(country);
		image.src = COUNTRIES[country].flag;
	}

	/** Draws them. `baseOf` says where on screen a ship's cockpit is and at what zoom, or null if the ship can't be seen. */
	draw(
		ctx: CanvasRenderingContext2D,
		baseOf: (id: string) => [x: number, y: number, near: number] | null,
		calm: boolean
	): void {
		for (const [id, { country, age }] of this.raised) {
			const picture = this.pictures.get(country);
			const base = picture && baseOf(id);
			if (!picture || !base) continue;
			const [x, y, near] = base;
			const lift = calm ? 1 : liftOf(age);
			ctx.save();
			ctx.translate(x, y);
			if (calm) ctx.globalAlpha *= Math.min(1, age * 4, (FLAG_SECONDS - age) * 4);
			else {
				ctx.rotate(((1 - lift) * Math.PI) / 2);
				const out = Math.min(1, lift * 3);
				ctx.scale(out, out);
			}
			this.drawFlag(ctx, picture, poleAt(near), calm ? 0 : age);
			ctx.restore();
		}
	}

	private drawFlag(
		ctx: CanvasRenderingContext2D,
		picture: HTMLCanvasElement,
		pole: number,
		age: number
	): void {
		ctx.lineCap = 'round';
		for (const [width, color] of [
			[4.5, 'rgb(0 0 0 / 0.6)'],
			[2.5, '#d5dbe3']
		] as const) {
			ctx.lineWidth = width;
			ctx.strokeStyle = color;
			ctx.beginPath();
			ctx.moveTo(0, 0);
			ctx.lineTo(0, -pole);
			ctx.stroke();
		}
		const tall = pole * CLOTH;
		const wide = (tall * picture.width) / picture.height;
		const step = wide / STRIPS;
		const cut = picture.width / STRIPS;
		for (let i = 0; i < STRIPS; i++) {
			const along = i / STRIPS;
			const phase = age * 9 - along * 6;
			const y = -pole + 1 + Math.sin(phase) * tall * 0.09 * along;
			const x = 1 + i * step;
			ctx.drawImage(picture, i * cut, 0, cut, picture.height, x, y, step + 0.5, tall);
			const shade = Math.cos(phase) * 0.28 * Math.min(1, along * 3);
			ctx.fillStyle = shade > 0 ? `rgb(0 0 0 / ${shade})` : `rgb(255 255 255 / ${-shade * 0.6})`;
			ctx.fillRect(x, y, step, tall);
		}
		ctx.fillStyle = '#e8c25a';
		ctx.beginPath();
		ctx.arc(0, -pole, 2.6, 0, Math.PI * 2);
		ctx.fill();
	}
}
