import { defineConfig, mergeConfig, type Plugin } from 'vite';
import base from './vite.config';

/** Refuses Vite's own socket. Left unanswered, it makes the browser hold back the game's socket. */
function refuseViteSocket(): Plugin {
	return {
		name: 'clanorb-refuse-vite-socket',
		configureServer(server) {
			server.httpServer?.on('upgrade', (req, socket) => {
				if (req.headers['sec-websocket-protocol']?.startsWith('vite-')) socket.destroy();
			});
		}
	};
}

/** Dev server for playing while the code changes: open pages stay put until refreshed by hand. */
export default mergeConfig(
	base,
	defineConfig({
		cacheDir: 'node_modules/.vite-play',
		plugins: [refuseViteSocket()],
		server: { port: 5175, strictPort: true, hmr: false, ws: false }
	})
);
