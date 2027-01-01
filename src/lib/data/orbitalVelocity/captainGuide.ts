import type { FactionId } from '$lib/types/orbitalVelocity';
import { OPPONENTS, whereabouts } from './arcadian';
import { isCard } from './arcadianCards';
import { BEHAVIOR_CLASSES, behaviorOf } from './behaviorClasses';
import { CAREERS } from './careers';
import { behaviorNotes } from './codexNotes';
import type { CodexEntry } from './codexTypes';
import { ACHIEVEMENTS } from './deeds';
import { ELITE, eliteOf } from './elites';
import { FACTIONS } from './factions';
import { kitOf } from './fighterKits';
import { formatCredits } from './goods';
import { HELMETS } from './helmets';
import { RELATIONS } from './law';
import { fill } from './missions';
import { OUTFITS, stockFit } from './outfits';
import { ROAMER_STAY, ROAMERS } from './roamers';
import { isMiningShip } from './shipCareers';
import { SHIPS, tierOf } from './ships';
import type { SpecialPilot } from './specialPilots';
import { SYSTEMS } from './systems';

type Fact = [string, string];

const FACTION_IDS = Object.keys(FACTIONS) as FactionId[];
const namesOf = (ids: FactionId[]) => ids.map((id) => FACTIONS[id].name).join(', ') || 'Nobody';
const counted = (count: number, one: string, more = `${one}s`) =>
	`${count} ${count === 1 ? one : more}`;
/** What their lines call a pilot whose name and ship aren't known. */
const SOMEBODY = { player: 'captain', ship: SHIPS.shuttle.name };

/** Someone's own card in the card game, and whether they play. `knows` says whose deck the reader may see. */
export function cardsOfPerson(
	kind: 'pilot' | 'crew',
	id: string,
	knows: (player: string) => boolean
): CodexEntry['cards'] {
	const player = Object.hasOwn(OPPONENTS, id) ? id : undefined;
	const own = OPPONENTS[id]?.prize ?? `${kind}-${id}`;
	const unbeaten = !!player && !knows(player);
	return player || isCard(own)
		? { own: isCard(own) ? own : undefined, player, unbeaten }
		: undefined;
}

function weaponsFact(ship: SpecialPilot['ship']): Fact {
	if (!kitOf(ship) && !isMiningShip(ship)) return ['Weapons', 'Different each time you meet'];
	const fitted = stockFit(ship).mounts.flatMap((id) => (id ? [OUTFITS[id].name] : []));
	return ['Weapons', [...new Set(fitted)].join(', ') || 'None'];
}

function fightFacts({ id, ship }: SpecialPilot): Fact[] {
	const { specs, stats } = SHIPS[ship];
	const elite = eliteOf(id);
	const mounts = [
		counted(specs.guns, 'gun'),
		counted(specs.turrets, 'turret'),
		counted(specs.secondaries, 'secondary', 'secondaries')
	];
	return [
		['Shield', specs.shield.toLocaleString('en-US')],
		['Hull', specs.health.toLocaleString('en-US')],
		['Top speed', `${stats.maxSpeed} m/s`],
		['Room for', mounts.join(', ')],
		weaponsFact(ship),
		...(elite
			? ([
					['Toughness', `${elite.toughness} times that of other ships like it`],
					['Damage', `${elite.might} times the usual`],
					['Bounty', `${formatCredits(elite.bounty)} for everyone who helped`],
					['Leaves behind', counted(elite.drops, 'weapon')],
					['Back after', `${ELITE.rest / 3600} hours`]
				] as Fact[])
			: [])
	];
}

function placeFacts(pilot: SpecialPilot): Fact[] {
	const { id, farewell } = pilot;
	const player = OPPONENTS[id];
	const bar = SYSTEMS.flatMap(({ objects }) => objects).find((one) => one.id === player?.port);
	const travels = ROAMERS.some((roamer) => roamer.pilot.id === id);
	const [least, most] = ROAMER_STAY.map((seconds) => seconds / 60);
	const bars = bar
		? `Always at the one on ${bar.name}`
		: travels
			? 'Wherever they’ve docked'
			: 'Now and then, in any of them';
	return [
		['In space', farewell ? 'Turns up when you’re in trouble.' : whereabouts(pilot)],
		...(travels ? [['Stays', `${least} to ${most} minutes in each system`] as Fact] : []),
		...(player ? [['In a bar', bars] as Fact] : [])
	];
}

function relationFacts(faction: FactionId): Fact[] {
	const both = (kind: 'allies' | 'enemies') =>
		FACTION_IDS.filter(
			(id) => RELATIONS[faction][kind].includes(id) || RELATIONS[id][kind].includes(faction)
		);
	return [
		['Their side', namesOf(both('allies'))],
		['Against them', namesOf(both('enemies'))]
	];
}

/** What a captain's page says about them, all of it worked out from the game's own data. */
export function captainGuide(
	pilot: SpecialPilot,
	admin: boolean,
	knows: (player: string) => boolean
): Pick<CodexEntry, 'facts' | 'notes' | 'leads' | 'cards'> {
	const { id, ship, faction, helmet, opener, farewell } = pilot;
	const behavior = BEHAVIOR_CLASSES[behaviorOf(SHIPS[ship], faction)];
	const career = CAREERS.find((one) => one.id === SHIPS[ship].career);
	const cards = cardsOfPerson('pilot', id, knows);
	const player = OPPONENTS[id];
	const { name, found, reserved } = HELMETS[helmet.id];
	const deeds = [cards?.own && 'captain-cards', player?.shark && 'card-sharks'];
	const toward = ACHIEVEMENTS.filter((deed) => deeds.includes(deed.id));
	return {
		cards,
		notes: behaviorNotes(behavior, pilot),
		leads: { [behavior.name]: { section: 'behaviors', id: behavior.id } },
		facts: [
			['Ship', SHIPS[ship].name],
			['Flies for', faction ? FACTIONS[faction].name : 'Nobody'],
			...(career ? [['Class', career.name] as Fact] : []),
			['Tier', String(tierOf(SHIPS[ship]))],
			['Behavior', behavior.name],
			...fightFacts(pilot),
			...placeFacts(pilot),
			['When you come near', fill(opener, SOMEBODY)],
			...(farewell ? [['When they leave', fill(farewell, SOMEBODY)] as Fact] : []),
			...(player
				? ([
						['Before a card game', player.opener],
						['When they win', player.wins],
						['When they lose', player.loses]
					] as Fact[])
				: []),
			...(admin || !(found || reserved) ? [['Wears', name] as Fact] : []),
			...(faction ? relationFacts(faction) : []),
			...(toward.length
				? [['Counts toward', toward.map(({ name, how }) => name ?? how).join(', ')] as Fact]
				: [])
		]
	};
}
