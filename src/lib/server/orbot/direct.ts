import type { MessageCreateOptions } from 'discord.js';
import type { OrbotContext } from '$lib/server/orbot/context';
import { closedToMessages } from '$lib/server/orbot/greeting';
import { holdsLease } from '$lib/server/orbot/lease';
import type { RelayRefusal } from '$lib/types/orbotRelay';

export interface DirectSent {
	channelId: string;
	/** The messages, in order. */
	ids: string[];
}

/** Why a direct message didn't go out. `started` when part of it did. */
export type DirectRefusal = RelayRefusal & { started: boolean };

/** Sends someone direct messages, one per part, with any buttons under the last. */
export async function sendDirect(
	ctx: OrbotContext,
	discordId: string,
	parts: string[],
	components: MessageCreateOptions['components'] = []
): Promise<DirectSent | DirectRefusal> {
	const ids: string[] = [];
	const refuse = (refused: string, status: number) => ({ refused, status, started: !!ids.length });
	try {
		let channelId = '';
		for (const [i, content] of parts.entries()) {
			// Another copy of the site may still be connected for a few seconds after taking over.
			if (!(await holdsLease()) || !ctx.live())
				return refuse('Orbot is moving to another copy of the site. Try again.', 503);
			const sent = await ctx.guild.client.users.send(discordId, {
				content,
				allowedMentions: { parse: [] },
				components: i === parts.length - 1 ? components : []
			});
			ids.push(sent.id);
			channelId = sent.channelId;
		}
		return { channelId, ids };
	} catch (err) {
		return closedToMessages(err)
			? refuse("They aren't in the Orb server or have direct messages off.", 409)
			: refuse(
					`Discord wouldn't take the message: ${err instanceof Error ? err.message : String(err)}`,
					502
				);
	}
}
