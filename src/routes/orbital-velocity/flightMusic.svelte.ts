import { SCAN, STATIONS } from '$lib/data/orbitalVelocity/flightMusic';
import { onAirAt } from '$lib/orbitalVelocity/onAir';

/** What the pilot had on, to come back to later. */
type Listening = Pick<FlightMusic, 'tuned' | 'playing' | 'muted'>;

/** How long a track has to start before the station counts as off the air, in ms. */
const PATIENCE = 20_000;
/** How long a track takes to come up and to go, in ms, so that neither is a pop. */
const FADE = { up: 200, down: 150 };
/** How far off the live time is still fine, in seconds. */
const CLOSE = 1;

/** Moves how loud a player is to a level that may change meanwhile. Returns what stops it. */
function fade(audio: HTMLAudioElement, to: () => number, ms: number, done: () => void) {
	const from = audio.volume;
	const start = Date.now();
	let timer: ReturnType<typeof setTimeout>;
	const move = () => {
		const part = Math.min(1, Math.max(0, (Date.now() - start) / ms));
		audio.volume = from + (to() - from) * part;
		if (part < 1) timer = setTimeout(move, 20);
		else done();
	};
	timer = setTimeout(move, 20);
	return () => clearTimeout(timer);
}

function drop(audio: HTMLAudioElement) {
	audio.pause();
	audio.removeAttribute('src');
	audio.load();
}

export class FlightMusic {
	/** Which of the stations it's tuned to. */
	tuned = $state(0);
	/**
	 * Plays what's on the station at this moment, the same for everyone, and bars put their own on.
	 * Otherwise it only plays what the pilot picks. Each session starts with this on.
	 */
	live = $state(true);
	index = $state(0);
	playing = $state(false);
	waiting = $state(false);
	/** The station of the bar the pilot is in, by its ID. */
	private bar = $state<string | null>(null);
	/** Something else is playing over it for now. */
	private hushed = $state(false);
	muted = $state(false);
	shuffled = $state(false);
	repeat = $state<'all' | 'one' | 'off'>('all');
	elapsed = $state(0);
	duration = $state(0);
	problem = $state('');
	/** The track couldn't be loaded, so there's nothing on until the pilot tries again. */
	offAir = $state(false);
	order: number[] = [];
	private player: HTMLAudioElement | null = null;
	private started = false;
	/** The player is silent until it's heard to start. */
	private quiet = false;
	private stopFade: (() => void) | null = null;
	/** Stops the last track at once, while it's still fading out. */
	private cutLast: (() => void) | null = null;
	private giveUp: ReturnType<typeof setTimeout> | undefined;
	private volume = $state(0);
	/** What the pilot had on before they walked into the bar. */
	private own: Listening | null = null;

	constructor() {
		this.rest();
	}

	get inBar() {
		return !!this.bar;
	}

	get station() {
		return STATIONS[this.tuned];
	}

	get tracks() {
		return this.station.tracks;
	}

	get track() {
		return this.tracks[this.index];
	}

	/** Whether the tracks come in any order, which they always do on Scan. */
	get random() {
		return this.shuffled || this.tuned === SCAN;
	}

	get status() {
		if (this.offAir) return 'Off the air';
		if (this.problem) return 'Stopped';
		if (!this.playing) return this.player || this.elapsed ? 'Paused' : 'Off';
		if (this.hushed) return 'Paused';
		if (this.waiting) return 'Loading';
		return this.muted || !this.volume ? 'Muted' : 'Playing';
	}

	setVolume(percent: number) {
		this.volume = (percent / 100) * 0.5;
		if (this.player && !this.quiet && !this.stopFade) this.player.volume = this.volume;
	}

	mute() {
		this.muted = !this.muted;
		if (this.player) this.player.muted = this.muted;
	}

