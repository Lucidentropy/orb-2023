import { fail } from '@sveltejs/kit';
import { requirePermission } from '$lib/server/auth/guards';
import { audit } from '$lib/server/audit';
import { pogotronClips } from '$lib/server/admin/pogotronPanel';
import { addClip, autoDisabled, checkClip, confirmSource, parseClipUrl, removeClip, renameGame, setClipDisabled } from '$lib/server/pogotron';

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
		const result = await addClip(game, clip.domain, clip.token);
		if ('error' in result) return fail(400, { message: result.error, game, url });
		await audit(event, { action: 'admin_pogotron_clip_added', target: null, details: { game: game.trim(), ...clip } });
		return { done: `Added ${clip.token}.`, ...clip, confirmedUrl: result.confirmedUrl };
	},
	rename: async (event) => {
		requirePermission(event, 'admin.manage');
		const form = await event.request.formData();
		const oldGame = String(form.get('oldGame') ?? '');
		const result = await renameGame(oldGame, String(form.get('newGame') ?? ''));
		if ('error' in result) return fail(result.status, { renameError: result.error });
		const { game, count } = result;
		await audit(event, { action: 'admin_pogotron_game_renamed', target: null, details: { oldGame, game, count } });
		return { renamedGame: game, done: `Renamed ${count} ${count === 1 ? 'clip' : 'clips'} to ${game}.` };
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
	confirm: async (event) => {
		requirePermission(event, 'admin.manage');
		const form = await event.request.formData();
		const url = String(form.get('url') ?? '');
		if (!(await confirmSource(String(form.get('domain') ?? ''), String(form.get('token') ?? ''), url))) {
			return fail(400, { message: `${url} isn't one of this clip's addresses.` });
		}
		return { confirmed: true };
	},
	check: async (event) => {
		requirePermission(event, 'admin.manage');
		const id = await clipId(event.request);
		if (id === null) return fail(400, { message: 'No clip picked.' });
		const result = await checkClip(id);
		if (result === 'disabled') {
			await audit(event, { action: 'admin_pogotron_clip_disabled', target: null, details: { id, auto: true } });
		}
		return { checked: result };
	},
	reactivate: async (event) => {
		requirePermission(event, 'admin.manage');
		const form = await event.request.formData();
		const id = Number(form.get('id'));
		if (!Number.isInteger(id)) return fail(400, { message: 'No clip picked.' });
		if (!(await autoDisabled(id))) return fail(400, { message: 'Only auto-disabled clips come back on their own.' });
		const clip = await setClipDisabled(id, false);
		if (!clip) return fail(404, { message: 'That clip is gone.' });
		await confirmSource(clip.domain, clip.token, String(form.get('url') ?? ''));
		await audit(event, { action: 'admin_pogotron_clip_enabled', target: null, details: { game: clip.game, domain: clip.domain, token: clip.token, loaded: true } });
		return { reactivated: true };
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
