import { navItems } from '$lib/data/nav/navItems';
import { buildSiteMap } from '$lib/server/siteMap';
import type { LinkItem, LinkSection } from '$lib/types/links';

/** Groups public pages under their nav category; linked sub-pages join their parent's category. */
export function load() {
	const pages = buildSiteMap().filter(
		(r) =>
			(r.status === 'nav' || r.status === 'linked') &&
			r.name &&
			!r.dynamic &&
			!r.noindex &&
			!r.devOnly &&
			r.path !== '/' &&
			r.path !== '/links'
	);

	const groups = navItems
		.filter((item) => item.subItems && !item.devOnly)
		.map((item) => ({
			title: item.text,
			roots: item.subItems!.flatMap((sub) => (sub.url ? [sub.url] : [])),
			links: [] as LinkItem[]
		}));
	const other: LinkSection = { title: 'Other', links: [] };

	for (const page of pages) {
		const group = groups.find((g) =>
			g.roots.some((root) => page.path === root || page.path.startsWith(root + '/'))
		);
		(group ?? other).links.push({ label: page.name!, href: page.path });
	}

	const order = (group: (typeof groups)[number], href: string) =>
		group.roots.findIndex((root) => href === root || href.startsWith(root + '/'));
	for (const group of groups) {
		group.links.sort(
			(a, b) => order(group, a.href) - order(group, b.href) || a.href.localeCompare(b.href)
		);
	}

	const siteMap: LinkSection[] = [...groups, other]
		.filter((g) => g.links.length)
		.map(({ title, links }) => ({ title, links }));

	return { siteMap };
}
