export const DISC_LIFETIME_MS = 6500;

// Observed in the Broadside recording, in packet order (least-significant bit first).
// The disc signature has 11 varying bits before the six IEEE floats. The explosion
// signature has three position floats followed by the effect bits.
const lsb = (bits) => parseInt([...bits].reverse().join(''), 2);
const DISC = '0010110100111111001100';
const EXPLOSION = '1111100010';
const ROCKET_EFFECT = '111101111';
const projectileBits = lsb(DISC);
const explosionBits = lsb(EXPLOSION);
const effectBits = lsb(ROCKET_EFFECT);

function bitsAt(data, bit) {
	const byte = bit >> 3;
	const shift = bit & 7;
	return (
		((data[byte] | (data[byte + 1] << 8) | (data[byte + 2] << 16) | (data[byte + 3] << 24)) >>>
			shift) |
		(shift ? data[byte + 4] << (32 - shift) : 0)
	);
}

const uint = new Uint32Array(1);
const float = new Float32Array(uint.buffer);
const vectorAt = (data, bit) =>
	[0, 32, 64].map((offset) => {
		uint[0] = bitsAt(data, bit + offset);
		return float[0];
	});

const inBroadside = ([x, y, z]) => x > -1100 && x < 700 && y > -900 && y < 700 && z > 60 && z < 500;

// Scan after the PSC position and velocity while the intervening ghost layouts are unknown.
export function readDiscEvents(data, time, firstBit, shots, impacts, blasts) {
	const end = data.length * 8;
	for (let bit = firstBit; bit + EXPLOSION.length + 96 + ROCKET_EFFECT.length <= end; bit++) {
		const word = bitsAt(data, bit);
		const spawn = bit + DISC.length + 11;
		if (spawn + 192 <= end && (word & ((1 << DISC.length) - 1)) === projectileBits) {
			const pos = vectorAt(data, spawn);
			const vel = vectorAt(data, spawn + 96);
			const speed = Math.hypot(...vel);
			if (inBroadside(pos) && speed >= 15 && speed <= 115) shots.push({ time, pos, vel });
		}
		const explosion = bit + EXPLOSION.length;
		if (
			(word & ((1 << EXPLOSION.length) - 1)) === explosionBits &&
			(bitsAt(data, explosion + 96) & ((1 << ROCKET_EFFECT.length) - 1)) === effectBits
		) {
			const pos = vectorAt(data, explosion);
			if (inBroadside(pos)) impacts.push({ time, pos });
		}
		// Grenade blasts (grenadeExp) share the explosion prefix with one set bit after it. They
		// sit on the ground away from any disc, and line up with the shrapnel kills.
		if (
			blasts &&
			(word & ((1 << EXPLOSION.length) - 1)) === explosionBits &&
			bitsAt(data, explosion) & 1
		) {
			const pos = vectorAt(data, explosion + 1);
			if (inBroadside(pos) && (pos[0] !== 0 || pos[1] !== 0)) blasts.push({ time, pos });
		}
	}
}

/** Drops repeats of the same blast, which later packets send again. */
export function uniqueBlasts(blasts) {
	const seen = new Map();
	return blasts.filter(({ time, pos }) => {
		const key = pos.join(',');
		const previous = seen.get(key) ?? -Infinity;
		seen.set(key, time);
		return time - previous > 1000;
	});
}

export function matchDiscImpacts(shots, impacts) {
	const recent = new Map();
	const discs = shots.filter(({ time, pos, vel }) => {
		const key = [...pos, ...vel].join(',');
		const previous = recent.get(key) ?? -Infinity;
		recent.set(key, time);
		return time - previous > DISC_LIFETIME_MS;
	});

	let first = 0;
	const explosions = [];
	const seen = new Map();
	for (const { time, pos } of impacts) {
		const key = pos.join(',');
		const previous = seen.get(key) ?? -Infinity;
		seen.set(key, time);
		if (time - previous < 450) continue;
		while (first < discs.length && time - discs[first].time > DISC_LIFETIME_MS + 450) first++;
		let best;
		for (let i = first; i < discs.length && discs[i].time <= time; i++) {
			const disc = discs[i];
			if (disc.impactMs !== undefined) continue;
			const delta = pos.map((value, axis) => value - disc.pos[axis]);
			const velocity = disc.vel;
			// Recorded impact points sit on the launch ray. Packet arrival times can lag flight time.
			const flight =
				delta.reduce((sum, value, axis) => sum + value * velocity[axis], 0) /
				Math.hypot(...velocity) ** 2;
			const ms = flight * 1000;
			const error = Math.hypot(...delta.map((value, axis) => value - flight * velocity[axis]));
			if (
				ms >= 0 &&
				ms <= DISC_LIFETIME_MS &&
				ms >= time - disc.time - 450 &&
				ms <= time - disc.time + 80 &&
				error < (best?.error ?? 0.08)
			) {
				best = { disc, error, ms };
			}
		}
		if (best) best.disc.impactMs = best.ms;
		explosions.push({ time: best ? best.disc.time + best.ms : time, pos });
	}
	explosions.sort((a, b) => a.time - b.time);
	return { discs, explosions };
}
