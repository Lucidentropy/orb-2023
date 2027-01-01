<script module lang="ts">
	import type { PartHealth } from '$lib/orbitalVelocity/combat';
	import type { EscortNow } from './npcCombat';

	/** How the own ship is doing at the moment, taken a few times a second while the window is open. */
	export interface ShipNow {
		shield: number;
		health: number;
		parts: PartHealth;
		fuel: number;
		/** Seconds the shield is kept from recharging. */
		stalled: number;
		derelict: boolean;
		breaking: boolean;
		/** Pixels per second. */
		speed: number;
		/** The charge energy weapons fire on, 0 to 1, or null with none fitted. */
		power: number | null;
		/** How hot it is, 0 to 1. */
		heat: number;
		overheated: boolean;
		/** Rounds left on each hardpoint, by its index, or null where the weapon doesn't use them. */
		rounds: ({ left: number; most: number } | null)[];
		/** How each escort in the system is doing, by its ID. */
		escorts: Record<string, EscortNow>;
	}
</script>

<script lang="ts">
	import type { AmmoId } from '$lib/data/orbitalVelocity/ammo';
	import { cardsOf } from '$lib/data/orbitalVelocity/arcadian';
	import { CARD_GAME, CARD_IDS } from '$lib/data/orbitalVelocity/arcadianCards';
	import { ARTIFACT_IDS } from '$lib/data/orbitalVelocity/artifacts';
	import { dateOf } from '$lib/data/orbitalVelocity/calendar';
	import { aboard, seatsOn } from '$lib/data/orbitalVelocity/crew';
	import { hasFarHole, PATHFINDER } from '$lib/data/orbitalVelocity/farSide';
	import { shipNameOf } from '$lib/data/orbitalVelocity/hangar';
	import { helmetOf } from '$lib/data/orbitalVelocity/helmets';
	import { ratingOf } from '$lib/data/orbitalVelocity/law';
	import { MISSIONS } from '$lib/data/orbitalVelocity/missions';
	import { toughnessOf } from '$lib/data/orbitalVelocity/outfits';
	import { STAMP_IDS } from '$lib/data/orbitalVelocity/stamps';
	import { titled } from '$lib/data/orbitalVelocity/titles';
	import type { Flag } from '$lib/types/auth';
	import type {
		CosmeticId,
		CountryId,
		CrewId,
		DeedId,
		EscortOrder,
		FormationId,
		FireMode,
		GoodId,
		PilotHelmet,
		PilotHoldings,
		SavedEscort,
		SavedShip,
		ShipClass,
		StarSystem
	} from '$lib/types/orbitalVelocity';
	import type { LogEntry } from '$lib/types/ovLog';
	import AchievementsTab from './AchievementsTab.svelte';
	import ArtifactsTab from './ArtifactsTab.svelte';
	import CardsTab from './CardsTab.svelte';
	import CargoTab from './CargoTab.svelte';
	import CrewTab from './CrewTab.svelte';
	import EscortList from './EscortList.svelte';
	import { padWords } from './gamepad.svelte';
	import LogTab from './LogTab.svelte';
	import MissionLog from './MissionLog.svelte';
	import NotesTab from './NotesTab.svelte';
	import PilotTab from './PilotTab.svelte';
	import ShipTab from './ShipTab.svelte';
	import SkillsTab from './SkillsTab.svelte';
	import StampsTab from './StampsTab.svelte';
	import StandingTab from './StandingTab.svelte';
	import StatsTab from './StatsTab.svelte';
	import StatusRail, { type StatusTab } from './StatusRail.svelte';
	import Credits from './ui/Credits.svelte';
	import GameWindow from './ui/GameWindow.svelte';
	import StatusIcon from './ui/StatusIcon.svelte';
	import WeaponsTab from './WeaponsTab.svelte';

	interface Props {
		/** The pilot's name. */
		pilot: string;
		/** The labels their account has for good. */
		labels: Flag[];
		admin: boolean;
		ship: SavedShip;
		holdings: PilotHoldings;
		log: LogEntry[];
		now: ShipNow;
		tab: StatusTab;
		/** The system the pilot is in. */
		current: StarSystem;
		/** Why the last thing asked of the server didn't go through. */
		refused: string;
		/** Sets a course to a system. */
		oncourse: (system: string) => void;
		onabandon: (mission: string) => void;
		/** Throws a note away. */
		onforget: (note: string) => void;
		onpin: (note: string, on: boolean) => void;
		/** How each hardpoint fires, by its index. */
		modes: FireMode[];
		onmode: (indexes: number[], mode: FireMode) => void;
		/** Landed at a port, where rounds can be bought. */
		landed: boolean;
		onrearm: (ammo: AmmoId | null) => void;
		/** The ships that fly with the pilot, and what they've been told to do. */
		escorts: SavedEscort[];
		order: EscortOrder;
		onorder: (order: EscortOrder) => void;
		formation: FormationId;
		discipline: number;
		onformation: (changes: { formation?: FormationId; discipline?: number }) => void;
		/** Whether ships that nobody is playing may hail the pilot. */
		comms: boolean;
		oncomms: (on: boolean) => void;
		ondismiss: (id: string) => void;
		/** Pays to have a disabled escort flying again. */
		onrevive: (id: string) => void;
		/** Puts every ton of a good out of the hold. */
		onjettison: (good: GoodId) => void;
		/** Lets a port off paying tribute. */
		onrelease: (port: string) => void;
		/** Puts on another helmet, or other colors. */
		onhelmet: (helmet: PilotHelmet) => void;
		ontitle: (title: DeedId | null) => void;
		oncountry: (country: CountryId | null) => void;
		onwear: (id: CosmeticId, on: boolean) => void;
		/** Gives one of the crew a seat, or takes them out of it. */
		onseat: (id: CrewId) => void;
		onrest: (id: CrewId) => void;
		/** Draws a ship as the shipyard does, or straight onto the game's canvas without one. */
		preview: (
			ctx: CanvasRenderingContext2D | null,
			ship: ShipClass,
			size: number,
			angle?: number,
			id?: string,
			tilt?: number
		) => boolean;
		/** Draws the ship from above in a square canvas, and returns where its hardpoints are, in the same order. */
		diagram: (ctx: CanvasRenderingContext2D, size: number) => [number, number][];
		ongift: () => void;
		onoptions: () => void;
		oncontrols: () => void;
		onclose: () => void;
	}

	let {
		pilot,
		labels,
		admin,
		ship,
		holdings,
		log,
		now,
		tab = $bindable(),
		current,
		refused,
		oncourse,
		onabandon,
		onforget,
		onpin,
		modes,
		onmode,
		landed,
		onrearm,
		escorts,
		order,
		onorder,
		formation,
		discipline,
		onformation,
		comms,
		oncomms,
		ondismiss,
		onrevive,
		onjettison,
		onrelease,
		onhelmet,
		ontitle,
		oncountry,
		onwear,
		onseat,
		onrest,
		preview,
		diagram,
		ongift,
		onoptions,
		oncontrols,
		onclose
	}: Props = $props();

	const TITLES = {
		stats: 'Stats',
		careers: 'Careers',
		skills: 'Skills',
		achievements: 'Achievements',
		artifacts: 'Artifacts',
		stamps: 'Star stamps',
		cards: CARD_GAME,
		weapons: 'Weapons',
		cargo: 'Cargo',
		crew: 'Crew',
		escorts: 'Escorts',
		standing: 'Standing',
		missions: 'Missions',
		notes: 'Notes',
		log: 'Captain’s log'
	};
	/** What each page is for, for someone who has never seen it. */
	const ABOUT: Record<StatusTab, string> = $derived({
		pilot: 'How you look to other pilots, and the title you go by.',
		stats: `What you’ve done so far.${admin ? '' : ' Winning fights raises your combat rating.'}`,
		careers: 'A draft of ten careers, each with tiers to work up through.',
		skills:
			'Licenses let you use restricted things, ranks pay you, and languages let you talk to more people.',
		achievements:
			'Things to aim for as you play. Each one earns you a title, and most a helmet too.',
		artifacts: 'Strange old things hidden around the galaxy. The ones you find are yours to keep.',
		stamps: 'Stamps for the kinds of star you’ve seen and the faraway stations you’ve landed at.',
		cards: `Your cards for ${CARD_GAME}, the card game played in every bar.`,
		ship: 'The shape your ship is in, how it flies and what’s fitted to it.',
		weapons: 'The weapons on your ship, and whether each one fires by itself or when you do.',
		cargo: 'What you’re carrying, and how much room you have left.',
		crew: 'People you meet on your travels who can join you for good. Each is good at one thing.',
		escorts: 'Other ships that fly with you. They fight on your side and carry some of your cargo.',
		standing: 'What each faction thinks of you, which decides how its ships and ports treat you.',
		missions: 'Jobs you’ve taken on, and what to do next for each.',
		notes: 'Things you’ve heard or read and wrote down for later.',
		log: 'A diary of your trips, fights and firsts. It writes itself as you play.'
	});

	let toughness = $derived(toughnessOf(ship));
	let title = $derived(
		tab === 'pilot'
			? titled(pilot, holdings.title)
			: tab === 'ship'
				? shipNameOf(ship)
				: TITLES[tab]
	);
	let counts = $derived({
		artifacts: holdings.artifacts.length
			? `${holdings.artifacts.length}/${ARTIFACT_IDS.length}`
			: '',
		stamps: `${Object.keys(holdings.stamps).length}/${STAMP_IDS.length}`,
		cards: `${Object.keys(cardsOf(holdings)).length}/${CARD_IDS.length}`,
		crew: `${aboard(holdings.crew, ship.shipClass).length}/${seatsOn(ship.shipClass)}`,
		escorts: escorts.length ? String(escorts.length) : '',
		missions: holdings.missions.length ? `${holdings.missions.length}/${MISSIONS.most}` : '',
		notes: holdings.notes.length ? String(holdings.notes.length) : ''
	});
