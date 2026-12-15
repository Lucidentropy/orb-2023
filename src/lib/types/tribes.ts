// lib/types/tribes.ts

/** A team as reported by a game server; `score` is a tab-separated row using `%t` for the team name. */
export type TribesTeam = {
    name: string;
    score: string;
};

/** A player as reported by a game server; `score` is a tab-separated row using `%n`, `%p` and `%l` placeholders. */
export type TribesPlayer = {
    name: string;
    team: number;
    score: string;
    ping: number;
    pl: number;
};

/** Everything a game server reports about itself in a single query reply. */
export type TribesServerInfo = {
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

/** A queried game server: its reply plus where it lives and how long it took to answer. */
export type TribesServer = TribesServerInfo & {
    address: string;
    ping: number;
};

/** Teams and players decoded from the native query's scoreboard rows. */
export type TribesScoreboard = {
    teams: TribesTeam[];
    players: TribesPlayer[];
};

/** A node in the Huffman tree used to decode native query strings; negative child indexes are leaf symbols. */
export type TribesHuffmanNode = {
    pop: number;
    zero: number;
    one: number;
};

/** A raw master server reply: its identity and the game server addresses it lists. */
export type TribesMasterQueryResult = {
    address: string;
    name: string;
    motd: string;
    ping: number;
    servers: string[];
};

/** A master server's status as shown in the combined listing. */
export type TribesMaster = {
    address: string;
    name: string;
    motd: string;
    ping: number | null;
    serverCount: number;
    online: boolean;
};

/** The combined result of querying every master server and every game server they list. */
export type TribesStatus = {
    masters: TribesMaster[];
    servers: TribesServer[];
    unreachable: number;
    totalPlayers: number;
    fetchedAt: string;
};

/** A header row and its matching value rows, used to build table columns. */
export type TribesColumnTable = {
    headers: string[];
    rows: string[][];
};

/** One row of the server list returned by `/api/tribes/master`. */
export type LegacyTribesListServer = {
    address: string;
    name: string;
    ping: number;
    map: string;
    currentPlayers: number;
    maxPlayers: number;
    /** Names of the players on the server, matched against the buddy list. */
    players: string[];
    server: {
        game: string;
        version: string;
        mods: string;
        needpass: boolean;
        dedicated: boolean;
    };
};

/** The `/api/tribes/master` response. */
export type LegacyTribesMasterResponse = {
    masters: TribesMaster[];
    servers: LegacyTribesListServer[];
    totalPlayers: number;
    fetchedAt: string;
};

/** A team in the `/api/tribes/[ip]` response. */
export type LegacyTribesTeam = {
    id: number;
    name: string;
    score: string;
    playercount: number;
};

/** A player in the `/api/tribes/[ip]` response; `columns` lines up with the detail's `playerColumns`. */
export type LegacyTribesPlayer = {
    name: string;
    team: number;
    score: string;
    ping: number;
    packetLoss: number;
    columns: string[];
};

/** The `/api/tribes/[ip]` response shown in the server modal. */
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
    teams: LegacyTribesTeam[];
    playerColumns: string[];
    players: LegacyTribesPlayer[];
};

/** A game server that can be embedded on another site, and where its embed renders. */
export type TribesEmbedServer = {
    address: string;
    name: string;
    framePath: string;
    mountId: string;
};

/** The live summary baked into the embed script's status button. */
export type TribesEmbedStatus = {
    name: string;
    players: number;
    maxPlayers: number;
};

/** Settings passed into the embed script when it is served. */
export type TribesEmbedConfig = {
    origin: string;
    framePath: string;
    mountId: string;
    name: string;
    status: TribesEmbedStatus | null;
};

/** A message from the embed frame to the embed script on the host page. */
export type TribesEmbedMessage = {
    source: 'orb-tribes';
    type: 'ready' | 'close' | 'error';
};

/** Data for the embed frame page at `/tribes/pcrpg`. */
export type TribesEmbedPageData = {
    hideChrome: boolean;
    server: LegacyTribesServerDetail | null;
};

/** An external Tribes resource; defunct links are shown struck through. */
export type TribesLink = {
    label: string;
    href: string;
    defunct?: boolean;
};

/** A site that hosts Tribes downloads. */
export type TribesDownloadSource = {
    name: string;
    href: string;
};

