// routes/gta/+page.server.ts
import { getCrew } from '$lib/server/gtaCrew';

export const load = () => getCrew();
