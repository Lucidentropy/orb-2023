import { android, barChart, car, database, film, history, sitemap, tasks, users } from 'svelte-awesome/icons';

export const DASHBOARD_TABS = [
	{ href: '/admin/dashboard/analytics', label: 'Analytics', icon: barChart },
	{ href: '/admin/dashboard/users', label: 'Users', icon: users },
	{ href: '/admin/dashboard/audit', label: 'Audit log', icon: history },
	{ href: '/admin/dashboard/cache', label: 'Cache', icon: database },
	{ href: '/admin/dashboard/jobs', label: 'Jobs', icon: tasks },
	{ href: '/admin/dashboard/orbot', label: 'Orbot', icon: android },
	{ href: '/admin/dashboard/gta', label: 'GTA crew', icon: car },
	{ href: '/admin/dashboard/pogotron', label: 'Pogotron', icon: film },
	{ href: '/admin/dashboard/sitemap', label: 'Site map', icon: sitemap }
];
