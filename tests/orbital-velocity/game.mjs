import assert from 'node:assert/strict';
import { after } from 'node:test';
import { fileURLToPath } from 'node:url';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { createServer } from 'vite';

// Use the real TypeScript, JSON, import.meta.glob and Svelte compiler. No app
// config, .env, listening socket, file watcher, or connection to the site's DB.
const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));
const storagePath = path('./storage.mjs');
const databasePath = path('./database.mjs');
const kit = {
	'$env/dynamic/private': "export const env = { AUTH_SECRET: 'tests' };",
	'$env/static/private': 'export const DATABASE_URL = "";',
	// Production rules matter here. Dev mode allows refitting in flight.
	'$app/environment': 'export const dev = false, browser = false, version = String(Date.now());',
	'$app/state':
		'export const page = { url: new URL("https://example.invalid/orbital-velocity"), params: {}, data: {} };',
	'$app/navigation':
		'export const goto = async () => {}, invalidate = async () => {}, afterNavigate = () => {};'
};
const vite = await createServer({
	root: path('../../'),
	configFile: false,
	cacheDir: 'node_modules/.vite-orbital-velocity-tests',
	logLevel: 'error',
	envDir: false,
	appType: 'custom',
	server: { middlewareMode: true, hmr: false, ws: false, watch: null },
	optimizeDeps: { noDiscovery: true, include: [] },
	resolve: {
		alias: {
			'$lib/server/games/saves': storagePath,
			'$lib/server/games/options': storagePath,
			'$lib/server/db': databasePath,
			'$lib/server/migrate': databasePath,
			$lib: path('../../src/lib')
		}
	},
	plugins: [
		{
			name: 'orbital-velocity-environment',
			resolveId(id) {
				if (Object.hasOwn(kit, id)) return '\0' + id;
			},
			load(id) {
				if (id.startsWith('\0')) return kit[id.slice(1)];
			}
		},
		svelte({ configFile: false })
	]
});
after(() => vite.close());

const load = (file) => vite.ssrLoadModule(file);
export const { render } = await load('svelte/server');
export const data = (file) => load('/src/lib/data/orbitalVelocity/' + file + '.ts');
export const logic = (file) => load('/src/lib/orbitalVelocity/' + file + '.ts');
export const page = (file) => load('/src/routes/orbital-velocity/' + file);
export const api = (name) => load('/src/routes/api/orbital-velocity/' + name + '/+server.ts');
export const server = (file) => load('/src/lib/server/games/' + file + '.ts');
export const { env } = await load('$env/dynamic/private');
export const { storage } = await load('/tests/orbital-velocity/storage.mjs');
export const { database } = await load('/tests/orbital-velocity/database.mjs');

export function ship(changes = {}) {
	return {
		shipClass: 'shuttle',
		x: 0,
		y: 0,
		vx: 0,
		vy: 0,
		angle: 0,
		thrust: false,
		retro: false,
		boost: false,
		landed: null,
		jumping: false,
		...changes
	};
}

export function close(actual, expected, tolerance = 1e-8) {
	assert.ok(
		Math.abs(actual - expected) <= tolerance,
		`expected ${expected} +/- ${tolerance}, got ${actual}`
	);
}