/** One mirror of a download: source id, URL and an optional format note. */
export type TribesDownloadLink = [source: string, href: string, label?: string];

/** A titled set of hand-picked base game downloads. */
export type TribesDownloadGroup = {
    title: string;
    items: { name: string; type?: string; size: string; note: string; links: TribesDownloadLink[] }[];
};

/** A catalog tab and the whole collections linked from it. */
export type TribesDownloadCategory = {
    id: string;
    label: string;
    collections: [label: string, href: string][];
};

/** The file index in `static/data/tribes-downloads.json`, keyed by category id. */
export type TribesCatalog = Record<
    string,
    [name: string, group: string, detail: string, links: TribesDownloadLink[]][]
>;

/** Data for the `/tribes` page. */
export type TribesPageData = {
    links: TribesLink[];
    /** The header's map when the URL names none, picked on each page load. */
    randomMap: string;
    /** Picks one of the map's recordings when it has several, from 0 up to 1. */
    replayPick: number;
};

/** A column the server list can be sorted by. */
export type TribesSortKey =
    | 'favorite'
    | 'name'
    | 'ping'
    | 'game'
    | 'map'
    | 'currentPlayers'
    | 'version'
    | 'mods';

/** A server list column header; only sortable columns have a key. */
export type TribesColumn = {
    label: string;
    key?: TribesSortKey;
    /** Width in the game's pixels, from its default `$pref::ServerColumnDisplay` values. */
    width: number;
};

/** Props for the server detail modal. */
export type TribesServerModalProps = {
    server: LegacyTribesServerDetail;
    onClose: () => void;
    embedded?: boolean;
};

/** A VGS menu entry: opens a submenu, or plays a voice clip and/or posts a chat phrase. */
export type TribesVgsItem = {
    key: string;
    label: string;
    phrase?: string;
    sound?: string;
    subMenu?: string;
};

/** A page of the VGS voice menu. */
export type TribesVgsMenu = {
    id: string;
    title: string;
    items: TribesVgsItem[];
};
/** A mission the replay header can draw, with the files built from its .MIS, .ted and volumes. */
export type TribesMap = {
    id: string;
    name: string;
    /** Square terrain block: u16 heights, then light, tile slot and tile flags bytes. */
    terrain: string;
    /** Game x and y of the terrain grid's first corner, in meters. */
    origin: number;
    /** Heights the u16 range maps to, in meters. */
    heightRange: [number, number];
    /** The world's ground tiles and sky, shared by every mission on that world. */
    world: { tiles: string; sky?: string };
    interiors: { data: string; textures: string; lightmaps: string };
    /** Haze start and end distance. */
    haze: [number, number];
    /** The CD track the mission plays ($cdTrack in the .MIS); track 1 is the game data. */
    cdTrack?: number;
    skyHeight: number;
    /** Solid sky RGB from a mission without a sky material list. */
    skyColor?: [number, number, number];
    /** Sky panels the mission turns the band by (its first textures[] entry). */
    skyShift?: number;
    sun: { azimuth: number; incidence: number };
    /** Active mission rain. Wind is in game x, y, z order. */
    rain?: { intensity: number; wind: [number, number, number] };
    /** Active mission snow, the same Snowfall object with rain off. */
    snow?: { intensity: number; wind: [number, number, number] };
    /** Team bases: game x, y, height and rotation about up. */
    bases: [number, number, number, number][];
    /** The mission's observer drop points: name, game x, y, height, tilt and heading. */
    observers: [string, number, number, number, number, number][];
    /** Each team's drop points: game x, y and height. */
    spawns?: [number, number, number][][];
    /** Bots per team running around the map when no recording plays. Needs `spawns`. */
    bots?: number;
    /** Hand-placed bot route nodes (game x, y, height) and the pairs of nodes linked, for paths through interiors. */
    botNav?: { nodes: [number, number, number][]; links: [number, number][] };
};

/** A recording converted for the replay header. */
export type TribesReplay = {
    id: string;
    map: string;
    title: string;
    file: string;
    /** The mod the match was played on, whose scripts (src/lib/data/tribes/mods/<mod>/scripts.vol) define its weapons, sounds and timings. */
    mod: string;
    /** Shown beside the scoreboard: when it was played, the mission type and whose recording it is. */
    date?: string;
    missionType?: string;
    recordedBy?: string;
};
