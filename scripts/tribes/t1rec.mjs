// Tribes 1 demo (.rec) reader: framing, bitstream, Huffman strings and the event manager,
// ported from the t1netcode sources (kingtomato/tribes.tools Netcode-rev20.zip).
import { readFileSync } from 'node:fs';

export function readRecords(file) {
	const d = readFileSync(file);
	const out = [];
	let p = 8;
	while (p + 4 <= d.length) {
		const time = d.readUInt32LE(p);
		p += 4;
		if (time === 0xffffffff) break;
		const kind = d[p++];
		if (kind === 0xff) {
			const n = d.readUInt16LE(p);
			out.push({ time, type: 'packet', data: d.subarray(p + 2, p + 2 + n) });
			p += 2 + n;
		} else if (d[p++]) {
			const f = (k) => d.readFloatLE(p + k);
			out.push({
				time,
				type: 'move',
				forward: f(0),
				backward: f(4),
				left: f(8),
				right: f(12),
				jet: d[p + 16],
				jump: d[p + 18],
				fire: d[p + 19],
				yaw: f(24),
				pitch: f(28)
			});
			p += 32;
		} else {
			out.push({ time, type: 'action', param: d.readFloatLE(p), action: d.readUInt32LE(p + 4) });
			p += 8;
		}
	}
	return out;
}

const FREQS = [
	0x0001,
	0x0001,
	0x0001,
	0x0001,
	0x0001,
	0x0001,
	0x0001,
	0x0001,
	0x0001,
	0x014a,
	0x0016,
	0x0001,
	0x0001,
	0x0001,
	0x0001,
	0x0001,
	0x0001,
	0x0001,
	0x0001,
	0x0001,
	0x0001,
	0x0001,
	0x0001,
	0x0001,
	0x0001,
	0x0001,
	0x0001,
	0x0001,
	0x0001,
	0x0001,
	0x0001,
	0x0001,
	0x0afa,
	0x0045,
	0x0001,
	0x001c,
	0x0001,
	0x003b,
	0x0004,
	0x003f,
	0x0005,
	0x0008,
	0x0001,
	0x0001,
	0x0010,
	0x0042,
	0x022b,
	0x0004,
	0x018c,
	0x0196,
	0x00bf,
	0x0077,
	0x0020,
	0x0035,
	0x001d,
	0x0011,
	0x0024,
	0x0022,
	0x0051,
	0x0002,
	0x008f,
	0x0004,
	0x008f,
	0x0028,
	0x0001,
	0x0092,
	0x007f,
	0x002e,
	0x007c,
	0x0115,
	0x0048,
	0x0089,
	0x003f,
	0x0081,
	0x000a,
	0x000e,
	0x0073,
	0x00f8,
	0x007c,
	0x0026,
	0x00bb,
	0x0003,
	0x0097,
	0x0137,
	0x0151,
	0x000e,
	0x000d,
	0x0010,
	0x0038,
	0x0099,
	0x0002,
	0x0001,
	0x0003,
	0x0001,
	0x0001,
	0x00d4,
	0x0001,
	0x082c,
	0x015a,
	0x02e2,
	0x03e3,
	0x0b3a,
	0x02bf,
	0x025f,
	0x0288,
	0x0612,
	0x014a,
	0x0133,
	0x04da,
	0x02e1,
	0x05ff,
	0x06b3,
	0x0234,
	0x0005,
	0x06f1,
	0x047f,
	0x05bf,
	0x03d5,
	0x0199,
	0x022b,
	0x003d,
	0x0119,
	0x0021,
	0x0001,
	0x0001,
	0x0001,
	0x0045,
	0x0001,
	...Array(128).fill(1)
];

// Huffman tree built exactly as HuffmanProcessor::buildTables: nodes[k] = [child0, child1], leaves negative.
const NODES = (() => {
	const nodes = [null, null];
	let wraps = FREQS.map((pop, i) => ({ pop, index: -(i + 1) }));
	while (wraps.length !== 1) {
		let min1 = 0xfffffffe,
			min2 = 0xffffffff,
			i1 = -1,
			i2 = -1;
		wraps.forEach((w, i) => {
			if (w.pop < min1) {
				min2 = min1;
				i2 = i1;
				min1 = w.pop;
				i1 = i;
			} else if (w.pop < min2) {
				min2 = w.pop;
				i2 = i;
			}
		});
		nodes.push([wraps[i1].index, wraps[i2].index]);
		const node = { pop: wraps[i1].pop + wraps[i2].pop, index: nodes.length - 1 };
		const merge = Math.min(i1, i2),
			nuke = Math.max(i1, i2);
		wraps[merge] = node;
		if (i2 !== wraps.length - 1) wraps[nuke] = wraps[wraps.length - 1];
		wraps.pop();
	}
	nodes[0] = nodes[wraps[0].index];
	return nodes;
})();

