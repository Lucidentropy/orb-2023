import { applyCodexEdits } from './codexEdits';
import liveries from './factionLiveries.json';
import type { Faction, FactionId, FactionLaw, Palette } from '$lib/types/orbitalVelocity';

/** The paint schemes saved from the Codex, by faction. */
export const FACTION_LIVERIES = liveries as unknown as Partial<Record<FactionId, Palette[]>>;

/** What a faction's law comes to where it doesn't say otherwise. */
const USUAL_LAW: FactionLaw = {
	start: 0,
	hostile: -50,
	hunted: -80,
	fine: 1.5,
	leastFine: 2000,
	penalties: { caught: -6, robbed: -5, disabled: -5, destroyed: -10, boarded: -3, captured: -8 },
	odds: 2,
	skill: 1,
	jam: {}
};

type LawChanges = Partial<Omit<FactionLaw, 'penalties'>> & {
	penalties?: Partial<FactionLaw['penalties']>;
};

type Told = Omit<Faction, 'id' | 'liveries' | 'law'> & { law?: LawChanges };

const faction = (id: FactionId, { law = {}, ...told }: Told): Faction => ({
	id,
	...told,
	liveries: FACTION_LIVERIES[id] ?? [],
	law: { ...USUAL_LAW, ...law, penalties: { ...USUAL_LAW.penalties, ...law.penalties } }
});

/**
 * Who a ship can fly for. It shows its faction's color on its markings. The IDs are colors because
 * the first five began as stand-ins, and they're in pilots' saves, so they stay.
 */
