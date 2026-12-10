export type WowRole = 'Tank' | 'Healer' | 'DPS';

export type WowEdition = 'retail' | 'forever';

export type WowCharacterTab = 'gear' | 'talents' | 'achievements' | 'dungeons' | 'reputation' | 'alts' | 'cache';

interface WowReputationProgress {
    value: number;
    max: number;
}

export interface WowReputation {
    faction: { id: number; name: string };
    standing: WowReputationProgress & { name: string };
    paragon?: WowReputationProgress;
}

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
    active_spec?: { id?: number; name: string };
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
    transmog?: { item?: { id: number; name?: string } };
    /** The appearance shown in place of the item, filled in by the server. */
    look?: WowItemLook | null;
}

/** An item whose appearance is worn over the equipped one. */
export interface WowItemLook {
    id: number;
    name: string;
    quality: string | null;
    iconUrl: string | null;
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
    character_joined_guild?: {
        edition: WowEdition;
        snapshot_date: string;
        character: { id?: number; name: string; realm: { slug: string } };
    };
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
    inventory_type?: { type: string };
    enchantments?: WowItemEnchantment[];
    sockets?: WowItemSocket[];
    bonus_list?: number[];
    look?: WowItemLook | null;
}

export interface WowRatingStat {
    rating_bonus?: number;
    rating_normalized?: number;
    value?: number;
}

export interface WowBaseStat {
    base?: number;
    effective?: number;
}

/** The character statistics endpoint, trimmed to what the character panel shows. */
export interface WowStatistics {
    health?: number;
    power?: number;
    power_type?: { name?: string };
    strength?: WowBaseStat;
    agility?: WowBaseStat;
    intellect?: WowBaseStat;
    stamina?: WowBaseStat;
    armor?: WowBaseStat;
    melee_crit?: WowRatingStat;
    ranged_crit?: WowRatingStat;
    spell_crit?: WowRatingStat;
    melee_haste?: WowRatingStat;
    ranged_haste?: WowRatingStat;
    spell_haste?: WowRatingStat;
    mastery?: WowRatingStat;
    versatility?: number;
    versatility_damage_done_bonus?: number;
    versatility_damage_taken_bonus?: number;
    attack_power?: number;
    spell_power?: number;
    dodge?: WowRatingStat;
    parry?: WowRatingStat;
    block?: WowRatingStat;
    lifesteal?: WowRatingStat;
    avoidance?: WowRatingStat;
    speed?: WowRatingStat;
}

export interface WowHunterPetsResponse {
    hunter_pets?: {
        name?: string;
        is_active?: boolean;
        is_summoned?: boolean;
        creature?: { name?: string };
        creature_display?: { id: number };
    }[];
}

/** A pet shown beside the character: a hunter's summoned pet, or the demon a warlock's spec uses. */
export interface WowCompanion {
    /** The name the player gave it, for hunter pets. */
    name: string | null;
    creature: string;
    displayId: number;
    /** Picked from the spec rather than read from the character. */
    guessed: boolean;
}

export interface WowCharacterData {
    equipment?: {
        slotMap: Record<string, WowSlotItem>;
        slots: WowSlotItem[];
        slotOrder: string[];
    };
    profile?: WowCharacter;
    media?: WowMediaResponse;
    statistics?: WowStatistics | null;
    /** The hero talent tree in the active loadout, such as Mountain Thane. */
    heroSpec?: string | null;
    /** The active spec's mastery, as Blizzard describes it. */
    mastery?: WowSpecMastery | null;
    companion?: WowCompanion | null;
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
        criteria?: {
            amount?: number;
            is_completed?: boolean;
            child_criteria?: WowOwnCriterion[];
        };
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
        duration?: number;
        completed_timestamp?: number;
        mythic_rating?: { rating?: number };
        keystone_affixes?: { id: number; name: string }[];
        members?: {
            character?: { name?: string; realm?: { slug?: string } };
            specialization?: { name?: string };
            equipped_item_level?: number;
        }[];
    }[];
}

