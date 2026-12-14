import { fail } from '@sveltejs/kit';
import { requirePermission } from '$lib/server/auth/guards';
import { audit } from '$lib/server/audit';
import { pogotronClips } from '$lib/server/admin/pogotronPanel';
import { addClip, parseClipUrl, removeClip } from '$lib/server/pogotron';

export const load = () => pogotronClips();

export const actions = {
	add: async (event) => {
		requirePermission(event, 'admin.manage');
		const form = await event.request.formData();
		const game = String(form.get('game') ?? '');
		const url = String(form.get('url') ?? '');
		const clip = parseClipUrl(url);
		if (!clip) return fail(400, { message: 'Use a v.redd.it or Imgur video link.', game, url });
		const error = await addClip(game, clip.domain, clip.token);
		if (error) return fail(400, { message: error, game, url });
		await audit(event, { action: 'admin_pogotron_clip_added', target: null, details: { game: game.trim(), ...clip } });
		return { done: `Added ${clip.token}.`, ...clip };
	},
	remove: async (event) => {
		requirePermission(event, 'admin.manage');
		const id = Number((await event.request.formData()).get('id'));
		if (!Number.isInteger(id)) return fail(400, { message: 'No clip picked.' });
		const clip = await removeClip(id);
		if (!clip) return fail(404, { message: 'That clip was already removed.' });
		await audit(event, { action: 'admin_pogotron_clip_removed', target: null, details: { game: clip.game, domain: clip.domain, token: clip.token } });
		return { done: `Removed ${clip.token}.` };
	}
};
