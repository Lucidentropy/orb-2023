import { pageNumber } from '$lib/server/inputs';
import { listMembers } from '$lib/server/members/profiles';

export const load = async ({ locals, url, depends }) => {
	depends('members:profiles');
	const page = pageNumber(url.searchParams.get('page'));
	const members = await listMembers(locals.user, page);
	return { members: members.slice(0, 50), hasMore: members.length > 50, page };
};
