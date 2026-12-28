import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { data, page, render } from './game.mjs';

const { FlightMusic } = await page('flightMusic.svelte.ts');
const { default: MusicPlayer } = await page('MusicPlayer.svelte');
const { FLIGHT_MUSIC, PLAYLISTS } = await data('flightMusic');
const { readOptions, DEFAULT_OPTIONS } = await data('options');

function setup(t) {
	const original = globalThis.Audio;
	const players = [];
	globalThis.Audio = class {
		currentTime = 0;
		duration = 120;
		paused = true;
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
	return { music, players };
}

test('the flight playlist credits the recordings and loads nothing before play', (t) => {
	const { music, players } = setup(t);
	const { body } = render(MusicPlayer, {
		props: { music, volume: 40, onvolume() {}, onclose() {} }
	});
	for (const track of FLIGHT_MUSIC) {
		assert.ok(body.includes(track.title));
		assert.ok(body.includes(track.artist));
	}
	const webamp = PLAYLISTS.find((list) => list.name === 'Webamp').tracks;
	assert.equal(webamp[0].title, 'Corneria');
	assert.deepEqual(FLIGHT_MUSIC.slice(0, webamp.length), webamp);
	const bar = PLAYLISTS.find((list) => list.name === 'Bar').tracks;
	assert.equal(bar.length, 8);
	for (const song of [...webamp, ...bar]) {
		assert.ok(song.src.startsWith('/audio/'));
		assert.ok(existsSync(new URL(`../../static${song.src}`, import.meta.url)), song.src);
	}
	assert.doesNotMatch(body, /Wikimedia Commons|CC0 1\.0/);
	music.choosePlaylist(PLAYLISTS.findIndex((list) => list.name === 'Electronic'));
	const commons = render(MusicPlayer, {
		props: { music, volume: 40, onvolume() {}, onclose() {} }
	}).body;
	assert.ok(commons.includes(music.track.href));
	assert.ok(commons.includes(music.track.license.href));
	music.choosePlaylist(PLAYLISTS.findIndex((list) => list.name === 'Bar'));
	const credit = render(MusicPlayer, {
		props: { music, volume: 40, onvolume() {}, onclose() {} }
	}).body;
	assert.match(credit, /Ursa Minor[\s\S]*Bandcamp[\s\S]*CC BY 4\.0/);
	assert.equal(players.length, 0);
	assert.equal(readOptions({ music: 5 }).flightMusic, DEFAULT_OPTIONS.flightMusic);
	assert.equal(readOptions({ flightMusic: 75, music: 5 }).flightMusic, 75);
});

test('the seek bar and playback controls stay together ahead of the playlist', (t) => {
	const { music } = setup(t);
	music.toggle();
	music.seek(42);
	const { body } = render(MusicPlayer, {
		props: { music, volume: 40, onvolume() {}, onclose() {} }
	});
	const labels = Array.from(body.matchAll(/aria-label="([^"]+)"/g), (match) => match[1]);
	assert.deepEqual(labels.slice(labels.indexOf('Playback'), labels.indexOf('Playlist')), [
		'Playback',
		'Seek',
		'Previous track',
		'Pause',
		'Next track',
		'Mute',
		'Flight music volume'
	]);
	assert.ok(body.includes('aria-valuetext="0:42 of 2:00"'));
});

test('changing playlists keeps shared tracks and limits shuffle to the chosen music', (t) => {
	const { music, players } = setup(t);
	music.choosePlaylist(PLAYLISTS.findIndex((list) => list.name === 'Webamp'));
	assert.equal(players.length, 0);
	music.toggle();
	music.seek(12);
	music.choosePlaylist(0);
	assert.equal(players.length, 1);
	assert.equal(music.elapsed, 12);
	music.shuffle();
	music.choosePlaylist(PLAYLISTS.findIndex((list) => list.name === 'Chiptune'));
	assert.ok(players[0].paused);
	const list = music.tracks;
	const heard = new Set();
	for (let i = 0; i < list.length; i++) {
		heard.add(music.track);
		music.step(1);
	}
	assert.deepEqual(heard, new Set(list));
});

test('bar visits suspend the same track and respect a manual pause', (t) => {
	const { music, players } = setup(t);
	music.toggle();
	const [track] = players;
	music.seek(42);
	music.setBar(true);
	assert.ok(track.paused);
	music.setVolume(60);
	music.mute();
	music.setBar(false);
	assert.equal(players.length, 1);
	assert.equal(track.paused, false);
	assert.equal(track.currentTime, 42);
	assert.ok(track.muted);
	assert.equal(track.volume, 0.3);
	music.toggle();
	music.setBar(true);
	music.setBar(false);
	assert.ok(track.paused);
	music.setBar(true);
	music.step(1);
	assert.equal(players.length, 1);
	music.setBar(false);
	assert.equal(players[1].src, FLIGHT_MUSIC[1].src);
	assert.ok(players[1].muted);
});

test('other music holds the track, which goes on afterwards only if it was playing', (t) => {
	const { music, players } = setup(t);
	music.toggle();
	music.seek(42);
	music.hush(true);
	assert.deepEqual([players[0].paused, music.status], [true, 'Paused']);
	music.hush(false);
	assert.deepEqual([players[0].paused, players[0].currentTime], [false, 42]);
	music.toggle();
	music.hush(true);
	music.hush(false);
	assert.ok(players[0].paused);
});

test('shuffle visits each track once, previous goes back and repeat respects the end', (t) => {
	const { music, players } = setup(t);
	music.toggle();
	music.shuffle();
	const heard = new Set([music.index]);
	for (let i = 1; i < FLIGHT_MUSIC.length; i++) {
		players.at(-1).onended();
		heard.add(music.index);
	}
	assert.equal(heard.size, FLIGHT_MUSIC.length);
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
	assert.equal(music.index, 0);
});

test('a broken stream stops without retrying and another track can play', (t) => {
	const { music, players } = setup(t);
	music.toggle();
	players[0].onerror();
	assert.ok(music.problem);
	assert.equal(music.playing, false);
	assert.equal(players.length, 1);
	music.step(1);
	assert.equal(music.status, 'Playing');
	assert.equal(players[0].onended, null);
	music.dispose();
	assert.ok(players[1].paused);
	assert.equal(players[1].src, undefined);
});
