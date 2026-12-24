/** How often to ask, in milliseconds. */
const EVERY = 1500;
/** Lines older than this are left out, as Claude has likely stopped. */
const STALE = 120000;
/** How long it says that Claude came into the Sandbox, in milliseconds. */
const ENTERED = 20000;

/** What Claude Code is doing on the dev machine, from `/api/dev/activity`. Empty when it isn't doing anything. */
export class DevActivity {
	line = $state('');
	entered = $state(false);

	/** Asks until the returned function is called. */
	watch(): () => void {
		let stopped = false;
		let timer: ReturnType<typeof setTimeout>;
		const ask = async () => {
			try {
				const res = await fetch('/api/dev/activity', { signal: AbortSignal.timeout(3000) });
				if (res.ok) {
					const { line, at, entered } = (await res.json()) as {
						line: string;
						at: number;
						entered?: number;
					};
					this.line = line && line !== 'Idle' && Date.now() - at < STALE ? line : '';
					this.entered = !!entered && Date.now() - entered < ENTERED;
				}
			} catch {
				// The dev server may be restarting.
			}
			if (!stopped) timer = setTimeout(ask, EVERY);
		};
		timer = setTimeout(ask, 0);
		return () => {
			stopped = true;
			clearTimeout(timer);
		};
	}
}
