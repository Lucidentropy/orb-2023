// Writes one line about what Claude is doing, for the dev-only status box on the site.
const { writeFileSync } = require('node:fs');
const { join, basename } = require('node:path');
const { tmpdir } = require('node:os');

let input = '';
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', () => {
	let line = '';
	try {
		const { hook_event_name: event, tool_name: tool, tool_input: args = {} } = JSON.parse(input);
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
			join(tmpdir(), 'clanorb-claude-activity.json'),
			JSON.stringify({ line: line.slice(0, 160), at: Date.now() })
		);
	} catch {
		// The status box is only a nicety, so a failure never gets in the way.
	}
});
