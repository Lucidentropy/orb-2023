import type {
	ArtifactId,
	ArtifactMakerId,
	LinearColor,
	RegionKind
} from '$lib/types/orbitalVelocity';

export interface ArtifactMaker {
	name: string;
	/** Shown once the pilot has something of theirs. */
	about: string;
	/** Shown once they have all of it. */
	whole: string;
	/** The kinds of region their things turn up in. */
	regions: RegionKind[];
	color: LinearColor;
}

export const ARTIFACT_MAKERS: Record<ArtifactMakerId, ArtifactMaker> = {
	lamplighters: {
		name: 'The Lamplighters',
		about: 'They lit things and left. Every lamp of theirs that has turned up is still on.',
		whole:
			'The lantern dims when the snuffer is near it, and the end of the wick drifts toward a patch of sky with nothing in it. There used to be a star there. They didn’t only light them.',
		regions: ['core', 'maker', 'farm', 'science'],
		color: [1, 0.68, 0.22]
	},
	quiet: {
		name: 'The Quiet',
		about:
			'Nobody knows what they called themselves. Everything they left behind ought to make a sound, and doesn’t.',
		whole:
			'Put all four in one room and you can’t hear your own engines. Whoever they were, they weren’t quiet by nature. They were hiding from something that listens.',
		regions: ['frontier', 'border', 'science'],
		color: [0.35, 0.8, 0.86]
	},
	countkeepers: {
		name: 'The Countkeepers',
		about:
			'They counted everything and wrote none of it down. What’s left is what they counted with.',
		whole:
			'The bob swings toward the ring, the ring turns a notch, and the rods rattle into a new number. It’s lower than the last one. They weren’t adding up. They were counting down.',
		regions: ['military', 'lawless', 'free', 'science'],
		color: [0.86, 0.36, 0.5]
	}
};

export interface Artifact {
	name: string;
	maker: ArtifactMakerId;
	about: string;
}

export const ARTIFACTS: Record<ArtifactId, Artifact> = {
	'cold-lantern': {
		name: 'Cold lantern',
		maker: 'lamplighters',
		about:
			'It’s as bright as a welding torch and cold enough to keep milk in. Nobody has found where the light comes from.'
	},
	'wick-spool': {
		name: 'Spool of wick',
		maker: 'lamplighters',
		about: 'There are eleven kilometers of it. Cut some off, and there are eleven kilometers of it.'
	},
	'caged-star': {
		name: 'Star in a cage',
		maker: 'lamplighters',
		about: 'A light the size of a pea, in a cage made for something bigger. It was bigger once.'
	},
	snuffer: {
		name: 'Snuffer',
		maker: 'lamplighters',
		about: 'For putting out a candle, if the candle is forty meters across. It has been used.'
	},
	'still-bell': {
		name: 'Bell without a clapper',
		maker: 'quiet',
		about:
			'It never had one, and there’s no hook for it either. Hit it and it swings, and that’s all it does.'
	},
	'listening-horn': {
		name: 'Listening horn',
		maker: 'quiet',
		about: 'Hold it to your ear and you hear the room you’re in, a little early.'
	},
	'soft-fork': {
		name: 'Soft fork',
		maker: 'quiet',
		about:
			'A tuning fork as long as your arm. People near it lower their voices, and can’t say why.'
	},
	'sealed-drum': {
		name: 'Sealed drum',
		maker: 'quiet',
		about:
			'There’s something in it. It stops moving when you pick the drum up, and waits for you to put it down.'
	},
	'nothing-weight': {
		name: 'Weight of nothing',
		maker: 'countkeepers',
		about:
			'The mark on it means zero, and that’s what the scales say too. It still takes two people to lift.'
	},
	'day-ring': {
		name: 'Day ring',
		maker: 'countkeepers',
		about: 'There’s a notch for every day. The last nine have been filled in, very neatly.'
	},
	'plumb-bob': {
		name: 'Plumb bob',
		maker: 'countkeepers',
		about: 'It always points the same way. It isn’t down.'
	},
	'counting-rods': {
		name: 'Counting rods',
		maker: 'countkeepers',
		about:
			'Seven rods in a frame. Count them with someone else in the room, and one of you gets six.'
	}
};

export const ARTIFACT_IDS = Object.keys(ARTIFACTS) as ArtifactId[];
export const MAKER_IDS = Object.keys(ARTIFACT_MAKERS) as ArtifactMakerId[];

export const isArtifact = (value: unknown): value is ArtifactId =>
	typeof value === 'string' && Object.hasOwn(ARTIFACTS, value);

export const madeBy = (maker: ArtifactMakerId): ArtifactId[] =>
	ARTIFACT_IDS.filter((id) => ARTIFACTS[id].maker === maker);

/** Reads the artifacts in a save. */
export const readArtifacts = (value: unknown): ArtifactId[] =>
	Array.isArray(value) ? [...new Set(value.filter(isArtifact))] : [];

/** What a pilot could still find in a kind of region, or anywhere without one. */
export const artifactsLeft = (held: ArtifactId[], region: RegionKind | null): ArtifactId[] =>
	ARTIFACT_IDS.filter(
		(id) =>
			!held.includes(id) &&
			(!region || ARTIFACT_MAKERS[ARTIFACTS[id].maker].regions.includes(region))
	);
