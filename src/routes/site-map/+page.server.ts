import { buildSiteMap, buildSiteTree } from '$lib/server/siteMap';

export function load() {
	const routes = buildSiteMap();
	return { routes, tree: buildSiteTree(routes) };
}
