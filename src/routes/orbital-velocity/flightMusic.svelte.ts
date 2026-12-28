import { PLAYLISTS } from '$lib/data/orbitalVelocity/flightMusic';

export class FlightMusic {
	playlist = $state(0);
	index = $state(0);
	playing = $state(false);
	waiting = $state(false);
	inBar = $state(false);
	/** Something else is playing over it for now. */
	private hushed = $state(false);
	muted = $state(false);
	shuffled = $state(false);
	repeat = $state<'all' | 'one' | 'off'>('all');
	elapsed = $state(0);
	duration = $state(0);
	problem = $state('');
	private order = PLAYLISTS[0].tracks.map((_, index) => index);
	private player: HTMLAudioElement | null = null;
	private volume = $state(0);

	get tracks() {
		return PLAYLISTS[this.playlist].tracks;
	}

	get track() {
		return this.tracks[this.index];
	}

	get status() {
		if (this.problem) return 'Stopped';
		if (this.inBar) return 'In bar';
		if (!this.playing) return this.player ? 'Paused' : 'Off';
		if (this.hushed) return 'Paused';
		if (this.waiting) return 'Loading';
		return this.muted || !this.volume ? 'Muted' : 'Playing';
	}

	setVolume(percent: number) {
		this.volume = (percent / 100) * 0.5;
		if (this.player) this.player.volume = this.volume;
	}

	mute() {
		this.muted = !this.muted;
		if (this.player) this.player.muted = this.muted;
	}

	/** A visit to the bar suspends playback without changing the pilot's play/pause choice. */
	setBar(inside: boolean) {
		if (this.inBar === inside) return;
		this.inBar = inside;
		if (inside) this.player?.pause();
		else if (this.playing) this.resume();
	}

	/** Holds it for other music, and lets it go on afterwards if the pilot still wants it. */
	hush(on: boolean) {
		if (this.hushed === on) return;
		this.hushed = on;
		if (on) this.player?.pause();
		else if (this.playing) this.resume();
	}

	toggle() {
		this.playing = !this.playing;
		if (this.playing) this.resume();
		else this.player?.pause();
	}

	seek(seconds: number) {
		if (this.player && this.duration) {
			this.player.currentTime = seconds;
			this.elapsed = seconds;
		}
	}

	choosePlaylist(playlist: number) {
		const current = this.track;
		this.playlist = playlist;
		const match = this.tracks.indexOf(current);
		this.index = Math.max(0, match);
		this.arrange();
		if (match >= 0) return;
		const resume = this.playing;
		this.dispose();
		this.problem = '';
		if (resume) this.toggle();
	}

	shuffle() {
		this.shuffled = !this.shuffled;
		this.arrange();
	}

	private arrange() {
		const indices = this.tracks.map((_, index) => index);
		if (!this.shuffled) {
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

	step(by: -1 | 1) {
		const at = this.order.indexOf(this.index);
		this.select(this.order[(at + by + this.order.length) % this.order.length]);
	}

	select(index: number) {
		this.dispose();
		this.index = index;
		this.playing = true;
		this.resume();
	}

	private ended() {
		if (this.repeat === 'one') {
			this.seek(0);
			this.resume();
		} else if (this.repeat === 'off' && this.order.at(-1) === this.index) {
			this.playing = false;
			this.seek(0);
		} else this.step(1);
	}

	private resume() {
		this.problem = '';
		if (this.inBar || this.hushed) return;
		if (!this.player) {
			const audio = new Audio();
			this.player = audio;
			audio.volume = this.volume;
			audio.muted = this.muted;
			audio.onplaying = () => (this.waiting = false);
			audio.onwaiting = () => (this.waiting = true);
			audio.ontimeupdate = () => (this.elapsed = audio.currentTime);
			audio.ondurationchange = () => {
				this.duration = Number.isFinite(audio.duration) ? audio.duration : 0;
			};
			audio.onended = () => this.ended();
			audio.onerror = () => {
				this.dispose();
				this.problem = 'Couldn’t load this track. Try again or pick another.';
			};
			audio.src = this.track.src;
		}
		const player = this.player;
		this.waiting = true;
		player.play().catch((error: DOMException) => {
			if (player !== this.player || this.inBar || !this.playing || error.name === 'AbortError')
				return;
			this.playing = this.waiting = false;
			this.problem = 'Playback stopped. Press Play to try again.';
		});
	}

	dispose() {
		this.playing = this.waiting = false;
		this.elapsed = this.duration = 0;
		const audio = this.player;
		if (!audio) return;
		this.player = null;
		audio.onplaying = audio.onwaiting = audio.ontimeupdate = audio.ondurationchange = null;
		audio.onended = audio.onerror = null;
		audio.pause();
		audio.removeAttribute('src');
		audio.load();
	}
}
