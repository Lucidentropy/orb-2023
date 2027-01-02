import {
	COMMAND_ABILITIES,
	commandKitOf,
	type CommandAbility
} from '$lib/data/orbitalVelocity/commandKits';
import type { MountedWeapon } from '$lib/data/orbitalVelocity/outfits';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import {
	batteriesOf,
	BroadsideClock,
	coneOf,
	GRID_REACH,
	inCone,
	isArtillery,
	Plotting,
	secondsTo,
	sideOf,
	type Battery,
	type Cone,
	type Side,
	type Spot
} from '$lib/orbitalVelocity/fleetCommand';
import { shortestTurn } from '$lib/orbitalVelocity/flight';
import type { FireMode, ShipState } from '$lib/types/orbitalVelocity';
import type { Known } from './names';
import type { NpcCombat, Task } from './npcCombat';
import type { SlotNow } from './SecondaryBar.svelte';
import type { Shots } from './shots';
import { easeZoom, wheelFactor } from './zoom';

/** What a ship's readout says. */
export interface GridInfo {
	name: string;
	known?: Known;
	kind: string;
	/** What's left of its shield and hull, 0 to 1. */
	shield: number;
	hull: number;
	doing: string;
}

/** A ship as the grid shows it. */
export interface GridShip extends Spot {
	id: string;
	vx: number;
	vy: number;
	angle: number;
	size: number;
	side: 'hostile' | 'friendly' | 'other';
	/** Pixels from the own ship. */
	distance: number;
	info?: GridInfo;
}

/** What a click where the mouse is would do. */
export interface GridAim extends Spot {
	tool: CommandAbility;
	/** Nothing comes of a click here. */
	idle: boolean;
	foe: GridShip | null;
	/** The side a broadside would go off. */
	side?: Side;
	/** Pixels around it that the salvo or the order covers. */
	reach: number;
	text: string;
}

/** Pixels on screen from a ship within which a click still picks it. */
const PICKS_WITHIN = 16;
/** Pixels around a spot that ships sent there are shown to hold. */
const GUARDS = 350;
/** Radians from where the ship was told to face at which it's there. */
const FACES_IT = 0.004;
/** Seconds between two looks at how the ships are doing, for their readouts. */
const LOOKS_EVERY = 0.2;
/** How many times closer than all that the artillery reaches the wheel gets, and how far past the edge of the system. */
const CLOSEST = 4;
const PAST_EDGE = 1.05;
const SHAPES = {
	artillery: 'artillery',
	broadside: 'broadside',
	drones: 'craft',
	escorts: 'escorts'
} as const;
const SIDE_NAMES = { [1]: 'right', [-1]: 'left' };

interface Game {
	combat: NpcCombat;
	shots: Shots;
	nameOf: (id: string) => string;
	reply: (text: string) => void;
	/** Has the escorts go after a ship. */
	sendEscorts: (id: string) => boolean;
	guardSpot: (spot: Spot) => boolean;
	/** Launches the craft, or has them dock. */
	deployCraft: () => void;
	infoOf: (id: string, ship: ShipState) => GridInfo;
	/** How far the system reaches from its middle, in pixels. */
	systemReach: () => number;
}

/** The grid that a fleet carrier is commanded from, and the orders given on it. */
export class CommandGrid {
	open = $state(false);
	tool = $state<CommandAbility>('artillery');
	readonly broadside = new BroadsideClock();
	cones: Record<Side, Cone> = { [1]: { reach: 0, most: 0 }, [-1]: { reach: 0, most: 0 } };
	/** How far the view has been moved from the ship, and how close it is against what the artillery reaches. */
	pan: Spot = { x: 0, y: 0 };
	private closeness = 1;
	private closenessNow = 1;
	private infos = new Map<string, GridInfo>();
	private looked = Infinity;
	private hasFired = false;
	readonly plotting = new Plotting();
	batteries: Battery[] = [];
	ships: GridShip[] = [];
	tasks: ReturnType<NpcCombat['tasks']> = { craft: null, escorts: null };
	/** The way the ship was told to face, in radians clockwise from up. */
	facing: number | null = null;
	private own: ShipState | null = null;

	constructor(private game: Game) {}

