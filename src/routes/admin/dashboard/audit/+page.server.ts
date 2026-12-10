import { pageNumber } from '$lib/server/inputs';
import { AUDIT_ACTIONS } from '$lib/data/admin/auditActions';
import { listAudit } from '$lib/server/audit';

const PAGE_SIZE = 50;

export const load = async ({ url }) => {
	const actionParam = url.searchParams.get('action');
	const action = actionParam && actionParam in AUDIT_ACTIONS ? actionParam : null;
	const q = (url.searchParams.get('q') ?? '').trim().slice(0, 100);
	const page = pageNumber(url.searchParams.get('page'));
	const { entries, total } = await listAudit({ action, search: q, page, pageSize: PAGE_SIZE });
	return { entries, total, action, q, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), pageSize: PAGE_SIZE };
};
