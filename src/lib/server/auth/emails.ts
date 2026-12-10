import { env } from '$env/dynamic/private';
import { dev } from '$app/environment';
import { createEmailToken } from '$lib/server/auth/tokens';
import { sendMail } from '$lib/server/email/send';
import { resetPasswordMessage, verifyEmailMessage } from '$lib/server/email/templates';
import type { User } from '$lib/types/auth';

function mailOrigin(requestOrigin: string): string {
	return new URL(env.ORIGIN || (dev ? requestOrigin : '')).origin;
}

export async function sendVerificationEmail(user: User, origin: string): Promise<void> {
	if (!user.email) return;
	const token = await createEmailToken(user.id, 'verify', user.email);
	const url = `${mailOrigin(origin)}/verify-email?token=${token}`;
	await sendMail(verifyEmailMessage(user.email, user.displayName, url));
}

export async function sendPasswordResetEmail(user: User, origin: string): Promise<void> {
	if (!user.email) return;
	const token = await createEmailToken(user.id, 'reset', user.email);
	await sendMail(resetPasswordMessage(user.email, user.displayName, `${mailOrigin(origin)}/reset-password/${token}`));
}