	/** Closes the grid and forgets its orders, as when the ship lands, jumps or loses its power. */
	leave(): void {
		if (this.open) this.open = false;
		this.facing = null;
		if (!this.batteries.length && !this.plotting.plots.length) return;
		this.batteries = [];
		this.plotting.clear();
		this.game.shots.plots = [];
	}

	toggle(): void {
		this.open = !this.open;
		this.pan = { x: 0, y: 0 };
		this.closeness = this.closenessNow = 1;
	}

	/** Takes in how things are before the ship fires, and points its artillery at the spots that were plotted. */
	ready(
		ship: ShipState,
		weapons: MountedWeapon[],
		around: [string, ShipState][],
		hasRounds: (mounted: MountedWeapon) => boolean,
		dt: number
	): void {
		const { combat, shots, infoOf } = this.game;
		this.own = ship;
		this.broadside.step(dt);
		const armed = weapons.filter(hasRounds);
		this.cones = { [1]: coneOf(armed, 1), [-1]: coneOf(armed, -1) };
		this.looked += dt;
		if (this.open && (this.looked > LOOKS_EVERY || around.some(([id]) => !this.infos.has(id)))) {
			this.looked = 0;
			this.infos = new Map(around.map(([id, one]) => [id, infoOf(id, one)]));
		}
		this.batteries = batteriesOf(
			ship,
			SHIPS[ship.shipClass].stats.length,
			weapons,
			({ index, weapon }) => shots.readyOf(index, weapon),
			hasRounds,
			({ index }) => shots.aimOf(index)
		);
		this.plotting.assign(this.batteries);
		for (const { index } of this.batteries) shots.plots[index] = this.plotting.spotFor(index);
		this.ships = around.map(([id, { x, y, vx, vy, angle, shipClass }]) => ({
			id,
			x,
			y,
			vx,
			vy,
			angle,
			size: SHIPS[shipClass].stats.length,
			side: combat.isHostile(id)
				? 'hostile'
				: combat.isEscort(id) || combat.wingmateOf(id)
					? 'friendly'
					: 'other',
			distance: Math.hypot(x - ship.x, y - ship.y),
			info: this.infos.get(id)
		}));
		this.tasks = combat.tasks();
	}

	/** Takes the spots off the list that have just been fired at. Returns whether any were, or a broadside went off. */
	settle(): boolean {
		const fired = this.batteries.filter(
			({ index }) => this.plotting.spotFor(index) && !this.game.shots.plots[index]
		);
		for (const { index } of fired) this.plotting.fired(index);
		const broke = fired.length > 0 || this.hasFired;
		this.hasFired = false;
		return broke;
	}

	/** How each hardpoint fires: artillery only where it's told to, and the other turrets by themselves. */
	modes(own: FireMode[], weapons: MountedWeapon[]): FireMode[] {
		const modes = [...own];
		for (const mounted of weapons) {
			const { index, mount, weapon } = mounted;
			if (mount !== 'turret' && mount !== 'heavy') continue;
			if (isArtillery(mounted)) modes[index] = 'hold';
			else if (modes[index] !== 'hold' && weapon.turret?.targets !== 'rocks' && !weapon.tractor)
				modes[index] = 'auto';
		}
		return modes;
	}

	/** How far the ship turns this frame to face where it was told to. */
	turn(angle: number, most: number): number {
		if (this.facing === null) return 0;
		const left = shortestTurn(angle, this.facing);
		if (Math.abs(left) < FACES_IT) this.facing = null;
		return Math.sign(left) * Math.min(Math.abs(left), most);
	}

	face(spot: Spot): void {
		if (this.own) this.facing = Math.atan2(spot.x - this.own.x, this.own.y - spot.y);
	}

	/** The zoom for a view this large: at first everything the artillery reaches, and then what the wheel made of it. */
	zoomFor(width: number, height: number, dt = Infinity): number {
		this.closenessNow = easeZoom(this.closenessNow, this.closeness, dt);
		return (Math.min(width, height) / 2 / GRID_REACH) * this.closenessNow;
	}