export const FACTIONS: Record<FactionId, Faction> = {
	// A navy: well drilled, hard to hit with radar missiles, and willing to fight outnumbered.
	blue: faction('blue', {
		name: 'Bastion Fleet Services',
		kind: 'Security contractor',
		seat: 'Bastion, in the Cordon',
		slogan: 'Order, at competitive rates.',
		description:
			'The old navy, which is now a company. It patrols the Cordon and anywhere else that pays the retainer, and it still salutes.',
		background:
			'When the Crown Registry couldn’t make the navy’s payroll, the admirals bought the fleet on a loan and began billing the Registry for protection. The ranks, the drill and the uniforms stayed, and invoices were added. Bastion holds the Cordon outright and rents patrols to anyone who signs, which is how it came to collect Strata’s debts in the Far Shoals. The Cooperative hasn’t forgiven that, and nobody has told Bastion to stop.',
		work: [
			'Bounties on pirates',
			'Escorting convoys',
			'Patrol and blockade duty',
			'Repossessing ships',
			'Carrying officers and dispatches'
		],
		color: [0.03, 0.16, 0.6],
		law: { odds: 3, skill: 1.1, jam: { radar: 0.2 }, penalties: { destroyed: -12 } }
	}),
	// Quick to take offense and slow to forget. It fines lightly, because it would rather shoot.
	red: faction('red', {
		name: 'Shoals Cooperative',
		kind: 'Miners’ cooperative',
		seat: 'Low Tide, in the Far Shoals',
		slogan: 'Ours now.',
		description:
			'The miners and settlers of the Far Shoals, who own their claims together since they stopped paying for them. Touchy, well armed and not fond of uniforms.',
		background:
			'The Shoals were Strata Consolidated’s for forty years: its rocks, its rigs and its company stores. When the price of ore fell, Strata cut wages and called in the miners’ debts, and the miners voted to keep the rigs instead. Bastion came to collect and left three ships behind. The Cooperative has run the Shoals ever since by show of hands, which is slow, and by grudge, which is quick. Its fines are small because nobody can agree on a bigger number.',
		work: [
			'Getting ore to market past Strata’s buyers',
			'Bringing in supplies and spare parts',
			'Defending claims',
			'Finding lost prospectors',
			'Trouble for Strata and Bastion'
		],
		color: [0.5, 0.02, 0.015],
		law: {
			start: -5,
			hostile: -35,
			hunted: -65,
			fine: 1,
			odds: 2.5,
			skill: 1.05,
			penalties: { disabled: -8, destroyed: -14, captured: -12 }
		}
	}),
	// Traders: slow to anger and careful in a fight, but smuggling past them costs dearly.
	gold: faction('gold', {
		name: 'Tally Mercantile',
		kind: 'Trading house',
		seat: 'Tally, in Hallam Reach',
		slogan: 'Everything accounted for.',
		description:
			'A clearing house that insures most of the freight on the lanes and owns a good share of it. Slow to pick a fight, and very thorough about smuggling.',
		background:
			'Tally began as the counting room at Hallam Yards, keeping track of who owed what for which hull. Knowing what every ship carries turned out to be worth more than building them. Tally now sets prices in half the ports on the map, insures the cargo that moves between them and audits anyone it doesn’t trust. It would sooner settle than shoot, since every wreck is a claim. Smugglers are different: a crate that skips the manifest is a crate Tally took no cut of.',
		work: [
			'Freight contracts',
			'Rush deliveries',
			'Recovering insured cargo',
			'Catching smugglers',
			'Carrying auditors'
		],
		color: [0.6, 0.32, 0.02],
		law: {
			hostile: -60,
			hunted: -90,
			fine: 2.5,
			leastFine: 4000,
			odds: 1,
			skill: 0.95,
			penalties: { caught: -9, robbed: -9 }
		}
	}),
	// The settled core: strict about everything, with a jammer on every warship.
	white: faction('white', {
		name: 'Crown Registry',
		kind: 'Government, more or less',
		seat: 'Hollow Crown, in the Inner Run',
		slogan: 'In good order.',
		description:
			'What’s left of the government of the Inner Run. It issues the charter every company flies under and charges a fee for each, which is most of its budget.',
		background:
			'The Registry once ran everything from the core to the Shoals. Then the money ran short and it began leasing out its duties: the navy to one contractor, the gates to another, the ore fields to a third. Each lease became a charter, and the charter holders now pay for the office that is meant to keep them in line. It still writes the rules, inspects everything twice and keeps a jammer on every warship it has left. Ask a clerk and the arrangement works very well.',
		work: [
			'Sealed papers and inspections',
			'Carrying officials',
			'Bringing in charter breakers',
			'Relief for ports in trouble',
			'Keeping the companies apart'
		],
		color: [0.75, 0.76, 0.78],
		law: {
			hostile: -40,
			hunted: -70,
			fine: 2,
			leastFine: 3000,
			odds: 1.5,
			jam: { heat: 0.15, radar: 0.15 },
			penalties: { caught: -8, boarded: -5 }
		}
	}),
	// They only pick on what they can beat, and don't fly as well as those who drill for it.
	pirates: faction('pirates', {
		name: 'Pirates',
		kind: 'Gangs',
		seat: 'Nowhere for long. Try the Gutter',
		description:
			'A few dozen gangs who share the Gutter and not much else. They rob what they can beat and run from the rest.',
		background:
			'The Gutter was a mining lease that nobody renewed. The crews who stayed took to stopping freighters, and people with nowhere else to go have been joining them ever since: Cooperative hotheads, Bastion deserters, Strata riggers who were let go. There’s no captain of captains and no code, only a habit of not robbing each other in port. Every company on the map has a bounty out on them, and most have quietly hired them at least once.',
		work: [
			'Moving stolen cargo',
			'Smuggling',
			'Jobs the companies won’t put a name to',
			'Settling scores between gangs'
		],
		color: [0.22, 0.02, 0.34],
		law: { start: -20, odds: 0.8, skill: 0.9 }
	}),
	// Sues before it shoots: the slowest to turn hostile, with the largest fines.
	green: faction('green', {
		name: 'Ostrander Life Sciences',
		kind: 'Biotech company',
		seat: 'Quillon, in the Inner Run',
		slogan: 'Life, under license.',
		description:
			'Grows the seed stock, makes the medicine and holds the patents on both. Polite, expensive and never without a lawyer.',
		background:
			'Nearly every farm dome between the core and the Shoals plants Ostrander seed, which is bred not to come up a second year. The company started as a relief effort after the Quillon blight and learned there how much a hungry port will sign. It makes most of the stims in circulation as well, the legal ones, and spends a great deal chasing the copies. Ostrander keeps few warships of its own and hires escorts for everything else. It sues long before it shoots.',
		work: [
			'Medicine and seed stock to ports that need them',
			'Quarantine runs',
			'Recovering stolen strains',
			'Samples from surveyed planets',
			'Shutting down stim copiers'
		],
		color: [0.05, 0.42, 0.08],
		law: {
			hostile: -65,
			hunted: -90,
			fine: 3,
			leastFine: 5000,
			odds: 0.8,
			skill: 0.95,
			penalties: { caught: -10, boarded: -6 }
		}
	}),
	// Few ships, flown well and hard to lock on to. Boarding one is the worst thing to do to it.
	rose: faction('rose', {
		name: 'Farcall Relay',
		kind: 'Communications company',
		seat: 'Lantern, in the Inner Run',
		slogan: 'We’ll put you through.',
		description:
			'Runs the relays that carry every message and the gates that carry the ships. It reads the first and logs the second.',
		background:
			'Farcall holds the charter for the gate network and for the chain of relays that lets one system talk to the next. Nobody picked it. It was the only bidder. Every call, bank draft and distress signal crosses its relays, and Farcall says it doesn’t listen in a tone that suggests otherwise. It sells charts, survey data and, to the right buyer, the whereabouts of nearly anyone. It does business with every side and takes none, so its ships are few, quick and seldom where you expect.',
		work: [
			'Surveys and charting',
			'Relay parts and repair crews',
			'Courier runs for things too private to send',
			'Finding people',
			'Placing and pulling taps'
		],
		color: [0.6, 0.05, 0.28],
		law: {
			hostile: -45,
			odds: 1,
			skill: 1.1,
			jam: { radar: 0.25 },
			penalties: { boarded: -8, captured: -12 }
		}
	}),
	// Heavy, slow crews that don't care for being robbed.
	teal: faction('teal', {
		name: 'Strata Consolidated',
		kind: 'Mining company',
		seat: 'Foundry Row, in Hallam Reach',
		slogan: 'There’s more underneath.',
		description:
			'Digs up most of the metal everyone else builds with. It lost the Far Shoals to its own miners and would like them back.',
		background:
			'Strata has a claim marker on every rock worth breaking from the Reach to the edge of the map, and sells the ore to Hallam, Harrow and anyone else with a furnace. Its crews lived on company stations and bought from company stores at company prices, until the crews in the Shoals voted themselves out. Strata calls the Cooperative a labor dispute and has budgeted for it as one for nineteen years. It pays Bastion to guard its convoys, pays well for claim surveys and pays best for anything that makes the Cooperative’s life harder.',
		work: [
			'Hauling ore and rig parts',
			'Guarding convoys',
			'Prospecting and claim surveys',
			'Clearing out claim jumpers',
			'Quiet trouble for the Cooperative'
		],
		color: [0.02, 0.4, 0.36],
		law: { hostile: -45, hunted: -75, skill: 0.95, penalties: { robbed: -8 } }
	})
};

/** The standing a new pilot has with each faction that doesn't start them at 0. */
export const STARTING_STANDING = Object.fromEntries(
	Object.values(FACTIONS).flatMap(({ id, law }) => (law.start ? [[id, law.start]] : []))
) as Partial<Record<FactionId, number>>;

applyCodexEdits('faction', FACTIONS);
