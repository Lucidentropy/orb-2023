import { requireUser } from '$lib/server/auth/guards';

export const load = (event) => {
	const user = requireUser(event);
	return {
		account: {
			displayName: user.displayName,
			email: user.email,
			emailVerified: user.emailVerified,
			hasPassword: user.hasPassword,
			role: user.role,
			createdAt: user.createdAt
		}
	};
};
