import { tribesVoiceUrl } from '$lib/data/tribesVoice';
import type { RecordedExplosion } from './replayProjectiles';

export type ReplayVoice = [time: number, token: string];
export type ReplayFlight = { time: number; duration: number; origin: number[]; velocity: number[] };
export type ReplayJetSound = { player: string; point: number[]; strength: number };
export type ReplayAudioData = {
	length: number;
	flights: ReplayFlight[];
	explosions: RecordedExplosion[];
	voices: ReplayVoice[];
	deathCues: { time: number; point: number[] }[];
	/** Other positioned sounds: chaingun fire, ricochets, footsteps. */
	cues?: ReplayCue[];
	/** Sounds that run the whole match, such as a station's power hum. */
	hums?: { url: string; level: number; point: number[]; range: [near: number, far: number] }[];
};

const launchUrl = '/audio/tribes/replay/rocket2.wav';
const flightUrl = '/audio/tribes/replay/discloop.wav';
const blastUrl = '/audio/tribes/replay/rockexp.wav';
const deathUrl = '/audio/tribes/replay/player_death.wav';
const jetUrl = '/audio/tribes/replay/heavy_thrust.wav';

// Near/far ranges from the Tribes sound profiles, in world meters.
function attenuation(eye: number[], point: number[], near: number, far: number) {
	const distance = Math.hypot(point[0] - eye[0], point[1] - eye[1], point[2] - eye[2]);
	return Math.max(0, 1 - Math.max(0, distance - near) / (far - near)) ** 2;
}

export type ReplayCue = {
	time: number;
	url: string;
	level: number;
	point?: number[];
	range?: [near: number, far: number];
	duration?: number;
};

export function createReplayAudio({
	length,
	flights,
	explosions,
	voices,
	deathCues,
	cues = [],
	hums = []
}: ReplayAudioData) {
	const ctx = new AudioContext();
	const output = ctx.createGain();
	output.gain.value = 0.55;
	output.connect(ctx.destination);
	const raw: ReplayCue[] = [
		...flights.map(({ time, origin }) => ({
			time,
			url: launchUrl,
			level: 0.7,
			point: origin,
			range: [5, 40] as [number, number]
		})),
		...explosions.map(([time, x, y, z]) => ({
			time,
			url: blastUrl,
			level: 0.85,
			point: [x, z, -y],
			range: [2, 700] as [number, number]
		})),
		...voices.map(([time, token]) => ({ time, url: tribesVoiceUrl(token), level: 0.9 })),
		...deathCues.map(({ time, point }) => ({
			time,
			point,
			url: deathUrl,
			level: 0.8,
			range: [8, 100] as [number, number]
		})),
		...cues
	];
	const events = raw
		.filter(({ time }) => time >= 0 && time < length)
		.sort((a, b) => a.time - b.time);
	const buffers = new Map<string, AudioBuffer>();
	for (const url of new Set([
		flightUrl,
		jetUrl,
		...hums.map(({ url }) => url),
		...events.map((event) => event.url)
	])) {
		void fetch(url)
			.then(async (response) => {
				if (response.ok) buffers.set(url, await ctx.decodeAudioData(await response.arrayBuffer()));
			})
			.catch(() => {});
	}

	const playing = new Set<AudioBufferSourceNode>();
	const loops = new Map<ReplayFlight, { source: AudioBufferSourceNode; gain: GainNode }>();
	const jets = new Map<string, { source: AudioBufferSourceNode; gain: GainNode }>();
	const humming = new Map<
		(typeof hums)[number],
		{ source: AudioBufferSourceNode; gain: GainNode }
	>();
	let lastClock: number | null = null;
	let next = 0;

	function play(url: string, level: number, rate: number, loopAt?: number, duration?: number) {
		const buffer = buffers.get(url);
		if (!buffer || level <= 0) return;
		const source = ctx.createBufferSource();
		const gain = ctx.createGain();
		gain.gain.value = level;
		source.buffer = buffer;
		source.playbackRate.value = rate;
		source.connect(gain).connect(output);
		playing.add(source);
		source.onended = () => {
			playing.delete(source);
			source.disconnect();
			gain.disconnect();
		};
		if (duration !== undefined) source.start(0, 0, duration);
		else if (loopAt === undefined) source.start();
		else {
			source.loop = true;
			source.start(0, loopAt % buffer.duration);
		}
		return { source, gain };
	}

	function stopSounds() {
		for (const source of playing) source.stop();
		playing.clear();
		loops.clear();
		jets.clear();
		humming.clear();
	}

	function reset() {
		stopSounds();
		lastClock = null;
	}

	return {
		enable: () => ctx.resume(),
		reset,
		update(clock: number, rate: number, eye: number[], thrust: ReplayJetSound[] = []) {
			if (ctx.state !== 'running') return;
			const time = clock % length;
			if (lastClock === null || clock < lastClock || clock - lastClock > 250) {
				stopSounds();
				const after = events.findIndex((event) => event.time > time);
				next = after < 0 ? events.length : after;
			} else if (time < lastClock % length) {
				stopSounds();
				next = 0;
			}
			lastClock = clock;
			for (; next < events.length && events[next].time <= time; next++) {
				const { url, level, point, range, duration } = events[next];
				play(
					url,
					level * (point && range ? attenuation(eye, point, ...range) : 1),
					rate,
					undefined,
					duration
				);
			}

			for (const [flight, { source }] of loops) {
				if (time < flight.time + flight.duration) continue;
				source.stop();
				playing.delete(source);
				loops.delete(flight);
			}
			for (const flight of flights) {
				if (flight.time > time) break;
				const age = time - flight.time;
				if (age >= flight.duration) continue;
				const point = flight.origin.map((v, k) => v + flight.velocity[k] * age);
				const level = 0.16 * attenuation(eye, point, 2, 40);
				const active = loops.get(flight);
				if (active) active.gain.gain.setTargetAtTime(level, ctx.currentTime, 0.04);
				else {
					const loop = play(flightUrl, level, rate, age / 1000);
					if (loop) loops.set(flight, loop);
				}
			}
			for (const [player, { source }] of jets) {
				if (thrust.some((jet) => jet.player === player)) continue;
				source.stop();
				playing.delete(source);
				jets.delete(player);
			}
			for (const hum of hums) {
				const level = hum.level * attenuation(eye, hum.point, ...hum.range);
				const active = humming.get(hum);
				if (active && level <= 0) {
					active.source.stop();
					playing.delete(active.source);
					humming.delete(hum);
				} else if (active) active.gain.gain.setTargetAtTime(level, ctx.currentTime, 0.1);
				else if (level > 0) {
					const loop = play(hum.url, level, 1, 0);
					if (loop) humming.set(hum, loop);
				}
			}
			for (const { player, point, strength } of thrust) {
				const level = 0.35 * strength * attenuation(eye, point, 2, 100);
				const active = jets.get(player);
				if (active) active.gain.gain.setTargetAtTime(level, ctx.currentTime, 0.045);
				else {
					const loop = play(jetUrl, level, rate, clock / 1000);
					if (loop) jets.set(player, loop);
				}
			}
		},
		setVolume(volume: number) {
			output.gain.value = 0.55 * volume;
		},
		dispose() {
			reset();
			void ctx.close().catch(() => {});
		}
	};
}
