import type { KeyAction, PadChoice } from '$lib/types/orbitalVelocity';

/** Something a key or button does, in the Controls tab. */
interface Control {
	name: string;
	about: string;
}

export interface KeyControl extends Control {
	action: KeyAction;
}

export interface PadControl extends Control {
	job: PadChoice;
}

/** One that's always the same, such as a mouse button. */
export interface FixedControl extends Control {
	input: string;
}

export interface ControlGroup<One> {
	title: string;
	controls: (One | FixedControl)[];
}

export const KEY_CONTROLS: ControlGroup<KeyControl>[] = [
	{
		title: 'Flying',
		controls: [
			{ action: 'thrust', name: 'Speed up', about: 'Thrusts the way the ship points.' },
			{ action: 'left', name: 'Turn left', about: 'Turns the ship for as long as you hold it.' },
			{ action: 'right', name: 'Turn right', about: 'Turns the ship for as long as you hold it.' },
			{
				action: 'reverse',
				name: 'Turn around or brake',
				about:
					'Turns against the way you’re drifting, ready to slow down. With retro thrusters or an inertialess drive it brakes instead, and a fighter thrusts backwards.'
			},
			{
				action: 'boost',
				name: 'Afterburner',
				about: 'Hold it to burn the afterburner, if you have one fitted.'
			},
			{
				input: 'Click in space',
				name: 'Fly there',
				about:
					'Flies to that spot and stops there. On a planet or station, it targets that too. Flying by hand takes over again. You can turn flying by mouse off under Game.'
			},
			{
				input: 'Hold in space',
				name: 'Fly toward the pointer',
				about: 'Keeps flying toward the pointer. Let go to coast.'
			},
			{
				input: 'Double-click',
				name: 'Fly to a place',
				about: 'Flies to the middle of a planet or station.'
			},
			{ input: 'Mouse wheel', name: 'Zoom', about: 'Zooms in and out.' }
		]
	},
	{
		title: 'Landing and jumping',
		controls: [
			{
				action: 'land',
				name: 'Land or take off',
				about:
					'Asks the planet or station you’ve picked for clearance to land. Press it again to land. The ship flies there first if it’s too far away. With none picked, it asks the closest. In port, it takes off. Gateways, wormholes and places where nobody lives don’t need asking.'
			},
			{
				action: 'map',
				name: 'Star map',
				about:
					'Opens the map, where you pick the systems to jump to, one after another. Clicking the Hyperspace box opens it too.'
			},
			{
				action: 'jump',
				name: 'Jump',
				about: 'Jumps to the next system you picked, once you’re well clear of stars and planets.'
			}
		]
	},
	{
		title: 'Weapons and equipment',
		controls: [
			{
				action: 'fire',
				name: 'Fire',
				about:
					'Hold it to fire your guns and turrets, or your mining tools if you have no guns. On Miner class ships, press it to turn mining mode or the salvage gear on or off.'
			},
			...[1, 2, 3, 4].map((slot) => ({
				action: `slot${slot}` as KeyAction,
				name: `Secondary ${slot}`,
				about:
					'Uses what’s in that slot: missiles, mines, repair bots and so on. Hold it to keep firing. Clicking the boxes at the bottom does the same.'
			})),
			{
				action: 'slot5',
				name: 'Fighters or drones',
				about:
					'Launches your fighters or drones. Once they’re out, tap it to call them in close or send them out again, and hold it to dock them. Any you lose are gone until you land, except on Fleet captain class ships.'
			},
			{
				action: 'craft',
				name: 'Launch or dock all',
				about: 'Launches your fighters or drones, or docks them.'
			},
			{
				action: 'vent',
				name: 'Vent heat',
				about: 'Vents the ship’s heat, if you have a coolant flush fitted.'
			},
			{
				action: 'cloak',
				name: 'Cloak or fade',
				about:
					'Fades out for a few seconds, or turns a cloaking device on and off, if you have one.'
			},
			{
				action: 'ping',
				name: 'Radar ping',
				about: 'Sends out a radar ping. It’s ready again after 15 seconds.'
			},
			{
				action: 'probe',
				name: 'Survey probes',
				about:
					'Launches survey probes at the planet under the mouse, or at the targeted one, if you have them fitted.'
			},
			{
				action: 'ring',
				name: 'Action ring',
				about:
					'Opens a ring of things you do less often, such as jettisoning cargo or giving escorts orders. Click one or press its number. Or hold the key, point at one and let go.'
			},
			{
				action: 'fish',
				name: 'Cast a line',
				about:
					'Casts a fishing line toward the mouse. Only the Puffin has the gear for it. From the ring, you click where to cast it. Click the bobber when something drags it off.'
			}
		]
	},
	{
		title: 'Targets and other ships',
		controls: [
			{
				action: 'next',
				name: 'Next target',
				about:
					'Goes through the ships, closest first, then the closest crate, then planets and stations.'
			},
			{
				action: 'hostile',
				name: 'Closest enemy',
				about: 'Targets the closest ship that’s after you.'
			},
			{
				action: 'targets',
				name: 'List of targets',
				about:
					'Shows a list of everything here to pick from. Clicking the Target box does the same. Right-click something in the list to hail it, land there and so on.'
			},
			{
				action: 'hail',
				name: 'Hail',
				about:
					'Hails the ship, planet or station you have targeted. Answer hail beside a message opens the channel to a ship that’s calling you, and Ignore hides it. You keep flying while you talk: the number keys pick what to say, Shift with the key of a secondary uses that one, and this key hangs up.'
			},
			{
				action: 'board',
				name: 'Board or tow',
				about:
					'Boards the derelict ship you have targeted, once you’re next to it and flying slowly. With a class B tractor beam, it pulls in a ship that’s further off, or a hostile one, and lets go of it again.'
			},
			{
				action: 'order',
				name: 'Escort orders',
				about: 'Changes your escorts’ orders: engage, stay in formation or hold where they are.'
			},
			{
				action: 'escorts',
				name: 'Send escorts',
				about: 'Sends your escorts after the ship you have targeted.'
			},
			{
				input: 'Click',
				name: 'Target',
				about:
					'Targets a ship, crate, planet or station. On a message, it targets the ship it came from.'
			},
			{
				input: 'Right-click',
				name: 'What you can do',
				about:
					'Shows what you can do with what’s under the pointer. In open space, you can leave a message for other pilots there.'
			},
			{
				input: 'Click a beacon',
				name: 'Read a message',
				about:
					'Shows what another pilot left there. To leave one of your own, right-click open space, or pick Leave a message under Social in the ring.'
			},
			{
				input: 'Click the radar',
				name: 'Map of the system',
				about:
					'Opens a map of the system you’re in. Click anything on it, or its name, to target it. Zoom with the mouse wheel, drag to look around once you’re zoomed in, and right-click a spot to fly there. Right-clicking the radar does the same for that spot.'
			}
		]
	},
	{
		title: 'Windows',
		controls: [
			{ action: 'status', name: 'Ship status', about: 'Your ship’s status, cargo and weapons.' },
			{ action: 'missions', name: 'Missions', about: 'The missions you’ve taken.' },
			{
				action: 'online',
				name: 'Who’s online',
				about:
					'Everyone who’s online and where they are. Clicking the pilot count next to your name does the same.'
			},
			{
				action: 'radio',
				name: 'Radio',
				about: 'Opens the radio. So does clicking it in the panel with your credits.'
			},
			{ action: 'options', name: 'Options', about: 'Opens and closes this window.' },
			{ action: 'controls', name: 'Controls', about: 'Opens this window on this tab.' },
			{
				action: 'codex',
				name: 'Codex',
				about: 'Everything there is to look up about the game. It also works on the title screen.'
			},
			{ input: '1 to 9', name: 'Places in port', about: 'Goes to the place with that number.' },
			{
				input: '← →',
				name: 'Shipyard and outfitter',
				about: 'Goes to the ship or outfit before or after.'
			},
			{
				input: 'Esc',
				name: 'Close or open the menu',
				about: 'Closes whatever is in front, or opens the menu. In port, it takes off.'
			}
		]
	}
];

