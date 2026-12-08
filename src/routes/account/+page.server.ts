import { fail } from '@sveltejs/kit';
import { requireUser } from '$lib/server/auth/guards';
import {
	DISPLAY_NAME_RULES,
	isDisplayNameTaken,
	updateDisplayName,
	validDisplayName
} from '$lib/server/auth/users';

export const actions = {
	displayName: async (event) => {
		const user = requireUser(event);
		const form = await event.request.formData();
		const displayName = validDisplayName(form.get('displayName'));
		if (!displayName) return fail(400, { nameError: `Display names are ${DISPLAY_NAME_RULES}.` });
		if (await isDisplayNameTaken(displayName, user.id))
			return fail(400, { nameError: 'That display name is taken.' });
		await updateDisplayName(user.id, displayName);
		return { nameSaved: true };
	}
};
