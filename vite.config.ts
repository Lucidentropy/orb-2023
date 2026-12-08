import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [tailwindcss(), sveltekit()],
	// Found late otherwise: Vite re-bundles them on the first page load and reloads mid-hydration,
	// which can leave two copies of Svelte in the browser (effect_orphan errors).
	optimizeDeps: {
		include: ['svelte-awesome/components/Icon.svelte', 'svelte-awesome/icons', 'webamp']
	},
	server: {
		host: '0.0.0.0',
		allowedHosts: ['stage.clanorb.com'],
	},
	build: {
		rollupOptions: {
			onwarn(warning, handler) {
				if (warning.code === 'PLUGIN_WARNING') return;
				handler(warning);
			}
		}
	}
});