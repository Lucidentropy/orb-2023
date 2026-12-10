/** A non-negative whole number from the query string, or 0 when missing or malformed. */
export function intParam(url: URL, name: string): number {
	const value = url.searchParams.get(name) ?? '';
	return /^\d{1,9}$/.test(value) ? Number(value) : 0;
}
