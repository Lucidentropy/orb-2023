import { ECHO_DELAY } from '$lib/data/orbitalVelocity/anomalies';
import {
	DISSONANT,
	DISSONANT_PLACES,
	PERILS,
	sectorOf,
	type Sector
} from '$lib/data/orbitalVelocity/dissonant';
import { STRAY_LINES, STRAY_VOICES } from '$lib/data/orbitalVelocity/dissonantRadio';
import { regionOf } from '$lib/data/orbitalVelocity/regions';
import type { Anomaly, SectorId, ShipState, StarSystem } from '$lib/types/orbitalVelocity';
import { toHex } from '$lib/orbitalVelocity/colors';
import { between, type Random } from '$lib/orbitalVelocity/random';
import { chance, garbleText, TICK, writeApart } from './garble';
import type { HudPalette } from './hud';
import type { placeDestination } from './jumpGauge';
import type { RadarShip } from './radar';

/** The name of the sector or region under a system's, as shares of the size of that. */
export const SECTOR_SIZE = 0.46;
export const SECTOR_TOP = 1.16;

/** Bright enough to read on black. */
export const sectorColor = ({ color }: Sector): string =>
	`rgb(${color.map((part) => Math.round(part * 0.7 + 76)).join(' ')})`;

/** The Border's own color is too dark to read. */
const BORDER = '#d5dbe2';

/** The sector or region a system is in, as its title names it, or null if it's in neither. */
export function areaOf(id: string): { name: string; color: string } | null {
	const sector = sectorOf(id);
	if (sector) return { name: sector.name, color: sectorColor(sector) };
	const region = regionOf(id);
	if (!region) return null;
	return { name: region.name, color: region.kind === 'border' ? BORDER : toHex(region.color) };
}

/** Seconds each line of the title takes to settle, and when it starts to. */
const NAME = { from: 0, takes: 0.7 };
const SECTOR = { from: 0.5, takes: 0.9 };
/** When a settled title starts to slip, how often it does, and the share of letters it loses. */
const SLIPS = { from: 1.5, chance: 0.05, letters: 0.3 };

/** Static over the radar, 0 to 1, and ships on it that aren't there. */
const SNOW = 0.5;
const BLIPS = { most: 4, near: 1200, far: 4600, lasts: [4, 11], speed: 90 };
/** How full of heat a ship gets by itself, and how much of its room that adds each second. */
const HEAT = { share: 0.5, rate: 0.03 };
/** Seconds between ripples, and the share of its speed a ship that coasts loses each second. */
const WATER = { every: 0.9, drag: 0.22, moving: 20 };
const COPY_ALPHA = 0.5;
const RADIO = { first: 8, every: [22, 55] };
const CRACKS = { every: [5, 12], lasts: 5, reach: 900 };
/** The faint light a ship throws around itself where nothing else does. */
const LAMP = { color: [0.75, 0.85, 1] as [number, number, number], strength: 0.16, reach: 340 };

interface Blip {
	ship: ShipState;
	until: number;
}

/** What the game does for the sector the pilot is in. Times are in seconds. */
export interface DissonantSigns {
	ripple(): void;
	radio(name: string, text: string): void;
}

const pick = <T>(random: Random, list: readonly T[]): T => list[Math.floor(random() * list.length)];

/** The title on arrival in any system, and what the sectors of dissonant space do to a ship and its instruments. */
export class Dissonance {
	/** Only while the pilot is in dissonant space. */
	sector: SectorId | null = null;
	private name = '';
	private area: ReturnType<typeof areaOf> = null;
	private arrivedAt = -Infinity;
	private now = 0;
	private blips: Blip[] = [];
	private trail: { at: number; ship: ShipState }[] = [];
	private rippleDue = 0;
	private radioDue = 0;
	private crackDue = 0;
	private crack: (Anomaly & { at: number }) | null = null;

	constructor(private random: Random = Math.random) {}

	/** The pilot is in another system. */
	enter({ id, name }: Pick<StarSystem, 'id' | 'name'>, now: number, arriving: boolean): void {
		this.sector = DISSONANT_PLACES.get(id)?.sector ?? null;
		this.name = name;
		this.area = areaOf(id);
		this.now = now;
		this.arrivedAt = arriving ? now : -Infinity;
		this.blips = [];
		this.trail = [];
		this.crack = null;
		this.rippleDue = now;
		this.radioDue = now + RADIO.first;
		this.crackDue = now + 2;
	}

	/** Whether the title is still up. */
	get arriving(): boolean {
		return this.now - this.arrivedAt < DISSONANT.arrival;
	}

	/** Nothing happens around the ship just now, as it's jumping or landed. */
	wait(now: number): void {
		this.now = now;
		this.trail = [];
		this.crack = null;
	}

	step(now: number, me: ShipState, hidden: boolean, signs: DissonantSigns): void {
		this.now = now;
		const { random, sector } = this;
		if (sector === 'null') this.stepBlips(me);
		if (sector === 'abyss' && now >= this.rippleDue) {
			this.rippleDue = now + WATER.every;
			if (!hidden && Math.hypot(me.vx, me.vy) > WATER.moving) signs.ripple();
		}
		if (sector === 'absent') {
			if (hidden) this.trail = [];
			else this.trail.push({ at: now, ship: { ...me } });
			while (this.trail.length > 1 && this.trail[1].at <= now - ECHO_DELAY) this.trail.shift();
		}
		if (sector === 'forsaken' && now >= this.radioDue) {
			this.radioDue = now + between(random, RADIO.every as [number, number]);
			signs.radio(pick(random, STRAY_VOICES), pick(random, STRAY_LINES));
		}
		if (sector === 'lacuna') {
			if (this.crack && now - this.crack.at > CRACKS.lasts) this.crack = null;
			if (!this.crack && now >= this.crackDue) {
				this.crackDue = now + CRACKS.lasts + between(random, CRACKS.every as [number, number]);
				this.crack = {
					id: random() < 0.7 ? 'shatter' : 'fold',
					pilot: '',
					x: me.x + (random() - 0.5) * CRACKS.reach,
					y: me.y + (random() - 0.5) * CRACKS.reach,
					angle: random() * Math.PI * 2,
					seconds: CRACKS.lasts,
					at: now
				};
			}
		}
	}

