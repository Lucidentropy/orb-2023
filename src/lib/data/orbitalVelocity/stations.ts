import type {
	ObjectOrbit,
	ObjectProps,
	Station,
	StationClass,
	StationClassId,
	StationLook
} from '$lib/types/orbitalVelocity';
import { STATION_MODELS } from './stationModels';

export const STATIONS: Record<StationClassId, StationClass> = {
	ring: {
		description: 'A station with a turning ring, which gives the people living in it some gravity.',
		landable: true,
		shipyard: false,
		outfitter: true,
		postOffice: true,
		radius: 150,
		axis: [0.34, 0.72, 0.6],
		spin: 0.22,
		model: STATION_MODELS.ring
	},
	outpost: {
		description: 'A few modules bolted to a girder, with a dish pointed at somewhere busier.',
		landable: true,
		shipyard: false,
		outfitter: false,
		postOffice: false,
		radius: 110,
		axis: [-0.45, 0.75, 0.48],
		spin: 0,
		model: STATION_MODELS.outpost
	},
	depot: {
		description:
			'Round fuel tanks on a spine, with booms that reach out to ships. No open flames, please.',
		landable: true,
		shipyard: false,
		outfitter: false,
		postOffice: false,
		radius: 170,
		axis: [0.3, 0.8, 0.5],
		spin: 0,
		model: STATION_MODELS.depot
	},
	market: {
		description: 'A trading hub, with piers of cargo pods and berths for visiting ships.',
		landable: true,
		shipyard: false,
		outfitter: true,
		postOffice: true,
		radius: 230,
		axis: [-0.22, 0.72, 0.62],
		spin: 0.03,
		model: STATION_MODELS.market
	},
	shipyard: {
		description: 'An open dock with a freighter half built inside it.',
		landable: true,
		shipyard: true,
		outfitter: true,
		postOffice: false,
		radius: 270,
		axis: [0.82, 0.36, 0.42],
		spin: 0,
		model: STATION_MODELS.shipyard
	},
	mine: {
		description: 'An asteroid dug out from the inside, with people living in the empty part.',
		landable: true,
		shipyard: false,
		outfitter: false,
		postOffice: false,
		radius: 210,
		axis: [0.25, 0.8, 0.5],
		spin: 0.04,
		model: STATION_MODELS.mine
	},
	habitat: {
		description:
			'Towns and farmland on the inside of a turning cylinder, lit by three long mirrors.',
		landable: true,
		shipyard: false,
		outfitter: false,
		postOffice: true,
		radius: 300,
		axis: [-0.62, 0.62, 0.4],
		spin: 0.12,
		model: STATION_MODELS.habitat
	},
	fortress: {
		description: 'Thick armor and a lot of guns. They would like to know why you are here.',
		landable: true,
		shipyard: false,
		outfitter: true,
		postOffice: false,
		radius: 230,
		axis: [0.2, 0.68, 0.7],
		spin: 0.02,
		model: STATION_MODELS.fortress
	},
	observatory: {
		description: 'A science station with a very large dish, kept steady by the rings around it.',
		landable: true,
		shipyard: false,
		outfitter: false,
		postOffice: false,
		radius: 160,
		axis: [0.42, 0.66, 0.62],
		spin: 0.35,
		model: STATION_MODELS.observatory
	},
	spaceport: {
		description: 'A whole city on a plate, with landing pads around the edge.',
		landable: true,
		shipyard: false,
		outfitter: true,
		postOffice: true,
		radius: 340,
		axis: [-0.12, 0.74, 0.66],
		spin: 0.015,
		model: STATION_MODELS.spaceport
	},
	hulk: {
		description: 'A freighter that stopped flying years ago. Now it has a bar and cheap rooms.',
		landable: true,
		shipyard: false,
		outfitter: false,
		postOffice: false,
		radius: 230,
		axis: [0.8, 0.5, 0.34],
		spin: 0,
		model: STATION_MODELS.hulk
	},
	diner: {
		description:
			'A small chrome place in the middle of an enormous landing field, with a burger and a coffee cup on the roof. Open all night, and out here it’s always night.',
		landable: true,
		shipyard: false,
		outfitter: true,
		postOffice: true,
		radius: 220,
		axis: [-0.08, 0.8, 0.6],
		spin: 0.02,
		model: STATION_MODELS.diner
	},
	wheel: {
		description: 'A round wheel with gardens under the glass. The floor is always on the outside.',
		landable: true,
		shipyard: false,
		outfitter: true,
		postOffice: true,
		radius: 260,
		axis: [0.3, 0.6, 0.74],
		spin: 0.1,
		model: STATION_MODELS.wheel
	},
	relay: {
		description: 'Dishes pointed at everywhere. It passes messages on, and remembers most of them.',
		landable: true,
		shipyard: false,
		outfitter: false,
		postOffice: true,
		radius: 180,
		axis: [-0.35, 0.84, 0.42],
		spin: 0,
		model: STATION_MODELS.relay
	},
	refinery: {
		description: 'Turns rocks into metal and fuel. You can smell it through the airlock.',
		landable: true,
		shipyard: false,
		outfitter: false,
		postOffice: false,
		radius: 260,
		axis: [0.28, 0.78, 0.56],
		spin: 0,
		model: STATION_MODELS.refinery
	},
	starbase: {
		description: 'A fleet base with docks under its dome big enough for whole ships.',
		landable: true,
		shipyard: true,
		outfitter: true,
		postOffice: true,
		radius: 420,
		axis: [0.16, 0.86, 0.48],
		spin: 0.012,
		model: STATION_MODELS.starbase
	},
	drydock: {
		description: 'An open ring of clamps and workshops, for ships too big to fix anywhere else.',
		landable: true,
		shipyard: true,
		outfitter: true,
		postOffice: false,
		radius: 340,
		axis: [0.3, 0.55, 0.78],
		spin: 0,
		model: STATION_MODELS.drydock
	},
	gate: {
		description: 'A hypergate. Fly into it and pick which of the others to come out of.',
		landable: false,
		shipyard: false,
		outfitter: false,
		postOffice: false,
		radius: 275,
		axis: [0.16, 0.3, 0.94],
		spin: 0,
		model: STATION_MODELS.gate
	},
	beacon: {
		description: 'A lamp on a mast, with sensor relays and solar panels built up around it. It says where you are, over and over.',
		landable: false,
		shipyard: false,
		outfitter: false,
		postOffice: false,
		radius: 230,
		axis: [0.14, 0.93, 0.34],
		spin: 0.1,
		model: STATION_MODELS.beacon
	},
	'voyager-1': {
		description: 'A probe from old Earth, still pointing its dish at home.',
		landable: false,
		shipyard: false,
		outfitter: false,
		postOffice: false,
		radius: 75,
		axis: [0.3, 0.6, 0.74],
		spin: 0,
		model: STATION_MODELS['voyager-1']
	},
	'voyager-2': {
		description: 'A probe from old Earth. It left first and got the longer route.',
		landable: false,
		shipyard: false,
		outfitter: false,
		postOffice: false,
		radius: 75,
		axis: [-0.4, 0.55, 0.73],
		spin: 0,
		model: STATION_MODELS['voyager-2']
	},
	'voyager-3': {
		description:
			'A probe from old Earth, going by the look of it. Nobody there remembers sending it.',
		landable: false,
		shipyard: false,
		outfitter: false,
		postOffice: false,
		radius: 75,
		axis: [0.5, 0.45, 0.74],
		spin: 0,
		model: STATION_MODELS['voyager-3']
	},
	orbiter: {
		description: 'A space shuttle from old Earth, with its doors open and nobody aboard.',
		landable: false,
		shipyard: false,
		outfitter: false,
		postOffice: false,
		radius: 90,
		axis: [0.25, 0.85, 0.46],
		spin: 0,
		model: STATION_MODELS.orbiter
	}
};

