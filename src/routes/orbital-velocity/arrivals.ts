interface ShipHere {
	id: string;
	/** Only ships that nobody is playing have one. */
	name?: string;
	pilot?: string;
	jumping: boolean;
}

interface Pilot {
	name: string;
	jumping: boolean;
}

/** Notices named pilots and other players jumping in and out, and keeps the news until it can be shown. */
export class Arrivals {
	/** Those worth announcing who are in the system, or null until the first look around after arriving. */
	private here: Map<string, Pilot> | null = null;
	private news: { id: string; entered: boolean; text: string }[] = [];

	/** `nameOf` gives a player's name. `flownHere` is for ships that `left` is called for instead. */
	update(
		ships: ShipHere[],
		ownId: string,
		nameOf: (id: string) => string,
		flownHere: (id: string) => boolean = () => false
	): void {
		const { here } = this;
		this.here = new Map(
			ships.flatMap(({ id, name, pilot, jumping }): [string, Pilot][] =>
				id !== ownId && (pilot || name === undefined)
					? [[id, { name: name ?? nameOf(id), jumping }]]
					: []
			)
		);
		if (!here) return;
		for (const [id, { name, jumping }] of this.here)
			if (jumping && !here.has(id)) this.entered(id, name);
		for (const [id, { name, jumping }] of here) {
			if (this.here.has(id) || flownHere(id)) continue;
			if (jumping) this.left(id, name);
			else this.forget(id);
		}
	}

	entered(id: string, name: string): void {
		if (name) this.news.push({ id, entered: true, text: `${name} has entered the system` });
	}

	/** Someone who comes and goes before it could be shown isn't mentioned at all. */
	left(id: string, name: string): void {
		if (this.forget(id) || !name) return;
		this.news.push({ id, entered: false, text: `${name} has left the system` });
	}

	/** Everything that hasn't been shown yet, oldest first. */
	take(): string[] {
		const news = this.news.map(({ text }) => text);
		this.news = [];
		return news;
	}

	clear(): void {
		this.here = null;
		this.news = [];
	}

	/** Drops the news that a ship came in. Returns whether there was any. */
	private forget(id: string): boolean {
		const before = this.news.length;
		this.news = this.news.filter((one) => one.id !== id || !one.entered);
		return this.news.length < before;
	}
}
