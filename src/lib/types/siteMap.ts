export type SiteMapStatus = 'nav' | 'linked' | 'unlinked' | 'redirect';

export interface SiteMapRoute {
	path: string;
	dynamic: boolean;
	status: SiteMapStatus;
	title: string | null;
	redirectTo: string | null;
	files: string[];
	referencedBy: string[];
}

export interface SiteMapNode {
	segment: string;
	path: string;
	route: SiteMapRoute | null;
	children: SiteMapNode[];
}
