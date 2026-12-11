import type { RequestEvent } from '@sveltejs/kit';
import { isLocalRequest } from '$lib/server/adminAccess';
import { can } from '$lib/types/auth';
import type { AuditEntry } from '$lib/types/admin';

const EMAIL = /[^\s@"]+@[^\s@"]+\.[^\s@"]+/g;

/** Whether this request may see emails and IPs on the admin pages. */
export function seesPersonalData(event: Pick<RequestEvent, 'locals' | 'request' | 'getClientAddress'>): boolean {
	return can(event.locals.user?.role, 'admin.personal') || isLocalRequest(event);
}

export function maskEmail(email: string): string;
export function maskEmail(email: string | null): string | null;
export function maskEmail(email: string | null): string | null {
	if (!email) return email;
	const tld = email.slice(email.lastIndexOf('.'));
	return `${email[0]}•••@•••${tld}`;
}

export function maskIp(ip: string | null): string | null {
	if (!ip) return ip;
	return ip.includes(':') ? '••••:••••::' : '•••.•••.•••.•••';
}

/** Masks every email found anywhere in an audit entry's details. */
function maskDetails(value: unknown): unknown {
	if (typeof value === 'string') return value.replace(EMAIL, (email) => maskEmail(email));
	if (Array.isArray(value)) return value.map(maskDetails);
	if (value && typeof value === 'object')
		return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, maskDetails(inner)]));
	return value;
}

export function maskAuditEntry(entry: AuditEntry): AuditEntry {
	return { ...entry, ip: maskIp(entry.ip), details: maskDetails(entry.details) as AuditEntry['details'] };
}
