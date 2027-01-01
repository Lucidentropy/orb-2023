const ADDRESS = '/api/orbital-velocity/users/new';
const TIMEOUT_MS = 15_000;

/** How many people signed up since the owner last opened the Users window, on any computer. */
class NewUsers {
	count = $state(0);

	/** Asks the server. When it doesn't answer, the last count stays. */
	check(): Promise<void> {
		return this.ask('GET');
	}

	/** Starts the count over, once the Users window shows who they are. */
	see(): Promise<void> {
		return this.ask('PUT');
	}

	private async ask(method: 'GET' | 'PUT'): Promise<void> {
		try {
			const res = await fetch(ADDRESS, { method, signal: AbortSignal.timeout(TIMEOUT_MS) });
			if (res.ok) this.count = await res.json();
		} catch {
			return;
		}
	}
}

export const newUsers = new NewUsers();
