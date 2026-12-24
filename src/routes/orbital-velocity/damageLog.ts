/** Who or what did damage to the own ship, as it was when it did. */
export interface DamageSource {
	name: string;
	/** Its class and who it flies for. */
	detail: string;
}

/** What one weapon of one ship has taken off the own ship. */
export interface DamageEntry extends DamageSource {
	weapon: string;
	shield: number;
	hull: number;
}

/** How the own ship was lost, for the window that says so. */
export interface DeathReport {
	/** What did the last of the damage, if anything is known to have. */
	killer: DamageEntry | null;
	shield: number;
	hull: number;
	/** Everything that did damage, the worst first. */
	entries: DamageEntry[];
}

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

	hit(source: DamageSource, weapon: string, shield: number, hull: number): void {
		this.hitBy = source;
		const entry = this.add(source, weapon, shield, hull);
		if (!entry || hull <= 0) return;
		this.latest = entry;
		this.lingered = 0;
	}

	/** Damage that goes on after a hit, such as fire, by whoever hit the ship last. */
	lingering(kind: string, hull: number): void {
		const entry = this.add(this.hitBy ?? { name: kind, detail: '' }, kind, 0, hull);
		if (!entry) return;
		this.lingered += hull;
		if (!this.latest || this.lingered >= LINGERS) this.latest = entry;
	}

	/** Damage that nobody did, such as running into a rock. */
	accident(name: string, shield: number, hull: number): void {
		const entry = this.add({ name, detail: '' }, '', shield, hull);
		if (entry && hull > 0) this.latest = entry;
	}

	clear(): void {
		this.entries.clear();
		this.latest = this.hitBy = null;
		this.lingered = 0;
	}

	report(): DeathReport {
		const entries = [...this.entries.values()]
			.map((entry) => ({ ...entry }))
			.sort((a, b) => b.shield + b.hull - (a.shield + a.hull));
		const total = (of: 'shield' | 'hull') => entries.reduce((sum, entry) => sum + entry[of], 0);
		return {
			killer: this.latest && { ...this.latest },
			shield: total('shield'),
			hull: total('hull'),
			entries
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
