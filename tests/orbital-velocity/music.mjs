import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { data, logic, page, render } from './game.mjs';

const { FlightMusic } = await page('flightMusic.svelte.ts');
const { default: MusicPlayer } = await page('MusicPlayer.svelte');
const { FLIGHT_MUSIC, STATIONS } = await data('flightMusic');
const { findSystem } = await data('systems/index');
const { readOptions, DEFAULT_OPTIONS } = await data('options');
const { BAR_LOOKS } = await data('barRooms');
const { RADIO_SCENES } = await data('radioScenes');
const { onAirAt } = await logic('onAir');

function setup(t) {
	t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
	const original = globalThis.Audio;
	const players = [];
	globalThis.Audio = class {
		currentTime = 0;
		duration = 120;
		paused = true;
		volume = 1;
		constructor() {
			players.push(this);
		}
		async play() {
			this.paused = false;
			this.ondurationchange();
			this.onplaying();
		}
		pause() {
			this.paused = true;
		}
		removeAttribute(key) {
			delete this[key];
		}
		load() {}
	};
	const music = new FlightMusic();
	music.setVolume(40);
	t.after(() => {
		music.dispose();
		if (original) globalThis.Audio = original;
		else delete globalThis.Audio;
	});
	/** Waits for one track to have faded out and the next one in. */
	const settle = () => t.mock.timers.tick(300);
	return { music, players, settle };
}

test('the radio credits the recordings and loads nothing before play', (t) => {
	const { music, players } = setup(t);
	const { body } = render(MusicPlayer, {
		props: { music, volume: 40, onvolume() {}, ontune() {}, onclose() {} }
	});
	for (const track of FLIGHT_MUSIC) {
		assert.ok(body.includes(track.title));
		assert.ok(body.includes(track.artist));
	}
	const on = (station) => STATIONS.find(({ name }) => name === station).tracks;
	assert.deepEqual(
		['Broadside', 'Orb Rebel Radio', 'Slow-Fi'].map((name) => on(name).length),
		[10, 22, 18]
	);
	assert.equal(on('Orb Rebel Radio')[0].title, 'Corneria');
	assert.equal(FLIGHT_MUSIC.length, 131);
	for (const song of FLIGHT_MUSIC) {
		assert.ok(song.src.startsWith('/audio/'));
		assert.ok(existsSync(new URL(`../../static${song.src}`, import.meta.url)), song.src);
	}
	music.tune(STATIONS.findIndex(({ name }) => name === 'Broadside'));
	const local = render(MusicPlayer, {
		props: { music, volume: 40, onvolume() {}, ontune() {}, onclose() {} }
	}).body;
	assert.doesNotMatch(local, /Wikimedia Commons|CC0 1\.0/);
	music.tune(STATIONS.findIndex(({ name }) => name === 'Earth Sounds'));
	const commons = render(MusicPlayer, {
		props: { music, volume: 40, onvolume() {}, ontune() {}, onclose() {} }
	}).body;
	assert.ok(commons.includes(music.track.href));
	assert.ok(commons.includes(music.track.license.href));
	music.tune(STATIONS.findIndex(({ name }) => name === 'Slow-Fi'));
	const credit = render(MusicPlayer, {
		props: { music, volume: 40, onvolume() {}, ontune() {}, onclose() {} }
	}).body;
	assert.match(credit, /Ursa Minor[\s\S]*Bandcamp[\s\S]*CC BY 4\.0/);
	const macleod = FLIGHT_MUSIC.filter(({ source }) => source === 'incompetech.com');
	assert.equal(macleod.length, 54);
	assert.equal(new Set(macleod.map(({ href }) => href)).size, 54);
	for (const song of macleod) {
		assert.match(song.artist, /Kevin MacLeod$/);
		assert.equal(song.license.href, 'https://creativecommons.org/licenses/by/4.0/');
	}
	assert.equal(players.length, 0);
	assert.equal(readOptions({ music: 5 }).flightMusic, DEFAULT_OPTIONS.flightMusic);
	assert.equal(readOptions({ flightMusic: 75, music: 5 }).flightMusic, 75);
});

