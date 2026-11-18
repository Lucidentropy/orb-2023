// lib/server/tribes.ts
import dgram from 'node:dgram';
import { randomInt } from 'node:crypto';
import type {
    TribesMaster,
    TribesMasterQueryResult,
    TribesPlayer,
    TribesServer,
    TribesStatus,
    TribesTeam,
    LegacyTribesListServer,
    LegacyTribesMasterResponse,
    LegacyTribesServerDetail,
    TribesEmbedServer,
    TribesLink
} from '$lib/types/tribes';

export const TRIBES_MASTERS = [
    't1m1.tribes1.co:28000',
    't1m2.tribes1.co:28000',
    't1m3.tribes1.co:28000',
    't1m1.pu.net:28000',
    't1m2.pu.net:28000',
    't1m3.pu.net:28000'
];

class PacketReader {
    private buf: Buffer;
    private pos = 0;

    constructor(buf: Buffer) {
        this.buf = buf;
    }

    get remaining(): number {
        return this.buf.length - this.pos;
    }

    private need(n: number): void {
        if (this.pos + n > this.buf.length) throw new Error('Unexpected end of packet');
    }

    byte(): number {
        this.need(1);
        return this.buf[this.pos++];
    }

    u16le(): number {
        this.need(2);
        const v = this.buf.readUInt16LE(this.pos);
        this.pos += 2;
        return v;
    }

    u16be(): number {
        this.need(2);
        const v = this.buf.readUInt16BE(this.pos);
        this.pos += 2;
        return v;
    }

    pascal(): string {
        const len = this.byte();
        this.need(len);
        const s = this.buf.toString('latin1', this.pos, this.pos + len);
        this.pos += len;
        return s;
    }

    addressPort(): string {
        if (this.byte() !== 6) throw new Error('Invalid address length');
        const ip = [this.byte(), this.byte(), this.byte(), this.byte()].join('.');
        return `${ip}:${this.u16le()}`;
    }
}

function splitAddress(address: string): { host: string; port: number } {
    const idx = address.lastIndexOf(':');
    const port = Number(address.slice(idx + 1));
    if (idx < 1 || !Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error(`Invalid address: ${address}`);
    }
    return { host: address.slice(0, idx), port };
}

function exchange(
    address: string,
    packet: Buffer,
    timeoutMs: number,
    onMessage: (msg: Buffer) => boolean
): Promise<number> {
    const { host, port } = splitAddress(address);
    return new Promise((resolve, reject) => {
        const socket = dgram.createSocket('udp4');
        const started = performance.now();
        let ping: number | null = null;
        let done = false;

        const finish = (err?: Error) => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            socket.close();
            if (err) reject(err);
            else resolve(ping ?? 0);
        };

        const timer = setTimeout(() => {
            if (ping === null) finish(new Error(`Timed out: ${address}`));
            else finish();
        }, timeoutMs);

        socket.on('error', (err) => finish(err));
        socket.on('message', (msg) => {
            try {
                const complete = onMessage(msg);
                ping ??= Math.round(performance.now() - started);
                if (complete) finish();
            } catch (err) {
                finish(err instanceof Error ? err : new Error(String(err)));
            }
        });
        socket.connect(port, host, (err?: Error) => {
            if (err) finish(err);
            else socket.send(packet, (sendErr) => sendErr && finish(sendErr));
        });
    });
}

export async function queryMaster(address: string, timeoutMs = 3000): Promise<TribesMasterQueryResult> {
    const key = randomInt(0, 0x10000);
    const packet = Buffer.from([0x10, 0x03, 0xff, 0x00, key & 0xff, key >> 8, 0x00, 0x00]);
    const received = new Set<number>();
    const servers = new Set<string>();
    let name = '';
    let motd = '';

    const ping = await exchange(address, packet, timeoutMs, (msg) => {
        const r = new PacketReader(msg);
        if (r.byte() !== 0x10 || r.byte() !== 0x06) throw new Error('Invalid master response');
        const packetNumber = r.byte();
        const packetTotal = r.byte();
        if (!packetNumber || !packetTotal || packetNumber > packetTotal) throw new Error('Invalid packet sequence');
        if (r.u16le() !== key) throw new Error('Key mismatch');
        if (r.byte() !== 0x00 || r.byte() !== 0x66) throw new Error('Invalid master header');

        const packetName = r.pascal();
        const packetMotd = r.pascal();
        if (received.size === 0) {
            name = packetName;
            motd = packetMotd;
        }

        const count = r.u16be();
        for (let i = 0; i < count; i++) servers.add(r.addressPort());

        received.add(packetNumber);
        return received.size >= packetTotal;
    });

    return { address, name, motd, ping, servers: [...servers] };
}

