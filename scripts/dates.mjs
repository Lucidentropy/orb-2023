import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const FILE = `${root}src/lib/data/orbitalVelocity/dates.json`;
const vite = await createServer({
	root,
	configFile: false,
	cacheDir: 'node_modules/.vite-dates',
	logLevel: 'error',
	envDir: false,
	appType: 'custom',
	server: { middlewareMode: true, hmr: false, ws: false, watch: null },
	optimizeDeps: { noDiscovery: true, include: [] },
	resolve: { alias: { $lib: `${root}src/lib` } }
});

const linesOf = (records) =>
	Object.entries(records)
		.map(([id, dates]) => `\n\t\t${JSON.stringify(id)}: ${JSON.stringify(dates)}`)
		.join(',');

try {
	const { broughtUpToDate } = await vite.ssrLoadModule('/src/lib/data/orbitalVelocity/dates.ts');
	const now = `${new Date().toISOString().slice(0, 19)}Z`;
	const { book, changes } = broughtUpToDate(
		JSON.parse(await readFile(FILE, 'utf8')),
		now,
		process.argv.includes('--same')
	);
	const kinds = ['ships', 'systems', 'places'].map(
		(kind) => `\t"${kind}": {${linesOf(book[kind])}\n\t}`
	);
	const removed = book.removed.map((one) => `\n\t\t${JSON.stringify(one)}`).join(',');
	await writeFile(FILE, `{\n${kinds.join(',\n')},\n\t"removed": [${removed}\n\t]\n}\n`);
	for (const [what, names] of Object.entries(changes))
		console.log(`${what} ${names.length}${names.length ? `: ${names.join(', ')}` : ''}`);
} finally {
	await vite.close();
}
