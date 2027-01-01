import { between, hashText, seededRandom } from '$lib/orbitalVelocity/random';
import type { PilotSave, Signal, SignalKind, StarSystem } from '$lib/types/orbitalVelocity';
import { ARTIFACT_MAKERS, ARTIFACTS, artifactsLeft, madeBy } from './artifacts';
import { EQUIPMENT_STEP } from './farSide';
import { formatCredits } from './goods';
import { foundMission } from './missionEncounters';
import { regionOf } from './regions';
import { sweptAreas } from './orbits';
import { WORLDS_RADIUS } from './space';
import { withEvent } from './storyEvents';
import { systemRadius } from './systemEdge';
import { SYSTEMS } from './systems';

/** Things adrift that don't show up on anything until the pilot has tracked them down with pings. */
export const SIGNALS = {
	/** The share of systems that have one, and how long one stays, in ms. */
	share: 0.4,
	/** Systems with something old that never leaves, however often it's found. */
	sites: ['edge57', 'edge84', 'edge124', 'edge127'],
	lasts: 4 * 3600_000,
	/** The closest to the middle of a system they are, and the least they keep from its edge and from anywhere something in it goes, in pixels. */
	from: 1200,
	inside: 700,
	clear: 400,
	/** How far off a ping gets an echo from one, in times the ping's own reach, and the least that is. */
	hears: 3,
	hearsLeast: 4000,
	/** How far off an echo's distance can be, as a share of it. */
	error: 0.06,
	/** How many echoes pin one down, and how far apart the pilot has to be for each, in pixels. */
	echoes: 3,
	apart: 900,
	/** An echo from this close pins it down at once, and from `near` the pilot can see it. */
	close: 1000,
	near: 550,
	/** How far past its hull a ship picks one up. */
	takes: 60
};

const KINDS: [SignalKind, number][] = [
	['artifact', 0.4],
	['strongbox', 0.35],
	['recorder', 0.25]
];

export const SIGNAL_KINDS: Record<SignalKind, { name: string }> = {
	artifact: { name: 'Something old' },
	strongbox: { name: 'A strongbox' },
	recorder: { name: 'A flight recorder' },
	wreck: { name: 'A wrecked ship' },
	equipment: { name: 'Somebody’s equipment' }
};

const PAY: Record<'strongbox' | 'recorder', [number, number]> = {
	strongbox: [1200, 3600],
	recorder: [600, 1400]
};

/** How many of the signals a pilot has found are remembered, which is more than there are at once. */
const REMEMBERED = 100;

/** The last thing on each flight recorder. */
export const RECORDINGS = [
	'“Day 41. Traded the spare coil for a cat. The cat has moved into the reactor room. We don’t have a spare coil.”',
	'“If anyone finds this, the coordinates I gave my brother were wrong on purpose.”',
	'“We’re not lost. I’d like that on the record. We’re not lost and I’m not asking.”',
	'“Something knocked. We’re nine days from anything. I said ‘come in’, out of habit.”',
	'“The captain says abandon ship. The captain has said it every night this week. Tonight she packed.”',
	'“Cargo manifest, corrected. Item one, one hundred crates. Item two, whatever was in crate sixty.”',
	'“I counted the crew at breakfast and there was one too many. Everyone was very nice about it.”',
	'“We’ve turned the lights off to save power. Now there’s a light on outside.”',
	'“To whom it may concern. The soup was fine. It was never the soup.”',
	'“Good news, the engine’s running again. Bad news, we took it out on Tuesday.”'
];

/** The latest signal of each system, as a new one keeps clear of places that go on moving. */
const drawnUp = new Map<string, { id: string; signal: Signal | null }>();

/** The signal that's in a system at a time, the same for everyone, or null. */
export function signalIn(system: StarSystem, now: number): Signal | null {
	if (!SYSTEMS.includes(system)) return null;
	// Each system changes at a time of its own.
	const turn = Math.floor((now + (hashText(system.id) % SIGNALS.lasts)) / SIGNALS.lasts);
	const id = `${system.id}:${turn}`;
	const known = drawnUp.get(system.id);
	if (known?.id === id) return known.signal;
	const signal = drawUp(id, system);
	drawnUp.set(system.id, { id, signal });
	return signal;
}

