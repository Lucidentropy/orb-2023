/** Classic LZHUF (Okumura/Yoshizaki) decoder; returns the output and the input bytes consumed. */
export function lzhuf(src, start, size) {
	const N = 4096,
		F = 60,
		TH = 2,
		NC = 256 - TH + F,
		T = NC * 2 - 1,
		R = T - 1,
		MAX = 0x8000;
	const pLen = [
		3,
		...Array(3).fill(4),
		...Array(8).fill(5),
		...Array(12).fill(6),
		...Array(24).fill(7),
		...Array(16).fill(8)
	];
	const pCode = [];
	let code = 0;
	for (let i = 0; i < 64; i++) {
		if (i > 0) code += 1 << (8 - pLen[i - 1]);
		pCode.push(code);
	}
	const dCode = new Uint8Array(256),
		dLen = new Uint8Array(256);
	for (let i = 0; i < 64; i++)
		for (let k = 0; k < 1 << (8 - pLen[i]); k++) {
			dCode[pCode[i] + k] = i;
			dLen[pCode[i] + k] = pLen[i];
		}
	let pos = start,
		buf = 0,
		len = 0;
	const fill = () => {
		while (len <= 8) {
			const c = pos < src.length ? src[pos] : 0;
			pos++;
			buf |= c << (8 - len);
			len += 8;
		}
	};
	const bit = () => {
		fill();
		const i = buf;
		buf = (buf << 1) & 0xffff;
		len--;
		return (i >> 15) & 1;
	};
	const byte = () => {
		fill();
		const i = buf;
		buf = (buf << 8) & 0xffff;
		len -= 8;
		return (i >> 8) & 0xff;
	};
	const freq = new Uint32Array(T + 1),
		prnt = new Int32Array(T + NC),
		son = new Int32Array(T);
	for (let i = 0; i < NC; i++) {
		freq[i] = 1;
		son[i] = i + T;
		prnt[i + T] = i;
	}
	for (let i = 0, j = NC; j <= R; i += 2, j++) {
		freq[j] = freq[i] + freq[i + 1];
		son[j] = i;
		prnt[i] = prnt[i + 1] = j;
	}
	freq[T] = 0xffff;
	prnt[R] = 0;
	const reconst = () => {
		let j = 0;
		for (let i = 0; i < T; i++)
			if (son[i] >= T) {
				freq[j] = (freq[i] + 1) >> 1;
				son[j] = son[i];
				j++;
			}
		for (let i = 0, j2 = NC; j2 < T; i += 2, j2++) {
			const f = (freq[j2] = freq[i] + freq[i + 1]);
			let k = j2 - 1;
			while (f < freq[k]) k--;
			k++;
			freq.copyWithin(k + 1, k, j2);
			freq[k] = f;
			son.copyWithin(k + 1, k, j2);
			son[k] = i;
		}
		for (let i = 0; i < T; i++) {
			const k = son[i];
			if (k >= T) prnt[k] = i;
			else prnt[k] = prnt[k + 1] = i;
		}
	};
	const update = (c0) => {
		if (freq[R] === MAX) reconst();
		let c = prnt[c0 + T];
		do {
			const k = ++freq[c];
			let l = c + 1;
			if (k > freq[l]) {
				while (k > freq[++l]);
				l--;
				freq[c] = freq[l];
				freq[l] = k;
				const i = son[c];
				prnt[i] = l;
				if (i < T) prnt[i + 1] = l;
				const j = son[l];
				son[l] = i;
				prnt[j] = c;
				if (j < T) prnt[j + 1] = c;
				son[c] = j;
				c = l;
			}
		} while ((c = prnt[c]) !== 0);
	};
	const decodeChar = () => {
		let c = son[R];
		while (c < T) c = son[c + bit()];
		c -= T;
		update(c);
		return c;
	};
	const decodePos = () => {
		let i = byte();
		const c = dCode[i] << 6;
		let j = dLen[i] - 2;
		while (j--) i = (i << 1) + bit();
		return c | (i & 0x3f);
	};
	const text = new Uint8Array(N).fill(0x20);
	let r = N - F;
	const out = new Uint8Array(size);
	for (let n = 0; n < size; ) {
		const c = decodeChar();
		if (c < 256) {
			out[n++] = c;
			text[r++] = c;
			r &= N - 1;
		} else {
			const i = (r - decodePos() - 1) & (N - 1),
				j = c - 255 + TH;
			for (let k = 0; k < j && n < size; k++) {
				const v = text[(i + k) & (N - 1)];
				out[n++] = v;
				text[r++] = v;
				r &= N - 1;
			}
		}
	}
	return { out, end: pos - Math.floor(len / 8) };
}
