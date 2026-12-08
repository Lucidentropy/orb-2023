import { randomUUID } from 'node:crypto';
import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import type { DevMail } from '$lib/types/auth';

export interface MailMessage {
	to: string;
	subject: string;
	text: string;
	html: string;
}

const OUTBOX_SIZE = 20;

// Kept on globalThis so dev reloads don't empty it.
const store = globalThis as typeof globalThis & { orbDevOutbox?: DevMail[] };
const outbox = (store.orbDevOutbox ??= []);

/**
 * Sends an email. There's no mail relay yet, so in development the message goes to an outbox
 * that the site shows in a modal, and in production it's only logged.
 */
export async function sendMail(message: MailMessage): Promise<void> {
	if (dev) {
		outbox.unshift({ id: randomUUID(), sentAt: Date.now(), ...message });
		outbox.length = Math.min(outbox.length, OUTBOX_SIZE);
		console.log(`[mail] to ${message.to}: ${message.subject}\n${message.text}`);
		return;
	}
	console.warn(`[mail] no relay configured, not sent: "${message.subject}"`);
}

/**
 * Whether the site can send email: once SMTP_URL is set, or in development with DEV_EMAIL=on
 * (mail then goes to the dev outbox). Without it, email sign-in, sign-up, resets and adding an
 * email are shown disabled.
 */
export function emailEnabled(): boolean {
	return !!env.SMTP_URL || (dev && env.DEV_EMAIL === 'on');
}

export function devOutbox(): DevMail[] {
	return dev ? outbox : [];
}
