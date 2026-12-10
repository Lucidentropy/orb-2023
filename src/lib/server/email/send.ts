import { error } from '@sveltejs/kit';
import nodemailer from 'nodemailer';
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

const smtp = env.SMTP_URL ? nodemailer.createTransport(env.SMTP_URL, { disableFileAccess: true, disableUrlAccess: true }) : null;

export async function sendMail(message: MailMessage): Promise<void> {
	if (dev && env.DEV_EMAIL === 'on') {
		outbox.unshift({ id: randomUUID(), sentAt: Date.now(), ...message });
		outbox.length = Math.min(outbox.length, OUTBOX_SIZE);
		return;
	}
	if (!smtp || !env.MAIL_FROM) throw new Error('Email delivery is unavailable');
	try {
		await smtp.sendMail({ ...message, from: env.MAIL_FROM, to: { name: '', address: message.to } });
	} catch (cause) {
		console.error('[mail] delivery failed', (cause as { code?: string }).code ?? 'unknown');
		error(503, 'Email delivery is temporarily unavailable.');
	}
}

export function emailEnabled(): boolean {
	return (dev && env.DEV_EMAIL === 'on') || (!!smtp && !!env.MAIL_FROM && !!env.ORIGIN);
}

export function devOutbox(): DevMail[] {
	return dev ? outbox : [];
}
