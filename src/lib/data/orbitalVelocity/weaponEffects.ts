import type { DamageType, LinearColor, ParticleStyle, ShotLook } from '$lib/types/orbitalVelocity';

/** Thrown up where a shot lands. */
export const SHOT_SPARKS: ParticleStyle = {
	life: [0.12, 0.45],
	speed: [0.2, 1],
	spread: 1.1,
	size: [1.5, 0.4],
	drag: 2,
	brightness: 1.4,
	heat: 0.6,
	opacity: 0
};

/** Bits of hull knocked loose, which fly further and glow for longer. */
const HULL_CHIPS: ParticleStyle = {
	life: [0.3, 1.1],
	speed: [0.15, 1],
	spread: 1.4,
	size: [1.6, 0.5],
	drag: 1.1,
	brightness: 1.2,
	heat: 0.3,
	opacity: 0
};

/** The dark puff a blast or a gun leaves behind. */
export const BLAST_SMOKE: ParticleStyle = {
	life: [0.5, 1.4],
	speed: [0.05, 0.6],
	spread: Math.PI,
	size: [2, 7],
	drag: 2.4,
	brightness: 0.55,
	heat: 0,
	opacity: 0.75
};

/** Burning pieces thrown out of a blast. */
export const BLAST_EMBERS: ParticleStyle = {
	life: [0.25, 0.95],
	speed: [0.2, 1],
	spread: Math.PI,
	size: [2.2, 0.5],
	drag: 1.8,
	brightness: 1.6,
	heat: 0.7,
	opacity: 0
};

/** Small arcs that jump off whatever an ion or EMP weapon hits. */
const ARC_SPARKS: ParticleStyle = {
	life: [0.08, 0.3],
	speed: [0.4, 1],
	spread: Math.PI,
	size: [1.3, 0.3],
	drag: 4,
	brightness: 1.8,
	heat: 0.85,
	opacity: 0
};

/** Drops that fall off a ball of plasma as it flies, and splash where it lands. */
export const PLASMA_DRIPS: ParticleStyle = {
	life: [0.15, 0.5],
	speed: [0.05, 0.5],
	spread: Math.PI,
	size: [1.8, 0.3],
	drag: 3,
	brightness: 1.3,
	heat: 0.4,
	opacity: 0
};

/** Glowing grit where a cutting beam is at work. */
export const CUTTING_SPARKS: ParticleStyle = {
	life: [0.15, 0.6],
	speed: [0.3, 1],
	spread: 1.3,
	size: [1.2, 0.3],
	drag: 1.5,
	brightness: 1.7,
	heat: 0.8,
	opacity: 0
};

/** What a hit throws up, for each kind of damage. Counts and speeds are for an ordinary shot. */
export const IMPACTS: Record<
	DamageType,
	{
		/** Against a shield, and against a bare hull. */
		shield: ParticleStyle;
		hull: ParticleStyle;
		count: number;
		speed: number;
		/** Mixed into the shot's own color, so slugs spark yellow whatever fired them. */
		tint: LinearColor | null;
	}
> = {
	energy: { shield: SHOT_SPARKS, hull: SHOT_SPARKS, count: 10, speed: 220, tint: null },
	kinetic: { shield: SHOT_SPARKS, hull: HULL_CHIPS, count: 14, speed: 330, tint: [1, 0.75, 0.35] },
	explosive: {
		shield: BLAST_EMBERS,
		hull: BLAST_EMBERS,
		count: 16,
		speed: 260,
		tint: [1, 0.5, 0.15]
	},
	thermal: { shield: PLASMA_DRIPS, hull: PLASMA_DRIPS, count: 18, speed: 170, tint: null },
	emp: { shield: ARC_SPARKS, hull: ARC_SPARKS, count: 22, speed: 380, tint: [0.7, 0.85, 1] }
};

