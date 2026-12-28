import type { Attacker, DamageEntry, DamageSource, DeathReport } from '$lib/types/orbitalVelocity';

/** Hull that fire or acid has to eat after the last hit to count as what killed the ship. */
const LINGERS = 1;

/** What has hurt the own ship since it was last whole. */
export class DamageLog {
	private entries = new Map<string, DamageEntry>();
	private latest: DamageEntry | null = null;
	/** Whoever last hit it with a weapon, who fires and acid are put down to. */
	private hitBy: DamageSource | null = null;
	/** Hull lost to fire and acid since that hit. */
	private lingered = 0;
	/** The IDs of the ship that hit it last, and of the one that last hurt the hull. */
	private hitter?: string;
	private killer?: string;
	/** What each ship has done, by its ID. */
	private ships = new Map<string, Attacker>();

	/** `id` is that of the ship that did it. */
	hit(source: DamageSource, weapon: string, shield: number, hull: number, id?: string): void {
		this.hitBy = source;
		this.hitter = id;
		const entry = this.add(source, weapon, shield, hull);
		if (entry && id && source.shipClass) {
			const damage = (this.ships.get(id)?.damage ?? 0) + Math.max(0, shield) + Math.max(0, hull);
			this.ships.set(id, { shipClass: source.shipClass, damage });
		}
		if (!entry || hull <= 0) return;
		this.latest = entry;
		this.killer = id;
		this.lingered = 0;
	}

	/** Damage that goes on after a hit, such as fire, by whoever hit the ship last. */
	lingering(kind: string, hull: number): void {
		const entry = this.add(this.hitBy ?? { name: kind, detail: '' }, kind, 0, hull);
		if (!entry) return;
		this.lingered += hull;
		if (this.latest && this.lingered < LINGERS) return;
		this.latest = entry;
		this.killer = this.hitter;
	}

	/** Damage that nobody did, such as running into a rock. */
	accident(name: string, shield: number, hull: number): void {
		const entry = this.add({ name, detail: '' }, '', shield, hull);
		if (!entry || hull <= 0) return;
		this.latest = entry;
		this.killer = undefined;
	}

	clear(): void {
		this.entries.clear();
		this.ships.clear();
		this.latest = this.hitBy = null;
		this.hitter = this.killer = undefined;
		this.lingered = 0;
	}

	report(overkill: number): DeathReport {
		const entries = [...this.entries.values()]
			.map((entry) => ({ ...entry }))
			.sort((a, b) => b.shield + b.hull - (a.shield + a.hull));
		const total = (of: 'shield' | 'hull') => entries.reduce((sum, entry) => sum + entry[of], 0);
		return {
			killer: this.latest && { ...this.latest },
			shield: total('shield'),
			hull: total('hull'),
			overkill,
			entries,
			dealt: (this.killer && this.ships.get(this.killer)?.damage) || 0,
			ships: [...this.ships]
				.filter(([id]) => id !== this.killer)
				.map(([, attacker]) => ({ ...attacker }))
				.sort((a, b) => b.damage - a.damage)
		};
	}

	private add(
		source: DamageSource,
		weapon: string,
		shield: number,
		hull: number
	): DamageEntry | null {
		if (shield <= 0 && hull <= 0) return null;
		const key = [source.name, source.detail, weapon].join('|');
		let entry = this.entries.get(key);
		if (!entry) this.entries.set(key, (entry = { ...source, weapon, shield: 0, hull: 0 }));
		entry.shield += Math.max(0, shield);
		entry.hull += Math.max(0, hull);
		return entry;
	}
}
