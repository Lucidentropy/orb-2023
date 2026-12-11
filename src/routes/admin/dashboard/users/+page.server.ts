import { requirePermission } from '$lib/server/auth/guards';
import { fail, redirect } from '@sveltejs/kit';
import { disableTwoFactor } from '$lib/server/auth/twoFactor';
import { audit } from '$lib/server/audit';
import { maskEmail, seesPersonalData } from '$lib/server/admin/personalData';
import { getUserById, listUsers, setUserRole, userCounts } from '$lib/server/auth/users';
import { ASSIGNABLE_ROLES, USER_SORTS, type Role, type UserSort } from '$lib/types/auth';

import { UUID, pageNumber } from '$lib/server/inputs';
const PAGE_SIZE = 25;

export const load = async (event) => {
	const { url } = event;
	const personal = seesPersonalData(event);
	const q = (url.searchParams.get('q') ?? '').trim().slice(0, 100);
	const sortParam = url.searchParams.get('sort');
	const found: UserSort = USER_SORTS.find((s) => s === sortParam) ?? 'joined';
	// Ordering by email would hint at hidden addresses, so it falls back to name.
	const sort: UserSort = found === 'email' && !personal ? 'name' : found;
	const dir: 'asc' | 'desc' = url.searchParams.get('dir') === 'asc' ? 'asc' : 'desc';
	const requestedPage = pageNumber(url.searchParams.get('page'));

	const [{ users, total }, counts] = await Promise.all([
		listUsers({ search: q, sort, dir, page: requestedPage, pageSize: PAGE_SIZE, searchEmail: personal }),
		userCounts()
	]);
	const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
	if (requestedPage > pages) {
		const canonical = new URL(url);
		canonical.searchParams.set('page', String(pages));
		redirect(303, canonical.pathname + canonical.search);
	}
	const shown = personal ? users : users.map((user) => ({ ...user, email: maskEmail(user.email) }));
	return { q, sort, dir, page: requestedPage, pages, pageSize: PAGE_SIZE, total, users: shown, counts };
};

export const actions = {
	role: async (event) => {
		requirePermission(event, 'admin.manage');
		const form = await event.request.formData();
		const id = String(form.get('id') ?? '');
		const role = String(form.get('role') ?? '') as Role;
		if (!(ASSIGNABLE_ROLES as Role[]).includes(role) || !UUID.test(id)) return fail(400, { message: 'Unknown user or role.' });
		const before = await getUserById(id);
		if (!(await setUserRole(id, role))) return fail(403, { message: "The owner's role can't be changed." });
		if (before) await audit(event, { action: 'admin_role_changed', target: { id, displayName: before.displayName }, details: { role: [before.role, role] } });
		return { savedId: id };
	},

	resetTwoFactor: async (event) => {
		requirePermission(event, 'admin.manage');
		const id = String((await event.request.formData()).get('id') ?? '');
		if (!UUID.test(id)) return fail(400, { message: 'Unknown user.' });
		const user = await getUserById(id);
		if (user?.role === 'owner' && user.id !== event.locals.user?.id)
			return fail(403, { message: "Only the owner can change the owner's two-step authentication." });
		await disableTwoFactor(id);
		if (user) await audit(event, { action: 'admin_two_step_reset', target: { id, displayName: user.displayName } });
		return { resetId: id };
	}
};
