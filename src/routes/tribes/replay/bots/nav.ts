import type { BotWorld, Vec3 } from './types';

const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Whether a body could walk straight from `a` to `b` without a base in the way. */
export function clearLine(world: BotWorld, a: Vec3, b: Vec3, rise = 1.2) {
	const steps = Math.ceil(flat(a, b) / 2);
	for (let i = 1; i < steps; i++) {
		const f = i / steps;
		const x = a[0] + (b[0] - a[0]) * f;
		const y = a[1] + (b[1] - a[1]) * f;
		const z = a[2] + (b[2] - a[2]) * f;
		if (world.solid([x, y, Math.max(z, world.ground(x, y)) + rise])) return false;
	}
	return true;
}

/**
 * Whether `b` can be seen from `a`: nothing solid, ground or base, on the straight line between.
 * `skip` ignores the first meters, for a muzzle that starts inside its own mount.
 */
export function lineOfSight(world: BotWorld, a: Vec3, b: Vec3, skip = 0) {
	const length = dist(a, b);
	for (let d = skip; d < length - 0.5; d += 1) {
		const f = d / length;
		if (world.solid([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]))
			return false;
	}
	return true;
}

/**
 * Plans routes. Outdoors a bot heads straight for its goal; once the map has hand-placed nodes
 * (`world.nav`), a goal that can't be walked to directly goes through them, nearest first.
 */
export function createNavigator(world: BotWorld) {
	const nodes = world.nav?.nodes ?? [];
	const links: number[][] = nodes.map(() => []);
	for (const [a, b] of world.nav?.links ?? []) {
		links[a]?.push(b);
		links[b]?.push(a);
	}

	const nearest = (p: Vec3) => {
		let best = -1;
		let bestDistance = Infinity;
		nodes.forEach((node, i) => {
			const d = dist(p, node);
			if (d < bestDistance && clearLine(world, p, node)) [best, bestDistance] = [i, d];
		});
		return best;
	};

	function graphPath(from: number, to: number) {
		const cost = new Map([[from, 0]]);
		const came = new Map<number, number>();
		const open = new Set([from]);
		while (open.size) {
			let current = -1;
			let best = Infinity;
			for (const i of open) {
				const f = cost.get(i)! + dist(nodes[i], nodes[to]);
				if (f < best) [current, best] = [i, f];
			}
			if (current === to) {
				const path = [to];
				while (came.has(path[0])) path.unshift(came.get(path[0])!);
				return path.map((i) => nodes[i]);
			}
			open.delete(current);
			for (const next of links[current]) {
				const g = cost.get(current)! + dist(nodes[current], nodes[next]);
				if (g >= (cost.get(next) ?? Infinity)) continue;
				cost.set(next, g);
				came.set(next, current);
				open.add(next);
			}
		}
		return null;
	}

	return {
		/** Waypoints from `from` to `to`, ending at `to`. */
		route(from: Vec3, to: Vec3): Vec3[] {
			if (!nodes.length || clearLine(world, from, to)) return [to];
			const start = nearest(from);
			const end = nearest(to);
			const path = start >= 0 && end >= 0 ? graphPath(start, end) : null;
			return path ? [...path, to] : [to];
		}
	};
}

export type Navigator = ReturnType<typeof createNavigator>;
