export interface SandboxScenario {
	id: string;
	/** The heading it goes under. */
	group: string;
	label: string;
	/** What to do once it's set up. */
	about: string;
	/** Sandbox commands, in order. Before them the Sandbox is emptied and the pilot starts over, but keeps their ship. */
	commands: ({ do: string } & Record<string, unknown>)[];
}

const START = { x: 0, y: 0, angle: 0 };

/** Ships that are blown up on the spot, for their wrecks and cargo. */
const wrecksOf = (...ships: [ship: string, bearing: number, distance: number][]) => [
	...ships.map(([ship, bearing, distance]) => ({
		do: 'spawn',
		ship,
		bearing,
		distance,
		faction: null,
		stance: 'idle'
	})),
	{ do: 'kill' }
];

const stationAt = (type: string, name: string, x: number) => ({
	do: 'add',
	view: false,
	things: [{ kind: 'station', type, name, x, y: 0 }]
});

/** The buttons on the Sandbox's Tests tab. Each one sets up everything it takes to try a mechanic. */
export const SANDBOX_SCENARIOS: SandboxScenario[] = [
	{
		id: 'salvage-cut',
		group: 'Salvage',
		label: 'Cut up wrecks',
		about:
			'Three ships blow up around your Magpie. Click a wreck to target it and get close. The cutters start by themselves, and what comes off drifts to you.',
		commands: [
			{ do: 'player', ship: 'magpie', ...START },
			...wrecksOf(['light-freighter', 20, 150], ['fighter', 90, 60], ['corvette', 160, 150])
		]
	},
	{
		id: 'salvage-tow',
		group: 'Salvage',
		label: 'Tow a wreck to port',
		about:
			'A Corvette blows up beside your Magpie. Target the wreck, get alongside and press B to hook it on. Then land at the shipyard, which buys scrap.',
		commands: [
			stationAt('shipyard', 'Scrapyard', 1400),
			{ do: 'player', ship: 'magpie', ...START },
			...wrecksOf(['corvette', 90, 60])
		]
	},
	{
		id: 'salvagers',
		group: 'Salvage',
		label: 'Salvage ships show up',
		about:
			'Five wrecks that nobody is working on. Leave them alone, and salvage ships jump in after one to three minutes to cut them up or tow them to the shipyard.',
		commands: [
			stationAt('shipyard', 'Scrapyard', 1400),
			{ do: 'player', ship: 'shuttle', ...START },
			...wrecksOf(
				['light-freighter', 0, 500],
				['corvette', 72, 600],
				['light-freighter', 144, 500],
				['corvette', 216, 600],
				['light-freighter', 288, 500]
			)
		]
	},
	{
		id: 'tractor-crates',
		group: 'Tractor beams',
		label: 'Class A, for crates',
		about:
			'A Heavy freighter blows up and leaves its cargo drifting. Click a crate to target it, and the turret pulls it in.',
		commands: [
			{
				do: 'player',
				ship: 'light-freighter',
				mounts: ['laser', 'tractor-turret', null, null, null],
				...START
			},
			...wrecksOf(['heavy-freighter', 0, 350])
		]
	},
	{
		id: 'tractor-ships',
		group: 'Tractor beams',
		label: 'Class B, for ships',
		about:
			'A pirate Fighter comes at you from above, and a Shuttlecraft without power is on the right. Target one, get within reach and press B to pull it in. B again lets go.',
		commands: [
			{
				do: 'player',
				ship: 'corvette',
				mounts: [null, null, null, null, 'tractor-turret-b', null, null, null, null, null, null],
				...START
			},
			{
				do: 'add',
				view: false,
				things: [
					{ kind: 'ship', type: 'shuttle', name: 'Lost Shuttlecraft', derelict: true, x: 500, y: 0 }
				]
			},
			{ do: 'spawn', ship: 'fighter', faction: 'pirates', bearing: 0, distance: 900 }
		]
	},
	{
		id: 'tow-mission',
		group: 'Missions',
		label: 'Tow a stranded ship',
		about:
			'Land and take the towing job at the Mission center. Take off, fly up to the ship that’s adrift, press B to hook it up and bring it to the port it’s for.',
		commands: [
			{ do: 'mission', what: 'tow' },
			{ do: 'player', ship: 'magpie' }
		]
	},
	{
		id: 'bulk-contract',
		group: 'Missions',
		label: 'Freight baron contract',
		about:
			'You fly a Hinterland, which is big enough for any of them. Land, take the contract at the Mission center and bring the load to the other port.',
		commands: [
			{ do: 'mission', what: 'bulk' },
			{ do: 'player', ship: 'hinterland' }
		]
	},
	{
		id: 'fuel',
		group: 'Landing',
		label: 'Pay for fuel',
		about:
			'Your Light freighter is nearly out of fuel and you have 20,000 cr. Land at the station. With the checkbox on the Buy fuel button ticked it fills up by itself, and without it you click to buy. The price comes off your credits either way.',
		commands: [
			{ do: 'setting', rules: { freeShops: false } },
			{ do: 'pilot', credits: 20000 },
			stationAt('spaceport', 'Fuel stop', 700),
			{ do: 'player', ship: 'light-freighter', ...START, angle: 90 },
			{ do: 'condition', fuel: 0.1 }
		]
	},
	{
		id: 'ammo',
		group: 'Landing',
		label: 'Pay for ammunition',
		about:
			'Fire a few of your Corvette’s missiles with 1 and 2, then land. Tick the checkbox on the Ammo depot to fill up, and from then on it’s done whenever you land.',
		commands: [
			{ do: 'setting', rules: { freeShops: false } },
			{ do: 'pilot', credits: 20000 },
			stationAt('spaceport', 'Ammo stop', 700),
			{ do: 'player', ship: 'corvette', ...START, angle: 90 }
		]
	},
	{
		id: 'no-fuel',
		group: 'Landing',
		label: 'Places without fuel',
		about:
			'Target the two stations and the one above has Fuel: None. Land there and there’s no Buy fuel button. The one on the right sells it.',
		commands: [
			{ do: 'setting', rules: { freeShops: false } },
			{ do: 'pilot', credits: 20000 },
			stationAt('spaceport', 'Fuel stop', 700),
			{
				do: 'add',
				view: false,
				things: [{ kind: 'station', type: 'habitat', name: 'Dry dock', fuel: 'no', x: 0, y: -700 }]
			},
			{ do: 'player', ship: 'light-freighter', ...START },
			{ do: 'condition', fuel: 0.4 }
		]
	},
	{
		id: 'controller',
		group: 'Flying',
		label: 'Fly with a controller',
		about:
			'Connect a controller and press any button on it. Point the ship with the left stick, thrust with the left trigger and fire with the right one. A pirate Fighter comes at you from above. Click the right stick to target it, and use the D-pad for the secondaries. Hold Y for the ring, point at something and let go. Then press A to land at the station and go through its windows with the D-pad, A and B.',
		commands: [
			stationAt('spaceport', 'Pad practice', 700),
			{ do: 'player', ship: 'corvette', ...START },
			{
				do: 'spawn',
				ship: 'fighter',
				bearing: 0,
				distance: 900,
				faction: 'pirates',
				stance: 'attack'
			}
		]
	},
	{
		id: 'tally-staff',
		group: 'Landing',
		label: 'Get hired by Tally',
		about:
			'You fly a Trader ship and Tally Mercantile likes you. Land, go to the Port authority’s Licenses and get the Tally staff pass for free. There’s no freight gate here to use it on.',
		commands: [
			{ do: 'setting', faction: 'gold' },
			{ do: 'pilot', standing: { gold: 35 } },
			{
				do: 'add',
				view: false,
				things: [
					{
						kind: 'station',
						type: 'shipyard',
						name: 'Tally office',
						postOffice: true,
						x: 700,
						y: 0
					}
				]
			},
			{ do: 'player', ship: 'handcart', ...START, angle: 90 }
		]
	}
];
