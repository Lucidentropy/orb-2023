import { SITE_NAME } from '$lib/site';
import type { MailMessage } from '$lib/server/email/send';

function escapeHtml(value: string): string {
	return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function layout(heading: string, paragraphs: string[], link: { url: string; label: string }): string {
	const body = paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('');
	return `<div style="font-family:sans-serif;max-width:480px;margin:auto;color:#1a2633">
<h2>${escapeHtml(heading)}</h2>${body}
<p><a href="${escapeHtml(link.url)}" style="display:inline-block;padding:10px 16px;background:#1d6fa5;color:#fff;text-decoration:none;border-radius:4px">${escapeHtml(link.label)}</a></p>
<p style="font-size:12px;color:#667">Or paste this into your browser: ${escapeHtml(link.url)}</p>
</div>`;
}

export function verifyEmailMessage(to: string, displayName: string, url: string): MailMessage {
	const lines = [
		`Hi ${displayName},`,
		`Click the link below to confirm this is your email address for your ${SITE_NAME} account. The link works for one hour.`,
		`If you didn't make an account, you can ignore this email.`
	];
	return {
		to,
		subject: `Confirm your email for ${SITE_NAME}`,
		text: `${lines.join('\n\n')}\n\n${url}`,
		html: layout('Confirm your email', lines, { url, label: 'Confirm email' })
	};
}

export function resetPasswordMessage(to: string, displayName: string, url: string): MailMessage {
	const lines = [
		`Hi ${displayName},`,
		`Someone asked to reset the password for your ${SITE_NAME} account. Use the link below to pick a new one. It works for one hour.`,
		`If that wasn't you, you can ignore this email and your password stays the same.`
	];
	return {
		to,
		subject: `Reset your ${SITE_NAME} password`,
		text: `${lines.join('\n\n')}\n\n${url}`,
		html: layout('Reset your password', lines, { url, label: 'Choose a new password' })
	};
}
