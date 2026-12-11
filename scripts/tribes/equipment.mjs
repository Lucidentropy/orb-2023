// The capture doesn't expose weapon selection commands. Assign held models only near a known
// kill or a disc spawn that can be attributed to a nearby, uniquely closer player.
export function estimateEquipment(players, discs, deaths) {
	const equipment = deaths.flatMap(([time, , killer, , weapon]) =>
		killer && weapon ? [[time, killer, weapon, 'kill']] : []
	);
	const cursors = players.map(() => 0);
	for (const [time, x, y, z] of discs) {
		const candidates = players
			.flatMap(({ name, samples }, i) => {
				let at = cursors[i];
				while (at + 1 < samples.length && samples[at + 1][0] <= time) at++;
				cursors[i] = at;
				const a = samples[at];
				const b = samples[at + 1];
				if (!a) return [];
				const nearest = b && Math.abs(b[0] - time) < Math.abs(a[0] - time) ? b : a;
				if (Math.abs(nearest[0] - time) > 200) return [];
				const distance = Math.hypot(nearest[1] - x, nearest[2] - y, nearest[3] + 1.5 - z);
				return [{ name, distance }];
			})
			.sort((a, b) => a.distance - b.distance);
		const [first, second] = candidates;
		if (first && first.distance <= 6 && (!second || second.distance - first.distance > 1.8)) {
			equipment.push([time, first.name, 'disc', 'spawn']);
		}
	}
	return equipment.sort((a, b) => a[0] - b[0]);
}
