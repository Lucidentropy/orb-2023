export type VehicleClass =
	| 'Boats'
	| 'Commercial'
	| 'Compacts'
	| 'Coupes'
	| 'Cycles'
	| 'Drift Tuning'
	| 'Emergency'
	| 'Helicopters'
	| 'Industrial'
	| 'Military'
	| 'Motorcycles'
	| 'Muscle'
	| 'Off-Road'
	| 'Open Wheel'
	| 'Planes'
	| 'Sedans'
	| 'Service'
	| 'Sports'
	| 'Sports Classics'
	| 'Supers'
	| 'SUVs'
	| 'Utility'
	| 'Vans';

export type Manufacturer =
	| 'Albany'
	| 'Annis'
	| 'Benefactor'
	| 'BF'
	| 'Bollokan'
	| 'Bravado'
	| 'Brute'
	| 'Buckingham'
	| 'Canis'
	| 'Chariot'
	| 'Cheval'
	| 'Classique'
	| 'Coil'
	| 'Declasse'
	| 'Dewbauchee'
	| 'Dinka'
	| 'Dundreary'
	| 'Eberhard'
	| 'Emperor'
	| 'Enus'
	| 'Fathom'
	| 'Gallivanter'
	| 'Grotti'
	| 'Hijak'
	| 'HVY'
	| 'Imponte'
	| 'Invade and Persuade'
	| 'Invetero'
	| 'Jack Sheepe'
	| 'Jobuilt'
	| 'Karin'
	| 'Kraken'
	| 'Lampadati'
	| 'LCC'
	| 'Maibatsu'
	| 'Mammoth'
	| 'Maxwell'
	| 'MTL'
	| 'Nagasaki'
	| 'Obey'
	| 'Ocelot'
	| 'Overflod'
	| 'Pegassi'
	| 'Penaud'
	| 'Pfister'
	| 'Principe'
	| 'Progen'
	| 'RUNE'
	| 'Schyster'
	| 'Shitzu'
	| 'Speedophile'
	| 'Stanley'
	| 'Toundra'
	| 'Truffade'
	| 'Ubermacht'
	| 'Vapid'
	| 'Vulcar'
	| 'Vysser'
	| 'Weeny'
	| 'Western'
	| 'Willard'
	| 'Zirconium';

export type VehicleSource =
	| 'legendary'
	| 'SSASA'
	| 'Warstock'
	| 'Elitas'
	| 'DockTease'
	| 'P and M'
	| "Benny's"
	| 'ArenaWar'
	| 'Upgrade'
	| 'Unlock'
	| 'Traffic'
	| 'Property'
	| 'Submarine'
	| 'MOC'
	| 'Casino';

export type StorageLocation =
	| 'Garage'
	| 'Garage & Clubhouse'
	| 'Garage & Submarine'
	| 'Pegasus'
	| 'Hangar'
	| 'Hangar & Pegasus'
	| 'Submarine'
	| 'Arena'
	| 'Bunker'
	| 'Nightclub'
	| 'Warehouse'
	| 'Facility'
	| 'Freakshop'
	| 'Bail Office'
	| 'Salvage Yard';

export type UpgradeLocation =
	| 'LSC'
	| 'LSC & LSCM'
	| 'LSC & Property'
	| 'LSC & MOC'
	| 'Property'
	| 'MOC'
	| 'Facility';

/** "1,234,000" */
export type Price = `${number}` | `${number},${string}`;

/** "DD/MM" */
export type DayMonth = `${number}/${number}`;

/** Spoiler is `true`, "Active", or a downforce value such as "DF=1.5" */
export type Spoiler = true | 'Active' | `DF=${number}`;

export type Vehicle = {
	Class: VehicleClass;
	Vehicle: string;
	Drivetrain: 'RWD' | 'AWD' | 'FWD';
	Seats: `${number}`;
	Manufacturer: Manufacturer | null;
	Spoiler: Spoiler | null;
	'Off-Roads': true | null;
	Suspension: true | null;
	Boost: true | null;
	Source: VehicleSource | null;
	Cost: Price | null;
	/** Website tab, workshop, or the date it was last sold */
	'Where/Last Available': string | null;
	storageLocation: StorageLocation | null;
	'Upgrade Location': UpgradeLocation | null;
	Regular: true | null;
	Transform: true | null;
	Random: true | null;
	Date: DayMonth | null;
	Year: `${number}`;
	DLC: string | null;
	'Model IDs': string;
	radar_icon: string | null;
};

export type CrewMember = {
	avatarUrl: string;
	nickname: string;
	rockstarId: number;
	dateJoined: string;
	rankOrder: number;
	primaryClan: { id: number; name: string; tag: string; color: string; rankOrder: number };
};

export type CrewRank = {
	name: string;
	rankOrder: number;
	memberCount: number;
	rankMembers: CrewMember[];
};

export type CrewData = { crewId: number; crewRanks: CrewRank[] };

export type StoredCrew = { crew: CrewData; updatedAt: string };
