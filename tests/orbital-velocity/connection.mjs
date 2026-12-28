import assert from 'node:assert/strict';
import { once } from 'node:events';
import http from 'node:http';
import { describe, test } from 'node:test';
import { WebSocket } from 'ws';
import { close, page, server } from './game.mjs';

const { OutOfTouch } = await page('outOfTouch.ts');
const { ConnectionMeter, METER_TICK_MS, TrafficMeter } = await page(
	'../../lib/client/connectionMeter.ts'
);

/**
 * Measures for a while and gives back every report. `trip` is how long the round trip that starts at
 * a time takes, and the page can't do anything during `frozen`. It hears answers a little after that.
 */
function measure({ seconds, trip, frozen = () => false }) {
	const reports = [];
	let now = 0;
	let answerAt = Infinity;
	let thawedAt = 0;
	const meter = new ConnectionMeter(
		0,
		() => (answerAt = now + trip(now)),
		(report) => reports.push({ at: now, ...report })
	);
	for (now = 1; now <= seconds * 1000; now++) {
		if (frozen(now)) {
			thawedAt = now + 10;
			continue;
		}
		if (now % METER_TICK_MS === 0 || frozen(now - 1) || now === thawedAt - 5) meter.tick(now);
		if (now >= answerAt && now >= thawedAt) {
			answerAt = Infinity;
			meter.answered(now);
		}
	}
	return reports;
}
const highest = (reports) => Math.max(...reports.map(({ latency }) => latency));

describe('The latency next to FPS', () => {
	test('is the round trip while the connection is steady', () => {
		for (const trip of [2, 40, 300]) {
			const reports = measure({ seconds: 10, trip: () => trip });
			close(reports.at(-1).latency, trip, 1);
			close(reports.at(-1).jitter, 0, 1);
			close(highest(reports), trip, 1);
		}
	});
	test('is the average when answers come unevenly, and settles once they don’t', () => {
		const uneven = measure({ seconds: 10, trip: (now) => (now % 1000 < 500 ? 40 : 200) }).at(-1);
		close(uneven.latency, 120, 10);
		assert.ok(uneven.jitter > 100);
		const spread = measure({ seconds: 10, trip: (now) => (now % 1000 < 500 ? 40 : 200) });
		const latest = spread.slice(-2).map((report) => report.latest);
		close(Math.min(...latest), 40, 1);
		close(Math.max(...latest), 200, 1);
		close(uneven.worst, 200, 1);
		const spike = measure({ seconds: 20, trip: (now) => (now > 8000 && now < 8600 ? 400 : 40) });
		assert.ok(highest(spike) > 70);
		close(spike.at(-1).latency, 40, 1);
	});
	test('climbs while an answer is overdue', () => {
		const reports = measure({ seconds: 8, trip: (now) => (now > 3000 ? 1e6 : 40) });
		assert.ok(reports.at(-1).latency > 4000);
		assert.ok(reports.at(-1).overdue);
	});
	test('stays low while the page freezes or draws slowly', () => {
		const freeze = (now) => now > 5030 && now < 7000;
		assert.ok(highest(measure({ seconds: 15, trip: () => 40, frozen: freeze })) < 60);
		const slow = (now) => now % 150 < 130;
		assert.ok(highest(measure({ seconds: 15, trip: () => 5, frozen: slow })) < 60);
	});
	test('still shows a slow connection on a page that draws slowly', () => {
		const slow = (now) => now % 150 < 130;
		assert.ok(measure({ seconds: 15, trip: () => 600, frozen: slow }).at(-1).latency > 350);
	});
	test('traffic is counted per second and starts over', () => {
		const traffic = new TrafficMeter(0);
		for (let i = 0; i < 20; i++) traffic.count('x'.repeat(100));
		assert.deepEqual(traffic.rate(2000), { messages: 10, characters: 1000 });
		assert.deepEqual(traffic.rate(4000), { messages: 0, characters: 0 });
	});
	test('is answered by the server, even past the limit on messages', async (t) => {
		const { handleGameUpgrade } = await server('hub');
		const site = http.createServer();
		site.on('upgrade', handleGameUpgrade);
		site.listen(0, '127.0.0.1');
		await once(site, 'listening');
		const ws = new WebSocket(`ws://127.0.0.1:${site.address().port}/ws/games/orbital-velocity`);
		t.after(() => {
			ws.terminate();
			site.close();
		});
		await once(ws, 'open');
		for (let i = 0; i < 25; i++) ws.send(JSON.stringify({ type: 'rooms' }));
		ws.send(JSON.stringify({ type: 'ping' }));
		const [answer] = await once(ws, 'message');
		assert.deepEqual(JSON.parse(answer), { type: 'pong' });
	});
});

describe('ships while the server is silent', () => {
	const run = (touch, seconds, waited, flownHere = () => false) => {
		for (let i = 0; i < seconds * 20; i++) touch.step(0.05, waited, flownHere);
	};
	test('stay through a short drop', () => {
		const touch = new OutOfTouch();
		touch.see('trader', false);
		run(touch, 2, null);
		run(touch, 1, 0);
		run(touch, 2, null);
		assert.equal(touch.shown('trader'), 1);
	});
	test('fade out after a longer one, and back in', () => {
		const touch = new OutOfTouch();
		touch.see('trader', false);
		run(touch, 5, null);
		assert.equal(touch.see('trader', false), 0);
		assert.equal(touch.see('newcomer', false), 0);
		run(touch, 1.1, 0);
		assert.equal(touch.see('trader', false), 1);
		assert.equal(touch.see('newcomer', false), 1);
	});
	test('fade out while an answer is long overdue', () => {
		const touch = new OutOfTouch();
		touch.see('trader', false);
		run(touch, 5, 2.5);
		assert.equal(touch.shown('trader'), 1);
		run(touch, 2, 3.5);
		assert.equal(touch.shown('trader'), 0);
	});
	test('stay while this browser flies them', () => {
		const touch = new OutOfTouch();
		touch.see('escort', true);
		run(touch, 6, null, (id) => id === 'escort');
		assert.equal(touch.see('escort', true), 1);
		assert.equal(touch.see('hunter', true), 1);
		run(touch, 2, null);
		assert.equal(touch.see('escort', false), 0);
	});
});
