import type { DamageType, Weapon } from '$lib/types/orbitalVelocity';

/** How hot a ship is. `base` is what its class holds, which its own weapons and engines heat it by. */
export interface Heat {
	now: number;
	/** It got as hot as it can, and hasn't cooled back down to `COOLED` yet. */
	over: boolean;
	base: number;
	/** The most it holds, heat sinks included. */
	room: number;
	/** Lost each second. */
	cooling: number;
	/** The share of the heat from hits that it shrugs off, 0 to 1. */
	resist: number;
}

export type HeatSpecs = Omit<Heat, 'now' | 'over'>;

/** Seconds a ship without radiators or heat sinks takes to cool from full to nothing. */
const COOLS_IN = 15;
/** Heat for each point of damage a hit does, by what it's made of. The rest don't heat anything. */
const HEATS: Partial<Record<DamageType, number>> = { energy: 1.8, thermal: 0.9 };
/** The share of its room from which heat gets in the way, and the one an overheated ship has to cool to. */
const HOT = 0.6;
const COOLED = 0.7;
/** What heat does right before a ship overheats: how much longer reloading takes, and the shares of its recharging and turning it loses. */
const WORST = { reload: 0.8, recharge: 0.6, turn: 0.35 };
/** How many times as long an overheated ship's weapons take to reload. */
const OVERHEATED = 2.6;
/** The share of what a ship's class holds that firing off a full charge of its weapon power heats it by. */
const OWN_FIRE = 0.25;
/** The least heat any ship has room for, for those with next to no hull. */
const LEAST_ROOM = 10;

/** How a ship with this much shield and hull of its own deals with heat, with what its outfits add as shares. */
export function heatSpecs(
	{ shield, health }: { shield: number; health: number },
	{ heatRoom = 0, cooling = 0, heatResist = 0 } = {}
): HeatSpecs {
	const base = Math.max(LEAST_ROOM, (shield + health) / 2);
	return {
		base,
		room: base * (1 + heatRoom),
		cooling: (base / COOLS_IN) * (1 + cooling),
		resist: heatResist
	};
}

export const coldHeat = (specs: HeatSpecs): Heat => ({ ...specs, now: 0, over: false });

/** How full of heat a ship is, 0 to 1. */
export const heatShare = ({ now, room }: Heat) => Math.min(1, now / room);

/** Heats a ship up. At the top it overheats. */
export function warm(heat: Heat, amount: number): void {
	if (amount <= 0) return;
	heat.now = Math.min(heat.room, heat.now + amount);
	if (heat.now >= heat.room) heat.over = true;
}

/** Heats a ship by firing off this share of a full charge of its weapon power. */
export const warmByFiring = (heat: Heat, drawn: number) => warm(heat, heat.base * OWN_FIRE * drawn);

export function cool(heat: Heat, dt: number): void {
	heat.now = Math.max(0, Math.min(heat.room, heat.now) - heat.cooling * dt);
	if (heat.now <= heat.room * COOLED) heat.over = false;
}

/** Gets rid of a share of the heat at once. */
export function flushHeat(heat: Heat, share: number): void {
	heat.now *= 1 - share;
	if (heat.now <= heat.room * COOLED) heat.over = false;
}

/** The heat in one whole hit, before shields and plating. */
export const heatIn = ({
	damage,
	type,
	heat = 0
}: Pick<Weapon, 'damage' | 'type' | 'heat'>): number =>
	((damage.shield + damage.hull) / 2) * (HEATS[type] ?? 0) + heat;

/** What a ship's heat does to it just now. */
export function heatEffects(heat: Heat) {
	const { over } = heat;
	const bad = over ? 1 : Math.max(0, (heatShare(heat) - HOT) / (1 - HOT));
	return {
		hot: bad > 0,
		/** How many times as long its weapons take to reload. */
		reload: over ? OVERHEATED : 1 + WORST.reload * bad,
		/** Shares of its shield recharge, weapon power recharge and turning it has left. */
		recharge: 1 - WORST.recharge * bad,
		power: over ? 0 : 1 - WORST.recharge * bad,
		turn: 1 - WORST.turn * bad
	};
}
