import { readPacketHead, readRecords } from './t1rec.mjs';

/** Every player who joined, as { id (client number), name, team } with the last team they were on. */
export function readPlayers(file) {
	const players = new Map();
	for (const record of readRecords(file)) {
		if (record.type !== 'packet') continue;
		readPacketHead(record.data, {
			playerAdd: ({ id, name, team }) => players.set(id, { id, name, team }),
			teamChange: ({ id, team }) => {
				const player = players.get(id);
				if (player) player.team = team;
			}
		});
	}
	return [...players.values()];
}

/**
 * Reads the Tab scoreboard the server sent: team names, which team each player is on, team and
 * player scores and pings. Each list is [ms from start, ...]; anything before the start is
 * carried in at 0.
 */
export function readScoreboard(file, start, end, shown = (name) => name) {
	const teamNames = {};
	const names = {};
	const teams = [];
	const teamScores = [];
	const scores = [];
	const pings = [];
	const at = (time) => Math.max(0, time - start);
	const keep = (list, entry) => {
		const same = list.findLastIndex((e) => e.slice(1, 2).join() === entry.slice(1, 2).join());
		if (entry[0] === 0 && same >= 0 && list[same][0] === 0) list[same] = entry;
		else list.push(entry);
	};
	for (const record of readRecords(file)) {
		if (record.type !== 'packet' || record.time >= end) continue;
		const time = at(record.time);
		readPacketHead(record.data, {
			teamAdd: ({ id, name }) => {
				if (id >= 0) teamNames[id] = name;
			},
			playerAdd: ({ id, name, team }) => {
				names[id - 0x800] = shown(name);
				keep(teams, [time, names[id - 0x800], team]);
			},
			teamChange: ({ id, team }) => {
				if (names[id - 0x800]) keep(teams, [time, names[id - 0x800], team]);
			},
			scoreLine: ({ team, id, text }) => {
				const score = Number(text.split('\t')[team ? 1 : 2]);
				if (!Number.isFinite(score) || (!team && !names[id])) return;
				if (team) keep(teamScores, [time, id - 1, score]);
				else keep(scores, [time, names[id], score]);
			},
			pings: (clients) => {
				if (record.time < start) return;
				for (const { id, ping, loss } of clients)
					if (names[id]) pings.push([time, names[id], ping, Math.round(loss * 100)]);
			}
		});
	}
	return { teamNames: Object.values(teamNames), teams, teamScores, scores, pings };
}
