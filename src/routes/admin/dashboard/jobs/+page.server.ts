import { requirePermission } from '$lib/server/auth/guards';
import { fail } from '@sveltejs/kit';
import { audit } from '$lib/server/audit';
import { isJobId, listJobs, startJobNow } from '$lib/server/admin/jobsPanel';

export const load = async () => ({ jobs: await listJobs() });

export const actions = {
	run: async (event) => {
		requirePermission(event, 'admin.manage');
		const job = String((await event.request.formData()).get('job') ?? '');
		if (!isJobId(job)) return fail(400, { message: 'Unknown job.' });
		const refused = await startJobNow(job);
		if (refused) return fail(429, { message: refused });
		await audit(event, { action: 'admin_job_run', target: null, details: { job } });
		return { done: 'Started. Refresh in a moment to see how it went.' };
	}
};
