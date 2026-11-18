export type TribesTeam = {
    name: string;
    score: string;
};

export type TribesPlayer = {
    name: string;
    team: number;
    score: string;
    ping: number;
    pl: number;
};

export type TribesServer = {
    address: string;
    ping: number;
    name: string;
    game: string;
    version: string;
    mod: string;
    serverType: string;
    mission: string;
    info: string;
    dedicated: boolean;
    password: boolean;
    cpuSpeed: number;
    numPlayers: number;
    maxPlayers: number;
    teamScoreHeader: string;
    playerScoreHeader: string;
    teams: TribesTeam[];
    players: TribesPlayer[];
};

export type TribesMasterQueryResult = {
    address: string;
    name: string;
    motd: string;
    ping: number;
    servers: string[];
};

export type TribesMaster = {
    address: string;
    name: string;
    motd: string;
    ping: number | null;
    serverCount: number;
    online: boolean;
};

export type TribesStatus = {
    masters: TribesMaster[];
    servers: TribesServer[];
    unreachable: number;
    totalPlayers: number;
    fetchedAt: string;
};

export type LegacyTribesListServer = {
    address: string;
    name: string;
    ping: number;
    map: string;
    currentPlayers: number;
    maxPlayers: number;
    server: {
        game: string;
        mods: string;
        needpass: boolean;
        dedicated: boolean;
    };
};

export type LegacyTribesMasterResponse = {
    masters: TribesMaster[];
    servers: LegacyTribesListServer[];
    totalPlayers: number;
    fetchedAt: string;
};

export type LegacyTribesServerDetail = {
    server: {
        name: string;
        address: string;
        ping: number;
        packetLoss: number;
        map: string;
        description: string;
    };
    game: {
        game: string;
        version: string;
        mods: string;
        dedicated: boolean;
        needpass: boolean;
    };
    teams: {
        id: number;
        name: string;
        score: string;
        playercount: number;
    }[];
    playerColumns: string[];
    players: {
        name: string;
        team: number;
        score: string;
        ping: number;
        packetLoss: number;
        columns: string[];
    }[];
};

export type TribesEmbedServer = {
    address: string;
    name: string;
};

export type TribesEmbedStatus = {
    name: string;
    players: number;
    maxPlayers: number;
};

export type TribesEmbedConfig = {
    origin: string;
    framePath: string;
    mountId: string;
    name: string;
    status: TribesEmbedStatus | null;
};

export type TribesEmbedMessage = {
    source: 'orb-tribes';
    type: 'ready' | 'close' | 'error';
};

export type TribesServerModalProps = {
    server: LegacyTribesServerDetail;
    onClose: () => void;
    embedded?: boolean;
};

export type TribesLink = {
    label: string;
    href: string;
    defunct?: boolean;
};

export type TribesPageData = {
    links: TribesLink[];
};

export type TribesEmbedPageData = {
    hideChrome: boolean;
    server: LegacyTribesServerDetail | null;
};

export type TribesSortKey = 'name' | 'ping' | 'game' | 'map' | 'currentPlayers' | 'mods';

export type TribesColumn = {
    label: string;
    key?: TribesSortKey;
};