export class BitStream {
	constructor(buf) {
		this.buf = buf;
		this.bit = 0;
		this.max = buf.length * 8;
		this.error = false;
	}
	flag() {
		if (this.bit >= this.max) return ((this.error = true), false);
		const b = this.bit++;
		return ((this.buf[b >> 3] >> (b & 7)) & 1) === 1;
	}
	int(n) {
		if (n + this.bit > this.max) return ((this.error = true), 0);
		let v = 0;
		for (let i = 0; i < n; i++) {
			const b = this.bit++;
			if ((this.buf[b >> 3] >> (b & 7)) & 1) v += 2 ** i;
		}
		return n === 32 ? v | 0 : v;
	}
	burn(n) {
		if (n + this.bit > this.max) this.error = true;
		else this.bit += n;
	}
	float(n) {
		return this.int(n) / (2 ** n - 1);
	}
	signedFloat(n) {
		return (this.int(n) * 2) / (2 ** n - 1) - 1;
	}
	signedInt(n) {
		return this.flag() ? -this.int(n - 1) : this.int(n - 1);
	}
	normal(n) {
		this.burn(n + n + 1);
	}
	string() {
		if (this.error) return '';
		const compressed = this.flag();
		const len = this.int(8);
		let s = '';
		for (let i = 0; i < len && !this.error; i++) {
			if (compressed) {
				let index = 0;
				while (index >= 0) index = NODES[index][this.flag() ? 1 : 0];
				s += String.fromCharCode(-(index + 1));
			} else s += String.fromCharCode(this.int(8));
		}
		return s;
	}
}

