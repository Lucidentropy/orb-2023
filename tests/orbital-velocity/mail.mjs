import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, database, page, render, server, ship, storage } from './game.mjs';

const { LETTERS, letterOf, mailNote, newMail, readMail, unreadIn, withLetter, withMail } =
	await data('mail');
const { FIRST_JOB } = await data('intro');
const { STORY_STEPS } = await data('missionStories');
const { taken } = await data('missions');
const { objectProps, readObjectProps } = await data('objectTuning');
const { NEW_PILOT, readPilotSave } = await data('pilotSave');
const { NOTES, hailNoteId, labelOf, letterNoteId, noteFromLetter, readNotes, textOf } =
	await data('notes');
const { placePlanet } = await data('planets');
const { isDerelict } = await data('projects');
const { SYSTEMS } = await data('systems/index');
const { orbitalVelocity } = await server('orbitalVelocity');
const { default: PostOffice } = await page('PostOffice.svelte');
const { default: HailWindow } = await page('HailWindow.svelte');

const OBJECTS = SYSTEMS.flatMap(({ objects }) => objects);
const pilot = { ...NEW_PILOT, introduced: true };
const ids = (mail) => mail.map(({ id }) => id);

describe('Mail', () => {
	test('letters say who they’re from, and story ones wait for a step that exists', () => {
		for (const [id, { from, role, subject, text }] of Object.entries(LETTERS))
			assert.ok(from && role && subject && text.length && text.every(Boolean), id);
		const bits = STORY_STEPS.map(({ id }) => id);
		const sent = ids(withMail({ ...pilot, bits }).mail);
		assert.deepEqual(sent, ['welcome', 'alpha', 'relay', 'pip']);
	});
	test('each letter comes once, on the day it’s due', () => {
		assert.equal(withMail(NEW_PILOT), NEW_PILOT);
		const first = withMail({ ...pilot, day: 7 });
		assert.deepEqual(first.mail, [{ id: 'welcome', day: 7, read: false }]);
		assert.deepEqual(newMail(pilot, first), ['welcome']);
		assert.equal(withMail(first), first);
		const lost = withMail({ ...first, record: { timesDestroyed: 1 }, day: 9 });
		assert.deepEqual(newMail(first, lost), ['first-loss']);
		assert.equal(withLetter(lost.mail, 'welcome', 12), lost.mail);
		assert.equal(unreadIn(lost.mail), 2);
	});
	test('only new pilots get the alpha letter, and hear there’s money in it', () => {
		assert.deepEqual(ids(withMail(pilot).mail), ['welcome', 'alpha']);
		assert.deepEqual(ids(withMail({ ...pilot, day: 2 }).mail), ['welcome']);
		assert.equal(LETTERS.alpha.credits, 10_000);
		assert.match(mailNote(['welcome', 'alpha']), /10,000 cr inside/);
		assert.doesNotMatch(mailNote(['welcome']), /inside/);
	});
	test('each right has its own letters, whatever day it is, and admins get none', () => {
		const later = { ...pilot, day: 30 };
		const sent = (...rights) => ids(withMail(later, rights).mail);
		assert.deepEqual(sent(), ['welcome']);
		assert.deepEqual(sent('test'), ['welcome', 'tester', 'tester-careers']);
		assert.deepEqual(sent('text'), ['welcome', 'editor']);
		assert.deepEqual(sent('tune'), ['welcome', 'tuner']);
		assert.deepEqual(sent('text', 'tune'), ['welcome', 'editor', 'tuner']);
		assert.deepEqual(sent('test', 'text', 'tune', 'admin'), ['welcome']);
		assert.equal(withMail(NEW_PILOT, ['test', 'text', 'tune']), NEW_PILOT);
		const had = withMail(later, ['tune']);
		assert.equal(withMail(had, ['tune']), had);
	});
	test('saves keep mail, and leave out what makes no sense', () => {
		assert.deepEqual(readPilotSave({}).mail, []);
		const mail = [{ id: 'pip', day: 3, read: true }];
		assert.deepEqual(readPilotSave({ ...NEW_PILOT, mail }).mail, mail);
		const read = readMail([{ id: 'nobody', day: 1 }, 4, { id: 'relay', day: 'x', read: 'yes' }]);
		assert.deepEqual(read, [{ id: 'relay', day: 1, read: false }]);
		const missions = [{ ...taken(FIRST_JOB, 1) }];
		assert.equal(readPilotSave({ ...NEW_PILOT, missions }).missions[0].letter, 'first-job');
	});
	test('post offices are where people live, and can be turned on or off', () => {
		const open = OBJECTS.filter(({ postOffice }) => postOffice);
		assert.ok(open.some(({ id }) => id === 'orb-station'));
		assert.ok(open.some(({ id }) => id === 'orb-prime'));
		assert.ok(open.every((port) => port.landable && !port.gateway && !isDerelict(port)));
		const entry = OBJECTS.find(({ id }) => id === 'orb-prime');
		const look = { surface: entry.surface, atmosphere: null, rings: null, cities: entry.cities };
		const planet = (more) => placePlanet('x', { ...entry, postOffice: undefined, look, ...more });
		assert.equal(planet({ postOffice: false }).postOffice, false);
		assert.equal(readObjectProps(objectProps(planet({ postOffice: true }))).postOffice, true);
	});
	test('the screen lists letters, or says there are none', () => {
		const screen = (mail) =>
			render(PostOffice, { props: { mail, notes: [], onread() {}, onkeep() {} } }).body;
		assert.match(screen([]), /Nothing for you today/);
		const html = screen([{ id: 'welcome', day: 1, read: false }]);
		assert.match(html, /Your mailbox/);
		assert.match(html, /New/);
		assert.doesNotMatch(screen([{ id: 'welcome', day: 1, read: true }]), /New/);
	});
	test('an answered hail in another language offers to be written down, until it is', () => {
		const voice = { language: 'gutter', common: 'none' };
		const hail = { id: 'x', name: 'Skiff', detail: 'Trader', text: 'Hello.', port: {}, voice };
		const hailed = (notes, more, languages = {}) => {
			const props = {
				hail: { ...hail, ...more },
				day: 1,
				languages,
				notes,
				loot: [],
				why: null
			};
			return render(HailWindow, { props: { ...props, picture: () => {} } }).body;
		};
		const hailNote = { id: hailNoteId({ from: 'Skiff', said: 'Hello.' }) };
		assert.match(hailed([]), /Write it down/);
		assert.match(hailed([hailNote]), /In your notes/);
		assert.doesNotMatch(hailed([hailNote]), /Write it down/);
		assert.doesNotMatch(hailed([], { port: undefined }), /Write it down/);
		assert.doesNotMatch(hailed([], { voice: null }), /Write it down/);
		assert.doesNotMatch(hailed([], { voice: { ...voice, common: 'fluent' } }), /Write it down/);
		assert.doesNotMatch(hailed([], {}, { gutter: 100 }), /Write it down/);
	});
});

