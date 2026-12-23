import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const vite = fileURLToPath(new URL('../node_modules/vite/bin/vite.js', import.meta.url));

const dev = spawn(process.execPath, [vite, 'dev', ...process.argv.slice(2)], {
	cwd: root,
	stdio: 'inherit'
});

// Piped rather than sharing the terminal, so only the dev server gets Vite's keyboard shortcuts.
const play = spawn(process.execPath, [vite, 'dev', '--config', 'vite.play.config.ts'], {
	cwd: root,
	stdio: ['ignore', 'pipe', 'pipe'],
	env: { ...process.env, FORCE_COLOR: process.stdout.isTTY ? '1' : '0' }
});

for (const [from, to] of [
	[play.stdout, process.stdout],
	[play.stderr, process.stderr]
]) {
	createInterface({ input: from }).on('line', (line) => {
		if (line.trim()) to.write(`[play] ${line}\n`);
	});
}

play.on('exit', (code) => {
	if (code) console.error('[play] stopped; the dev server is still running');
});

dev.on('exit', (code) => {
	play.kill();
	process.exit(code ?? 0);
});

// Ctrl+C reaches the dev server by itself; its exit then stops play.
process.on('SIGINT', () => {});
process.on('SIGTERM', () => dev.kill());
