import { json } from '@sveltejs/kit';
import { nowPlaying } from '$lib/server/nowPlaying';

export async function GET() {
	return json(await nowPlaying(), { headers: { 'cache-control': 'no-store' } });
}
