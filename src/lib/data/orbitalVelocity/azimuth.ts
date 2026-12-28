import { design } from './catalogKit';
import { blade, form, reshape } from './hullForms';
import { block, MIRROR } from './shipParts';
import { beam, blend, fineBoth, type Point } from './solidParts';

/** A polished drop with the pilot near its nose, narrowing to the engine it's wrapped around. */
const CABIN = [
	[0.64, 0.004, -0.028, -0.032, -0.036, 1],
	[0.632, 0.05, 0.005, -0.03, -0.06, 1],
	[0.6, 0.105, 0.045, -0.026, -0.085, 1],
	[0.5, 0.175, 0.105, -0.02, -0.115, 0.96],
	[0.34, 0.225, 0.155, -0.02, -0.14, 0.94],
	[0.14, 0.235, 0.17, -0.02, -0.15, 0.94],
	[-0.12, 0.19, 0.145, -0.018, -0.14, 0.96],
	[-0.38, 0.125, 0.11, -0.01, -0.12, 1],
	[-0.54, 0.115, 0.108, 0, -0.112, 1],
	[-0.72, 0.14, 0.13, 0, -0.13, 1]
];
/** The long hull on each side, which bows outward between its tips. */
const RUNNER = [
	[0.97, 0.006, 0.008, 0, -0.01],
	[0.86, 0.02, 0.022, 0, -0.03],
	[0.6, 0.036, 0.034, 0, -0.052],
	[0.2, 0.05, 0.044, 0, -0.066],
	[-0.2, 0.062, 0.056, 0, -0.074],
	[-0.6, 0.072, 0.068, 0, -0.072],
	[-0.76, 0.06, 0.06, 0, -0.06]
];
const RUNNER_X = 0.45;
const RUNNER_Z = -0.05;

export const azimuth = design(
	'azimuth',
	'Azimuth',
	'meridian',
	3,
	'Spikes',
	'A very fast, very expensive way to move one person and a small parcel. There are no guns on it and nowhere to put any. People ask what’s in the parcel, but they have to catch it first.',
	(k, e) => {
		const { parts, finish } = k;
		const cabin = form(CABIN);
		const runner = form(
			reshape(RUNNER, ([y, wide, top, waist, under]) => [
				y,
				wide,
				top + RUNNER_Z,
				waist + RUNNER_Z,
				under + RUNNER_Z,
				0.9
			]),
			RUNNER_X
		);
		const polish = { gloss: 0.3 };
		const glow = { light: 'steady' } as const;
		const centerHull = cabin.body('hull', {}, polish);

		// The cabin, closed all around but for one small window over the nose.
		parts.push(
			...centerHull,
			cabin.plate('plating', [0.4, 0.505], [52, 128], 0.006),
			cabin.patch('glass', [0.418, 0.487], [57, 123], 0.009, { gloss: 1 }),
			cabin.patch('trim', [0.508, 0.516], [50, 130], 0.004),
			cabin.seam(0.2, [12, 168]),
			cabin.patch('plating', [-0.7, 0.33], [74, 106], 0.004),
			cabin.patch('windows', [-0.66, 0.29], [87.5, 92.5], 0.006, glow),
			cabin.patch('accent', [-0.7, 0.36], [4, 12], 0.004, MIRROR),
			cabin.patch('faction', [-0.32, -0.2], [20, 72], 0.004, MIRROR),
			cabin.patch('trim', [-0.7, 0.45], [-3, 1], 0.005, MIRROR),
			cabin.patch('plating', [-0.68, 0.42], [205, 335], 0.004),
			cabin.seam(-0.46, [12, 168]),
			cabin.hoop('plating', [-0.72, -0.66], 0.008),
			cabin.hoop('trim', [-0.655, -0.64], 0.007),
			...cabin.louvre(6, [-0.62, -0.4], [250, 290])
		);
		// The parcel's hatch, outlined on the right side behind the window.
		parts.push(
			cabin.plate('hull', [-0.16, 0.04], [22, 60], 0.005, { ...polish, mirror: false }),
			cabin.patch('nozzles', [0.012, 0.024], [36, 48], 0.007, { closeUp: true })
		);

		// The runners: slim, polished, with a light along the inside and an engine in each tail.
		parts.push(
			...runner.body('hull', {}, polish),
			runner.patch('plating', [-0.66, 0.5], [70, 110], 0.004),
			runner.patch('windows', [-0.5, 0.62], [160, 170], 0.004, glow),
			runner.patch('accent', [-0.7, 0.3], [-8, 14], 0.004),
			runner.hoop('faction', [0.52, 0.6], 0.004),
			runner.hoop('trim', [0.605, 0.617], 0.005),
			runner.hoop('plating', [-0.76, -0.68], 0.006),
			runner.hoop('trim', [-0.675, -0.66], 0.006),
			runner.patch('plating', [-0.6, 0.4], [215, 325], 0.004),
			...runner.louvre(7, [-0.5, -0.24], [72, 108])
		);

		// Two arched struts a side, thin enough to look too thin.
		const strut = (y: number, sweep: number, inner: number, chord: number) => {
			const at = (t: number, edge: number): Point => [
				blend(inner, RUNNER_X, t),
				y - sweep * t + edge * chord,
				blend(0.02, RUNNER_Z, t) + Math.sin(t * Math.PI) * 0.055
			];
			const row = (edge: number) => [0, 0.33, 0.66, 1].map((t) => at(t, edge));
			const arm = blade({ front: row(0.5), back: row(-0.5), thick: [0.018, 0.014] });
			parts.push(
				arm.body('plating'),
				arm.patch('windows', [0.12, 0.88], [0.16, 0.24], 0.002, 1, glow)
			);
		};
		strut(0.24, 0.16, 0.18, 0.11);
		strut(-0.36, 0.14, 0.1, 0.17);

		// Feed lines tucked under the rear struts, and tiny jets at the tips.
		parts.push(
			beam('trim', [0.12, -0.42, -0.02], [RUNNER_X, -0.55, RUNNER_Z - 0.01], 0.01, 0.01, MIRROR),
			block('nozzles', [RUNNER_X + 0.03, 0.72, RUNNER_Z], [0.012, 0.05, 0.02], fineBoth),
			block('nozzles', [RUNNER_X + 0.068, -0.56, RUNNER_Z], [0.02, 0.05, 0.03], fineBoth)
		);

		return {
			...finish(
				e,
				[
					[0, -0.72, 0, 0.115],
					[RUNNER_X, -0.76, RUNNER_Z, 0.052]
				],
				[],
				[RUNNER_X + 0.066, -0.3, RUNNER_Z]
			),
			centerHull
		};
	}
);
