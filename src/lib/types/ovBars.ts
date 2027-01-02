import type { TableThing } from '$lib/data/orbitalVelocity/barSprites';
import type { PilotHelmet, PortSpot } from './orbitalVelocity';

/** Something in a bar that can be clicked, apart from the people at the long table. */
export type BarSpot = 'talk' | 'cards' | 'dice' | 'radio' | 'bartender' | 'puck';

/** Where in a bar something can be: behind the counter, on a wall, on the floor or on the counter. */
export type BarThingPlace = 'back' | 'wall' | 'floor' | 'counter';

/** Something in a bar to have a look at. Which of them there are differs from bar to bar. */
export type BarThing =
	| 'still'
	| 'cooler'
	| 'printer'
	| 'lockers'
	| 'tank'
	| 'darts'
	| 'trophy'
	| 'posters'
	| 'screen'
	| 'clocks'
	| 'arcade'
	| 'vending'
	| 'plant'
	| 'claw'
	| 'pod'
	| 'crates'
	| 'cat'
	| 'tips'
	| 'head';

/** The part of a bar's room that another player is in. */
export type BarStand = 'talk' | 'cards' | 'dice' | 'room';

/** One of the regulars, whose talk can be overheard. */
export interface BarTalker {
	seat: string;
	/** Where the top of their head is in the picture of the room. */
	x: number;
	y: number;
}

/** Another player who's in the same bar. */
export interface BarGuest {
	id: string;
	name: string;
	helmet: PilotHelmet;
	stand: BarStand;
	/** Where they are and what they're up to, as the server has it. */
	spot: PortSpot;
	/** What they're up to, in a few words. */
	doing: string;
	/** They're in a card game already. */
	busy: boolean;
	/** That game is with another player, so it can be watched. */
	watchable: boolean;
}

/** Another player in port who isn't in the same bar, for a card game. */
export interface FarPlayer {
	id: string;
	name: string;
	helmet: PilotHelmet;
	/** The name of the port they're at. */
	port: string;
	busy: boolean;
}

/** Where the pilot is in a bar: at one of its spots or with someone at the table, by their ID, or null for the room. */
export type BarPlace = 'talk' | 'cards' | 'dice' | 'bartender' | 'puck' | `person:${string}` | null;

export type BarRoomId = `station-${0 | 1 | 2 | 3 | 4}` | `planet-${0 | 1 | 2 | 3 | 4}` | 'diner';

/** The lights in a bar, as hex colors: two neons, the lamps over the tables, and the walls. */
export interface BarPalette {
	neon: string;
	second: string;
	lamp: string;
	wall: string;
}

/** One choice for a whole bar: what's on the radio, and the colors and fittings that go with it. */
export interface BarLook {
	/** The radio station, by its ID. */
	station: string;
	palette: BarPalette;
	wall: 'panels' | 'cargo' | 'planks' | 'tiles';
	/** What's on the wall beside the bar. */
	view: 'stars' | 'field' | 'taped' | 'board' | 'jukebox' | null;
}

/** Someone at the table in a bar, as they're drawn. */
export interface BarFigure {
	/** Theirs, and the one of whoever is sitting with them. */
	helmets: PilotHelmet[];
	/** What's on the table in front of them. */
	thing: TableThing;
	flipped: boolean;
}

/** Someone in a bar the pilot can talk to. */
export interface BarPerson {
	id: string;
	name: string;
	/** What they look like or how they come across. */
	look: string;
	/** What they're here for, in a few words. */
	wants: string;
	/** They have a mission. */
	mission?: boolean;
	/** What they wear, for someone who has a helmet of their own. */
	helmet?: PilotHelmet;
}

/** Something the robot behind a bar pours. */
export interface BarDrink {
	name: string;
	glass: 'tumbler' | 'cocktail' | 'mug' | 'cup';
	color: string;
	/** What the robot says when it hands it over, and once the glass is empty. */
	pour: string;
	gone: string;
}
