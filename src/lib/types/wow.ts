export type WowRole = 'Tank' | 'Healer' | 'DPS';

export type WowEdition = 'retail' | 'forever';

export interface WowEditionConfig {
    id: WowEdition;
    realmSlug: string;
    guildSlug: string;
    /** Inserted into Blizzard namespaces, e.g. profile-{namespace}us. */
    namespace: string;
    wowheadPath: string;
    rankNames: Record<number, string>;
    rankIcons: Record<number, string>;
    inactiveRanks: number[];
    minActiveLevel: number;
    /** Whether members with no known last login still count as active. */
    showUnknownLogins: boolean;
    /** Shown where the realm name would be, for editions without realms. */
    realmLabel?: string;
    features: {
        itemLevel: boolean;
        achievementPoints: boolean;
        decor: boolean;
        altDetection: boolean;
        model3d: boolean;
        /** Achievement list and dungeon/raid progress. */
        progress: boolean;
    };
}

export interface WowSpecializationsResponse {
    specialization_groups?: {
        is_active?: boolean;
        specializations?: {
            specialization?: { name?: string };
            specialization_name?: string;
            talents?: { talent_rank?: number }[];
        }[];
    }[];
}

export interface WowSpec {
    name: string;
    abbrev: string;
    role: WowRole;
}

export interface WowClass {
    name: string;
    color: string;
    specs: WowSpec[];
}

export interface WowRealm {
    slug: string;
    name?: string;
}

export interface WowPlayableClass {
    id: number;
    name?: string;
}

export interface WowFaction {
    name?: string;
    type?: string;
}

export interface WowCharacter {
    id?: number;
    name: string;
    /** WoW Forever only, as is slug. */
    surname?: string;
    slug?: string;
    level?: number;
    realm?: WowRealm;
    playable_class?: WowPlayableClass;
    playable_race?: { id: number };
    active_spec?: { name: string };
    faction?: WowFaction;
    gender?: { type: string };
    achievement_points?: number;
    average_item_level?: number;
    equipped_item_level?: number;
    last_login_timestamp?: number;
    active_title?: { display_string?: string };
}

export interface WowRosterMember {
    rank: number;
    character: WowCharacter;
}

export interface WowMediaAsset {
    key: string;
    value: string;
}

export interface WowMediaResponse {
    assets?: WowMediaAsset[];
}

export interface WowCollectionResponse {
    pets?: { species?: unknown }[];
    toys?: { toy?: unknown }[];
    mounts?: { mount?: unknown }[];
    decor_collected?: unknown[];
    houses?: unknown;
}

export interface WowGuildResponse {
    id?: number;
    name?: string;
    realm?: WowRealm;
    faction?: WowFaction;
    member_count?: number;
    achievement_points?: number;
    created_timestamp?: number;
}

export interface WowRosterResponse {
    members?: WowRosterMember[];
}

export interface WowActivityResponse {
    activities?: unknown[];
}

export interface WowEnrichedMember extends WowRosterMember {
    active: boolean;
    details: WowCharacter | null;
    achievementPoints: number | null;
    avatarUrl: string | null;
    insetUrl: string | null;
    mounts: number | null;
    pets: number | null;
    toys: number | null;
    decor: number | null;
    houses: unknown;
    _ilvl?: number;
}

export interface WowEquipmentItem {
    item?: { id: number };
    slot?: { type: string; name: string };
    quality?: { type: string; name: string };
    name?: string;
    level?: { value: number; display_string: string };
    iconUrl?: string | null;
}

export interface WowEquipmentResponse {
    equipped_items?: WowEquipmentItem[];
}

export interface WowProfileError {
    _error: string;
}

export interface WowApiResponse {
    guild: WowGuildResponse;
    activity: WowActivityResponse;
    roster: {
        total: number;
        eligible: number;
        members: WowEnrichedMember[];
    };
    meta: { region: string; realm: string; guild: string; locale: string; fetchedAt: string };
    error?: boolean;
    message?: string;
}

export interface WowActivityItem {
    timestamp?: number;
    completed_timestamp?: number;
    created_timestamp?: number;
    character_achievement?: {
        character?: { name?: string; realm?: { slug?: string } };
        achievement?: { name?: string; id?: number };
    };
    guild_achievement?: {
        achievement?: { name?: string; id?: number };
    };
    encounter_completed?: {
        encounter?: { name?: string };
    };
    character_level_up?: {
        character?: { name?: string; realm?: { slug?: string } };
        level?: number;
    };
    item_looted?: {
        character?: { name?: string; realm?: { slug?: string } };
        item?: { name?: string };
    };
}

