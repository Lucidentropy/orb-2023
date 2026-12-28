import { json } from '@sveltejs/kit';
import { seesPersonalData } from '$lib/server/admin/personalData';
import { listUsers } from '$lib/server/auth/users';
import { ovRights } from '$lib/server/games/ovRights';
import { pageNumber } from '$lib/server/inputs';
import { notFound } from '$lib/server/notFound';
import { OV_FLAGS } from '$lib/types/auth';
import type { OvAccountPage } from '$lib/types/ovAccounts';

const PAGE_SIZE = 25;

/** Lists accounts, newest first, for the site's owner. `?q=` searches them and `?page=` turns the page. */
export const GET = async (event) => {
	if (!ovRights(event).accounts) return notFound(event);
	const { searchParams } = event.url;
	const page = pageNumber(searchParams.get('page'));
	const { users, total } = await listUsers({
		search: (searchParams.get('q') ?? '').trim().slice(0, 100),
		searchEmail: seesPersonalData(event),
		sort: 'joined',
		dir: 'desc',
		page,
		pageSize: PAGE_SIZE
	});
	const answer: OvAccountPage = {
		users: users.map(({ id, displayName, role, disabled, anonymous, flags }) => ({
			id,
			displayName,
			role,
			disabled,
			anonymous,
			flags: Object.fromEntries(OV_FLAGS.map((flag) => [flag, flags[flag]]))
		})),
		total,
		page,
		pages: Math.max(1, Math.ceil(total / PAGE_SIZE))
	};
	return json(answer, { headers: { 'cache-control': 'no-store' } });
};
