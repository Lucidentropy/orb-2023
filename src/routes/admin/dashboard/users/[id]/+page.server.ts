import { requirePermission } from '$lib/server/auth/guards';
import { error, fail, redirect } from '@sveltejs/kit';
import { adminUpdateAccount, getAdminUserDetail, setAccountDisabled } from '$lib/server/admin/userDetail';
import { revokeOwnedSession, invalidateUserSessions } from '$lib/server/auth/session';
import { disableTwoFactor } from '$lib/server/auth/twoFactor';
import { deleteUser, getUserById, setUserFlag, setUserRole, unlinkBattleNet, unlinkProvider } from '$lib/server/auth/users';
import { saveProfileSettings } from '$lib/server/members/profiles';
import { cancelFlagMessage, queueFlagMessage } from '$lib/server/orbot/flagMessages';
import { ASSIGNABLE_ROLES, FLAGS, isFlag, type Role } from '$lib/types/auth';
import { audit, listAudit } from '$lib/server/audit';
import { listPilotCopies, restorePilot } from '$lib/server/admin/pilotCopies';
import { maskAuditEntry, maskEmail, maskIp, seesPersonalData } from '$lib/server/admin/personalData';

import { UUID } from '$lib/server/inputs';

export const load = async (event) => {
	const { params, locals } = event;
	if (!UUID.test(params.id)) error(404, 'No such account');
	const account = await getAdminUserDetail(params.id);
	if (!account) error(404, 'No such account');
	const { entries: activity } = await listAudit({ userId: params.id, pageSize: 15 });
	const pilotCopies = await listPilotCopies(params.id);
	const currentSessionId = locals.session?.id ?? null;
	if (seesPersonalData(event)) return { account, activity, pilotCopies, currentSessionId };
	return {
		account: {
			...account,
			email: maskEmail(account.email),
			sessions: account.sessions.map((s) => ({ ...s, ip: maskIp(s.ip) }))
		},
		activity: activity.map(maskAuditEntry),
		pilotCopies,
		currentSessionId
	};
};

/** The account being acted on, refusing the owner (unless it's the owner acting) and the admin's own account where `guard` says so. */
async function target(id: string, selfId: string | undefined, guard: { owner?: boolean; self?: boolean } = {}) {
	const user = await getUserById(id);
	if (!user) return { problem: fail(404, { message: 'That account no longer exists.' }) };
	if (guard.owner && user.role === 'owner' && user.id !== selfId) return { problem: fail(403, { message: "The owner's account can't be changed this way." }) };
	if (guard.self && user.id === selfId) return { problem: fail(403, { message: 'Use your own account settings for your account.' }) };
	return { user };
}

/** The account an action is about, for the audit log. */
async function who(id: string) {
	const user = await getUserById(id);
	return user ? { id: user.id, displayName: user.displayName } : null;
}