/** A character's best keystone run of a dungeon this season. */
export interface WowBestKey {
    level: number;
    timed: boolean;
    /** Milliseconds. */
    duration?: number | null;
    completedAt?: number | null;
    rating?: number | null;
    affixes?: { id: number; name: string }[];
    party?: { name: string; realm: string | null; spec: string | null; itemLevel: number | null }[];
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
    /** Criteria the character has done, so the Wowhead tooltip can tick them off. */
    criteriaDone?: number[];
    /** Neighbours in a series of the same achievement, such as 350 then 400 decor. */
    next?: number | null;
    previous?: number | null;
    reward?: WowAchievementReward | null;
    /** What the game lists under the achievement, when there is more than one thing to do. */
    criteria?: WowAchievementCriterion[];
}

export interface WowOwnCriterion {
    id: number;
    amount?: number;
    is_completed?: boolean;
    child_criteria?: WowOwnCriterion[];
}

export interface WowAchievementCriterion {
    id: number;
    name: string;
    /** Set when the criterion is itself an achievement. */
    achievementId: number | null;
}

export interface WowAchievementReward {
    /** Blizzard's wording, such as "Reward: Pureheart Courser Mount". */
    text: string;
    itemId: number | null;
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
        reward?: WowAchievementReward | null;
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
    /** Wide banner image from the adventure guide. */
    tile?: string | null;
    /** The adventure guide's blurb about the place. */
    description?: string | null;
    /** Every boss in the instance, in the adventure guide's order. */
    bosses?: { id: number; name: string }[];
    /** Every difficulty the instance comes in, as Blizzard difficulty types. */
    modes?: string[];
    /** Difficulties with at least one kill, easiest first. */
    difficulties: WowInstanceDifficulty[];
    /** Highest Mythic+ key completed this season. */
    bestKey?: WowBestKey;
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

export interface WowTalentChoice {
    talentId: number;
    spellId: number;
    name: string;
    icon: string | null;
}

export interface WowTalentNode {
    id: number;
    /** Position in the tree's own units, measured from its top left node. */
    x: number;
    y: number;
    type: 'ACTIVE' | 'PASSIVE' | 'CHOICE';
    maxRank: number;
    /** Nodes that lead into this one. */
    parents: number[];
    /** One entry, or two for a choice node. */
    choices: WowTalentChoice[];
    rank: number;
    /** The talent picked on a choice node. */
    chosen: number | null;
}

export interface WowTalentTree {
    name: string;
    nodes: WowTalentNode[];
    width: number;
    height: number;
    spent: number;
}

export interface WowSpecMastery {
    name: string;
    description: string | null;
}

export interface WowTalentData {
    className: string;
    specName: string;
    loadoutCode: string | null;
    classTree: WowTalentTree;
    specTree: WowTalentTree;
    heroTree: WowTalentTree | null;
    /** The hero tree's description from the game's hero talent screen. */
    heroBlurb?: string | null;
    /** The hero tree's first talent, which sums up what the tree does. */
    heroKeystone?: { name: string; description: string } | null;
}

/** Highest Talebound difficulty a boss or story was beaten on: 0 none, 1 Normal, 2 Veteran, 3 Heroic. */
export type WowTaleboundDifficulty = 0 | 1 | 2 | 3;

export interface WowTaleboundMember {
    id: number;
    name: string;
    realm: string;
    avatarUrl: string | null;
    ducats: number;
    earned: number;
    /** Per story, in the order of `WowTaleboundResponse.stories`. */
    stories: { bosses: WowTaleboundDifficulty[]; finished: WowTaleboundDifficulty }[];
}

export interface WowTaleboundStory {
    name: string;
    bosses: string[];
    /** The achievement for finishing the story, if it has one. */
    finish: string | null;
}

export interface WowTaleboundResponse {
    /** Each story, then the bosses outside any story. */
    stories: WowTaleboundStory[];
    ducatGoal: number;
    members: WowTaleboundMember[];
}
