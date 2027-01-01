import { DEFAULT_OPTIONS, PRESETS, readOptions } from '$lib/data/orbitalVelocity/options';
import type { GameOptions } from '$lib/types/orbitalVelocity';
import { browserStorage } from './browserStorage';
import { useControls } from './controls.svelte';
import { deviceWantsLight, graphics } from './graphics';

const STORAGE_KEY = 'orbital-velocity-options';
/** How long changes settle before they're sent, as dragging a slider makes many. */
const SAVE_MS = 600;

/** The browser's copy. `unsaved` is the account it still has to reach, if any. */
interface Stored {
	options?: unknown;
	unsaved?: string | null;
}

/** What a player has before changing anything: the lowest graphics on phones and the like. */
export function startingOptions(): GameOptions {
	return { ...DEFAULT_OPTIONS, ...(deviceWantsLight() && PRESETS[0].quality) };
}

/** The player's options: applied at once, then saved to their account and in the browser. */
export class PlayerOptions {
	current = $state.raw<GameOptions>(readOptions(null));
	failed = $state(false);
	/** Whether the player has yet to choose any options, here or on their account. */
	untouched = false;
	private accountId = $state<string | null>(null);
	signedIn = $derived(this.accountId !== null);
	private timer: ReturnType<typeof setTimeout> | null = null;

	/**
	 * Uses what the account has, or what this browser has when that's nothing. Changes that hadn't
	 * reached the account when the page closed come first, and are sent again.
	 */
	load(account: { id: string; options: unknown } | null): void {
		// What was settling belongs to whoever was signed in before. It stays marked as theirs.
		if (this.timer) clearTimeout(this.timer);
		this.timer = null;
		this.accountId = account?.id ?? null;
		this.failed = false;
		const stored = this.stored();
		const unsaved = !!account && stored.unsaved === account.id;
		const saved = unsaved ? stored.options : (account?.options ?? stored.options);
		this.untouched = !saved;
		this.apply(saved ? readOptions(saved) : startingOptions());
		if (unsaved) void this.save();
	}

	/** `chosen` is false for changes the player didn't ask for, which leaves them still to choose. */
	change(changes: Partial<GameOptions>, chosen = true): void {
		if (chosen) this.untouched = false;
		this.apply({ ...this.current, ...changes });
		const kept = this.store(this.accountId);
		if (!this.signedIn) {
			this.failed = !kept;
			return;
		}
		if (this.timer) clearTimeout(this.timer);
		this.timer = setTimeout(() => void this.save(), SAVE_MS);
	}

	/** Sends changes that are still settling, as when the page is closing. */
	flush(): void {
		if (this.timer) void this.save();
	}

	private apply(options: GameOptions): void {
		this.current = options;
		Object.assign(graphics, options);
		useControls(options);
	}

	private stored(): Stored {
		try {
			return JSON.parse(browserStorage().getItem(STORAGE_KEY) ?? 'null') ?? {};
		} catch {
			return {};
		}
	}

	/** Returns whether the browser allowed it. */
	private store(unsaved: string | null): boolean {
		try {
			browserStorage().setItem(STORAGE_KEY, JSON.stringify({ options: this.current, unsaved }));
			return true;
		} catch {
			return false;
		}
	}

	private async save(): Promise<void> {
		if (this.timer) clearTimeout(this.timer);
		this.timer = null;
		const sent = this.current;
		try {
			const res = await fetch('/api/orbital-velocity/options', {
				method: 'PUT',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(sent),
				// Lets it finish even if the page is closing.
				keepalive: true
			});
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			this.failed = false;
			if (sent === this.current) this.store(null);
		} catch (err) {
			console.error('[orbital-velocity] saving options failed:', err);
			this.failed = true;
		}
	}
}
