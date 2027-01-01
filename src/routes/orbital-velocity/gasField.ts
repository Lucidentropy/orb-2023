import { coverOf, GAS_CLOUDS } from '$lib/data/orbitalVelocity/gasClouds';
import type { GasClouds } from '$lib/types/orbitalVelocity';
import { NOISE_SIZE } from './fog';
import { nebulaNoise, nebulaShape, SHAPE_SIZE } from './nebulaShape';

/** Pixels across a cell, unless the system is so large that it takes more than `MOST` of them. */
const CELL = 32;
const MOST = 512;
/** How much of 255 comes back at a time, and the seconds between those times. */
const BACK = 2;
const REFILL = (GAS_CLOUDS.returns * BACK) / 255;
/** Pixels across the largest clouds. */
const SPREAD = 6000;
/** Of 1, how much of the gas in reach a ship clears in a second. */
const PACE = 3;
/** How far the grid goes past the middle, in radii of the system. Nebulae reach past its edge in places. */
export const GAS_REACH = 1.35;

interface Circle {
	x: number;
	y: number;
	radius: number;
}

interface Box {
	left: number;
	top: number;
	right: number;
	bottom: number;
}

const smooth = (from: number, to: number, value: number): number => {
	const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
	return t * t * (3 - 2 * t);
};

/** How thick the gas is all over a system. Ships clear it as they go, and it slowly comes back. */
export class GasField {
	readonly cells: number;
	readonly cell: number;
	/** The outline of the nebula over all of the grid, `SHAPE_SIZE` to a side: 1 inside, and 0 out of it. */
	readonly shape: Float32Array;
	/** From 0 to 255, row by row from the top left. */
	readonly gas: Uint8Array;
	/** How thick it is before anyone's been there. */
	private whole: Uint8Array;
	private cleared: number[] = [];
	private marked: Uint8Array;
	private due = 0;
	private spare = 0;
	private changed: Box | null = null;

	constructor({ seed, amount, mix }: GasClouds, radius: number) {
		const reach = radius * GAS_REACH;
		this.cell = Math.max(CELL, (reach * 2) / MOST);
		const cells = (this.cells = Math.ceil((reach * 2) / this.cell));
		this.whole = new Uint8Array(cells * cells);
		this.marked = new Uint8Array(cells * cells);
		const noise = nebulaNoise();
		const [across, along] = [(seed * 37) % NOISE_SIZE, (seed * 91) % NOISE_SIZE];
		const shape = (this.shape = nebulaShape(seed, amount, GAS_REACH, mix?.shape));
		const broad = (this.cell / SPREAD) * (NOISE_SIZE / 4);
		const from = 0.8 - coverOf(amount) * 0.8;
		const look = (x: number, y: number) =>
			noise[((y + along) & (NOISE_SIZE - 1)) * NOISE_SIZE + ((x + across) & (NOISE_SIZE - 1))] /
			255;
		const step = SHAPE_SIZE / cells;
		for (let row = 0, at = 0; row < cells; row++) {
			const down = Math.min(SHAPE_SIZE - 1.001, Math.max(0, (row + 0.5) * step - 0.5));
			const line = (down | 0) * SHAPE_SIZE;
			const low = down % 1;
			for (let column = 0; column < cells; column++, at++) {
				const over = Math.min(SHAPE_SIZE - 1.001, Math.max(0, (column + 0.5) * step - 0.5));
				const corner = line + (over | 0);
				const right = over % 1;
				const above = shape[corner] * (1 - right) + shape[corner + 1] * right;
				const below =
					shape[corner + SHAPE_SIZE] * (1 - right) + shape[corner + SHAPE_SIZE + 1] * right;
				const inside = above * (1 - low) + below * low;
				if (inside < 0.02) continue;
				const one = look(column * broad, row * broad);
				const two = look(
					(column * 0.8 - row * 0.6) * broad * 1.37,
					(column * 0.6 + row * 0.8) * broad * 1.37 + 90
				);
				let thick = smooth(from, from + 0.38, one * 0.6 + two * 0.4);
				if (inside < 0.98) {
					const torn = look(
						(column * 0.6 + row * 0.8) * broad * 0.55,
						(row * 0.6 - column * 0.8) * broad * 0.55
					);
					thick *= smooth(0.25, 1, inside * 1.25 + (torn * 0.6 + two * 0.4 - 0.5) * 0.9);
					thick *= Math.min(1, inside * 8);
				}
				this.whole[at] = 255 * thick;
			}
		}
		this.gas = this.whole.slice();
	}

