import type { Socket } from 'node:net';

let address: string | null = null;

/** Notes where this server was reached, from a connection to it. */
export function noteOwnAddress({ localAddress, localPort }: Socket): void {
	if (!localAddress || !localPort) return;
	address = `${localAddress.includes(':') ? `[${localAddress}]` : localAddress}:${localPort}`;
}

/** The host and port this server last took a game connection at, or null before the first. */
export const ownAddress = (): string | null => address;
