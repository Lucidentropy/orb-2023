export interface AnalyticsCount {
	name: string;
	views: number;
	visitors: number;
}

export interface AnalyticsPage extends AnalyticsCount {
	title: string;
	/** Views in the previous period. */
	previous: number;
}

export interface AnalyticsTotals {
	views: number;
	visitors: number;
	pagesPerVisitor: number | null;
	bounceRate: number | null;
	returningRate: number | null;
	returning: number;
	/** Visitors whose browser said whether it had been here before. */
	known: number;
}

/** One bar of the main chart: an hour, a day or a month. */
export interface AnalyticsBucket {
	label: string;
	views: number;
	visitors: number;
	previousViews: number;
	previousVisitors: number;
	pagesPerVisitor: number | null;
	bounceRate: number | null;
	returningRate: number | null;
}

export interface AnalyticsDay {
	day: string;
	views: number;
	visitors: number;
}

export interface AnalyticsFlow {
	from: string;
	to: string;
	count: number;
}

export interface AnalyticsHit {
	at: string;
	path: string;
	referrer: string | null;
	browser: string;
	os: string;
	screen: string;
	language: string | null;
	country: string | null;
	entry: boolean;
	returning: boolean | null;
}

export interface AnalyticsLive {
	/** Visitors seen in the last five minutes. */
	active: number;
	/** Pageviews per minute for the last 30 minutes, oldest first. */
	minutes: number[];
	recent: AnalyticsHit[];
}

export interface AnalyticsRecords {
	views: number;
	visitors: number;
	days: number;
	since: string | null;
	bestDay: { day: string; views: number } | null;
}

export interface AnalyticsStats {
	days: number;
	/** Covers everything since the first hit, so there is no previous period. */
	all: boolean;
	/** What one bar of the timeline stands for. */
	unit: 'hour' | 'day' | 'month';
	current: AnalyticsTotals;
	previous: AnalyticsTotals;
	timeline: AnalyticsBucket[];
	/** Pageviews by ISO weekday (Monday first) and hour. */
	week: number[][];
	year: AnalyticsDay[];
	pages: AnalyticsPage[];
	sections: AnalyticsCount[];
	sources: AnalyticsCount[];
	referrers: AnalyticsCount[];
	landing: AnalyticsCount[];
	exits: AnalyticsCount[];
	flows: AnalyticsFlow[];
	depth: AnalyticsCount[];
	browsers: AnalyticsCount[];
	systems: AnalyticsCount[];
	screens: AnalyticsCount[];
	languages: AnalyticsCount[];
	countries: AnalyticsCount[];
	records: AnalyticsRecords;
}

export interface HitInput {
	path: string;
	title: string;
	referrer: string;
	width: number;
	language: string;
	entry: boolean;
	returning: boolean | null;
	host: string;
	ip: string;
	userAgent: string;
}

/** Everything the dashboard's Analytics tab shows for one date range. */
export interface AnalyticsPanelData {
	ranges: string[];
	range: string;
	demo: boolean;
	stats: AnalyticsStats;
	live: AnalyticsLive;
}
