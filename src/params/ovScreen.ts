import type { ParamMatcher } from '@sveltejs/kit';
import { isScreen } from '$lib/data/orbitalVelocity/screens';

export const match: ParamMatcher = (param) => isScreen(param);
