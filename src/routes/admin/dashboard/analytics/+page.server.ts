import { analyticsPanel } from '$lib/server/admin/analyticsPanel';

export const load = async ({ url }) => ({ analytics: await analyticsPanel(url) });
