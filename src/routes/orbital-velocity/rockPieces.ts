import { ROCK_BREAKUP } from '$lib/data/orbitalVelocity/asteroids';
import type { Asteroid, AsteroidMaterial } from '$lib/types/orbitalVelocity';
import { between } from '$lib/orbitalVelocity/random';

const { pieces, volume, speed, spin, smallest, drag, crumbleSeconds } = ROCK_BREAKUP;

/** A part of a broken rock. It's an asteroid like any other, so it can break again. */
export interface RockPiece extends Asteroid {
	vx: number;
	vy: number;
	/** Seconds until it's gone, or null for pieces big enough to stay. */
	left: number | null;
	/** Its radius before it started to crumble away. */
	full: number;
}

/** Picks a shape that suits a size and a material, as an index into the field's shapes. */
export type ShapeFor = (radius: number, material: AsteroidMaterial) => number;

const random = Math.random;

function stuffOf({ color, material = 'stone', mixed, vein }: Asteroid) {
	if (!mixed || !vein) return { color, material };
	const luck = random();
	if (luck < 0.35) return { color, material };
	return luck < 0.7 ? { color: vein, material: mixed } : { color, material, mixed, vein };
}

/** Breaks a rock into pieces of the same stuff, which fly apart from its middle. Pieces that are too small just crumble. */
export function breakRock(rock: Asteroid & Partial<RockPiece>, shapeFor: ShapeFor): RockPiece[] {
	const count = Math.round(between(random, pieces));
	const shares = Array.from({ length: count }, () => 0.35 + random());
	const total = shares.reduce((sum, share) => sum + share, 0);
	const turn = random() * Math.PI * 2;
	return shares.map((share, i) => {
		const radius = rock.radius * Math.cbrt((share / total) * volume);
		const way = turn + ((i + (random() - 0.5) * 0.7) / count) * Math.PI * 2;
		const [dx, dy] = [Math.cos(way), Math.sin(way)];
		const out = (rock.radius - radius) * 0.7;
		// Small pieces are thrown the furthest.
		const pace = between(random, speed) * Math.sqrt(rock.radius / radius / 1.5);
		const shade = 0.9 + random() * 0.2;
		const z = random() * 2 - 1;
		const flat = Math.sqrt(1 - z * z);
		const around = random() * Math.PI * 2;
		const { color, material, mixed, vein } = stuffOf(rock);
		const tint = (parts: Asteroid['color']) =>
			parts.map((part) => part * shade) as Asteroid['color'];
		return {
			x: rock.x + dx * out,
			y: rock.y + dy * out,
			vx: (rock.vx ?? 0) + dx * pace,
			vy: (rock.vy ?? 0) + dy * pace,
			radius,
			full: radius,
			shape: shapeFor(radius, material),
			axis: [flat * Math.cos(around), flat * Math.sin(around), z],
			spin: between(random, spin) * (random() < 0.5 ? -1 : 1),
			phase: random() * Math.PI * 2,
			color: tint(color),
			material,
			...(mixed && vein && { mixed, vein: tint(vein) }),
			left: radius < smallest ? between(random, crumbleSeconds) : null
		};
	});
}

/** Moves a piece on. Returns false once it has crumbled away. */
export function movePiece(piece: RockPiece, dt: number): boolean {
	piece.x += piece.vx * dt;
	piece.y += piece.vy * dt;
	const kept = Math.exp(-drag * dt);
	piece.vx *= kept;
	piece.vy *= kept;
	if (piece.left === null) return true;
	piece.left -= dt;
	piece.radius = piece.full * Math.min(1, Math.max(0, piece.left));
	return piece.left > 0;
}
