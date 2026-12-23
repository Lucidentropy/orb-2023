import { hashText } from '$lib/orbitalVelocity/random';
import type { CloakEffect, FactionId, ShipClassId } from '$lib/types/orbitalVelocity';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';

/** How much of a cloaked ship its own pilot still sees, and someone with a cloak scanner. */
const OWN_GHOST = 0.22;
const SCANNED_GHOST = 0.3;
/** How hidden a ship has to be before it's off the radar and can't be targeted, 0 to 1. */
const UNSEEN = 0.6;

/** A cloaking device on the pilot's own ship: on until it's switched off or something knocks it off. */
export class Cloak {
	on = false;
	/** How far out of sight the ship is, 0 to 1. */
	private level = 0;

	/** Switches it. Returns whether it's on now. */
	toggle(): boolean {
		this.on = !this.on;
		return this.on;
	}

	/** Knocks it off. Returns whether it was on. */
	drop(): boolean {
		const was = this.on;
		this.on = false;
		return was;
	}

	/** Moves it on. Returns true once, at the moment the ship is out of sight. */
	step(dt: number, device: CloakEffect | null): boolean {
		if (!device) this.on = false;
		const was = this.level;
		const change = dt / (device?.fade ?? 0.5);
		this.level = Math.max(0, Math.min(1, this.level + (this.on ? change : -change)));
		return was < 1 && this.level >= 1;
	}

	/** Whether nobody else can see the ship just now. */
	get hidden(): boolean {
		return this.level >= 1;
	}

	/** How much of the ship shows to its own pilot, 0 to 1. */
	get shown(): number {
		return 1 - this.level * (1 - OWN_GHOST);
	}
}

/** The share of pirate ships that have a cloak, up to the largest tier that carries one. */
const PIRATE_CLOAKS = 0.14;
const MOST_TIER = 4;
/** How close to the pilot a cloaked ship is when it shows itself to open fire, in pixels. */
const STRIKE_RANGE = 620;
/** Seconds one takes to fade in or out. */
const NPC_FADE = 1.1;

/** Whether a ship nobody is playing has a cloak. The same ships do every time. */
export const hasCloak = (id: string, shipClass: ShipClassId, faction?: FactionId | null) =>
	faction === 'pirates' &&
	SHIPS[shipClass].tier <= MOST_TIER &&
	(hashText(`cloak:${id}`) % 1000) / 1000 < PIRATE_CLOAKS;

/**
 * The cloaks on ships nobody is playing: they stay out of sight until they're close enough to a
 * pilot they're after to open fire, go back out of sight to get away once they've had enough,
 * and anything that takes their power shows them.
 */
export class NpcCloaks {
	private levels = new Map<string, number>();

	/** Moves one ship's cloak on. `striking` is in a fight with the pilot, `down` without power. */
	step(id: string, dt: number, distance: number, striking: boolean, down: boolean): void {
		const hide = !down && !(striking && distance < STRIKE_RANGE);
		const level = this.levels.get(id) ?? 1;
		const change = dt / NPC_FADE;
		this.levels.set(id, Math.max(0, Math.min(1, level + (hide ? change : -change))));
	}

	/** How much of a ship to draw, 0 to 1. A cloak scanner shows an outline of what's hidden. */
	shown(id: string, scanner: boolean): number {
		const level = this.levels.get(id);
		if (level === undefined) return 1;
		return 1 - level * (scanner ? 1 - SCANNED_GHOST : 1);
	}

	/** Whether a ship is off the radar and can't be targeted. */
	unseen(id: string, scanner: boolean): boolean {
		return !scanner && (this.levels.get(id) ?? 0) > UNSEEN;
	}

	clear(): void {
		this.levels.clear();
	}
}
