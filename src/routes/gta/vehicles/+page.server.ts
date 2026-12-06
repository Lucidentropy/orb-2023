import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ cookies }) => ({
	checklist: cookies.get('gta-checklist') ?? null
});
