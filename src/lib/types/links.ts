export interface LinkItem {
	label: string;
	href: string;
	note?: string;
}

export interface LinkSection {
	title: string;
	description?: string;
	links: LinkItem[];
}
