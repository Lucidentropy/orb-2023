// src/routes/gallery/download/+server.ts
import { sql } from '$lib/server/db';
import type { RequestHandler } from './$types';
import { TIMEOUT } from '$lib/apiConfig';

type ScreenshotRow = {
    steam_file_id: string;
    image_url: string | null;
    preview_url: string | null;
    app_name: string | null;
    title: string | null;
};

function cleanFilename(value: string): string {
    return value
        .replace(/[<>:"/\\|?*]/g, '')
        .replace(/\s+/g, '-')
        .replace(/\p{Cc}/gu, '')
        .slice(0, 80);
}

/** Header values must be ASCII, so non-ASCII names go in filename* with a plain fallback. */
function contentDisposition(filename: string): string {
    const ascii = filename.replace(/[^\x20-\x7e]/g, '_');
    const encoded = encodeURIComponent(filename).replace(/['()]/g, (c) => `%${c.charCodeAt(0).toString(16)}`);
    return `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

function extensionFromContentType(contentType: string | null): string {
    if (!contentType) return 'jpg';

    if (contentType.includes('png')) return 'png';
    if (contentType.includes('webp')) return 'webp';
    if (contentType.includes('gif')) return 'gif';

    return 'jpg';
}

export const GET: RequestHandler = async ({ url, fetch }) => {
    const id = url.searchParams.get('id');

    if (!id || !/^\d+$/.test(id)) {
        return new Response('Missing or invalid image id', { status: 400 });
    }

    const rows = await sql<ScreenshotRow[]>`
		SELECT steam_file_id, image_url, preview_url, app_name, title
		FROM steam_screenshots
		WHERE steam_file_id = ${id}
		LIMIT 1
	`;

    const shot = rows[0];

    if (!shot) {
        return new Response('Image not found', { status: 404 });
    }

    const imageUrl = shot.image_url ?? shot.preview_url;

    if (!imageUrl) {
        return new Response('Image URL not found', { status: 404 });
    }

    const imageResponse = await fetch(imageUrl, { signal: AbortSignal.timeout(TIMEOUT.galleryDownload) }).catch(
        () => null
    );

    if (!imageResponse?.ok || !imageResponse.body) {
        return new Response('Could not fetch image', { status: 502 });
    }

    const contentType = imageResponse.headers.get('content-type') ?? 'image/jpeg';
    const extension = extensionFromContentType(contentType);
    const baseName = cleanFilename(shot.title || shot.app_name || `steam-${shot.steam_file_id}`);
    const filename = `${baseName}-${shot.steam_file_id}.${extension}`;

    return new Response(imageResponse.body, {
        status: 200,
        headers: {
            'Content-Type': contentType,
            'Content-Disposition': contentDisposition(filename),
            'Cache-Control': 'private, max-age=3600'
        }
    });
};