/** Follows two fingers moving apart or together on a touch screen. */
export class Pinch {
	private fingers = new Map<number, [number, number]>();
	private apart = 0;

	get on(): boolean {
		return this.fingers.size > 1;
	}

	/** Returns whether there are two fingers on the screen now. */
	down({ pointerType, pointerId, clientX, clientY }: PointerEvent): boolean {
		if (pointerType === 'touch') this.fingers.set(pointerId, [clientX, clientY]);
		this.apart = this.measure().apart;
		return this.on;
	}

	/** Returns how many times further apart the fingers are than at the last move, and the point between them. */
	move({ pointerId, clientX, clientY }: PointerEvent): { by: number; x: number; y: number } {
		if (this.fingers.has(pointerId)) this.fingers.set(pointerId, [clientX, clientY]);
		const { apart, x, y } = this.measure();
		const by = this.apart && apart ? apart / this.apart : 1;
		this.apart = apart;
		return { by, x, y };
	}

	up({ pointerId }: PointerEvent): void {
		this.fingers.delete(pointerId);
		this.apart = this.measure().apart;
	}

	private measure(): { apart: number; x: number; y: number } {
		const [a, b = a] = this.fingers.values();
		if (!a) return { apart: 0, x: 0, y: 0 };
		return {
			apart: Math.hypot(a[0] - b[0], a[1] - b[1]),
			x: (a[0] + b[0]) / 2,
			y: (a[1] + b[1]) / 2
		};
	}
}
