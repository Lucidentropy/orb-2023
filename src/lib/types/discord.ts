export interface DiscordGame {
    name: string;
    /** When they started playing, if Discord gives it. */
    started_at?: string | null;
}

/** A Nitro display name style: Discord's font and effect numbers and up to four 0xRRGGBB colours. */
export interface DiscordNameStyle {
    font: number;
    effect: number;
    colors: number[];
}

export interface DiscordMember {
    id: string;
    username: string;
    avatar_url: string;
    status: string;
    channel_id: string | null;
    self_mute: boolean;
    self_deaf?: boolean;
    self_video?: boolean;
    streaming?: boolean;
    game?: DiscordGame | null;
    name_style?: DiscordNameStyle | null;
}

export interface DiscordChannel {
    id: string;
    name: string;
    position: number;
    /** When the current call started, if known. */
    active_since?: string | null;
    /** The reaction GIF set on the channel, without size or format. */
    hangout_url?: string | null;
}

export interface DiscordData {
    id: string;
    name: string;
    instant_invite: string | null;
    presence_count: number;
    member_count?: number;
    /** Built from Orbot's live connection rather than Discord's cached widget. */
    live?: boolean;
    channels: DiscordChannel[];
    members: DiscordMember[];
    game_icons?: Record<string, string>;
}