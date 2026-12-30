import { dev, version } from '$app/environment';

/** When this copy of the site was built. A dev server isn't the live site, so nothing counts as deployed by it. */
export const BUILT_AT = new Date(dev ? 0 : Number(version) || 0);
