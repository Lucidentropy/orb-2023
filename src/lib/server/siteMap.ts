import { navItems } from '$lib/data/nav/navItems';
import { pageTitle } from '$lib/site';
import type { SiteMapNode, SiteMapRoute, SiteMapStatus } from '$lib/types/siteMap';

const routeFiles = import.meta.glob<string>('/src/routes/**/+page.{svelte,ts,server.ts}', {
	query: '?raw',
	import: 'default',
	eager: true
});

const sourceFiles = import.meta.glob<string>(
	['/src/**/*.{svelte,ts,js}', '!/src/lib/data/**', '!/src/routes/admin/dashboard/sitemap/SiteMap.svelte'],
	{ query: '?raw', import: 'default', eager: true }
);

const NAV_FILE = '/src/routes/Nav.svelte';

function escapeRegex(text: string) {
	return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function dirToPath(dir: string) {
	const segments = dir.split('/').filter((s) => s && !/^\(.+\)$/.test(s));
	return '/' + segments.join('/');
}

// Static routes match the exact literal; dynamic ones match the static prefix followed by a template expression.
function referencePattern(path: string) {
	const quote = '["\'`]';
	const paramIndex = path.indexOf('[');
	if (paramIndex === -1) return new RegExp(`${quote}${escapeRegex(path)}(?=["'\`?#])`);
	return new RegExp(`${quote}${escapeRegex(path.slice(0, paramIndex))}\\$\\{`);
}

/** Builds a list of every page route by scanning src/routes, with nav and link usage. */
export function buildSiteMap(): SiteMapRoute[] {
	const dirs = new Map<string, string[]>();
	for (const file of Object.keys(routeFiles)) {
		const dir = file.slice('/src/routes'.length, file.lastIndexOf('/'));
		dirs.set(dir, [...(dirs.get(dir) ?? []), file]);
	}

	const routeDirs = [...dirs.keys()].sort((a, b) => b.length - a.length);
	const ownerOf = (file: string) => {
		const dir = file.slice('/src/routes'.length, file.lastIndexOf('/'));
		return routeDirs.find((r) => dir === r || dir.startsWith(r + '/')) ?? null;
	};

	const navEntries = navItems.flatMap((item) =>
		[item, ...(item.subItems ?? [])].map((entry) => ({
			url: entry.url,
			devOnly: (!!item.devOnly && !entry.publicPage) || !!entry.localOnly || !!entry.permission
		}))
	);

	const routes = [...dirs.entries()].map(([dir, files]): SiteMapRoute => {
		const path = dirToPath(dir);
		const sources = files.map((f) => routeFiles[f]);
		const svelte = files.find((f) => f.endsWith('.svelte'));
		const meta = svelte ? routeFiles[svelte].match(/<PageMeta\b[^>]*?\/>/)?.[0] : undefined;
		const rawTitle = meta
			?.match(/\btitle=(?:"([^"]*)"|(\{[^\n]*?\})\s)/)
			?.slice(1)
			.find(Boolean);
		const title = meta ? pageTitle(rawTitle) : null;
		const name = rawTitle?.startsWith('{')
			? (rawTitle.match(/\?\?\s*'([^']+)'/)?.[1] ?? null)
			: (rawTitle ?? null);
		const noindex = !!meta && /\bnoindex\b/.test(meta);
		const redirectTo = svelte
			? null
			: (sources
					.map((s) => s.match(/redirect\(\s*\d+\s*,\s*["'`]([^"'`]+)["'`]/)?.[1])
					.find(Boolean) ?? null);

		const pattern = referencePattern(path);
		const referencedBy =
			path === '/'
				? []
				: Object.entries(sourceFiles)
						.filter(([file, src]) => file !== NAV_FILE && ownerOf(file) !== dir && pattern.test(src))
						.map(([file]) => file.slice(1));

		const navEntry = navEntries.find((entry) => entry.url === path);
		const inNav = !!navEntry;
		const devOnly = !!navEntry?.devOnly;
		let status: SiteMapStatus = 'unlinked';
		if (redirectTo) status = 'redirect';
		else if (inNav || path === '/') status = 'nav';
		else if (referencedBy.length) status = 'linked';

		return {
			path,
			dynamic: path.includes('['),
			status,
			title,
			name,
			noindex,
			devOnly,
			redirectTo,
			files: files.map((f) => f.slice(1)),
			referencedBy
		};
	});

	return routes.sort((a, b) => a.path.localeCompare(b.path));
}

/** Nests routes by path segment, adding plain folder nodes for segments that have no page. */
export function buildSiteTree(routes: SiteMapRoute[]): SiteMapNode {
	const root: SiteMapNode = { segment: '/', path: '/', route: null, children: [] };
	for (const route of routes) {
		let node = root;
		for (const segment of route.path.split('/').filter(Boolean)) {
			let child = node.children.find((c) => c.segment === segment);
			if (!child) {
				const path = `${node.path === '/' ? '' : node.path}/${segment}`;
				child = { segment, path, route: null, children: [] };
				node.children.push(child);
			}
			node = child;
		}
		node.route = route;
	}
	return root;
}
