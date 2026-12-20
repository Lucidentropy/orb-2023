/** Something round that moves and has weight. */
export interface Body {
	x: number;
	y: number;
	vx: number;
	vy: number;
	radius: number;
	/** In tons. */
	mass: number;
}

/** Share of the speed kept in a bounce. */
const BOUNCE = 0.55;

/**
 * Pushes two bodies apart and bounces them off each other, the lighter one the most. Returns how fast
 * they were closing in, 0 if they weren't, or null if they don't touch.
 */
export function collide(a: Body, b: Body): number | null {
	const [dx, dy] = [b.x - a.x, b.y - a.y];
	const distance = Math.hypot(dx, dy);
	const overlap = a.radius + b.radius - distance;
	if (overlap <= 0) return null;
	const [nx, ny] = distance ? [dx / distance, dy / distance] : [0, 1];
	const share = b.mass / (a.mass + b.mass);
	a.x -= nx * overlap * share;
	a.y -= ny * overlap * share;
	b.x += nx * overlap * (1 - share);
	b.y += ny * overlap * (1 - share);
	const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
	if (closing <= 0) return 0;
	const change = closing * (1 + BOUNCE);
	a.vx -= nx * change * share;
	a.vy -= ny * change * share;
	b.vx += nx * change * (1 - share);
	b.vy += ny * change * (1 - share);
	return closing;
}
