import type { CareerId } from '$lib/types/orbitalVelocity';
import type { StatusIconId } from './ui/StatusIcon.svelte';

export const CAREER_ICONS: Record<CareerId, StatusIconId> = {
	nomad: 'steering',
	miner: 'minerals',
	trader: 'cargo',
	'freight-baron': 'freight',
	passengers: 'passengers',
	explorer: 'survey',
	freelancer: 'engines',
	'fighter-pilot': 'guns',
	'patrol-captain': 'signal',
	commander: 'shield',
	'fleet-captain': 'escorts'
};
