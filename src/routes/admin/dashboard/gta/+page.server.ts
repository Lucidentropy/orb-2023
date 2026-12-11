import { requirePermission } from '$lib/server/auth/guards';
import { fail } from '@sveltejs/kit';
import { audit } from '$lib/server/audit';
import { getCrew, parseCrew, saveCrew } from '$lib/server/gtaCrew';

export const load = async () => {
	const { crew, updatedAt } = await getCrew();
	return { members: crew.crewRanks.reduce((n, r) => n + r.memberCount, 0), updatedAt, crewId: crew.crewId };
};

export const actions = {
	save: async (event) => {
		requirePermission(event, 'admin.manage');
		const text = String((await event.request.formData()).get('json') ?? '');
		const crew = parseCrew(text);
		if (typeof crew === 'string') return fail(400, { message: crew });
		await saveCrew(crew);
		const members = crew.crewRanks.reduce((n, r) => n + r.memberCount, 0);
		await audit(event, { action: 'admin_gta_crew_updated', target: null, details: { members } });
		return { done: `Saved ${members} members.` };
	}
};
