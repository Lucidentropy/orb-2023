import { PICTURED_AMMO, weaponFiring, type AmmoId } from '$lib/data/orbitalVelocity/ammo';
import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
import { FINE_WEAPON_MODELS } from '$lib/data/orbitalVelocity/fineWeaponModels';
import { fitted } from '$lib/data/orbitalVelocity/fittings';
import { HELMETS } from '$lib/data/orbitalVelocity/helmets';
import { OUTFITS } from '$lib/data/orbitalVelocity/outfits';
import {
	helmetOnShow,
	largeScale,
	PICTURES,
	SHEET_SCALES,
	TILE_ROOM,
	type PictureKind,
	type PictureSize,
	type SavedPicture,
	type ShipPicture
} from '$lib/data/orbitalVelocity/pictures';
import { COLORS, SHIP_ACCENTS, SHIPS } from '$lib/data/orbitalVelocity/ships';
import { PAINTED_PILOTS, specialLook } from '$lib/data/orbitalVelocity/specialPilots';
import { objectLine, roomFor, showSystem, tileOf } from '$lib/data/orbitalVelocity/spaceObjects';
import { SHOT_MODELS } from '$lib/data/orbitalVelocity/shotModels';
import { STATION_MODELS } from '$lib/data/orbitalVelocity/stationModels';
import { weaponReach } from '$lib/data/orbitalVelocity/weaponModels';
import { WEAPONS } from '$lib/data/orbitalVelocity/weapons';
import { hashText } from '$lib/orbitalVelocity/random';
import type {
	Asteroid,
	HelmetId,
	ShipClassId,
	ShipLook,
	ShipState,
	SystemObject,
	WeaponId
} from '$lib/types/orbitalVelocity';
import { ammoModel, drawAmmo } from './ammoDrawing';
import { helmetShape, shouldersShape } from './helmetModels';
import { pixelHelmet } from './helmetPixels';
import { borrowStudio, PORTRAIT, returnStudio, type HelmetStudio } from './helmetRenderer';
import { blending, feather } from './objectPoster';
import { nextFrame } from './pause';
import { breathe } from './poster';
import { reachOfPicture, type Pose, type Reach } from './shipReach';
import { ShipRenderer, type ShownWeapon } from './shipRenderer';
import { SHEET_POSE, SIDE_POSE, TILE_POSE, TOP_POSE } from './shipPoses';
import { Stage } from './stage';
import { SystemScene } from './systemScene';
import { VIEW_TILT } from './view';

/** Pixels across a tile, and how many times larger it's drawn before it's shrunk. */
const TILE = 256;
const FINER = 2;
/** Pixels across the largest picture that's drawn that much larger. */
const LARGEST = 4096;
/** The share of its tile that a ship fills. */
const FITS = 0.94;
const QUALITY = 0.9;
/** Pixels across a helmet, which are shown larger and saved exactly as they are. */
const HELMET_PIXELS = 64;
/** Pixels to a ship's length for measuring it. */
const MEASURED = 400;
/** How many objects are made at a time, how far apart, and the milliseconds they take to fade in. */
const BATCH = 6;
const APART = 9000;
const FADE = 1000;
/** The ship a weapon is drawn on, which isn't shown itself. */
const HOLDER = SHIPS.shuttle;
/** Milliseconds of checking before the page gets a turn. */
const WORK_MS = 30;

/** Something to make pictures of, with the key of its shape and paint as they are now. */
export interface Subject {
	kind: PictureKind;
	id: string;
	key: string;
}

export const isOutdated = ({ kind, id, key }: Subject) =>
	(PICTURES[kind] as Record<string, SavedPicture>)[id]?.key !== key;

const paintOf = (id: ShipClassId) => {
	const { faction } = SHIPS[id];
	const accent = SHIP_ACCENTS.own;
	return { accent, faction: faction ? FACTIONS[faction].color : accent };
};

/** A captain's ship as it's seen in the game. */
function captainShip(captain: string) {
	const { ship, faction } = PAINTED_PILOTS.find(({ id }) => id === captain)!;
	const accent = SHIP_ACCENTS.trader;
	return {
		ship,
		look: specialLook(captain)!,
		paint: { accent, faction: faction ? FACTIONS[faction].color : accent }
	};
}

