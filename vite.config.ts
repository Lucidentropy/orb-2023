import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import type { IncomingMessage } from 'node:http';
import type { Duplex } from 'node:stream';
import { defineConfig, type Plugin } from 'vite';
import { gameStyles } from './vite.gameStyles';

type UpgradeListener = (req: IncomingMessage, socket: Duplex, head: Buffer) => void;

/** Hands /ws/games/ sockets to the game hub in dev; production attaches it from the init hook. */
function gameHub(): Plugin {
	return {
		name: 'clanorb-game-hub',
		apply: 'serve',
		configureServer(server) {
			// Vite keeps its HTTP server across config restarts, so the last restart's listener is
			// swapped out. The hub also reads this key to know Vite is handing sockets over.
			const key = Symbol.for('clanorb.gameHubViaVite');
			const slot = globalThis as Record<symbol, UpgradeListener | undefined>;
			const onUpgrade: UpgradeListener = (req, socket, head) => {
				if (!req.url?.startsWith('/ws/games/')) return;
				server
					.ssrLoadModule('/src/lib/server/games/hub.ts')
					.then((hub) => hub.handleGameUpgrade(req, socket, head))
					.catch((err) => {
						console.error('[games] hub failed to load:', err);
						socket.destroy();
					});
			};
			const previous = slot[key];
			if (typeof previous === 'function') server.httpServer?.off('upgrade', previous);
			slot[key] = onUpgrade;
			server.httpServer?.on('upgrade', onUpgrade);
		}
	};
}

/** Saving from the game's tuning panels writes these files, which would otherwise reload it mid-flight. */
function quietGameTuning(): Plugin {
	return {
		name: 'clanorb-quiet-game-tuning',
		apply: 'serve',
		handleHotUpdate: ({ file }) => 
			/\/orbitalVelocity\/(?:codexEdits|ship\w+|weapon\w+|systems\/\w+)\.json$/.test(file) ? [] : undefined
	};
}

export default defineConfig({
	plugins: [tailwindcss(), sveltekit(), gameStyles(), gameHub(), quietGameTuning()],
	// Found late otherwise: Vite re-bundles them on the first page load and reloads mid-hydration,
	// which can leave two copies of Svelte in the browser (effect_orphan errors).
	optimizeDeps: {
		include: [
			'@fortawesome/free-brands-svg-icons',
			'@fortawesome/free-solid-svg-icons',
			'gsap',
			'svelte-awesome',
			'svelte-awesome/components/Icon.svelte',
			'svelte-awesome/icons',
			'webamp'
		]
	},
	server: {
		host: true,
		allowedHosts: ['stage.clanorb.com'],
	},
	build: {
		// The largest chunk is a 3D bundle of about 1240 kB.
		chunkSizeWarningLimit: 1500,
		rollupOptions: {
			onwarn(warning, handler) {
				if (warning.code === 'PLUGIN_WARNING') return;
				handler(warning);
			}
		}
	}
});