function drawUp(id: string, system: StarSystem): Signal | null {
	const random = seededRandom(hashText(id));
	const site = SIGNALS.sites.includes(system.id);
	if (random() >= SIGNALS.share && !site) return null;
	let roll = random();
	const [kind] = site ? KINDS[0] : (KINDS.find(([, share]) => (roll -= share) < 0) ?? KINDS[0]);
	const taken = sweptAreas(system.objects);
	const most = Math.max(WORLDS_RADIUS, systemRadius(system)) - SIGNALS.inside;
	for (let tries = 0; tries < 60; tries++) {
		const away = between(random, [SIGNALS.from, most]);
		const side = random() * Math.PI * 2;
		const [x, y] = [Math.round(Math.cos(side) * away), Math.round(Math.sin(side) * away)];
		const free = taken.every(
			(area) => Math.hypot(area.x - x, area.y - y) > area.radius + SIGNALS.clear
		);
		if (free) return { id, kind, x, y };
	}
	return null;
}

const regionKind = (system: StarSystem) => regionOf(system.id)?.kind ?? null;

/**
 * What a pilot could find in a system. An artifact from around there that they have already is a
 * strongbox to them.
 */
export function signalsFor(
	{ artifacts, signals }: Pick<PilotSave, 'artifacts' | 'signals'>,
	system: StarSystem,
	now: number
): Signal[] {
	const signal = signalIn(system, now);
	if (!signal || signals.includes(signal.id)) return [];
	if (signal.kind !== 'artifact' || artifactsLeft(artifacts, regionKind(system)).length)
		return [signal];
	return [{ ...signal, kind: 'strongbox' }];
}

/** A pilot's save once they've picked up what a signal came from, and what to tell them. */
export function withSignal(
	save: PilotSave,
	{ id, kind }: Signal,
	system: StarSystem
): { save: PilotSave; note?: string } {
	if (kind === 'wreck') return { save: withEvent(save, 'wreck-found') };
	if (kind === 'equipment') {
		const mission = foundMission(EQUIPMENT_STEP, system, save);
		if (!mission) return { save };
		return {
			save: withEvent({ ...save, missions: [...save.missions, mission] }, 'equipment-found')
		};
	}
	const random = seededRandom(hashText(`found:${id}`));
	const found = { ...save, signals: [...save.signals, id].slice(-REMEMBERED) };
	const left = kind === 'artifact' ? artifactsLeft(save.artifacts, regionKind(system)) : [];
	if (left.length) {
		const artifact = left[Math.floor(random() * left.length)];
		const artifacts = [...save.artifacts, artifact];
		const { name, about, maker } = ARTIFACTS[artifact];
		const theirs = madeBy(maker);
		const held = theirs.filter((one) => artifacts.includes(one)).length;
		const { name: makers, whole } = ARTIFACT_MAKERS[maker];
		const count = `${makers}, ${held} of ${theirs.length}.`;
		return {
			save: withEvent({ ...found, artifacts }, 'artifact-found', {
				artifact,
				name,
				about,
				count: held === theirs.length ? `${count} ${whole}` : count
			})
		};
	}
	const box = kind !== 'recorder';
	const pay = Math.round(between(random, PAY[box ? 'strongbox' : 'recorder']) / 10) * 10;
	const paid = { ...found, credits: save.credits + pay };
	if (box) return { save: paid, note: `There were ${formatCredits(pay)} in the strongbox` };
	const words = RECORDINGS[Math.floor(random() * RECORDINGS.length)];
	return { save: withEvent(paid, 'recorder-found', { words, pay: formatCredits(pay) }) };
}

export const readSignals = (value: unknown): string[] =>
	Array.isArray(value)
		? value.filter((id): id is string => typeof id === 'string').slice(-REMEMBERED)
		: [];
