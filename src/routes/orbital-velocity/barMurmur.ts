/** How long one end of the recording fades into the other, in seconds. */
const FADE = 4;
const TICK_MS = 100;

export interface Murmur {
	play(): void;
	pause(): void;
	/** From 0 to 1. */
	setVolume(volume: number): void;
	dispose(): void;
}

/** Loops a recording of a room by fading its end into its beginning, starting anywhere in it. */
export function startMurmur(src: string, volume: number): Murmur {
	const players = [new Audio(src), new Audio(src)];
	let current = 0;
	let level = volume;
	let playing = false;
	let started = false;

	const start = (player: HTMLAudioElement) => void player.play().catch(() => {});

	/** How loud a player is where it's at, so that both together stay about as loud as one. */
	const gainOf = ({ currentTime, duration }: HTMLAudioElement) =>
		Math.sqrt(Math.max(0, Math.min(1, currentTime / FADE, (duration - currentTime) / FADE)));

	function tick() {
		const player = players[current];
		if (!player.duration) return;
		if (!started) {
			started = true;
			player.currentTime = Math.random() * (player.duration - FADE * 2);
		}
		if (playing && player.duration - player.currentTime <= FADE) {
			current = 1 - current;
			players[current].currentTime = 0;
			start(players[current]);
		}
		for (const each of players) each.volume = each.duration ? gainOf(each) * level : 0;
	}

	for (const player of players) player.volume = 0;
	const timer = setInterval(tick, TICK_MS);

	return {
		play() {
			playing = true;
			start(players[current]);
		},
		pause() {
			playing = false;
			for (const player of players) player.pause();
		},
		setVolume(volume) {
			level = volume;
		},
		dispose() {
			clearInterval(timer);
			for (const player of players) {
				player.pause();
				player.removeAttribute('src');
				player.load();
			}
		}
	};
}
