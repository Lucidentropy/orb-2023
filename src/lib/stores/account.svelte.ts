export const ACCOUNT_TABS = [
	{ id: 'account', label: 'Account' },
	{ id: 'profile', label: 'Profile' },
	{ id: 'security', label: 'Security' },
	{ id: 'connections', label: 'Login methods' }
] as const;

export type AccountTab = (typeof ACCOUNT_TABS)[number]['id'];

export const accountModal = $state({
	open: false,
	tab: 'account' as AccountTab
});

/** The hash that opens the account modal on a tab, e.g. `#account-security`. */
export function accountHash(tab: AccountTab = 'account'): string {
	return tab === 'account' ? '#account' : `#account-${tab}`;
}

/** Reads `#account` or `#account-<tab>` from a hash, or null when it isn't one. */
export function tabFromHash(hash: string): AccountTab | null {
	const match = hash.match(/^#account(?:-(\w+))?$/);
	if (!match) return null;
	return ACCOUNT_TABS.find((t) => t.id === (match[1] ?? 'account'))?.id ?? null;
}

/** Click handler for account links: opens the modal instead of following the link. */
export function openAccountModal(event?: MouseEvent, tab: AccountTab = 'account') {
	if (event && (event.ctrlKey || event.metaKey || event.shiftKey || event.button === 1)) return;
	event?.preventDefault();
	accountModal.tab = tab;
	accountModal.open = true;
}
