import { FORUM_BASE, SMILIES_PATH } from '$lib/data/forums/board';

const SAFE_URL = /^(?:https?|ftp):\/\/[^\s"<>]+$/i;
const SAFE_COLOUR = /^(?:#[0-9a-f]{3}|#[0-9a-f]{6}|[a-z]+)$/i;
const OLD_FORUM_LINK = /href="https?:\/\/(?:www\.)?clanorb\.com\/forums\//gi;

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// phpBB escapes these inside some BBCode arguments so they can't be read as markup.
const unescapeUrl = (url: string) =>
	url.trim().replace(/&#(46|58|91|93);/g, (_, code: string) => String.fromCharCode(Number(code)));

/** phpBB's second pass for [code]: keeps indentation visible once the text is wrapped in <br />s. */
function codeBlock(body: string): string {
	const code = body
		.replace(/^\n/, '')
		.replace(/\t/g, '&nbsp; &nbsp;')
		.replace(/ {2}/g, '&nbsp; ')
		.replace(/ {2}/g, ' &nbsp;')
		.replace(/^ /gm, '&nbsp;');
	return `<dl class="codebox"><dt>Code: <a href="#">Select all</a></dt><dd><code>${code}</code></dd></dl>`;
}

const LIST_STYLES: Record<string, string> = {
	'1': 'decimal',
	a: 'lower-alpha',
	A: 'upper-alpha',
	i: 'lower-roman',
	I: 'upper-roman'
};

// Escaped markup that runs up to the next escaped ">", across the <br />s that line breaks became.
const ATTRS = '(?:(?!&gt;)[\\s\\S])*?';
const LEGACY_IMG = new RegExp(
	`&lt;img\\b${ATTRS}\\bsrc\\s*=\\s*(?:"|&quot;)?(https?://[^"\\s]+?)(?:"|&quot;)?(?:[\\s<]${ATTRS})?&gt;`,
	'gi'
);
const LEGACY_LINK = new RegExp(
	`&lt;a\\s${ATTRS}href\\s*=\\s*(?:"|&quot;)?([^"\\s]+?)(?:"|&quot;)?(?:[\\s<]${ATTRS})?&gt;([\\s\\S]*?)&lt;/a&gt;`,
	'gi'
);
const IMAGE_LINK =
	/<!-- m --><a class="postlink" href="([^"]+\.(?:jpe?g|gif|png))">[^<]*<\/a><!-- m -->/gi;

/**
 * Signatures, plus the old phpBB 2 HTML many of them still carry as escaped text: images, links,
 * line breaks and centring become markup again, and a bare link to an image shows the image.
 */
export function renderSignature(text: string, uid: string): string {
	return renderPostText(text, uid)
		.replace(LEGACY_IMG, (whole, src: string) =>
			SAFE_URL.test(src) ? `<img src="${src}" alt="Image" loading="lazy" />` : whole
		)
		.replace(LEGACY_LINK, (_, href: string, label: string) =>
			SAFE_URL.test(href) ? `<a href="${href}" class="postlink">${label}</a>` : label
		)
		.replace(IMAGE_LINK, (whole, src: string) =>
			SAFE_URL.test(src) ? `<img src="${src}" alt="Image" loading="lazy" />` : whole
		)
		.replace(/&lt;br\s*\/?&gt;/gi, '<br />')
		.replace(
			/&lt;center&gt;([\s\S]*?)&lt;\/center&gt;/gi,
			'<div style="text-align: center">$1</div>'
		)
		.replace(new RegExp(`&lt;/?(?:center|font|p)\\b${ATTRS}&gt;`, 'gi'), '');
}

/**
 * Renders phpBB 3.0 stored text (BBCode tagged with the post's uid, smilies and links already HTML)
 * into the markup prosilver's bbcode.html produced.
 */
export function renderPostText(text: string, uid: string): string {
	let html = text;

	if (uid) {
		const u = escapeRegex(uid);
		const tag = (body: string) => new RegExp(`\\[${body}:${u}\\]`, 'g');

		html = html.replace(
			new RegExp(`\\[code(?:=\\w+)?:${u}\\]([\\s\\S]*?)\\[/code:${u}\\]`, 'g'),
			(_, body) => codeBlock(body)
		);
		html = html.replace(
			new RegExp(
				`\\[youtube:${u}\\]https?://(?:www\\.)?youtube\\.com/watch\\?v=([a-zA-Z0-9_-]+)[^\\[]*\\[/youtube:${u}\\]`,
				'g'
			),
			(_, id) =>
				`<iframe width="710" height="420" src="https://www.youtube-nocookie.com/embed/${id}?rel=0" frameborder="0" allowfullscreen loading="lazy"></iframe>`
		);
		html = html.replace(
			new RegExp(`\\[img:${u}\\]([\\s\\S]*?)\\[/img:${u}\\]`, 'g'),
			(_, src: string) =>
				SAFE_URL.test(unescapeUrl(src))
					? `<img src="${unescapeUrl(src)}" alt="Image" loading="lazy" />`
					: src
		);
		html = html.replace(
			new RegExp(`\\[url=([^\\]]*?):${u}\\]([\\s\\S]*?)\\[/url:${u}\\]`, 'g'),
			(_, href: string, label: string) =>
				SAFE_URL.test(unescapeUrl(href))
					? `<a href="${unescapeUrl(href)}" class="postlink">${label}</a>`
					: label
		);
		html = html.replace(
			new RegExp(`\\[url:${u}\\]([\\s\\S]*?)\\[/url:${u}\\]`, 'g'),
			(_, href: string) =>
				SAFE_URL.test(unescapeUrl(href))
					? `<a href="${unescapeUrl(href)}" class="postlink">${href}</a>`
					: href
		);
		html = html.replace(
			new RegExp(`\\[email(?:=([^\\]]*?))?:${u}\\]([\\s\\S]*?)\\[/email:${u}\\]`, 'g'),
			(_, to, label) => {
				const address = (to ?? label) as string;
				return /^[^\s"<>@]+@[^\s"<>@]+$/.test(address)
					? `<a href="mailto:${address}">${label}</a>`
					: label;
			}
		);

		html = html
			.replace(tag('quote'), '<blockquote class="uncited"><div>')
			.replace(
				new RegExp(`\\[quote=&quot;([\\s\\S]*?)&quot;:${u}\\]`, 'g'),
				'<blockquote><div><cite>$1 wrote:</cite>'
			)
			.replace(tag('/quote'), '</div></blockquote>')
			.replace(tag('b'), '<span style="font-weight: bold">')
			.replace(tag('i'), '<span style="font-style: italic">')
			.replace(tag('u'), '<span style="text-decoration: underline">')
			.replace(tag('strike'), '<span style="text-decoration: line-through;">')
			.replace(new RegExp(`\\[color=([^\\]]*?):${u}\\]`, 'g'), (_, c: string) =>
				SAFE_COLOUR.test(c) ? `<span style="color: ${c}">` : '<span>'
			)
			.replace(
				new RegExp(`\\[size=(\\d+):${u}\\]`, 'g'),
				(_, n: string) =>
					`<span style="font-size: ${Math.min(Number(n), 200)}%; line-height: normal">`
			)
			.replace(new RegExp(`\\[/(?:b|i|u|strike|color|size):${u}\\]`, 'g'), '</span>')
			.replace(tag('list'), '<ul>')
			.replace(
				new RegExp(`\\[list=([1aAiI]):${u}\\]`, 'g'),
				(_, t: string) => `<ol style="list-style-type: ${LIST_STYLES[t]}">`
			)
			.replace(new RegExp(`\\[list=[^\\]]*?:${u}\\]`, 'g'), '<ul>')
			.replace(new RegExp(`\\[/list(?::u)?:${u}\\]`, 'g'), '</ul>')
			.replace(new RegExp(`\\[/list:o:${u}\\]`, 'g'), '</ol>')
			.replace(tag('\\*'), '<li>')
			.replace(new RegExp(`\\[/\\*(?::m)?:${u}\\]`, 'g'), '</li>')
			.replace(new RegExp(`\\[/?[a-z*]+(?:=[^\\]]*?)?(?::[a-z])?:${u}\\]`, 'g'), '');
	}

	return html
		.replaceAll('{SMILIES_PATH}', SMILIES_PATH)
		.replace(OLD_FORUM_LINK, `href="${FORUM_BASE}/`)
		.replace(/\n/g, '<br />');
}