</script>

<GameWindow {title} kicker="Status" tone={tab === 'careers' ? 'admin' : undefined} flush {onclose}>
	{#snippet tools()}
		<span class="mr-2 text-sm text-orb-muted" title="Every jump takes a day">
			{dateOf(holdings.day)}, day {holdings.day}
		</span>
		<button
			class="game-btn-secondary game-btn-icon max-sm:hidden!"
			aria-label="Options"
			title={padWords('Options (O)')}
			onclick={onoptions}><StatusIcon icon="equipment" /></button
		>
		<button
			class="game-btn-secondary game-btn-icon max-sm:hidden!"
			aria-label="Controls"
			title={padWords('Controls (H)')}
			onclick={oncontrols}><StatusIcon icon="controls" /></button
		>
	{/snippet}
	{#snippet status()}
		{#if ['missions', 'crew', 'escorts'].includes(tab) && refused}
			<span class="text-(--orb-warning)">{refused}</span>
		{:else}
			<span class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
				<span
					class="game-text text-xl leading-none text-white tabular-nums"
					role="presentation"
					ondblclick={ongift}
				>
					<Credits />
				</span>
				<span class="text-orb-highlight">{ABOUT[tab]}</span>
			</span>
		{/if}
	{/snippet}
	<div class="flex min-h-0 flex-1 gap-4 px-4 max-lg:flex-col sm:px-5 lg:gap-5">
		<StatusRail
			{pilot}
			helmet={helmetOf(holdings.helmet, pilot)}
			rating={admin ? null : ratingOf(holdings.record).name}
			{admin}
			{ship}
			shield={now.shield / toughness.shield}
			hull={now.health / toughness.health}
			{counts}
			bind:tab
		/>
		{#key tab}
			<div class="min-h-0 min-w-0 flex-1 overflow-y-auto pb-4" role="tabpanel" aria-label={title}>
				{#if tab === 'pilot'}
					<PilotTab {pilot} {labels} {holdings} {refused} {onhelmet} {ontitle} {oncountry} />
				{:else if tab === 'stats'}
					<StatsTab {holdings} rated={!admin} />
				{:else if tab === 'careers' && admin}
					{#await import('./CareersTab.svelte') then { default: CareersTab }}
						<CareersTab {holdings} />
					{/await}
				{:else if tab === 'skills'}
					<SkillsTab {holdings} />
				{:else if tab === 'achievements'}
					<AchievementsTab {pilot} {holdings} />
				{:else if tab === 'artifacts'}
					<ArtifactsTab {holdings} />
				{:else if tab === 'stamps'}
					<StampsTab {holdings} />
				{:else if tab === 'cards'}
					<CardsTab {holdings} />
				{:else if tab === 'ship'}
					<ShipTab {ship} {holdings} {now} {comms} {oncomms} {preview} {onwear} />
				{:else if tab === 'weapons'}
					<WeaponsTab
						{ship}
						rounds={now.rounds}
						{modes}
						{onmode}
						credits={holdings.credits}
						{landed}
						{onrearm}
						{diagram}
					/>
				{:else if tab === 'cargo'}
					<CargoTab {ship} {holdings} {landed} {onjettison} />
				{:else if tab === 'crew'}
					<CrewTab
						{ship}
						{holdings}
						landed={landed || hasFarHole(current)}
						needed={hasFarHole(current) ? PATHFINDER : null}
						{onseat}
						{onrest}
					/>
				{:else if tab === 'escorts'}
					<EscortList
						{escorts}
						missions={holdings.missions}
						now={now.escorts}
						{order}
						{onorder}
						{formation}
						{discipline}
						{onformation}
						{ondismiss}
						{onrevive}
						{landed}
						credits={holdings.credits}
					/>
				{:else if tab === 'standing'}
					<StandingTab {holdings} {onrelease} />
				{:else if tab === 'missions'}
					<MissionLog
						missions={holdings.missions}
						day={holdings.day}
						{current}
						{oncourse}
						{onabandon}
					/>
				{:else if tab === 'log'}
					<LogTab {log} />
				{:else}
					<NotesTab
						notes={holdings.notes}
						languages={holdings.languages}
						day={holdings.day}
						{current}
						{oncourse}
						{onforget}
						{onpin}
					/>
				{/if}
			</div>
		{/key}
	</div>
</GameWindow>