	/**
	 * A bar puts its own station on, by its ID, unless the pilot picks the music. With null they've
	 * left, and the station they had on comes back.
	 */
	setBar(id: string | null) {
		if (this.bar === id) return;
		this.bar = id;
		if (!this.live) return;
		if (id) this.playBar(id);
		else if (this.own) {
			const { tuned, playing, muted } = this.own;
			this.own = null;
			this.tuned = tuned;
			this.muted = muted;
			if (playing) this.join();
			else this.rest();
		}
	}

	private playBar(id: string) {
		const { tuned, playing, muted } = this;
		this.own ??= { tuned, playing, muted };
		this.tuned = STATIONS.findIndex((one) => one.id === id);
		this.muted = false;
		this.join();
	}

	setLive(on: boolean) {
		if (this.live === on) return;
		this.live = on;
		if (!on) {
			this.own = null;
			return;
		}
		this.shuffled = false;
		this.repeat = 'all';
		if (this.bar) this.playBar(this.bar);
		else if (this.playing) this.join();
		else this.rest();
	}

	/** Puts on what the station has on right now, or what comes next once a track is over. */
	private join(over = false) {
		const now = Date.now();
		let spot = onAirAt(this.station, now);
		if (over && spot.index === this.index) spot = onAirAt(this.station, now + spot.left);
		this.letGo();
		this.index = spot.index;
		this.order = spot.order;
		this.elapsed = over && spot.elapsed < CLOSE ? 0 : spot.elapsed;
		this.playing = true;
		this.resume();
	}

	/** Stops, showing what the station has on. */
	private rest() {
		this.letGo();
		this.clear();
		const { index, order } = onAirAt(this.station, Date.now());
		this.index = index;
		this.order = order;
	}

	/** Makes up for the time a track took to load. */
	private catchUp(audio: HTMLAudioElement) {
		const { index, elapsed } = onAirAt(this.station, Date.now());
		if (this.live && index === this.index && elapsed - audio.currentTime > CLOSE)
			audio.currentTime = elapsed;
	}

	/** Holds it for other music, and lets it go on afterwards if the pilot still wants it. */
	hush(on: boolean) {
		if (this.hushed === on) return;
		this.hushed = on;
		if (on) this.pause();
		else if (this.playing) this.play();
	}

	toggle() {
		this.playing = !this.playing;
		if (this.playing) this.play();
		else this.pause();
	}

	private play() {
		if (this.live) this.join();
		else this.resume();
	}

	private pause() {
		clearTimeout(this.giveUp);
		const { player } = this;
		if (!player) return;
		if (this.quiet || player.paused) player.pause();
		else
			this.fadeTo(
				() => 0,
				FADE.down,
				() => player.pause()
			);
	}

	private fadeTo(level: () => number, ms: number, done = () => {}) {
		this.stopFade?.();
		this.stopFade = fade(this.player!, level, ms, () => {
			this.stopFade = null;
			done();
		});
	}

	private rise() {
		this.quiet = false;
		this.fadeTo(() => this.volume, FADE.up);
	}

	private clear() {
		this.problem = '';
		this.offAir = false;
	}

	private lose() {
		this.letGo();
		this.offAir = true;
		this.problem =
			this.tuned === SCAN
				? 'This one is off the air right now. Press Play to try again, or go on to the next.'
				: `${this.station.name} is off the air right now. Press Play to try again, or pick another station.`;
	}

	seek(seconds: number) {
		if (!this.player || !this.duration) return;
		this.setLive(false);
		this.player.currentTime = seconds;
		this.elapsed = seconds;
	}

	/** Puts on the station the pilot had on last time. */
	recall(id: string) {
		const station = STATIONS.findIndex((one) => one.id === id);
		if (!this.live || this.inBar || station < 0 || station === this.tuned) return;
		this.tuned = station;
		if (this.playing) this.join();
		else this.rest();
	}

