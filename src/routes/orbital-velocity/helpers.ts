import { AID, GUARDIAN, GUARDIANS, LOST, willingness } from '$lib/data/orbitalVelocity/helpers';
import type { SpecialPilot } from '$lib/data/orbitalVelocity/specialPilots';
import type { BehaviorClassId, FactionId, PilotSave } from '$lib/types/orbitalVelocity';

/** A ship close by with nothing better to do. */
export interface Bystander {
	id: string;
	distance: number;
	faction?: FactionId | null;
	behaviorClass: BehaviorClassId;
}

export interface Plight {
	/** Whether the pilot is out in space, where anyone could come to them. */
	free: boolean;
	cloaked: boolean;
	/** The factions of those who are after the pilot, and whether one of them started it. */
	foes: (FactionId | null)[];
	attacked: boolean;
	/** What's left of the shield and hull, as shares, and whether there's too little fuel for a jump. */
	shield: number;
	hull: number;
	dry: boolean;
	/** Whether the pilot is far from everything in a system that looks out for that. */
	adrift: boolean;
	standing: PilotSave['standing'];
	around: Bystander[];
	/** How far off the ship that's coming to the pilot is, or null once it's gone, and whether the channel to it is open. */
	distance: number | null;
	talking: boolean;
}

type LeaveReason = 'done' | 'sorted' | 'away' | 'ignored' | 'fight' | 'hidden';

export type HelpCue =
	| { do: 'defend'; ids: string[] }
	| { do: 'guardian'; pilot: SpecialPilot }
	| { do: 'supply'; id: string; what: 'fuel' | 'shield' }
	| { do: 'give'; id: string }
	| { do: 'patrol' }
	| { do: 'call'; id: string }
	| { do: 'leave'; id: string; why: LeaveReason };

const between = ([low, high]: [number, number]) => low + Math.random() * (high - low);

/** Decides who comes to help the pilot, and what they do once they're on their way. */
export class Helpers {
	/** The ship that's coming to the pilot or beside them, and what for. */
	ship: string | null = null;
	kind: 'supply' | 'patrol' | null = null;
	/** Whether the patrol boat has already given the pilot fuel. */
	fueled = false;
	private phase: 'coming' | 'beside' = 'coming';
	private left = 0;
	private talked = false;
	/** Seconds since anyone was after the pilot. */
	private quiet = Infinity;
	/** Whether the shield is only down because the pilot was cloaked. */
	private cloakedDown = false;
	/** The warships that have been asked in this fight, and the ships that have passed on bringing supplies. */
	private asked = new Set<string>();
	private passed = new Set<string>();
	private guardianIn: number | null = null;
	private guardianRest = 0;
	private supplyRest = 0;
	private lostFor = 0;
	private lostRest = 0;
	private sent: 'patrol' | 'guardian' | null = null;

	/** Whether someone has been sent for who hasn't come yet. */
	get summoned(): boolean {
		return !!this.sent;
	}

	/** Has a patrol boat or a captain come whether or not the pilot needs one. */
	summon(who: 'patrol' | 'guardian'): void {
		this.sent = who;
	}

	/** The pilot answered the patrol boat, which leaves once the channel is closed. */
	answered(): void {
		this.phase = 'beside';
		this.talked = true;
	}

	leftSystem(): void {
		this.gone();
		this.quiet = Infinity;
		this.asked.clear();
		this.passed.clear();
		this.guardianIn = null;
		this.lostFor = 0;
	}

	step(dt: number, plight: Plight): HelpCue | null {
		this.guardianRest -= dt;
		this.supplyRest -= dt;
		this.lostRest -= dt;
		if (this.ship && plight.distance === null) this.gone();
		if (!plight.free) return null;
		if (this.sent === 'guardian') return this.bringGuardian();
		const { foes, attacked } = plight;
		if (plight.cloaked) {
			this.cloakedDown = true;
			this.guardianIn = null;
			this.lostFor = 0;
			this.quiet = foes.length ? 0 : this.quiet + dt;
			return this.ship && !plight.talking ? this.leave('hidden') : null;
		}
		if (foes.length || plight.shield >= AID.shield) this.cloakedDown = false;
		if (foes.length) {
			if (attacked && this.quiet > GUARDIAN.over && this.guardianRest <= 0)
				if (Math.random() < GUARDIAN.chance) this.guardianIn = between(GUARDIAN.wait);
			this.quiet = 0;
			return this.fight(dt, plight);
		}
		this.quiet += dt;
		this.guardianIn = null;
		if (this.quiet > GUARDIAN.over) this.asked.clear();
		if (this.ship) return this.attend(dt, plight);
		return this.supplies(plight) ?? this.search(dt, plight);
	}