function captainKey(captain: string): string {
	const { ship, look, paint } = captainShip(captain);
	return shipKey(ship, look, paint);
}

function shipKey(id: ShipClassId, look: ShipLook = SHIPS[id].look, paint = paintOf(id)): string {
	const { model, stats } = SHIPS[id];
	const shape = fitted(model.build(look.details), [], stats);
	const batteries = (shape.hardpoints.heavy ?? []).map(({ outfit }) => {
		const weapon = outfit && OUTFITS[outfit].weapon;
		return FINE_WEAPON_MODELS[weapon ? WEAPONS[weapon].look : 'battery'];
	});
	return keyOf([look, stats.length, paint, shape, batteries]);
}

function weaponKey(id: WeaponId): string {
	const { look, color } = WEAPONS[id];
	return keyOf([FINE_WEAPON_MODELS[look], color, COLORS]);
}

function ammoKey(id: AmmoId): string {
	const { shot, color, length, width } = weaponFiring(id);
	const model = ammoModel(id);
	return keyOf([shot, color, length, width, model && SHOT_MODELS[model]]);
}

function helmetKey(id: HelmetId): string {
	shoulders ??= hashNumbers(shouldersShape().corners);
	return keyOf([helmetOnShow(id).colors, hashNumbers(helmetShape(id).corners), shoulders]);
}

function objectKey(id: string): string {
	const shown = structuredClone(objects().get(id)!);
	shown.x = 0;
	const model = 'kind' in shown && shown.kind === 'station' && STATION_MODELS[shown.stationClass];
	return keyOf([shown, model]);
}

/** One of each kind of object, by the name of its picture. */
let known: Map<string, SystemObject | Asteroid> | undefined;
const objects = () =>
	(known ??= new Map(
		objectLine(true, true).slots.map(({ group, id, shown }) => [tileOf(group, id), shown])
	));

let shoulders: number | undefined;

/** The same as `hashText`, for the many numbers of a shape. */
function hashNumbers(numbers: Float32Array): number {
	let hash = 2166136261;
	for (const bits of new Uint32Array(numbers.buffer, numbers.byteOffset, numbers.length)) {
		hash = Math.imul(hash ^ bits, 16777619);
	}
	return hash >>> 0;
}

const keyOf = (data: unknown) => hashText(JSON.stringify(data)).toString(36);

/** Everything there should be a picture of. Goes a little at a time, so the page keeps moving. */
export async function findSubjects(signal: AbortSignal): Promise<Subject[]> {
	const subjects: Subject[] = [];
	let rested = performance.now();
	const add = async <Id extends string>(kind: PictureKind, ids: Id[], key: (id: Id) => string) => {
		for (const id of ids) {
			if (signal.aborted) return;
			subjects.push({ kind, id, key: key(id) });
			if (performance.now() - rested < WORK_MS) continue;
			await breathe();
			rested = performance.now();
		}
	};
	await add('ships', Object.keys(SHIPS) as ShipClassId[], (id) => shipKey(id));
	await add(
		'captains',
		PAINTED_PILOTS.map(({ id }) => id),
		captainKey
	);
	const armed = Object.values(WEAPONS).filter(({ repairs }) => !repairs);
	await add(
		'weapons',
		armed.map(({ id }) => id),
		weaponKey
	);
	await add('ammo', PICTURED_AMMO, ammoKey);
	await add('helmets', Object.keys(HELMETS) as HelmetId[], helmetKey);
	await add('objects', [...objects().keys()], objectKey);
	return subjects;
}