	/** How far into the nebula a place is, 0 to 1. Ships don't change it. */
	inside(x: number, y: number): number {
		const { cell, cells, shape } = this;
		const column = Math.floor((x / (cell * cells) + 0.5) * SHAPE_SIZE);
		const row = Math.floor((y / (cell * cells) + 0.5) * SHAPE_SIZE);
		if (column < 0 || row < 0 || column >= SHAPE_SIZE || row >= SHAPE_SIZE) return 0;
		return shape[row * SHAPE_SIZE + column];
	}

	/** How much of the way between two places is through the nebula, 0 to 1. */
	between(one: { x: number; y: number }, other: { x: number; y: number }): number {
		const middle = this.inside((one.x + other.x) / 2, (one.y + other.y) / 2);
		return (this.inside(one.x, one.y) + this.inside(other.x, other.y) + middle * 2) / 4;
	}

	/** How thick the gas is at a place, 0 to 1. */
	at(x: number, y: number): number {
		const { cell, cells } = this;
		const column = Math.floor(x / cell + cells / 2);
		const row = Math.floor(y / cell + cells / 2);
		if (column < 0 || row < 0 || column >= cells || row >= cells) return 0;
		return this.gas[row * cells + column] / 255;
	}

	/**
	 * Clears the gas around a place for a moment. A ship that `keeps` it takes it in, and any other
	 * pushes half of it aside and leaves more the further out it is, so the edge stays soft. Returns how much went, in square pixels of the thickest gas.
	 */
	clear({ x, y, radius }: Circle, dt: number, keeps = false): number {
		const { cell, cells, gas, whole } = this;
		const [cx, cy, reach] = [x / cell + cells / 2, y / cell + cells / 2, radius / cell];
		const [left, right] = [
			Math.max(0, Math.floor(cx - reach)),
			Math.min(cells - 1, Math.ceil(cx + reach))
		];
		const [top, bottom] = [
			Math.max(0, Math.floor(cy - reach)),
			Math.min(cells - 1, Math.ceil(cy + reach))
		];
		const share = 1 - Math.exp(-PACE * dt);
		let gone = 0;
		for (let row = top; row <= bottom; row++)
			for (let column = left; column <= right; column++) {
				const at = row * cells + column;
				if (!gas[at]) continue;
				const [dx, dy] = [column + 0.5 - cx, row + 0.5 - cy];
				const away = Math.hypot(dx, dy) / reach;
				if (away >= 1) continue;
				const wanted = this.spare + gas[at] * share * (1 - smooth(0.35, 1, away));
				const left = keeps ? 0 : whole[at] * smooth(0.3, 1, away);
				const taken = Math.max(0, Math.min(Math.floor(gas[at] - left), Math.floor(wanted)));
				this.spare = Math.min(1, wanted - taken);
				if (!taken) continue;
				gas[at] -= taken;
				gone += taken;
				this.touch(at, column, row);
				if (!keeps && away > 0) {
					const out = (1.7 - away * 0.6) / away;
					this.push(Math.floor(cx + dx * out), Math.floor(cy + dy * out), taken / 2);
				}
			}
		return (gone / 255) * cell * cell;
	}

	private push(column: number, row: number, amount: number): void {
		const { cells, gas } = this;
		if (column < 0 || row < 0 || column >= cells || row >= cells) return;
		const at = row * cells + column;
		if (!this.whole[at]) return;
		gas[at] = Math.min(255, gas[at] + amount);
		this.touch(at, column, row);
	}

	private touch(at: number, column: number, row: number): void {
		if (!this.marked[at]) {
			this.marked[at] = 1;
			this.cleared.push(at);
		}
		const box = (this.changed ??= { left: column, right: column, top: row, bottom: row });
		if (column < box.left) box.left = column;
		if (column > box.right) box.right = column;
		if (row < box.top) box.top = row;
		if (row > box.bottom) box.bottom = row;
	}

	/** Lets a little gas come back to where it was. */
	step(dt: number): void {
		this.due += dt;
		if (this.due < REFILL) return;
		this.due %= REFILL;
		const { cells, gas, whole, marked } = this;
		const before = this.cleared;
		this.cleared = [];
		for (const at of before) {
			const short = whole[at] - gas[at];
			gas[at] += Math.sign(short) * Math.min(Math.abs(short), BACK);
			marked[at] = 0;
			if (short) this.touch(at, at % cells, Math.floor(at / cells));
		}
	}

	/** The part that's different since the last time this was asked, in cells. */
	takeChanged(): Box | null {
		const { changed } = this;
		this.changed = null;
		return changed;
	}
}