test('the seek bar and playback controls stay together ahead of the stations', (t) => {
	const { music } = setup(t);
	music.toggle();
	music.seek(42);
	const { body } = render(MusicPlayer, {
		props: { music, volume: 40, onvolume() {}, ontune() {}, onclose() {} }
	});
	const labels = Array.from(body.matchAll(/aria-label="([^"]+)"/g), (match) => match[1]);
	assert.deepEqual(labels.slice(labels.indexOf('Playback'), labels.indexOf('Stations')), [
		'Playback',
		'Seek',
		'Previous track',
		'Pause',
		'Next track',
		'Shuffle',
		'Repeat: all tracks',
		'Mute',
		'Radio volume',
		'What the radio plays'
	]);
	const repeats = ['one', 'off'].map((repeat) => {
		music.repeat = repeat;
		return render(MusicPlayer, {
			props: { music, volume: 40, onvolume() {}, ontune() {}, onclose() {} }
		}).body.match(/title="(Repeat[^"]+)"/)[1];
	});
	assert.deepEqual(repeats, ['Repeat: this track', 'Repeat: off']);
	assert.ok(body.includes('aria-valuetext="0:42 of 2:00"'));
	const playback = body.indexOf('aria-label="Playback"');
	assert.ok(body.indexOf(STATIONS[0].about) < body.indexOf('aria-live="polite"'));
	assert.ok(body.indexOf('aria-live="polite"') < playback);
	const icons = body.slice(body.indexOf('aria-label="Stations"'));
	for (const { name, dial, about } of STATIONS) {
		assert.ok(icons.includes(`title="${name}"`));
		assert.ok(icons.includes(`>${dial}</span>`));
		assert.equal(body.includes(about), name === 'Scan');
	}
});

test('changing stations keeps shared tracks and limits shuffle to the chosen music', (t) => {
	const { music, players, settle } = setup(t);
	music.tune(STATIONS.findIndex(({ name }) => name === 'Broadside'));
	assert.equal(players.length, 0);
	music.toggle();
	music.seek(12);
	music.tune(0);
	assert.equal(players.length, 1);
	assert.equal(music.elapsed, 12);
	music.shuffle();
	music.tune(STATIONS.findIndex(({ name }) => name === 'Nostalginator'));
	settle();
	assert.ok(players[0].paused);
	const list = music.tracks;
	const heard = new Set();
	for (let i = 0; i < list.length; i++) {
		heard.add(music.track);
		music.step(1);
	}
	assert.deepEqual(heard, new Set(list));
});

test('every station but Scan broadcasts from a relay of its own that pilots can visit', () => {
	const [scan, ...stations] = STATIONS;
	assert.equal(scan.home, undefined);
	assert.equal(new Set(stations.map(({ home }) => home.port)).size, stations.length);
	for (const { name, dial, from, home } of stations) {
		const port = findSystem(home.system).objects.find(({ id }) => id === home.port);
		assert.equal(port.stationClass, 'relay');
		assert.ok(port.landable, port.name);
		assert.ok(from.startsWith(`${port.name}, `), from);
		assert.ok(port.description.includes(`${name}, ${dial}`), port.description);
	}
});

test('every track is on one station besides Scan, and each station has a story', () => {
	const [scan, ...stations] = STATIONS;
	assert.deepEqual(scan.tracks, FLIGHT_MUSIC);
	assert.deepEqual(
		stations.flatMap(({ tracks }) => tracks),
		FLIGHT_MUSIC
	);
	assert.equal(new Set(FLIGHT_MUSIC).size, FLIGHT_MUSIC.length);
	assert.equal(new Set(STATIONS.map(({ dial }) => dial)).size, STATIONS.length);
	for (const { id, name, from, about, icon } of STATIONS) {
		assert.ok(name && from && about && icon);
		assert.ok(RADIO_SCENES[id]);
	}
	for (const { station } of Object.values(BAR_LOOKS))
		assert.ok(STATIONS.some(({ id }) => id === station));
});

const LISTED = ({ length }) => length.split(':').reduce((sum, part) => sum * 60 + Number(part), 0);

test('a station has the same on for everyone, one track after the other', () => {
	for (const station of STATIONS) {
		const { tracks } = station;
		let at = Date.UTC(2027, 0, 1);
		at += onAirAt(station, at).left;
		for (let i = 0; i < tracks.length * 2; i++) {
			const { index, elapsed, left } = onAirAt(station, at);
			assert.deepEqual([elapsed, left], [0, LISTED(tracks[index]) * 1000]);
			const half = onAirAt(station, at + left / 2);
			assert.deepEqual([half.index, half.elapsed], [index, left / 2000]);
			assert.equal(onAirAt(station, at + left - 1).index, index);
			at += left;
		}
		const { order } = onAirAt(station, at);
		assert.equal(new Set(order).size, tracks.length);
	}
});

test('the radio joins what’s on, after a pause too, and goes on to what’s next', (t) => {
	const { music, players, settle } = setup(t);
	music.recall('nostalginator');
	t.mock.timers.tick(1_000_000);
	const onAir = () => onAirAt(music.station, Date.now());
	const joined = () => {
		const { index, elapsed } = onAir();
		assert.equal(music.index, index);
		assert.equal(players.at(-1).currentTime, elapsed);
	};
	music.toggle();
	joined();
	music.toggle();
	settle();
	t.mock.timers.tick(400_000);
	music.toggle();
	joined();
	const last = music.index;
	t.mock.timers.tick(onAir().left - 500);
	players.at(-1).onended();
	assert.equal(music.index, (last + 1) % music.tracks.length);
	assert.equal(players.at(-1).currentTime, 0);
	assert.ok(music.live);
});

