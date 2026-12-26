import { fileURLToPath } from 'node:url';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const kit = {
	'$app/environment': 'export const dev = false, browser = false;',
	'$app/state': 'export const page = { params: {}, data: {} };',
	'$app/navigation': 'export const goto = async () => {}, invalidate = async () => {};'
};
const vite = await createServer({
	root,
	configFile: false,
	cacheDir: 'node_modules/.vite-planet-seed',
	logLevel: 'error',
	envDir: false,
	appType: 'custom',
	server: { middlewareMode: true, hmr: false, ws: false, watch: null },
	optimizeDeps: { noDiscovery: true, include: [] },
	resolve: { alias: { $lib: `${root}src/lib` } },
	plugins: [
		{
			name: 'kit',
			resolveId: (id) => (Object.hasOwn(kit, id) ? '\0' + id : undefined),
			load: (id) => (id.startsWith('\0') ? kit[id.slice(1)] : undefined)
		},
		svelte({ configFile: false })
	]
});

const [given = '', option] = process.argv.slice(2);
try {
	if (given === '--table') {
		const { currentSeedTable } = await vite.ssrLoadModule('/src/lib/orbitalVelocity/lookCode.ts');
		console.log(JSON.stringify(currentSeedTable()));
	} else {
		const { readCreationSeed, readSystemSeed } = await vite.ssrLoadModule(
			'/src/lib/orbitalVelocity/creationSeed.ts'
		);
		const { creationOf, sceneryOf, standardSeed, standardSystemSeed } = await vite.ssrLoadModule(
			'/src/routes/orbital-velocity/creatorRandom.ts'
		);
		const asked = given.includes('?')
			? new URL(given, 'http://localhost').searchParams
			: new URLSearchParams({ [option === '--system' ? 'system' : 'seed']: given });
		const object = readCreationSeed(asked.get('seed') ?? '');
		const around = readSystemSeed(asked.get('system') ?? '');
		const print = (name, seed, settings) =>
			console.log(`${name}: ${seed}\n${JSON.stringify(settings, null, '\t')}\n`);
		const made = object && creationOf(object);
		const scenery = around && sceneryOf(around);
		if (made) print('Object', standardSeed(object), made.look ?? made.tuned);
		if (scenery) print('System', standardSystemSeed(around), scenery);
		if (!made && !scenery) {
			console.error(
				"Usage: node scripts/planet-seed.mjs '<a seed or address from the Planet Creator>' [--system]"
			);
			process.exitCode = 1;
		}
	}
} finally {
	await vite.close();
}