	/** Brings the grid closer, or farther until the whole system shows. */
	wheel(event: WheelEvent): void {
		const reach = this.game.systemReach() * PAST_EDGE;
		const off = this.own ? Math.hypot(this.own.x, this.own.y) : 0;
		const farthest = Math.min(1, GRID_REACH / (reach + off));
		this.closeness = Math.min(CLOSEST, Math.max(farthest, this.closeness * wheelFactor(event)));
	}

	/** Moves the view to this far from the ship, but not out of the system. */
	panTo({ x, y }: Spot): void {
		const { own } = this;
		if (!own) return;
		const reach = this.game.systemReach();
		const part = Math.min(1, reach / Math.max(1, Math.hypot(own.x + x, own.y + y)));
		this.pan = { x: (own.x + x) * part - own.x, y: (own.y + y) * part - own.y };
	}

	/** The ship at a spot, or close to it. */
	shipAt(spot: Spot, zoom: number, which: (ship: GridShip) => boolean = () => true) {
		const off = (ship: GridShip) => Math.hypot(ship.x - spot.x, ship.y - spot.y) - ship.size / 2;
		return this.ships
			.filter((ship) => which(ship) && off(ship) < PICKS_WITHIN / zoom)
			.reduce<GridShip | null>(
				(best, ship) => (best && off(best) <= off(ship) ? best : ship),
				null
			);
	}

	aim(spot: Spot, zoom: number): GridAim {
		const { tool, batteries, own } = this;
		if (tool === 'broadside') return this.aimBroadside(spot);
		if (tool === 'artillery') {
			const first = this.plotting.soonest(spot, batteries);
			const flight = first && own && secondsTo(first.battery, spot, own, first.battery.speed);
			const text = first
				? `${(first.seconds + (flight ?? 0)).toFixed(1)} s to land`
				: this.missing(spot);
			const reach = batteries[0]?.blast ?? 0;
			return { ...spot, tool, idle: !first, foe: null, reach, text };
		}
		const none = tool === 'drones' ? !this.dronesLeft() : !this.escortsHere();
		const onSelf = own && Math.hypot(spot.x - own.x, spot.y - own.y) < this.lengthOf(own) / 2;
		if (tool === 'drones' && onSelf && !none)
			return {
				x: own.x,
				y: own.y,
				tool,
				idle: false,
				foe: null,
				reach: 0,
				text: this.recallText()
			};
		const foe = none ? null : this.shipAt(spot, zoom, ({ side }) => side === 'hostile');
		const text = none
			? `No ${tool}`
			: foe
				? `Attack ${this.game.nameOf(foe.id)}`
				: 'Guard this spot';
		const at = foe ? { x: foe.x, y: foe.y } : spot;
		return { ...at, tool, idle: none, foe, reach: foe ? foe.size / 2 : GUARDS, text };
	}

	private lengthOf = ({ shipClass }: ShipState) => SHIPS[shipClass].stats.length;

	/** What a click on the own ship does with the drones. */
	private recallText(): string {
		const doing = this.game.combat.craftNow()?.doing;
		if (doing === 'out') return 'Call drones close';
		return doing === 'close' ? 'Dock drones' : 'Launch drones';
	}

	private aimBroadside(spot: Spot): GridAim {
		const { own, broadside, ships } = this;
		const side = own ? sideOf(own, spot) : 1;
		const { reach } = this.cones[side];
		const caught = own
			? ships.filter((one) => one.side === 'hostile' && inCone(own, side, reach, one, one.size))
			: [];
		const text = !reach
			? `No turrets on the ${SIDE_NAMES[side]}`
			: broadside.wait
				? `Ready in ${Math.ceil(broadside.wait)} s`
				: caught.length
					? `Fire to the ${SIDE_NAMES[side]}, ${caught.length} in reach`
					: `Nobody to the ${SIDE_NAMES[side]}`;
		const idle = !reach || broadside.wait > 0 || !caught.length;
		return { ...spot, tool: 'broadside', idle, foe: null, side, reach: 0, text };
	}

	/** Why no battery can fire at a spot. */
	private missing(spot: Spot): string {
		const { batteries } = this;
		if (!batteries.length) return 'No artillery fitted';
		if (!batteries.some(({ loaded }) => loaded)) return 'Out of shells';
		const far = ({ x, y, reach }: Battery) => Math.hypot(spot.x - x, spot.y - y) > reach;
		return batteries.every(far) ? 'Too far' : 'Outside the arcs';
	}