/** Draws the pictures of each subject and saves them into the site's own images. */
export async function makePictures(
	subjects: Subject[],
	progress: (done: number) => void,
	signal: AbortSignal
): Promise<void> {
	const stage = Stage.create(document.createElement('canvas'), true);
	if (!stage) throw new Error('No WebGL 2');
	const ships = new ShipRenderer(stage, SHIPS);
	const studio = await borrowStudio();
	const made: Record<PictureKind, Record<string, SavedPicture>> = {
		ships: {},
		captains: {},
		weapons: {},
		ammo: {},
		helmets: {},
		objects: {}
	};
	const tiles = new ObjectTiles(
		stage,
		subjects.flatMap(({ kind, id }) => (kind === 'objects' ? [id] : []))
	);
	try {
		if (!studio) throw new Error('No WebGL 2');
		await ships.start([HOLDER.id]);
		ships.finest = true;
		await stage.shotModels.start();
		ships.leaning = false;
		for (const [index, { kind, id, key }] of subjects.entries()) {
			if (signal.aborted) return;
			if (stage.lost || studio.lost) throw new Error('The graphics card stopped');
			if (kind === 'ships') await ships.prepare(id as ShipClassId);
			const { canvases, ...rest } =
				kind === 'ships'
					? drawShip(stage, ships, id as ShipClassId)
					: kind === 'captains'
						? drawCaptainShip(stage, ships, id)
						: {
								canvases: {
									tile:
										kind === 'objects'
											? await tiles.draw(id)
											: kind === 'weapons'
												? drawWeapon(stage, ships, id as WeaponId)
												: kind === 'ammo'
													? drawAmmoTile(stage, id as AmmoId)
													: await drawHelmet(studio, id as HelmetId)
								}
							};
			let version = '';
			for (const [size, canvas] of Object.entries(canvases)) {
				const blob = webpOf(canvas, kind === 'helmets' ? 1 : QUALITY);
				version += await blob.text();
				await save(kind, id, size as PictureSize, blob);
			}
			made[kind][id] = { key, version: hashText(version).toString(36), ...rest };
			if (kind === 'ships' && id !== HOLDER.id) ships.forget(id as ShipClassId);
			progress(index + 1);
			await breathe();
		}
		await send('/api/orbital-velocity/pictures', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(made)
		});
		for (const { kind, id } of subjects) Object.assign(PICTURES[kind], { [id]: made[kind][id] });
	} finally {
		tiles.dispose();
		returnStudio();
		ships.dispose();
		stage.dispose();
	}
}

function drawCaptainShip(stage: Stage, ships: ShipRenderer, captain: string) {
	const { ship, look, paint } = captainShip(captain);
	const key = `captain-${captain}`;
	ships.dress(key, look);
	const { tile, large } = drawShip(stage, ships, ship, key, paint).canvases;
	return { canvases: { tile, large } };
}

function drawShip(
	stage: Stage,
	ships: ShipRenderer,
	id: ShipClassId,
	key: string = id,
	paint = paintOf(id)
) {
	const { length } = SHIPS[id].stats;
	const half = length * 0.75;
	const whole: Reach = { left: half, right: half, top: half, bottom: half };
	const print = (as: Pose, { left, right, top, bottom }: Reach, scale: number) => {
		const canvas = document.createElement('canvas');
		canvas.width = Math.ceil((left + right) * scale);
		canvas.height = Math.ceil((top + bottom) * scale);
		const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
		ctx.setTransform(scale, 0, 0, scale, 0, 0);
		ships.viewTilt = as.tilt;
		stage.print(ctx, () => {
			stage.translate(left, top);
			ships.draw(key, stateOf(id, as.angle), 0, 0, paint);
		});
		return canvas;
	};
	const scale = MEASURED / length;
	const measure = (as: Pose): Reach => {
		const { left, right, top, bottom } = reachOfPicture(
			print(as, whole, scale).getContext('2d')!,
			half,
			scale
		);
		return { left, right, top, bottom };
	};

	const reach = measure(SHEET_POSE);
	const side = measure(SIDE_POSE);
	const largest = largeScale(length);
	const wide = (reach.left + reach.right) * largest;
	const tall = (reach.top + reach.bottom) * largest;
	const finer = Math.max(wide, tall) * FINER > LARGEST ? 1 : FINER;
	const drawn = print(SHEET_POSE, reach, largest * finer);
	const large = finer > 1 ? shrunk(drawn, wide, tall) : drawn;
	const share = SHEET_SCALES.sheet / largest;

	const { square, zoom } = onTile(measure(TILE_POSE));
	const tile = print(TILE_POSE, square, zoom);

	const canvases = {
		tile: shrunk(tile, TILE, TILE),
		sheet: shrunk(large, large.width * share, large.height * share),
		large
	};
	const stand = {
		around: furthest(print(TOP_POSE, whole, scale)) / scale,
		above: side.top,
		below: side.bottom
	};
	return { canvases, reach, stand } satisfies Omit<ShipPicture, keyof SavedPicture> & {
		canvases: Record<PictureSize, HTMLCanvasElement>;
	};
}

