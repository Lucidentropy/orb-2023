import { error } from '@sveltejs/kit';
import { getMembers, getProfile, isMemberSortKey } from '$lib/server/forums/archive';
import { intParam } from '../params';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
	const mode = url.searchParams.get('mode');
	if (mode === 'viewprofile') {
		const profile = await getProfile(intParam(url, 'u'));
		if (!profile) error(404, 'The requested user does not exist.');
		return { profile, members: null };
	}
	if (mode) error(404, 'This part of the board is not in the archive.');

	const char = (url.searchParams.get('first_char') ?? '').toLowerCase();
	const firstChar = /^[a-z]$/.test(char) || char === 'other' ? char : '';
	const sk = url.searchParams.get('sk') ?? 'c';
	const sortKey = isMemberSortKey(sk) ? sk : 'c';
	const sortDir = url.searchParams.get('sd') === 'd' ? 'd' : 'a';
	return {
		profile: null,
		members: await getMembers(firstChar, sortKey, sortDir, intParam(url, 'start'))
	};
};
