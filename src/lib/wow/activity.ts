import type { WowActivityItem } from '$lib/types/wow';

export function activityTimestamp(item: WowActivityItem): number | null {
	return item?.timestamp ?? item?.completed_timestamp ?? item?.created_timestamp ?? null;
}