/** The square around something that fills its tile, and the pixels to a unit it's drawn with. */
function onTile({ left, right, top, bottom }: Reach) {
	const across = Math.max(left + right, top + bottom) / FITS;
	const spare = (across - (left + right)) / 2;
	const over = (across - (top + bottom)) / 2;
	const square: Reach = {
		left: left + spare,
		right: right + spare,
		top: top + over,
		bottom: bottom + over
	};
	return { square, zoom: (TILE * FINER) / across };
}

function drawAmmoTile(stage: Stage, id: AmmoId): HTMLCanvasElement {
	const half = weaponFiring(id).length * 3;
	const print = ({ left, right, top, bottom }: Reach, scale: number) => {
		const canvas = document.createElement('canvas');
		canvas.width = Math.round((left + right) * scale);
		canvas.height = Math.round((top + bottom) * scale);
		const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
		ctx.setTransform(scale, 0, 0, scale, 0, 0);
		const draw = () => {
			stage.translate(left, top);
			drawAmmo(stage, id, TILE_POSE);
		};
		stage.print(ctx, draw, !ammoModel(id));
		return ctx;
	};
	const scale = MEASURED / half;
	const whole: Reach = { left: half, right: half, top: half, bottom: half };
	const { square, zoom } = onTile(reachOfPicture(print(whole, scale), half, scale));
	return shrunk(print(square, zoom).canvas, TILE, TILE);
}

/** Pixels from the middle of a picture to the furthest part of what's on it. */
function furthest(canvas: HTMLCanvasElement): number {
	const { width, height } = canvas;
	const { data } = canvas.getContext('2d')!.getImageData(0, 0, width, height);
	let most = 0;
	for (let i = 3; i < data.length; i += 4) {
		if (data[i] < 8) continue;
		const at = (i - 3) / 4;
		most = Math.max(
			most,
			Math.hypot((at % width) - width / 2, Math.floor(at / width) - height / 2)
		);
	}
	return most + 1;
}

function drawWeapon(stage: Stage, ships: ShipRenderer, id: WeaponId): HTMLCanvasElement {
	const weapon = WEAPONS[id];
	const size = TILE * FINER;
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = size;
	const shown: ShownWeapon = { mount: 'gun', at: [0, 0, 0], aim: 0, weapon };
	// Long weapons are drawn smaller, so the whole of each fits.
	let scale = 0.9 * Math.min(1, 1.4 / weaponReach(weapon.look));
	const { angle, tilt } = TILE_POSE;
	const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
	ships.viewTilt = tilt;
	const draw = () =>
		stage.print(ctx, () => {
			stage.translate(size / 2, size / 2);
			stage.zoom((size * 0.85) / HOLDER.stats.length);
			const state = stateOf(HOLDER.id, angle);
			ships.draw('weapon', state, 0, 0, paintOf(HOLDER.id), undefined, [shown], scale);
		});
	draw();
	// Tall ones, such as robot arms, reach past the top.
	while (scale > 0.1 && touchesEdge(ctx, size)) {
		ctx.clearRect(0, 0, size, size);
		scale *= 0.92;
		draw();
	}
	return shrunk(canvas, TILE, TILE);
}

function touchesEdge(ctx: CanvasRenderingContext2D, size: number): boolean {
	const sides = [
		[0, 0, size, 1],
		[0, size - 1, size, 1],
		[0, 0, 1, size],
		[size - 1, 0, 1, size]
	];
	return sides.some(([x, y, w, h]) =>
		ctx.getImageData(x, y, w, h).data.some((value, i) => i % 4 === 3 && value > 8)
	);
}

async function drawHelmet(studio: HelmetStudio, id: HelmetId): Promise<HTMLCanvasElement> {
	await studio.ready(id);
	return pixelHelmet(studio, helmetOnShow(id), PORTRAIT, HELMET_PIXELS);
}

