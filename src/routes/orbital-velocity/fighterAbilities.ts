import {
	abilityAt,
	ABILITIES,
	kitCharges,
	type ChargedAbility,
	type FighterAbility,
	type FighterKit
} from '$lib/data/orbitalVelocity/fighterKits';
import { WEAPONS } from '$lib/data/orbitalVelocity/weapons';
import type { OutfitId, ShipState, WeaponId } from '$lib/types/orbitalVelocity';
import type { SlotNow } from './SecondaryBar.svelte';

/** How long a press of a bomb's key turns into a mine, in ms. */
export const HOLD_FOR_MINE = 260;
/** What a rocket multiplies the ship's acceleration and top speed by, and for how many seconds. */
export const ROCKET = { seconds: 1.5, acceleration: 7, speed: 2.3 };
export const KIT_BOOST = 1.5;
const PORTAL_SECONDS = 90;
const DECOY_SECONDS = WEAPONS.decoy.life;
/** Seconds until one that was used is back, as there's no new life to wait for out in space. */
const RESTOCK: Record<ChargedAbility, number> = {
	burst: 45,
	repel: 45,
	decoy: 45,
	rocket: 30,
	portal: 90
};
/** Seconds a shot that was asked for waits for its launcher to be ready. */
const QUEUED = 0.6;
/** The share of the bar that the cloak and the antiwarp field leave alone. */
export const ABILITY_RESERVE = 0.1;

type Look = { shape: NonNullable<SlotNow['shape']>; tone: string };

const ABILITY_LOOKS: Record<FighterAbility, Look> = {
	bomb: { shape: 'starBomb', tone: '#ffc22e' },
	burst: { shape: 'burst', tone: '#8f8cff' },
	fan: { shape: 'fan', tone: '#4f9dff' },
	cloak: { shape: 'cloak', tone: '#8fa4c8' },
	antiwarp: { shape: 'antiwarp', tone: '#d66bff' },
	repel: { shape: 'repel', tone: '#f0a818' },
	decoy: { shape: 'decoy', tone: '#a06cff' },
	rocket: { shape: 'boost', tone: '#ff6a2e' },
	portal: { shape: 'portal', tone: '#2fc7b0' }
};
const EMP_BOMB: Look = { shape: 'empBomb', tone: '#4d7dff' };

export const lookOf = (ability: FighterAbility, { bomb }: FighterKit): Look =>
	ability === 'bomb' && bomb === 'emp-bomb' ? EMP_BOMB : ABILITY_LOOKS[ability];

/** What a fighter's pilot can do besides shooting, and how much of it is left. */
export class FighterAbilities {
	kit: FighterKit | undefined;
	private charges: Partial<Record<ChargedAbility, number>> = {};
	private waits: Partial<Record<ChargedAbility, number>> = {};
	private queue = new Map<OutfitId, number>();
	fan = false;
	antiwarp = false;
	/** Seconds the rocket still burns. */
	private burning = 0;
	portal: { x: number; y: number; left: number } | null = null;
	decoy: { ship: ShipState; left: number } | null = null;

	fit(kit: FighterKit | undefined): void {
		if (kit === this.kit) return;
		this.kit = kit;
		this.reset();
	}

	reset(): void {
		this.charges = this.kit ? kitCharges(this.kit) : {};
		this.waits = {};
		this.fan = false;
		this.leave();
	}

	/** Ends whatever only makes sense in the system the ship was in. */
	leave(): void {
		this.queue.clear();
		this.antiwarp = false;
		this.burning = 0;
		this.portal = this.decoy = null;
	}

	left(ability: ChargedAbility): number {
		return this.charges[ability] ?? 0;
	}

	private spend(ability: ChargedAbility): void {
		this.charges[ability] = this.left(ability) - 1;
		this.waits[ability] ||= RESTOCK[ability];
	}

	/** Asks for a shot from one of the ship's own launchers. */
	ask(outfit: OutfitId): void {
		this.queue.set(outfit, QUEUED);
	}

