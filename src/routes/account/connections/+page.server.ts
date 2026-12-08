import { fail } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { requireUser } from '$lib/server/auth/guards';
import { getLinkedAccounts, unlinkProvider } from '$lib/server/auth/users';

const ERRORS: Record<string, string> = {
	discord_failed: "Linking Discord didn't go through. Try again.",
	discord_linked_elsewhere: 'That Discord account is already linked to a different Orb account.'
};

export const load = async (event) => {
	const user = requireUser(event);
	return {
		linked: await getLinkedAccounts(user.id),
		discordEnabled: !!(env.DISCORD_CLIENT_ID && env.DISCORD_CLIENT_SECRET),
		error: ERRORS[event.url.searchParams.get('error') ?? ''] ?? null,
		justLinked: event.url.searchParams.get('linked')
	};
};

export const actions = {
	unlink: async (event) => {
		const user = requireUser(event);
		const ok = await unlinkProvider(user.id, 'discord');
		if (!ok)
			return fail(400, {
				message: "Discord is your only way to sign in. Set a password first, then you can unlink it."
			});
		return { unlinked: true };
	}
};
