import maxmind, { type CountryResponse, type Reader } from 'maxmind';

// DB-IP's free country database (CC BY 4.0), downloaded from https://db-ip.com/db/download/ip-to-country-lite
const DB_PATH = 'data/geoip/dbip-country-lite.mmdb';

let reader: Promise<Reader<CountryResponse> | null> | null = null;

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });

/** The two-letter country code for an IP, or null when it's unknown or the database is missing. */
export async function countryOf(ip: string): Promise<string | null> {
	reader ??= maxmind.open<CountryResponse>(DB_PATH).catch((err) => {
		console.warn(`[geoip] ${DB_PATH} not loaded, countries won't be recorded:`, err.message);
		return null;
	});
	const db = await reader;
	const address = ip.replace(/^::ffff:/, '');
	if (!db || !maxmind.validate(address)) return null;
	return db.get(address)?.country?.iso_code ?? null;
}

/** "DE" as "Germany". */
export function countryName(code: string): string {
	try {
		return regionNames.of(code) ?? code;
	} catch {
		return code;
	}
}
