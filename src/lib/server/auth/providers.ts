import { BattleNet, Discord } from 'arctic';
import { WOW_LOCALE, WOW_REGION } from '$lib/data/wow/editions';
import type { SyncedCharacter } from '$lib/server/members/profiles';
import { env } from '$env/dynamic/private';

export interface DiscordProfile {
	id: string;
	username: string;
	globalName: string | null;
	avatarUrl: string | null;
	email: string | null;
	emailVerified: boolean;
}

/** Discord sign-in is on when DISCORD_LOGIN=on and the Discord app's keys are set. */
export function discordEnabled(): boolean {
	return env.DISCORD_LOGIN === 'on' && !!env.DISCORD_CLIENT_ID && !!env.DISCORD_CLIENT_SECRET;
}

/** Battle.net sign-in is on when BATTLENET_LOGIN=on and the Blizzard app's keys are set. The keys alone only power the WoW pages. */
export function battleNetEnabled(): boolean {
	return env.BATTLENET_LOGIN === 'on' && !!env.BLIZZARD_CLIENT_ID && !!env.BLIZZARD_CLIENT_SECRET;
}

/** The Discord OAuth client, or null when Discord sign-in is off. */
export function discordClient(origin: string): Discord | null {
	if (!discordEnabled() || !env.DISCORD_CLIENT_ID || !env.DISCORD_CLIENT_SECRET) return null;
	return new Discord(env.DISCORD_CLIENT_ID, env.DISCORD_CLIENT_SECRET, `${origin}/auth/discord/callback`);
}

/** The Battle.net OAuth client, using the site's Blizzard API app, or null when Battle.net sign-in is off. */
export function battleNetClient(origin: string): BattleNet | null {
	if (!battleNetEnabled() || !env.BLIZZARD_CLIENT_ID || !env.BLIZZARD_CLIENT_SECRET) return null;
	return new BattleNet(env.BLIZZARD_CLIENT_ID, env.BLIZZARD_CLIENT_SECRET, `${origin}/auth/battlenet/callback`);
}

export const BATTLENET_SCOPES = ['openid', 'wow.profile'];

interface WowProfileResponse {
	wow_accounts?: {
		characters?: {
			name: string;
			level: number;
			realm: { slug: string; name: string };
			playable_class?: { id: number };
			playable_race?: { id: number };
			faction?: { type: string };
		}[];
	}[];
}

/** The Battle.net account id, BattleTag and every WoW character on it. */
export async function fetchBattleNetAccount(
	accessToken: string
): Promise<{ id: string; battleTag: string | null; characters: SyncedCharacter[] }> {
	const headers = { Authorization: `Bearer ${accessToken}` };
	const [userRes, wowRes] = await Promise.all([
		fetch('https://oauth.battle.net/userinfo', { headers, signal: AbortSignal.timeout(8000) }),
		fetch(`https://${WOW_REGION}.api.blizzard.com/profile/user/wow?namespace=profile-${WOW_REGION}&locale=${WOW_LOCALE}`, {
			headers,
			signal: AbortSignal.timeout(10000)
		})
	]);
	if (!userRes.ok) throw new Error(`Battle.net userinfo failed: ${userRes.status}`);
	// A 404 means the account has no WoW characters in this region.
	if (!wowRes.ok && wowRes.status !== 404) throw new Error(`WoW profile request failed: ${wowRes.status}`);

	const user = (await userRes.json()) as { id: number | string; battletag?: string };
	if (!user || !/^[1-9]\d{0,19}$/.test(String(user.id)) || (typeof user.id === 'number' && !Number.isSafeInteger(user.id))) throw new Error('Invalid Battle.net identity');
	const wow = wowRes.ok ? ((await wowRes.json()) as WowProfileResponse) : {};
	const characters = (wow.wow_accounts ?? []).flatMap((account) =>
		(account.characters ?? []).map((c) => ({
			realmSlug: c.realm.slug,
			realmName: c.realm.name,
			name: c.name,
			level: c.level,
			classId: c.playable_class?.id ?? null,
			raceId: c.playable_race?.id ?? null,
			faction: c.faction?.type ?? null
		}))
	);
	return { id: String(user.id), battleTag: user.battletag ?? null, characters };
}

