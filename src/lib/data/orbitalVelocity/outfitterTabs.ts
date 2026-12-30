import type {
	CareerId,
	MountKind,
	Outfit,
	OutfitEffects,
	OutfitGroup,
	ShipClassId
} from '$lib/types/orbitalVelocity';
import { SHIPS } from './ships';

export type FitTabId = 'secondaries' | 'guns' | 'sensors' | 'equipment';
export type OutfitterTabId = 'shop' | FitTabId | 'storage';

/** A tab for one part of the ship. */
export interface FitTab {
	id: FitTabId;
	label: string;
	/** The hardpoints on it. */
	mounts: MountKind[];
	/** Whether something without a hardpoint goes on it. Left out, nothing does. */
	inside?: (outfit: Outfit) => boolean;
	/** What goes on it, such as "sensors". */
	things: string;
	/** What it says on a ship with none, or with nowhere to put any. */
	none: string;
	/** Where the shop has most of it. */
	shelf: OutfitGroup;
	/** The only ships or classes of ship that have the tab. Left out, all do. */
	only?: { ships?: ShipClassId[]; careers?: CareerId[] };
}

const SENSOR_EFFECTS: (keyof OutfitEffects)[] = [
	'scanMass',
	'scanFaction',
	'scanThreats',
	'scanCargo',
	'scanContraband',
	'seesCloaked',
	'clearsInterference',
	'pingPower',
	'pingRest',
	'pingOre'
];

/** In the order they're shown. The first one that takes an outfit has it, so the last takes the rest. */
const FIT_TABS: FitTab[] = [
	{
		id: 'secondaries',
		label: 'Secondaries',
		mounts: ['secondary'],
		things: 'secondaries',
		none: 'This ship has no slots for secondaries.',
		shelf: 'launchers'
	},
	{
		id: 'guns',
		label: 'Fit guns/turrets',
		mounts: ['gun', 'turret', 'heavy'],
		things: 'guns or turrets',
		none: 'This ship has nowhere to put guns or turrets.',
		shelf: 'guns'
	},
	{
		id: 'sensors',
		label: 'Sensors',
		mounts: [],
		inside: ({ effects }) => SENSOR_EFFECTS.some((effect) => effects[effect]),
		things: 'sensors',
		none: 'No sensors on your ship yet.',
		shelf: 'electronics'
	},
	{
		id: 'equipment',
		label: 'Equipment',
		mounts: [],
		inside: () => true,
		things: 'equipment',
		none: 'No other equipment on your ship yet.',
		shelf: 'defense'
	}
];

/** The tabs for fitting a ship, with any that only it or its class has. */
export function fitTabsFor(id: ShipClassId): FitTab[] {
	const { career } = SHIPS[id];
	return FIT_TABS.filter(
		({ only }) =>
			!only || only.ships?.includes(id) || (!!career && !!only.careers?.includes(career))
	);
}

/** The tab that an outfit is fitted on. */
export const fitTabOf = (tabs: FitTab[], outfit: Outfit): FitTab =>
	tabs.find(({ mounts, inside }) =>
		outfit.mount ? mounts.includes(outfit.mount) : inside?.(outfit)
	) ?? tabs[tabs.length - 1];