test('a bar puts its station on live, and the pilot’s own comes back live afterwards', (t) => {
	const { music, players, settle } = setup(t);
	music.recall('nostalginator');
	music.toggle();
	music.mute();
	settle();
	t.mock.timers.tick(500_000);
	music.setBar('slow-fi');
	settle();
	assert.ok(players[0].paused);
	assert.deepEqual([music.station.name, music.status], ['Slow-Fi', 'Playing']);
	assert.equal(music.index, onAirAt(music.station, Date.now()).index);
	music.setBar('night-shift');
	assert.equal(music.station.name, 'Night Shift');
	t.mock.timers.tick(500_000);
	music.setBar(null);
	assert.equal(music.station.name, 'Nostalginator');
	assert.equal(music.index, onAirAt(music.station, Date.now()).index);
	assert.deepEqual([music.playing, music.muted], [true, true]);
});

test('a radio that was off is off again outside', (t) => {
	const { music, players, settle } = setup(t);
	music.setBar('slow-fi');
	assert.equal(music.status, 'Playing');
	music.setBar(null);
	settle();
	assert.ok(players.at(-1).paused);
	assert.deepEqual([music.station.name, music.status], ['Scan', 'Off']);
});

test('once the pilot picks something, bars leave it alone until the radio is live again', (t) => {
	const picks = [
		(music) => music.tune(STATIONS.findIndex(({ name }) => name === 'Broadside')),
		(music) => music.select(2),
		(music) => music.step(1),
		(music) => music.seek(42),
		(music) => music.shuffle(),
		(music) => music.setRepeat('one'),
		(music) => music.setLive(false)
	];
	const { music, players } = setup(t);
	for (const pick of picks) {
		music.setBar('slow-fi');
		pick(music);
		assert.equal(music.live, false);
		const { station, track } = music;
		const { length } = players;
		for (const bar of [null, 'night-shift', null]) music.setBar(bar);
		assert.deepEqual([music.station, music.track, music.playing], [station, track, true]);
		assert.equal(players.length, length);
		music.setBar('night-shift');
		music.setLive(true);
		assert.equal(music.station.name, 'Night Shift');
		assert.deepEqual([music.shuffled, music.repeat], [false, 'all']);
		assert.equal(music.index, onAirAt(music.station, Date.now()).index);
		music.setBar(null);
		assert.equal(music.station, station);
	}
});

test('other music holds the track, which goes on afterwards only if it was playing', (t) => {
	const { music, players, settle } = setup(t);
	music.toggle();
	music.seek(42);
	settle();
	music.hush(true);
	settle();
	assert.deepEqual([players[0].paused, music.status], [true, 'Paused']);
	music.hush(false);
	assert.deepEqual([players[0].paused, players[0].currentTime], [false, 42]);
	music.toggle();
	music.hush(true);
	music.hush(false);
	settle();
	assert.ok(players[0].paused);
});

test('shuffle visits each track once, previous goes back and repeat respects the end', (t) => {
	const { music, players } = setup(t);
	music.tune(STATIONS.findIndex(({ name }) => name === 'Nostalginator'));
	const first = music.index;
	music.toggle();
	music.shuffle();
	const heard = new Set([music.index]);
	for (let i = 1; i < music.tracks.length; i++) {
		players.at(-1).onended();
		heard.add(music.index);
	}
	assert.equal(heard.size, music.tracks.length);
	const last = music.index;
	music.step(-1);
	music.step(1);
	assert.equal(music.index, last);
	music.repeat = 'one';
	music.seek(90);
	players.at(-1).onended();
	assert.equal(music.elapsed, 0);
	assert.equal(music.index, last);
	music.repeat = 'off';
	players.at(-1).onended();
	assert.equal(music.playing, false);
	music.repeat = 'all';
	music.toggle();
	players.at(-1).onended();
	assert.equal(music.index, first);
});

test('the saved station comes back, and Scan plays in any order', (t) => {
	const { music, players } = setup(t);
	assert.equal(readOptions({ station: 'broadside' }).station, 'broadside');
	assert.equal(readOptions({ station: 'attic' }).station, 'scan');
	music.recall('broadside');
	assert.deepEqual([music.station.name, music.status], ['Broadside', 'Off']);
	assert.equal(music.random, false);
	assert.equal(players.length, 0);
	music.setBar('slow-fi');
	music.recall('nostalginator');
	assert.equal(music.station.name, 'Slow-Fi');
	assert.equal(players.length, 1);
	music.setBar(null);
	assert.equal(music.station.name, 'Broadside');
	music.recall('scan');
	assert.deepEqual([music.random, music.shuffled], [true, false]);
	const heard = new Set();
	for (let i = 0; i < music.tracks.length; i++) {
		heard.add(music.track);
		music.step(1);
	}
	assert.equal(heard.size, music.tracks.length);
});

