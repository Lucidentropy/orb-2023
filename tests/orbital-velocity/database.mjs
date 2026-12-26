// Stands in for the site's database, so that a test run opens no connections.
export const database = {
	down: false,
	rows: {},
	writes: [],
	reset() {
		this.down = false;
		this.rows = {};
		this.writes = [];
	}
};

export function sql(strings, ...values) {
	if (!Object.hasOwn(strings, 'raw')) return strings;
	if (database.down) return Promise.reject(new Error('The database is down'));
	const text = strings.join('?');
	const [, table] = /(?:FROM|INTO|UPDATE)\s+(\w+)/.exec(text) ?? [];
	if (/^\s*SELECT/.test(text)) return Promise.resolve(structuredClone(database.rows[table] ?? []));
	database.writes.push({ table, values });
	return Promise.resolve([]);
}

sql.json = (value) => value;

export async function runMigrations() {
	if (database.down) throw new Error('The database is down');
}