export const DISCORD_SCOPES = ['identify', 'email'];

export async function fetchDiscordProfile(accessToken: string): Promise<DiscordProfile> {
	const res = await fetch('https://discord.com/api/v10/users/@me', {
		headers: { Authorization: `Bearer ${accessToken}` },
		signal: AbortSignal.timeout(8000)
	});
	if (!res.ok) throw new Error(`Discord profile request failed: ${res.status}`);
	const data = (await res.json()) as {
		id: string;
		username: string;
		global_name?: string | null;
		avatar?: string | null;
		email?: string | null;
		verified?: boolean;
	};
	if (typeof data.id !== 'string' || !/^\d{1,20}$/.test(data.id) || typeof data.username !== 'string') throw new Error('Invalid Discord identity');
	return {
		id: data.id,
		username: data.username,
		globalName: data.global_name ?? null,
		avatarUrl: data.avatar
			? `https://cdn.discordapp.com/avatars/${data.id}/${data.avatar}.png?size=128`
			: null,
		email: data.email ?? null,
		emailVerified: data.verified === true
	};
}

const STEAM_OPENID = 'https://steamcommunity.com/openid/login';

/** Steam sign-in is on when STEAM_LOGIN=on. It uses OpenID 2.0, so it needs no app keys; the STEAM key only adds the persona name. */
export function steamEnabled(): boolean {
	return env.STEAM_LOGIN === 'on';
}

export function steamLoginUrl(origin: string, returnTo: string): string {
	const params = new URLSearchParams({
		'openid.ns': 'http://specs.openid.net/auth/2.0',
		'openid.mode': 'checkid_setup',
		'openid.return_to': returnTo,
		'openid.realm': origin,
		'openid.identity': 'http://specs.openid.net/auth/2.0/identifier_select',
		'openid.claimed_id': 'http://specs.openid.net/auth/2.0/identifier_select'
	});
	return `${STEAM_OPENID}?${params}`;
}

/** Asks Steam to confirm the signed response and returns the SteamID64, or null when it doesn't check out. */
export async function verifySteamLogin(url: URL, returnTo: string): Promise<string | null> {
	const params = new URLSearchParams(url.searchParams);
	if (params.get('openid.mode') !== 'id_res' || params.get('openid.return_to') !== returnTo) return null;
	if (params.get('openid.op_endpoint') !== STEAM_OPENID) return null;
	const id = params.get('openid.claimed_id')?.match(/^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/)?.[1];
	const signed = new Set((params.get('openid.signed') ?? '').split(','));
	if (!id || params.get('openid.identity') !== params.get('openid.claimed_id') ||
		!['op_endpoint', 'return_to', 'response_nonce', 'assoc_handle', 'claimed_id', 'identity'].every(field => signed.has(field))) return null;
	params.set('openid.mode', 'check_authentication');
	const res = await fetch(STEAM_OPENID, { method: 'POST', body: params, signal: AbortSignal.timeout(8000) });
	if (!res.ok) return null;
	return /^is_valid:true\s*$/m.test(await res.text()) ? id : null;
}

/** The Steam persona name, when the STEAM web API key is set. */
export async function fetchSteamName(steamId: string): Promise<string | null> {
	if (!env.STEAM) return null;
	try {
		const res = await fetch(
			`https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?key=${env.STEAM}&steamids=${steamId}`,
			{ signal: AbortSignal.timeout(8000) }
		);
		if (!res.ok) return null;
		const body = (await res.json()) as { response?: { players?: { personaname?: string }[] } };
		return body.response?.players?.[0]?.personaname ?? null;
	} catch {
		return null;
	}
}
