const localStatus =
	/^(?:Station Access (?:On|Off)$|Resupply Complete$|You couldn't buy\b|You received\b)/i;
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

// The base mod's kill messages ($deathMsg in game.cs) by weapon: %1 is the killer, %2 the
// victim, %3 and %4 their pronouns. Turret and missile kills have no killer.
const DEATH_MESSAGES = {
	fall: [
		'%2 falls to %3 death.',
		'%2 forgot to tie %3 bungie cord.',
		'%2 bites the dust in a forceful manner.',
		'%2 fall down go boom.'
	],
	vehicle: [
		'%1 makes quite an impact on %2.',
		'%2 becomes the victim of a fly-by from %1.',
		"%2 leaves a nasty dent in %1's fender.",
		"%1 says, 'Hey %2, you scratched my paint job!'"
	],
	chaingun: [
		'%1 ventilates %2 with %3 chaingun.',
		'%1 gives %2 an overdose of lead.',
		'%1 fills %2 full of holes.',
		'%1 guns down %2.'
	],
	turret: [
		'%2 dies of turret trauma.',
		'%2 is chewed to pieces by a turret.',
		'%2 walks into a stream of turret fire.',
		'%2 ends up on the wrong side of a turret.',
		'%2 takes a missile up the keister.',
		'%2 gets shot down.',
		'%2 gets real friendly with a rocket.',
		'%2 feels the burn from a warhead.'
	],
	plasma: [
		"%2 feels the warm glow of %1's plasma.",
		'%1 gives %2 a white-hot plasma injection.',
		"%1 asks %2, 'Got plasma?'",
		'%1 gives %2 a plasma transfusion.'
	],
	disc: [
		'%2 catches a Frisbee of Death thrown by %1.',
		'%1 blasts %2 with a well-placed disc.',
		"%1's spinfusor caught %2 by surprise.",
		"%2 falls victim to %1's Stormhammer."
	],
	grenade: [
		'%1 blows %2 up real good.',
		"%2 gets a taste of %1's explosive temper.",
		'%1 gives %2 a fatal concussion.',
		'%2 never saw it coming from %1.'
	],
	'laser-rifle': [
		'%1 adds %2 to %3 list of sniper victims.',
		'%1 fells %2 with a sniper shot.',
		"%2 becomes a victim of %1's laser rifle.",
		"%2 stayed in %1's crosshairs for too long."
	],
	mortar: [
		'%1 mortars %2 into oblivion.',
		"%2 didn't see that last mortar from %1.",
		'%1 inflicts a mortal mortar wound on %2.',
		"%1's mortar takes out %2."
	],
	blaster: [
		'%2 gets a blast out of %1.',
		"%2 succumbs to %1's rain of blaster fire.",
		"%1's puny blaster shows %2 a new world of pain.",
		"%2 meets %1's master blaster."
	],
	elf: [
		"%2 gets zapped with %1's ELF gun.",
		'%1 gives %2 a nasty jolt.',
		'%2 gets a real shock out of meeting %1.',
		"%1 short-circuits %2's systems."
	],
	self: [
		'%2 ends it all.',
		'%2 takes %3 own life.',
		'%2 kills %3 own dumb self.',
		'%2 decides to see what the afterlife is like.',
		'%2 dies.'
	],
	teamkill: ['%1 mows down %3 teammate, %2', '%1 killed %3 teammate, %2 with a mine.']
};
const BLOWN_BACK = new Set(['disc', 'grenade', 'mortar', 'turret', 'vehicle']);
// Weapons a player carries, which the replay can show in their hands. Shrapnel kills can be a
// thrown grenade as well as the grenade launcher, so they name no weapon.
const CARRIED = new Set(['chaingun', 'plasma', 'disc', 'laser-rifle', 'mortar', 'blaster', 'elf']);

let deathPatterns = null;
/** One pattern per kill message, matching the players' game names in place of %1 and %2. */
function deathPatternsFor(players) {
	if (deathPatterns?.players === players) return deathPatterns.list;
	const name = `(${players.source})`;
	const list = Object.entries(DEATH_MESSAGES).flatMap(([weapon, messages]) =>
		messages.map((message) => {
			const order = [...message.matchAll(/%([12])/g)].map(([, n]) => n);
			const source = message
				.split(/(%[1-4])/)
				.map((part) =>
					part === '%1' || part === '%2'
						? name
						: /^%[34]$/.test(part)
							? '(?:his|her)'
							: escape(part)
				)
				.join('');
			return { weapon, order, pattern: new RegExp(`^${source}$`) };
		})
	);
	deathPatterns = { players, list };
	return list;
}

/** Reads a kill message into [victim, killer, death sequence, weapon], with names as shown. */
function deathFromMessage(text, players, playerNames) {
	for (const { weapon, order, pattern } of deathPatternsFor(players)) {
		const match = pattern.exec(text);
		if (!match) continue;
		const at = (n) => (order.indexOf(n) < 0 ? null : playerNames[match[order.indexOf(n) + 1]]);
		const victim = at('2');
		if (!victim) continue;
		const move = BLOWN_BACK.has(weapon) ? 'die blown back' : 'die back';
		const killer = weapon === 'self' || weapon === 'fall' ? null : at('1');
		if (!killer) return [victim, null, move];
		return [victim, killer, move, CARRIED.has(weapon) ? weapon : null];
	}
}

/**
 * The chat, voice cues and kill messages from start to end. names maps each game name to the name
 * shown; chatIds maps chat sender ids to game names.
 */
export function exportReplayChat(events, start, end, { names, chatIds }) {
	const players = new RegExp(
		Object.keys(names)
			.sort((a, b) => b.length - a.length)
			.map(escape)
			.join('|'),
		'g'
	);
	const chat = [];
	const voices = [];
	const deaths = [];
	for (const { time, id, text } of events) {
		if (time >= end) continue;
		const [body, cue] = text.split(/~w/i, 2);
		const visible = body.trim();
		const at = time - start;
		if (id && cue && at >= 0 && /^[a-z0-9_]+$/i.test(cue)) voices.push([at, cue.toLowerCase()]);
		if (!visible || (!id && localStatus.test(visible))) continue;
		chat.push(id ? [at, visible, chatIds[id] ?? `Player ${id}`] : [at, visible]);
		if (!id && at >= 0) {
			const death = deathFromMessage(visible, players, names);
			if (death) deaths.push([at, ...death]);
		}
	}
	const firstInClip = chat.findIndex(([time]) => time >= 0);
	const before = firstInClip < 0 ? chat.length : firstInClip;
	return { chat: chat.slice(Math.max(0, before - 12)), voices, deaths };
}
