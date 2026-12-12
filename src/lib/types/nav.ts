export interface NavItem {
	text: string;
	url?: string;
	icon?: string;
	subItems?: NavItem[];
	devOnly?: boolean;
	/** Shown and served only to requests made on the machine running the server. */
	localOnly?: boolean;
	/** A link in a dev-only group whose page stays open to everyone. */
	publicPage?: boolean;
	divider?: boolean;
}
