import type { WowActivityItem } from '$lib/types/wow';

export function activityTimestamp(item: WowActivityItem): number | null {
	return item?.timestamp ?? item?.completed_timestamp ?? item?.created_timestamp ?? null;
}

export function activityCharacter(item: WowActivityItem) {
	return (
		item?.character_joined_guild?.character ??
		item?.character_achievement?.character ??
		item?.character_level_up?.character ??
		item?.item_looted?.character
	);
}