	private fight(dt: number, { shield, foes, around, standing }: Plight): HelpCue | null {
		const { ship } = this;
		if (ship) {
			const patrols = this.kind === 'patrol';
			if (!patrols) return this.leave('fight');
			this.gone();
			return { do: 'defend', ids: [ship] };
		}
		if (this.guardianIn !== null && (this.guardianIn -= dt) <= 0) return this.bringGuardian();
		if (shield > 0) return null;
		const ids = around
			.filter((one) => one.distance < AID.reach && !this.asked.has(one.id))
			.filter((one) => !one.faction || !foes.includes(one.faction))
			.filter((one) => {
				const chance = willingness(one, 'defend', standing);
				if (chance) this.asked.add(one.id);
				return Math.random() < chance;
			})
			.toSorted((a, b) => a.distance - b.distance)
			.slice(0, AID.defenders)
			.map(({ id }) => id);
		return ids.length ? { do: 'defend', ids } : null;
	}

	private bringGuardian(): HelpCue {
		this.sent = this.guardianIn = null;
		this.guardianRest = GUARDIAN.again;
		return { do: 'guardian', pilot: GUARDIANS[Math.floor(Math.random() * GUARDIANS.length)] };
	}

	private supplies({ dry, shield, hull, around, standing }: Plight): HelpCue | null {
		if (!dry && (shield >= AID.shield || this.cloakedDown) && hull >= AID.hull) {
			this.passed.clear();
			return null;
		}
		if (this.supplyRest > 0) return null;
		for (const one of around.toSorted((a, b) => a.distance - b.distance)) {
			if (one.distance > AID.reach || this.passed.has(one.id)) continue;
			this.passed.add(one.id);
			if (Math.random() >= willingness(one, 'supply', standing)) continue;
			this.supplyRest = AID.again;
			this.comes(one.id, 'supply');
			return { do: 'supply', id: one.id, what: dry ? 'fuel' : 'shield' };
		}
		return null;
	}

	private search(dt: number, { adrift }: Plight): HelpCue | null {
		this.lostFor = adrift ? this.lostFor + dt : 0;
		const due = this.lostFor > LOST.after && this.lostRest <= 0;
		if (!due && this.sent !== 'patrol') return null;
		this.sent = null;
		this.lostRest = LOST.again;
		return { do: 'patrol' };
	}

	/** Takes note of the ship that was sent, which starts on its way. */
	comes(id: string, kind: 'supply' | 'patrol'): void {
		Object.assign(this, { ship: id, kind, phase: 'coming', left: AID.tries });
		this.talked = this.fueled = false;
	}

	private attend(dt: number, plight: Plight): HelpCue | null {
		const { distance, talking, dry, shield, hull } = plight;
		if (talking) return null;
		if (this.talked) return this.leave('done');
		this.left -= dt;
		if (this.phase === 'coming') {
			if (this.kind === 'supply' && !dry && shield >= AID.sorted && hull >= AID.hull)
				return this.leave('sorted');
			if (distance! < AID.beside) {
				this.phase = 'beside';
				this.left = this.kind === 'supply' ? AID.stays : LOST.waits;
				return { do: this.kind === 'supply' ? 'give' : 'call', id: this.ship! };
			}
			return this.left > 0 ? null : this.leave('away');
		}
		if (this.left > 0) return null;
		return this.leave(this.kind === 'supply' ? 'done' : 'ignored');
	}

	private leave(why: LeaveReason): HelpCue {
		const id = this.ship!;
		this.gone();
		return { do: 'leave', id, why };
	}

	private gone(): void {
		this.ship = this.kind = null;
	}
}
