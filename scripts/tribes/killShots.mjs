// Mortar, plasma and blaster shots aren't decoded from recordings. Each kill by one is rebuilt as a
// shot from the killer's figure to where the victim's figure stopped, timed to land at the kill.

// Flight speeds (m/s) from baseProjData.cs; mortar shells arc, so theirs is the average along the ground.
const SPEED = { mortar: 45, plasma: 55, blaster: 200 };
// The farthest a figure can be from the victim and still be taken as the shooter.
const RANGE = { mortar: 300, plasma: 160, blaster: 120 };
// How far from the kill a victim's track may end and still be their death.
const DEATH_WINDOW = [-2000, 800];
// A pause this long in a figure's track ends one of its lives.
const LIFE_GAP = 1500;

function positionAt(samples, t) {
	let lo = 0,
		hi = samples.length - 1;
	if (hi < 0 || t < samples[0][0] || t > samples[hi][0]) return null;
	while (lo < hi) {
		const mid = (lo + hi + 1) >> 1;
		if (samples[mid][0] <= t) lo = mid;
		else hi = mid - 1;
	}
	const a = samples[lo],
		b = samples[Math.min(lo + 1, samples.length - 1)];
	if (b[0] - a[0] > LIFE_GAP) return null;
	const f = b[0] > a[0] ? (t - a[0]) / (b[0] - a[0]) : 0;
	return [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * f);
}

/** Where one of the team's figures stopped nearest the kill, as a life ending around then. */
function lifeEndNear(figures, t) {
	let best = null;
	for (const { samples } of figures) {
		for (let i = 0; i < samples.length; i++) {
			const next = samples[i + 1];
			if (next && next[0] - samples[i][0] < LIFE_GAP) continue;
			const off = samples[i][0] - t;
			if (off < DEATH_WINDOW[0] || off > DEATH_WINDOW[1]) continue;
			if (!best || Math.abs(off) < Math.abs(best.off)) best = { off, pos: samples[i].slice(1, 4) };
		}
	}
	return best?.pos ?? null;
}

/**
 * players: the exported players, the recording player first; teams: each shown name's team;
 * skin: a team's skin. Returns [fire ms, weapon, from x, y, z, to x, y, z] in game axes.
 */
export function killShots(players, deaths, teams, skin) {
	const [host, ...others] = players;
	const shots = [];
	for (const [t, victim, killer, , weapon] of deaths) {
		if (!killer || !SPEED[weapon] || killer === victim) continue;
		const ofTeam = (name) => others.filter((p) => p.skin === skin(teams[name]));
		const to = victim === host.name ? positionAt(host.samples, t) : lifeEndNear(ofTeam(victim), t);
		if (!to) continue;
		let from = null;
		if (killer === host.name) from = positionAt(host.samples, t - 1000);
		else {
			let nearest = Infinity;
			for (const { samples } of ofTeam(killer)) {
				const p = positionAt(samples, t - 1000);
				const d = p && Math.hypot(p[0] - to[0], p[1] - to[1], p[2] - to[2]);
				if (d && d > 8 && d < RANGE[weapon] && d < nearest) [from, nearest] = [p, d];
			}
		}
		if (!from) continue;
		const distance = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
		if (distance < 3 || distance > RANGE[weapon]) continue;
		const flight = (distance / SPEED[weapon]) * 1000;
		const r2 = (v) => Math.round(v * 100) / 100;
		shots.push([
			Math.round(t - flight),
			weapon,
			...[from[0], from[1], from[2] + 1.5].map(r2),
			...[to[0], to[1], to[2] + 1].map(r2)
		]);
	}
	return shots.sort((a, b) => a[0] - b[0]);
}
