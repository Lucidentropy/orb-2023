import { buildSiteMap, buildSiteTree } from '$lib/server/siteMap';

export const load = () => {
	const routes = buildSiteMap();
	return { routes, tree: buildSiteTree(routes) };
};
