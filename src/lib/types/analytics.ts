export interface AnalyticsCount {
	name: string;
	views: number;
	visitors: number;
}

export interface AnalyticsPage extends AnalyticsCount {
	title: string;
}

export interface AnalyticsDay {
	day: string;
	views: number;
	visitors: number;
}

export interface AnalyticsStats {
	days: number;
	views: number;
	visitors: number;
	daily: AnalyticsDay[];
	pages: AnalyticsPage[];
	referrers: AnalyticsCount[];
	browsers: AnalyticsCount[];
	systems: AnalyticsCount[];
	screens: AnalyticsCount[];
}

export interface HitInput {
	path: string;
	title: string;
	referrer: string;
	width: number;
	host: string;
	ip: string;
	userAgent: string;
}
