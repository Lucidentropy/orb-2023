import { redirect } from '@sveltejs/kit';
import { screenPath } from '$lib/data/orbitalVelocity/screens';

export function load() {
	redirect(308, screenPath('ship-catalog'));
}