test('a broken stream is off the air, without retrying, and another track can play', (t) => {
	const { music, players } = setup(t);
	music.toggle();
	players[0].onerror();
	assert.equal(music.status, 'Off the air');
	assert.match(music.problem, /^This one is off the air/);
	assert.equal(music.playing, false);
	assert.equal(players.length, 1);
	music.step(1);
	assert.equal(music.status, 'Playing');
	assert.equal(players[0].onended, null);
	music.dispose();
	assert.ok(players[1].paused);
	assert.equal(players[1].src, undefined);
});

test('a station that is off the air says so, and Play or another station tries again', (t) => {
	const { music, players } = setup(t);
	music.tune(STATIONS.findIndex(({ name }) => name === 'Earth Sounds'));
	music.toggle();
	players[0].onerror();
	assert.match(music.problem, /^Earth Sounds is off the air right now/);
	const { body } = render(MusicPlayer, {
		props: { music, volume: 40, onvolume() {}, ontune() {}, onclose() {} }
	});
	assert.match(body, /role="alert"[^>]*>\s*Earth Sounds is off the air/);
	music.toggle();
	assert.deepEqual([music.status, music.problem, players.length], ['Playing', '', 2]);
	players[1].onerror();
	music.tune(STATIONS.findIndex(({ name }) => name === 'Broadside'));
	assert.deepEqual([music.status, music.problem, players.length], ['Playing', '', 3]);
});

test('a track that never starts is off the air after 20 seconds, unless it was stopped', async (t) => {
	const { music } = setup(t);
	const { play } = Audio.prototype;
	Audio.prototype.play = async () => {};
	music.toggle();
	t.mock.timers.tick(19_000);
	assert.equal(music.status, 'Loading');
	t.mock.timers.tick(1_000);
	assert.equal(music.status, 'Off the air');
	for (const stop of [() => music.toggle(), () => music.hush(true), () => music.dispose()]) {
		music.hush(false);
		music.toggle();
		stop();
		t.mock.timers.tick(30_000);
		assert.equal(music.offAir, false);
		music.dispose();
	}
	music.hush(false);
	Audio.prototype.play = play;
	music.toggle();
	t.mock.timers.tick(30_000);
	assert.equal(music.status, 'Playing');
});

test('playback that the browser refuses is stopped, not off the air', async (t) => {
	const { music } = setup(t);
	Audio.prototype.play = () => Promise.reject(new DOMException('No', 'NotAllowedError'));
	music.toggle();
	await new Promise(setImmediate);
	assert.equal(music.status, 'Stopped');
	assert.match(music.problem, /^Playback stopped/);
});

test('tracks fade in and out, and quick changes leave one player playing', (t) => {
	const { music, players, settle } = setup(t);
	music.toggle();
	assert.equal(players[0].volume, 0);
	t.mock.timers.tick(100);
	assert.ok(players[0].volume > 0 && players[0].volume < 0.2);
	settle();
	assert.equal(players[0].volume, 0.2);
	music.step(1);
	assert.deepEqual([players[0].paused, players[1].volume], [false, 0]);
	t.mock.timers.tick(80);
	assert.ok(players[0].volume > 0 && players[0].volume < 0.2);
	music.setVolume(80);
	settle();
	assert.deepEqual([players[0].paused, players[0].src], [true, undefined]);
	assert.equal(players[1].volume, 0.4);
	for (let i = 0; i < 6; i++) {
		music.step(1);
		t.mock.timers.tick(60);
		assert.ok(players.filter(({ paused }) => !paused).length <= 2);
	}
	settle();
	assert.deepEqual(
		players.filter(({ paused }) => !paused),
		[players.at(-1)]
	);
	music.toggle();
	assert.equal(players.at(-1).paused, false);
	settle();
	assert.ok(players.at(-1).paused && players.at(-1).src);
	music.toggle();
	settle();
	assert.deepEqual([players.at(-1).paused, players.at(-1).volume], [false, 0.4]);
	music.step(1);
	music.dispose();
	assert.ok(players.every(({ paused }) => paused));
});

test('a new station starts at a random song with shuffle on, and at the first without', (t) => {
	t.mock.method(Math, 'random', () => 0.5);
	const { music } = setup(t);
	const tune = (station) => music.tune(STATIONS.findIndex(({ name }) => name === station));
	tune('Nostalginator');
	assert.equal(music.index, 0);
	tune('Night Shift');
	assert.equal(music.index, 0);
	music.shuffle();
	tune('Nostalginator');
	assert.equal(music.index, Math.floor(music.tracks.length / 2));
});