	private stepBlips(me: ShipState): void {
		const { random, now } = this;
		this.blips = this.blips.filter(({ until }) => until > now);
		if (this.blips.length >= BLIPS.most) return;
		const [side, away] = [random() * Math.PI * 2, between(random, [BLIPS.near, BLIPS.far])];
		const heading = random() * Math.PI * 2;
		this.blips.push({
			until: now + between(random, BLIPS.lasts as [number, number]),
			ship: {
				...me,
				x: me.x + Math.sin(side) * away,
				y: me.y - Math.cos(side) * away,
				vx: Math.sin(heading) * BLIPS.speed,
				vy: -Math.cos(heading) * BLIPS.speed,
				angle: heading,
				landed: null,
				jumping: false
			}
		});
	}

	/** Static from the sector itself, 0 to 1. */
	get snow(): number {
		return this.sector === 'null' ? SNOW : 0;
	}

	/** Ships on the radar that aren't there. */
	get contacts(): RadarShip[] {
		return this.blips.map(({ ship, until }) => ({
			ship: {
				...ship,
				x: ship.x - ship.vx * (until - this.now),
				y: ship.y - ship.vy * (until - this.now)
			},
			trader: true,
			faction: undefined,
			targeted: false
		}));
	}

	/** The heat a ship gathers in `dt` seconds, by itself or by running its engines, on top of what it loses in that time. */
	heatFor(
		{ now, room, cooling }: { now: number; room: number; cooling: number },
		dt: number,
		thrust = false
	) {
		if (this.sector !== 'barren') return 0;
		if (thrust) return (cooling + room * PERILS.burn.engines) * dt;
		if (now >= room * HEAT.share) return 0;
		return (cooling + room * HEAT.rate) * dt;
	}

	/** What's left of the speed of a ship that's coasting after `dt` seconds. */
	drag(dt: number): number {
		return this.sector === 'abyss' ? Math.exp(-WATER.drag * dt) : 1;
	}

	/** Where the copy of the ship is, or null while there's none. */
	get copy(): { ship: ShipState; alpha: number } | null {
		const [first] = this.trail;
		return this.sector === 'absent' && first && first.at <= this.now - ECHO_DELAY
			? { ship: first.ship, alpha: COPY_ALPHA }
			: null;
	}

	/** The crack across space, and how far along it is, 0 to 1. */
	get crackNow(): { anomaly: Anomaly & { id: 'shatter' | 'fold' }; age: number } | null {
		const { crack } = this;
		if (!crack) return null;
		const age = (this.now - crack.at) / CRACKS.lasts;
		return age < 1 ? { anomaly: crack as Anomaly & { id: 'shatter' | 'fold' }, age } : null;
	}

	get lamp() {
		return this.sector === 'void' ? LAMP : null;
	}

	/** Draws the system's name with the sector or region under it, garbled at first in dissonant space. Returns whether it did. */
	drawTitle(
		ctx: CanvasRenderingContext2D,
		place: ReturnType<typeof placeDestination>,
		{ ink, outline, letters }: HudPalette,
		calm: boolean
	): boolean {
		const since = this.now - this.arrivedAt;
		if (!place || since < 0 || since >= DISSONANT.arrival) return false;
		const { x, y, width, size } = place;
		ctx.save();
		const plain = !this.sector;
		const fade = Math.min(1, plain ? 1 : since * 4, (DISSONANT.arrival - since) / 1.2);
		ctx.globalAlpha = calm ? 1 : Math.max(0, fade);
		ctx.textAlign = 'center';
		ctx.textBaseline = 'top';
		ctx.strokeStyle = outline;
		ctx.lineWidth = 3;
		ctx.lineJoin = 'round';
		const line = (
			text: string,
			size: number,
			top: number,
			color: string,
			{ from, takes }: typeof NAME
		) => {
			if (plain) {
				ctx.font = `${size}px ${letters}`;
				ctx.fillStyle = color;
				ctx.strokeText(text, x, top, width);
				ctx.fillText(text, x, top, width);
				return;
			}
			const settled = calm ? 1 : Math.min(1, Math.max(0, (since - from) / takes));
			if (!calm && since < from) return;
			const tick = Math.floor(since / TICK);
			const slips = !calm && since > SLIPS.from && chance(tick, top) < SLIPS.chance;
			const lost = slips ? SLIPS.letters : 1 - settled;
			const shown = garbleText(text, { lost, tick }, top);
			ctx.font = `${size}px ${letters}`;
			const apart = calm ? 0 : size * (slips ? 0.14 : 0.03 + 0.1 * (1 - settled));
			ctx.strokeText(shown, x, top, width);
			writeApart(ctx, shown, x, top, apart, color, width);
		};
		line(this.name, size, y, ink, NAME);
		const { area } = this;
		if (area) line(area.name, size * SECTOR_SIZE, y + size * SECTOR_TOP, area.color, SECTOR);
		ctx.restore();
		return true;
	}
}