/** How a weapon's shots leave the barrel. Lengths are in units of the flash's own size. */
export interface MuzzleStyle {
	/** The tongue of light out of the barrel. 0 for none. */
	tongue: number;
	/** Light thrown out to both sides, as from a muzzle brake. */
	sides: number;
	/** A ring that opens up around the barrel. */
	ring: boolean;
	/** How white the middle is, 0 to 1. */
	heat: number;
	/** Smoke left drifting at the barrel, in particles for each shot. */
	smoke: number;
	/** Sparks thrown ahead. */
	sparks: number;
}

export const MUZZLES: Record<ShotLook, MuzzleStyle> = {
	bolt: { tongue: 2.4, sides: 0, ring: false, heat: 0.45, smoke: 0, sparks: 0 },
	pulse: { tongue: 1.6, sides: 0, ring: true, heat: 0.6, smoke: 0, sparks: 0 },
	slug: { tongue: 1.8, sides: 1.1, ring: false, heat: 0.9, smoke: 1, sparks: 2 },
	shell: { tongue: 3.2, sides: 2, ring: true, heat: 0.9, smoke: 7, sparks: 8 },
	rail: { tongue: 6, sides: 0, ring: true, heat: 1, smoke: 0, sparks: 10 },
	dark: { tongue: 1.2, sides: 0, ring: false, heat: 0, smoke: 5, sparks: 0 },
	hot: { tongue: 1.6, sides: 0.9, ring: false, heat: 0.35, smoke: 2, sparks: 4 },
	plasma: { tongue: 1.2, sides: 0, ring: true, heat: 0.5, smoke: 0, sparks: 6 },
	ion: { tongue: 1, sides: 0.9, ring: true, heat: 0.8, smoke: 0, sparks: 5 },
	flak: { tongue: 1.6, sides: 1.3, ring: false, heat: 0.9, smoke: 3, sparks: 3 },
	rocket: { tongue: 0, sides: 0, ring: false, heat: 0.5, smoke: 4, sparks: 0 },
	missile: { tongue: 0, sides: 0, ring: false, heat: 0.5, smoke: 5, sparks: 0 },
	torpedo: { tongue: 0, sides: 0, ring: true, heat: 0.4, smoke: 10, sparks: 0 },
	bomb: { tongue: 0, sides: 0, ring: false, heat: 0.3, smoke: 0, sparks: 0 },
	mine: { tongue: 0, sides: 0, ring: false, heat: 0.3, smoke: 0, sparks: 0 },
	beam: { tongue: 1.4, sides: 0, ring: false, heat: 0.7, smoke: 0, sparks: 0 },
	lance: { tongue: 2.6, sides: 0, ring: true, heat: 1, smoke: 0, sparks: 6 },
	mining: { tongue: 1, sides: 0, ring: false, heat: 0.6, smoke: 0, sparks: 0 },
	grab: { tongue: 0, sides: 0, ring: false, heat: 0, smoke: 0, sparks: 0 },
	repulsor: { tongue: 0, sides: 0, ring: true, heat: 0.2, smoke: 0, sparks: 0 },
	phase: { tongue: 0.8, sides: 0, ring: true, heat: 0.4, smoke: 0, sparks: 3 },
	flechette: { tongue: 1.4, sides: 0.5, ring: false, heat: 0.8, smoke: 0, sparks: 1 },
	melt: { tongue: 1.6, sides: 0, ring: false, heat: 0.9, smoke: 0, sparks: 0 },
	prism: { tongue: 1.2, sides: 0, ring: true, heat: 1, smoke: 0, sparks: 0 },
	needle: { tongue: 2.2, sides: 0, ring: false, heat: 0.8, smoke: 0, sparks: 0 },
	helix: { tongue: 1.2, sides: 0.6, ring: false, heat: 0.6, smoke: 0, sparks: 0 },
	tractor: { tongue: 0, sides: 0, ring: true, heat: 0.2, smoke: 0, sparks: 0 },
	repair: { tongue: 0, sides: 0, ring: true, heat: 0.3, smoke: 0, sparks: 0 },
	drone: { tongue: 0, sides: 0, ring: false, heat: 0.2, smoke: 0, sparks: 0 }
};
