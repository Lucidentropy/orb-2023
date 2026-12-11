// Writes a short stretch of the duel recording as compact JSON: per player, samples of
// [ms from start, x, y, z (game axes), facing (radians, counterclockwise from +x), jetting, aim pitch],
// discs as [ms from start, x, y, z, vx, vy, vz, optional flight time to recorded impact in ms],
// and chaingun bursts as [from ms, to ms, player].
// usage: node export.mjs <rec> <out.json> <startMs> <lengthMs>
import { writeFileSync } from 'node:fs';
import { exportReplayChat } from './chat.mjs';
import { estimateEquipment } from './equipment.mjs';
import { DISC_LIFETIME_MS } from './discs.mjs';
import { track } from './track.mjs';

const [, , rec, out, startArg, lengthArg] = process.argv;
const start = +startArg,
	end = start + +lengthArg;
// The recording player's facing is the running sum of their yaw inputs plus this offset,
// fitted against their velocity while running forward.
const FACING_OFFSET = -2.117;

const { me, them, moves, discs, explosions, chat } = track(rec, 0, end);
let cum = 0,
	pitch = 0,
	mi = 0;
const r2 = (x) => Math.round(x * 100) / 100;

/**
 * Chaingun fire as [from ms, to ms, player]. The recording player's comes from held fire input
 * that launched no disc; the other player's only shows as kills, so it is the second before one.
 */
function chaingunBursts(equipment, deaths) {
	const discs = equipment.filter(([, who, weapon]) => who === 'FSB-SPY' && weapon === 'disc');
	const bursts = [];
	let from = null;
	let last = 0;
	const close = () => {
		const a = from - start;
		const b = last - start;
		const launched = discs.some(([time]) => time >= a - 150 && time <= b + 250);
		if (b - a >= 300 && b > 0 && a < end - start && !launched) bursts.push([a, b, 'FSB-SPY']);
		from = null;
	};
	for (const move of moves) {
		if (move.time > end) break;
		if (move.fire) {
			from ??= move.time;
			last = move.time;
		} else if (from !== null) close();
	}
	for (const [time, , killer, , weapon] of deaths)
		if (weapon === 'chaingun' && killer && killer !== 'FSB-SPY')
			bursts.push([Math.max(0, time - 1000), time, killer]);
	return bursts.sort((a, b) => a[0] - b[0]);
}
const mine = [];
for (const s of me) {
	while (mi < moves.length && moves[mi].time <= s.t) {
		const move = moves[mi++];
		cum += move.yaw;
		pitch = Math.max(-1.45, Math.min(1.45, pitch + move.pitch));
	}
	if (s.t < start) continue;
	const m = moves[mi - 1];
	const prev = mine.at(-1);
	if (prev && prev[0] === s.t - start) continue;
	mine.push([
		s.t - start,
		...s.pos.map(r2),
		+(cum + FACING_OFFSET).toFixed(3),
		m?.jet ? 1 : 0,
		+pitch.toFixed(3)
	]);
}
const theirs = [];
for (const s of them) {
	if (s.t < start) continue;
	if (theirs.at(-1)?.[0] === s.t - start) continue;
	theirs.push([s.t - start, ...s.pos.map(r2)]);
}
const projectiles = discs
	.filter(({ time, impactMs }) => time + (impactMs ?? DISC_LIFETIME_MS) >= start && time < end)
	.map(({ time, pos, vel, impactMs }) => {
		const spawn = [time - start, ...pos.map(r2), ...vel.map((v) => +v.toFixed(3))];
		return impactMs === undefined ? spawn : [...spawn, +impactMs.toFixed(1)];
	});
const blasts = explosions
	.filter(({ time }) => time >= start - 450 && time < end)
	.map(({ time, pos }) => [+(time - start).toFixed(1), ...pos.map(r2)]);
const players = [
	{ name: 'FSB-SPY', skin: 'dsword', samples: mine },
	{ name: 'DVCxPanda', skin: 'beagle', samples: theirs }
];
const feed = exportReplayChat(chat, start, end);
const equipment = estimateEquipment(players, projectiles, feed.deaths);
writeFileSync(
	out,
	JSON.stringify({
		source: rec.split(/[\\/]/).pop(),
		start,
		length: end - start,
		players,
		discs: projectiles,
		explosions: blasts,
		...feed,
		equipment,
		bursts: chaingunBursts(equipment, feed.deaths)
	})
);
console.log(
	out,
	mine.length,
	theirs.length,
	projectiles.length,
	'discs,',
	blasts.length,
	'explosions'
);
