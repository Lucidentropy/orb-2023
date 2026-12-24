import { placeAdded } from '$lib/data/orbitalVelocity/addedObjects';
import { NEW_PILOT } from '$lib/data/orbitalVelocity/pilotSave';
import { emptySandbox, SANDBOX_SYSTEM, sandboxSystem } from '$lib/data/orbitalVelocity/sandbox';
import { holdEvents } from '$lib/data/orbitalVelocity/systemEvents';
import { setApart } from '$lib/data/orbitalVelocity/systems';
import { HOME_SYSTEM } from '$lib/data/orbitalVelocity/systems/home';
import { watchSandbox } from '$lib/server/games/sandboxFile';
import { SimulatedPlayers } from '$lib/server/games/sandboxPlayers';
import type {
	MissionOffer,
	PilotSave,
	SandboxAction,
	SandboxScene,
	StarSystem,
	SystemObject
} from '$lib/types/orbitalVelocity';

type SandboxStep = Extract<SandboxAction, { do: 'days' | 'pilot' | 'anomaly' | 'visit' | 'reset' }>;

export interface SandboxNews {
	/** Its mission was started, started over or taken away. */
	restarted: boolean;
	/** What the server has to do, in order. */
	steps: SandboxStep[];
}

/** What the server knows of the Sandbox while someone is in it, which follows its scene. */
export class SandboxRoom {
	/** Traders come from around Home, as the Sandbox itself leads nowhere. */
	readonly system: StarSystem = { ...sandboxSystem(), links: HOME_SYSTEM.links };
	scene: SandboxScene = emptySandbox();
	private players: SimulatedPlayers;
	private heard = false;
	private stopped = false;
	private unwatch: (() => void) | null = null;

	constructor(
		private changed: (news: SandboxNews) => void,
		/** Everyone connected, by ID. */
		room: ReadonlyMap<string, unknown>
	) {
		setApart(this.system);
		this.players = new SimulatedPlayers(this.system, room);
		watchSandbox((scene) => this.follow(scene)).then(
			(unwatch) => {
				this.unwatch = unwatch;
				if (this.stopped) unwatch();
			},
			(err) => console.error('[orbital-velocity] following the Sandbox failed:', err)
		);
	}

	stop(): void {
		this.stopped = true;
		this.players.stop();
		this.unwatch?.();
	}

	isPerson(id: string): boolean {
		return this.players.isPerson(id);
	}

	/** How everyone here starts. */
	get pilot(): PilotSave {
		return {
			...NEW_PILOT,
			...this.scene.pilot,
			system: SANDBOX_SYSTEM,
			landed: null,
			introduced: true
		};
	}

	/** The mission being tried out, at the port that offers it. */
	offersAt(port: SystemObject, source: 'board' | 'bar'): MissionOffer[] {
		const { mission } = this.scene;
		if (!mission || mission.giver || mission.offer.from.port !== port.id) return [];
		return (mission.offer.source === 'bar') === (source === 'bar') ? [mission.offer] : [];
	}

	/** The mission being tried out, if a ship is the one that offers it. */
	offerFrom(ship: unknown): MissionOffer | null {
		const { mission } = this.scene;
		return mission?.giver && mission.giver === ship ? mission.offer : null;
	}

	private follow(scene: SandboxScene): void {
		const before = this.scene;
		this.scene = scene;
		this.system.traffic = scene.traffic;
		this.system.faction = scene.faction ?? undefined;
		holdEvents(this.system.id, scene.events);
		if (JSON.stringify(scene.objects) !== JSON.stringify(before.objects))
			this.system.objects.splice(
				0,
				Infinity,
				...Object.entries(scene.objects).flatMap(([id, entry]) => placeAdded(id, entry) ?? [])
			);
		this.players.follow(scene.players);
		const done = before.actions.at(-1)?.id ?? 0;
		const steps = scene.actions.flatMap(({ id, action }) =>
			this.heard &&
			id > done &&
			(action.do === 'days' ||
				action.do === 'pilot' ||
				action.do === 'anomaly' ||
				action.do === 'visit' ||
				action.do === 'reset')
				? [action]
				: []
		);
		// Anyone who came in before the scene was read started without what it says.
		const restarted = !this.heard || scene.mission?.run !== before.mission?.run;
		this.heard = true;
		if (restarted || steps.length) this.changed({ restarted, steps });
	}
}