export const actions = {
	account: async (event) => {
		requirePermission(event, 'admin.manage');
		const { params, request, locals } = event;
		const form = await request.formData();
		const result = await adminUpdateAccount(params.id, locals.user?.id, { displayName: form.get('displayName'), email: form.get('email') });
		if (!('after' in result) || !result.after) return fail(400, { message: result.problem });
		const { before, after } = result;
		await audit(event, {
			action: 'admin_details_changed',
			target: after,
			details: {
				...(before?.displayName !== after?.displayName ? { name: [before?.displayName, after?.displayName] } : {}),
				...(before?.email !== after?.email ? { email: [before?.email ?? null, after?.email ?? null] } : {})
			}
		});
		return { done: 'Account details saved.' };
	},

	profile: async (event) => {
		requirePermission(event, 'admin.manage');
		const { params, request, locals } = event;
		const { user, problem } = await target(params.id, locals.user?.id, { owner: true });
		if (problem) return problem;
		if (user.anonymous) return fail(400, { message: "Guest accounts don't have a profile." });
		const form = await request.formData();
		await saveProfileSettings(params.id, {
			games: form.getAll('games'),
			tribesName: form.get('tribesName'),
			gtaCrew: form.get('gtaCrew'),
			visibility: form.get('visibility')
		});
		await audit(event, { action: 'admin_profile_changed', target: { id: user.id, displayName: user.displayName } });
		return { done: 'Profile saved.' };
	},

	unlink: async (event) => {
		requirePermission(event, 'admin.manage');
		const { params, request, locals } = event;
		const { user, problem } = await target(params.id, locals.user?.id, { owner: true });
		if (problem) return problem;
		const provider = String((await request.formData()).get('provider') ?? '');
		if (provider !== 'discord' && provider !== 'battlenet' && provider !== 'steam') return fail(400, { message: 'Unknown sign-in.' });
		const unlinked = provider === 'battlenet' ? await unlinkBattleNet(params.id) : await unlinkProvider(params.id, provider);
		if (!unlinked) return fail(400, { message: "That's their only way to sign in, so it can't be unlinked." });
		await audit(event, { action: 'admin_provider_unlinked', target: { id: user.id, displayName: user.displayName }, details: { provider } });
		return { done: provider === 'battlenet' ? 'Battle.net unlinked, and their characters removed.' : `${provider === 'steam' ? 'Steam' : 'Discord'} unlinked.` };
	},

	role: async (event) => {
		requirePermission(event, 'admin.manage');
		const { params, request } = event;
		const role = String((await request.formData()).get('role') ?? '') as Role;
		if (!(ASSIGNABLE_ROLES as Role[]).includes(role)) return fail(400, { message: 'Unknown role.' });
		const before = await getUserById(params.id);
		if (!(await setUserRole(params.id, role))) return fail(403, { message: "The owner's role can't be changed." });
		await audit(event, { action: 'admin_role_changed', target: await who(params.id), details: { role: [before?.role, role] } });
		return { done: 'Role saved.' };
	},

	flag: async (event) => {
		requirePermission(event, 'admin.manage');
		const { params, request } = event;
		const form = await request.formData();
		const flag = form.get('flag');
		const value = String(form.get('value') ?? '');
		if (!isFlag(flag) || !['on', 'off', 'unset'].includes(value)) return fail(400, { message: 'Unknown flag.' });
		if (value === 'off' && !('states' in FLAGS[flag])) return fail(400, { message: 'That flag is only on or unset.' });
		const before = await getUserById(params.id);
		const to = value === 'unset' ? null : value === 'on';
		if (!(await setUserFlag(params.id, flag, to))) return fail(403, { message: "The owner's flags can't be changed." });
		await audit(event, { action: 'admin_flag_changed', target: await who(params.id), details: { flag, value: [before?.flags[flag] ?? null, to] } });
		let note: string | null = null;
		if (to !== true) note = cancelFlagMessage(params.id, flag) ? "Orbot won't message them." : null;
		else if (before?.flags[flag] !== true) note = await queueFlagMessage(params.id, flag);
		return { done: [`${FLAGS[flag].label} saved.`, note].filter(Boolean).join(' ') };
	},

	resetTwoFactor: async (event) => {
		requirePermission(event, 'admin.manage');
		const { problem } = await target(event.params.id, event.locals.user?.id, { owner: true });
		if (problem) return problem;
		await disableTwoFactor(event.params.id);
		await audit(event, { action: 'admin_two_step_reset', target: await who(event.params.id) });
		return { done: 'Two-step authentication is off. They can set it up again from their account.' };
	},

	restorePilot: async (event) => {
		requirePermission(event, 'admin.manage');
		const { params, request, locals } = event;
		const { problem } = await target(params.id, locals.user?.id, { owner: true });
		if (problem) return problem;
		const from = await restorePilot(params.id, String((await request.formData()).get('copy') ?? ''));
		if (!from) return fail(404, { message: 'That copy is gone. Newer ones may have taken its place.' });
		await audit(event, { action: 'admin_pilot_restored', target: await who(params.id), details: { copyFrom: from.toISOString() } });
		return { done: 'Pilot restored. What they had before is in the list too. If they have the game open, they need to reload it.' };
	},

	revokeSession: async (event) => {
		requirePermission(event, 'admin.manage');
		const { params, request, locals } = event;
		const { problem } = await target(params.id, locals.user?.id, { owner: true });
		if (problem) return problem;
		const sessionId = String((await request.formData()).get('session') ?? '');
		if (await revokeOwnedSession(params.id, sessionId)) {
			await audit(event, { action: 'admin_signed_out', target: await who(params.id), details: { devices: 1 } });
		}
		return { done: 'Signed out of that device.' };
	},

	revokeAll: async (event) => {
		requirePermission(event, 'admin.manage');
		const { params, locals } = event;
		const { problem } = await target(params.id, locals.user?.id, { owner: true });
		if (problem) return problem;
		await invalidateUserSessions(params.id, params.id === locals.user?.id ? locals.session?.id : undefined);
		await audit(event, { action: 'admin_signed_out', target: await who(params.id), details: { devices: 'all' } });
		return { done: 'Signed out everywhere.' };
	},

	disable: async (event) => {
		requirePermission(event, 'admin.manage');
		const { params, request, locals } = event;
		const { problem } = await target(params.id, locals.user?.id, { owner: true, self: true });
		if (problem) return problem;
		const reason = String((await request.formData()).get('reason') ?? '').trim().slice(0, 200) || null;
		await setAccountDisabled(params.id, true, reason);
		await audit(event, { action: 'admin_disabled', target: await who(params.id), details: reason ? { reason } : {} });
		return { done: 'Account disabled and signed out everywhere.' };
	},

	enable: async (event) => {
		requirePermission(event, 'admin.manage');
		await setAccountDisabled(event.params.id, false, null);
		await audit(event, { action: 'admin_enabled', target: await who(event.params.id) });
		return { done: 'Account enabled. They can sign in again.' };
	},

	delete: async (event) => {
		requirePermission(event, 'admin.manage');
		const { params, request, locals } = event;
		const { user, problem } = await target(params.id, locals.user?.id, { owner: true, self: true });
		if (problem) return problem;
		const confirm = String((await request.formData()).get('confirm') ?? '').trim();
		if (confirm.toLowerCase() !== user.displayName.toLowerCase()) return fail(400, { message: 'Type the display name exactly to delete the account.' });
		// Recorded before the delete so the entry keeps the name; the target link clears once the account is gone.
		await audit(event, { action: 'admin_deleted', target: { id: user.id, displayName: user.displayName }, details: { email: user.email } });
		await deleteUser(params.id);
		redirect(303, '/admin/dashboard/users');
	}
};
