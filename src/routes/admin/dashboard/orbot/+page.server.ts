import { fail, redirect } from '@sveltejs/kit';
import { requirePermission } from '$lib/server/auth/guards';
import { audit } from '$lib/server/audit';
import { pageNumber } from '$lib/server/inputs';
import {
	leaveOrbotGuild,
	orbotContext,
	orbotGuild,
	orbotStatus,
	restartOrbot,
	setOrbotRecording,
	startOrbot,
	stopOrbot
} from '$lib/server/orbot/client';
import { activityReport, scanHistory, topReactions } from '$lib/server/orbot/activity';
import { orbotGuildSummary, orbotMembers } from '$lib/server/orbot/guild';
import { greeting, sendTest, setGreetingMessage, switchGreeting } from '$lib/server/orbot/greeting';
import { lfgSummary, setLfgChannel } from '$lib/server/orbot/lfg';
import { otherHolder } from '$lib/server/orbot/lease';
import {
	newRelayKey,
	relayPost,
	relaySummary,
	removeRelayKey,
	setRelayChannel
} from '$lib/server/orbot/relay';
import { setReactivate } from '$lib/server/orbot/reactivate';
import { addRoomWord, removeRoomWord, roomWords, setRoomsHub } from '$lib/server/orbot/rooms';
import { ORBOT_TABS, type OrbotTab } from '$lib/data/admin/orbot';
import { FLAG_MESSAGES } from '$lib/data/admin/orbotFlagMessages';
import { isFlag } from '$lib/types/auth';

const PAGE_SIZE = 25;

