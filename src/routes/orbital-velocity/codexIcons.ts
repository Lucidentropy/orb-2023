import type { ChapterId } from '$lib/data/orbitalVelocity/codexTypes';
import type { StatusIconId } from './ui/StatusIcon.svelte';

const SECTION_ICONS: Record<string, StatusIconId> = {
	ships: 'escorts',
	classes: 'career',
	sizes: 'freight',
	makers: 'equipment',
	weapons: 'weapons',
	outfitting: 'generator',
	ammunition: 'hold',
	damage: 'fire',
	systems: 'survey',
	regions: 'standing',
	places: 'pin',
	planets: 'steering',
	stations: 'hull',
	phenomena: 'flares',
	asteroids: 'minerals',
	factions: 'standing',
	pilots: 'passengers',
	crew: 'crew',
	languages: 'talk',
	behaviors: 'escorts',
	goods: 'valuables',
	cargo: 'cargo',
	helmets: 'passengers',
	achievements: 'achievements',
	mechanics: 'skills',
	missions: 'missions'
};

export const CHAPTER_ICONS: Record<ChapterId, StatusIconId> = {
	ships: 'escorts',
	gear: 'weapons',
	worlds: 'survey',
	people: 'crew',
	trade: 'cargo',
	pilot: 'achievements',
	play: 'skills'
};

/** A section without a picture of its own gets the notes. */
export const sectionIcon = (id: string): StatusIconId => SECTION_ICONS[id] ?? 'notes';
