export interface NavItem {
	text: string;
	url?: string;
	icon?: string;
	subItems?: NavItem[];
	devOnly?: boolean;
	/** A link in a dev-only group whose page stays open to everyone. */
	publicPage?: boolean;
	divider?: boolean;
}
