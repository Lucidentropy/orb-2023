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

const listed = new Intl.ListFormat('en-GB');

/**
 * Notices which players are in a system on arrival, and named pilots and players jumping in and out
 * after that, and keeps the news until it can be shown.
 */
export class Arrivals {
	/** Those worth announcing who are in the system, or null until the first look around after arriving. */
	private here: Map<string, Pilot> | null = null;
	private news: { id: string; entered: boolean; text: string }[] = [];
	/** The names of the players who were in the system first, until they've been told. */
	private already = new Map<string, string>();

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
		if (!here) {
			for (const { id, name } of ships) {
				const player = id !== ownId && name === undefined && nameOf(id);
				if (player) this.already.set(id, player);
			}
			return;
		}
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
		const names = [...this.already.values()];
		const news = this.news.map(({ text }) => text);
		if (names.length)
			news.unshift(
				`${listed.format(names)} ${names.length > 1 ? 'are' : 'is'} already in this system`
			);
		this.already.clear();
		this.news = [];
		return news;
	}

	clear(): void {
		this.here = null;
		this.already.clear();
		this.news = [];
	}

	/** Drops the news that a ship came in or was there already. Returns whether there was any. */
	private forget(id: string): boolean {
		if (this.already.delete(id)) return true;
		const before = this.news.length;
		this.news = this.news.filter((one) => one.id !== id || !one.entered);
		return this.news.length < before;
	}
}
