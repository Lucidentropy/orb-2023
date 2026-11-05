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
    players: {
        name: string;
        team: number;
        score: string;
        ping: number;
        packetLoss: number;
    }[];
};