	tune(station: number) {
		this.setLive(false);
		const current = this.track;
		this.tuned = station;
		const match = this.tracks.indexOf(current);
		const start = this.random ? Math.floor(Math.random() * this.tracks.length) : 0;
		this.index = match < 0 ? start : match;
		this.arrange();
		if (match >= 0 && !this.offAir) return;
		const resume = this.playing || this.offAir;
		this.letGo();
		this.clear();
		if (resume) this.toggle();
	}

	shuffle() {
		this.setLive(false);
		this.shuffled = !this.shuffled;
		this.arrange();
	}

	private arrange() {
		const indices = this.tracks.map((_, index) => index);
		if (!this.random) {
			this.order = indices;
			return;
		}
		const rest = indices.filter((i) => i !== this.index);
		for (let i = rest.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[rest[i], rest[j]] = [rest[j], rest[i]];
		}
		this.order = [this.index, ...rest];
	}

	setRepeat(repeat: FlightMusic['repeat']) {
		this.setLive(false);
		this.repeat = repeat;
	}

	step(by: -1 | 1) {
		const at = this.order.indexOf(this.index);
		this.select(this.order[(at + by + this.order.length) % this.order.length]);
	}

	select(index: number) {
		this.setLive(false);
		this.letGo();
		this.index = index;
		this.playing = true;
		this.resume();
	}

	private ended() {
		if (this.live) this.join(true);
		else if (this.repeat === 'one') {
			this.seek(0);
			this.resume();
		} else if (this.repeat === 'off' && this.order.at(-1) === this.index) {
			this.playing = false;
			this.seek(0);
		} else this.step(1);
	}

	private resume() {
		this.clear();
		if (this.hushed) return;
		if (!this.player) {
			const audio = new Audio();
			this.player = audio;
			audio.muted = this.muted;
			audio.onplaying = () => {
				clearTimeout(this.giveUp);
				if (!this.started) this.catchUp(audio);
				this.started = true;
				this.waiting = false;
				if (this.quiet) this.rise();
			};
			audio.onwaiting = () => (this.waiting = true);
			audio.ontimeupdate = () => (this.elapsed = audio.currentTime);
			audio.ondurationchange = () => {
				this.duration = Number.isFinite(audio.duration) ? audio.duration : 0;
			};
			audio.onended = () => this.ended();
			audio.onerror = () => this.lose();
			audio.src = this.track.src;
			audio.currentTime = this.elapsed;
		}
		const player = this.player;
		if (player.paused) {
			this.stopFade?.();
			this.stopFade = null;
			this.quiet = true;
			player.volume = 0;
		} else if (!this.quiet) this.rise();
		this.waiting = true;
		clearTimeout(this.giveUp);
		if (!this.started) this.giveUp = setTimeout(() => this.lose(), PATIENCE);
		player.play().catch((error: DOMException) => {
			if (player !== this.player || !this.playing || error.name === 'AbortError') return;
			clearTimeout(this.giveUp);
			this.playing = this.waiting = false;
			this.problem = 'Playback stopped. Press Play to try again.';
		});
	}

	/** Stops everything right away, as on leaving the game. */
	dispose() {
		this.letGo();
		this.cutLast?.();
	}

	/** Lets go of the track, which fades out by itself while something else may start. */
	private letGo() {
		clearTimeout(this.giveUp);
		this.stopFade?.();
		this.stopFade = null;
		this.playing = this.waiting = this.started = this.quiet = false;
		this.elapsed = this.duration = 0;
		const audio = this.player;
		if (!audio) return;
		this.player = null;
		audio.onplaying = audio.onwaiting = audio.ontimeupdate = audio.ondurationchange = null;
		audio.onended = audio.onerror = null;
		this.cutLast?.();
		if (audio.paused || !audio.volume) return drop(audio);
		const finish = () => {
			this.cutLast = null;
			drop(audio);
		};
		const stop = fade(audio, () => 0, FADE.down, finish);
		this.cutLast = () => {
			stop();
			finish();
		};
	}
}