export const load = async ({ url, depends }) => {
	depends('orbot:status');
	const tabParam = url.searchParams.get('tab');
	const guild = orbotGuildSummary();
	const found = ORBOT_TABS.find((t) => t.id === tabParam);
	// Tabs that need the server are hidden while Orbot isn't connected to it.
	const tab: OrbotTab = found && (guild || !('needsServer' in found)) ? found.id : 'overview';
	const q = (url.searchParams.get('q') ?? '').trim().slice(0, 100);
	const requestedPage = pageNumber(url.searchParams.get('page'));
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
	const discord = orbotGuild();
	const activity =
		tab === 'reactivate' && discord && guild?.reactivate.roleId
			? await activityReport(discord, guild.reactivate.roleId).catch(() => null)
			: null;
	const words = tab === 'custom-vc' ? await roomWords().catch(() => []) : [];
	const greetingSettings = tab === 'greeting' ? await greeting().catch(() => null) : null;
	const lfg = tab === 'lfg' ? await lfgSummary(discord).catch(() => null) : null;
	const relay = tab === 'claude' ? await relaySummary(discord).catch(() => null) : null;
	const emoji = tab === 'server' && guild ? await topReactions(30).catch(() => []) : [];
	return {
		tab,
		activity,
		emoji,
		words,
		greeting: greetingSettings,
		lfg,
		relay,
		status: orbotStatus(),
		elsewhere: await otherHolder().catch(() => null),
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
		requirePermission(event, 'admin.manage');
		const takeOver = (await event.request.formData()).get('takeover') === 'on';
		const refused = await startOrbot('admin', takeOver);
		if (refused) return fail(409, { message: refused });
		await audit(event, {
			action: takeOver ? 'admin_orbot_taken_over' : 'admin_orbot_started',
			target: null
		});
		return {
			done: takeOver
				? 'Connecting to Discord. The other copy goes offline within 30 seconds.'
				: 'Connecting to Discord.'
		};
	},

	stop: async (event) => {
		requirePermission(event, 'admin.manage');
		const refused = await stopOrbot();
		if (refused) return fail(409, { message: refused });
		await audit(event, { action: 'admin_orbot_stopped', target: null });
		return { done: 'Orbot is offline.' };
	},

	restart: async (event) => {
		requirePermission(event, 'admin.manage');
		const refused = await restartOrbot();
		if (refused) return fail(409, { message: refused });
		await audit(event, { action: 'admin_orbot_restarted', target: null });
		return { done: 'Reconnecting to Discord.' };
	},

	leave: async (event) => {
		requirePermission(event, 'admin.manage');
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

	roomsHub: async (event) => {
		requirePermission(event, 'admin.manage');
		const id = String((await event.request.formData()).get('hub') ?? '');
		const guild = orbotGuild();
		if (!guild) return fail(409, { message: "Orbot isn't online here." });
		const refused = await setRoomsHub(guild, id || null);
		if (refused) return fail(400, { message: refused });
		const name = id ? guild.channels.cache.get(id)?.name : null;
		await audit(event, {
			action: 'admin_orbot_rooms_hub',
			target: null,
			details: { channel: name ?? null, id: id || null }
		});
		return { done: name ? `Joining ${name} now makes a room.` : 'Custom rooms are off.' };
	},

	roomWordAdd: async (event) => {
		requirePermission(event, 'admin.manage');
		const word = String((await event.request.formData()).get('word') ?? '').trim();
		const refused = await addRoomWord(word);
		if (refused) return fail(400, { message: refused });
		await audit(event, { action: 'admin_orbot_room_word_added', target: null, details: { word } });
		return { done: `Added ${word}.` };
	},

	roomWordRemove: async (event) => {
		requirePermission(event, 'admin.manage');
		const word = String((await event.request.formData()).get('word') ?? '');
		const refused = await removeRoomWord(word);
		if (refused) return fail(400, { message: refused });
		await audit(event, {
			action: 'admin_orbot_room_word_removed',
			target: null,
			details: { word }
		});
		return { done: `Removed ${word}.` };
	},

	reactivate: async (event) => {
		requirePermission(event, 'admin.manage');
		const form = await event.request.formData();
		const link = String(form.get('link') ?? '')
			.trim()
			.slice(0, 300);
		const roleId = String(form.get('role') ?? '');
		const guild = orbotGuild();
		if (!guild) return fail(409, { message: "Orbot isn't online here." });
		const refused = await setReactivate(guild, link || null, roleId);
		if (refused) return fail(400, { message: refused });
		const role = link ? (guild.roles.cache.get(roleId)?.name ?? null) : null;
		await audit(event, {
			action: 'admin_orbot_reactivate',
			target: null,
			details: { link: link || null, role }
		});
		return { done: role ? `Reacting 👍 to that message now gives ${role}.` : 'Reactivate is off.' };
	},

	lfgChannel: async (event) => {
		requirePermission(event, 'admin.manage');
		const id = String((await event.request.formData()).get('channel') ?? '');
		const ctx = orbotContext();
		if (!ctx) return fail(409, { message: "Orbot isn't online here." });
		const refused = await setLfgChannel(id || null, ctx);
		if (refused) return fail(400, { message: refused });
		const name = id ? (ctx.guild.channels.cache.get(id)?.name ?? null) : null;
		await audit(event, {
			action: 'admin_orbot_lfg_channel',
			target: null,
			details: { channel: name, id: id || null }
		});
		return { done: name ? `LFG is on in #${name}.` : 'LFG is off.' };
	},

	relayChannel: async (event) => {
		requirePermission(event, 'admin.manage');
		const id = String((await event.request.formData()).get('channel') ?? '');
		const guild = orbotGuild();
		if (!guild) return fail(409, { message: "Orbot isn't online here." });
		const refused = await setRelayChannel(id || null, guild);
		if (refused) return fail(400, { message: refused });
		const name = id ? (guild.channels.cache.get(id)?.name ?? null) : null;
		await audit(event, {
			action: 'admin_orbot_relay_channel',
			target: null,
			details: { channel: name, id: id || null }
		});
		return { done: name ? `Claude can use #${name}.` : "Claude can't read or post any more." };
	},

	relayMessage: async (event) => {
		requirePermission(event, 'admin.manage');
		const ctx = orbotContext();
		if (!ctx) return fail(409, { message: "Orbot isn't online here." });
		const text = String((await event.request.formData()).get('message') ?? '');
		const posted = await relayPost(ctx, { text, replyTo: null, thread: null }, 'An admin');
		if ('refused' in posted) return fail(400, { message: posted.refused });
		await audit(event, {
			action: 'admin_orbot_relay_message',
			target: null,
			details: { link: posted.link }
		});
		return { done: 'Posted the message.' };
	},

	relayKey: async (event) => {
		requirePermission(event, 'admin.manage');
		const relayKey = await newRelayKey();
		await audit(event, { action: 'admin_orbot_relay_key', target: null });
		return { done: 'Made a new key.', relayKey };
	},

	relayKeyRemove: async (event) => {
		requirePermission(event, 'admin.manage');
		await removeRelayKey();
		await audit(event, { action: 'admin_orbot_relay_key_removed', target: null });
		return { done: 'Removed the key.' };
	},

	greetingSwitch: async (event) => {
		requirePermission(event, 'admin.manage');
		const on = (await event.request.formData()).get('on') === 'on';
		const refused = await switchGreeting(on);
		if (refused) return fail(400, { message: refused });
		await audit(event, { action: 'admin_orbot_greeting_switch', target: null, details: { on } });
		return { done: on ? 'New members now get the greeting.' : 'The greeting is off.' };
	},

	greetingMessage: async (event) => {
		requirePermission(event, 'admin.manage');
		const text = String((await event.request.formData()).get('message') ?? '');
		const refused = await setGreetingMessage(text);
		if (refused) return fail(400, { message: refused });
		await audit(event, { action: 'admin_orbot_greeting', target: null });
		return { done: 'Saved the greeting message.' };
	},

	greetingTest: async (event) => {
		requirePermission(event, 'admin.manage');
		const ctx = orbotContext();
		if (!ctx) return fail(409, { message: "Orbot isn't online here." });
		const text = String((await event.request.formData()).get('message') ?? '');
		const refused = await sendTest(text, ctx);
		if (refused) return fail(400, { message: refused });
		await audit(event, { action: 'admin_orbot_greeting_test', target: null });
		return { done: 'Sent the test message to Lucid. Nothing was saved.' };
	},

	flagMessageTest: async (event) => {
		requirePermission(event, 'admin.manage');
		const flag = (await event.request.formData()).get('flag');
		const message = isFlag(flag) ? FLAG_MESSAGES[flag] : null;
		if (!message) return fail(400, { message: 'That flag has no message.' });
		const ctx = orbotContext();
		if (!ctx) return fail(409, { message: "Orbot isn't online here." });
		const refused = await sendTest(message, ctx);
		if (refused) return fail(400, { message: refused });
		await audit(event, {
			action: 'admin_orbot_flag_message_test',
			target: null,
			details: { flag }
		});
		return { done: 'Sent the message to Lucid.' };
	},

	scanHistory: async (event) => {
		requirePermission(event, 'admin.manage');
		const ctx = orbotContext();
		if (!ctx) return fail(409, { message: "Orbot isn't online here." });
		const refused = scanHistory(ctx);
		if (refused) return fail(409, { message: refused });
		await audit(event, { action: 'admin_orbot_history_scan', target: null });
		return { done: 'Scanning message history. Progress shows below.' };
	},

	record: async (event) => {
		requirePermission(event, 'admin.manage');
		const on = (await event.request.formData()).get('on') === 'on';
		setOrbotRecording(on);
		if (on) await audit(event, { action: 'admin_orbot_recording', target: null });
		return { done: on ? 'Recording every event for up to 15 minutes.' : 'Stopped recording.' };
	}
};
