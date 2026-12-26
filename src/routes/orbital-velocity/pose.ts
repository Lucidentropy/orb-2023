import type { ObjectProps } from '$lib/types/orbitalVelocity';

const DRAG_TURN = 0.009;
const STEEPEST = 1.55;

export interface Pose {
	turn: number;
	lean: number;
	start: number;
	across: [number, number];
}

export function restingPose([x, y, z]: ObjectProps['axis']): Pose {
	const flat = Math.hypot(x, y);
	return {
		turn: 0,
		lean: 0,
		start: Math.atan2(z, flat),
		across: flat ? [x / flat, y / flat] : [0, 1]
	};
}

export function dragPose(pose: Pose, across: number, down: number): void {
	pose.turn += across * DRAG_TURN;
	const lean = pose.start + pose.lean + down * DRAG_TURN;
	pose.lean = Math.max(-STEEPEST, Math.min(STEEPEST, lean)) - pose.start;
}

export function posedAxis({ lean, start, across }: Pose): ObjectProps['axis'] {
	const up = start + lean;
	const flat = Math.cos(up);
	return [across[0] * flat, across[1] * flat, Math.sin(up)];
}
