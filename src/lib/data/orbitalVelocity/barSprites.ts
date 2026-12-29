/** Letters and numbers for signs, five pixels wide and tall. Each number is a row, read as bits. */
export const SIGN_LETTERS: Record<string, number[]> = {
	A: [14, 17, 31, 17, 17],
	B: [30, 17, 30, 17, 30],
	C: [15, 16, 16, 16, 15],
	D: [30, 17, 17, 17, 30],
	E: [31, 16, 30, 16, 31],
	F: [31, 16, 30, 16, 16],
	G: [15, 16, 19, 17, 15],
	H: [17, 17, 31, 17, 17],
	I: [14, 4, 4, 4, 14],
	J: [7, 1, 1, 17, 14],
	K: [17, 18, 28, 18, 17],
	L: [16, 16, 16, 16, 31],
	M: [17, 27, 21, 17, 17],
	N: [17, 25, 21, 19, 17],
	O: [14, 17, 17, 17, 14],
	P: [30, 17, 30, 16, 16],
	Q: [14, 17, 21, 18, 13],
	R: [30, 17, 30, 18, 17],
	S: [15, 16, 14, 1, 30],
	T: [31, 4, 4, 4, 4],
	U: [17, 17, 17, 17, 14],
	V: [17, 17, 17, 10, 4],
	W: [17, 17, 21, 27, 17],
	X: [17, 10, 4, 10, 17],
	Y: [17, 10, 4, 4, 4],
	Z: [31, 2, 4, 8, 31],
	'0': [14, 19, 21, 25, 14],
	'1': [4, 12, 4, 4, 14],
	'2': [30, 1, 14, 16, 31],
	'3': [30, 1, 14, 1, 30],
	'4': [18, 18, 31, 2, 2],
	'5': [31, 16, 30, 1, 30],
	'6': [14, 16, 30, 17, 14],
	'7': [31, 1, 2, 4, 4],
	'8': [14, 17, 14, 17, 14],
	'9': [14, 17, 15, 1, 14],
	'.': [0, 0, 0, 0, 4],
	'-': [0, 0, 14, 0, 0]
};

/** What stands on a table, drawn in letters that `barPatron.ts` has the colors for. */
export const TABLE_THINGS = {
	glass: [
		'.......y',
		'......y.',
		'w.....yw',
		'wllllllw',
		'.wLLLLw.',
		'..wLLw..',
		'...ww...',
		'...ww...',
		'...ww...',
		'..wwww..'
	],
	mug: [
		'.ffffff..',
		'ffffffff.',
		'gLLLLLgg.',
		'gLlLLLg.g',
		'gLlLLLg.g',
		'gLlLLLg.g',
		'gLlLLLgg.',
		'gLLLLLg..',
		'ggggggg..'
	],
	bottle: [
		'..kk...',
		'..gg...',
		'..gg...',
		'..gg...',
		'.gLLg..',
		'gLlLLg.',
		'gLlLLg.',
		'gwwwwg.',
		'gwrrwg.',
		'gwwwwg.',
		'gLlLLg.',
		'gggggg.'
	],
	toolkit: [
		'.....kkkkkk.....',
		'....k......k....',
		'rrrrrrrrrrrrrrrr',
		'rRRRRRRRRRRRRRRr',
		'rRRRRRwwRRRRRRRr',
		'kkkkkkwwkkkkkkkk',
		'rrrrrrrrrrrrrrrr',
		'rrrrrrrrrrrrrrrr',
		'kkkkkkkkkkkkkkkk'
	],
	papers: [
		'...wwwwwwww.....',
		'..wkkkkkkw......',
		'..wwwwwwwwwwww..',
		'.wkkkkwwkkkkkw..',
		'.wwwwwwwwwwwwww.',
		'wkkkkkkwwkkkkw..',
		'wwwwwwwwwwwwww..',
		'dddddddddddddd..'
	],
	box: [
		'...kkkkkkkk...',
		'..k........k..',
		'llllllllllllll',
		'wwwwwwwwwwwwww',
		'cccccccccccccc',
		'cCCCCCCCCCCCCc',
		'cCCwwCCCCCCCCc',
		'cCCCCwwCCCCCCc',
		'cCCCCCCCCCCCCc',
		'cccccccccccccc'
	],
	coffees: [
		'..w......w....',
		'...w......w...',
		'..w......w....',
		'wwwwww.wwwwww.',
		'wddddw.wddddw.',
		'wwwwwwwwwwwwww',
		'wwwwww.wwwwww.',
		'.wwww...wwww..'
	]
} as const;

export type TableThing = keyof typeof TABLE_THINGS;

/** The robot behind every bar, the small one of the two that `drawKeeper` draws up close. */
export const BARTENDER = [
	'..........kkkkk..........',
	'..........kaaak..........',
	'..........kkkkk..........',
	'...........ksk...........',
	'.......kkkkkkkkkkk.......',
	'......knHHHHHMMMMck......',
	'.....knHHHMMMMMMMMck.....',
	'...kkknHkkkkkkkkkmckkk...',
	'..knHkHkfffffffffkmkMck..',
	'..knMkHkfffffffffkmkmck..',
	'..knMkHkfffffffffkmkmck..',
	'..knMkHkfffffffffkmkmck..',
	'...kkkMkfffffffffkmkkk...',
	'.....knMkkkkkkkkkmck.....',
	'......knMMMMmmmmsck......',
	'.......kkkkkkkkkkk.......',
	'..........kmmmk..........',
	'....kkkkkkksssskkkkkkk...',
	'...knHHkHHvbwwbvMmkMmck..',
	'..knHHMkHHvwbbwvMmkMMmck.',
	'..knHMMkHHvvwwvvMmkMmmck.',
	'...knMkkHMvvwwvvMmkkmck..',
	'...kMmkkHMvvvvvvMmkkMmk..',
	'..kMmk.kHMvvllvvMmk.kMmk.',
	'..kMmk.kHMvvvvvvMmk.kMmk.',
	'..kMmk.kHMvvllvvMmk.kMmk.',
	'..kMmk.kHMvvvvvvMmk.kMmk.',
	'..kMmk.kHMvvvvvvMmk.kMmk.',
	'...kwwkkHMvvllvvMmkkwwk..',
	'...kwwkkHMvvvvvvMmkkwwk..',
	'.......kHMvvvvvvMmk......',
	'.......kHMvvvvvvMmk......',
	'.......kHMvvvvvvMmk......',
	'.......kHMvvvvvvMmk......',
	'.......kHMvvvvvvMmk......',
	'.......kHMvvvvvvMmk......',
	'.......kHMvvvvvvMmk......'
];

/** Someone in the room, seen from above and a little to the side: shell, visor and suit, each lit from the left. */
export const GUEST = [
	'....kkkkk....',
	'...kSSSSsk...',
	'..kSssssstk..',
	'..kSvvvvvtk..',
	'..ksvVvvvtk..',
	'..kssvvvttk..',
	'...ksssttk...',
	'...kkcctkk...',
	'..kCcccccdk..',
	'.kCccccccddk.',
	'.kCcccccdddk.',
	'.kCckccckddk.',
	'.kCckccckddk.',
	'..kkkcccdkk..',
	'...kccckdk...',
	'...kcckkdk...',
	'...kcck.kdk..',
	'...kkkk.kkk..'
];
/** Where the legs of a `GUEST` start, which nobody sitting shows. */
export const GUEST_LEGS = 14;

/** A ship over the card table. */
export const CARD_SHIP = [
	'#..........',
	'##..###....',
	'#########..',
	'###########',
	'..#####....',
	'.###.......'
];