export async function queryServer(address: string, timeoutMs = 2000): Promise<TribesServer> {
    const key = randomInt(0, 0x10000);
    const packet = Buffer.from([0x62, key & 0xff, key >> 8]);
    let parsed = null as Omit<TribesServer, 'address' | 'ping'> | null;

    const ping = await exchange(address, packet, timeoutMs, (msg) => {
        const r = new PacketReader(msg);
        if (r.byte() !== 0x63) throw new Error('Invalid server response');
        if (r.u16le() !== key) throw new Error('Key mismatch');
        if (r.byte() !== 0x62) throw new Error('Invalid server header');

        const game = r.pascal();
        const version = r.pascal();
        const name = r.pascal();
        const dedicated = r.byte() === 1;
        const password = r.byte() === 1;
        const numPlayers = r.byte();
        const maxPlayers = r.byte();
        const cpuSpeed = r.u16le();
        const mod = r.pascal();
        const serverType = r.pascal();
        const mission = r.pascal();
        const info = r.pascal();
        const numTeams = r.byte();
        const teamScoreHeader = r.pascal();
        const playerScoreHeader = r.pascal();

        const teams: TribesTeam[] = Array.from({ length: numTeams }, () => ({
            name: r.pascal(),
            score: r.pascal()
        }));

        const players: TribesPlayer[] = Array.from({ length: numPlayers }, () => {
            const playerPing = r.byte();
            const pl = r.byte();
            const team = r.byte();
            return { name: r.pascal(), score: r.pascal(), ping: playerPing, pl, team };
        });

        parsed = {
            game,
            version,
            name,
            dedicated,
            password,
            numPlayers,
            maxPlayers,
            cpuSpeed,
            mod,
            serverType,
            mission,
            info,
            teamScoreHeader,
            playerScoreHeader,
            teams,
            players
        };
        return true;
    });

    if (!parsed) throw new Error(`No data: ${address}`);
    return { address, ping, ...parsed };
}

export async function fetchTribesStatus(masters: string[] = TRIBES_MASTERS): Promise<TribesStatus> {
    const masterResults = await Promise.allSettled(masters.map((m) => queryMaster(m)));

    const masterList: TribesMaster[] = masters.map((address, i) => {
        const result = masterResults[i];
        if (result.status === 'fulfilled') {
            const { name, motd, ping, servers } = result.value;
            return { address, name, motd, ping, serverCount: servers.length, online: true };
        }
        return { address, name: '', motd: '', ping: null, serverCount: 0, online: false };
    });

    const addresses = new Set(
        masterResults.flatMap((r) => (r.status === 'fulfilled' ? r.value.servers : []))
    );
    if (addresses.size === 0) throw new Error('No master servers responded');

    const serverResults = await Promise.allSettled([...addresses].map((a) => queryServer(a)));
    const servers = serverResults
        .flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
        .sort((a, b) => b.numPlayers - a.numPlayers || a.name.localeCompare(b.name));

    return {
        masters: masterList,
        servers,
        unreachable: addresses.size - servers.length,
        totalPlayers: servers.reduce((sum, s) => sum + s.numPlayers, 0),
        fetchedAt: new Date().toISOString()
    };
}

export function toLegacyListServer(s: TribesServer): LegacyTribesListServer {
    return {
        address: s.address,
        name: s.name,
        ping: s.ping,
        map: s.mission,
        currentPlayers: s.numPlayers,
        maxPlayers: s.maxPlayers,
        server: {
            game: s.game,
            mods: s.mod,
            needpass: s.password,
            dedicated: s.dedicated
        }
    };
}

