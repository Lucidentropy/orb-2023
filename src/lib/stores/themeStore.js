import { writable } from 'svelte/store';
import { browser } from '$app/environment';

function readTheme() {
	try {
		return localStorage.getItem('orb-theme') ?? '';
	} catch {
		return '';
	}
}

export const activeTheme = writable(browser ? readTheme() : '');
export const activeLayout = writable('');

if (browser) {
	activeTheme.subscribe((value) => {
		try {
			if (value) localStorage.setItem('orb-theme', value);
			else localStorage.removeItem('orb-theme');
		} catch {
			/* storage blocked */
		}
	});
}