export const PAD_CONTROLS: ControlGroup<PadControl>[] = [
	{
		title: 'In flight',
		controls: [
			{
				input: 'Left stick',
				name: 'Steer',
				about:
					'Points the ship that way. With Directional controls off, left and right turn it instead.'
			},
			{ input: 'Right stick', name: 'Zoom', about: 'Up and down zoom in and out.' },
			{
				input: 'D-pad',
				name: 'Secondaries',
				about:
					'Up is the first secondary, right the second, down the third and left the fourth. The D-pad flies the ship until you move a stick.'
			},
			{ job: 'lt', name: 'Speed up', about: 'Thrusts the way the ship points.' },
			{
				job: 'lb',
				name: 'Turn around or brake',
				about:
					'Turns against the way you’re drifting, ready to slow down. With retro thrusters or an inertialess drive it brakes instead, and a fighter thrusts backwards.'
			},
			{ job: 'rb', name: 'Afterburner', about: 'Hold it to burn the afterburner.' },
			{ job: 'rt', name: 'Fire', about: 'Hold it to fire your guns, turrets and tools.' },
			{
				job: 'a',
				name: 'Land, board or tow',
				about:
					'Asks to land, and lands when you press it again. With a wreck or a ship without power targeted, it tows or boards that. While you’re fishing, it reels in.'
			},
			{
				job: 'b',
				name: 'Hail',
				about: 'Hails your target, or answers a ship that’s calling you.'
			},
			{
				job: 'x',
				name: 'Next target',
				about: 'Goes to the next target. Hold it for the list of targets.'
			},
			{
				job: 'y',
				name: 'Action ring',
				about:
					'Opens the ring, which has your fighters, escorts, cloak and so on. Hold it, point with a stick and let go, or tap it and pick one.'
			},
			{
				job: 'r3',
				name: 'Closest enemy',
				about: 'Targets the closest ship that’s after you.'
			},
			{ job: 'l3', name: 'Radar ping', about: 'Sends out a radar ping.' },
			{ job: 'view', name: 'Star map', about: 'Opens the map. Hold it to jump.' },
			{ job: 'menu', name: 'Menu', about: 'Opens the menu.' }
		]
	}
];
