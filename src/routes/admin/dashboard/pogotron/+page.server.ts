import { fail } from '@sveltejs/kit';
import { requirePermission } from '$lib/server/auth/guards';
import { audit } from '$lib/server/audit';
import { pogotronClips } from '$lib/server/admin/pogotronPanel';
import { addClip, parseClipUrl, removeClip, setClipDisabled } from '$lib/server/pogotron';

export const load = () => pogotronClips();

/** Reads the clip id from a row's form. */
async function clipId(request: Request): Promise<number | null> {
	const id = Number((await request.formData()).get('id'));
	return Number.isInteger(id) ? id : null;
}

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
		const id = await clipId(event.request);
		if (id === null) return fail(400, { message: 'No clip picked.' });
		const clip = await removeClip(id);
		if (!clip) return fail(404, { message: 'That clip was already removed.' });
		await audit(event, { action: 'admin_pogotron_clip_removed', target: null, details: { game: clip.game, domain: clip.domain, token: clip.token } });
		return { done: `Removed ${clip.token}.` };
	},
	disable: async (event) => {
		requirePermission(event, 'admin.manage');
		const id = await clipId(event.request);
		if (id === null) return fail(400, { message: 'No clip picked.' });
		const clip = await setClipDisabled(id, true);
		if (!clip) return fail(404, { message: 'That clip is already disabled or gone.' });
		await audit(event, { action: 'admin_pogotron_clip_disabled', target: null, details: { game: clip.game, domain: clip.domain, token: clip.token } });
		return { done: `Disabled ${clip.token}.` };
	},
	enable: async (event) => {
		requirePermission(event, 'admin.manage');
		const id = await clipId(event.request);
		if (id === null) return fail(400, { message: 'No clip picked.' });
		const clip = await setClipDisabled(id, false);
		if (!clip) return fail(404, { message: 'That clip is gone.' });
		await audit(event, { action: 'admin_pogotron_clip_enabled', target: null, details: { game: clip.game, domain: clip.domain, token: clip.token } });
		return { done: `Put ${clip.token} back in the rotation.` };
	}
};