	/** Whether a launcher should fire now, with the trigger held or not. */
	launches(outfit: OutfitId | undefined, firing: boolean): boolean {
		if (!outfit) return false;
		if (outfit === 'blue-fan') return this.fan && firing;
		if (outfit === 'antiwarp') return this.antiwarp;
		return this.queue.has(outfit);
	}

	/** Takes note of what one of its launchers fired. */
	fired(weapon: WeaponId, ship: ShipState): void {
		this.queue.delete(weapon as OutfitId);
		if (weapon === 'burst' || weapon === 'repel' || weapon === 'decoy') this.spend(weapon);
		if (weapon === 'decoy')
			this.decoy = { ship: { ...ship, thrust: true, boost: false }, left: DECOY_SECONDS };
	}

	get rocketing(): boolean {
		return this.burning > 0;
	}

	lightRocket(): boolean {
		if (this.rocketing || !this.left('rocket')) return false;
		this.spend('rocket');
		this.burning = ROCKET.seconds;
		return true;
	}

	/** Marks a place, or gives back the one that was marked and uses it up. */
	usePortal({ x, y }: { x: number; y: number }): 'marked' | { x: number; y: number } | null {
		if (this.portal) {
			const { portal } = this;
			this.portal = null;
			return portal;
		}
		if (!this.left('portal')) return null;
		this.spend('portal');
		this.portal = { x, y, left: PORTAL_SECONDS };
		return 'marked';
	}

	step(dt: number): void {
		const { kit, queue, decoy, portal } = this;
		if (!kit) return;
		for (const [outfit, left] of queue)
			if (left > dt) queue.set(outfit, left - dt);
			else queue.delete(outfit);
		this.burning = Math.max(0, this.burning - dt);
		if (portal && (portal.left -= dt) <= 0) this.portal = null;
		if (decoy) {
			decoy.left -= dt;
			decoy.ship.x += decoy.ship.vx * dt;
			decoy.ship.y += decoy.ship.vy * dt;
			if (decoy.left <= 0) this.decoy = null;
		}
		const most = kitCharges(kit);
		for (const ability of Object.keys(this.waits) as ChargedAbility[]) {
			const wait = (this.waits[ability] ?? 0) - dt;
			if (wait > 0) {
				this.waits[ability] = wait;
				continue;
			}
			this.charges[ability] = Math.min(most[ability], this.left(ability) + 1);
			if (this.left(ability) < most[ability]) this.waits[ability] = RESTOCK[ability];
			else delete this.waits[ability];
		}
	}

	/** The five keys as tiles, with null where the ship has nothing. */
	tiles(cloaked: boolean, energy: number, readyOf: (outfit: OutfitId) => number): (SlotNow | null)[] {
		const { kit } = this;
		if (!kit) return [];
		return abilityAt(kit).map((ability): SlotNow | null => {
			if (!ability) return null;
			const { name, about } = ABILITIES[ability];
			const tile = {
				label: name,
				about,
				...lookOf(ability, kit),
				left: null,
				ready: 1
			};
			if (ability === 'bomb') {
				const cost = WEAPONS[kit.bomb!].energy ?? 0;
				return { ...tile, note: 'Hold: mine', ready: readyOf(kit.bomb!), spent: energy < cost };
			}
			if (ability === 'fan') return { ...tile, on: this.fan };
			if (ability === 'cloak') return { ...tile, on: cloaked };
			if (ability === 'antiwarp') return { ...tile, on: this.antiwarp };
			const left = this.left(ability);
			const wait = this.waits[ability];
			const open = ability === 'portal' && this.portal;
			return {
				...tile,
				left,
				...(open && { on: true, note: `${Math.ceil(open.left)} s` }),
				ready: left || open || !wait ? 1 : 1 - wait / RESTOCK[ability],
				spent: !left && !open
			};
		});
	}
}
