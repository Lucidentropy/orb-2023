interface Point {
	x: number;
	y: number;
}

/** Above 0 when `c` is to the left of the line from `a` to `b`. */
const turn = (a: Point, b: Point, c: Point) =>
	(b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

/** The corners of the smallest shape without dents that holds every point. */
export function outlineOf(points: Point[]): Point[] {
	const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
	const half = (along: Point[]) => {
		const corners: Point[] = [];
		for (const point of along) {
			while (corners.length > 1 && turn(corners.at(-2)!, corners.at(-1)!, point) <= 0)
				corners.pop();
			corners.push(point);
		}
		return corners.slice(0, -1);
	};
	return sorted.length < 2 ? sorted : [...half(sorted), ...half(sorted.toReversed())];
}

/** The point itself if it's inside the outline, or else the closest one on its edge. */
export function keptInside(point: Point, outline: Point[]): Point {
	const edges = outline.map((from, i) => [from, outline[(i + 1) % outline.length]]);
	if (edges.length > 2 && edges.every(([from, to]) => turn(from, to, point) >= 0)) return point;
	let closest = point;
	let least = Infinity;
	for (const [from, to] of edges) {
		const [dx, dy] = [to.x - from.x, to.y - from.y];
		const along = ((point.x - from.x) * dx + (point.y - from.y) * dy) / (dx * dx + dy * dy || 1);
		const t = Math.min(1, Math.max(0, along));
		const on = { x: from.x + dx * t, y: from.y + dy * t };
		const distance = Math.hypot(point.x - on.x, point.y - on.y);
		if (distance < least) [closest, least] = [on, distance];
	}
	return closest;
}
