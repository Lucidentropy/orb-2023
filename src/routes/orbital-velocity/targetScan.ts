import { LAW } from '$lib/data/orbitalVelocity/law';

/**
 * The pilot's own contraband scanner, which works as the patrols' do: it has to stay close to the
 * target for a few seconds, and remembers what it has been through until the pilot leaves.
 */
export class TargetScan {
	private done = new Set<string>();
	private target: string | null = null;
	private seconds = 0;

	/** Moves the scan of the target on. True once, when it's finished. */
	step(dt: number, target: string | null, distance: number): boolean {
		if (target !== this.target || distance > LAW.scanReach) this.seconds = 0;
		this.target = target;
		if (!target || this.done.has(target) || distance > LAW.scanReach) return false;
		this.seconds += dt;
		if (this.seconds < LAW.scanSeconds) return false;
		this.done.add(target);
		return true;
	}

	/** How far along the scan of a ship is, from 0 to 1. */
	progress(id: string): number {
		if (this.done.has(id)) return 1;
		return id === this.target ? this.seconds / LAW.scanSeconds : 0;
	}

	clear(): void {
		this.done.clear();
		this.target = null;
		this.seconds = 0;
	}
}
