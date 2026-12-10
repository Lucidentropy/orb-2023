export function analyticsPath(value: string): string | null {
	try {
		const path = new URL(value, 'https://site.invalid').pathname;
		const decoded = decodeURIComponent(path);
		if (
			!value.startsWith('/') ||
			value.startsWith('//') ||
			/^\/(?:reset-password|verify-email|auth)(?:\/|$)/i.test(decoded)
		)
			return null;
		return path;
	} catch {
		return null;
	}
}
