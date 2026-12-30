import type {
	ModelPart,
	OutfitId,
	ShipRetro,
	ShipShape,
	ShipStats
} from '$lib/types/orbitalVelocity';
import { block, lathe, mast, MIRROR, retroDrive } from './shipParts';

/** How wide (half, out from the middle) and how tall a ship's hull is along its length. */
interface Outline {
	width: (y: number) => number;
	top: (y: number) => number;
	back: number;
	front: number;
}

/** Reads a rough outline of a ship from its parts, so fittings sit on its hull whatever its shape. */
function outlineOf(parts: ModelPart[]): Outline {
	const pieces: { y: [number, number]; x: number; z: number }[] = [];
	for (const part of parts) {
		if (part.color === 'leftLight' || part.color === 'rightLight') continue;
		if ('size' in part) {
			const [x, y, z] = part.at;
			const [w, l, h] = part.size;
			pieces.push({ y: [y - l / 2, y + l / 2], x: Math.abs(x) + w / 2, z: z + h / 2 });
		} else if ('profile' in part) {
			const [x, z] = part.at;
			for (let i = 1; i < part.profile.length; i++) {
				const [y0, r0] = part.profile[i - 1];
				const [y1, r1] = part.profile[i];
				const r = Math.max(r0, r1);
				pieces.push({ y: [y0, y1], x: Math.abs(x) + r, z: z + r * (part.squash ?? 1) });
			}
		} else if ('skin' in part) {
			for (let i = 1; i < part.skin.length; i++) {
				const points = [...part.skin[i - 1], ...part.skin[i]];
				const ys = points.map(([, y]) => y);
				pieces.push({
					y: [Math.min(...ys), Math.max(...ys)],
					x: Math.max(...points.map(([x]) => Math.abs(x))),
					z: Math.max(...points.map(([, , z]) => z))
				});
			}
		} else if ('plan' in part) {
			// One piece for each edge of the outline, so a tapered hull narrows where it should. A
			// mirrored plan's other half is the same width, so only its own edges are read.
			const { plan } = part;
			plan.forEach(([x0, y0], i) => {
				const [x1, y1] = plan[(i + 1) % plan.length];
				if (y0 === y1) return;
				pieces.push({
					y: [Math.min(y0, y1), Math.max(y0, y1)],
					x: Math.min(Math.abs(x0), Math.abs(x1)) + Math.abs(x1 - x0) / 2,
					z: part.z[1]
				});
			});
		}
	}
	const at = (y: number) => pieces.filter(({ y: [b, f] }) => y >= b && y <= f);
	return {
		width: (y) => Math.max(0.02, ...at(y).map(({ x }) => x)),
		top: (y) => Math.max(0, ...at(y).map(({ z }) => z)),
		back: Math.min(...pieces.map(({ y }) => y[0])),
		front: Math.max(...pieces.map(({ y }) => y[1]))
	};
}

/** Where along the ship a share of its length falls, from 0 at the tail to 1 at the nose. */
const along = ({ back, front }: Outline, share: number) => back + (front - back) * share;

/**
 * Adds a visible piece of equipment to a ship for each outfit that has one. Sizes are kept about the
 * same on screen whatever the ship's length, so a scanner on a carrier is not the size of a fighter.
 */
export function fitted(shape: ShipShape, outfits: OutfitId[], { length }: ShipStats): ShipShape {
	if (!outfits.length) return shape;
	const outline = outlineOf(shape.parts);
	const center = shape.centerHull ? outlineOf(shape.centerHull) : outline;
	const s = Math.min(1.4, 90 / length);
	const parts: ModelPart[] = [];
	let retros: ShipRetro[] = shape.retros ?? [];
	for (const outfit of outfits) {
		if (outfit === 'mass-scanner') {
			const y = along(outline, 0.42);
			const z = outline.top(y);
			parts.push(
				mast([0, y, z], 0.07 * s),
				{ color: 'trim', ring: 0.045 * s, at: [0, y, z + 0.08 * s], tube: [0.006 * s, 0.01 * s] },
				block('glass', [0, y, z + 0.08 * s], [0.012 * s, 0.012 * s, 0.012 * s], {
					light: 'blink'
				})
			);
		} else if (outfit === 'faction-scanner') {
			const y = along(outline, 0.3);
			const x = center.width(y) * 0.45;
			const z = center.top(y);
			parts.push(
				block('plating', [x, y, z + 0.02 * s], [0.03 * s, 0.05 * s, 0.04 * s], MIRROR),
				block('faction', [x, y, z + 0.045 * s], [0.012 * s, 0.012 * s, 0.012 * s], {
					light: 'steady',
					mirror: true
				})
			);
		} else if (outfit === 'threat-analyzer') {
			const y = along(outline, 0.2);
			const z = center.top(y);
			const top = z + 0.05 * s;
			parts.push(
				mast([0, y, z], 0.05 * s),
				block('trim', [0, y, top], [0.07 * s, 0.012 * s, 0.012 * s]),
				block('glass', [0.035 * s, y, top], [0.012 * s, 0.014 * s, 0.014 * s], {
					light: 'blink',
					mirror: true
				})
			);
		} else if (outfit === 'shield-booster') {
			const y = along(outline, 0.5);
			const x = outline.width(y);
			const r = 0.028 * s;
			parts.push(
				block('plating', [x + r * 0.5, y, 0], [r * 1.4, r * 1.6, r * 1.2], MIRROR),
				lathe(
					'windows',
					[x + r * 1.4, 0],
					[
						[y - r, 0],
						[y - r * 0.7, r * 0.7],
						[y, r],
						[y + r * 0.7, r * 0.7],
						[y + r, 0]
					],
					{ light: 'steady', mirror: true }
				)
			);
		} else if (outfit === 'hull-plating') {
			for (const share of [0.3, 0.45, 0.6]) {
				const y = along(outline, share);
				const x = outline.width(y);
				const l = (outline.front - outline.back) * 0.12;
				parts.push(
					block('plating', [x + 0.006, y, 0], [0.012, l, 0.05 * s], { bevel: 0.004, ...MIRROR })
				);
			}
		} else if (outfit === 'mass-damper') {
			// Around the narrowest part of the middle, so it doesn't cut through wings.
			const y = [0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55]
				.map((share) => along(outline, share))
				.reduce((best, y) => (center.width(y) < center.width(best) ? y : best));
			const r = center.width(y);
			parts.push({ color: 'trim', ring: r + 0.012 * s, at: [0, y, 0], tube: [0.01 * s, 0.03 * s] });
		} else if (outfit === 'afterburner') {
			for (const { at, radius } of shape.engines)
				parts.push({
					color: 'accent',
					ring: radius * 1.15,
					at: [at[0], at[1] + radius * 0.6, at[2]],
					tube: [radius * 0.18, radius * 0.5]
				});
		} else if (outfit === 'retro-thrusters' && !shape.retros?.some(({ heading }) => !heading)) {
			const y = along(outline, 0.78);
			const r = 0.016 * s;
			const extra = retroDrive([
				[outline.width(y), y, 0, r, true],
				[outline.width(outline.front - 0.04) * 0.7, outline.front - 0.03, 0, r]
			]);
			parts.push(...extra.nozzles);
			retros = [...retros, ...extra.retros];
		}
	}
	return { ...shape, parts: [...shape.parts, ...parts], retros };
}
