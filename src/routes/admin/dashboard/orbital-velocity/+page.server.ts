import { redirect } from '@sveltejs/kit';
import { seesPersonalData } from '$lib/server/admin/personalData';
import { listUsers } from '$lib/server/auth/users';
import { listReports } from '$lib/server/games/reports';
import { pageNumber } from '$lib/server/inputs';
import { FLAG_NAMES } from '$lib/types/auth';

const LIMIT = 500;
const PAGE_SIZE = 25;
const ovFlags = FLAG_NAMES.filter((flag) => flag.startsWith('OV_'));

export const load = async (event) => {
	const { url } = event;
	const q = (url.searchParams.get('q') ?? '').trim().slice(0, 100);
	const page = pageNumber(url.searchParams.get('page'));
	const [reports, { users, total }] = await Promise.all([
		listReports('orbital-velocity', null, LIMIT),
		listUsers({
			search: q,
			searchEmail: seesPersonalData(event),
			sort: 'joined',
			dir: 'desc',
			page,
			pageSize: PAGE_SIZE
		})
	]);
	const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
	if (page > pages) {
		const canonical = new URL(url);
		canonical.searchParams.set('page', String(pages));
		redirect(303, canonical.pathname + canonical.search);
	}
	return {
		reports,
		limit: LIMIT,
		q,
		page,
		pages,
		total,
		ovFlags,
		users: users.map(({ id, displayName, role, disabled, anonymous, flags }) => ({
			id,
			displayName,
			role,
			disabled,
			anonymous,
			flags: Object.fromEntries(ovFlags.map((flag) => [flag, flags[flag]]))
		}))
	};
};
