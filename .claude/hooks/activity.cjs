// Writes one line about what Claude is doing, for the dev-only status box on the site.
const { readFileSync, writeFileSync } = require('node:fs');
const { join, basename } = require('node:path');
const { tmpdir } = require('node:os');

const FILE = join(tmpdir(), 'clanorb-claude-activity.json');
const SANDBOX = String.raw`/(orbital-velocity/test|api/orbital-velocity/sandbox)(?!/?[\w.+-])`;

/** Whether a tool call opens or changes the Sandbox, rather than its source files. */
function usesSandbox(tool, args) {
	const text = JSON.stringify(args);
	if (/^mcp__/.test(tool)) return new RegExp(SANDBOX).test(text);
	return /^(Bash|PowerShell)$/.test(tool) && new RegExp(`https?://[^\\s"']+${SANDBOX}`).test(text);
}

function readLast() {
	try {
		return JSON.parse(readFileSync(FILE, 'utf8'));
	} catch {
		return {};
	}
}

let input = '';
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', () => {
	let line = '';
	try {
		const {
			hook_event_name: event,
			tool_name: tool = '',
			tool_input: args = {},
			session_id: session = 'unknown'
		} = JSON.parse(input);
		let { entered = 0, inside = '' } = readLast();
		if (event === 'UserPromptSubmit' && inside === session) inside = '';
		if (event === 'PreToolUse' && inside !== session && usesSandbox(tool, args)) {
			entered = Date.now();
			inside = session;
		}
		if (event === 'Stop') line = 'Idle';
		else if (event === 'UserPromptSubmit') line = 'Reading your message';
		else {
			const file = args.file_path || args.path || args.notebook_path;
			const what =
				args.description ||
				(file && `${tool} ${basename(String(file))}`) ||
				(args.pattern && `Searching for ${args.pattern}`) ||
				(args.url && `Opening ${args.url}`) ||
				(args.action && `Browser: ${args.action}`) ||
				String(tool || '').replace(/^mcp__[^_]+(?:_[^_]+)*?__/, '');
			line = what;
		}
		writeFileSync(
			FILE,
			JSON.stringify({ line: line.slice(0, 160), at: Date.now(), entered, inside })
		);
	} catch {
		// The status box is only a nicety, so a failure never gets in the way.
	}
});