// Event manager: returns false when it meets an event it cannot read (the rest of the packet is lost).
export function readEvents(b, on = {}) {
	const s = () => b.string();
	const gameBase = () => (b.signedInt(8), s(), s());
	const shapeBase = () => {
		const shape = s();
		if (shape[0] === '\xfe' || shape[0] === '\xff') b.burn(32);
	};
	const staticData = () => {
		gameBase();
		shapeBase();
		s();
		b.burn(96);
		for (let i = 0; i < 16; i++)
			if (b.flag()) {
				s();
				b.int(8);
			}
		b.flag();
	};
	const staticShape = () => (staticData(), b.int(8), b.flag(), b.flag());
	const vehicle = () => (staticShape(), b.burn(632));
	const projectile = () => (gameBase(), shapeBase(), b.burn(546));
	const item = () => (
		staticData(),
		b.burn(224),
		s(),
		b.flag(),
		b.flag(),
		b.flag(),
		s(),
		b.burn(192)
	);
	const laser = () => (projectile(), s(), s(), b.flag());
	const sensor = () => (staticShape(), b.burn(66));
	const lightning = () => (projectile(), b.burn(192), s());
	const DB = {
		0: () => {
			b.int(6);
			b.float(10);
			if (b.flag()) b.float(10);
			if (b.flag()) b.float(10);
			if (b.flag()) b.normal(10);
			for (let i = 0; i < 3; i++) if (b.flag()) b.burn(32);
		},
		1: () => (s(), b.float(6), b.int(8)),
		2: () => {
			for (let i = 0; i < 10; i++) s();
		},
		3: () => {
			staticData();
			s();
			for (let i = 0; i < 51; i++) {
				s();
				if (b.flag()) b.int(8);
				b.flag();
				b.int(4);
				b.int(4);
			}
			b.burn(807);
		},
		4: staticShape,
		5: item,
		6: () => (gameBase(), s(), b.burn(849)),
		7: () => (staticShape(), b.burn(67)),
		8: sensor,
		10: () => (vehicle(), b.burn(224)),
		14: () => (projectile(), b.burn(96)),
		15: () => (projectile(), b.burn(32), s()),
		16: () => (projectile(), b.burn(32), s(), b.burn(64)),
		17: laser,
		19: () => (sensor(), b.burn(225)),
		20: () => {
			gameBase();
			shapeBase();
			b.burn(66);
			if (b.flag()) b.burn(480);
			b.flag();
		},
		21: () => (gameBase(), s()),
		22: () => (gameBase(), b.burn(32), s(), b.burn(707)),
		23: item,
		24: laser,
		25: () => (projectile(), b.burn(96)),
		26: gameBase,
		28: lightning,
		29: lightning,
		30: gameBase
	};
	const simEvent = () => {
		// Each flag read takes the next bit: a 10-bit id, another 10-bit id, or a 32-bit one.
		const first = b.flag();
		b.int(first || b.flag() ? 10 : 32);
	};
	const EVENTS = {
		0x405: simEvent,
		0x408: () => {
			const argc = b.int(5) - 1;
			if (argc === -1) return;
			const args = [s()];
			for (let i = 0; i < argc; i++) args.push(s());
			on.console?.(args);
		},
		0x425: () => {
			simEvent();
			b.burn(32);
			if (b.flag()) {
				b.flag();
				const count = b.int(32);
				for (let i = 0; i < count; i++) b.burn(384);
			}
		},
		0x44b: () => {
			const id = b.int(32);
			b.flag();
			const name = s(),
				skin = s(),
				voice = s();
			b.int(1);
			b.burn(32);
			const team = b.flag() ? b.int(3) : -1;
			on.playerAdd?.({ id, name, skin, voice, team });
		},
		0x44c: () => {},
		// A scoreboard line: a team's or a client's text, with its sort key.
		0x44d: () => {
			const team = b.flag();
			const id = team ? b.int(4) : b.int(7);
			const sort = b.int(32);
			const text = s();
			on.scoreLine?.({ team, id, sort, text });
		},
		0x44f: () => {
			b.burn(32);
			const id = b.int(32);
			const name = s(),
				skin = s();
			on.teamAdd?.({ id, name, skin });
		},
		0x450: () => {},
		// Fields are read before the handler call: optional chaining would skip them with no handler.
		0x452: () => {
			const id = b.int(7) + 0x800;
			const team = b.int(4) - 1;
			on.teamChange?.({ id, team });
		},
		0x453: () => {
			const message = { id: b.int(12), type: b.int(5), text: s() };
			on.say?.(message);
		},
		0x455: () => {
			b.int(10);
			b.int(2);
			if (!b.flag() && b.flag()) {
				b.int(10);
				b.int(6);
				if (b.flag()) b.int(8);
				b.int(10);
				b.int(10);
			}
			if (b.flag() && b.flag()) s();
		},
		0x456: () => {
			b.int(7);
			if (b.flag()) b.int(7);
		},
		0x458: () => {
			const type = b.int(6),
				max = b.int(8),
				index = b.int(8);
			if (index === 0xff) return true;
			const f = DB[type];
			if (!f) return false;
			f();
			on.dataBlock?.({ type, index, max });
			return true;
		},
		0x459: () => (b.int(32), s()),
		0x45c: () => {
			b.int(8);
			if (b.flag()) {
				b.normal(8);
				b.float(9);
			}
		},
		0x45d: () => (b.int(7), s()),
		0x45f: () => (b.int(7), s()),
		0x460: () => (b.int(10), b.int(2), b.int(8)),
		// Each client's ping and packet loss.
		0x461: () => {
			const n = b.int(7);
			const clients = [];
			for (let i = 0; i < n; i++) clients.push({ id: b.int(7), ping: b.int(8), loss: b.float(6) });
			on.pings?.(clients);
		},
		0x462: () => (b.int(7), s())
	};
	while (b.flag()) {
		if (b.flag() && !b.flag() && b.flag()) b.int(7);
		const id = b.int(7) + 0x400;
		const f = EVENTS[id];
		if (!f || f() === false) return { ok: false, id };
	}
	return { ok: !b.error };
}

/** Reads a packet up to the player (PSC) section; returns the stream positioned there. */
export function readPacketHead(data, on) {
	const b = new BitStream(data);
	for (let k = 0; k < 2; k++) if (b.flag()) b.burn(20);
	let events = { ok: true };
	if (b.flag()) events = readEvents(b, on);
	return { b, events };
}
