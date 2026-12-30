import type { ObjectProps, SystemObject } from '$lib/types/orbitalVelocity';
import { restingPlace } from './orbits';
import { landableLook, ownRadius } from './planets';
import { SYSTEM_EDGE } from './space';
import { STATIONS } from './stations';
import { isAllowed, type NumberControl } from './tuning';

export type ObjectField =
	| { kind: 'text'; label: string; maxLength: number; long?: boolean; optional?: boolean }
	| { kind: 'choice'; label: string; options: Record<string, string>; usual: string }
	| { kind: 'flag'; label: string; optional?: boolean }
	| ({ kind: 'number' } & NumberControl)
	| { kind: 'direction'; labels: [string, string, string] };

/** One control for every property that all kinds of system object share, in the order they're shown. */
const FIELDS: Record<keyof ObjectProps, ObjectField> = {
	name: { kind: 'text', label: 'Name', maxLength: 40 },
	description: { kind: 'text', label: 'Description', maxLength: 300, long: true },
	landable: { kind: 'flag', label: 'Can be landed on' },
	shipyard: { kind: 'flag', label: 'Shipyard' },
	outfitter: { kind: 'flag', label: 'Outfitter' },
	postOffice: { kind: 'flag', label: 'Mail' },
	quiet: { kind: 'flag', label: 'No bar or mission board', optional: true },
	fuel: {
		kind: 'choice',
		label: 'Sells fuel',
		options: { auto: 'If there’s a port', yes: 'Yes', no: 'No' },
		usual: 'auto'
	},
	market: {
		kind: 'choice',
		label: 'Market',
		options: { big: 'Big', small: 'Small', none: 'None' },
		usual: 'big'
	},
	reference: { kind: 'text', label: 'Reference (admins only)', maxLength: 80, optional: true },
	untargetable: { kind: 'flag', label: 'Can’t be targeted', optional: true },
	x: {
		kind: 'number',
		label: 'Across',
		min: -SYSTEM_EDGE.starless,
		max: SYSTEM_EDGE.starless,
		step: 1
	},
	y: {
		kind: 'number',
		label: 'Down',
		min: -SYSTEM_EDGE.starless,
		max: SYSTEM_EDGE.starless,
		step: 1
	},
	radius: { kind: 'number', label: 'Radius (px)', min: 10, max: 6000, step: 1 },
	spin: { kind: 'number', label: 'Spin (°/s)', min: -180, max: 180, step: 0.1, degrees: true },
	axis: { kind: 'direction', labels: ['Axis right', 'Axis up', 'Axis toward you'] }
};

export const AXIS_CONTROL = { min: -1, max: 1, step: 0.01 };

export const OBJECT_FIELDS = Object.entries(FIELDS) as [keyof ObjectProps, ObjectField][];

/** A copy of an object's editable properties. Its place is the one it has when it isn't orbiting. */
export function objectProps(object: SystemObject): ObjectProps {
	const entries = OBJECT_FIELDS.map(([key]) => [key, structuredClone(object[key])]);
	return { ...(Object.fromEntries(entries) as ObjectProps), ...restingPlace(object) };
}

/**
 * What to keep in the file. A station leaves out whatever matches its class, so it follows changes
 * there, and a planet leaves out whether it can be landed on when its look already says so, and
 * keeps its radius as it is before `PLANET_SIZE`, as phenomena do.
 */
export function savedProps(object: SystemObject): Partial<ObjectProps> {
	const props: Partial<ObjectProps> = objectProps(object);
	for (const [key, field] of OBJECT_FIELDS)
		if ('optional' in field && field.optional && !props[key]) delete props[key];
	if (object.kind === 'planet' && props.landable === landableLook(object)) delete props.landable;
	if (object.kind !== 'station') props.radius = Number(ownRadius(object).toFixed(2));
	if (object.kind !== 'station') return props;
	const defaults: Partial<ObjectProps> = STATIONS[object.stationClass];
	return Object.fromEntries(
		Object.entries(props).filter(
			([key, value]) => JSON.stringify(value) !== JSON.stringify(defaults[key as keyof ObjectProps])
		)
	);
}

function isValid(field: ObjectField, value: unknown): boolean {
	switch (field.kind) {
		case 'text':
			if (field.optional && !value) return value === undefined || value === '';
			return typeof value === 'string' && !!value.trim() && value.length <= field.maxLength;
		case 'choice':
			return value === undefined || Object.hasOwn(field.options, String(value));
		case 'flag':
			return typeof value === 'boolean' || (!!field.optional && value === undefined);
		case 'number':
			return isAllowed(field, value);
		case 'direction':
			return (
				Array.isArray(value) &&
				value.length === 3 &&
				value.every((part) => isAllowed({ label: '', ...AXIS_CONTROL }, part)) &&
				value.some((part) => part !== 0)
			);
	}
}

/** Reads an object's properties from a request, or null if any is missing or not allowed. */
export function readObjectProps(value: unknown): ObjectProps | null {
	if (!value || typeof value !== 'object') return null;
	const given = value as Record<string, unknown>;
	if (!OBJECT_FIELDS.every(([key, field]) => isValid(field, given[key]))) return null;
	return Object.fromEntries(
		OBJECT_FIELDS.map(([key]) => [key, given[key]])
	) as unknown as ObjectProps;
}
