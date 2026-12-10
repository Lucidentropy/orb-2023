import { fail, redirect } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth/guards';
import { audit } from '$lib/server/audit';
import { pageNumber } from '$lib/server/inputs';
import {
	leaveOrbotGuild,
	orbotStatus,
	restartOrbot,
	setOrbotRecording,
	startOrbot,
	stopOrbot
} from '$lib/server/orbot/client';
import { orbotGuildSummary, orbotMembers } from '$lib/server/orbot/guild';
import { ORBOT_TABS, type OrbotTab } from '$lib/data/admin/orbot';

const PAGE_SIZE = 25;

export const load = async ({ url, depends }) => {
	depends('orbot:status');
	const tabParam = url.searchParams.get('tab');
	const tab: OrbotTab = ORBOT_TABS.find((t) => t.id === tabParam)?.id ?? 'overview';
	const q = (url.searchParams.get('q') ?? '').trim().slice(0, 100);
	const requestedPage = pageNumber(url.searchParams.get('page'));
	const guild = orbotGuildSummary();
	const { members, total } =
		tab === 'members'
			? await orbotMembers({ search: q, page: requestedPage, pageSize: PAGE_SIZE })
			: { members: [], total: 0 };
	const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
	if (guild && tab === 'members' && requestedPage > pages) {
		const canonical = new URL(url);
		canonical.searchParams.set('page', String(pages));
		redirect(303, canonical.pathname + canonical.search);
	}
	return {
		tab,
		status: orbotStatus(),
		guild,
		q,
		page: requestedPage,
		pages,
		pageSize: PAGE_SIZE,
		total,
		members
	};
};

export const actions = {
	start: async (event) => {
		requireRole(event, 'admin');
		const refused = await startOrbot('admin');
		if (refused) return fail(409, { message: refused });
		await audit(event, { action: 'admin_orbot_started', target: null });
		return { done: 'Connecting to Discord.' };
	},

	stop: async (event) => {
		requireRole(event, 'admin');
		const refused = await stopOrbot();
		if (refused) return fail(409, { message: refused });
		await audit(event, { action: 'admin_orbot_stopped', target: null });
		return { done: 'Orbot is offline.' };
	},

	restart: async (event) => {
		requireRole(event, 'admin');
		const refused = await restartOrbot();
		if (refused) return fail(409, { message: refused });
		await audit(event, { action: 'admin_orbot_restarted', target: null });
		return { done: 'Reconnecting to Discord.' };
	},

	leave: async (event) => {
		requireRole(event, 'admin');
		const id = String((await event.request.formData()).get('id') ?? '');
		const result = await leaveOrbotGuild(id);
		if ('refused' in result) return fail(409, { message: result.refused });
		await audit(event, {
			action: 'admin_orbot_left_server',
			target: null,
			details: { server: result.left, id }
		});
		return { done: `Orbot left ${result.left}.` };
	},

	record: async (event) => {
		requireRole(event, 'admin');
		const on = (await event.request.formData()).get('on') === 'on';
		setOrbotRecording(on);
		if (on) await audit(event, { action: 'admin_orbot_recording', target: null });
		return { done: on ? 'Recording every event for up to 15 minutes.' : 'Stopped recording.' };
	}
};
