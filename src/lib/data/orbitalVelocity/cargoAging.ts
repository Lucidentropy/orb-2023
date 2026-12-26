import type { GoodId, Mission, PilotSave } from '$lib/types/orbitalVelocity';
import { mixedAge, tonsNextDay } from './cargoTraits';
import { GOODS } from './goods';
import { cargoText, roomFor } from './missions';
import { complain, COMPLAINTS, minds } from './tours';

const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

/** What a day does to what's aboard: goods get older and may turn, mission cargo grows or shrinks, and tourists get tired of waiting. */
export function dayAboard(save: PilotSave): { save: PilotSave; notes: string[] } {
	const goods = goodsAged(save);
	const missions = missionsAged(goods.save);
	const tours = toursAged(missions.save);
	return { save: tours.save, notes: [...goods.notes, ...missions.notes, ...tours.notes] };
}

function toursAged(save: PilotSave): { save: PilotSave; notes: string[] } {
	const late = (mission: Mission) =>
		minds(mission, 'late') && save.day > (mission.homeBy ?? Infinity);
	if (!save.missions.some(late)) return { save, notes: [] };
	const missions = save.missions.map((mission) =>
		late(mission) ? complain(mission, 'late') : mission
	);
	return {
		save: { ...save, missions },
		notes: [`${COMPLAINTS.late.said} The tip just got smaller.`]
	};
}

function goodsAged(save: PilotSave): { save: PilotSave; notes: string[] } {
	const cargo = { ...save.cargo };
	const paid = { ...save.crew.paid };
	const ages: PilotSave['ages'] = {};
	const notes: string[] = [];
	const held = Object.keys(save.cargo) as GoodId[];
	for (const good of held) if (GOODS[good].turns) ages[good] = (save.ages[good] ?? 0) + 1;
	for (const good of held) {
		const { turns, name } = GOODS[good];
		const tons = save.cargo[good] ?? 0;
		if (!turns || !tons || ages[good]! < turns.days) continue;
		const { into } = turns;
		const had = cargo[into] ?? 0;
		delete cargo[good];
		delete ages[good];
		cargo[into] = had + tons;
		if (GOODS[into].turns) ages[into] = mixedAge(had, ages[into] ?? 0, tons);
		if (paid[good]) paid[into] = (paid[into] ?? 0) + paid[good];
		delete paid[good];
		notes.push(`${name}: ${tons} t turned into ${GOODS[into].name.toLowerCase()}.`);
	}
	return { save: { ...save, cargo, ages, crew: { ...save.crew, paid } }, notes };
}

function missionsAged(save: PilotSave): { save: PilotSave; notes: string[] } {
	const notes: string[] = [];
	let next = save;
	for (const mission of save.missions) {
		const { cargo } = mission;
		if (!mission.loaded || cargo?.kind !== 'goods' || !cargo.trait) continue;
		const wanted = tonsNextDay(cargo.trait, cargo.tons, cargo.start ?? cargo.tons);
		const tons = Math.min(wanted, cargo.tons + roomFor(next, cargo.good ?? null));
		if (tons === cargo.tons) continue;
		const aged: Mission = {
			...mission,
			cargo: { ...cargo, tons },
			pay: Math.round((mission.pay * tons) / cargo.tons)
		};
		next = {
			...next,
			missions: next.missions.map((other) => (other.id === mission.id ? aged : other))
		};
		notes.push(`${capital(cargoText(aged.cargo!))} aboard now, from ${cargo.tons} t.`);
	}
	return { save: next, notes };
}