	/** Carries out a click on the grid. */
	click(spot: Spot, zoom: number): void {
		const { combat, shots, reply, nameOf, sendEscorts, guardSpot, deployCraft } = this.game;
		const aim = this.aim(spot, zoom);
		if (aim.idle) {
			if (aim.text === 'Outside the arcs')
				return reply('No battery bears on that spot. Right-click to turn the ship');
			return reply(aim.text);
		}
		if (aim.tool === 'artillery') return void this.plotting.add(spot, this.batteries);
		if (aim.side) {
			this.hasFired = this.broadside.fire();
			return void shots.startBroadside(aim.side);
		}
		if (!aim.foe && !aim.reach) {
			if (combat.craftNow()?.doing !== 'out') return deployCraft();
			combat.callClose();
			return reply('Your drones were called in close');
		}
		const { foe } = aim;
		const task: Task = foe ? { after: foe.id } : { x: spot.x, y: spot.y };
		const who = aim.tool === 'drones' ? 'Your drones' : 'Your escorts';
		const sent =
			aim.tool === 'drones' ? combat.sendCraft(task) : foe ? sendEscorts(foe.id) : guardSpot(spot);
		if (!sent) return reply(`${who} can’t do that`);
		reply(foe ? `${who} are going after ${nameOf(foe.id)}` : `${who} will guard that spot`);
	}

	private dronesLeft = () => this.game.combat.craftNow()?.most ?? 0;

	private escortsHere = () =>
		Object.values(this.game.combat.escortsNow()).filter(({ down }) => !down).length;

	/** How each ability of the ship is doing, for its tile. */
	tiles(): SlotNow[] {
		const { own, batteries, broadside, cones } = this;
		const kit = own && commandKitOf(own.shipClass);
		const loaded = batteries.filter((battery) => battery.loaded);
		const sides = cones[1].reach || cones[-1].reach;
		const states: Record<CommandAbility, Pick<SlotNow, 'note' | 'ready' | 'spent'>> = {
			artillery: {
				note: this.artilleryNote(loaded),
				ready: loaded.length ? Math.max(...loaded.map(({ ready }) => ready)) : 1,
				spent: !loaded.length
			},
			broadside: {
				note: !sides ? 'No turrets' : broadside.wait ? `${Math.ceil(broadside.wait)} s` : 'Ready',
				ready: broadside.ready,
				spent: !sides
			},
			drones: { note: this.dronesNote(), ready: 1, spent: !this.dronesLeft() },
			escorts: { note: this.escortsNote(), ready: 1, spent: !this.escortsHere() }
		};
		return (kit?.abilities ?? []).map((ability) => {
			const { name, about, tone } = COMMAND_ABILITIES[ability];
			const on = this.open && this.tool === ability;
			return {
				label: name,
				about,
				tone,
				shape: SHAPES[ability],
				left: null,
				on,
				...states[ability]
			};
		});
	}

	private artilleryNote(loaded: Battery[]): string {
		const waiting = this.plotting.plots.length;
		if (!this.batteries.length) return 'None fitted';
		if (!loaded.length) return 'Out of shells';
		if (waiting) return `${waiting} plotted`;
		const ready = loaded.filter(({ wait }) => !wait).length;
		return ready ? `${ready} ready` : `${Math.ceil(Math.min(...loaded.map(({ wait }) => wait)))} s`;
	}

	private doing = (task: Task | null) =>
		!task ? 'with you' : 'after' in task ? 'attacking' : 'guarding';

	private dronesNote(): string {
		const craft = this.game.combat.craftNow();
		if (!craft?.most) return craft?.next ? `Next in ${Math.ceil(craft.next)} s` : 'None left';
		if (craft.doing === 'docked') return `${craft.most} docked`;
		if (craft.doing === 'docking') return 'Docking';
		return `${craft.out}/${craft.most} ${craft.doing === 'close' ? 'close' : this.doing(this.tasks.craft)}`;
	}

	private escortsNote(): string {
		const escorts = this.escortsHere();
		return escorts ? `${escorts} ${this.doing(this.tasks.escorts)}` : 'None';
	}
}
