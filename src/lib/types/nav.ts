export interface NavItem {
	text: string;
	url?: string;
	icon?: string;
	subItems?: NavItem[];
	devOnly?: boolean;
	divider?: boolean;
}