export interface WowCharData {
    meta?: { realm?: string; name?: string };
}

export interface WowSectionCache {
    section: string;
    fetchedAt: string | null;
    expiresAt: string | null;
    stale: boolean;
    sizeBytes?: number | null;
}

export interface WowItemEnchantment {
    enchantment_slot?: { type: string };
    display_string?: string;
    enchantment_id?: number;
}

export interface WowItemSocket {
    item?: { id: number; name: string };
    iconUrl?: string;
    display_string?: string;
}

export interface WowSlotItem {
    item?: { id: number };
    quality?: { type: string };
    level?: { value: number };
    name?: string;
    iconUrl?: string | null;
    slot?: { type: string; name: string };
    enchantments?: WowItemEnchantment[];
    sockets?: WowItemSocket[];
    bonus_list?: number[];
}

export interface WowCharacterData {
    equipment?: {
        slotMap: Record<string, WowSlotItem>;
        slots: WowSlotItem[];
        slotOrder: string[];
    };
    profile?: WowCharacter;
    media?: WowMediaResponse;
    collections?: {
        mounts?: { total: number };
        pets?: { total: number };
        toys?: { total: number };
        decor?: { total: number };
    };
    meta?: { realm?: string; name?: string; region?: string; fetchedAt?: string };
}

export interface WowNeighborhoodPlot {
    id: number;
    status: string;
    owner?: { name: string };
}

export interface WowAchievementsResponse {
    total_quantity?: number;
    total_points?: number;
    achievements?: {
        id: number;
        achievement?: { id: number; name: string };
        completed_timestamp?: number;
        criteria?: { amount?: number; is_completed?: boolean };
    }[];
    category_progress?: {
        category?: { id: number; name: string };
        quantity?: number;
        points?: number;
    }[];
}

export interface WowEncounterMode {
    difficulty?: { type: string; name: string };
    status?: { type: string };
    progress?: {
        completed_count?: number;
        total_count?: number;
        encounters?: {
            encounter?: { id: number; name: string };
            completed_count?: number;
            last_kill_timestamp?: number;
        }[];
    };
}

export interface WowEncountersResponse {
    expansions?: {
        expansion?: { id: number; name: string };
        instances?: {
            instance?: { id: number; name: string };
            modes?: WowEncounterMode[];
        }[];
    }[];
}

export interface WowJournalExpansion {
    id: number;
    name: string;
    dungeons?: { id: number; name: string }[];
    raids?: { id: number; name: string }[];
}

export interface WowKeystoneSeasonResponse {
    season?: { id: number };
    mythic_rating?: { rating?: number; color?: { r: number; g: number; b: number } };
    best_runs?: {
        keystone_level: number;
        is_completed_within_time?: boolean;
        dungeon?: { id: number; name: string };
    }[];
}

export interface WowAchievementCategory {
    id: number;
    name: string;
    earned: number;
    points: number;
    /** Achievements in the category for the character's faction, or 0 if unknown. */
    total: number;
    children: WowAchievementCategory[];
}

export interface WowAchievementEntry {
    id: number;
    name: string;
    description: string;
    points: number;
    icon: string | null;
    completedAt: number | null;
    /** Progress toward the goal on an unearned achievement that counts something. */
    progress: { amount: number; goal: number } | null;
}

export interface WowAchievementSummary {
    earned: number;
    points: number;
    /** Earned out of possible, leaving out categories that can't be completed. */
    overall: { earned: number; total: number };
    categories: WowAchievementCategory[];
    recent: {
        id: number;
        name: string;
        description: string;
        points: number;
        icon: string | null;
        completedAt: number;
    }[];
}

export interface WowInstanceDifficulty {
    type: string;
    name: string;
    completed: number;
    total: number;
    bosses: { id: number; name: string; kills: number }[];
}

export interface WowInstanceProgress {
    id: number;
    name: string;
    /** Difficulties with at least one kill, easiest first. */
    difficulties: WowInstanceDifficulty[];
    /** Highest Mythic+ key completed this season. */
    bestKey?: { level: number; timed: boolean };
}

export interface WowExpansionProgress {
    id: number;
    name: string;
    raids: WowInstanceProgress[];
    dungeons: WowInstanceProgress[];
    /** Difficulties any of the expansion's raids or dungeons come in, easiest first. */
    raidModes: string[];
    dungeonModes: string[];
}

export interface WowProgressData {
    achievements: WowAchievementSummary | null;
    expansions: WowExpansionProgress[];
    mythicRating: { rating: number; color: string | null } | null;
}
