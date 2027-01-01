import {
	aboard,
	CREW,
	crewAfterBoarding,
	crewInBar,
	isCrew,
	seatsOn,
	withCrew
} from '$lib/data/orbitalVelocity/crew';
import type { CrewId, PilotSave, SystemObject } from '$lib/types/orbitalVelocity';

/** What the room gives the crews to work with. */
export interface CrewRoom {
	saveOf(id: string): PilotSave | null;
	/** The port a pilot is landed at. */
	portOf(id: string): SystemObject | null;
	/** Whether a pilot can change seats where they are without landing. */
	canReseat(id: string): boolean;
	keep(id: string, save: PilotSave): void;
	refuse(id: string, text: string): void;
}

/** Who pilots take on, and who gets a seat. Seats only change hands in port, or where there's no port to go to. */
export class Crews {
	/** The ships each pilot has looked around this visit, as each only has one chance of someone aboard. */
	private searched = new Map<string, Set<string>>();

	constructor(private room: CrewRoom) {}

	forget(id: string): void {
		this.searched.delete(id);
	}

	handle(id: string, update: Record<string, unknown>): void {
		const save = this.room.saveOf(id);
		if (!save) return;
		if ('searched' in update) return this.search(id, save, update.searched, update.faction);
		const port = this.room.portOf(id);
		if (!port && !this.room.canReseat(id))
			return this.room.refuse(id, 'Land somewhere to change who has a seat');
		if (port && isCrew(update.join)) return this.join(id, save, port, update.join);
		if (isCrew(update.seat)) return this.seat(id, save, update.seat);
		if (isCrew(update.rest)) return this.rest(id, save, update.rest);
	}

	private search(id: string, save: PilotSave, ship: unknown, faction: unknown): void {
		if (typeof ship !== 'string' || ship.length > 64) return;
		const searched = this.searched.get(id) ?? new Set<string>();
		this.searched.set(id, searched);
		if (searched.has(ship)) return;
		searched.add(ship);
		const crew = crewAfterBoarding(save.crew, save.ship.shipClass, faction);
		if (crew !== save.crew) this.room.keep(id, { ...save, crew });
	}

	private join(id: string, save: PilotSave, port: SystemObject, who: CrewId): void {
		const here = crewInBar(port.id, save).find((one) => one.id === who);
		if (!here) return this.room.refuse(id, `${CREW[who].name} isn’t here`);
		if (!here.ready) return this.room.refuse(id, `${CREW[who].name} won’t join you yet`);
		this.room.keep(id, { ...save, crew: withCrew(save.crew, who, save.ship.shipClass) });
	}

	private seat(id: string, save: PilotSave, who: CrewId): void {
		const { crew, ship } = save;
		const seated = aboard(crew, ship.shipClass);
		if (!(who in crew.days) || seated.includes(who)) return;
		if (seated.length >= seatsOn(ship.shipClass))
			return this.room.refuse(id, 'Every seat is taken. Have someone sit out first');
		this.room.keep(id, { ...save, crew: { ...crew, seats: [...seated, who] } });
	}

	/** Those waiting for a bigger ship lose their place too, so nobody moves up into the seat by themselves. */
	private rest(id: string, save: PilotSave, who: CrewId): void {
		const { crew, ship } = save;
		const seated = aboard(crew, ship.shipClass);
		if (!seated.includes(who)) return;
		const seats = seated.filter((one) => one !== who);
		this.room.keep(id, { ...save, crew: { ...crew, seats } });
	}
}
