import { afterPaint } from '$lib/client/afterPaint';
import { ARTIFACT_IDS, ARTIFACT_MAKERS, ARTIFACTS } from '$lib/data/orbitalVelocity/artifacts';
import type { ArtifactId } from '$lib/types/orbitalVelocity';
import { Stage } from './stage';

const PIXELS = 256;
/** How much of a picture an artifact's length takes up. */
const SHARE = 0.66;

let made: Promise<Map<ArtifactId, string>> | null = null;

/** A picture of every artifact, drawn the first time they're asked for. Empty where there's no WebGL. */
export function artifactPictures(): Promise<Map<ArtifactId, string>> {
	made ??= drawAll().catch((error) => {
		console.error(error);
		made = null;
		return new Map();
	});
	return made;
}

async function drawAll(): Promise<Map<ArtifactId, string>> {
	const pictures = new Map<ArtifactId, string>();
	await afterPaint();
	const stage = Stage.create(document.createElement('canvas'), true);
	if (!stage) return pictures;
	try {
		await stage.shotModels.start();
		const canvas = document.createElement('canvas');
		canvas.width = canvas.height = PIXELS;
		const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
		for (const id of ARTIFACT_IDS) {
			const length = PIXELS * SHARE;
			const { color } = ARTIFACT_MAKERS[ARTIFACTS[id].maker];
			stage.print(ctx, () => {
				const pose = { heading: 0.32, age: 0, seed: 0.075, lamp: 1, motor: 0 };
				const size = { length, width: length };
				stage.shotModels.add(id, PIXELS / 2, PIXELS / 2, size, color, pose);
				stage.shotModels.draw([-0.45, 0.5, 0.74]);
			});
			pictures.set(id, canvas.toDataURL());
			await afterPaint();
		}
	} finally {
		stage.dispose();
	}
	return pictures;
}
