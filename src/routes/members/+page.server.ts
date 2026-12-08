import { listMembers } from '$lib/server/members/profiles';

export const load = async ({ locals }) => ({ members: await listMembers(locals.user) });
