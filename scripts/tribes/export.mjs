// Writes a short stretch of the duel recording as compact JSON: per player, samples of
// [ms from start, x, y, z (game axes), facing (radians, counterclockwise from +x), jetting, aim pitch],
// discs as [ms from start, x, y, z, vx, vy, vz, optional flight time to recorded impact in ms],
// chaingun bursts as [from ms, to ms, player], grenade blasts as [ms, x, y, z] and the recording
// player's station use as [on ms, off ms].
// usage: node scripts/tribes/export.mjs <recording id from recordings.json> [out.json]
import { readFileSync, writeFileSync } from 'node:fs';
import { exportReplayChat } from './chat.mjs';
import { estimateEquipment } from './equipment.mjs';
import { DISC_LIFETIME_MS } from './discs.mjs';
import { readPlayers, readScoreboard } from './scoreboard.mjs';
import { track } from './track.mjs';
import { ghostTeams } from './ghosts.mjs';
import { killShots } from './killShots.mjs';

const [, , id, outArg] = process.argv;
const settings = JSON.parse(readFileSync(new URL('./recordings.json', import.meta.url), 'utf8'))[
	id
];
if (!settings) throw new Error(`No recording ${id} in recordings.json`);
const rec = settings.file;
const out = outArg ?? `static/data/tribes/replays/${id}.json`;
const start = settings.start,
	end = start + settings.length;

// The players as the game named them, shown under the recording's names for them where it has one.
const shown = (name) => settings.names?.[name] ?? name;
const roster = readPlayers(rec);
const host = roster.find(({ name }) => name === settings.host) ?? roster[0];
const opponent = roster.find((player) => player !== host);
// Team matches give their map's playable area and team bases, and show everyone the game sent.
const teamMatch = !!settings.bases;
const HOST = shown(host.name);
// Team 0 wears the Blood Eagle skin, team 1 the Diamond Sword.
const skin = (team) => (team === 1 ? 'dsword' : 'beagle');

const { me, them, moves, discs, explosions, grenades, chat } = track(rec, 0, end, settings.bounds);

/** The offset between the running sum of yaw inputs and the direction the player runs straight ahead. */
function fitFacing() {
	let sum = 0,
		x = 0,
		y = 0,
		mi = 0;
	for (const sample of me) {
		while (mi < moves.length && moves[mi].time <= sample.t) sum += moves[mi++].yaw;
		const m = moves[mi - 1];
		const [vx, vy] = sample.vel;
		if (!m || m.forward <= 0 || m.backward || m.left || m.right || m.jet || Math.hypot(vx, vy) < 5)
			continue;
		const d = Math.atan2(vy, vx) - sum;
		x += Math.cos(d);
		y += Math.sin(d);
	}
	return +Math.atan2(y, x).toFixed(3);
}
// The recording player's facing is the running sum of their yaw inputs plus this offset,
// fitted against their velocity while running forward unless the recording gives it.
const FACING_OFFSET = settings.facingOffset ?? fitFacing();
let cum = 0,
	pitch = 0,
	mi = 0;
const r2 = (x) => Math.round(x * 100) / 100;

/**
 * Chaingun fire as [from ms, to ms, player]. The recording player's comes from held fire input
 * that launched no disc; the other player's only shows as kills, so it is the second before one.
 */
function chaingunBursts(equipment, deaths) {
	const discs = equipment.filter(([, who, weapon]) => who === HOST && weapon === 'disc');
	const bursts = [];
	let from = null;
	let last = 0;
	const close = () => {
		const a = from - start;
		const b = last - start;
		const launched = discs.some(([time]) => time >= a - 150 && time <= b + 250);
		if (b - a >= 300 && b > 0 && a < end - start && !launched) bursts.push([a, b, HOST]);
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
		if (weapon === 'chaingun' && killer && killer !== HOST)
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
const TEAM_NAMES = ['Blood Eagle', 'Diamond Sword'];
let others = [{ name: shown(opponent.name), skin: skin(opponent.team), samples: theirs }];
if (teamMatch) {
	const { slots, lives, unsure } = ghostTeams(rec, start, end, settings.bounds, settings.bases, me);
	const numbers = [0, 0];
	others = slots.map(({ team, samples }) => ({
		name: `${TEAM_NAMES[team]} ${++numbers[team]}`,
		skin: skin(team),
		samples: samples.map(([t, ...pos]) => [t - start, ...pos.map(r2)])
	}));
	console.log('lives', lives, 'figures', slots.length, 'first seen away from a base', unsure);
}
const players = [{ name: HOST, skin: skin(host.team), samples: mine }, ...others];
const feed = exportReplayChat(chat, start, end, {
	names: Object.fromEntries(roster.map(({ name }) => [name, shown(name)])),
	chatIds: settings.chatIds ?? Object.fromEntries(roster.map(({ id, name }) => [id, name]))
});
// The recording player's own station use, from the game's Station Access On and Off messages.
const stations = [];
for (const { time, text } of chat) {
	if (time < start || time >= end) continue;
	if (text === 'Station Access On') stations.push([time - start, time - start]);
	else if (text === 'Station Access Off' && stations.length) stations.at(-1)[1] = time - start;
}
const equipment = estimateEquipment(players, projectiles, feed.deaths);
const teams = Object.fromEntries(roster.map(({ name, team }) => [shown(name), team]));
const shots = teamMatch ? killShots(players, feed.deaths, teams, skin) : [];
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
		bursts: chaingunBursts(equipment, feed.deaths),
		stations,
		scoreboard: readScoreboard(rec, start, end, shown),
		grenades: grenades
			.filter(({ time }) => time >= start && time < end)
			.map(({ time, pos }) => [time - start, ...pos.map(r2)]),
		...(shots.length ? { shots } : {})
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
