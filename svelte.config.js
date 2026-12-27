import adapter from '@sveltejs/adapter-node'; // swtiched from adapter-auto for heroku compatibility
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	kit: {
		adapter: adapter(),
		// isCrossSiteForm in src/lib/server/crossSite.ts checks this instead.
		csrf: { trustedOrigins: ['*'] },
		// Pages are matched on the server, so the browser's code doesn't list hidden ones.
		router: { resolution: 'server' },
		alias: {
			$lib: resolve(__dirname, 'src/lib/'),
			$db: resolve(__dirname, 'src/db/'),
			$models: resolve(__dirname, 'src/models/'),
			$routes: resolve(__dirname, 'src/routes/'),
			$store: resolve(__dirname, 'src/store/'),
			$styles: resolve(__dirname, 'src/styles/'),
			$static: resolve(__dirname, 'static'),
			$themes: resolve(__dirname, 'src/themes/')
		}
	}
};

export default config;