const isStar = (object: SystemObject | Asteroid) =>
	'kind' in object && object.kind === 'planet' && object.surface.type === 'star';

/** Makes objects a few at a time and draws each on a tile that it fills. */
class ObjectTiles {
	private scene: SystemScene | null = null;
	private made = new Map<string, SystemObject | Asteroid>();

	constructor(
		private stage: Stage,
		private ids: string[]
	) {}

	private async make(first: string): Promise<void> {
		this.dispose();
		const from = this.ids.indexOf(first);
		const next = this.ids.slice(from, from + BATCH);
		// The glow of a star reaches everything near it.
		const star = next.findIndex((id) => isStar(objects().get(id)!));
		const batch = star < 0 ? next : next.slice(0, Math.max(1, star));
		this.made = new Map(
			batch.map((id, at) => [id, { ...structuredClone(objects().get(id)!), x: at * APART, y: 0 }])
		);
		this.scene = new SystemScene(this.stage, showSystem([...this.made.values()]), 0, nextFrame);
		this.scene.sharpenAll(TILE);
		while (!this.scene.ready) await nextFrame();
		await new Promise((resolve) => setTimeout(resolve, FADE));
	}

	async draw(id: string): Promise<HTMLCanvasElement> {
		if (!this.made.has(id)) await this.make(id);
		const shown = this.made.get(id)!;
		const { width, height } =
			'kind' in shown ? roomFor(shown) : { width: shown.radius * 2, height: shown.radius * 2 };
		const side = Math.max(width, height) * TILE_ROOM;
		const canvas = document.createElement('canvas');
		canvas.width = canvas.height = TILE * FINER;
		const ctx = canvas.getContext('2d')!;
		const scale = canvas.width / side;
		ctx.setTransform(scale, 0, 0, scale, 0, 0);
		this.stage.print(ctx, () =>
			this.scene!.draw(shown.x, shown.y, side, side, { x: 0, y: 0 }, 1, false)
		);
		if (isStar(shown)) feather(ctx, side, side, 0.82);
		// The edge would cut through a trail of gas.
		else if ('kind' in shown && shown.kind === 'planet' && shown.features?.escape)
			feather(ctx, side, side, 1 / TILE_ROOM);
		else if (blending(shown)) feather(ctx, side, side);
		return shrunk(canvas, TILE, TILE);
	}

	dispose(): void {
		this.scene?.dispose();
		this.scene = null;
		this.made.clear();
	}
}

/** Undoes how the renderer evens out headings for the game's own view, so `angle` is the model's own. */
const stateOf = (shipClass: ShipClassId, angle: number): ShipState => ({
	shipClass,
	x: 0,
	y: 0,
	vx: 0,
	vy: 0,
	angle: Math.atan2(Math.sin(angle) / Math.cos(VIEW_TILT), Math.cos(angle)),
	thrust: false,
	boost: false,
	retro: false,
	landed: null,
	jumping: false
});

function shrunk(from: HTMLCanvasElement, width: number, height: number): HTMLCanvasElement {
	const canvas = document.createElement('canvas');
	canvas.width = Math.ceil(width);
	canvas.height = Math.ceil(height);
	const ctx = canvas.getContext('2d')!;
	ctx.imageSmoothingQuality = 'high';
	ctx.drawImage(from, 0, 0, canvas.width, canvas.height);
	return canvas;
}

/** Made at once, as `toBlob` hardly gets a turn in a tab that's behind another. */
function webpOf(canvas: HTMLCanvasElement, quality: number): Blob {
	const [head, data] = canvas.toDataURL('image/webp', quality).split(',');
	if (!head.includes('image/webp')) throw new Error('This browser can’t save WebP pictures');
	return new Blob([Uint8Array.from(atob(data), (char) => char.charCodeAt(0))], {
		type: 'image/webp'
	});
}

const save = (kind: PictureKind, id: string, size: PictureSize, body: Blob) =>
	send(`/api/orbital-velocity/pictures?${new URLSearchParams({ kind, id, size })}`, {
		method: 'PUT',
		body
	});

async function send(url: string, init: RequestInit): Promise<void> {
	const res = await fetch(url, init);
	if (!res.ok) throw new Error(`HTTP ${res.status}`);
}
