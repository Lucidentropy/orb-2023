import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const USAGE = 'Usage: node cost.mjs [work <issue number> | idle]';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const stateFile = process.env.OV_COST_FILE ?? path.join(root, 'data', 'ov-issue-costs.json');
const sessionId = process.env.CLAUDE_CODE_SESSION_ID;
const logs = path.join(
	process.env.CLAUDE_CONFIG_DIR ?? path.join(os.homedir(), '.claude'),
	'projects'
);

// Prices relative to one fresh input token, so the total tracks cost rather than raw size.
const weigh = (usage) => {
	const written = usage.cache_creation_input_tokens ?? 0;
	const hourly = usage.cache_creation?.ephemeral_1h_input_tokens ?? 0;
	return (
		(usage.input_tokens ?? 0) +
		(written - hourly) * 1.25 +
		hourly * 2 +
		(usage.cache_read_input_tokens ?? 0) * 0.1 +
		(usage.output_tokens ?? 0) * 5
	);
};

function sessionLogs(id) {
	const files = [];
	for (const project of fs.readdirSync(logs)) {
		const main = path.join(logs, project, `${id}.jsonl`);
		if (fs.existsSync(main)) files.push(main);
		const agents = path.join(logs, project, id, 'subagents');
		if (!fs.existsSync(agents)) continue;
		for (const name of fs.readdirSync(agents, { recursive: true })) {
			if (name.endsWith('.jsonl')) files.push(path.join(agents, name));
		}
	}
	return files;
}

// A step is logged once per content block, so the last entry for each message id is the one to count.
async function readSteps(files) {
	const steps = new Map();
	for (const file of files) {
		for await (const line of readline.createInterface({ input: fs.createReadStream(file) })) {
			if (!line.includes('"usage"')) continue;
			let entry;
			try {
				entry = JSON.parse(line);
			} catch {
				continue;
			}
			const { id, usage } = entry.message ?? {};
			if (entry.type !== 'assistant' || !id || !usage) continue;
			const at = steps.get(id)?.at ?? Date.parse(entry.timestamp);
			steps.set(id, { at, cost: weigh(usage) });
		}
	}
	return [...steps.values()];
}

function totalByIssue(steps, marks) {
	const totals = {};
	for (const { at, cost } of steps) {
		const issue = marks.findLast((mark) => mark.at <= at)?.issue;
		if (!issue) continue;
		totals[issue] ??= { steps: 0, cost: 0 };
		totals[issue].steps++;
		totals[issue].cost += cost;
	}
	return totals;
}

const [command, number] = process.argv.slice(2);
const valid =
	!command || command === 'idle' || (command === 'work' && /^[1-9]\d*$/.test(number ?? ''));
if (!valid || !sessionId) {
	console.error(valid ? 'CLAUDE_CODE_SESSION_ID is not set' : USAGE);
	process.exit(1);
}

const state = fs.existsSync(stateFile)
	? JSON.parse(fs.readFileSync(stateFile, 'utf8'))
	: { sessions: {} };
const session = (state.sessions[sessionId] ??= { marks: [], totals: {} });
if (command)
	session.marks.push({ at: Date.now(), issue: command === 'work' ? Number(number) : null });

const files = sessionLogs(sessionId);
if (!files.length) console.error('No log found for this chat, so its costs are not up to date');
else session.totals = totalByIssue(await readSteps(files), session.marks);

fs.mkdirSync(path.dirname(stateFile), { recursive: true });
fs.writeFileSync(stateFile, JSON.stringify(state, null, '\t') + '\n');

const sum = {};
for (const { totals } of Object.values(state.sessions)) {
	for (const [issue, { steps, cost }] of Object.entries(totals)) {
		sum[issue] ??= { steps: 0, cost: 0 };
		sum[issue].steps += steps;
		sum[issue].cost += cost;
	}
}
for (const [issue, { steps, cost }] of Object.entries(sum)) {
	console.log(`${issue}: ${Math.round(cost / 1000)}k (${steps} steps)`);
}
