import { writeFile } from 'node:fs/promises';

/** Writes tuned game data into its source file, with lists of numbers on one line as Prettier has them. */
export async function writeTuning(file: string, data: object): Promise<void> {
	const text = JSON.stringify(data, null, '\t').replace(/\[\n[-\d.,e\s]+\]/g, (list) =>
		JSON.stringify(JSON.parse(list)).replaceAll(',', ', ')
	);
	await writeFile(file, text + '\n');
}