describe('Mail on the server', () => {
	async function fly(save, rights = []) {
		const player = { id: 'mail-pilot', name: 'Pilot', guest: false, rights, connected: true };
		storage.reset();
		storage.pilots.set(player.id, { ...pilot, ...save });
		const sent = [];
		const room = orbitalVelocity.createRoom({ send: (_, one) => sent.push(one), sendAll() {} });
		room.join(player);
		await setImmediate();
		const land = async (landed, system = 'home') => {
			room.message(player, { type: 'ship', system, ...ship({ landed }) });
			await setImmediate();
		};
		return {
			land,
			introduce: () => room.message(player, { type: 'introduced', job: false }),
			leave() {
				room.leave(player);
				return readPilotSave(storage.pilots.get(player.id));
			},
			read: (id) => room.message(player, { type: 'mail', read: id }),
			note: (what) => room.message(player, { type: 'note', ...what }),
			notes: () => sent.findLast(({ type }) => type === 'pilot').notes,
			mail: () => sent.findLast(({ type }) => type === 'pilot').mail,
			credits: () => sent.findLast(({ type }) => type === 'pilot').credits,
			told: () => sent.filter(({ type }) => type === 'mail').flatMap(({ letters }) => letters),
			refused: () => sent.filter(({ type }) => type === 'refused').length
		};
	}

	test('a pilot is told of a letter once, and reads it at a post office', async () => {
		const one = await fly({ day: 2 });
		await one.land('orb-station');
		assert.deepEqual(one.told(), ['welcome']);
		assert.deepEqual(one.mail(), [{ id: 'welcome', day: 2, read: false }]);
		await one.land(null);
		one.read('welcome');
		assert.equal(one.refused(), 1);
		assert.equal(one.mail()[0].read, false);
		await one.land('orb-prime');
		one.read('pip');
		one.read('welcome');
		assert.deepEqual(one.mail(), [{ id: 'welcome', day: 2, read: true }]);
		assert.deepEqual(one.told(), ['welcome']);
	});
	test('a pilot who becomes a tester later gets the letters once', async () => {
		const before = await fly({ day: 9 });
		await before.land('orb-station');
		assert.deepEqual(before.told(), ['welcome']);
		const after = await fly(before.leave(), ['test']);
		await after.land(null);
		await after.land('orb-station');
		assert.deepEqual(after.told(), ['tester', 'tester-careers']);
	});
	test('someone who edits and tunes is told of both letters, and an admin of neither', async () => {
		const both = await fly({ day: 9 }, ['text', 'tune']);
		await both.land('orb-station');
		assert.deepEqual(both.told(), ['welcome', 'editor', 'tuner']);
		const admin = await fly({ day: 9 }, ['test', 'text', 'tune', 'admin']);
		await admin.land('orb-station');
		assert.deepEqual(admin.told(), ['welcome']);
	});
	test('the money in a letter is paid once, when it’s first opened at a post office', async () => {
		const one = await fly({ introduced: false });
		await one.land('orb-station');
		one.read('alpha');
		assert.equal(one.credits(), NEW_PILOT.credits);
		one.introduce();
		await setImmediate();
		assert.deepEqual(one.told(), ['welcome', 'alpha']);
		one.read('welcome');
		assert.equal(one.credits(), NEW_PILOT.credits);
		await one.land(null);
		one.read('alpha');
		assert.equal(one.refused(), 1);
		assert.equal(one.credits(), NEW_PILOT.credits);
		await one.land('orb-station');
		one.read('alpha');
		one.read('alpha');
		one.introduce();
		one.read('alpha');
		assert.equal(one.credits(), NEW_PILOT.credits + 10_000);
		const save = one.leave();
		assert.equal(save.credits, NEW_PILOT.credits + 10_000);
		const again = await fly(save);
		await again.land('orb-station');
		again.read('alpha');
		assert.ok(again.credits() === undefined || again.credits() === save.credits);
	});
	test('finishing a mission with a letter sends it', async () => {
		const mission = { ...taken(FIRST_JOB, 1), loaded: true };
		const one = await fly({ landed: 'orb-station', missions: [mission] });
		await one.land('orb-prime');
		assert.deepEqual(ids(one.mail()).sort(), ['alpha', 'first-job', 'welcome']);
	});
	const report = (id) => ({ id, summary: `Thing ${id} broke` });
	const bounties = (mail) => mail.filter(({ id }) => id.startsWith('bounty-'));
	test('fixed reports share one letter, which pays for each of them once', async () => {
		database.reset();
		database.rows.game_reports = [report(7), report(9)];
		const one = await fly({ day: 3 });
		await one.land('orb-station');
		assert.deepEqual(ids(bounties(one.mail())), ['bounty-7']);
		one.read('bounty-7');
		one.read('bounty-7');
		one.read('bounty-8');
		assert.equal(one.credits(), NEW_PILOT.credits + 10_000);
		one.note({ letter: 'bounty-7' });
		assert.match(one.notes()[0].text, /Thing 7 broke[^]*Thing 9 broke/);
		const save = one.leave();
		await setImmediate();
		const paid = database.writes.filter(({ table }) => table === 'game_reports');
		assert.deepEqual(paid[0].values, [[7, 9]]);
		// As if marking them as paid had failed, so they're still due.
		database.rows.game_reports.push(report(12));
		const again = await fly(save);
		await again.land('orb-station');
		const kept = again.leave();
		assert.deepEqual(
			bounties(kept.mail).map(({ reports }) => ids(reports)),
			[[7, 9], [12]]
		);
		assert.equal(kept.credits, save.credits);
		database.reset();
	});
	test('bounties wait for the introduction, and a pilot opens without them if they can’t be read', async () => {
		database.reset();
		database.rows.game_reports = [report(7)];
		const early = await fly({ introduced: false });
		assert.deepEqual(bounties(early.leave().mail), []);
		database.down = true;
		const one = await fly({ day: 3 });
		await one.land('orb-station');
		assert.deepEqual(bounties(one.leave().mail), []);
		database.reset();
	});
	test('only a real bounty is read from a save, and it fits in a note', () => {
		const good = { id: 'bounty-7', day: 2, read: false, reports: [], each: 4000 };
		for (let id = 7; id < 17; id++) good.reports.push({ id, summary: 'x'.repeat(140) });
		const bad = [
			{ ...good, id: 'bounty-8', reports: undefined },
			{ ...good, id: 'bounty-9', reports: [{ id: 0, summary: 'x' }, { id: 9 }] }
		];
		assert.deepEqual(readMail([good, ...bad]), [good]);
		assert.equal(letterOf(good).credits, 40_000);
		const said = letterOf(good).text.join('\n\n');
		for (const { id } of good.reports) assert.ok(said.includes(`#${id}: `));
		const kept = { ...noteFromLetter(good, { name: 'Port' }, { name: 'System' }), day: 1 };
		assert.equal(kept.text.length, NOTES.longest);
		assert.deepEqual(readNotes([kept]), [kept]);
		const html = render(PostOffice, {
			props: { mail: [good], notes: [], onread() {}, onkeep() {} }
		}).body;
		assert.match(html, /Stipend notice: 10 bugs eliminated/);
	});
	test('a port without a post office has no mail', async () => {
		const one = await fly({ system: 'crown', landed: 'crown-observatory' });
		await one.land('crown-observatory', 'crown');
		one.read('welcome');
		assert.equal(one.refused(), 1);
		assert.equal(one.mail()[0].read, false);
	});
	test('a letter goes in the notes once, only at a post office and only if they have it', async () => {
		const one = await fly({});
		await one.land('orb-station');
		await one.land(null);
		one.note({ letter: 'welcome' });
		await one.land('orb-prime');
		one.note({ letter: 'pip' });
		assert.equal(one.refused(), 2);
		one.note({ letter: 'welcome' });
		one.note({ letter: 'welcome' });
		const [kept, ...more] = one.notes();
		assert.equal(more.length, 0);
		assert.equal(kept.text, LETTERS.welcome.text.join('\n\n'));
		assert.equal(labelOf(kept, {}), `Letter from ${LETTERS.welcome.from}`);
		assert.deepEqual(readNotes([kept]), [kept]);
		one.note({ forget: kept.id });
		assert.deepEqual(one.notes(), []);
	});
	test('what a hailed ship said goes in the notes, as the pilot understands it', async () => {
		const one = await fly({});
		await one.land(null);
		const voice = { language: 'gutter', common: 'none' };
		const hail = {
			said: 'Stay away from the reef tonight.',
			from: 'Skiff',
			voice,
			translated: false
		};
		one.note(hail);
		one.note(hail);
		const [kept, ...more] = one.notes();
		assert.equal(more.length, 0);
		assert.equal(kept.id, hailNoteId(hail));
		assert.equal(labelOf(kept, {}), 'Hail from Skiff');
		assert.notEqual(textOf(kept, {}), hail.said);
		assert.equal(textOf(kept, { gutter: 100 }), hail.said);
		assert.deepEqual(readNotes([kept]), [kept]);
		for (const said of ['', 4, 'x'.repeat(2000)]) one.note({ ...hail, said });
		assert.equal(one.refused(), 3);
		one.note({ ...hail, from: 'Orb Station', voice: null });
		assert.equal(one.notes()[1].language, null);
	});
	test('every letter fits in a note', () => {
		for (const [id, { from, text }] of Object.entries(LETTERS)) {
			const kept = { id: letterNoteId(id), kind: 'letter', from, text: text.join('\n\n') };
			const more = { language: null, translated: false, systems: [], where: 'Here', day: 1 };
			assert.deepEqual(readNotes([{ ...kept, ...more }]), [{ ...kept, ...more }], id);
		}
	});
});
