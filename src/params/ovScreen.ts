import type { ParamMatcher } from '@sveltejs/kit';
import { isScreen, SANDBOX_SCREEN } from '$lib/data/orbitalVelocity/screens';

export const match: ParamMatcher = (param) => isScreen(param) || param === SANDBOX_SCREEN;
