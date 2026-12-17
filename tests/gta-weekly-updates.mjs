import assert from 'node:assert/strict';
import path from 'node:path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { createServer } from 'vite';

const modules = {
	'$env/dynamic/private': 'export const env = { GTA_PAGE_API_KEY: "test" };',
	'$app/state':
		'export const page = { url: new URL("https://example.invalid/gta/weeklyupdates") };',
	'$app/navigation': 'export const invalidate = async () => {};',
	'$lib/server/cacheHandler': `
		export const cacheFetch = (_service, _key, _ttl, fetcher) => fetcher();
		export const cacheGetStale = async () => null;
	`
};
const vite = await createServer({
	configFile: false,
	envDir: false,
	appType: 'custom',
	server: { middlewareMode: true, hmr: false, watch: null },
	plugins: [
		{
			name: 'gta-weekly-test-env',
			resolveId(id, importer) {
				if (id in modules) return '\0' + id;
				if (id.startsWith('$lib/')) {
					return this.resolve(path.resolve('src/lib', id.slice(5)), importer, { skipSelf: true });
				}
			},
			load(id) {
				if (id.startsWith('\0')) return modules[id.slice(1)];
			}
		},
		svelte({ configFile: false })
	]
});

const originalNow = Date.now;
const originalFetch = globalThis.fetch;
let now;
let legacySnapshot;
const platforms = [];
const tracker = 'https://www.gtabase.com/gta-online/weekly-update-bonuses-discounts';
const article = `
<article>
	<h1>GTA Online Weekly Update (December 17, 2026), Bonuses &amp; Discounts</h1>
	<h2>GTA Online Weekly Update (December 17 – January 6): Winter Event, Bonuses &amp; Discounts</h2>
	<ul>
		<li class="gta-bonuses item-scale">
			<h3>Courier Runs</h3><div class="bonus-multiplier cash">5x</div>
		</li>
		<li class="gta-bonuses item-scale">
			<h3>Street Sprint</h3><div class="bonus-multiplier cash">3x</div>
		</li>
		<li class="gta-bonuses item-scale">
			<h3>Practice Event</h3><div class="bonus-multiplier rp">4x</div>
		</li>
		<li class="gta-bonuses item-scale">
			<h3><a href="/grand-theft-auto-v/vehicles/shinobi">Shinobi</a></h3>
			<div class="discounted-price">-30% $1,000,000</div>
		</li>
	</ul>
	<ul><li>Log in to receive the Winter Scarf</li></ul>
	<h3>Weekly Challenges</h3>
	<ul>
		<li>December 17-22: Win a race to get <strong>GTA$100,000</strong></li>
		<li>December 23-29: Complete a flight to get <strong>GTA$200,000</strong></li>
		<li>December 30 – January 6: Finish a delivery to get <strong>GTA$300,000</strong></li>
	</ul>
	<h4>Salvage Yard Robberies</h4>
	<ul><li>Dec 17-22: The Cargo Ship Robbery: Autarch (claimable, LS Pounders plate)</li></ul>
	<h4>Premium Race &amp; Trials</h4>
	<ul><li><p>HSW Time Trials</p><p> - Dec 23-29: East Vinewood to Vespucci Beach</p></li></ul>
</article>
`;
try {
	const { render } = await vite.ssrLoadModule('svelte/server');
	const { load } = await vite.ssrLoadModule('/src/routes/gta/weeklyupdates/+page.server.ts');
	const { default: Page } = await vite.ssrLoadModule('/src/routes/gta/weeklyupdates/+page.svelte');
	Date.now = () => now;
	globalThis.fetch = async (url) => {
		if (url === tracker) return new Response(article);
		const platform = /^https:\/\/thegta\.page\/api\/gta\/online\/([^/]+)\/latest$/.exec(url)?.[1];
		if (platform) platforms.push(platform);
		if (platform === 'pcros' && legacySnapshot) return Response.json(legacySnapshot);
		return new Response(null, { status: 503 });
	};
	async function at(timestamp) {
		now = Date.parse(timestamp);
		return load({ depends() {}, setHeaders() {} });
	}

	const before = await at('2026-12-17T09:59:59Z');
	assert.equal(before.week, null);
	const first = await at('2026-12-17T16:00:00Z');
	assert.equal(first.week.challenge, 'Win a race');
	assert.equal(first.week.reset, Date.parse('2026-12-23T10:00:00Z'));
	assert.equal(first.week.sales[0].value, 1_000_000);
	assert.equal(first.week.salvage[0].plate, 'LS Pounders');
	assert.deepEqual(first.week.bonuses[0], { cash: '5x', missions: ['Courier Runs'] });
	const { body } = render(Page, { props: { data: first } });
	for (const label of ['5×', '$200,000', 'Courier Runs', 'Winter Scarf', 'Finish a delivery']) {
		assert.ok(body.includes(label), 'Missing from rendered page ' + label);
	}
	assert.doesNotMatch(body, /Weekly data is unavailable|\bRP\b|Practice Event/);

	const missions = ['Street Sprint I', 'Street Sprint II', 'Downtown Sprint'];
	legacySnapshot = {
		meta: { generatedAt: '2026-12-17T14:31:16Z' },
		dailySummary: {
			weeklyChallenge: 'Snapshot challenge',
			dailyObjectives: { WED: 'Old objective' }
		},
		missionBonuses: [
			{ missions, modifiers: { cash: '3x', rp: '3x' } },
			{ missions: ['Cocaine Sell Missions', 'Street Dealers'], modifiers: { cash: '2x' } }
		]
	};
	const live = await at('2026-12-19T16:00:00Z');
	assert.deepEqual(live.week.bonuses.find(({ cash }) => cash === '3x').missions, missions);
	const expanded = render(Page, { props: { data: live } }).body;
	assert.match(expanded, /Cocaine Sell Missions · Street Dealers/);
	assert.equal(expanded.match(/Cocaine Sell Missions/g)?.length, 1);
	assert.equal(expanded.match(/Street Dealers/g)?.length, 1);
	const related = expanded.match(
		/<details[^>]*>\s*<summary[^>]*>[^<]*Street Sprint · 2 missions[\s\S]*?<\/details>/
	)?.[0];
	assert.ok(related);
	assert.match(related, /<li>Street Sprint II<\/li>/);
	assert.doesNotMatch(related, /Downtown Sprint/);
	const second = await at('2026-12-23T10:00:00Z');
	assert.equal(second.week.challenge, 'Complete a flight');
	assert.deepEqual(second.week.daily, {});
	assert.equal(second.trials.find(({ title }) => title === 'HSW').course.name, 'East Vinewood');

	const third = await at('2026-12-30T10:00:00Z');
	assert.equal(third.week.challenge, 'Finish a delivery');
	assert.equal(third.week.reset, Date.parse('2027-01-07T10:00:00Z'));

	legacySnapshot = {
		meta: { generatedAt: '2027-01-07T10:00:00Z' },
		CASINO: { podiumVehicle: 'Lampadati Tigon' }
	};
	platforms.length = 0;
	const regular = await at('2027-01-07T10:00:00Z');
	assert.deepEqual(platforms, ['pcrosalt', 'pcros']);
	assert.equal(regular.week.podium, 'Lampadati Tigon');
	assert.equal(regular.report, null);
	const { parseWeeklyReport } = await vite.ssrLoadModule('/src/lib/server/gtaWeeklyReport.ts');
	assert.equal(parseWeeklyReport(article, Date.parse('2027-12-17T16:00:00Z')), null);
	console.log(
		'PASS published rotations, cash-only display, mission expansion, source expiry and PC Legacy fallback'
	);
} finally {
	Date.now = originalNow;
	globalThis.fetch = originalFetch;
	await vite.close();
}
