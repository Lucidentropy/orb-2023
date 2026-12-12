type Vec3 = [number, number, number];
type Waypoint = [Vec3, Vec3];
type Trigger = { pos: Vec3; rot: Vec3; bounds: number[]; sphere: boolean };
export type DoorSettings = { path: Waypoint[]; speed: number; radius: number; triggers: Trigger[] };

const FADE_MS = 2500;
const CLOSE_DELAY_MS = 3000;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));
const distance = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// Invert the same Z·X·Y rotation used to place the model, in game axes.
function localPoint(point: Vec3, pos: Vec3, [pitch, roll, yaw]: Vec3): Vec3 {
	const [x, y, z] = point.map((value, i) => value - pos[i]);
	const u = x * Math.cos(yaw) + y * Math.sin(yaw);
	const v = y * Math.cos(yaw) - x * Math.sin(yaw);
	const w = z * Math.cos(pitch) - v * Math.sin(pitch);
	return [
		u * Math.cos(roll) - w * Math.sin(roll),
		v * Math.cos(pitch) + z * Math.sin(pitch),
		u * Math.sin(roll) + w * Math.cos(roll)
	];
}

function insideTrigger(point: Vec3, trigger: Trigger) {
	const local = localPoint(point, trigger.pos, trigger.rot);
	const { bounds } = trigger;
	if (!trigger.sphere) return local.every((value, i) => value >= bounds[i] && value <= bounds[i + 3]);
	return local.reduce((sum, value, i) => {
		const center = (bounds[i] + bounds[i + 3]) * 0.5;
		const radius = (bounds[i + 3] - bounds[i]) * 0.5;
		return sum + ((value - center) / radius) ** 2;
	}, 0) <= 1;
}

export function createForceFieldDoor(settings: DoorSettings, bounds: [Vec3, Vec3] | null = null) {
	const { speed, radius, triggers } = settings;
	const path = settings.path.slice().reverse();
	const [closedPos, closedRot] = path[0];
	const lengths = path.map(([pos], i) => i ? distance(pos, path[i - 1][0]) : 0);
	const total = lengths.reduce((sum, value) => sum + value, 0);
	let traveled = 0;
	let opacity = 1;
	let lastClock = 0;
	let holdUntil = -Infinity;
	let wasTriggered = false;
	return (clock: number, camera?: number[]) => {
		const dt = Math.max(0, clock - lastClock);
		lastClock = clock;
		if (!camera) {
			traveled = 0;
			opacity = 1;
			holdUntil = -Infinity;
			wasTriggered = false;
			return { pos: closedPos, rot: closedRot, opacity };
		}
		const point: Vec3 = [camera[0], -camera[2], camera[1]];
		const triggered = triggers.some((trigger) => insideTrigger(point, trigger));
		if (radius > 0) {
			const local = localPoint(point, closedPos, closedRot);
			const localDistance = Math.hypot(...local.map((v, i) =>
				v - clamp(v, bounds?.[0][i] ?? 0, bounds?.[1][i] ?? 0)
			));
			if (localDistance <= radius) holdUntil = clock + CLOSE_DELAY_MS;
		}
		if (wasTriggered && !triggered) holdUntil = -Infinity;
		wasTriggered = triggered;
		if (triggered || clock < holdUntil) {
			const travelTime = Math.max(0, dt - opacity * FADE_MS);
			opacity = Math.max(0, opacity - dt / FADE_MS);
			traveled = Math.min(total, traveled + speed * travelTime / 1000);
		} else {
			opacity = Math.min(1, opacity + dt / FADE_MS);
			traveled = Math.max(0, traveled - speed * dt / 1000);
		}
		let remaining = traveled;
		for (let i = 1; i < path.length; i++) {
			if (remaining <= lengths[i] && lengths[i] > 0) {
				const t = remaining / lengths[i];
				const [a, ar] = path[i - 1];
				const [b, br] = path[i];
				return {
					pos: a.map((value, k) => value + (b[k] - value) * t),
					rot: ar.map((value, k) => value + Math.atan2(Math.sin(br[k] - value), Math.cos(br[k] - value)) * t),
					opacity
				};
			}
			remaining -= lengths[i];
		}
		const [pos, rot] = traveled === 0 ? path[0] : path[path.length - 1];
		return { pos, rot, opacity };
	};
}