/** A station's own settings. Those left out come from its class. */
export type StationPlace = Pick<ObjectProps, 'name' | 'x' | 'y'> &
	Partial<ObjectProps> &
	Pick<Station, 'gateway' | 'gates' | 'standing' | 'defenses' | 'placedBy' | 'recording'> & { orbit?: ObjectOrbit; look?: SavedStationLook };

/** Only what differs from the station's class. */
export type SavedStationLook = Partial<Omit<StationLook, 'colors' | 'counts'>> & {
	colors?: Partial<StationLook['colors']>;
	counts?: Partial<StationLook['counts']>;
};

/** A fresh copy of the look a station has unless it's changed. */
export function startingStationLook(stationClass: StationClassId): StationLook {
	const { colors, counts, finish = 0, wear = 0 } = STATIONS[stationClass].model;
	return {
		powered: true,
		litWindows: 1,
		damage: 0,
		finish,
		texture: 1,
		wear,
		seed: 1,
		colors: structuredClone(colors),
		counts: Object.fromEntries(Object.entries(counts).map(([key, { start }]) => [key, start]))
	};
}

/** Puts a station in a system. Anything left out, such as its size or spin, comes from its class. */
export function placeStation(
	stationClass: StationClassId,
	{ look = {}, ...place }: { id: string } & StationPlace
): Station {
	const { description, landable, shipyard, outfitter, postOffice, radius, axis, spin } =
		STATIONS[stationClass];
	const start = startingStationLook(stationClass);
	return {
		...start,
		...look,
		colors: { ...start.colors, ...look.colors },
		counts: { ...start.counts, ...look.counts } as StationLook['counts'],
		kind: 'station',
		stationClass,
		description,
		landable,
		shipyard,
		outfitter,
		postOffice,
		radius,
		axis,
		spin,
		orbit: null,
		...place
	};
}
