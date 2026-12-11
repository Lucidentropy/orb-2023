// Names used in the match. Panda identifies their alias with a chat message.
const chatNames = { 2049: 'd(Beth L.)/dx', 2050: '|5150|FSB-SPY' };
const localStatus =
	/^(?:Station Access (?:On|Off)$|Resupply Complete$|You couldn't buy\b|You received\b)/i;
const playerNames = { '|5150|FSB-SPY': 'FSB-SPY', 'd(Beth L.)/dx': 'DVCxPanda' };
const players = /\|5150\|FSB-SPY|d\(Beth L\.\)\/dx/g;

function deathFromMessage(text) {
	const names = [...text.matchAll(players)];
	if (names[0]?.index !== 0) return;
	const first = names[0][0];
	const next = names[1];
	const action = text.slice(first.length, next?.index).trim();
	if (!next) {
		if (
			/^(?:dies\.|takes (?:her|his) own life\.|kills (?:her|his) own dumb self\.|ends it all\.|decides to see what the afterlife is like\.)$/i.test(
				action
			)
		) {
			return [playerNames[first], null, 'die back'];
		}
		return;
	}
	const other = next[0];
	const ending = text.slice(next.index + other.length);
	if (
		/^(?:catches a Frisbee of Death thrown by|falls victim to|gets a taste of|never saw it coming from)$/i.test(
			action
		)
	) {
		if (/^(?:'s Stormhammer|'s explosive temper)?\.$/.test(ending)) {
			const weapon = /^catches|^falls/i.test(action) ? 'disc' : null;
			return [playerNames[first], playerNames[other], 'die blown back', weapon];
		}
	} else if (
		/^(?:ventilates|gives|fills|guns down|blasts|blows|'s spinfusor caught)$/i.test(action)
	) {
		if (/^(?: with (?:her|his) chaingun| full of holes| an overdose of lead)?\.$/.test(ending)) {
			return [playerNames[other], playerNames[first], 'die back', 'chaingun'];
		}
		if (
			/^ (?:with a well-placed disc|a fatal concussion|up real good|by surprise)\.$/.test(ending)
		) {
			const weapon = /well-placed disc|by surprise/.test(ending) ? 'disc' : null;
			return [playerNames[other], playerNames[first], 'die blown back', weapon];
		}
	}
}

export function exportReplayChat(events, start, end) {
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
		chat.push(id ? [at, visible, chatNames[id] ?? `Player ${id}`] : [at, visible]);
		if (!id && at >= 0) {
			const death = deathFromMessage(visible);
			if (death) deaths.push([at, ...death]);
		}
	}
	const firstInClip = chat.findIndex(([time]) => time >= 0);
	const before = firstInClip < 0 ? chat.length : firstInClip;
	return { chat: chat.slice(Math.max(0, before - 12)), voices, deaths };
}
