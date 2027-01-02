import { form, LIT } from '../hullForms';
import { prismHull, stationAt, type Station } from '../prismHull';
import { blend, type Paint } from '../solidParts';
import type { ShipPlan } from './settings';

type Span = [number, number];
type Surface = ReturnType<typeof prismHull>;
type PanelOptions = Parameters<Surface['panel']>[5];

/** Both hull constructions expose the same eight mounting lanes. Curved panels follow the skin. */
export function shellFor(plan: ShipPlan, rows: Station[], x = 0, softening = 1) {
	if (Number(plan.version) < 5 || plan.rounding === 0) {
		return { ...prismHull(rows, x), at: (y: number) => stationAt(rows, y) };
	}
	const round = blend(0.4, 1.05, (plan.rounding / 100) * softening);
	const curved = form(
		rows.map(([y, width, top, bottom]) => [y, width, top, blend(bottom, top, 0.48), bottom, round]),
		x
	);
	const end = rows.at(-1)![0];
	const bow = rows[0][0];
	const angle = (face: number, share: number) => 112.5 - (face + share) * 45;
	const spot = (y: number, face: number, share: number, lift: number) =>
		curved.on(Math.max(end, Math.min(bow, y)), angle(face, share), lift);
	const panel = (
		color: Paint,
		range: Span,
		face: number,
		[left, right]: Span = [0, 1],
		lift = 0.002,
		more: PanelOptions = {}
	) => {
		const angles: Span = [angle(face, right), angle(face, left)];
		return lift >= 0.009 && color !== 'glass'
			? curved.plate(color, range, angles, lift, more)
			: curved.patch(color, range, angles, lift, more);
	};
	const windows = (
		count: number,
		[aft, fore]: Span,
		face: number,
		[left, right]: Span,
		more: PanelOptions = {}
	) => {
		const pitch = (fore - aft) / count;
		return [
			panel('nozzles', [aft - pitch * 0.23, fore + pitch * 0.23], face, [left, right], 0.005, more),
			...Array.from({ length: count }, (_, i) =>
				panel(
					'windows',
					[aft + pitch * (i + 0.22), aft + pitch * (i + 0.78)],
					face,
					[blend(left, right, 0.17), blend(left, right, 0.83)],
					0.008,
					{ ...LIT, ...more }
				)
			)
		];
	};
	const ribs = (
		color: Paint,
		count: number,
		[aft, fore]: Span,
		face: number,
		lane: Span = [0, 1],
		width = 0.006,
		lift = 0.004,
		more: PanelOptions = {}
	) =>
		Array.from({ length: count }, (_, i) => {
			const y = count > 1 ? blend(aft, fore, i / (count - 1)) : aft;
			return panel(color, [y - width / 2, y + width / 2], face, lane, lift, more);
		});
	const at = (y: number): Station => {
		const position = Math.max(end, Math.min(bow, y));
		const [, w, top, , bottom] = curved.at(position);
		return [position, Math.max(0.004, w), top, bottom];
	};
	return {
		at,
		spot,
		panel,
		windows,
		ribs,
		band: (color: Paint, range: Span, lift = 0.003, more: PanelOptions = {}) =>
			curved.hoop(color, range, lift, more),
		body: (color: Paint, more: PanelOptions = {}) => curved.body(color, {}, more)
	};
}