export function toLegacyMaster(status: TribesStatus): LegacyTribesMasterResponse {
    return {
        masters: status.masters,
        servers: status.servers.map(toLegacyListServer),
        totalPlayers: status.totalPlayers,
        fetchedAt: status.fetchedAt
    };
}

const PLACEHOLDERS = new Set(['%n', '%t', '%p', '%l']);

function splitColumns(row: string): string[] {
    return row.split('\t').map((c) => c.replace(/[^\x20-\x7E]/g, '').trim());
}

function extractScore(header: string, row: string, skip: string[]): string {
    const columns = splitColumns(header);
    const values = splitColumns(row);

    const scoreIdx = columns.findIndex((c) => /score/i.test(c));
    if (scoreIdx >= 0) return values[scoreIdx] ?? '';

    return values
        .filter((v, i) => v && !PLACEHOLDERS.has(v) && !skip.includes(v) && !/^(team|name|ping|pl)$/i.test(columns[i] ?? ''))
        .join(' / ');
}

export function toLegacyDetail(s: TribesServer): LegacyTribesServerDetail {
    const teams = s.teams.map((t, id) => ({
        id,
        name: t.name,
        score: extractScore(s.teamScoreHeader, t.score, [t.name]),
        playercount: s.players.filter((p) => p.team === id).length
    }));

    const unassigned = s.players.filter((p) => p.team >= teams.length);
    for (const id of new Set(unassigned.map((p) => p.team))) {
        teams.push({
            id,
            name: 'Observer',
            score: '',
            playercount: unassigned.filter((p) => p.team === id).length
        });
    }

    return {
        server: {
            name: s.name,
            address: s.address,
            ping: s.ping,
            packetLoss: 0,
            map: s.mission,
            description: ` ${s.info}`
        },
        game: {
            game: s.game,
            version: s.version,
            mods: s.mod,
            dedicated: s.dedicated,
            needpass: s.password
        },
        teams,
        players: s.players.map((p) => ({
            name: p.name,
            team: p.team,
            score: extractScore(s.playerScoreHeader, p.score, [p.name, teams.find((t) => t.id === p.team)?.name ?? '']),
            ping: p.ping * 4,
            packetLoss: p.pl
        }))
    };
}

export const TRIBES_EMBEDS = {
    pcrpg: { address: '3.137.189.137:28001', name: "Particle's Custom RPG" }
} satisfies Record<string, TribesEmbedServer>;

export const TRIBES_LINKS: TribesLink[] = [
    { label: "Particle's Custom RPG", href: 'https://www.pcrpg.org/' },
    { label: 'Annihilation Mod', href: 'https://www.annihilation.info/' },
    { label: 'Starsiege: Tribes - TheExiled Library', href: 'https://library.theexiled.pwnageservers.com/category.php?id=167' },
    { label: 'Tribes 1 Resource Thread - TribalWar', href: 'https://www.tribalwar.com/forums/showthread.php?t=607313' },
    { label: 'Tribes 1 Links Thread - TribalWar', href: 'https://www.tribalwar.com/forums/showthread.php?t=225377' },
    { label: 'Scripts for Tribes 1.40 - TribalWar', href: 'https://www.tribalwar.com/forums/showthread.php?t=607365' },
    { label: 'playt1.com - How to Get Back In', href: 'https://playt1.com/' },
    { label: 'Tribes 1 Demo Archive - twdemos', href: 'https://twdemos.iateyourbaby.com/' },
    { label: 'Starsiege: Tribes - ModDB', href: 'https://www.moddb.com/games/tribes' },
    { label: 'Starsiege: Tribes - PCGamingWiki', href: 'https://www.pcgamingwiki.com/wiki/Starsiege:_Tribes' },
    { label: 'Starsiege: Tribes - Wikipedia', href: 'https://en.wikipedia.org/wiki/Starsiege:_Tribes' },
    { label: 'tribes1game.com - Community Hub', href: 'http://www.tribes1game.com/', defunct: true },
    { label: 'tribesmasterserver.com', href: 'https://www.tribesmasterserver.com/', defunct: true },
    { label: 'Tribes 1 Master Server Query - maxogc.net', href: 'https://www.maxogc.net/tribes/master/index.php', defunct: true },
    { label: 't1m1.pu.net', href: 'https://t1m1.pu.net/', defunct: true },
];