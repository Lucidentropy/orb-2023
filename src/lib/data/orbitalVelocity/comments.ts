/** Comments under the pages of the Codex. */
export const COMMENTS = {
	/** The most characters in one. */
	length: 500,
	/** How many are shown at a time. */
	shown: 20,
	/** How many an account can post in a minute. */
	aMinute: 5,
	/** How many of the latest admins are shown. */
	latest: 100,
	/** How many of those players get. */
	recent: 30
};

/**
 * A comment, or null if it's empty or too long. Takes out characters that can't be seen or that turn
 * the text around them, accents piled up on one letter, and all but one empty line in a row.
 */
export function readCommentText(value: unknown): string | null {
	if (typeof value !== 'string' || value.length > COMMENTS.length * 4) return null;
	const text = value
		.normalize('NFC')
		.split(/\r\n|\r|\n/)
		.map((line) =>
			line
				.replace(/\s+/gu, ' ')
				.replace(/\p{C}/gu, '')
				.replace(/(\p{M}{2})\p{M}+/gu, '$1')
				.trim()
		)
		.join('\n')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
	return text && text.length <= COMMENTS.length ? text : null;
}
