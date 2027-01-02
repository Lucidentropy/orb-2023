<script lang="ts">
	import { browser, dev } from '$app/environment';
	import { afterNavigate, goto, pushState, replaceState } from '$app/navigation';
	import { navigating, page, updated } from '$app/state';
	import { onDestroy, onMount, tick, untrack } from 'svelte';
	import {
		isScreen,
		SANDBOX_PATH,
		screenAt,
		screenPath,
		SHIP_STUDIO_PATH,
		type Screen
	} from '$lib/data/orbitalVelocity/screens';
	import { discord } from '$lib/stores/discord.svelte';
	import type { PublicUser } from '$lib/types/auth';
	import { afterPaint } from '$lib/client/afterPaint';
	import type { ConnectionReport } from '$lib/client/connectionMeter';
	import { connectGame, type GameSocket, type GameSocketStatus } from '$lib/client/gameSocket';
	import { ROCK_BREAKUP, ROCK_HITS, ROCK_KINDS } from '$lib/data/orbitalVelocity/asteroids';
	import { CONFETTI, CONFETTI_COLORS, ROCK_DUST } from '$lib/data/orbitalVelocity/effects';
	import { SHOT_SPARKS } from '$lib/data/orbitalVelocity/weaponEffects';
	import { FIRST_JOB } from '$lib/data/orbitalVelocity/intro';
	import { NEW_PILOT, newShip, statsOf } from '$lib/data/orbitalVelocity/pilotSave';
	import { FACTIONS, STARTING_STANDING } from '$lib/data/orbitalVelocity/factions';
	import { AILMENTS, HAZARDS, type EffectNow } from '$lib/data/orbitalVelocity/ailments';
	import { landingWarnings } from '$lib/data/orbitalVelocity/clearance';
	import { boardedLine, greetingFrom, silenceFrom } from '$lib/data/orbitalVelocity/hails';
	import {
		heardText,
		LANGUAGES,
		LEARNING,
		speakingOdds,
		SPEECH,
		voiceOf
	} from '$lib/data/orbitalVelocity/languages';
	import { BAR_LOOKS } from '$lib/data/orbitalVelocity/barRooms';
	import { barAt } from '$lib/data/orbitalVelocity/bars';
	import { toTranslate } from '$lib/data/orbitalVelocity/notes';
	import { MOST_SPARES, spareName } from '$lib/data/orbitalVelocity/spares';
	import {
		richnessText,
		scoopRate,
		starColor,
		starKind,
		sunshineAt
	} from '$lib/data/orbitalVelocity/stars';
	import type { CardAsk, CardInvite, CardTable, DuelClock } from '$lib/types/ovArcadian';
	import type { LanguageId, Voice } from '$lib/types/ovLanguages';
	import { PuckRally } from '$lib/orbitalVelocity/puckRally';
	import { between } from '$lib/orbitalVelocity/random';
	import { ActiveEffects } from './activeEffects';
	import EffectIcons, { EFFECT_ICON } from './EffectIcons.svelte';
	import {
		canEscort,
		captureOdds,
		ESCORT_ORDERS,
		escortGreeting,
		ESCORTS,
		escortShipId,
		flyingOf,
		missionEscorts,
		missionTows,
		resistedLine,
		withLost
	} from '$lib/data/orbitalVelocity/hiredEscorts';
	import {
		aboard,
		CREW,
		crewBonus,
		crewedStats,
		pirateTruce,
		plunderedCredits
	} from '$lib/data/orbitalVelocity/crew';
	import { mailNote } from '$lib/data/orbitalVelocity/mail';
	import type { ElitesAway } from '$lib/data/orbitalVelocity/elites';
	import {
		FLAGSHIP,
		hasUndesiredCargo,
		isCommander,
		isFleetCaptain,
		isMiningShip,
		isNomad,
		isPatrolCaptain,
		isResilient,
		isUnscannable
	} from '$lib/data/orbitalVelocity/shipCareers';
	import { withCraftLost } from '$lib/data/orbitalVelocity/craftLost';
	import { contrabandOf, hushedCargo, SHAKEDOWN, shakedownPay } from '$lib/data/orbitalVelocity/shakedown';
	import { BattleHardened } from '$lib/orbitalVelocity/battleHardened';
	import { canTow, drawIn, GEAR_PACE, hulkMass, hulkName, missingPieces, salvageLeft, SALVAGE } from '$lib/data/orbitalVelocity/salvage';
	import { crewOf, SHIP_ACCENTS, SHIPS, strengthOf } from '$lib/data/orbitalVelocity/ships';
	import { matchingPreset, PRESETS, RADAR_RANGE_ORDER } from '$lib/data/orbitalVelocity/options';
	import {
		motionOf,
		moveObjects,
		orbitDistance,
		orbitThrough,
		setOrbit
	} from '$lib/data/orbitalVelocity/orbits';
	import {
		AFTERBURNER,
		clearingTurret,
		effectsOf,
		hardpointsOf,
		fuelCapacityOf,
		jumpDistanceOf,
		JUMP_FUEL,
		mapReach,
		massOf,
		minesBesideGuns,
		mountName,
		OUTFITS,
		toughnessOf,
		spareMass,
		weaponsOn,
		type MountedWeapon
	} from '$lib/data/orbitalVelocity/outfits';
	import { abilityAt, kitOf } from '$lib/data/orbitalVelocity/fighterKits';
	import { rangeOf, WEAPONS } from '$lib/data/orbitalVelocity/weapons';
	import {
		emptySandbox,
		sandboxApi,
		sandboxGame,
		sandboxRocks,
		sandboxSystem
	} from '$lib/data/orbitalVelocity/sandbox';
	import { shipFor } from '$lib/data/orbitalVelocity/sandboxMissions';
	import { CENTER_ARROW_FROM, RADAR_RANGES, RADAR_REACH, SYSTEM_EDGE } from '$lib/data/orbitalVelocity/space';
	import { systemRadius, systemWidth } from '$lib/data/orbitalVelocity/systemEdge';
	import { specialLook } from '$lib/data/orbitalVelocity/specialPilots';
	import {
		bearingTo,
		exitsOf,
		findSystem,
		pathBetween,
		setApart,
		STARTING_SYSTEM,
		systemsWithin
	} from '$lib/data/orbitalVelocity/systems';
	import {
		CAPTAIN_CARD_IDS,
		cardNote,
		playerOf,
		SHARKS,
		tableOf
	} from '$lib/data/orbitalVelocity/arcadian';
	import { opponentIn } from '$lib/orbitalVelocity/arcadian';
	import { CARD_GAME, CARDS } from '$lib/data/orbitalVelocity/arcadianCards';
	import { ARENA, ARENA_SYSTEM, waveAt, waveSquad } from '$lib/data/orbitalVelocity/arena';
	import { backInGame } from '$lib/data/orbitalVelocity/questShip';
	import { prisonIn } from '$lib/data/orbitalVelocity/prisonPlaces';
	import { PRISON_RADIO } from '$lib/data/orbitalVelocity/prisonRadio';
	import { PrisonWatch } from '$lib/orbitalVelocity/prisonWatch';
	import { PRISON_TRANSPORT } from '$lib/data/orbitalVelocity/traffic';
	import { VERSION } from '$lib/data/orbitalVelocity/version';
	import { weaponReach } from '$lib/data/orbitalVelocity/weaponModels';
	import { Autopilot, lead } from '$lib/orbitalVelocity/autopilot';
	import { MatchSpeed } from '$lib/orbitalVelocity/matchSpeed';
	import {
		hasBlackHole,
		isSun,
		PHENOMENA,
		shiningRadius
	} from '$lib/data/orbitalVelocity/phenomena';
	import { growthOf } from '$lib/data/orbitalVelocity/planets';
	import {
		alignMomentum,
		INERTIA_DAMPENING,
		LANDING_REACH,
		approach,
		brake,
		coast,
		distanceTo,
		driftWith,
		fly,
		keepInSystem,
		landingSpot,
		shortestTurn
	} from '$lib/orbitalVelocity/flight';
	import { Follow, type WayOut } from '$lib/orbitalVelocity/follow';
	import { leapOf, legsOf } from '$lib/orbitalVelocity/leaps';
	import { distortionNear, distortionOf } from '$lib/orbitalVelocity/distortion';
	import { HAUL, SCOOP_REACH } from '$lib/orbitalVelocity/drift';
	import { pullShip } from '$lib/orbitalVelocity/gravity';
	import { burdenOf, endOfShip, TOW } from '$lib/orbitalVelocity/tow';
	import { Grip, HOLD, holdBack, tooHeavy } from '$lib/orbitalVelocity/tractor';
	import {
		clearPlace,
		distanceToJumpRange,
		Jump,
		jumpBlockers,
		jumpHint
	} from '$lib/orbitalVelocity/jump';
	import type { GamePlayer } from '$lib/types/games';
	import type {
		SpawnCommand,
		SandboxAction,
		SandboxCondition,
		ShownSandbox,
		SandboxShip,
		Station,
		AilmentKind,
		GoodId,
		OvOutcome,
		CosmeticId,
		ShipEngine,
		ShipModel,
		ArenaBout,
		ArenaResult,
		ArenaScore,
		PayReason,
		PlunderKind,
		Asteroid,
		Beacon,
		CombatRecord,
		EscortOffer,
		EscortOrder,
		SavedEscort,
		FactionId,
		Gateway,
		FireMode,
		KeyAction,
		LinearColor,
		MarketPrice,
		Mission,
		MissionNews,
		MissionOffer,
		ObjectOrbit,
		OnlinePilot,
		LostShip,
		Hulk,
		OrbitalVelocityClientMessage,
		OrbitalVelocityServerMessage,
		MountKind,
		OvRights,
		OvFightMessage,
		OvMovesMessage,
		OvShipsMessage,
		PilotHoldings,
		StampId,
		Planet,
		PilotSave,
		PortSpot,
		SavedShip,
		SavingState,
		ShipLoss,
		DamageSource,
		DeathReport,
		CrewBonusId,
		CrewId,
		DeedId,
		ShipClass,
		ShipClassId,
		ShipFit,
		ShipState,
		ShipStats,
		ShipView,
		StarSystem,
		StoryEventId,
		SystemObject,
		Anomaly,
		WhalePose,
		WhaleVisit,
		TestShip,
		Weapon,
		WeaponId
	} from '$lib/types/orbitalVelocity';
	import {
		AMMO,
		ammoOf,
		keptRounds,
		magazinesOf,
		rearmOf,
		type AmmoId
	} from '$lib/data/orbitalVelocity/ammo';
	import { placeAdded } from '$lib/data/orbitalVelocity/addedObjects';
	import { drawIncoming, incomingFrom, threatens, type Incoming } from './incomingShells';
	import type { SandboxCounts } from './SandboxPanel.svelte';
	import { Arrivals } from './arrivals';
	import { HelmetPictures } from './helmetPictures';
	import ArenaBoutLine from './ArenaBout.svelte';
	import JobClock from './JobClock.svelte';
	import SandboxStatusLine from './SandboxStatusLine.svelte';
	import {
		landingRoom,
		sendsShuttle,
		SHUTTLE_SECONDS,
		sightBetween,
		sizeClassOf
	} from '$lib/data/orbitalVelocity/sizeClasses';

	import { DevActivity } from '$lib/client/devActivity.svelte';
	import { Dissonance, sectorColor } from './dissonance';
	import { PerilLooks } from './perilLooks';
	import { GasCloudRenderer } from './gasCloudRenderer';
	import { GasField } from './gasField';
	import { MistSight } from './mistSight';
	import { NebulaWeatherNow } from './nebulaWeather';
	import { Perils, type Handling } from './perils';
	import { garbleText, garblingOf, writeApart } from './garble';
	import { drawJumpDestination, gaugeFits, JumpGauge, placeDestination } from './jumpGauge';
	import { JumpOuts } from './jumpOuts';
	import { JumpRipples, type Ripple } from './jumpRipples';
	import { Effects } from './effects/effects';
	import { FrameStats } from './frameStats';
	import { QualityWatch, type QualityChange } from './qualityWatch';
	import {
		computer,
		graphicsCard,
		graphicsOptions,
		performanceNow,
		SessionLog
	} from './reportDetails';
	import { deviceWantsCalm, graphics, isCalm } from './graphics';
	import { hazeOver } from './haze';
	import { lightInGas } from './gasLight';
	import { colorLeft, shipLightAt as clearLightAt } from './lighting';
	import MainMenu from './MainMenu.svelte';
	import OnlinePilots from './OnlinePilots.svelte';
	import OptionsPanel, { type OptionsTab } from './OptionsPanel.svelte';
	import { FlightMusic } from './flightMusic.svelte';
	import GameWindow from './ui/GameWindow.svelte';
	import Late from './ui/Late.svelte';
	import LoadingScreen from './ui/LoadingScreen.svelte';
	import ConnectionNotice from './ui/ConnectionNotice.svelte';
	import SavingNotice from './ui/SavingNotice.svelte';
	import UpdateNotice from './ui/UpdateNotice.svelte';
	import { loadingScreen, type Cover } from './loadingScreen.svelte';
	import { gentle, nextFrame } from './pause';
	import { PlayerOptions } from './playerOptions.svelte';
	import { HyperspaceRenderer, jumpShipPixels, type TunnelShot } from './hyperspace';
	import {
		drawBars,
		drawCourse,
		drawStatus,
		drawOwnShip,
		drawPing,
		drawRange,
		drawSystemName,
		drawTarget,
		HUD_NAME_HEIGHT,
		layoutHud,
		readHudPalette,
		type HudBar,
		type HudBox,
		type HudFact,
		type HudLayout,
		type HudMeter,
		type HudOwnShip,
		type HudPalette,
		type HudPart,
		type HudStatus,
		type HudCourse,
		type HudTarget
	} from './hud';
	import type { PortView } from './PortScreen.svelte';
	import { STAGES } from '$lib/data/orbitalVelocity/loads';
	import { npcLook, type ShownAs } from './npcLooks';
	import { CreditCounter, shareCredits } from './creditCounter.svelte';
	import { Condition, Fade } from './shipCondition';
	import { DamageLog } from './damageLog';
	import DeathWindow from './DeathWindow.svelte';
	import EventDialog from './EventDialog.svelte';
	import {
		nearestFriendly,
		OwnDeath,
		placeToReturnTo,
		portToReturnTo,
		putBeside,
		type FriendlyPlace,
		type ReturnPlace
	} from './ownDeath';
	import {
		costOfLoss,
		MOST_SHIPS,
		MOST_SOURCES,
		WRECKED_INTERNALS,
		type LossCost
	} from '$lib/data/orbitalVelocity/shipLoss';
	import { GAME_RULES, SANDBOX_RULES } from '$lib/data/orbitalVelocity/gameRules';
	import { ShipPlayback } from './shipPlayback';
	import { ShipRenderer, weaponSize, type ShipPaint, type ShownWeapon } from './shipRenderer';
	import { drawBeacon, drawTorch } from './shotDrawing';
	import { Shots, type ShotHit } from './shots';
	import { Fishing } from './fishing';
	import { canFish, FISHING } from '$lib/data/orbitalVelocity/fishing';
	import { codexSearch, readCodexSearch, type CodexStart } from '$lib/data/orbitalVelocity/codexAddress';
	import { BACK_ENTRY, onBackEntry } from './backEntry';
	import { BeaconField } from './beacons';
	import { LOST_SHIP, SignalTracker } from './signals';
	import { SIGNAL_KINDS } from '$lib/data/orbitalVelocity/signals';
	import {
		FAR_SIDE,
		hasFarHole,
		isFarSide,
		isUncharted,
		PATHFINDER,
		wayThrough
	} from '$lib/data/orbitalVelocity/farSide';
	import { Flags } from './flags';
	import BeaconWindow from './BeaconWindow.svelte';
	import { Probes } from './probes';
	import {
		cloudsOf,
		GAS_CLOUDS,
		hasWeather,
		NEBULA_NOTES,
		LIGHTNING_ROD,
		NEBULA_WEATHER,
		sightThrough
	} from '$lib/data/orbitalVelocity/gasClouds';
	import { SECTOR_STORM } from '$lib/data/orbitalVelocity/sectorGas';
	import { LODE_COLORS, lodeOf, minedFrom, MINER_YIELD, MINING_SHIPS } from '$lib/data/orbitalVelocity/mining';
	import { rockFindName } from '$lib/data/orbitalVelocity/rockFinds';
	import { npcPing, PING, pingOf } from '$lib/data/orbitalVelocity/ping';
	import { GravityGrid } from './gravityGrid';
	import { drawsGround, viewRests } from './groundView';
	import { PingRings } from './pingRings';
	import { Found, passes, Pings, type Ping } from './pings';
	import { canSurvey, SURVEY, surveyText } from '$lib/data/orbitalVelocity/survey';
	import {
		NpcCombat,
		wingOf,
		type CombatEvent,
		type CraftNow,
		type Foe,
		type ShipInfo
	} from './npcCombat';
	import { fetchScreens, SCREENS, TOOLS } from './screens';
	import SecondaryBar, { type SlotNow } from './SecondaryBar.svelte';
	import { isStrained, onShip, zoneAt, type ShieldStrain } from '$lib/orbitalVelocity/shieldStrain';
	import { distort } from './hudDistortion';
	import { drawInterference, Malfunctions, type ShipSystem } from './malfunctions';
	import { Magazine } from './npcWeapons';
	import { scrambleText } from './scrambleText';
	import { toHex } from '$lib/orbitalVelocity/colors';
	import { Hunted } from './hunters';
	import { HectorVisits } from './hectorVisits';
	import { Helpers, type HelpCue } from './helpers';
	import { Inspections, INSPECTIONS } from './inspections';
	import { clipperRun, GRUDGE, isGrudgeDue } from '$lib/data/orbitalVelocity/lentClipper';
	import { AID, GUARDIAN, HELP_SAYS, LOST } from '$lib/data/orbitalVelocity/helpers';
	import {
		HECTOR,
		HECTOR_CALL,
		HECTOR_DISTANCE,
		HECTOR_SAYS,
		HECTOR_SHRUGS,
		hectorAnswer,
		hectorCall,
		TRIAL_DAYS
	} from '$lib/data/orbitalVelocity/hector';
	import { EventLog, Radio, type EventWeight, type RadioCall } from './messages';
	import { iconOf } from './ui/TargetIcon.svelte';
	import { KNOWN, knownPilot, mentionsIn, nameColor, type Known } from './names';
	import PerformanceWindow from './PerformanceWindow.svelte';
	import { HUNTER_DISTANCE, HUNTER_RAID } from '$lib/data/orbitalVelocity/hunters';
	import { beaconSpot } from '$lib/data/orbitalVelocity/beacons';
	import {
		cantTake,
		cargoSpaceOf,
		fill,
		fishFits,
		namesOf,
		nextStep,
		portAt,
		roomFor,
		shortWith,
		spaceTaken
	} from '$lib/data/orbitalVelocity/missions';
	import { VOLATILE_BLAST } from '$lib/data/orbitalVelocity/cargoTraits';
	import { minds, sightsLeft, TOURS } from '$lib/data/orbitalVelocity/tours';
	import { isDesolate, sellsAmmo } from '$lib/data/orbitalVelocity/desolate';
	import { sellsFuel } from '$lib/data/orbitalVelocity/fuel';
	import { checkedPrices, formatCredits, GOOD_IDS, GOODS } from '$lib/data/orbitalVelocity/goods';
	import { renamed, shipNameOf } from '$lib/data/orbitalVelocity/hangar';
	import { holdEvents, setEvents } from '$lib/data/orbitalVelocity/systemEvents';
	import { effectsIn, interferenceIn } from '$lib/data/orbitalVelocity/conditions';
	import { ANOMALIES, ECHO_DELAY } from '$lib/data/orbitalVelocity/anomalies';
	import {
		canPick,
		DISSONANT,
		drainIn,
		easedIn,
		isDissonant,
		isSettled,
		LIVABLE,
		perilDamage,
		PERILS,
		placeIn,
		sectorOf
	} from '$lib/data/orbitalVelocity/dissonant';
	import { greetingIn } from '$lib/data/orbitalVelocity/systems/dissonant';
	import { isUp, whaleAt, whaleIn } from '$lib/data/orbitalVelocity/whale';
	import {
		carriesContraband,
		isHostileAt,
		isHostileTo,
		isHuntedBy,
		landingRefused,
		LAW,
		portBribe,
		portFaction,
		ratingOf,
		repairsCost,
		shipBribe,
		takesBribes
	} from '$lib/data/orbitalVelocity/law';
	import { bootyOf, cargoLine, gearOf, PLUNDER } from '$lib/data/orbitalVelocity/plunder';
	import {
		GIFTS,
		hasTruce,
		LICENSES,
		licenseMissing,
		techOf
	} from '$lib/data/orbitalVelocity/prices';
	import {
		PROJECTS,
		projectIds,
		projectPort,
		setDeliveries,
		setProjects
	} from '$lib/data/orbitalVelocity/projects';
	import { temperamentOf } from '$lib/data/orbitalVelocity/temperaments';
	import { BEHAVIOR_CLASSES } from '$lib/data/orbitalVelocity/behaviorClasses';
	import {
		cantDemand,
		defendersOf,
		patrolSquad,
		portNamed,
		TRIBUTE,
		tributeOf,
		wavesOf
	} from '$lib/data/orbitalVelocity/tribute';
	import { Cloak, hasCloak, NpcCloaks } from './cloak';
	import {
		ABILITY_RESERVE,
		FighterAbilities,
		HOLD_FOR_MINE,
		KIT_BOOST,
		ROCKET
	} from './fighterAbilities';
	import { jammingText, npcJamming } from '$lib/data/orbitalVelocity/jamming';
	import { isFlightAction, SLOT_ACTIONS } from '$lib/data/orbitalVelocity/keyBindings';
	import { type Crate, crateName, Crates, crateText } from './crates';
	import { PatrolScans } from './patrolScans';
	import { npcScanner } from '$lib/data/orbitalVelocity/scanners';
	import { contrabandFound, isSuspect } from '$lib/data/orbitalVelocity/patrols';
	import { TargetScan } from './targetScan';
	import { ENCOUNTERS, JOB_CALLS, shipHasJob } from '$lib/data/orbitalVelocity/missionEncounters';
	import { encounterLeaves } from '$lib/data/orbitalVelocity/spaceEncounters';
	import { fullnessOf, mixFor } from '$lib/data/orbitalVelocity/capacity';
	import { isVintage, MERCHANT, VINTAGE_FPS } from '$lib/data/orbitalVelocity/cosmetics';
	import { DEEDS } from '$lib/data/orbitalVelocity/deeds';
	import { stampNews } from '$lib/data/orbitalVelocity/stamps';
	import { nextEvent } from '$lib/data/orbitalVelocity/storyEvents';
	import { titled, TITLES } from '$lib/data/orbitalVelocity/titles';
	import { crewHelmet, HELMETS, helmetOf } from '$lib/data/orbitalVelocity/helmets';
	import { SPECIAL_PILOTS } from '$lib/data/orbitalVelocity/specialPilots';
	import { isMissionSquad, MISSION_SQUADS } from '$lib/data/orbitalVelocity/missionShips';
	import { browserTrouble } from './browserCheck';
	import { takeEarlyStart } from './earlyStart';
	import { loadPrices, rememberPrices, type SeenMarket } from './knownPrices';
	import { factionOf, regionOf } from '$lib/data/orbitalVelocity/regions';
	import { isBeacon, isNoticed, recordingOf, relicOf } from '$lib/data/orbitalVelocity/relics';
	import { setSharedEdits } from '$lib/data/orbitalVelocity/gameEdits';
	import { setRoamers } from '$lib/data/orbitalVelocity/roamers';
	import { ImpactFlares, showImpact } from './impacts';
	import { drawPortal } from './shotDrawing';
	import { DefenseTurrets } from './defenseTurrets';
	import { actionFor, actionInWindow, controls, keyName } from './controls.svelte';
	import HowToPlay from './HowToPlay.svelte';
	import type { Hail, HailOption, Loot } from './HailWindow.svelte';
	import { reportDraft } from './reportDraft.svelte';
	import ReportIssue from './ReportIssue.svelte';
	import type { ShipNow } from './ShipStatus.svelte';
	import type { StatusTab } from './StatusRail.svelte';
	import RadialMenu from './RadialMenu.svelte';
	import { RADIAL_ICONS, type RadialItem } from './radialMenu';
	import { pad, padWords, watchPad, type Stick } from './gamepad.svelte';
	import { PadDriver, type PadAction, type PadMode } from './padDriver';
	import { PadFocus } from './padFocus';
	import PadTest, { padTest } from './PadTest.svelte';
	import type { Tone } from './ui/tone';
	import SpaceMenu, { type SpaceMenuItem, type SpaceMenuSection } from './SpaceMenu.svelte';
	import HudButtons from './HudButtons.svelte';
	import IssueCount from './IssueCount.svelte';
	import UserCount from './UserCount.svelte';
	import LocalMap from './LocalMap.svelte';
	import SensorBox from './SensorBox.svelte';
	import { SENSOR_STRENGTHS, type SensorId } from '$lib/data/orbitalVelocity/sensors';
	import type { LocalMapView } from './localMap';
	import TargetList, { type TargetEntry } from './TargetList.svelte';
	import { showroom, ShowroomScene } from './showroom';
	import { Stage } from './stage';
	import { SystemScene } from './systemScene';
	import { ChaseCamera, ChaseLayer, type PlanetOccluder, type ShipCameraView } from './chaseCamera';
	import { stopAtPlanet } from './chaseCollision';
	import { EdgeGrid } from './edgeGrid';
	import { drawEdgeMarkers, type Box, type EdgeMark } from './edgeMarkers';
	import { drawRadar, placeOnRadar, radarSize } from './radar';
	import { radarReachAt } from './radarScale';
	import {
		clicksThrough,
		closestLandable,
		drawMark,
		drawName,
		TargetFlare,
		drawOwnRing,
		isOccluded,
		NAME_TOP,
		objectAt,
		OCCLUDED,
		targetHint
	} from './targeting';
	import { TimeControl, type RunOrder } from './timeControl.svelte';
	import { browserStorage } from './browserStorage';
	import { storeCopySoon } from './savedCopies';
	import { playtest } from './playtest';
	import { VIEW_TILT, viewScale } from './view';
	import { CRATE_WIRE, drawOutline, Wireframes } from './wireframe';
	import { AnomalyRenderer } from './anomalyRenderer';
	import { WhaleRenderer } from './whaleRenderer';
	import { Hulks, type DriftingHulk } from './hulks';
	import { Wrecks } from './wrecks';
	import { wheelFactor, Zoom } from './zoom';
	import {
		afflict,
		ailing,
		PART_NAMES,
		partEffects,
		SHIP_PARTS,
		WRECK_RESERVE
	} from '$lib/orbitalVelocity/combat';
	import { heatEffects, heatShare, warm, warmByFiring } from '$lib/orbitalVelocity/heat';
	import { withMoves } from '$lib/orbitalVelocity/shipMoves';
	import { distanceText, speedText } from '$lib/orbitalVelocity/units';
	import { FightReports } from './fightReports';
	import { OtherShots } from './otherShots';
	import { OutOfTouch } from './outOfTouch';
	import { commandKitOf, type CommandAbility } from '$lib/data/orbitalVelocity/commandKits';
	import CommandBar from './CommandBar.svelte';
	import { CommandGrid, type GridInfo } from './commandGrid.svelte';
	import { CommandGridView } from './commandGridView';

	const SEND_MS = 66;
	const IDLE_SEND_MS = 1000;
	/** Pixels from the edges of the view to the radar and what is under it, and between them. */
	const HUD_GAP = 10;
	/** Between one instrument and the next. */
	const HUD_SEAM = 4;
	/** How often messages are drawn behind a landing screen, which hides the rest. */
	const LANDED_HUD_MS = 100;
	/** How long after the map last moved the game behind it holds still, in milliseconds. */
	const MAP_REST_MS = 250;
	/** How long the map stays open while it points out where new missions lead, in milliseconds. */
	const MAP_HOLD_MS = 1200;
	const HUD_WIDTH = 150;
	/** The least width of the view, in pixels, for each time the instruments' drawn size. */
	const HUD_ROOM = 480;
	/** From this width of the view on, what ships say shows in the corner, clear of the slots and hints. */
	const RADIO_CORNER = 1200;
	/** Kept clear for the slots on each side of the middle of the view, in pixels. */
	const SLOTS_ROOM = 222;
	/** What the Normal size in the options is, against the size the instruments are drawn at. */
	const HUD_NORMAL = 1.5;
	/** How well a part of the own ship has to work for its box not to mention it. */
	const PART_WORN = 0.85;
	const PART_FAILING = 0.4;
	/** What a ship is called whose strength is under so many times the pilot's own. */
	const STRENGTHS: [number, string, HudFact['mood']?][] = [
		[0.35, 'Much weaker'],
		[0.8, 'Weaker'],
		[1.25, 'Even'],
		[3, 'Stronger', 'warning'],
		[Infinity, 'Much stronger', 'bad']
	];
	/** How far outside a ship a click still counts, in pixels. */
	const SHIP_MARGIN = 10;
	/** How fast another ship has to be going, in hyperspace, to be seen leaving. Its top speed is far below. */
	const JUMP_OUT_SPEED = 2000;
	const JUMP_OUT_COLOR: LinearColor = [0.65, 0.82, 1];
	const jumpOuts = new JumpOuts();
	const jumpRipples = new JumpRipples();
	const dissonance = new Dissonance();
	const perils = new Perils(Math.random, () => eased().spacing);
	const nebulaWeather = new NebulaWeatherNow();
	const mist = new MistSight();
	const LANDING_SECONDS = 0.4;
	/** Slower for ships that nobody is playing, so that it shows where they went. */
	const TRADER_LANDING_SECONDS = 1.6;
	/** How far the pointer moves before a press becomes a drag, in pixels. */
	const DRAG_START = 4;
	/** Milliseconds the mouse is held down before the ship follows it, rather than it being a click. */
	const HOLD_MS = 250;
	/** Seconds out in a system before the ships a mission is about turn up. */
	const MISSION_SHIPS_WAIT = 4;
	/** Whoever a mission sets on the pilot: the chance they find them in each system, and how long it takes, in seconds. */
	/** In the Sandbox they always come, this many seconds after the mission is taken. */
	const SANDBOX_HUNTER_WAIT = 8;
	/** Seconds out in a system before whoever wants a kept ship back turns up. */
	const GRUDGE_WAIT = 12;
	const MISSION_HUNTER = { chance: 0.5, wait: [10, 35] };
	/** How long before a ship with a job calls, in seconds, and from how far off, in pixels. */
	const JOB_CALL_WAIT = 8;
	const JOB_CALL_REACH = 1600;
	/** How often the list of who's online is asked for while it's open. */
	const ONLINE_MS = 2000;
	/** Named pilots say hello from this near, some seconds after arriving, one at a time. */
	const GREETING = { reach: 900, wait: 5, gap: 12 };
	/** Milliseconds before the same named pilot says hello again. */
	const GREETING_AGAIN = 15 * 60_000;
	/** A ship's radius when it runs into things, as a share of its length. */
	const HULL = 0.36;
	/** Keeps the autopilot from aiming for a spot it can't quite reach. */
	const SHORT_OF_EDGE = 20;
	/** Rocks slower than this, in pixels per second, don't light up the shield. */
	const SHIELD_SPEED = 15;
	const EXPLORED_KEY = 'orbital-velocity:explored';
	const CHARTED_KEY = 'orbital-velocity:charted';
	/** How the pilot has each ship's hardpoints firing, by ship class. */
	const FIRE_MODES_KEY = 'orbital-velocity:fire-modes';
	/** Times a second the ship status window is brought up to date. */
	const STATUS_RATE = 4;

	interface Props {
		/** Part of a page rather than filling the window. */
		small: boolean;
		/** Who is signed in, with what's saved to their account. */
		account: {
			id: string;
			name: string;
			/** On the dev machine, someone playing signed out. */
			guest: boolean;
			options: unknown;
			pilot: PilotSave;
			player: boolean | null;
			/** The browser can keep copies of the pilot, and send them in. */
			copies: boolean;
		} | null;
		/** What their account's flags let them do in the game. */
		rights: OvRights;
		/** Back from a game, so it waits for the player even with auto-load on. */
		returned: boolean;
		/** An admin is playing as a new pilot, and nothing is kept, here or on the server. */
		trial: boolean;
		/** Starts over as a new pilot, for admins. */
		ontrial: () => void;
		/** In the Sandbox, whose server saves nothing and only runs in development. */
		sandbox: boolean;
		/** The Sandbox session it's in, which starts out empty, or null in the shared one. */
		session: string | null;
		onresize: () => void;
		/** The site's header above the game, which the player can hide, or null where it can't be. */
		header: { hidden: boolean; toggle: () => void } | null;
		/** Ends the game and goes back to the title screen. */
		onquit: (pilot: PilotSave) => void;
		/** Ends the game and goes to the Sandbox. */
		onsandbox: (pilot: PilotSave) => void;
	}

	let {
		small,
		account,
		rights,
		returned,
		trial,
		ontrial,
		sandbox,
		session,
		onresize,
		header,
		onquit,
		onsandbox
	}: Props = $props();

	const options = new PlayerOptions();
	/** Shown in the Sandbox's status box while Claude Code is working. */
	const activity = new DevActivity();
	$effect(() => {
		if (dev && sandbox) return activity.watch();
	});
	let accountId = $derived(account?.id);
	// Only for another player: the page's data also loads again when the view changes size.
	$effect.pre(() => {
		void accountId;
		// Without access, or as a guest, options stay in the browser.
		untrack(() => options.load(rights.play && !account?.guest && !session ? account : null));
	});

	let view: HTMLDivElement;
	let canvas: HTMLCanvasElement;
	/** Has the text and markers, which stay sharp whatever the view's resolution. */
	let overlay: HTMLCanvasElement;
	let stage: Stage;
	/** Why nothing can be drawn. */
	let trouble = $state('');
	let full = $state(false);
	/** Why the game can't start, as far as the browser or the server goes. */
	let blocked = $state('');
	/** The server has the pilot and can save them. */
	let ready = false;
	let status = $state<GameSocketStatus>('connecting');
	let statusReason = $state('');
	let players = $state<GamePlayer[]>([]);
	/** Every ship the server says is in the system. */
	let trafficIds = new Set<string>();
	let myId = $state(untrack(() => (sandbox ? 'pilot' : '')));
	/** Where the pilot left off. */
	const saved = untrack(() => account?.pilot ?? NEW_PILOT);
	const home = untrack(() => sandbox)
		? sandboxSystem()
		: (findSystem(saved.system) ?? STARTING_SYSTEM);
	const docked = home.objects.find(({ id }) => id === saved.landed) ?? null;
	let system = $state.raw<StarSystem>(home);
	/** How many ships are in this system, the own one included. */
	let pilots = $state(1);
	let mapOpen = $state(false);
	let mapMovedAt = -Infinity;
	/** The map is pointing something out, and the player can't close it or cover it yet. */
	let mapHeld = $state(false);
	/** The page opens on the menu, which hides the game until it's started. */
	let menuOpen = $state(true);
	let started = $state(false);
	/** A new pilot is being introduced to the game, and how far along that is. */
	let intro = $state(!saved.introduced && !!docked);
	let introStep = $state(0);
	let introReply = $state('');
	/** The systems to jump to, one after another. */
	let route = $state.raw<StarSystem[]>([]);
	let editTab = $state<'system' | 'objects' | 'add'>('system');
	/** Those on it that the pilot added as stops, which no jump goes past. */
	let stops = $state.raw<StarSystem[]>([]);
	/** How many systems the ship can go in its next jump, with the fuel it has. */
	let leap = $state(1);
	let explored = $state<string[]>([
		...new Set([STARTING_SYSTEM.id, isDissonant(home.id) ? STARTING_SYSTEM.id : home.id])
	]);
	/** Systems that an area map has filled in, whether or not the player has been there. */
	let charted = $state<string[]>([]);
	let inHyperspace = $state(false);
	let port = $state.raw<SystemObject | null>(docked);
	let ownShip = $state.raw(saved.ship);
	let craftName = $derived(wingOf(ownShip.shipClass).fighters ? 'Fighters' : 'Drones');
	let shipClass = $derived(ownShip.shipClass);
	let portView = $state<PortView>('port');
	const music = new FlightMusic();
	const barStation = $derived(
		port && portView === 'bar' ? BAR_LOOKS[barAt(port).id].station : null
	);
	$effect.pre(() => {
		const station = barStation;
		untrack(() => music.setBar(station));
	});
	const musicLevel = $derived(music.inBar ? 'music' : 'flightMusic');
	$effect(() => music.setVolume(options.current[musicLevel]));
	$effect.pre(() => {
		const { station } = options.current;
		untrack(() => music.recall(station));
	});
	onDestroy(() => music.dispose());

	function tuneRadio(station: number) {
		music.tune(station);
		options.change({ station: music.station.id }, false);
	}

	let portSpot = $state<PortSpot | null>(null);
	/** Credits, cargo, missions, standing and lifetime counts, as the server last said. */
	let holdings = $state.raw<PilotHoldings>({
		credits: saved.credits,
		cargo: saved.cargo,
		ages: saved.ages,
		fish: saved.fish,
		missions: saved.missions,
		standing: saved.standing,
		record: saved.record,
		day: saved.day,
		surveys: saved.surveys,
		artifacts: saved.artifacts,
		stamps: saved.stamps,
		goldStamps: saved.goldStamps,
		licenses: saved.licenses,
		dominated: saved.dominated,
		hangar: saved.hangar,
		quest: saved.quest,
		spares: saved.spares,
		storage: saved.storage,
		deals: saved.deals,
		languages: saved.languages,
		notes: saved.notes,
		talk: saved.talk,
		rounds: saved.rounds,
		puckWins: saved.puckWins,
		helmet: saved.helmet,
		helmets: saved.helmets,
		title: saved.title,
		cosmetics: saved.cosmetics,
		deeds: saved.deeds,
		runs: saved.runs,
		visited: saved.visited,
		dissonant: saved.dissonant,
		country: saved.country,
		crew: saved.crew,
		cards: saved.cards,
		mail: saved.mail,
		events: saved.events,
		sentence: saved.sentence,
		escorts: saved.escorts ?? [],
		grudge: saved.grudge
	});
	let fullness = $derived(fullnessOf({ ship: ownShip, ...holdings }));
	let holdSpace = $derived({
		used: spaceTaken({ ship: ownShip, ...holdings }),
		most: cargoSpaceOf({ ship: ownShip, ...holdings }),
		free: roomFor({ ship: ownShip, ...holdings }, null)
	});
	const holdNote = () => `${holdSpace.free.toLocaleString('en-US')} t`;
	let captainsLog = $state.raw(saved.log);
	/** Their sentence as the prison colony shows it. Going in and coming out wait until the view is black. */
	let locked = $state.raw(saved.sentence);
	let blackout = $state(false);
	/** Milliseconds it takes to go black, and to stay that way. */
	const BLACKOUT = { fade: 1400, hold: 900 };

	/** Goes black, moves the pilot, and clears again. */
	async function moveInTheDark() {
		const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
		blackout = true;
		await wait(isCalm() ? 0 : BLACKOUT.fade);
		panel = null;
		mapOpen = false;
		refused = '';
		portView = 'port';
		locked = holdings.sentence;
		await wait(BLACKOUT.hold);
		blackout = false;
		focusGame();
	}

	$effect(() => {
		const { sentence } = holdings;
		if (blackout) return;
		if (!sentence !== !locked) untrack(() => void moveInTheDark());
		else locked = sentence;
	});
	/** The event the pilot is being asked about, until they've answered it. */
	let eventOpen = $state<StoryEventId | null>(null);
	/** Why their last answer didn't go through. */
	let eventRefused = $state('');
	const counter = new CreditCounter(saved.credits);
	shareCredits(counter);
	onDestroy(() => counter.stop());
	/** Seconds since the server last sent the holdings, for the clocks of timed deliveries. */
	let sinceHeard = $state(0);
	let timed = $derived(holdings.missions.some(({ secondsLeft }) => secondsLeft));
	/** The pilot's missions, with their clocks as they are now. */
	let missionsNow = $derived(
		timed
			? holdings.missions.map((mission) =>
					mission.secondsLeft
						? { ...mission, secondsLeft: Math.max(0, mission.secondsLeft - sinceHeard) }
						: mission
				)
			: holdings.missions
	);
	$effect(() => {
		void holdings;
		sinceHeard = 0;
		if (!timed) return;
		const heard = performance.now();
		const timer = setInterval(
			() => (sinceHeard = Math.floor((performance.now() - heard) / 1000)),
			250
		);
		return () => clearInterval(timer);
	});
	/** The market and mission board where the ship is landed. */
	/** The last prices the pilot saw at each port, for the map. */
	let seenPrices = $state.raw<Record<string, SeenMarket>>({});
	let market = $state.raw<{
		port: string;
		prices: MarketPrice[] | null;
		offers: MissionOffer[];
		bar: MissionOffer[];
	} | null>(null);
	/** The server hasn't answered when it was asked for the market. */
	let marketSilent = $state(false);
	let marketOffline = $derived(
		status !== 'open' || marketSilent || (market?.port === port?.id && market?.prices === null)
	);
	/** Missions finished, or failed, on the latest landing. */
	let missionNews = $state.raw<MissionNews | null>(null);
	/** Why the last trade or mission didn't go through. */
	let refused = $state('');
	/** The ships that fly with the pilot, as the server last said, and what they've been told to do. */
	let escorts = $state.raw<SavedEscort[]>(saved.escorts ?? []);
	let flying = $derived([...flyingOf(escorts), ...missionEscorts(holdings.missions)]);
	/** Those, and the ships without engines that are here to be towed. */
	let roster = $derived([
		...flying,
		...missionTows(holdings.missions).filter(
			({ tow }) => tow && (tow.hooked || tow.system === system.id)
		)
	]);
	let hauled = $derived(roster.find(({ tow }) => tow?.hooked));
	let escortOrder = $state<EscortOrder>('engage');
	/** The pilots for hire in the bar where the ship is landed. */
	let hires = $state.raw<{ port: string; pilots: EscortOffer[] } | null>(null);
	/** The pilot's bout in the arena, and the seconds until its next wave, or 0 while one is out. */
	let bout = $state.raw<ArenaBout | null>(null);
	let waveIn = $state(0);
	let arenaScores = $state.raw<ArenaScore[] | null>(null);
	let arenaResult = $state.raw<ArenaResult | null>(null);
	/** The card game in the bar, or how the last one ended until the pilot has seen it. */
	let cardTable = $state.raw<CardTable | null>(null);
	/** Who said they'd meet the pilot in a bar for a game. */
	let cardInvites = $state.raw<CardInvite[]>([]);
	let puckMatch = $state.raw<import('$lib/orbitalVelocity/puckRally').PuckGame | null>(null);
	let puckInvite = $state.raw<import('$lib/types/ovPuck').PuckInvite | null>(null);
	let puckNote = $state('');
	/** Challenges to a card game between the pilot and other players in the bar. */
	let cardAsks = $state.raw<CardAsk[]>([]);
	/** How far the turn is in a card game with another player. */
	let cardDuel = $state.raw<DuelClock | null>(null);
	let inArena = $derived(system === ARENA_SYSTEM);
	/** What waits in port during a bout. */
	let waiting: {
		ship: SavedShip;
		system: StarSystem;
		port: SystemObject;
		route: StarSystem[];
		hires: typeof hires;
	} | null = null;
	let nextWave = 0;
	let waveOut = false;
	let leavingArena = false;
	/** False when there's no connection to send it on. */
	let sendToServer: (message: OrbitalVelocityClientMessage) => boolean = () => false;
	let panel = $state<
		| 'controls'
		| 'how-to-play'
		| 'options'
		| 'music'
		| 'changes'
		| 'server'
		| 'issues'
		| 'users'
		| 'codex'
		| 'ship-catalog'
		| 'special-ships'
		| 'ship-classes'
		| 'objects'
		| 'outfitting'
		| 'helmets'
		| 'ship'
		| 'system'
		| 'hail'
		| 'merchant'
		| 'report'
		| 'beacon'
		| 'status'
		| 'online'
		| 'sandbox'
		| 'outfitter'
		| 'shipyard'
		| null
	>(null);
	/** The address of each way the ship catalog can show the ships. */
	const SHIP_SCREENS = {
		regular: 'ship-catalog',
		special: 'special-ships',
		careers: 'ship-classes'
	} as const satisfies Record<ShipView, Screen>;
	/** Which ships the ship catalog shows, and how they're grouped, or null while it's closed. */
	const shipView = $derived(
		(Object.keys(SHIP_SCREENS) as ShipView[]).find((view) => SHIP_SCREENS[view] === panel) ?? null
	);
	/** Screens that fill the view, and what the loading screen says while they load. */
	const COVERS: Partial<Record<Screen, string>> = {
		'ship-catalog': 'Loading the ship catalog',
		'special-ships': 'Loading the ship catalog',
		'ship-classes': 'Loading the ship catalog',
		objects: 'Loading the space objects',
		outfitting: 'Loading the outfitting',
		codex: 'Loading the Codex'
	};
	/** Screens in a window with the title screen around it. Any other is loaded in the dark when the page opens on it. */
	const OVER_TITLE: Screen[] = [
		'options',
		'controls',
		'how-to-play',
		'helmets',
		'changes',
		'issues',
		'users'
	];
	/** The tab the status window is on. */
	let statusTab = $state<StatusTab>('ship');
	/** The ship that last answered a hail. */
	let hail = $state.raw<Hail | null>(null);
	let spaceMenu = $state.raw<{
		x: number;
		y: number;
		title: string;
		known?: Known;
		items: SpaceMenuItem[];
		more?: SpaceMenuSection[];
	} | null>(null);
	/** Whether the list of everything to target is open. */
	let targetsOpen = $state(false);
	/** Whether the map of the system the pilot is in is open. */
	let localMapOpen = $state(false);
	let radial = $state.raw<{
		items: RadialItem[];
		held: boolean;
	} | null>(null);
	$effect(() => {
		if (mayOpenRadial()) return;
		if (!mayOpenPortRadial()) radial = null;
		casting = false;
		targetsOpen = false;
		localMapOpen = false;
	});
	/** Landing and taking off change what the ring offers. */
	$effect(() => {
		void port;
		radial = null;
	});
	/** Whether the next click says where to cast the fishing line. */
	let casting = $state(false);
	let target = $state.raw<SystemObject | null>(null);
	/** The ID of a targeted ship. Either this or `target` is null. */
	let targetShip: string | null = null;
	/** The crate that's targeted, while neither a ship nor an object is. */
	let targetCrate: Crate | null = null;
	/** The crate the tractor beams are on, which the salvage gear picks by itself. */
	let hauledCrate: Crate | null = null;
	/** The ID of a targeted wreck, while nothing else is targeted. */
	let targetHulk: string | null = null;
	/** Counts changes to the system's objects, to redraw the editor and the port card. */
	let edits = $state(0);
	let ships: ShipRenderer;
	let effects: Effects;
	let wrecks: Wrecks;
	let hulks: Hulks;
	/** Whether the ship has a tool that finds wrecks and takes them apart. */
	let salvages = $derived(weaponsOn(ownShip).some(({ weapon }) => weapon.salvage));
	/** On a mining ship, or with only salvage tools and no guns, Space turns those on and off instead. */
	let gearShip = $derived(
		isMiningShip(ownShip.shipClass) ||
			(salvages &&
				weaponsOn(ownShip).every(
					({ weapon }) => weapon.salvage || weapon.tractor || weapon.secondary || weapon.auto
				))
	);
	let minesAside = $derived(minesBesideGuns(ownShip));
	let gearMines = $derived(
		!salvages || weaponsOn(ownShip).some(({ weapon }) => weapon.shot === 'mining')
	);
	/** Seconds a derelict own ship drifts without being hit before its power comes back. */
	const DERELICT_FOR = 30;
	/** Seconds that nobody goes for a ship that has just come back, unless it fires first. */
	const LEFT_ALONE = 20;
	/** The own ship breaking up, and its escape pod, until the pilot respawns. */
	let death: OwnDeath | null = null;
	/** What losing the ship took from the pilot. */
	let lossCost: LossCost = { fee: 0, tons: 0 };
	/** What the window about it says, once that's open, with the port the ship comes back at. */
	let deathReport = $state.raw<
		| (DeathReport & {
				pod: boolean;
				internals: number;
				place: ReturnPlace | null;
				/** Where they could go instead, while they're asked about a port that's hostile. */
				friendly: FriendlyPlace | null;
				/** They were asked, and picked the friendly one. */
				rerouted?: boolean;
				cost: LossCost;
		  })
		| null
	>(null);
	/** Respawn has been pressed, and the system the pilot comes back in is still loading. */
	let returning = $state(false);
	/** The last port landed at, or null in the Sandbox until there's been one. */
	let lastPort = untrack(() => sandbox) ? null : saved.lastPort;
	/** The pilot came back at a port in another system, which the server is told until they land or jump. */
	let cameBack = false;
	const damageLog = new DamageLog();
	/** The Sandbox destroys the ship as if it had an escape pod. */
	let podLent = false;
	/** Whether the hull giving out has been dealt with. */
	let wasDerelict = false;
	/** When the own ship was last hit while derelict, and how fast it tumbles. */
	let derelictHit = 0;
	/** When the pilot last respawned this visit, and the port they came back at. */
	let lastRespawn: { at: number; port: string | null } | null = null;
	/** When others can go for the own ship again after it came back. */
	let leftAloneUntil = 0;
	const flares = new ImpactFlares();
	/** What hits have left the ship with, as of the last frame, to say so when something new sets in. */
	let ailed = new Set<AilmentKind>();
	/** Whose tractor beam has hold of the own ship. */
	const grip = new Grip();
	let heldBy = $state.raw<string | null>(null);
	/** Everything affecting the ship just now, for the icons beside the instruments. */
	const active = new ActiveEffects();
	let effectsNow = $state.raw<EffectNow[]>([]);
	/** How much starlight reaches the ship, and when the next gust of an ion storm hits it. */
	let sunshine = 0;
	let nextGust: number | null = null;
	/** Radians the pilot's shots stray by when their aim is scrambled all the way. */
	const SCRAMBLED_AIM = 0.25;
	let tumble = 0;
	/** How close a derelict's hull has to be to board it, in pixels, and how fast it can be moving against the own ship. */
	const BOARDING_REACH = 60;
	const BOARDING_SPEED = 100;
	/** Where the own ship was beside the one it boarded, in pixels from that one's middle. */
	let berth = { x: 0, y: 0 };
	/** The ship that the own tractor beam is pulling in. */
	let pulling: string | null = null;
	const NO_POWER = 'The ship has no power';
	const DOWN_LABELS = { derelict: 'No power', wrecked: 'Breaking up' };
	/** What's wrong with the own ship while it's out of action. */
	const ownDown = () =>
		death?.pod
			? 'In the escape pod'
			: death?.gone
				? 'Destroyed'
				: condition.breaking
					? DOWN_LABELS.wrecked
					: condition.derelict
						? DOWN_LABELS.derelict
						: undefined;
	/** How much of the own ship shows, shrinking to 0 as it lands. */
	let shipScale = docked ? 0 : 1;
	/** Draws the own engines as if they were on, without moving the ship. */
	let showBurning = false;
	/** Whose markings the own ship is shown with while tuning it. */
	let triedFaction = $state<FactionId | null>(null);
	let jump: Jump | null = null;
	let autopilot: Autopilot | null = null;
	let onward = false;
	let clearing: Autopilot | null = null;
	/** The autopilot that's holding at a port until it comes back into view. */
	let holding: Autopilot | null = null;
	/** The ship that the own one flies along with. */
	let follow: Follow | null = null;
	const shots = new Shots();
	/** Made with the stage. */
	let probes: Probes | null = null;
	const fishing = new Fishing();
	/** How close to the bobber a click has to be, in pixels on screen. */
	const BOBBER_REACH = 28;
	const beacons = new BeaconField();
	const signals = new SignalTracker();
	const flags = new Flags();
	/** How close to a message beacon a click has to be, in pixels on screen. */
	const BEACON_REACH = 24;
	/** The beacon that's open, or null for a new one at a place. */
	let beaconOpen = $state.raw<{ beacon: Beacon | null; x: number; y: number } | null>(null);
	let pingRings: PingRings | null = null;
	let gravityGrid: GravityGrid | null = null;
	let edgeGrid: EdgeGrid | null = null;
	let whales: WhaleRenderer | null = null;
	/** The whale that's in the system, one that was called up in the Sandbox, and where it is now. */
	let whale: WhaleVisit | null = null;
	let calledWhale: WhaleVisit | null = null;
	let whaleNow: WhalePose | null = null;
	let anomalies: AnomalyRenderer | null = null;
	let perilLooks: PerilLooks | null = null;
	let gasClouds: GasCloudRenderer | null = null;
	let gasField: GasField | null = null;
	/** The anomaly going on here, when it started, how far along it is, and where its pilot has been since, for an echo. */
	let anomaly: Anomaly | null = null;
	let anomalySince = 0;
	let anomalyAge = 0;
	let wake: { at: number; ship: ShipState }[] = [];
	const combat = new NpcCombat();
	const otherShots = new OtherShots();
	/** Whether Space opens the command grid on the ship being flown, rather than firing. */
	let commander = $derived(commandKitOf(shipClass));
	const commandGrid = new CommandGrid({
		combat,
		shots,
		nameOf,
		reply,
		sendEscorts(id) {
			const ship = shown.find(([other]) => other === id)?.[1];
			if (!ship || !combat.sendAfter(id, ship, factions.get(id))) return false;
			escortOrder = 'engage';
			return true;
		},
		guardSpot(spot) {
			if (!combat.guardSpot(spot)) return false;
			escortOrder = 'engage';
			return true;
		},
		deployCraft,
		infoOf: gridInfo,
		systemReach: () => systemRadius(system)
	});
	const commandGridView = new CommandGridView();
	/** The other players who can't be fought just now, as while docked. */
	const outOfFights = new Set<string>();
	const hunted = untrack(() => new Hunted(rights.admin));
	const hector = new HectorVisits(!untrack(() => sandbox));
	const helpers = new Helpers();
	/** How long the ship has been out in this system, which mission ships and job calls go by. */
	let visitTime = 0;
	/** The mission ships and hunters that have turned up on this visit, by quest. */
	const questsHere = new Set<string>();
	/** When each mission's hunter turns up on this visit, in seconds. Infinity is not at all. */
	const hunterPlans = new Map<string, number>();
	let jobCalled = false;
	/** When each named pilot last said hello, and the time into the visit when the next one may. */
	const greeted = new Map<string, number>();
	let nextGreeting = GREETING.wait;
	const arrivals = new Arrivals();
	/** The hardpoints of the ship's secondaries, which 1 to 4 fire in this order. */
	let secondaries = $derived(
		hardpointsOf(ownShip.shipClass).flatMap(({ mount }, index) =>
			mount === 'secondary' ? [index] : []
		)
	);
	let kit = $derived(kitOf(ownShip.shipClass));
	const abilities = new FighterAbilities();
	/** Until a bomb's key counts as held, which lays a mine instead. */
	let bombHeld: ReturnType<typeof setTimeout> | null = null;
	/** Which of them have their key down, and which were pressed since the last frame. */
	const slotsHeld: boolean[] = [];
	const slotsTapped: boolean[] = [];
	/** The key after the secondaries, for the ship's fighters or drones, and how long it's held to dock them, in ms. */
	const CRAFT_SLOT = 4;
	const HOLD_TO_DOCK = 600;
	/** Pixels a controller's stick turns the wheel by in a second. */
	const PAD_ZOOM = 900;
	let craftHeld: ReturnType<typeof setTimeout> | null = null;
	/** What the internals count as for the text on those tiles while the ship has no power. */
	const DEAD_TEXT = 0.5;
	/** How the secondaries and the ship's craft are doing, for their tiles. */
	let slotsNow = $state.raw<(SlotNow | null)[]>([]);
	let craftNow = $state.raw<CraftNow | null>(null);
	let slotsHeight = $state(0);
	let slotsDead = $state(false);
	/** Rounds on the own hardpoints, bought in port, and the charge its energy weapons fire on. */
	const condition = new Condition(saved.ship);
	const loadMagazine = (ship: SavedShip, rounds: SavedShip['rounds']) =>
		new Magazine(
			weaponsOn(ship),
			SHIPS[ship.shipClass].stats.length,
			rounds,
			true,
			condition.rest === undefined ? null : condition
		);
	let magazine = loadMagazine(saved.ship, saved.ship.rounds);
	/** Rounds fired from each hardpoint that the server hasn't been told about yet. */
	let spentRounds: number[] = [];
	/** How each of the own ship's hardpoints fires, kept in this browser for each ship class. */
	let fireModes = $state.raw<FireMode[]>([]);
	$effect(() => {
		const id = shipClass;
		untrack(() => (fireModes = savedFireModes()[id] ?? []));
	});
	let slotsShown = $derived(
		!port &&
			!inHyperspace &&
			!menuOpen &&
			(gearShip || minesAside || !!kit || !!commander || secondaries.length > 0 || !!wingOf(shipClass).most)
	);
	$effect(() => {
		if (!slotsShown) return;
		const take = () => {
			slotsNow = kit
				? abilities.tiles(cloak.on, condition.shield, (outfit) =>
						shots.readyOf(ownShip.mounts.indexOf(outfit), WEAPONS[OUTFITS[outfit].weapon!])
					)
				: commander
					? commandGrid.tiles()
					: secondaries.map(slotNow);
			craftNow = commander ? null : combat.craftNow();
			slotsDead = condition.derelict;
		};
		take();
		const timer = setInterval(take, 100);
		return () => clearInterval(timer);
	});
	$effect(() => {
		if (port || inHyperspace || menuOpen) {
			effectsNow = [];
			return;
		}
		const take = () => {
			const at = time.now();
			const next = active.now({
				shipClass: ownShip.shipClass,
				ship: condition,
				hardened: hardened.bonus,
				sunshine: effectsOf(ownShip).fuelRegen ? sunshine : 0,
				truces: [...truces].flatMap(([faction, until]) =>
					until > at ? [[faction, (until - at) / 1000]] : []
				)
			});
			if (next.length || effectsNow.length) effectsNow = next;
		};
		const timer = setInterval(take, 100);
		return () => clearInterval(timer);
	});
	/** Whether the Sandbox's window was switched off. It's open whenever nothing else is until then. */
	let sandboxOff = $state(false);
	$effect(() => {
		if (!sandbox) return;
		if (port) {
			if (untrack(() => panel) === 'sandbox') panel = null;
		} else if (!panel && !sandboxOff && loading === null && !menuOpen) panel = 'sandbox';
	});
	/** What's in the ship's tanks while it's in port, where fuel is for sale. */
	let tank = $state(0);
	$effect(() => {
		if (!port) return;
		const take = () => (tank = Math.round(condition.fuel));
		take();
		const timer = setInterval(take, 250);
		return () => clearInterval(timer);
	});
	let frameStats = $state.raw<FrameStats | null>(null);
	let sessionLog: SessionLog | null = null;
	let fps = $state(0);
	let connection = $state.raw<ConnectionReport | null>(null);
	let latency = $derived(connection && Math.min(999, Math.round(connection.latency)));
	/** What's going on in the Sandbox, for its window while it's open. */
	let sandboxCounts = $state.raw<SandboxCounts | null>(null);
	$effect(() => {
		if (panel !== 'sandbox') return;
		const take = () => {
			if (!frameStats) return;
			const census = combat.census();
			sandboxCounts = {
				...census,
				...frameStats.summary,
				shots: census.shots + shots.inFlight,
				particles: effects.count,
				latency: untrack(() => latency),
				ship: {
					shield: condition.shield / (toughnessOf(ownShip).shield || 1),
					hull: condition.health / (condition.hull || 1),
					fuel: condition.fuel / (fuelCapacityOf(ownShip) || 1),
					heat: heatShare(condition.heat)
				}
			};
		};
		take();
		const timer = setInterval(take, 500);
		return () => clearInterval(timer);
	});
	$effect(() => {
		if (started && status === 'open') sendToServer({ type: 'spot', spot: port && portSpot });
	});
	/** Everyone playing, for the list of pilots, the Pilot page, the map and ports while any of them is open. */
	let online = $state.raw<OnlinePilot[] | null>(null);
	/** What the server last said about the elite ships, for the map. */
	let elitesAway = $state.raw<ElitesAway>({});
	/** The same on the title screen, which asks without a connection to the game. */
	let titleOnline = $state.raw<OnlinePilot[] | null>(null);
	let asksWho = $derived(
		panel === 'online' ||
			(panel === 'status' && statusTab === 'pilot') ||
			mapOpen ||
			!!port
	);
	$effect(() => {
		if (!started || !asksWho || status !== 'open') return;
		online = null;
		const askWho = () => sendToServer({ type: 'who' });
		askWho();
		const timer = setInterval(askWho, ONLINE_MS);
		return () => clearInterval(timer);
	});
	/** How the own ship is doing, for the status window while it's open. */
	let shipNow = $state.raw<ShipNow | null>(null);
	$effect(() => {
		if (panel !== 'status') return;
		const take = () =>
			(shipNow = {
				shield: condition.shield,
				health: condition.health,
				parts: { ...condition.parts },
				fuel: condition.fuel,
				stalled: condition.stalled,
				derelict: condition.derelict,
				breaking: condition.breaking,
				speed: Math.hypot(me.vx, me.vy),
				power: magazine.capacity ? magazine.charge : null,
				heat: heatShare(condition.heat),
				overheated: condition.heat.over,
				rounds: hardpointsOf(ownShip.shipClass).map((_, index) => magazine.roundsOf(index)),
				escorts: combat.escortsNow()
			});
		take();
		const timer = setInterval(take, 1000 / STATUS_RATE);
		return () => clearInterval(timer);
	});
	const defenses = new DefenseTurrets();
	/** Whether the afterburner is lit, and whether its key was already down last frame. */
	let boosting = false;
	let boostHeld = false;
	/** What the own ship's damaged internals knock out, now and then. */
	const malfunctions = new Malfunctions();
	const fade = new Fade();
	const cloak = new Cloak();
	const npcCloaks = new NpcCloaks();
	const outOfTouch = new OutOfTouch();
	/** When the server last said anything about the game, by `performance.now()`. */
	let heardAt = 0;
	/** Whether the own ship has something that shows cloaked ships, as of this frame. */
	let cloakScanner = false;
	const pings = new Pings();
	/** Seconds until the own ship can ping again. */
	let pingRest = 0;
	/** The cloaked ships a ping showed, and the rocks it found ore in, by their phase. */
	const pingShown = new Found<string>();
	const pingLodes = new Found<number>();
	let lodes: Asteroid[] = [];
	/** Seconds that a ping shows the cloaked own ship to everyone for. */
	let spotted = 0;
	/** How much of the cloaked own ship shows to its pilot meanwhile. */
	const SPOTTED_GHOST = 0.7;
	/** The ships that lost the own ship when it cloaked, and are looking for it. */
	const searching = new Set<string>();
	/** Seconds until they give up. */
	let searchLeft = 0;
	/** How close ships of a faction leave the pinging to one of them, in pixels. */
	const SHARES_PING = 1500;
	const crates = new Crates();
	/** Tons the server has been asked to take aboard and hasn't answered for yet. */
	let scooping = 0;
	let scoopedAt = 0;
	/** Tons of gas taken in that don't make a whole one yet, and what went into the hold since the pilot was last told. */
	let gasTaken = 0;
	let gasHaul: { tons: number; at: number; good?: GoodId } = { tons: 0, at: 0 };
	let hauledAt = 0;
	/** Ships breaking up that another pilot destroyed, and the other pilots whose own ship is breaking up or gone. */
	const lostElsewhere = new Set<string>();
	const fallen = new Map<string, 'breaking' | 'gone'>();
	let fullSaidAt = 0;
	/** When the lightning rod last put something in the hold. */
	let chargedAt = -Infinity;
	/** The least time between picking up two crates, in ms. */
	const SCOOP_GAP_MS = 250;
	const GAS_GAP_MS = 800;
	/** How long after the last of it the pilot is told how much gas they got. */
	const GAS_TOLD_MS = 2500;
	/** How far off other ships still clear gas, in pixels. */
	const GAS_SIGHT = 4000;
	/** The least time between two reports of where a tractor beam has a crate, in ms. */
	const HAUL_GAP_MS = 400;
	/** How far off the next crate can be to be targeted once one is aboard, in pixels. */
	const NEXT_CRATE = 900;
	const scans = new PatrolScans();
	const inspections = new Inspections();
	const INSPECTORS = ['By the Book', 'Second Look', 'Steady Hand', 'Early Shift'];
	const targetScan = new TargetScan();
	const hardened = new BattleHardened();
	/** Ships that have paid the pilot to forget what's in their hold. */
	const bribedBy = new Set<string>();
	/** Contraband found on ships here, by ship. */
	const smugglers = new Map<string, NonNullable<ReturnType<typeof contrabandFound>>>();
	let lastPatrol: string | undefined;
	const LAWFUL = (Object.keys(FACTIONS) as FactionId[]).filter((id) => id !== 'pirates');
	/** The ports that took money to let the pilot land, and the day they did. */
	const cleared = new Map<string, number>();
	/** The port that last said the pilot can land, and what it warned them about. */
	let clearance: { port: string; warnings: string } | null = null;
	/** When ships of a faction that was paid off may come for the pilot again. */
	const truces = new Map<FactionId, number>();
	const TRUCE_MS = 90_000;
	/** The share of the hull a ship's crew patches up when asked. */
	const PATCHED = 0.4;
	/** What's been taken off each boarded ship, and the ships made to hand their cargo over, this visit. */
	const plundered = new Set<string>();
	/** Who has given the pilot a lesson, and who has heard them try their own language. */
	const taughtBy = new Set<string>();
	/** Who has been through the pilot's notes. */
	const translatedBy = new Set<string>();
	const spokenTo = new Set<string>();
	const robbed = new Set<string>();
	/** The port the pilot is fighting for tribute: the wave they're on, and when the next comes out. */
	let siege: { port: SystemObject; wave: number; waves: number; at: number | null } | null = null;
	let sieges = 0;
	/** How far out from a port its defenders arrive. */
	const DEFENDERS_OUT = 320;
	/**
	 * A faction's ships coming for the pilot: seconds in its system before a faction that's hunting
	 * them sends a squad, the chance that destroying one of its ships at home brings more and how
	 * many seconds they take, and the most squads out at once.
	 */
	const PURSUIT = { wait: 14, reinforced: 0.4, arrives: [8, 16], most: 2 };
	let pursuit: { faction: FactionId; at: number } | null = null;
	let pursued = false;
	/** The last throw of the dice in a bar. */
	let dice = $state.raw<Extract<OvOutcome, { type: 'gambled' }> | null>(null);
	/** The next change of ship isn't a purchase, which the server allows testers. */
	let gratis = false;
	condition.parts.internals = saved.internals;
	const wires = new Wireframes();
	const helmetPictures = new HelmetPictures();
	/** Whether the server has been told what the ship is fitted with. */
	let fitSent = true;
	/** The last change of ships at a yard that the server told of, which updates say they know of. */
	let shipSwap = 0;
	/** Jumps as soon as the next system has loaded. */
	/** Pixels from a targeted gateway where its other side starts loading. */
	const GATE_PRELOAD = 1200;
	/** The gateway that the ship goes into once the system behind it has loaded. */
	let gateAhead: SystemObject | null = null;
	/** Where it comes out, which the pilot picks at a hypergate. */
	let gateExit: Gateway | null = null;
	let scene: SystemScene;
	/** The system the course is set for, loading while the player flies, or else the one they came from. */
	let spare: { system: StarSystem; scene: SystemScene } | null = null;
	/** How much of the first system has been generated, 0 to 1, or null once the game is ready. */
	let loading = $state<number | null>(0);
	let unload = $state.raw<(() => void) | null>(null);
	const emptied = untrack(() => (browser && session ? emptySession() : null));
	/** Goes into the game as soon as it has loaded. */
	let startWhenReady = $state(false);
	/** The game should be loaded, which waits until the loading screen hides the view. */
	let loadWanted = $state(false);
	let loadHidden = $derived(!trouble && (startWhenReady || (loadWanted && loading !== null)));
	let cover = $state.raw<Cover | null>(null);
	$effect(() => {
		if (!loadHidden) return;
		const mine = untrack(() =>
			loadingScreen.cover(
				sandbox
					? 'Loading the Sandbox'
					: panel === 'codex' && !startWhenReady
						? COVERS.codex!
						: `Loading the ${system.name} system`
			)
		);
		cover = mine;
		let gone = false;
		void Promise.all([mine.black, emptied]).then(() => {
			if (gone) return;
			const why = startWhenReady && !sandbox && browserTrouble();
			if (why) {
				loadWanted = false;
				refuseStart(why);
			} else if (loadWanted) unload ??= load();
		});
		return () => {
			gone = true;
			mine.lift();
		};
	});
	$effect(() => {
		if (loading !== null) cover?.report(loading * 0.95);
		else if (startWhenReady) cover?.report(0.97, 'Checking the server…');
	});
	/** How long the server has to answer before the game doesn't start, in ms. */
	const SERVER_WAIT_MS = 15_000;
	let serverWait: ReturnType<typeof setTimeout> | undefined;
	let reconnect = () => {};
	/** How long the connection can be gone before the pilot hears about it, in ms. */
	const CUT_OFF_MS = 4000;
	let cutOff = $state(false);
	$effect(() => {
		cutOff = false;
		if (sandbox || !started || status === 'open') return;
		const timer = setTimeout(() => (cutOff = true), status === 'closed' ? 0 : CUT_OFF_MS);
		return () => clearTimeout(timer);
	});
	/** The least time between two times the game reconnects by itself because the server lost track of the ship, in ms. */
	const ASTRAY_MS = 60_000;
	let foundAt = -Infinity;
	/** The server lost track of the ship again, so soon that reconnecting is up to the pilot. */
	let astray = $state(false);
	function findShip() {
		const now = performance.now();
		astray = now - foundAt < ASTRAY_MS;
		if (astray) return;
		foundAt = now;
		reconnect();
	}
	let saving = $state<SavingState>('works');
	/** The site has a newer version of the game than this page, and the pilot hasn't put it off. */
	let outdated = $state(false);
	/** How much of the bottom of the view the buttons take up. */
	let barHeight = $state(0);
	/** Pixels from the right of the view to the left edge of the radar and what's under it. */
	let hudRight = $state(0);
	/** Where each instrument is, in pixels of the view. */
	let hudBoxes = $state.raw<HudBox[]>([]);
	/** The pilot count beside the pilot's name, and what its tooltip says. */
	let pilotCount = $derived.by((): NonNullable<HudStatus['pilots']> & { about: string } => {
		if (status === 'connecting')
			return { text: 'Connecting…', state: 'connecting', about: 'Connecting…' };
		if (status !== 'open')
			return { text: 'Offline', state: 'offline', about: `Offline: ${statusReason}` };
		const text = `${pilots} ${pilots === 1 ? 'pilot' : 'pilots'}`;
		return {
			text,
			state: 'online',
			about: padWords(
				`${text} in the ${system.name} system. Everyone online and where they are (U)`
			)
		};
	});
	const RANGE_TITLES = {
		auto: {
			title: 'Radar range: by speed',
			text: 'It looks farther the faster you fly. Click for close range.'
		},
		close: {
			title: 'Radar range: close',
			text: 'It only shows what’s near you, with more room for it. Click for wide range.'
		},
		wide: {
			title: 'Radar range: wide',
			text: 'It always looks as far as it can. Click to have it go by your speed.'
		}
	};
	/** Longer explanations, for instruments that are only an icon. */
	let hudTips = $derived.by((): Partial<Record<HudPart, { title: string; text: string }>> => {
		if (inHyperspace || intro || port) return {};
		return {
			range: RANGE_TITLES[options.current.radarRange],
			ping: {
				title: padWords('Radar ping (R)'),
				text: `Sends out a wave that finds cloaked ships and hidden signals. Everyone nearby sees it. It’s ready again after ${Math.round(pingWait())} seconds, when the ring is full.`
			}
		};
	});
	/** What clicking each instrument does. */
	let hudTitles = $derived.by((): Partial<Record<HudPart, string>> => {
		if (inHyperspace || intro) return {};
		return {
			bars: padWords('How your ship is doing (C)'),
			music: `Radio · ${music.track.title} by ${music.track.artist}${padWords(' (Shift+M)')}`,
			performance: options.current.metrics
				? 'Hide the performance numbers'
				: 'Show the performance numbers',
			pilot: 'Your pilot',
			pilots: pilotCount.about,
			own: padWords('How your ship is doing (C), or right-click to flip it'),
			...(sandbox
				? {}
				: {
						system: 'Look this system up in the Codex',
						course: padWords('Open the map (M), or right-click to jump')
					}),
			...(port
				? {}
				: {
						radar: 'Open a map of this system',
						target: padWords('Pick a target (K), or right-click for what you can do with it')
					})
		};
	});
	/** How wide the row of buttons beside the instruments is. */
	let buttonsWidth = $state(0);
	/** Where the buttons for a hail go, while a ship is waiting for an answer. */
	let answerAt = $state.raw<Radio['answer']>(null);
	/** In the small view the buttons are under the game instead of on top of it. */
	let boxed = $derived(small && !full);
	/** How much of the bottom of the view the buttons and the secondaries take up. */
	const floorOf = () => (boxed ? 8 : barHeight) + (slotsShown ? slotsHeight : 0);
	const events = new EventLog();
	const jumpGauge = new JumpGauge();
	const radio = new Radio();
	const prisonWatch = new PrisonWatch();

	const keys = {
		left: false,
		right: false,
		thrust: false,
		reverse: false,
		fire: false,
		boost: false
	};
	/** Where a controller's left stick points, which is where the ship turns to. */
	let stick: Stick | null = null;
	/** Whether the ship flies where `stick` points too, once it's nearly facing there. */
	let stickGoes = false;
	const STICK_GO_WITHIN = Math.PI / 4;
	const others = new ShipPlayback();
	/** Other ships that have been seen going into hyperspace, so each flashes once. */
	const jumpedOut = new Set<string>();
	/** The other ships in space around the player, as they were last drawn. */
	let shown: [string, ShipState][] = [];
	/** Ships that nobody is playing, by ID. */
	let traders = new Map<string, Omit<ShipInfo, 'faction'>>();
	/** What other players in the system call their ships, by the player's ID. */
	let shipNames = new Map<string, string>();
	/** The titles that other players in the system go by, by their ID. */
	let titles = new Map<string, DeedId>();
	let factions = new Map<string, FactionId>();
	/** Marking colors that ships' liveries set, by ID. */
	const markings = new Map<string, LinearColor>();
	combat.who = (id) => {
		const trader = traders.get(id);
		return trader && { ...trader, faction: factions.get(id) };
	};
	combat.isTraffic = (id) => trafficIds.has(id);
	combat.shunned = (faction) => faction === 'pirates' || isHostileTo(holdings.standing, faction);
	/** How much of each other ship shows, shrinking to 0 as it docks. */
	const docking = new Map<string, number>();
	const sizeOf = (id: string) => (docking.get(id) ?? 1) * combat.scaleOf(id);
	moveObjects(home.objects, Date.now());
	const start = docked ??
		home.objects.find((object) => 'landable' in object && object.landable) ??
		home.objects[0] ?? { x: 0, y: 0, radius: 0 };
	const startDistance = docked ? 0 : start.radius + 200;
	const spawnAngle = Math.random() * Math.PI * 2;
	const me: ShipState = {
		shipClass: saved.ship.shipClass,
		x: start.x + Math.cos(spawnAngle) * startDistance,
		y: start.y + Math.sin(spawnAngle) * startDistance,
		vx: 0,
		vy: 0,
		angle: spawnAngle + Math.PI / 2,
		thrust: false,
		boost: false,
		retro: false,
		landed: docked?.id ?? null,
		jumping: false
	};

	/** What each key that's down was pressed for, by its place, as Shift can change what it's called. */
	const heldFor = new Map<string, KeyAction>();

	type ViewSize = 'small' | 'screen' | 'full';
	let viewSize = $derived<ViewSize>(full ? 'full' : small ? 'small' : 'screen');
	const VIEW_SIZES: [ViewSize, string][] = [
		['small', 'Small'],
		['screen', 'Screen'],
		['full', 'Full']
	];

	async function setView(size: ViewSize) {
		if ((size === 'full') !== full) await toggleFull();
		if (size !== 'full' && (size === 'small') !== small) onresize();
	}

	/** Fills the screen, or just the browser window where a page can't go full screen (iPhones). */
	async function toggleFull() {
		if (document.fullscreenElement) await document.exitFullscreen();
		else if (view.popover) {
			view.hidePopover();
			view.popover = null;
			full = false;
		} else {
			try {
				await view.requestFullscreen();
				// Where a browser allows it, Esc opens the menu and holding it leaves full screen.
				const { keyboard } = navigator as { keyboard?: { lock?(keys: string[]): Promise<void> } };
				keyboard?.lock?.(['Escape']).catch(() => {});
			} catch {
				view.popover = 'manual';
				view.showPopover();
				full = true;
			}
		}
		focusGame();
	}

	function aimAt(object: SystemObject | null) {
		target = object;
		targetShip = null;
	}

	function aimAtShip(id: string) {
		target = null;
		targetShip = id;
	}

	function clearTarget() {
		target = targetShip = targetCrate = targetHulk = null;
	}

	function aimAtCrate(crate: Crate) {
		target = targetShip = targetHulk = null;
		targetCrate = crate;
	}

	function aimAtHulk(id: string) {
		target = targetShip = targetCrate = null;
		targetHulk = id;
	}

	/** The wreck the salvage tools are on, which needn't be the targeted one. */
	let workedHulk: string | null = null;
	let gearOn = $state(false);
	let gearPressed = false;
	let gearHeld = false;

	function toggleGear() {
		if (port || jump) return;
		if (condition.derelict) return reply(NO_POWER);
		gearOn = !gearOn;
		if (gearOn && cloak.on)
			dropCloak(gearMines ? 'Mining gives you away' : 'The salvage gear gives you away');
		if (gearMines) reply(gearOn ? 'Mining mode on' : 'Mining mode off');
		else reply(gearOn ? 'Salvage gear on' : 'Salvage gear off and stowed');
	}

	/** Opens the grid that a fleet carrier is commanded from, or goes back to the ship. */
	function toggleGrid() {
		if (!commander || port || jump || death) return;
		if (condition.derelict) return reply(NO_POWER);
		held = null;
		if (!commandGrid.open) {
			stopOnward();
			takeOver();
			autopilot = null;
		}
		commandGrid.toggle();
	}

	/** Picks what the mouse orders on the command grid, and opens it. */
	function pickOrder(ability: CommandAbility) {
		if (port || jump || death) return;
		if (condition.derelict) return reply(NO_POWER);
		commandGrid.tool = ability;
		if (!commandGrid.open) toggleGrid();
	}

	/** What the command grid says about a ship. */
	function gridInfo(id: string, ship: ShipState): GridInfo {
		const down = combat.downOf(id);
		const after = combat.targetOf(id);
		const doing = down
			? DOWN_LABELS[down]
			: combat.isRunning(id)
				? 'Running'
				: after === myId
					? 'Attacking you'
					: after
						? `Attacking ${nameOf(after)}`
						: '';
		const { shield, hull } = combat.conditionOf(id) ?? {
			shield: SHIPS[ship.shipClass].specs.shield ? 1 : 0,
			hull: 1
		};
		const kind = SHIPS[ship.shipClass].name;
		return { name: nameOf(id), known: knownAs(id), kind, shield, hull, doing };
	}

	/** Takes Space for the salvage gear or the command grid, and puts them away when the ship can't use them. */
	function stepGear(idle: boolean) {
		const pressed = gearPressed || (keys.fire && !gearHeld);
		gearPressed = false;
		gearHeld = keys.fire;
		if (gearShip && !cycling && pressed) toggleGear();
		if (commander && !cycling && pressed) toggleGrid();
		if (!commander || idle || death) commandGrid.leave();
		if (!(gearShip || minesAside) || idle || cloak.on) gearOn = false;
		if (gearOn) ships.geared.add(myId);
		else ships.geared.delete(myId);
	}

	/**
	 * The wreck the salvage tools work on: the targeted one, or with the gear on and that one out of
	 * reach, the closest they do reach, staying with the one they're at.
	 */
	function wreckToWork(): DriftingHulk | undefined {
		const targeted = hulks.withId(targetHulk);
		if (!gearOn || minesAside) return targeted && !towsHulk(targeted.id) ? targeted : undefined;
		const off = ({ ship }: DriftingHulk) =>
			Math.hypot(ship.x - me.x, ship.y - me.y) - (lengthOf(ship) + lengthOf(me)) / 2;
		const ahead = ({ ship }: DriftingHulk) =>
			Math.abs(shortestTurn(me.angle, Math.atan2(ship.x - me.x, me.y - ship.y))) < HAUL.arc;
		const tools = weaponsOn(ownShip).filter(({ weapon }) => weapon.salvage);
		const near = hulksInReach().filter(
			(hulk) =>
				!hulk.info.tow &&
				tools.some(
					({ weapon, mount }) =>
						off(hulk) < rangeOf(weapon) && (mount === 'turret' || mount === 'heavy' || ahead(hulk))
				)
		);
		return (
			near.find(({ id }) => id === targetHulk) ??
			near.find(({ id }) => id === workedHulk) ??
			near.sort((a, b) => off(a) - off(b))[0]
		);
	}

	/** The wrecks the pilot can target, which takes a salvage tool. */
	const hulksInReach = () => (salvages && !inHyperspace ? hulks.all : []);

	const hulkAt = (x: number, y: number): DriftingHulk | null => {
		if (port || !hulksInReach().length) return null;
		if (!chaseFrame) return hulks.nearest(toSystem(x, y), 0);
		const places = hulks.all.map((hulk) => ({ hulk, x: hulk.ship.x, y: hulk.ship.y }));
		const found = chaseFrame.nearest(places, x, y, (scale) => Math.max(CRATE_CLICK, 40 * scale));
		return found?.hulk ?? null;
	};

	/** What to call a wreck where it stands on its own. */
	function hulkTitle({ info }: DriftingHulk): string {
		return info.name ? `Wreck of ${info.name}` : `Wrecked ${SHIPS[info.shipClass].name}`;
	}

	const hulkDetail = ({ info }: DriftingHulk) =>
		`${salvageLeft(info)} t left to salvage · ${SHIPS[info.shipClass].name}`;


	/** How close to a crate a click counts, in pixels of the view. */
	const CRATE_CLICK = 16;
	/** How much of its click reach a small thing's own model fills, for when the chase camera is close to it. */
	const MODEL_SHARE = 0.6;
	const crateAt = (x: number, y: number) => {
		if (port || inHyperspace) return null;
		if (!chaseFrame) return crates.nearest(toSystem(x, y), CRATE_CLICK / Math.min(1, zoom.now));
		return chaseFrame.nearest(crates.crates, x, y, (scale) =>
			Math.max(CRATE_CLICK, CRATE_CLICK * MODEL_SHARE * scale)
		);
	};

	/** The ships Tab has been through since it last started over. */
	const tabbed = new Set<string>();

	const noticed = () =>
		system.objects.filter((object) => object === target || isNoticed(object, eye()));

	/** Goes through the ships from the closest on, then the closest crate, the system's objects, then no target. */
	function selectNext() {
		if (port || inHyperspace) return;
		if (!target && !targetCrate && !targetHulk) {
			if (targetShip) tabbed.add(targetShip);
			else tabbed.clear();
			const away = ([, { x, y }]: [string, ShipState]) => Math.hypot(x - me.x, y - me.y);
			const [next] = shown
				.filter(([id, ship]) => !tabbed.has(id) && canTarget(ship) && !unseen(id))
				.toSorted((one, other) => away(one) - away(other));
			if (next) return aimAtShip(next[0]);
			const crate = crates.nearest(me);
			if (crate) return aimAtCrate(crate);
		}
		if (!target && !targetHulk) {
			const wreck = hulksInReach().length ? hulks.nearest(me) : null;
			if (wreck) return aimAtHulk(wreck.id);
		}
		targetCrate = targetHulk = null;
		const objects = noticed().filter(({ untargetable }) => !untargetable);
		aimAt(objects[target ? objects.indexOf(target) + 1 : 0] ?? null);
	}

	const canTarget = ({ shipClass }: ShipState) => !SHIPS[shipClass].flags.untargetable;

	/** The ships at a point in the system, the topmost first. */
	function shipsAt(x: number, y: number): string[] {
		return shown
			.filter(
				([id, ship]) =>
					!unseen(id) &&
					canTarget(ship) &&
					Math.hypot(ship.x - x, ship.y - y) <= lengthOf(ship) / 2 + SHIP_MARGIN
			)
			.map(([id]) => id)
			.reverse();
	}

	/** Paints a ship nobody is playing, the same way for everyone (`npcLook`). */
	function dressNpc(id: string, shipClass: ShipClassId, plain = false, as = id) {
		const { look, marking } = npcLook(SHIPS[shipClass], as, factions.get(id), plain);
		ships.dress(id, look);
		if (marking) markings.set(id, marking);
		else markings.delete(id);
	}

	const lengthOf = ({ shipClass }: ShipState) => SHIPS[shipClass].stats.length;

	/** Set by the Screenshot button, and taken at the end of the next frame, while the view is still drawn. */
	let snapWanted = false;

	/** Saves the view as it is, names and instruments included, as a PNG download. */
	function saveScreenshot() {
		const picture = document.createElement('canvas');
		[picture.width, picture.height] = [canvas.width, canvas.height];
		const ctx = picture.getContext('2d')!;
		ctx.drawImage(canvas, 0, 0);
		ctx.drawImage(overlay, 0, 0, picture.width, picture.height);
		const stamp = new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-');
		picture.toBlob((blob) => {
			if (!blob) return reply('The screenshot could not be made');
			const link = document.createElement('a');
			link.href = URL.createObjectURL(blob);
			link.download = `orbital-velocity-${system.id}-${stamp}.png`;
			link.click();
			setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
		}, 'image/png');
	}

	/** The most ships fighting the pilot that a tester's report lists, the closest first. */
	const MOST_REPORTED = 20;

	/** The pilot's escorts and whoever they're fighting, for a tester's report. */
	function fightContext(): Record<string, unknown> {
		const { sentAfter, craft, hostiles } = combat.fightNow();
		const now = combat.escortsNow();
		const called = (id: string | null) => (id === myId ? 'player' : id && (nameOf(id) || id));
		const farOff = (id: string) => {
			const ship = shown.find(([other]) => other === id)?.[1];
			return ship ? Math.round(Math.hypot(ship.x - me.x, ship.y - me.y)) : null;
		};
		return {
			escortOrder,
			sentAfter: called(sentAfter),
			escorts: escorts.map(({ id, name, shipClass, faction, kind, jumps }) => {
				const { shield = null, hull = null, down = false, target = null } = now[id] ?? {};
				const percent = (share: number | null) => share && Math.round(share * 100);
				return {
					name,
					ship: shipClass,
					faction: faction ?? null,
					kind,
					jumps,
					here: id in now,
					shield: percent(shield),
					hull: percent(hull),
					down,
					target: called(target)
				};
			}),
			craft,
			hostiles: hostiles
				.map(({ id, name, shipClass, faction, mood, target }) => ({
					name: name ?? id,
					ship: shipClass,
					faction: faction ?? null,
					mood,
					target: called(target),
					distance: farOff(id)
				}))
				.sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity))
				.slice(0, MOST_REPORTED),
			standing: holdings.standing,
			systemHostile: isHostileTo(holdings.standing, factionOf(system)),
			respawned: lastRespawn && {
				secondsAgo: Math.round((time.now() - lastRespawn.at) / 1000),
				port: lastRespawn.port
			}
		};
	}

	/** What a tester's report is sent with, so the problem can be found again. */
	function reportContext(): Record<string, unknown> {
		const round = (n: number) => Math.round(n);
		return {
			...fightContext(),
			version: VERSION,
			system: system.id,
			landed: port?.id ?? null,
			hyperspace: inHyperspace,
			ship: ownShip.shipClass,
			mounts: ownShip.mounts,
			outfits: ownShip.outfits,
			missions: holdings.missions.map(({ id, kind, title }) => ({ id, kind, title })),
			place: { x: round(me.x), y: round(me.y), vx: round(me.vx), vy: round(me.vy) },
			target: target?.id ?? (targetShip && nameOf(targetShip)) ?? null,
			shield: round(condition.shield),
			hull: round(condition.hull),
			zoom: Math.round(zoom.now * 100) / 100,
			view: [canvas.clientWidth, canvas.clientHeight, window.devicePixelRatio || 1],
			pilots,
			...computer(),
			jump: jump && { to: jump.to.id, phase: jump.phase },
			connection: status,
			trouble: trouble || null,
			openFor: Math.round(performance.now() / 1000),
			graphicsCard: stage ? graphicsCard(stage.gl) : null,
			options: graphicsOptions(options.untouched),
			performance: performanceNow(frameStats),
			errors: sessionLog?.errors ?? [],
			unfinishedVisit: sessionLog?.unfinished ?? null
		};
	}

	function nameOf(id: string): string {
		return traders.get(id)?.name ?? players.find((player) => player.id === id)?.name ?? '';
	}

	/** Whose ship it is, if it's someone whose name has a color of its own. */
	function knownAs(id: string): Known | undefined {
		const trader = traders.get(id);
		if (!trader) return 'player';
		return knownPilot(trader.pilot);
	}

	/** What other players are called on their ships. */
	const playerLabel = (id: string) => titled(nameOf(id), titles.get(id));

	/** A ship by name and class, such as "The Long Way Round jitney", or just the name of someone known. */
	function titleOf(id: string): string {
		const name = nameOf(id);
		const ship = shown.find(([other]) => other === id)?.[1];
		const trader = traders.get(id);
		if (!ship || !trader || trader.pilot) return name;
		const kind = SHIPS[ship.shipClass].name;
		const named = name.toLowerCase().includes(kind.toLowerCase());
		if (named && /\d$/.test(name)) return name;
		return `The ${named ? name : `${name} ${kind.toLowerCase()}`}`.replace(/^The The /, 'The ');
	}

	function releaseKeys() {
		for (const key of Object.keys(keys) as (keyof typeof keys)[]) keys[key] = false;
		heldFor.clear();
		slotsHeld.length = slotsTapped.length = 0;
		if (craftHeld) clearTimeout(craftHeld);
		if (bombHeld) clearTimeout(bombHeld);
		craftHeld = bombHeld = null;
		held = null;
	}

	/** The mouse button held down over space, where the ship flies toward. In pixels from the view's top left. */
	let held: { x: number; y: number; since: number } | null = null;

	/** Where the ship is being led by holding the mouse, once it's more than a click. */
	function heldPlace() {
		if (!held || panel === 'system' || performance.now() - held.since < HOLD_MS) return null;
		// Letting go isn't a click on what's there.
		dragged = true;
		return toSystem(held.x, held.y);
	}

	/** An object being moved with the system editor. `grab` is from the pointer to its middle, once it moves. */
	let drag: {
		object: SystemObject;
		startX: number;
		startY: number;
		pointerX: number;
		pointerY: number;
		grab: { x: number; y: number } | null;
	} | null = null;
	let dragged = false;
	/** Where the mouse is over the view, in pixels. */
	let pointer: { x: number; y: number } | null = null;
	/** Whether the mouse is on a message that can be clicked to target who sent it, on the bobber or on a beacon. */
	let onMessage = $state(false);

	/** What the view is centered on while editing, or null for the own ship. */
	let focus: { x: number; y: number } | null = null;
	/** From the own ship to the middle of the view. */
	const shift = { x: 0, y: 0 };
	/** Where the command grid was grabbed on screen to move it, and how far it had been moved by then. */
	let panFrom: { x: number; y: number; pan: { x: number; y: number } } | null = null;
	/** What the view follows: the ship, or its escape pod once that's away. */
	const eye = (): ShipState => death?.pod ?? me;
	const zoom = new Zoom(untrack(() => sandbox));
	let chase = $state(false);
	let chaseFrame: ChaseCamera | null = null;
	let chaseLayer: ChaseLayer | null = null;
	let chaseDistance = 1;

	/** Slides the view to its focus. Flying, jumping or closing the editor brings it back to the ship. */
	function moveCamera(dt: number) {
		const flying = steering() || autopilot || follow;
		if (sandbox && focus && (flying || death)) zoom.hold(null);
		if ((panel !== 'system' && !sandbox) || jump || flying || death) focus = null;
		const { pan } = commandGrid;
		const spot = focus ? { x: focus.x - eye().x, y: focus.y - eye().y } : { x: 0, y: 0 };
		const { x, y } = commandGrid.open ? pan : spot;
		const left = Math.hypot(x - shift.x, y - shift.y);
		const part = jump || isCalm() || panFrom || left < 0.5 ? 1 : 1 - Math.exp(-dt / 0.12);
		shift.x += (x - shift.x) * part;
		shift.y += (y - shift.y) * part;
	}

	function toSystem(offsetX: number, offsetY: number) {
		if (chaseFrame) return chaseFrame.unproject(offsetX, offsetY);
		return {
			x: eye().x + shift.x + (offsetX - canvas.clientWidth / 2) / zoom.now,
			y: eye().y + shift.y + (offsetY - canvas.clientHeight / 2) / zoom.now
		};
	}

	/** In the small view the wheel scrolls the page, until the game has been clicked. */
	function onWheel(event: WheelEvent) {
		if (event.ctrlKey || port || (boxed && document.activeElement !== canvas)) return;
		event.preventDefault();
		turnWheel(event);
	}

	function turnWheel(event: WheelEvent) {
		if (commandGrid.open) return commandGrid.wheel(event);
		if (chaseFrame) {
			chaseDistance = Math.max(0.72, Math.min(2.8, chaseDistance / wheelFactor(event)));
			return;
		}
		zoom.wheel(event);
	}

	/** The ships at a point of the view, the topmost first. */
	function shipsUnder(x: number, y: number): string[] {
		const camera = chaseFrame;
		if (!camera) {
			const place = toSystem(x, y);
			return shipsAt(place.x, place.y);
		}
		return shown
			.filter(([id, ship]) => !unseen(id) && canTarget(ship))
			.map(([id, ship]) => ({ id, ship, at: camera.project(ship) }))
			.filter(({ ship, at }) => {
				if (!at.scale) return false;
				const reach = Math.max(9, (lengthOf(ship) / 2 + SHIP_MARGIN) * at.scale);
				return Math.hypot(x - at.x, y - at.y) <= reach;
			})
			.sort((a, b) => a.at.depth - b.at.depth)
			.map(({ id }) => id);
	}

	const shipUnder = (x: number, y: number): string | null => shipsUnder(x, y)[0] ?? null;

	/**
	 * The objects under the pointer, the topmost first. The system editor can pick any, and the game
	 * only those that can be targeted.
	 */
	function objectsUnder(event: MouseEvent): SystemObject[] {
		const { offsetX, offsetY } = event;
		const editing = panel === 'system';
		const objects = system.objects.filter(({ untargetable }) => editing || !untargetable);
		const camera = chaseFrame;
		if (camera)
			return objects
				.map((object) => ({ object, ...camera.project(object) }))
				.filter(
					({ object, x, y, scale }) =>
						scale &&
						objectAt([object], object.x + (offsetX - x) / scale, object.y + (offsetY - y) / scale)
				)
				.sort((a, b) => a.depth - b.depth)
				.map(({ object }) => object);
		const { x, y } = toSystem(offsetX, offsetY);
		return objects.filter((object) => objectAt([object], x, y)).reverse();
	}

	const objectUnder = (event: MouseEvent): SystemObject | null => objectsUnder(event)[0] ?? null;

	function startDrag(event: PointerEvent) {
		dragged = false;
		stopOnward();
		if (port || jump || casting || event.button !== 0) return;
		const { offsetX, offsetY } = event;
		if (commandGrid.open) {
			panFrom = { x: offsetX, y: offsetY, pan: commandGrid.pan };
			return;
		}
		if (speakerAt(offsetX, offsetY) || onBobber(offsetX, offsetY)) return;
		if (panel !== 'system' && beaconAt(offsetX, offsetY)) return;
		if (panel !== 'system') {
			// Holding a finger down opens the right-click menu instead.
			if (event.pointerType !== 'mouse' || !options.current.clickToFly) return;
			held = { x: offsetX, y: offsetY, since: performance.now() };
			canvas.setPointerCapture(event.pointerId);
			return;
		}
		const { x, y } = toSystem(offsetX, offsetY);
		const object = (target && objectAt([target], x, y)) ?? objectUnder(event);
		if (!object) return;
		drag = {
			object,
			startX: offsetX,
			startY: offsetY,
			pointerX: offsetX,
			pointerY: offsetY,
			grab: null
		};
		canvas.setPointerCapture(event.pointerId);
	}

	function moveDrag({ offsetX, offsetY, pointerType }: PointerEvent) {
		pointer = pointerType === 'mouse' ? { x: offsetX, y: offsetY } : null;
		if (held) Object.assign(held, pointer);
		if (panFrom) {
			const [x, y] = [offsetX - panFrom.x, offsetY - panFrom.y];
			if (!dragged && Math.hypot(x, y) < DRAG_START) return;
			dragged = true;
			const { pan } = panFrom;
			return commandGrid.panTo({ x: pan.x - x / zoom.now, y: pan.y - y / zoom.now });
		}
		if (!drag) return;
		drag.pointerX = offsetX;
		drag.pointerY = offsetY;
		if (drag.grab || Math.hypot(offsetX - drag.startX, offsetY - drag.startY) < DRAG_START) return;
		const { object } = drag;
		const from = toSystem(drag.startX, drag.startY);
		// The view stays put, or it would run after the object being dragged.
		focus &&= { x: eye().x + shift.x, y: eye().y + shift.y };
		drag.grab = { x: object.x - from.x, y: object.y - from.y };
		aimAt(object);
		dragged = true;
	}

	function endDrag(event: PointerEvent) {
		moveDrag(event);
		followPointer();
		drag = null;
		held = null;
		panFrom = null;
	}

	/** Keeps the dragged object under the pointer, even while the ship drifts. */
	function followPointer() {
		if (!drag?.grab) return;
		const { object, grab, pointerX, pointerY } = drag;
		const pointer = toSystem(pointerX, pointerY);
		const within = (value: number) =>
			Math.round(Math.min(SYSTEM_EDGE.starless, Math.max(-SYSTEM_EDGE.starless, value)));
		const [x, y] = [within(pointer.x + grab.x), within(pointer.y + grab.y)];
		if (object.orbit) {
			object.orbit = orbitThrough(object.orbit, system.objects, { x, y }, Date.now());
		} else if (x === object.x && y === object.y) return;
		else Object.assign(object, { x, y });
		edits++;
	}

	/** The ship whose message is at a point of the view, while ships can be targeted. */
	const speakerAt = (x: number, y: number) =>
		port || inHyperspace ? null : (radio.speakerAt(x, y) ?? events.speakerAt(x, y));

	function aimAtSpeaker(id: string) {
		const place = system.objects.find((object) => id === `port:${object.id}`);
		if (place) return aimAt(place);
		const ship = shown.find(([other]) => other === id)?.[1];
		if (ship && canTarget(ship) && !unseen(id)) aimAtShip(id);
		else reply('That ship can’t be targeted any more');
	}

	/** Whether a click on both goes to the object rather than the ship. */
	function passesShip(id: string, object: SystemObject): boolean {
		const [, ship] = shown.find(([other]) => other === id)!;
		const targeted = targetShip === id ? 'ship' : target === object ? 'object' : null;
		return clicksThrough(lengthOf(ship), object, targeted);
	}

	function onClick(event: MouseEvent) {
		if (port || dragged || inHyperspace) return;
		if (commandGrid.open) {
			const spot = toSystem(event.offsetX, event.offsetY);
			const ship = commandGrid.shipAt(spot, zoom.now);
			if (ship) aimAtShip(ship.id);
			return commandGrid.click(spot, zoom.now);
		}
		if (casting) return castLine(toSystem(event.offsetX, event.offsetY));
		const speaker = speakerAt(event.offsetX, event.offsetY);
		if (speaker) return aimAtSpeaker(speaker);
		if (onBobber(event.offsetX, event.offsetY)) return reelIn();
		const ship = shipUnder(event.offsetX, event.offsetY);
		const beacon = panel === 'system' ? null : beaconAt(event.offsetX, event.offsetY);
		const crate = panel === 'system' ? null : crateAt(event.offsetX, event.offsetY);
		const wreck = panel === 'system' ? null : hulkAt(event.offsetX, event.offsetY);
		const object = objectUnder(event);
		const flies = panel !== 'system' && options.current.clickToFly;
		if (ship && !(object && panel !== 'system' && passesShip(ship, object))) aimAtShip(ship);
		else if (beacon) openBeacon(beacon);
		else if (crate) aimAtCrate(crate);
		else if (object) {
			aimAt(object);
			if (flies && isHarbor(object)) flyOnto(object, toSystem(event.offsetX, event.offsetY));
		} else if (wreck) aimAtHulk(wreck.id);
		else if (flies) flyTo(toSystem(event.offsetX, event.offsetY));
	}

	function onDoubleClick(event: MouseEvent) {
		if (commandGrid.open || speakerAt(event.offsetX, event.offsetY)) return;
		const object = objectUnder(event);
		if (object && panel !== 'system' && options.current.clickToFly) flyTo(object);
	}

	/** Sends the ship off on its own, until a key is pressed. */
	function flyTo(to: { x: number; y: number } | SystemObject, landThere = false) {
		if (port || jump) return;
		follow = null;
		if ('kind' in to) aimAt(to);
		else {
			const edge = systemRadius(system) - SHORT_OF_EDGE;
			const reach = Math.min(1, edge / Math.max(1, Math.hypot(to.x, to.y)));
			to = { x: to.x * reach, y: to.y * reach };
		}
		const room = 'kind' in to && landThere ? landingRoom(SHIPS[shipClass], to) : 0;
		autopilot = new Autopilot(to, landThere, room);
	}

	/** Whether a place is safe to stop at, which stars and phenomena aren't. */
	const isHarbor = (object: SystemObject) =>
		object.kind === 'station' || (object.kind === 'planet' && object.surface.type !== 'star');

	/** Goes to a spot on a place, and keeps to it while the place moves. */
	function flyOnto(object: SystemObject, spot: { x: number; y: number }) {
		if (port || jump) return;
		follow = null;
		const [x, y] = [spot.x - object.x, spot.y - object.y];
		const inside = Math.min(1, object.radius / Math.max(1, Math.hypot(x, y)));
		autopilot = new Autopilot(object, false, 0, { x: x * inside, y: y * inside });
	}

	const matching = (object: SystemObject) =>
		autopilot instanceof MatchSpeed && autopilot.object === object;

	/** Keeps the ship where it is beside a place that moves, until the pilot takes over. */
	function matchSpeed(object: SystemObject) {
		if (port || jump) return;
		aimAt(object);
		follow = null;
		autopilot = new MatchSpeed(object);
		reply(`Matching speed with ${object.name}. Fly by hand to stop`);
	}

	function stopMatching(object: SystemObject) {
		if (!matching(object)) return;
		autopilot = null;
		reply(`No longer matching speed with ${object.name}`);
	}

	/** How far past where it can jump a ship heads to go after one that has left, in pixels. */
	const FOLLOW_ROOM = 40;

	const steering = () => !!stick || keys.left || keys.right || keys.thrust || keys.reverse;

	const canFollow = (id: string) =>
		!combat.wingmateOf(id) && !combat.isEscort(id) && !combat.downOf(id);

	/** The ship that's being followed, while it's in sight. */
	const followed = () =>
		follow && !unseen(follow.id) ? shown.find(([id]) => id === follow!.id)?.[1] : undefined;

	/** Flies along with another ship, through hyperspace too, until the pilot takes over. */
	function followShip(id: string) {
		const ship = shown.find(([other]) => other === id)?.[1];
		if (!ship || port || jump) return;
		aimAtShip(id);
		autopilot = null;
		follow = new Follow(id, nameOf(id), ship);
		reply(`Following ${follow.name}. Fly by hand to stop`);
	}

	function stopFollowing(why?: string) {
		if (!follow) return;
		if (follow.wayOut) autopilot = null;
		reply(why ?? `No longer following ${follow.name}`);
		follow = null;
	}

	/** The pilot flies by hand again, which calls off a jump after the followed ship too. */
	function takeOver() {
		if (!follow) return;
		if (jump?.cancel()) jump = null;
		stopFollowing();
	}

	/** Keeps up with the ship that's being followed, or goes after it once it leaves. */
	function stepFollow(dt: number, stats: ShipStats) {
		if (!follow) return;
		const { id, name } = follow;
		const leader = followed();
		if (follow.wayOut) {
			if (leader && !leader.jumping) {
				follow.wayOut = null;
				autopilot = null;
			} else return leaveAfter(follow.wayOut);
		}
		if (!leader) {
			if (follow.lose(dt)) stopFollowing(`Lost sight of ${name}`);
			return;
		}
		if (combat.downOf(id)) return stopFollowing(`${name} has no power. No longer following`);
		if (leader.landed && !sendsShuttle(SHIPS[leader.shipClass]))
			return stopFollowing(`${name} has landed. No longer following`);
		const before = follow.here;
		follow.watch(leader, system);
		if (follow.here && !before && !targetShip) aimAtShip(id);
		if (follow.wayOut) {
			if (traders.has(id)) sendToServer({ type: 'chase', ship: id });
			return;
		}
		if (follow.here && hasLaunched(leader))
			return stopFollowing(`There’s no telling where ${name} jumped to`);
		const others = shown
			.filter(([other]) => other !== id && !combat.wingmateOf(other) && !combat.isEscort(other))
			.map(([, ship]) => ship);
		follow.steer(me, stats, leader, others, dt, (...path) => scene.asteroids.inTheWay(...path));
	}

	/** Goes where the followed ship went, as soon as the own ship can. */
	function leaveAfter({ to, gate }: WayOut) {
		const { name } = follow!;
		if (gate) {
			if (exitsOf(gate).length > 1)
				return stopFollowing(`${name} went into ${gate.name}, which has more than one way out`);
			if (approach(gate, me) === 'far') autopilot ??= new Autopilot(gate);
			else if (!gateAhead) {
				enterGate(gate);
				if (!gateAhead) follow = null;
			}
			return;
		}
		const why = ailing(condition).grounded
			? 'The jump drive is being held'
			: condition.canJump
				? ''
				: 'Not enough fuel to jump';
		if (why) return stopFollowing(`Can’t follow ${name} to ${to.name}. ${why}`);
		const range = jumpDistanceOf(ownShip);
		const heavy = heavyAround();
		if (distanceToJumpRange(system, me, range, heavy)) {
			autopilot ??= new Autopilot(
				clearPlace(system, me, bearingTo(system, to), range, FOLLOW_ROOM, heavy)
			);
			return;
		}
		if (hasLock(to)) beginJump(to);
	}

	function jumpOn() {
		const busy = port || shuttle || follow || gateAhead || (autopilot && autopilot !== clearing);
		const held = condition.derelict || ailing(condition).grounded || boardedShip();
		if (!course || busy || held) {
			onward = false;
			if (autopilot === clearing) autopilot = null;
			return;
		}
		if (!condition.canJump) {
			onward = false;
			autopilot = null;
			return reply(NO_JUMP_FUEL);
		}
		if (inspected()) return;
		const range = jumpDistanceOf(ownShip);
		const heavy = heavyAround();
		if (distanceToJumpRange(system, me, range, heavy)) {
			autopilot ??= clearing = new Autopilot(
				clearPlace(system, me, Math.atan2(me.x, -me.y), range, FOLLOW_ROOM, heavy)
			);
			return;
		}
		if (hasLock(course)) beginJump(course);
	}

	function stopOnward() {
		if (!onward) return;
		onward = false;
		if (jump?.cancel()) jump = null;
		if (autopilot === clearing) autopilot = null;
		reply(course ? `Jump called off. Press J to go on to ${course.name}` : 'Jump called off');
	}

	function watchOnward() {
		if (!onward) return;
		if (steering() || (keys.fire && !gearShip && !commander) || keys.boost) stopOnward();
		else if (!jump) jumpOn();
	}

	/** Calls off the jump after a followed ship if that stays after all. */
	function watchFollowJump() {
		if (steering()) takeOver();
		const leader = followed();
		if (!follow || !jump?.preparing || !leader || leader.jumping) return;
		jump.cancel();
		jump = null;
		follow.wayOut = null;
	}

	function breakRock(rock: Asteroid) {
		scene.asteroids.break(rock);
		dustOff(rock, rock, 1);
	}

	/** A cloud of a rock's own dust. `amount` is 1 for all that comes off when it breaks. */
	function dustOff(rock: Asteroid, at: { x: number; y: number }, amount: number) {
		effects.burst(ROCK_DUST, {
			x: at.x,
			y: at.y,
			vx: 0,
			vy: 0,
			heading: 0,
			color: rock.color.map((part) => Math.min(1, part * 1.4)) as LinearColor,
			count: rock.radius * ROCK_BREAKUP.dust * amount,
			speed: 60 + rock.radius * 1.5 * amount,
			size: 1 + rock.radius / 60,
			over: 0
		});
	}

	/** Runs the ship into any asteroids it touches. */
	function hitRocks() {
		const { length, maxSpeed } = ownStats();
		const { x, y, vx, vy } = me;
		const before = Math.hypot(vx, vy);
		const body = { x, y, vx, vy, radius: length * HULL, mass: massOf(ownShip) };
		const hits = scene.asteroids.hit(body);
		if (!hits.length) return;
		for (const { rock, speed } of condition.shield > 0 ? hits : [])
			if (speed > SHIELD_SPEED)
				ships.hitShield(myId, me, rock.x - x, rock.y - y, Math.min(1, 0.3 + speed / 500));
		const { shield, health } = condition;
		condition.bump(Math.hypot(body.vx - vx, body.vy - vy));
		damageLog.accident('Asteroids', shield - condition.shield, health - condition.health);
		const most = Math.max(maxSpeed, before);
		const slowed = Math.min(1, most / Math.max(1, Math.hypot(body.vx, body.vy)));
		Object.assign(me, {
			x: body.x,
			y: body.y,
			vx: body.vx * slowed,
			vy: body.vy * slowed
		});
		for (const { rock, speed, broke } of hits) {
			if (broke) dustOff(rock, rock, 1);
			else if (speed > ROCK_HITS.dustSpeed) {
				const part = body.radius / (body.radius + rock.radius);
				const at = { x: me.x + (rock.x - me.x) * part, y: me.y + (rock.y - me.y) * part };
				dustOff(rock, at, Math.min(0.5, speed / 800));
			}
		}
	}

	/** What's in one of the ship's secondaries, and how much of it is left. */
	function slotNow(index: number): SlotNow {
		const mounted = weaponsOn(ownShip).find((one) => one.index === index);
		const ammo = mounted && ammoOf(mounted.weapon);
		if (!mounted || !ammo) return { label: 'Empty', shape: null, left: 0, ready: 1 };
		const { weapon } = mounted;
		return {
			label: AMMO[ammo].one ?? AMMO[ammo].name,
			shape: AMMO[ammo].shape,
			tone: toHex(weapon.color),
			left: magazine.roundsOf(index)?.left ?? 0,
			ready: shots.readyOf(index, weapon),
			auto: weapon.auto ? fireModes[index] !== 'hold' : undefined
		};
	}

	/** Whether there's anything on the own ship for a repair bot to weld. */
	const worn = () =>
		condition.health < toughnessOf(ownShip).health ||
		SHIP_PARTS.some((part) => part !== 'internals' && condition.parts[part] < 1);

	/** A number key or its tile goes down or up. Holding one goes on firing. */
	function pressSlot(slot: number, down: boolean) {
		if (kit) return pressAbility(slot, down);
		const order = commander?.abilities[slot];
		if (order) return void (down && pickOrder(order));
		if (slot === CRAFT_SLOT) return pressCraft(down);
		if (!down) {
			slotsHeld[slot] = false;
			return;
		}
		const index = secondaries[slot];
		if (index === undefined || port || jump) return;
		if (condition.derelict) return reply(NO_POWER);
		const mounted = weaponsOn(ownShip).find((one) => one.index === index);
		const name = mountName(ownShip, index);
		const ammo = mounted && ammoOf(mounted.weapon);
		if (!mounted || !name || !ammo)
			return reply(`Slot ${slot + 1} is empty. Outfitters sell things to put in it`);
		if (mounted.weapon.auto) {
			const off = fireModes[index] === 'hold';
			setFireMode([index], off ? 'manual' : 'hold');
			return reply(off ? `${name}: fires by itself` : `${name}: off`);
		}
		if (!magazine.loaded(mounted))
			return reply(`Out of ${AMMO[ammo].name.toLowerCase()}. Ports sell more`);
		if (mounted.weapon.repairs && !worn()) return reply('Nothing for a repair bot to fix');
		slotsHeld[slot] = slotsTapped[slot] = true;
	}

	/** What a fighter's number keys do, which its class decides. */
	function pressAbility(slot: number, down: boolean) {
		if (!kit) return;
		const ability = abilityAt(kit)[slot];
		if (ability === 'bomb') return pressBomb(down);
		if (!down || !ability || port || jump || death) return;
		if (condition.derelict) return reply(NO_POWER);
		switch (ability) {
			case 'fan':
				abilities.fan = !abilities.fan;
				return reply(abilities.fan ? 'Multi-fire on' : 'Multi-fire off');
			case 'cloak':
				return toggleCloak();
			case 'antiwarp':
				abilities.antiwarp = !abilities.antiwarp;
				return reply(abilities.antiwarp ? 'Antiwarp on. Nobody near you can jump' : 'Antiwarp off');
			case 'rocket':
				if (abilities.lightRocket()) autopilot = null;
				else if (!abilities.rocketing) reply('Out of rockets for now');
				return;
			case 'portal':
				return usePortal();
			default:
				if (abilities.left(ability)) abilities.ask(ability);
				else reply(`The ${ability} isn’t ready yet`);
		}
	}

	/** A tap lets go of a bomb, and holding the key lays a mine. */
	function pressBomb(down: boolean) {
		if (!kit?.bomb || !kit.mine) return;
		const { bomb, mine } = kit;
		if (!down) {
			if (!bombHeld) return;
			clearTimeout(bombHeld);
			bombHeld = null;
			return askFor(bomb);
		}
		if (port || jump || death || bombHeld) return;
		if (condition.derelict) return reply(NO_POWER);
		bombHeld = setTimeout(() => {
			bombHeld = null;
			askFor(mine);
		}, HOLD_FOR_MINE);
	}

	function askFor(outfit: keyof typeof OUTFITS & keyof typeof WEAPONS) {
		if (condition.shield < (WEAPONS[outfit].energy ?? 0)) return reply('Not enough energy');
		abilities.ask(outfit);
	}

	function usePortal() {
		const portal = abilities.usePortal(me);
		if (!portal) return reply('The portal isn’t ready yet');
		shots.pulse(me, WEAPONS.antiwarp, 80);
		if (portal === 'marked') return reply('Portal open. Press again to come back here');
		autopilot = null;
		follow = null;
		Object.assign(me, { x: portal.x, y: portal.y });
		shots.pulse(me, WEAPONS.antiwarp, 110);
	}

	/** Takes a fighter's abilities on, and lets go of whatever the ship has no energy for. */
	function stepAbilities(dt: number) {
		abilities.fit(kit);
		if (!kit) return;
		abilities.step(dt);
		if (port || jump || condition.derelict) return abilities.leave();
		const low = condition.shield <= toughnessOf(ownShip).shield * ABILITY_RESERVE;
		if (abilities.antiwarp && low) {
			abilities.antiwarp = false;
			notify('Out of energy, and the antiwarp field drops');
		}
	}

	/** Launches the ship's craft. Once they're out, a tap calls them close or sends them out again, and holding docks them. */
	function pressCraft(down: boolean) {
		if (!down) {
			if (!craftHeld) return;
			clearTimeout(craftHeld);
			craftHeld = null;
			reply(combat.callClose() ? `${craftName} called in close` : `${craftName} sent back out`);
			return;
		}
		const now = combat.craftNow();
		if (!now || port || jump || craftHeld) return;
		if (now.doing === 'docked' || now.doing === 'docking') return deployCraft();
		craftHeld = setTimeout(() => {
			craftHeld = null;
			deployCraft();
		}, HOLD_TO_DOCK);
	}

	function savedFireModes(): Partial<Record<ShipClassId, FireMode[]>> {
		try {
			const saved: unknown = JSON.parse(browserStorage().getItem(FIRE_MODES_KEY) ?? '{}');
			return saved && typeof saved === 'object' ? saved : {};
		} catch {
			return {};
		}
	}

	function setFireMode(indexes: number[], mode: FireMode) {
		const modes = [...fireModes];
		for (const index of indexes) modes[index] = mode;
		fireModes = modes;
		try {
			browserStorage().setItem(
				FIRE_MODES_KEY,
				JSON.stringify({ ...savedFireModes(), [shipClass]: modes })
			);
		} catch {
			// They're back to firing with the trigger next time.
		}
	}

	const hasLaunched = ({ jumping, shipClass, vx, vy }: ShipState) =>
		jumping && Math.hypot(vx, vy) > SHIPS[shipClass].stats.maxSpeed * AFTERBURNER.speed * 1.1;

	/** The ships around that can be hit just now. */
	function inReach(): [string, ShipState][] {
		return shown.filter(
			([id, ship]) =>
				docking.get(id) === 1 &&
				!hasLaunched(ship) &&
				!ship.landed &&
				canTarget(ship) &&
				combat.downOf(id) !== 'wrecked'
		);
	}

	/** Ships that could keep the pilot from jumping. Counting a cloaked one would give it away. */
	function heavyAround(): ShipState[] {
		return inReach()
			.filter(([id]) => !combat.wingmateOf(id) && !combat.isEscort(id) && !unseen(id))
			.map(([, ship]) => ship);
	}

	/** Whether a ship's shield is up. Other players' ships say so themselves. */
	function shieldUp(id: string, ship: ShipState): boolean {
		return traders.has(id) ? combat.shielded(id) : !ship.unshielded;
	}

	/** Every weapon in the game, which the test weapon cycler goes through in turn. */
	const CYCLED = Object.values(WEAPONS);
	/** With the cycler on, Space fires only one weapon from the ship's first gun, and letting go moves on to the next. */
	let cycling = $state(false);
	let cycled = 0;
	let cycleHeld = false;

	/** The hardpoint the cycler uses and the weapon on it now, fired by Space whatever kind it is. */
	function cyclerMount(): MountedWeapon | null {
		const points = hardpointsOf(ownShip.shipClass);
		const index = Math.max(
			0,
			points.findIndex(({ mount }) => mount === 'gun')
		);
		if (!points[index]) return null;
		const weapon = CYCLED[cycled % CYCLED.length];
		return { ...points[index], index, weapon: { ...weapon, secondary: false, auto: false } };
	}

	function cycleName(): string {
		const { id } = CYCLED[cycled % CYCLED.length];
		const name = Object.values(OUTFITS).find(({ weapon }) => weapon === id)?.name ?? id;
		return `${name} (${(cycled % CYCLED.length) + 1} of ${CYCLED.length})`;
	}

	function setCycling(on: boolean) {
		cycling = on;
		cycleHeld = false;
		reply(on ? `Weapon cycler: ${cycleName()}` : 'Weapon cycler off');
	}

	/** Moves the cycler on once Space is let go. */
	function stepCycler(mounted: MountedWeapon) {
		if (keys.fire) cycleHeld = true;
		else if (cycleHeld) {
			cycleHeld = false;
			cycled = (cycled + 1) % CYCLED.length;
			shots.rearm(mounted.index);
			reply(`Next: ${cycleName()}`);
		}
	}

	/** The weapons the own ship carries, with the cycler's in place of its gun while that's on. */
	function ownMounted(): MountedWeapon[] {
		const fitted = weaponsOn(ownShip);
		const cycler = cycling ? cyclerMount() : null;
		if (!cycler) return fitted;
		return [...fitted.filter(({ index }) => index !== cycler.index), cycler];
	}

	/** Whether anything can fight the pilot just now. */
	let fightable = false;

	const firedLately = (id: string) => combat.isLit(id) || !!otherShots.shotsOf(id)?.lit;

	function sightText(id: string, { shipClass }: ShipState): string {
		const sight = sightBetween(SHIPS[ownShip.shipClass], SHIPS[shipClass]);
		if (sight === 1 || combat.wingmateOf(id) || combat.downOf(id)) return '';
		if (firedLately(id)) return 'Firing gave it away';
		return `Lock range down ${Math.round((1 - sight) * 100)}%`;
	}

	/** Another player, as the ships that fight them here see them. */
	function otherFoe(id: string, ship: ShipState): Foe {
		const shielded = shieldUp(id, ship);
		return {
			id,
			x: ship.x,
			y: ship.y,
			vx: ship.vx,
			vy: ship.vy,
			size: lengthOf(ship),
			name: nameOf(id),
			shield: shielded ? 1 : 0,
			shielded,
			shipClass: ship.shipClass,
			lit: !!otherShots.shotsOf(id)?.lit,
			covers: (x, y) => ships.covers(ship, x - ship.x, y - ship.y, shielded)
		};
	}

	/** Has the tractor beam that's on the own ship hold it back. */
	function feelHold(free: boolean, dt: number) {
		const id = grip.holder(time.now() / 1000);
		const holder = free ? null : shown.find(([other]) => other === id)?.[1];
		heldBy = holder ? id : null;
		if (!holder) return;
		afflict(condition, HOLD.slow);
		holdBack(me, holder, dt);
	}

	/** Turns the turrets, fires while Space or a secondary's key is held, moves the shots on, and lets whoever was provoked fire back. */
	function shoot(dt: number) {
		const away = !!port || !!jump || shipScale < 0.5;
		const cycler = cycling ? cyclerMount() : null;
		if (cycler) stepCycler(cycler);
		const armed = cycler ? [cycler] : weaponsOn(ownShip);
		feelHold(away || condition.derelict, dt);
		const ails = ailing(condition);
		const heat = heatEffects(condition.heat);
		const idle = away || condition.derelict || ails.offline || combat.spectated;
		stepGear(idle);
		const firing = keys.fire && ((!gearShip && !commander) || cycling);
		const weapons = idle ? [] : armed;
		shots.reloadScale = (partEffects(condition.parts).reload * heat.reload) / (1 + bonus('reload'));
		shots.jitter = ails.scrambled * SCRAMBLED_AIM;
		malfunctions.jammed = ails.scrambled * 0.8;
		const kinds = new Set(Object.keys(condition.ailments) as AilmentKind[]);
		for (const kind of kinds)
			if (!ailed.has(kind) && !condition.derelict)
				notify(
					kind === 'slow' && heldBy
						? `${nameOf(heldBy)} has you in a tractor beam. Fly out of its reach to break free`
						: AILMENTS[kind].starts,
					'alert'
				);
		ailed = kinds;
		if (ails.grounded && jump?.cancel()) {
			jump = null;
			notify('The jump drive is being held. Jump called off', 'alert');
		}
		shots.modes = cycler ? [] : commander && !cloak.on ? commandGrid.modes(fireModes, armed) : fireModes;
		shots.mining = cycler ? null : gearShip ? gearOn : gearOn || null;
		const clearing = clearingTurret(ownShip.shipClass);
		const clears =
			!!clearing && !gearShip && !gearOn && !firing && shots.modes[clearing.index] === 'auto';
		shots.clearing = clears ? clearing : null;
		const around = inReach();
		shots.ships = around.map(([id, ship]) => ({
			id,
			x: ship.x,
			y: ship.y,
			vx: ship.vx,
			vy: ship.vy,
			size: SHIPS[ship.shipClass].stats.length,
			shipClass: ship.shipClass,
			lit: firedLately(id),
			hostile: combat.isHostile(id),
			shielded: shieldUp(id, ship),
			jam: traders.has(id) ? npcJamming(id, ship.shipClass, factions.get(id)) : undefined,
			mend: combat.isEscort(id) && needsMending(id),
			ally: combat.fliesFor(id, myId)
		}));
		shots.locked = targetShip && !unseen(targetShip) ? targetShip : null;
		shots.pulls = shipPulled(around, away || condition.derelict);
		const stowed = gearShip && !gearOn;
		hauledCrate = cloak.on || stowed ? null : (targetCrate ?? (gearOn && gearShip ? crateToHaul() : null));
		shots.haul = hauledCrate;
		const worked =
			cloak.on || stowed || condition.derelict || port || jump ? undefined : wreckToWork();
		workedHulk = worked?.id ?? null;
		shots.wreck = worked ? hulks.workedAt(worked, me) : null;
		shots.owner = myId;
		shots.threats = combat.threats();
		shots.finder = (x, y) =>
			around.find(([id, ship]) =>
				ships.covers(ship, x - ship.x, y - ship.y, shieldUp(id, ship))
			)?.[0] ?? null;
		const launches = (index: number) => {
			if (kit) return abilities.launches(ownShip.mounts[index] ?? undefined, firing);
			const slot = secondaries.indexOf(index);
			return !!(slotsHeld[slot] || slotsTapped[slot]);
		};
		const mends = weapons.find(({ weapon, index }) => weapon.repairs && launches(index));
		const fixed = !!mends && !worn();
		const trigger = {
			guns:
				minesAside && !cycler
					? ({ weapon }: MountedWeapon) => (weapon.shot === 'mining' ? gearOn : firing)
					: gearOn && !cycler
						? ({ weapon }: MountedWeapon) => weapon.shot === 'mining' || !!weapon.mends
						: firing,
			secondaries: launches,
			allows: ({ weapon, mount }: MountedWeapon) =>
				!(weapon.repairs && fixed) && !(kit && abilities.fan && mount === 'gun'),
			loaded: (mounted: MountedWeapon) => !!cycler || magazine.loaded(mounted)
		};
		const launching = weapons.some(
			({ weapon, index }) =>
				weapon.secondary && !weapon.repairs && weapon.id !== 'decoy' && launches(index)
		);
		if (firing || launching) leftAloneUntil = 0;
		if (cloak.on && (firing || launching)) dropCloak('Firing gives you away');
		shots.dim(dt);
		const commanding = commander && !idle && !cycler;
		if (commanding) {
			const seen = around.filter(([id]) => !unseen(id));
			commandGrid.ready(me, weapons, seen, (mounted) => magazine.loaded(mounted), dt);
		}
		shots.fire(me, weapons, trigger, dt, scene.asteroids, (weapon, shot) =>
			ships.muzzle(myId, me, weapon, shot)
		);
		if (commanding && commandGrid.settle()) {
			leftAloneUntil = 0;
			if (cloak.on) dropCloak('Firing gives you away');
		}
		slotsTapped.length = 0;
		if (!cycler) {
			for (const index of magazine.watch(shots, weapons, dt, heat.power * (1 + bonus('power')))) {
				if (magazine.roundsOf(index)) spentRounds[index] = (spentRounds[index] ?? 0) + 1;
				const weapon = kit && weapons.find((one) => one.index === index)?.weapon;
				if (!weapon) continue;
				abilities.fired(weapon.id, me);
				if (weapon.kick) {
					me.vx -= Math.sin(me.angle) * weapon.kick;
					me.vy += Math.cos(me.angle) * weapon.kick;
				}
				if (!weapon.push) continue;
				combat.shove(me, weapon.blast ?? 0, weapon.push);
				otherShots.shove(me, weapon.blast ?? 0, weapon.push);
			}
			warmByFiring(condition.heat, magazine.drawn);
			for (const index of magazine.emptied())
				notify(`The ${(mountName(ownShip, index) ?? 'weapon').toLowerCase()} is out of rounds`);
		}
		showHits(shots.step(dt, scene.asteroids), true);
		stepProbes(dt);
		stepCrates(dt);
		stepClouds(dt);
		tellCuts();
		stepPings(dt);
		stepSignals(dt);
		const others = around.filter(([id]) => !traders.has(id));
		combat.players = new Map(
			others.flatMap(([id, ship]): [string, Foe][] =>
				outOfFights.has(id) ? [] : [[id, otherFoe(id, ship)]]
			)
		);
		const gone = !!port || (!!jump && !jump.preparing) || shipScale < 0.5;
		const foe: Foe | null =
			gone ||
			fade.hidden ||
			(cloak.hidden && !spotted) ||
			!canTarget(me) ||
			condition.breaking ||
			time.now() < leftAloneUntil
				? null
				: {
						id: myId,
						x: me.x,
						y: me.y,
						vx: me.vx,
						vy: me.vy,
						angle: me.angle,
						size: SHIPS[me.shipClass].stats.length,
						name: nameOf(myId),
						shield: condition.shield / (toughnessOf(ownShip).shield || 1),
						shielded: condition.shield > 0,
						jam: effectsOf(ownShip).jam,
						shipClass: me.shipClass,
						lit: shots.lit,
						hurt:
							condition.shield < toughnessOf(ownShip).shield * 0.97 ||
							condition.health < condition.hull,
						covers: (x: number, y: number) =>
							ships.covers(me, x - me.x, y - me.y, condition.shield > 0)
					};
		fightable = !!foe;
		if (foe && abilities.decoy) {
			const { x, y, vx, vy, angle } = abilities.decoy.ship;
			Object.assign(foe, { x, y, vx, vy, angle });
		}
		const settled = jump ? null : foe;
		if (others.length)
			showHits(
				otherShots.step(
					dt,
					others,
					(by) =>
						shots.ships
							.filter(({ id }) => id !== by)
							.map((ship) => ({
								...ship,
								hostile: combat.isAfter(ship.id, by),
								ally: combat.fliesFor(ship.id, by),
								lit: true
							})),
					(by) => (x, y) =>
						around.find(
							([id, ship]) =>
								id !== by && ships.covers(ship, x - ship.x, y - ship.y, shieldUp(id, ship))
						)?.[0] ?? null,
					scene.asteroids,
					ships
				)
			);
		const placed = defenses.placed(system);
		const angry = combat.angryFactions();
		showHits(defenses.step(placed, dt, scene.asteroids, ships, foe, angry));
		const fighting = around.filter(([id]) => traders.has(id));
		const staying = fighting.filter(([, ship]) => !ship.jumping);
		const hostile = regionOf(system.id)?.hostile;
		const unwanted = ignoredBy('pirates');
		if (hostile && settled && !inHyperspace && !atTruce('pirates') && !unwanted)
			combat.ambush(
				staying,
				{ ...settled, shipClass: me.shipClass },
				'pirates',
				hostile.ambush * dt
			);
		stepLaw(dt, staying, settled);
		scanTarget(dt);
		const craftChange = combat.takeCraftChange();
		if (craftChange) ownShip = withCraftLost(ownShip, (ownShip.craftLost ?? 0) + craftChange);
		combat.captains = [
			...others,
			...(gone || condition.derelict ? [] : [[myId, me] as [string, ShipState]])
		].flatMap(([id, { shipClass, landed, jumping, x, y }]) =>
			isFleetCaptain(shipClass) && !landed && !jumping && !fallen.has(id) ? [{ id, x, y }] : []
		);
		combat.carry(
			settled && !condition.derelict && !combat.spectated
				? {
						id: myId,
						ship: me,
						name: nameOf(myId),
						target: targetShip,
						lost: ownShip.craftLost
					}
				: null
		);
		combat.formation = options.current.formation;
		combat.strandedAt = strandedSpot;
		combat.discipline = options.current.discipline;
		combat.follow(
			combat.spectated ? [] : roster,
			{ ship: me, target: targetShip },
			port
				? 'port'
				: jump?.phase === 'arrive'
					? 'arriving'
					: jump || inHyperspace
						? 'away'
						: 'space'
		);
		combat.systemRadius = systemRadius(system);
		combat.feuds = !sandbox || !!sandboxNow?.law;
		showHits(combat.step(dt, fighting, foe, shots.flying(), scene.asteroids, ships));
		combat.keep((id) => traders.has(id));
		const lost = isUncharted(system.id);
		const lending = !!clipperRun(holdings);
		const raid = !!sandboxNow?.raid;
		const room = raid ? combat.squadsOut < HUNTER_RAID.squads : !combat.hunting;
		const arrival = hunted.step(
			dt,
			!!settled && !inHyperspace && !inArena && !lost && !lending && (!sandbox || raid) && room,
			!!hostile && !unwanted,
			raid,
			ratingOf(holdings.record).level
		);
		if (arrival) {
			const hunters = combat.hunt(arrival.squad, me, arrival.distance, arrival.patience);
			addLocalShips();
			for (const [id, ship] of hunters) dressNpc(id, ship.shipClass);
			const { behaviorClass, leader } = arrival.squad;
			const lone = behaviorClass === 'bounty-hunter';
			notify(lone ? `${leader.name} has come for you` : 'You are being hunted', 'alert');
		}
		if (inArena) stepArena(dt);
		else if (settled && !inHyperspace) {
			visitTime += dt;
			bringMissionShips();
			stepSiege();
			if (!sandbox || sandboxNow?.traffic) callWithJob(staying);
			greetPlayer(staying);
			listenToPrison(dt, staying);
		}
		stepHector(
			dt,
			staying,
			!!settled && !inHyperspace && !inArena && !lost && !lending && (!sandbox || hector.summoned)
		);
		stepHelpers(
			dt,
			staying,
			!!settled && !inHyperspace && !inArena && !lost && !condition.derelict
		);
		for (const event of combat.drain()) showCombatEvent(event);
	}

	/** Brings in the ships a mission is about once the pilot is in their system, and whoever a mission has set on the pilot. */
	function bringMissionShips() {
		if (visitTime < MISSION_SHIPS_WAIT) return;
		for (const { id, ships: wanted, shipsDone, hunter, hunterDone } of holdings.missions) {
			if (wanted && !shipsDone && wanted.system === system.id)
				bringSquad(`target:${id}`, wanted.squad, wanted.name, true);
			if (!hunter || hunterDone || isUncharted(system.id)) continue;
			if (!hunterPlans.has(id))
				hunterPlans.set(
					id,
					sandbox
						? visitTime + SANDBOX_HUNTER_WAIT
						: Math.random() < MISSION_HUNTER.chance
							? MISSION_HUNTER.wait[0] +
								Math.random() * (MISSION_HUNTER.wait[1] - MISSION_HUNTER.wait[0])
							: Infinity
				);
			if (visitTime >= hunterPlans.get(id)!)
				bringSquad(`hunter:${id}`, hunter.squad, hunter.name, false);
		}
		if (visitTime < GRUDGE_WAIT || isUncharted(system.id) || !isGrudgeDue(holdings)) return;
		if (questsHere.has('grudge:')) return;
		bringSquad('grudge:', GRUDGE.squad, GRUDGE.name, false);
		notify(`${GRUDGE.name} says Lucan Vey wants his Clipper back`);
		sendToServer({ type: 'mission', grudge: true });
	}

	/** Asks for a bout, which starts once the server has put the pilot in the arena's ship. */
	function askForBout(ship: ShipClassId) {
		if (loadingScreen.phase === 'off') ask({ type: 'arena', enter: ship });
	}

	function arenaNews(data: Extract<OrbitalVelocityServerMessage, { type: 'arena' }>) {
		if ('scores' in data) arenaScores = data.scores;
		else if ('over' in data) arenaResult = data.over;
		else {
			const { bout: now } = data;
			if (bout) notify(`Wave ${now.wave} cleared · ${now.score - bout.score} points`);
			else void enterArena();
			bout = now;
		}
	}

	/** Goes to another system behind the loading screen, with the ships that are wanted there built. */
	async function loadBehind(cover: Cover, next: StarSystem, classes: ShipClassId[]) {
		await cover.black;
		await Promise.all(classes.map((id) => ships.prepare(id)));
		for (prepare(next); !spare!.scene.ready; prepare(next)) {
			cover.report(spare!.scene.progress);
			await nextFrame();
		}
	}

	async function enterArena() {
		if (!port) return;
		waiting = { ship: ownShip, system, port, route, hires };
		arenaResult = null;
		const cover = loadingScreen.cover('Loading the arena');
		try {
			await loadBehind(cover, ARENA_SYSTEM, waveAt(1));
			if (!bout) return takeBack(waiting.ship);
			leavePort();
			leaveSystem();
			enterSystem(ARENA_SYSTEM);
			repair(null);
			Object.assign(me, { x: 0, y: 0, vx: 0, vy: 0, angle: 0 });
			shipScale = 1;
			waveOut = false;
			nextWave = ARENA.pause;
			sendToServer({ type: 'arena', began: true });
		} finally {
			cover.lift();
		}
	}

	/** Ends the bout and puts the pilot back in port, in their own ship. */
	async function leaveArena() {
		if (!inArena || leavingArena || !waiting) return;
		leavingArena = true;
		const { ship, system: back, port: place, route: planned, hires: crowd } = waiting;
		const cover = loadingScreen.cover(`Loading the ${back.name} system`);
		try {
			await loadBehind(cover, back, [ship.shipClass]);
			bout = null;
			sendToServer({ type: 'arena', leave: true });
			leaveSystem();
			enterSystem(back);
			takeBack(ship);
			spentRounds = [];
			condition.refuel(ownShip);
			const { id: landed, x, y } = place;
			Object.assign(me, { x, y, vx: 0, vy: 0, thrust: false, boost: false, retro: false, landed });
			shipScale = 0;
			port = place;
			portView = 'arena';
			hires = crowd;
			setRoute(planned, stops);
			sendToServer({ type: 'market' });
			waiting = null;
		} finally {
			cover.lift();
			leavingArena = false;
		}
	}

	/** Sends in the next wave when it's time, and blows up the ships of this one that have lost power. */
	function stepArena(dt: number) {
		if (waveOut)
			return combat.destroy(
				shown.flatMap(([id]) => (combat.downOf(id) === 'derelict' ? [id] : []))
			);
		if (!bout || leavingArena || condition.derelict) return;
		nextWave -= dt;
		waveIn = Math.max(0, Math.ceil(nextWave));
		if (waveIn) return;
		waveOut = true;
		traders.clear();
		const wave = bout.wave + 1;
		const arrived = combat.hunt(waveSquad(wave), me, ARENA.distance, undefined, {
			quest: `arena:${wave}`,
			stays: true
		});
		addLocalShips();
		for (const [id, ship] of arrived) dressNpc(id, ship.shipClass);
		for (const id of waveAt(wave + 1)) void ships.prepare(id);
	}

	/** The ship is put right again before the next wave, apart from some of the damage to its hull. */
	function waveCleared() {
		if (!bout) return;
		sendToServer({ type: 'arena', cleared: bout.wave + 1 });
		waveOut = false;
		nextWave = ARENA.pause;
		if (condition.derelict) return;
		const hull = condition.health / condition.hull;
		repair(null);
		condition.set({ hull: hull + (1 - hull) * ARENA.mended, fuel: 1 }, ownShip);
	}

	function bringSquad(quest: string, squad: string, name: string, stays: boolean) {
		if (questsHere.has(quest) || !isMissionSquad(squad)) return;
		questsHere.add(quest);
		const distance = HUNTER_DISTANCE[stays ? 1 : 0];
		const arrived = combat.hunt(MISSION_SQUADS[squad], me, distance, undefined, {
			quest,
			name,
			stays
		});
		if (!stays) notify(`You are being hunted by ${name}`, 'alert');
		addLocalShips();
		for (const [id, ship] of arrived) dressNpc(id, ship.shipClass);
	}

	/** One of the few ships with a job says so over the radio, once a visit. */
	function callWithJob(around: [string, ShipState][]) {
		if (!options.current.comms || jobCalled || radio.caller || visitTime < JOB_CALL_WAIT) return;
		if (cloak.hidden) return;
		const local = new Set(combat.locals().map(([id]) => id));
		const caller = around.find(
			([id, ship]) =>
				shipHasJob(id) &&
				!local.has(id) &&
				!combat.downOf(id) &&
				!combat.isHostile(id) &&
				!ship.jumping &&
				!ship.landed &&
				Math.hypot(ship.x - me.x, ship.y - me.y) < JOB_CALL_REACH
		);
		if (!caller) return;
		jobCalled = true;
		const line = JOB_CALLS[Math.floor(Math.random() * JOB_CALLS.length)];
		sendToServer({ type: 'mission', calling: caller[0] });
		const words = fill(line, { ship: SHIPS[shipClass].name });
		say(caller[0], nameOf(caller[0]), words, ENCOUNTERS.call);
	}

	/** Whether the ship that's hailing the pilot has left, or is in no state to talk. */
	const callerGone = (id: string) =>
		silent(id) || combat.isHostile(id) || outOfTouch.shown(id) < 0.4;

	/** Whether a ship can't answer the radio, or not anymore. */
	const isMerchant = (id: string) => traders.get(id)?.pilot === MERCHANT;

	const silent = (id: string) => inHyperspace || !traders.has(id) || !!combat.downOf(id);

	/** Switches whether ships that nobody is playing may hail the pilot or say hello. */
	function setComms(comms: boolean) {
		options.change({ comms }, false);
		if (!comms) radio.endHail();
	}

	/** Targets the ship that's hailing the pilot and opens the channel to it. */
	function answerHail() {
		const { caller } = radio;
		if (!caller) return;
		aimAtSpeaker(caller);
		if (targetShip === caller) hailTarget();
	}

	/** A named pilot nearby says hello, unless there's fighting going on. */
	function greetPlayer(around: [string, ShipState][]) {
		if (!options.current.comms || cloak.hidden) return;
		if (visitTime < nextGreeting || around.some(([id]) => combat.isHostile(id))) return;
		for (const [id, ship] of around) {
			const pilot = SPECIAL_PILOTS.find((one) => one.id === traders.get(id)?.pilot);
			if (!pilot || combat.downOf(id) || unseen(id)) continue;
			if (Math.hypot(ship.x - me.x, ship.y - me.y) > GREETING.reach) continue;
			if (Date.now() - (greeted.get(pilot.id) ?? -Infinity) < GREETING_AGAIN) continue;
			greeted.set(pilot.id, Date.now());
			nextGreeting = visitTime + GREETING.gap;
			const words = { player: nameOf(myId), ship: SHIPS[shipClass].name };
			say(id, nameOf(id), fill(pilot.opener, words));
			return;
		}
	}

	/** Passes on what the watch post and the guards say in a system with a prison colony. */
	function listenToPrison(dt: number, around: [string, ShipState][]) {
		const prison = prisonIn(system.id);
		if (!prison) return;
		const planet = system.objects.find(({ id }) => id === prison.object);
		const isGuard = (id: string) => {
			const { behaviorClass, name } = traders.get(id) ?? {};
			return (
				behaviorClass === 'patrol' || behaviorClass === 'navy' || name === PRISON_TRANSPORT.name
			);
		};
		const call = prisonWatch.step(dt, {
			quiet:
				options.current.comms &&
				!cloak.hidden &&
				!radio.caller &&
				!combat.hunting &&
				!around.some(([id]) => combat.isHostile(id)),
			colony:
				planet && !planet.landable ? { distance: howFar(planet), radius: planet.radius } : null,
			guards: around.flatMap(([id, ship]) =>
				factions.get(id) === prison.faction &&
				isGuard(id) &&
				!combat.downOf(id) &&
				!unseen(id) &&
				howFar(ship) < PRISON_RADIO.reach
					? [id]
					: []
			)
		});
		if (!call) return;
		if (call.from) return say(call.from, nameOf(call.from), call.text);
		const post = system.objects.find(
			(place) => place.kind === 'station' && place.stationClass === 'fortress' && !place.landable
		);
		if (!post) return;
		const helmet = crewHelmet(post.id, prison.faction);
		time.hear(`${post.name}: ${call.text}`);
		radio.add({
			speaker: `port:${post.id}`,
			name: post.name,
			text: call.text,
			color: toHex(FACTIONS[prison.faction].color),
			hostile: false,
			helmet: () => helmetPictures.of(helmet)
		});
	}

	const hectorSays = (line: string) =>
		fill(line, {
			player: nameOf(myId),
			ship: SHIPS[shipClass].name,
			day: String(hector.day()),
			trial: String(TRIAL_DAYS)
		});

	/** Cap'n Hector finds the pilot, calls them about registering, and leaves. */
	function stepHector(dt: number, around: [string, ShipState][], out: boolean) {
		const { comms } = options.current;
		const id = hector.ship;
		const ship = shown.find(([other]) => other === id)?.[1];
		const quiet =
			!combat.hunting && !radio.caller && !around.some(([other]) => combat.isHostile(other));
		const cue = hector.step(dt, {
			free: comms && out && !condition.derelict && quiet && (!panel || panel === 'sandbox'),
			distance: ship ? howFar(ship) : null,
			talking: panel === 'hail' && !!id && hail?.id === id
		});
		if (!cue) return;
		if (cue === 'arrive') {
			const pilot = SPECIAL_PILOTS.find((one) => one.id === HECTOR)!;
			hector.ship = combat.visit(pilot, me, HECTOR_DISTANCE, HECTOR_SHRUGS);
			arrivals.entered(hector.ship, pilot.name);
			greeted.set(pilot.id, Date.now());
			addLocalShips();
			ships.dress(hector.ship, specialLook(pilot.id)!);
			return;
		}
		if (!id) return;
		if (cue === 'call') {
			if (comms) say(id, nameOf(id), hectorSays(hectorCall(hector.day())), HECTOR_CALL);
			return;
		}
		if (comms && cue !== 'answered') say(id, nameOf(id), hectorSays(HECTOR_SAYS[cue]));
		if (radio.caller === id) radio.endHail();
		combat.dismiss(id);
	}

	const helperLine = (kind: Exclude<keyof typeof HELP_SAYS, 'hailed' | 'shown' | 'fueled' | 'fine'>) => {
		const lines = HELP_SAYS[kind];
		return fill(lines[Math.floor(Math.random() * lines.length)], { player: nameOf(myId) });
	};

	/** Ships that see the pilot in trouble and come to help, patrols that look for the lost, and captains who turn up in a fight. */
	function stepHelpers(dt: number, around: [string, ShipState][], out: boolean) {
		const { comms } = options.current;
		const helper = helpers.ship;
		const ship = shown.find(([id]) => id === helper)?.[1];
		const foes = siege ? [] : combat.attackers();
		const most = toughnessOf(ownShip);
		const usual = !sandbox || !!sandboxNow?.law;
		const rules = factionOf(system);
		const cue = helpers.step(dt, {
			free: out && !siege && (usual || helpers.summoned || !!helper),
			cloaked: cloak.on,
			foes: foes.map(({ faction }) => faction),
			attacked: usual && foes.some(({ provoked }) => !provoked),
			shield: most.shield ? condition.shield / most.shield : 1,
			hull: condition.hull ? condition.health / condition.hull : 1,
			dry: !condition.canJump,
			adrift:
				comms &&
				regionOf(system.id)?.kind === 'core' &&
				!!rules &&
				rules !== 'pirates' &&
				(holdings.standing[rules] ?? 0) >= 0 &&
				system.objects.every((object) => howFar(object) - object.radius > LOST.far),
			standing: holdings.standing,
			around: usual
				? around.flatMap(([id, state]) => {
						const behaviorClass = traders.get(id)?.behaviorClass;
						const distance = howFar(state);
						if (distance > AID.reach || !behaviorClass || state.landed || !combat.isFree(id))
							return [];
						return [{ id, distance, faction: factions.get(id), behaviorClass }];
					})
				: [],
			distance: ship && helper && !combat.downOf(helper) ? howFar(ship) : null,
			talking: panel === 'hail' && !!helper && hail?.id === helper
		});
		if (cue) takeHelp(cue);
	}

	function takeHelp(cue: HelpCue) {
		const { comms } = options.current;
		const tell = (id: string, text: string, hails = 0) => {
			if (comms) say(id, nameOf(id), text, hails);
		};
		if (cue.do === 'guardian') {
			const { pilot } = cue;
			const id = combat.visit({ ...pilot, behaviorClass: 'guardian' }, me, GUARDIAN.arrives);
			combat.defend(id, me);
			arrivals.entered(id, pilot.name);
			greeted.set(pilot.id, Date.now());
			addLocalShips();
			ships.dress(id, specialLook(pilot.id)!);
			const words = { player: nameOf(myId), ship: SHIPS[shipClass].name };
			tell(id, fill(pilot.opener, words));
			return;
		}
		if (cue.do === 'patrol') {
			const { ship, name } = LOST;
			const faction = factionOf(system) ?? 'white';
			const who = { name, ship, faction, behaviorClass: 'rescue' as const };
			const id = combat.visit(who, me, LOST.arrives);
			helpers.comes(id, 'patrol');
			addLocalShips();
			dressNpc(id, ship);
			return;
		}
		if (cue.do === 'defend') {
			for (const [id, ship] of shown) if (cue.ids.includes(id)) combat.defend(id, ship);
			combat.speakUp(cue.ids[0]);
			const { length } = cue.ids;
			return notify(
				length === 1
					? `${nameOf(cue.ids[0])} is coming to your defense`
					: `${length} ships are coming to your defense`
			);
		}
		const { id } = cue;
		if (cue.do === 'supply') {
			const ship = shown.find(([other]) => other === id)?.[1];
			if (ship) combat.approach(id, ship);
			tell(id, helperLine(cue.what));
			return;
		}
		if (cue.do === 'give') {
			const fueled = !condition.canJump;
			if (fueled) takeFuel();
			condition.set({ shield: 1 }, ownShip);
			const patched = condition.health < condition.hull * 0.98;
			if (patched)
				condition.health = Math.min(condition.hull, condition.health + condition.hull * PATCHED);
			const did = [
				...(fueled ? ['gives you a jump’s worth of fuel'] : []),
				'charges your shield',
				...(patched ? ['patches your hull'] : [])
			];
			notify(`${nameOf(id)} ${new Intl.ListFormat('en-GB').format(did)}`);
			tell(id, helperLine('given'));
			return;
		}
		if (cue.do === 'call') return tell(id, helperLine('lost'), LOST.waits);
		if (cue.why === 'sorted' || cue.why === 'away' || cue.why === 'ignored')
			tell(id, helperLine(cue.why));
		if (radio.caller === id) radio.endHail();
		combat.dismiss(id);
	}

	const takeFuel = () =>
		(condition.fuel = Math.min(fuelCapacityOf(ownShip), condition.fuel + JUMP_FUEL));

	function rescueOptions(): HailOption[] {
		const answer = (text: string) => {
			if (hail) hail = { ...hail, text, options: rescueOptions() };
		};
		const [closest] = system.objects
			.filter(({ landable, gateway }) => landable && !gateway)
			.toSorted((a, b) => howFar(a) - howFar(b));
		const options: HailOption[] = [];
		if (closest && target !== closest)
			options.push({
				label: 'Which way is the closest port?',
				icon: 'talk',
				mood: 'friendly',
				note: 'They mark it for you',
				action: () => {
					aimAt(closest);
					answer(fill(HELP_SAYS.shown, { port: closest.name }));
				}
			});
		if (!helpers.fueled && condition.fuel <= fuelCapacityOf(ownShip) - JUMP_FUEL)
			options.push({
				label: 'Ask for some fuel · free',
				icon: 'liquids',
				mood: 'friendly',
				note: 'A jump’s worth',
				action: () => {
					takeFuel();
					helpers.fueled = true;
					answer(HELP_SAYS.fueled);
				}
			});
		options.push({
			label: 'I’m fine, thanks',
			calm: true,
			mood: 'friendly',
			action: () => {
				if (hail) hail = { ...hail, text: HELP_SAYS.fine, options: [] };
			}
		});
		return options;
	}

	function hectorOptions(): HailOption[] {
		const answer = (line: string, options: HailOption[] = []) => {
			if (hail) hail = { ...hail, text: hectorSays(line), options };
		};
		const register: HailOption = {
			label: 'Register · free',
			calm: true,
			icon: 'held',
			mood: 'friendly',
			note: 'Hector stops asking',
			action: () => {
				hector.register();
				answer(HECTOR_SAYS.registered);
			}
		};
		const later: HailOption = {
			label: 'Not yet',
			calm: true,
			action: () => answer(HECTOR_SAYS.later)
		};
		const why: HailOption = {
			label: 'Why do you ask?',
			calm: true,
			action: () => answer(HECTOR_SAYS.why, [register, later])
		};
		return hector.registered ? [] : [register, later, why];
	}

	/** What becomes of a mission when the ships it brought in are destroyed. */
	function questEvent(quest: string, what: 'cleared' | 'leader') {
		if (quest.startsWith('siege:')) return siegeEvent(what);
		if (quest === 'grudge:') {
			if (what === 'leader') notify('Lucan Vey won’t be sending anybody else');
			return;
		}
		if (quest.startsWith('arena:')) return what === 'cleared' ? waveCleared() : undefined;
		const at = quest.indexOf(':');
		const role = quest.slice(0, at);
		const mission = holdings.missions.find(({ id }) => id === quest.slice(at + 1));
		if (!mission) return;
		if (role === 'hunter') {
			if (what !== 'leader' || !mission.hunter) return;
			if (mission.hunter.returns)
				return notify(`${mission.hunter.name} has lost this lot, but there are more of them`);
			sendToServer({ type: 'mission', hunter: mission.id });
			notify(`${mission.hunter.name} won’t be coming after you again`);
		} else if (mission.ships?.goal === 'destroy') {
			if (what === 'cleared') sendToServer({ type: 'mission', ships: mission.id });
		} else if (what === 'leader' && !mission.shipsDone)
			sendToServer({ type: 'mission', ships: mission.id, lost: true });
	}

	/**
	 * Puts what a ship says over the radio in the comm box, with their helmet. With `hails` the ship
	 * is hailing the pilot, and waits that many seconds for an answer.
	 */
	function say(id: string, name: string, text: string, hails = 0) {
		time.hear(`${name}: ${text}`);
		const ship = shown.find(([other]) => other === id)?.[1];
		const faction = factions.get(id);
		const scanned = effectsOf(ownShip).scanFaction && !malfunctions.down('scanners');
		const voice = traders.has(id) ? voiceFor(id) : null;
		if (voice && voice.common !== 'fluent') meetLanguage(voice.language);
		const call: RadioCall = {
			speaker: id,
			name,
			known: knownAs(id),
			text: heardText(text, voice, voice ? (holdings.languages[voice.language] ?? 0) : 0),
			color: scanned && faction ? toHex(FACTIONS[faction].color) : undefined,
			hostile: combat.isHostile(id),
			portrait: ship && (() => wires.ship(ship.shipClass, ships.lookOf(id, ship.shipClass))),
			helmet: headOf(id)
		};
		if (hails) radio.hail(call, hails * 1000);
		else radio.add(call);
	}

	/** What whoever flies a ship wears, if there's anyone aboard. */
	function helmetFor(id: string) {
		const ship = shown.find(([other]) => other === id)?.[1];
		if (!ship || !crewOf(ship.shipClass)) return undefined;
		const pilot = SPECIAL_PILOTS.find((one) => one.id === traders.get(id)?.pilot);
		if (pilot) return pilot.helmet;
		const escort = escortFor(id);
		return escort
			? crewHelmet(escort.look, escort.faction, escort.shipClass)
			: crewHelmet(id, factions.get(id), ship.shipClass);
	}

	function headOf(id: string) {
		const helmet = helmetFor(id);
		return helmet && (() => helmetPictures.of(helmet));
	}

	/** Gives the ships that are only flown here their names and factions, as the server doesn't send them. */
	function addLocalShips() {
		for (const [id, { name, pilot, faction, behaviorClass }] of combat.locals()) {
			if (!traders.has(id)) traders.set(id, { name, pilot, behaviorClass });
			if (faction && !factions.has(id)) factions.set(id, faction);
		}
	}

	/** Whether this browser moves a ship, so it goes on without the server. */
	const flownHere = (id: string) => combat.flies(id) && !combat.isRemote(id);

	/** Whether the server flies a ship that isn't in a fight, so how smooth it looks matters most. */
	const atPeace = (id: string) => traders.has(id) && !combat.flies(id);

	/** Works out which ships are around and where, the largest first so that small ones are drawn over them. */
	function findShips(dt: number, now: number) {
		const seen = combat.place([...others.positions(now, atPeace)]).filter(([id, ship]) => {
			if (fallen.get(id) === 'gone' || !outOfTouch.see(id, flownHere(id))) return false;
			if (sendsShuttle(SHIPS[ship.shipClass])) {
				docking.set(id, 1);
				followShuttle(id, ship);
				return true;
			}
			const was = docking.get(id) ?? (ship.landed ? 0 : 1);
			const seconds = traders.has(id) ? TRADER_LANDING_SECONDS : LANDING_SECONDS;
			const change = (ship.landed ? -dt : dt) / seconds;
			const scale = Math.max(0, Math.min(1, was + change));
			docking.set(id, scale);
			return scale > 0.01;
		});
		// The largest go at the bottom, so small ships always pass over big ones.
		shown = seen.sort(([, one], [, other]) => lengthOf(other) - lengthOf(one));
		stepNpcCloaks(dt);
		stepMist(dt);
	}

	const hundredths = (value: number) => Math.round(value * 100) / 100;

	/** Sends the server the ship as it is, if it's time to. `changed` doesn't wait with a landing or a jump. */
	let tellShip: (now: number, changed?: boolean) => void = () => {};

	/** The game's clock, which is only sped up, paused or run ahead on the dev machine. */
	const time = new TimeControl({
		advance(dt) {
			moveObjects(system.objects, time.date());
			step(dt);
			shoot(dt);
			findShips(dt, performance.now());
			jumpOuts.step(dt);
			showDamage(dt);
			// The server has to hear of every landing and jump, even of those that are over before the next frame.
			tellShip(performance.now(), true);
		},
		report: () => ({
			player: {
				ship: me.shipClass,
				state: condition.breaking ? 'breaking up' : condition.derelict ? 'no power' : 'fine',
				shield: hundredths(condition.shield / (toughnessOf(ownShip).shield || 1)),
				hull: hundredths(condition.health / (condition.hull || 1)),
				fuel: Math.round(condition.fuel),
				heat: hundredths(heatShare(condition.heat)),
				x: Math.round(me.x),
				y: Math.round(me.y),
				speed: Math.round(Math.hypot(me.vx, me.vy))
			},
			standing: combat.standing(),
			ships: combat.roster()
		}),
		standing: () => combat.standing(),
		spawn: spawnShips,
		reset(placed) {
			clearSandboxShips();
			placeSandboxShips((placed && sandboxNow?.ships) || [], []);
			repair(null);
			condition.refuel(ownShip);
			Object.assign(me, { vx: 0, vy: 0 });
		},
		spectate: (on) => (combat.spectated = on),
		waiting: () => (!!jump?.waiting || !!gateAhead) && !!spare && !spare.scene.ready
	});
	let timeNote = $derived(
		time.busy
			? ' · running ahead'
			: time.speed === 1
				? ''
				: time.speed
					? ` · ${time.speed}× speed`
					: ' · paused'
	);

	const loaded = Promise.withResolvers<void>();
	$effect(() => {
		if (loading === null) loaded.resolve();
	});

	/** An object here by its ID or its name. */
	function objectCalled(name: string): SystemObject {
		const found = system.objects.find((object) => object.id === name || object.name === name);
		if (found) return found;
		const known = system.objects.map(({ id }) => id).join(', ');
		throw new Error(`Nothing here is called "${name}". There are: ${known}`);
	}

	const howFar = ({ x, y }: { x: number; y: number }) => Math.round(Math.hypot(x - me.x, y - me.y));

	/** Everything a player could read off the screen, for `playtest`. */
	function lookAround() {
		const { credits, cargo, missions, day, standing, licenses } = holdings;
		const user = page.data.user as PublicUser | null;
		return {
			/** Whether this pilot's progress is kept, rather than that of a guest or a try. */
			saved: !!user && !user.anonymous && !sandbox && !trial,
			speed: time.speed,
			system: system.id,
			port: port?.id ?? null,
			...time.report(),
			ships: shown.map(([id, ship]) => ({
				id,
				name: nameOf(id),
				ship: ship.shipClass,
				faction: factions.get(id) ?? null,
				hostile: combat.isHostile(id),
				ally: combat.isEscort(id),
				down: combat.downOf(id),
				...combat.conditionOf(id),
				away: howFar(ship)
			})),
			target: targetShip ?? target?.id ?? null,
			adrift: crates.crates.map((crate) => ({
				good: crate.good,
				spare: crate.spare,
				find: crate.find,
				tons: crate.tons,
				x: Math.round(crate.x),
				y: Math.round(crate.y),
				away: howFar(crate),
				targeted: crate === targetCrate
			})),
			wrecks: hulks.all.map(({ id, info, ship }) => ({
				id,
				ship: info.shipClass,
				left: salvageLeft(info),
				old: !!info.old,
				tow: info.tow ?? null,
				x: Math.round(ship.x),
				y: Math.round(ship.y),
				away: howFar(ship),
				targeted: id === targetHulk
			})),
			objects: system.objects.map(({ id, name, kind, landable, gateway, ...at }) => ({
				id,
				name,
				kind,
				landable: !!landable,
				gateway: !!gateway,
				away: howFar(at)
			})),
			links: system.links,
			pilot: { credits, day, cargo, licenses, standing },
			missions: missions.map(({ id, title, to, back, deadline, loaded, visited }) => ({
				id,
				title,
				to,
				back,
				deadline,
				loaded,
				visited
			})),
			market: market && {
				prices: Object.fromEntries((market.prices ?? []).map(({ good, price }) => [good, price])),
				offers: [...market.offers, ...market.bar].map(
					({ id, title, to, pay, source, jumps, sizeClass }) => ({
						id,
						title,
						to,
						pay,
						source,
						jumps,
						sizeClass
					})
				)
			},
			death: death && { pod: !!death.pod, gone: death.gone, report: deathReport },
			hail: hail && {
				from: hail.name,
				text: hail.text,
				offer: hail.offer?.id,
				options: hail.options?.map(({ label }) => label) ?? []
			},
			event: eventShown,
			refused,
			heard: time.heard
		};
	}

	/** Plays the game from the browser's console, such as `await playtest.land('orb-station')`. */
	$effect(() => {
		if (!rights.edit) return;
		const commands = untrack(() =>
			playtest({
				time,
				sandbox,
				me,
				async begin() {
					if (!started && !startWhenReady) startGame();
					await loaded.promise;
					while (!started || (session && !sandboxNow))
						await new Promise((resolve) => setTimeout(resolve, 50));
					if (intro) finishIntro('port', false);
					if (menuOpen) closeMenu();
				},
				look: lookAround,
				system: () => system.id,
				port: () => port?.id ?? null,
				served: () => !!port && market?.port === port.id,
				answers: () => serverAnswers,
				refused: () => refused,
				steer(to, landThere) {
					const object = typeof to === 'string' ? objectCalled(to) : null;
					const place = object ?? (to as { x: number; y: number });
					if (object) aimAt(object);
					const room = object && landThere ? landingRoom(SHIPS[shipClass], object) : 0;
					autopilot = new Autopilot(place, landThere, room);
					return object?.id ?? null;
				},
				underWay: () => !!autopilot || !!shuttle,
				takeOff: () => port && land(),
				course(id) {
					if (!findSystem(id)) throw new Error(`No system "${id}"`);
					if (id === system.id) return [];
					courseTo(id);
					return legs.map((next) => next.id);
				},
				jumpPlace(room) {
					const range = jumpDistanceOf(ownShip);
					const heavy = heavyAround();
					if (!distanceToJumpRange(system, me, range, heavy)) return null;
					return clearPlace(system, me, Math.atan2(me.x, -me.y), range, room, heavy);
				},
				jump() {
					onward = false;
					startJump();
				},
				jumping: () => !!jump || !!gateAhead,
				aim: aimAtShip,
				quarry() {
					const ship = inReach().find(([id]) => id === targetShip)?.[1];
					if (!ship || !targetShip || combat.downOf(targetShip)) return null;
					return { x: ship.x, y: ship.y, vx: ship.vx, vy: ship.vy, reach: lengthOf(ship) / 2 };
				},
				nextHostile() {
					const [closest] = inReach()
						.filter(([id]) => combat.isHostile(id) && !combat.downOf(id) && !unseen(id))
						.sort(([, a], [, b]) => howFar(a) - howFar(b));
					if (closest) aimAtShip(closest[0]);
				},
				gun() {
					const guns = weaponsOn(ownShip).filter(({ mount }) => mount !== 'secondary');
					const { weapon } = guns.find(({ mount }) => mount === 'gun') ?? guns[0] ?? {};
					if (!weapon) return { speed: 1000, reach: 0 };
					return { speed: weapon.speed, reach: weapon.reach ?? weapon.speed * weapon.life };
				},
				press(key, down) {
					if (key === 'boost' && down && !keys.boost) boost();
					if (key in keys) keys[key as keyof typeof keys] = down;
					else {
						const slot = Number(key) - 1;
						if (kit && down !== !!slotsHeld[slot]) pressAbility(slot, down);
						slotsHeld[slot] = down;
					}
				},
				release: releaseKeys,
				respawn,
				destroy: destroyOwn,
				hail: hailTarget,
				summonHector: () => hector.summon(),
				answer(label) {
					const option = hail?.options?.find((one) => one.label === label);
					if (!option) throw new Error(`Nobody was asked "${label}"`);
					option.action();
				},
				send: ask
			})
		);
		const console = window as unknown as { playtest?: typeof commands };
		console.playtest = commands;
		return () => {
			time.stop();
			delete console.playtest;
		};
	});

	function runAhead(order: RunOrder) {
		time.run(order).catch((err: Error) => notify(err.message, 'alert'));
	}

	/** Smoke, fire and pieces coming off for every damaged ship, the own one included, and the end of those that break up. */
	function showDamage(dt: number) {
		for (const [id, ship] of shown) {
			if (fallen.get(id) === 'breaking') wrecks.show(id, ship, 0, 'wrecked');
			if (!traders.has(id)) continue;
			const down = combat.downOf(id);
			const hurt = combat.conditionOf(id);
			if (down || hurt) wrecks.show(id, ship, hurt?.hull ?? 1, down);
		}
		if (myId && !port && (!jump || jump.preparing) && !death?.gone) {
			const down = condition.breaking ? 'wrecked' : condition.derelict ? 'derelict' : null;
			wrecks.show(myId, me, condition.health / (condition.hull || 1), down);
		}
		for (const id of wrecks.step(dt, effects)) {
			if (id === myId) {
				death?.blast();
			} else if (fallen.has(id)) {
				fallen.set(id, 'gone');
			} else {
				const escort = combat.wingmateOf(id);
				if (!lostElsewhere.has(id) && !combat.isRemote(id)) spillCargo(id);
				combat.destroyed(id);
				if (escort) loseEscort(escort, 'was destroyed');
			}
		}
	}

	/** Shows what a ship said on the radio, or the flash of one jumping in or out. */
	function showCombatEvent(event: CombatEvent) {
		if (event.kind === 'launched') {
			addLocalShips();
			const special = specialLook(traders.get(event.id)?.pilot ?? '');
			if (special) ships.dress(event.id, special);
			else dressNpc(event.id, event.ship.shipClass, false, event.look);
			if (towFor(event.id)?.hooked === false) {
				if (!target && !targetShip) aimAtShip(event.id);
				notify(`${nameOf(event.id)} is adrift close by. Fly up to it and attach a tow line (B)`);
			}
			return;
		}
		if (event.kind === 'taken') {
			wrecks.forget(event.id);
			return;
		}
		if (event.kind === 'restarted') {
			wrecks.forget(event.id);
			notify(`${titleOf(event.id)} has the power back on`);
			return;
		}
		if (event.kind === 'jumped') {
			const { x, y, heading, length, id, shipClass } = event;
			jumpOuts.add(x, y, heading, length, JUMP_OUT_COLOR);
			if (shipClass) jumpRipples.leave(x, y, shipClass);
			if (id && traders.get(id)?.pilot) arrivals.left(id, nameOf(id));
			return;
		}
		if (event.kind === 'disabled') {
			if (combat.wingmateOf(event.id))
				notify(
					`${escortFor(event.id)?.kind === 'mission' ? '' : 'Your escort '}${nameOf(event.id)} has lost power`,
					'alert'
				);
			else if (!event.aside) notify(`${titleOf(event.id)} has lost power`);
			return;
		}
		if (event.kind === 'felled') {
			const wrecked = event.down === 'wrecked';
			record(wrecked ? 'destroyed' : 'disabled', factions.get(event.id), event.shipClass);
			if (!wrecked) condition.rewardKill();
			if (wrecked) afterKill(event.id);
			return;
		}
		if (event.kind === 'breaks') {
			const lost = !lostElsewhere.has(event.id) && !combat.isCraft(event.id) && lostShip(event.id);
			if (lost) sendToServer({ type: 'breakup', ...lost });
			return;
		}
		if (event.kind === 'quest') return questEvent(event.quest, event.what);
		if (event.kind === 'escort') {
			const craft = event.fighters ? 'Fighters' : 'Drones';
			reply(event.out ? `${craft} launched` : `${craft} called back`);
			return;
		}
		if (!inArena) say(event.id, event.name, event.text);
	}

	/** What shots throw up where they land, the light of shields that stopped them, and dust off rocks. */
	/** The heat of a shield's zones to draw, or null when none is warm enough to show. */
	const heatOf = (strain: ShieldStrain | null) =>
		strain && isStrained(strain) ? strain.heat : null;

	const weaponName = (id: WeaponId) =>
		Object.values(OUTFITS).find(({ weapon }) => weapon === id)?.name ?? id.replaceAll('-', ' ');

	/** Who fired something at the own ship, by the ship's or turret's ID. */
	function sourceOf(id?: string): DamageSource {
		if (!id) return { name: 'Stray fire', detail: '' };
		const guard = defenses.placed(system).find((one) => one.id === id);
		if (guard) return { name: 'Defense turret', detail: FACTIONS[guard.turret.faction].name };
		const ship = shown.find(([other]) => other === id)?.[1];
		const faction = factions.get(id);
		return {
			name: nameOf(id) || 'Someone unknown',
			detail: [ship && SHIPS[ship.shipClass].name, faction && FACTIONS[faction].name]
				.filter(Boolean)
				.join(' · '),
			...(ship && { shipClass: ship.shipClass })
		};
	}

	/** When the server was last told about a fight, a blast or a knock that missions go by, in ms. */
	let toldOf = { fought: -Infinity, blown: -Infinity, bumped: -Infinity };

	/** Tells the server about something that happened to the missions, no more than once a second. */
	function tellMissions(what: keyof typeof toldOf) {
		const now = performance.now();
		if (now - toldOf[what] < 1000) return;
		toldOf[what] = now;
		if (what === 'blown') sendToServer({ type: 'mission', blown: true });
		else if (what === 'bumped') sendToServer({ type: 'mission', bumped: true });
		else sendToServer({ type: 'mission', fought: true });
	}

	/** How long a pilot counts as in combat after the last hit, or after nobody is fighting them anymore. */
	const COMBAT_MS = 5000;
	let combatUntil = 0;
	let inCombat = $state(false);

	/** Any ship that's fighting the pilot keeps them in combat, and so does every hit between them and another ship. */
	function watchCombat() {
		const engaged = inReach().some(
			([id]) => combat.isHostile(id) && !combat.downOf(id) && !combat.isRunning(id)
		);
		if (engaged) combatUntil = time.now() + COMBAT_MS;
		inCombat = time.now() < combatUntil;
	}

	/** There was a shot between the own ship and another, which some passengers mind. */
	function sawFight() {
		combatUntil = time.now() + COMBAT_MS;
		const upset = (mission: Mission) =>
			(mission.loaded && mission.calm && !mission.disturbed) || minds(mission, 'fight');
		if (holdings.missions.some(upset)) tellMissions('fought');
	}

	/** The ship and its hull a moment ago, to notice damage by. */
	let hullBefore = { shipClass: '', health: 0 };

	/** The sight that tourists aboard are looking at, and for how many seconds. */
	let viewing = { id: '', seconds: 0 };

	/** Lets tourists look at a sight for as long as the ship is close to it, and tells the server once they have. */
	function showSights(dt: number) {
		const left = holdings.missions.flatMap(sightsLeft).filter((stop) => stop.system === system.id);
		const sight =
			!port &&
			system.objects.find(
				({ id, x, y, radius }) =>
					left.some(({ object }) => object === id) &&
					Math.hypot(x - me.x, y - me.y) < radius + TOURS.near
			);
		if (!sight) return void (viewing = { id: '', seconds: 0 });
		if (viewing.id !== sight.id) {
			viewing = { id: sight.id, seconds: 0 };
			const guide = holdings.missions.find(
				(mission) =>
					mission.escorts && sightsLeft(mission).some(({ object }) => object === sight.id)
			);
			notify(
				`${guide?.escorts ? `${namesOf(guide.escorts)} is taking readings of` : 'Your passengers are looking at'} ${sight.name}. Stay close for a few seconds`
			);
		}
		viewing.seconds += dt;
		if (viewing.seconds < TOURS.seconds) return;
		viewing.seconds -= 2;
		sendToServer({ type: 'mission', sight: sight.id });
	}

	/** Sets off volatile cargo once the hull takes damage, and takes a good part of the hull with it. Tourists mind too. */
	function checkCargo() {
		const { shipClass } = ownShip;
		const struck =
			hullBefore.shipClass === shipClass && condition.health < hullBefore.health - 0.01;
		if (struck && !port && !death) {
			if (holdings.missions.some((mission) => minds(mission, 'hull'))) tellMissions('bumped');
			const volatile = holdings.missions.some(
				({ loaded, cargo }) => loaded && cargo?.kind === 'goods' && cargo.trait === 'volatile'
			);
			if (volatile && performance.now() - toldOf.blown > 3000) {
				tellMissions('blown');
				const { shield, health } = condition;
				condition.shield = 0;
				condition.health = Math.max(0, health - condition.hull * VOLATILE_BLAST);
				damageLog.accident('Volatile cargo', shield, health - condition.health);
				wrecks.boom(effects, me.x, me.y, lengthOf(me), me.vx, me.vy);
				notify('The volatile cargo went off', 'alert');
			}
		}
		hullBefore = { shipClass, health: condition.health };
	}

	/** The zone of a ship's shield that a hit at (`x`, `y`) in the system lands on. */
	const zoneOf = (ship: ShipState, x: number, y: number) =>
		zoneAt(...onShip(ship.angle, lengthOf(ship) / 2, x - ship.x, y - ship.y));

	/** Whether one of the pilot's own craft has anything for a repair beam to mend. */
	function needsMending(id: string): boolean {
		const left = combat.conditionOf(id);
		return !!left && (left.shield < 0.97 || left.hull < 1);
	}

	/** Shows where a shot landed that another player's browser works out. */
	function showSeenHit(hit: ShotHit) {
		const { x, y, rock, weapon, share, ship: id } = hit;
		if (!weapon.damage.shield && !weapon.damage.hull) return;
		if (rock) {
			showImpact(effects, hit, 'rock');
			dustOff(rock, { x, y }, 0.06);
			return;
		}
		const struck = shown.find(([other]) => other === id)?.[1];
		const on = id && struck && shieldUp(id, struck) ? 'shield' : 'hull';
		if (id && struck && on === 'shield')
			ships.hitShield(id, struck, x - struck.x, y - struck.y, 0.5 + share / 2, weapon);
		showImpact(effects, hit, on);
		flares.add(hit, on);
	}

	/** Targets a ship that hit the own ship, if nothing is targeted yet. */
	function aimBack(id: string) {
		if (target || targetShip || targetCrate || targetHulk) return;
		if (!combat.isHostile(id) || combat.downOf(id) || unseen(id)) return;
		const ship = shown.find(([other]) => other === id)?.[1];
		if (ship && canTarget(ship)) aimAtShip(id);
	}

	/** Shows where shots landed. `own` ones count toward the pilot's record. */
	function showHits(hits: ShotHit[], own = false) {
		for (const hit of hits) {
			const { x, y, rock, weapon, broke, share } = hit;
			if (hit.seen) {
				showSeenHit(hit);
				continue;
			}
			if (hit.ship) time.hit(weapon.id);
			if (hit.hauls && weapon.salvage) {
				const hulk = hulks.withId(workedHulk);
				const bites =
					weapon.shot === 'grab' ? ships.burns(myId, me).filter(({ biting }) => biting) : null;
				const bite = bites?.[Math.floor(Math.random() * bites.length)]?.at;
				const at = bite ? { x: me.x + bite[0], y: me.y + bite[1] } : bites ? null : hit;
				if (!own || !hulk) continue;
				hulks.cut(hulk, weapon.salvage.tons, at, effects);
				if (weapon.salvage.draws && !hulk.info.tow) {
					const { ship } = hulk;
					const gap = Math.hypot(ship.x - me.x, ship.y - me.y) - (lengthOf(ship) + lengthOf(me)) / 2;
					const masses = { own: massOf(ownShip), hulk: hulkMass(hulk.info) };
					drawIn(ship, me, gap, weapon.reload, masses);
				}
				if (!target && !targetShip && !targetCrate && !targetHulk) aimAtHulk(hulk.id);
				continue;
			}
			if (hit.hauls) {
				if (hauledCrate) crates.haul(hauledCrate, weapon.tractor ?? 0);
				continue;
			}
			// Tractor and repair beams do no harm, so they throw nothing up where they land.
			const quiet = !weapon.damage.shield && !weapon.damage.hull;
			if (weapon.mends || weapon.repairs) {
				if (hit.ship === myId) condition.mend(weapon, share, ownShip);
				else if (hit.ship) combat.mended(hit.ship, weapon, share);
				continue;
			}
			if (rock) {
				if (own && broke) {
					record('rock', null, undefined, rock);
					mineRock(rock);
				}
				showImpact(effects, hit, 'rock');
				dustOff(rock, broke ? rock : { x, y }, broke ? 1 : 0.06);
				continue;
			}
			if (hit.ship === myId) {
				if (weapon.pullsShips) {
					if (hit.by) grip.take(hit.by, time.now() / 1000);
					continue;
				}
				// Blasts and near misses light less of the shield than a square hit.
				const { shield, health, breach } = condition;
				if (!quiet) hardened.hit();
				const on = condition.hit(weapon, share, ownShip, zoneOf(me, x, y));
				damageLog.hit(
					sourceOf(hit.by),
					weaponName(weapon.id),
					shield - condition.shield,
					health - condition.health + condition.breach - breach,
					hit.by
				);
				if (weapon.push) {
					me.vx += Math.sin(hit.angle) * weapon.push;
					me.vy -= Math.cos(hit.angle) * weapon.push;
				}
				if (!quiet && cloak.on && effectsOf(ownShip).cloak?.breaksOnHit)
					dropCloak('The hit knocks the cloak off');
				if (quiet) continue;
				if (hit.by) {
					sawFight();
					aimBack(hit.by);
				}
				if (on === 'shield') ships.hitShield(myId, me, x - me.x, y - me.y, 0.5 + share / 2, weapon);
				showImpact(effects, hit, on);
				flares.add(hit, on);
				if (condition.derelict) derelictHit = time.now();
				continue;
			}
			const struck = shown.find(([id]) => id === hit.ship)?.[1];
			if (!hit.ship || !struck) {
				showImpact(effects, hit, 'hull');
				continue;
			}
			const before = own ? combat.downOf(hit.ship) : null;
			if (own) combat.credit(hit.ship);
			// Other players can't be hurt yet, so their shields always hold.
			const result = !traders.has(hit.ship)
				? { on: 'shield' as const, provoked: false }
				: hit.by && (weapon.pullsShips || !combat.isEscort(hit.by))
					? combat.splashed(hit.ship, struck, weapon, share, hit.by, zoneOf(struck, x, y))
					: combat.struck(
							hit.ship,
							struck,
							weapon,
							own ? share * (1 + hardened.bonus) : share,
							inReach(),
							zoneOf(struck, x, y)
						);
			if (weapon.push) combat.throwBack(hit.ship, hit.angle, weapon.push);
			if (weapon.pullsShips && !hit.by) combat.pull(hit.ship, me, (weapon.tractor ?? 0) * share);
			if (quiet) continue;
			if (own) sawFight();
			if (own && traders.has(hit.ship)) hardened.hit();
			if (result.on === 'shield')
				ships.hitShield(hit.ship, struck, x - struck.x, y - struck.y, 0.5 + share / 2, weapon);
			showImpact(effects, hit, result.on);
			flares.add(hit, result.on);
			if (result.provoked) targetShip ??= hit.ship;
			const after = own && !combat.isRemote(hit.ship) ? combat.downOf(hit.ship) : null;
			if (after && after !== before && !combat.isEscort(hit.ship)) {
				const wrecked = after === 'wrecked';
				record(wrecked ? 'destroyed' : 'disabled', factions.get(hit.ship), struck.shipClass);
				if (!before) condition.rewardKill();
				if (wrecked) afterKill(hit.ship);
			}
		}
	}

	/** The weapons to draw on the own ship. */
	$effect(() => {
		if (myId) ships?.fit(myId, ownShip.outfits);
	});

	function ownWeapons(): ShownWeapon[] {
		return ownMounted().map((mounted) => ({
			...mounted,
			aim: shots.aimOf(mounted.index),
			recoil: shots.recoilOf(mounted.index),
			grip: shots.gripOf(mounted.index, me)
		}));
	}

	const onEnergy = () => condition.rest !== undefined;

	/** Lights the afterburner, which burns until its key is let go or the fuel is gone. */
	function boost() {
		if (port || jump) return;
		if (condition.derelict) return reply(NO_POWER);
		if (!effectsOf(ownShip).afterburner) return reply('No afterburner fitted');
		if (malfunctions.down('afterburner'))
			return reply('The afterburner sputters and won’t light. The internals need fixing');
		if (!condition.canBoost)
			return reply(`No ${onEnergy() ? 'energy' : 'fuel'} for the afterburner`);
		if (condition.heat.over) return reply('Too hot to light the afterburner');
		autopilot = null;
		boosting = true;
	}

	function stepBoost(dt: number) {
		if (keys.boost && !boostHeld) boost();
		boostHeld = keys.boost;
		if (!keys.boost) boosting = false;
		if (boosting && condition.heat.over) {
			boosting = false;
			notify('Too hot, and the afterburner cuts out', 'alert');
		}
		if (!boosting || condition.burnAfterburner(dt)) return;
		boosting = false;
		notify(`Out of ${onEnergy() ? 'energy' : 'fuel'}, and the afterburner dies`);
	}

	/** Vents the ship's coolant, and most of its heat with it. */
	function flushCoolant() {
		if (port || jump) return;
		if (condition.derelict) return reply(NO_POWER);
		const share = effectsOf(ownShip).coolantFlush;
		if (!share) return reply('No coolant flush fitted');
		if (!condition.heat.now) return reply('The ship is cold already');
		reply(
			condition.flush(share)
				? 'Coolant vented'
				: `The coolant flush is ready again in ${Math.ceil(condition.flushRest)} s`
		);
	}

	/** Launches the ship's fighters or drones to fly with it, or calls them back. */
	function deployCraft() {
		if (port || jump) return;
		if (condition.derelict) return reply(NO_POWER);
		const done = combat.deploy();
		if (!done) reply('No hangar on this ship');
		else if (done === 'empty') {
			const next = combat.craftNow()?.next ?? null;
			reply(
				`${craftName} all lost. ${next === null ? 'Land to get new ones' : `The next one is ready in ${Math.ceil(next)} s`}`
			);
		}
	}

	/** The planet a probe aimed at a place in the system would come down on, the targeted one first. */
	function planetNear(x: number, y: number): Planet | null {
		const within = (object: SystemObject): object is Planet =>
			canSurvey(object) &&
			!object.untargetable &&
			Math.hypot(x - object.x, y - object.y) <= object.radius * (SURVEY.wrap + SURVEY.slack);
		if (target && within(target)) return target;
		return system.objects.findLast(within) ?? null;
	}

	/** Launches a pair of survey probes at a place on or just past a planet, or at the middle of it. */
	function launchProbe(planet: Planet, at: { x: number; y: number } = planet) {
		if (port || jump || !probes) return;
		if (condition.derelict) return reply(NO_POWER);
		const grade = effectsOf(ownShip).probes;
		if (!grade) return reply('Surveying needs survey probes, from an outfitter');
		probes.launch(me, planet, at.x - planet.x, at.y - planet.y, grade, time.now() / 1000);
	}

	/** P: a probe at the planet under the mouse, where the mouse is, or else at the targeted planet. */
	function probeAhead(at = pointer) {
		const spot = at && toSystem(at.x, at.y);
		const under = spot && planetNear(spot.x, spot.y);
		if (under && spot) return launchProbe(under, spot);
		if (canSurvey(target)) return launchProbe(target);
		if (!port && !jump) reply('Point at a planet, or target one, to launch a probe at it');
	}

	/** Flies the probes, and reports the planets they have finished covering. */
	function stepProbes(dt: number) {
		if (!probes?.busy) return;
		for (const planet of probes.step(dt, time.now() / 1000)) {
			const known = holdings.surveys.includes(planet.id);
			notify(`${planet.name} surveyed: ${surveyText(planet)}${known ? '' : ' · new to you'}`);
			sendToServer({ type: 'survey', object: planet.id });
		}
	}

	const onBobber = (x: number, y: number) => {
		if (port || jump) return false;
		if (!chaseFrame) return fishing.covers(toSystem(x, y), BOBBER_REACH / zoom.now);
		const { bobber } = fishing;
		return (
			!!bobber &&
			!!chaseFrame.nearest([bobber], x, y, (scale) =>
				Math.max(BOBBER_REACH, (BOBBER_REACH * MODEL_SHARE + bobber.drag) * scale)
			)
		);
	};

	/** Casts a fishing line toward a place, or waits for a click on one. */
	function castLine(place?: { x: number; y: number }) {
		casting = false;
		if (port || jump) return;
		if (condition.derelict) return reply(NO_POWER);
		if (!canFish(ownShip.shipClass))
			return reply(`Only the ${SHIPS.puffin.name} can fish. It has the gear built in`);
		if (!fishFits({ ship: ownShip, ...holdings }))
			return reply('There’s no room in the hold for a fish');
		if (place) fishing.cast(me, place, lengthOf(me) / 2);
		else if (pad.active) castLine(aheadOf(me));
		else casting = true;
	}

	/** Where a line goes that's cast with a controller, which has nothing to point with. */
	const aheadOf = ({ x, y, angle }: ShipState) => ({
		x: x + Math.sin(angle) * FISHING.range,
		y: y - Math.cos(angle) * FISHING.range
	});

	/** A click on the bobber, which catches whatever is on the line. */
	function reelIn() {
		if (fishing.reel()) sendToServer({ type: 'fish' });
		else reply('Nothing on the line');
	}

	const beaconAt = (x: number, y: number) => {
		if (port || inHyperspace) return null;
		if (!chaseFrame) return beacons.at(toSystem(x, y), BEACON_REACH / zoom.now);
		return chaseFrame.nearest(beacons.all, x, y, (scale) =>
			Math.max(BEACON_REACH, BEACON_REACH * MODEL_SHARE * scale)
		);
	};

	function openBeacon(beacon: Beacon) {
		beacons.markRead(beacon);
		beaconOpen = { beacon, x: beacon.x, y: beacon.y };
		panel = 'beacon';
	}

	/** Opens the window to write a message that's left at a place. */
	function writeBeacon(place: { x: number; y: number }) {
		if (port || jump || inArena) return;
		if (condition.derelict) return reply(NO_POWER);
		beaconOpen = { beacon: null, ...beaconSpot(me, place, lengthOf(me) / 2, systemRadius(system)) };
		panel = 'beacon';
	}

	function closeBeacon() {
		press(() => (panel = null));
	}

	/** Reads out a message the ship has come close to, once nothing covers the box that says it. */
	function passBeacons() {
		if (port || menuOpen || mapOpen || (panel && panel !== 'sandbox')) return;
		const beacon = beacons.passed(me, myId);
		if (beacon) notify(`Message from ${beacon.name}: “${beacon.text}”`);
	}

	/** Listens for echoes from hidden signals, and picks up what the ship flies over. */
	function stepSignals(dt: number) {
		if (port || inHyperspace || death) return;
		for (const news of signals.step(dt, me)) notify(news);
		if (condition.derelict || jump) return;
		const signal = signals.inReach(me, lengthOf(me) / 2);
		if (signal) sendToServer({ type: 'signal', found: signal.id });
	}

	function stepFishing(dt: number) {
		if (!fishing.busy) return;
		if (port || jump || condition.derelict) return fishing.clear();
		const news = fishing.step(dt, me, lengthOf(me) / 2);
		if (news === 'missed') reply('It got away');
		else if (news === 'snapped') reply('The line snapped, as you were too far from the bobber');
	}

	/** Fades the ship out for a moment, so that everyone after it loses track of it. */
	function fadeOut() {
		if (port || jump) return;
		if (condition.derelict) return reply(NO_POWER);
		if (effectsOf(ownShip).cloak) return toggleCloak();
		if (!gameRules.allFade && !effectsOf(ownShip).fade) return reply('No Fade fitted');
		if (fade.start()) return;
		reply(fade.hidden ? 'Already faded' : `Fade is ready again in ${Math.ceil(fade.resting)} s`);
	}

	const bonus = (kind: CrewBonusId) => crewBonus(holdings.crew, ownShip.shipClass, kind);
	const ownStats = () => crewedStats(statsOf(ownShip), holdings.crew, ownShip.shipClass);

	/** Says who has joined the crew: in person on a boarded ship, and in passing anywhere else. */
	function welcome(id: CrewId) {
		const { name, role, quote, helmet } = CREW[id];
		const seated = aboard(holdings.crew, ownShip.shipClass).includes(id);
		const joins = `${name} (${role.toLowerCase()}) has joined your crew`;
		if (!seated && hasFarHole(system)) {
			addNews(`${joins}. “${quote}”`);
			mapOpen = false;
			panel = 'status';
			statusTab = 'crew';
			return notify(`Give ${name} a crew seat, and you can fly back into the black hole`);
		}
		const text = seated ? joins : `${joins}, but every seat is taken for now`;
		if (panel === 'hail' && hail?.boarded) hail = { ...hail, helmet, text: quote, note: text };
		else addNews(`${text}. “${quote}”`);
	}

	/** Boards the targeted derelict, once the own ship is alongside it and moving with it. */
	function board() {
		if (port || inHyperspace) return;
		if (condition.derelict) return reply(NO_POWER);
		if (targetShip && towFor(targetShip)) return hookUp(targetShip);
		const ship = shown.find(([id]) => id === targetShip)?.[1];
		if (!targetShip || !ship || combat.downOf(targetShip) !== 'derelict')
			return reply('Target a ship without power to board it');
		const name = nameOf(targetShip);
		if (combat.wingmateOf(targetShip))
			return reply(`${name} is one of yours. The crew is getting the power back on`);
		if (!crewOf(ship.shipClass)) return reply(`Nobody flies the ${name}. There’s no way aboard`);
		const gap = Math.hypot(ship.x - me.x, ship.y - me.y) - (lengthOf(ship) + lengthOf(me)) * 0.35;
		if (gap > BOARDING_REACH) return reply(`Get alongside the ${name} to board it`);
		if (Math.hypot(ship.vx - me.vx, ship.vy - me.vy) > BOARDING_SPEED)
			return reply(`Match the ${name}’s speed to board it`);
		const aboard = combat.goAboard(targetShip, ship);
		if (aboard === 'stripped') return reply(`Someone has already been aboard the ${name}`);
		if (aboard === 'theirs') return reply(`The ${name} is another pilot’s to deal with`);
		berth = { x: me.x - ship.x, y: me.y - ship.y };
		pulling = null;
		const faction = factions.get(targetShip);
		hail = {
			id: targetShip,
			name,
			boarded: true,
			detail: [
				'Boarded',
				SHIPS[ship.shipClass].name,
				...(faction ? [FACTIONS[faction].name] : [])
			].join(' · '),
			text: boardedLine(),
			leave: 'Leave the ship',
			...(combat.capturable(targetShip) &&
			canEscort(ship.shipClass) &&
			escorts.length < ESCORTS.most
				? {
						capture: Math.min(
							0.95,
							captureOdds(ownShip.shipClass, ship.shipClass) * (1 + bonus('capture')) +
								effectsOf(ownShip).boarding
						)
					}
				: {}),
			options: plunderOptions(targetShip)
		};
		record('boarded', faction);
		const quest = combat.leaderOf(targetShip);
		const wanted = quest?.startsWith('target:')
			? holdings.missions.find(({ id }) => id === quest.slice(7))
			: null;
		if (wanted?.ships?.goal === 'board' && !wanted.shipsDone)
			sendToServer({ type: 'mission', ships: wanted.id });
		else
			sendToServer({
				type: 'mission',
				boarded: targetShip,
				shipClass: ship.shipClass,
				hostile: faction === 'pirates' || combat.fought(targetShip)
			});
		sendToServer({ type: 'crew', searched: targetShip, faction: faction ?? null });
		releaseKeys();
		panel = 'hail';
	}

	/** What's known of a ship that has to be towed, or undefined for any other. */
	const towFor = (id: string) => escortFor(id)?.tow;

	const towLabel = (hooked: boolean) => (hooked ? 'Let go of tow line' : 'Attach tow line');

	/** The fitted tractor beams that can pull a ship. */
	const shipBeams = () =>
		ownMounted().filter(({ weapon, index }) => weapon.pullsShips && fireModes[index] !== 'hold');

	/** Pixels that a tractor beam would have to reach to get hold of a ship. */
	const beamGap = (ship: ShipState) =>
		Math.hypot(ship.x - me.x, ship.y - me.y) - lengthOf(ship) / 2;
	const beamReach = () => Math.max(0, ...shipBeams().map(({ weapon }) => rangeOf(weapon)));

	const mayPull = (id: string) =>
		pulling === id || (traders.has(id) && combat.canBePulled(id) && !!shipBeams().length);

	/** Starts pulling a ship in with the tractor beam, or lets go of it. */
	function togglePull(id: string) {
		const ship = shown.find(([other]) => other === id)?.[1];
		const name = nameOf(id);
		if (pulling === id) {
			pulling = null;
			return reply(`You let go of ${name}`);
		}
		if (!ship || port || jump || inHyperspace || !mayPull(id)) return;
		if (condition.derelict) return reply(NO_POWER);
		if (cloak.on) return reply('The tractor beam doesn’t work while you’re cloaked');
		if (tooHeavy(SHIPS[ownShip.shipClass].specs.mass, SHIPS[ship.shipClass].specs.mass))
			return reply(`${name} is too heavy for your ship to pull in`);
		if (beamGap(ship) > beamReach()) return reply(`Get closer to ${name} to pull it in`);
		pulling = id;
		const fixed = shipBeams().every(({ mount }) => mount === 'gun');
		reply(`Pulling ${name} in${fixed ? '. Keep your nose toward it' : ''}`);
	}

	/** The ship being pulled in, for the tractor beams to go for. Lets go of one that got away. */
	function shipPulled(around: [string, ShipState][], stop: boolean) {
		if (!pulling) return null;
		const id = pulling;
		const ship = around.find(([other]) => other === id)?.[1];
		if (stop || cloak.on) pulling = null;
		else if (
			!ship ||
			!mayPull(id) ||
			!combat.canBePulled(id) ||
			beamGap(ship) > beamReach() * 1.2
		) {
			pulling = null;
			reply('Your tractor beam lost its hold');
		}
		return pulling && ship ? { x: ship.x, y: ship.y, ship: id, size: lengthOf(ship) } : null;
	}

	/** Boards the targeted ship or hooks it up when it's alongside, and otherwise pulls it in. */
	function boardOrPull() {
		if (targetHulk) return towHulk(targetHulk);
		const id = targetShip;
		const ship = shown.find(([other]) => other === id)?.[1];
		if (!id || !ship || port || inHyperspace || !mayPull(id)) return board();
		const gap = Math.hypot(ship.x - me.x, ship.y - me.y) - (lengthOf(ship) + lengthOf(me)) * 0.35;
		const waits = combat.downOf(id) || towFor(id);
		if (waits && gap <= BOARDING_REACH) return board();
		togglePull(id);
	}

	const pullLabel = (id: string) => (pulling === id ? 'Let go with tractor beam' : 'Pull it in');

	/** Attaches a tow line to a stranded ship, once the own ship is alongside, or lets go of it. */
	function hookUp(id: string) {
		const tow = towFor(id);
		const ship = shown.find(([other]) => other === id)?.[1];
		if (!tow || !ship || port || jump || inHyperspace) return;
		if (condition.derelict) return reply(NO_POWER);
		const name = nameOf(id);
		if (!tow.hooked) {
			const gap = Math.hypot(ship.x - me.x, ship.y - me.y) - (lengthOf(ship) + lengthOf(me)) * 0.45;
			if (gap > TOW.reach) return reply(`Get closer to ${name} to attach a tow line`);
			if (Math.hypot(ship.vx - me.vx, ship.vy - me.vy) > TOW.speed)
				return reply('Slow down to attach a tow line');
		}
		if (!sendToServer({ type: 'mission', tow: tow.mission, hook: !tow.hooked }))
			return reply('Not connected to the server');
		if (pulling === id) pulling = null;
		if (panel === 'hail') {
			panel = null;
			focusGame();
		}
		const to = portAt(holdings.missions.find((one) => one.id === tow.mission)?.to ?? null);
		notify(
			tow.hooked
				? `You let go of ${name}`
				: `${name} is on your tow line${to ? `. Take it to ${to.port.name}, ${to.system.name} system` : ''}`
		);
	}

	const towsHulk = (id: string) => hulks.withId(id)?.info.tow === myId;

	/** Attaches the tow line to a wreck alongside, or lets go of it. */
	function towHulk(id: string) {
		const hulk = hulks.withId(id);
		if (!hulk || port || jump || inHyperspace) return;
		if (condition.derelict) return reply(NO_POWER);
		const { x, y, vx, vy, angle } = hulk.ship;
		const name = hulkName(hulk.info);
		const lets = hulk.info.tow === myId;
		if (!lets) {
			if (hulk.info.tow) return reply('Someone else has that one on their tow line');
			if (hauled || hulks.towedBy(myId)) return reply('You already have something in tow');
			if (!canTow(condition.mass, hulk.info))
				return reply(`${name[0].toUpperCase()}${name.slice(1)} is too heavy for your ship to tow`);
			const gap = Math.hypot(x - me.x, y - me.y) - (lengthOf(hulk.ship) + lengthOf(me)) * 0.45;
			if (gap > TOW.reach) return reply('Get closer to the wreck to attach a tow line');
			if (Math.hypot(vx - me.vx, vy - me.vy) > TOW.speed)
				return reply('Slow down to attach a tow line');
		}
		if (!sendToServer({ type: 'salvage', hulk: id, hook: !lets, angle, x, y, vx, vy }))
			return reply('Not connected to the server');
		notify(
			lets
				? `You let go of ${name}`
				: `${name[0].toUpperCase()}${name.slice(1)} is on your tow line. Land somewhere that buys scrap to sell it`
		);
	}

	/** What the menus have for a wreck. */
	function hulkActions(hulk: DriftingHulk): SpaceMenuItem[] {
		const { id, ship } = hulk;
		const items: SpaceMenuItem[] = [
			{ label: 'Target', action: () => aimAtHulk(id) },
			{ label: towLabel(towsHulk(id)), action: () => towHulk(id) }
		];
		if (!towsHulk(id))
			items.push({ label: 'Fly there', action: () => flyTo({ x: ship.x, y: ship.y }) });
		return items;
	}

	/** The least time between two reports of what was cut off a wreck, in ms. */
	const CUT_GAP_MS = 500;
	let cutToldAt = 0;

	/** Tells the server what the salvage tools have cut. */
	function tellCuts() {
		const now = time.now();
		if (now - cutToldAt < CUT_GAP_MS) return;
		for (const hulk of hulks.all) {
			if (!hulk.cut) continue;
			cutToldAt = now;
			sendToServer({ type: 'salvage', hulk: hulk.id, cut: hulk.cut });
			hulk.cut = 0;
		}
	}

	/** Takes in wrecks the server tells of, and paints the new ones like the ships they were. */
	function receiveHulks({ hulks: list, gone, all }: { hulks: Hulk[]; gone?: string[]; all?: boolean }) {
		for (const { id, info } of hulks.receive(list, gone, all)) {
			const { from, shipClass, faction } = info;
			const known = from && (from === myId || shown.some(([other]) => other === from));
			const { look, marking } = npcLook(SHIPS[shipClass], from ?? id, faction ?? undefined, false);
			ships.dress(id, known ? ships.lookOf(from, shipClass) : look);
			const paint = paintFor(SHIP_ACCENTS.trader, faction);
			const mark = (from && markings.get(from)) || marking;
			hulkPaints.set(id, from === myId ? ownPaint() : mark ? { ...paint, faction: mark } : paint);
		}
		for (const { id, by } of list) {
			const hulk = by?.length && hulks.withId(id);
			if (!hulk) continue;
			for (const ship of by) combat.salvage(ship, { ...hulk.ship, size: lengthOf(hulk.ship) });
		}
		const ids = new Set(hulks.ids());
		for (const id of hulkPaints.keys()) if (!ids.has(id)) hulkPaints.delete(id);
	}

	const hulkPaints = new Map<string, ShipPaint>();

	/** Somewhere open for a stranded ship to drift, a short flight from the own ship. */
	function strandedSpot(length: number): { x: number; y: number } {
		const inward = Math.atan2(-me.y, -me.x);
		const most = systemRadius(system) * 0.9;
		let spot = { x: me.x, y: me.y };
		for (let i = 0; i < 24; i++) {
			const way = inward + (Math.random() - 0.5) * Math.PI * (0.8 + i / 20);
			const far = 1800 + Math.random() * 900;
			spot = { x: me.x + Math.cos(way) * far, y: me.y + Math.sin(way) * far };
			const open = system.objects.every(
				({ x, y, radius }) => Math.hypot(x - spot.x, y - spot.y) > radius + length + 250
			);
			if (open && Math.hypot(spot.x, spot.y) < most) break;
		}
		return spot;
	}

	function drawTowLine(
		ctx: CanvasRenderingContext2D,
		onScreen: (place: { x: number; y: number }) => [number, number],
		palette: { outline: string; highlight: string }
	) {
		for (const { info, ship } of hulks.all) {
			if (!info.tow) continue;
			const leader = leaderOf(info.tow);
			if (leader) drawLine(ctx, onScreen, palette, leader, ship);
		}
		const shipId = hauled && escortShipId(hauled);
		const ship = shown.find(([id]) => id === shipId)?.[1];
		if (!shipId || !ship || combat.towOf(shipId) !== 'hooked' || combat.scaleOf(shipId) < 1) return;
		drawLine(ctx, onScreen, palette, me, ship);
	}

	/** The ship that has a wreck on its tow line. */
	const leaderOf = (id: string) =>
		id === myId ? me : shown.find(([other]) => other === id)?.[1];

	function drawLine(
		ctx: CanvasRenderingContext2D,
		onScreen: (place: { x: number; y: number }) => [number, number],
		palette: { outline: string; highlight: string },
		leader: ShipState,
		ship: ShipState
	) {
		const stern = endOfShip(leader, lengthOf(leader), -1);
		const bow = endOfShip(ship, lengthOf(ship), 1);
		const slack = Math.max(0, TOW.line - Math.hypot(bow.x - stern.x, bow.y - stern.y)) * 0.6;
		const middle = {
			x: (stern.x + bow.x) / 2 + Math.cos(leader.angle) * slack,
			y: (stern.y + bow.y) / 2 + Math.sin(leader.angle) * slack
		};
		const [from, bend, to] = [stern, middle, bow].map(onScreen);
		ctx.save();
		ctx.lineCap = 'round';
		ctx.beginPath();
		ctx.moveTo(...from);
		ctx.quadraticCurveTo(...bend, ...to);
		ctx.strokeStyle = palette.outline;
		ctx.lineWidth = 4;
		ctx.stroke();
		ctx.strokeStyle = palette.highlight;
		ctx.lineWidth = 1.5;
		ctx.stroke();
		ctx.restore();
	}

	/** The ship the pilot is aboard of right now. */
	function boardedShip() {
		if (panel !== 'hail' || !hail?.boarded) return null;
		const { id } = hail;
		return shown.find(([other]) => other === id)?.[1] ?? null;
	}

	/**
	 * Tries to take the boarded ship. If it works the ship joins the pilot's escorts, and if it
	 * doesn't its crew won't let anyone try again.
	 */
	function tryCapture() {
		if (hail?.capture === undefined) return;
		const { id, capture } = hail;
		const ship = shown.find(([other]) => other === id)?.[1];
		if (!ship || !combat.capturable(id)) {
			hail = { ...hail, capture: undefined };
			return;
		}
		if (status !== 'open') return reply('Not connected to the server');
		if (Math.random() >= capture) {
			combat.resist(id);
			hail = { ...hail, text: resistedLine(), capture: undefined };
			return;
		}
		const faction = factions.get(id);
		const name = nameOf(id);
		combat.claim(id);
		sendToServer({
			type: 'escort',
			capture: { shipClass: ship.shipClass, name, look: id, ...(faction ? { faction } : {}) }
		});
		record('captured', faction);
		panel = null;
		focusGame();
		notify(`${name} is yours, and flies with you as an escort`);
	}

	/** One of the pilot's escorts by the ID its ship has in the system. */
	const escortFor = (id: string) => {
		const own = combat.wingmateOf(id);
		return own ? roster.find((escort) => escort.id === own) : undefined;
	};

	/** An escort was destroyed, or left behind without power. */
	function loseEscort(id: string, what: string) {
		const lost = roster.find((escort) => escort.id === id);
		if (!lost) return;
		escorts = withLost(escorts, id);
		sendToServer({ type: 'escort', release: id, lost: true });
		const back = ['contract', 'mission'].includes(lost.kind)
			? ''
			: '. You can pay to bring them back at any port';
		notify(`${lost.kind === 'mission' ? '' : 'Your escort '}${lost.name} ${what}${back}`, 'alert');
	}

	/** Lets an escort go. The server takes it off the roster and sends the new one back. */
	const dismissEscort = (id: string) => ask({ type: 'escort', release: id });

	function setEscortOrder(order: EscortOrder) {
		escortOrder = combat.order = order;
		reply(ESCORT_ORDERS.find(({ id }) => id === order)!.does);
	}

	/** Moves the escorts' orders on to the next one. */
	function nextEscortOrder() {
		if (port || inHyperspace) return;
		if (!flying.length) return reply('No escorts are flying with you');
		const next = ESCORT_ORDERS.findIndex(({ id }) => id === escortOrder) + 1;
		setEscortOrder(ESCORT_ORDERS[next % ESCORT_ORDERS.length].id);
	}

	/** Sends the escorts after the targeted ship, whether or not it's fighting the pilot. */
	function sendEscorts() {
		if (port || inHyperspace) return;
		if (!flying.length) return reply('No escorts are flying with you');
		const ship = shown.find(([id]) => id === targetShip)?.[1];
		if (!targetShip || !ship || !traders.has(targetShip))
			return reply('Target a ship to send your escorts after it (Tab)');
		if (!combat.sendAfter(targetShip, ship, factions.get(targetShip)))
			return reply('Your escorts can’t go after that one');
		escortOrder = 'engage';
		reply(`Your escorts are going after ${nameOf(targetShip)}`);
	}

	/** What the crew of a ship nobody is playing speaks. Named pilots and the pilot's own all have good Common. */
	function voiceFor(id: string): Voice | null {
		const voice = voiceOf(id, factions.get(id));
		return voice && (traders.get(id)?.pilot || combat.wingmateOf(id))
			? { ...voice, common: 'fluent' }
			: voice;
	}

	/** Adds a language to the ones the pilot has come across. */
	function meetLanguage(language: LanguageId) {
		if (holdings.languages[language] === undefined) sendToServer({ type: 'met', language });
	}

	$effect(() => {
		const language = hail?.voice?.language;
		if (language) untrack(() => meetLanguage(language));
	});

	/** Calls the targeted ship. Those that nobody is playing always answer. */
	function hailTarget() {
		if (port || inHyperspace) return;
		if (!targetShip && target?.landable && !target.gateway) {
			if (condition.derelict) return reply(NO_POWER);
			return hailPort(target);
		}
		if (!targetShip && target && recordingOf(target)) {
			if (condition.derelict) return reply(NO_POWER);
			return hailRecording(target);
		}
		if (!targetShip && target) return reply(condition.derelict ? NO_POWER : silenceFrom(target));
		const ship = shown.find(([id]) => id === targetShip)?.[1];
		if (!targetShip || !ship) return reply('Target a ship first to hail it (Tab)');
		if (condition.derelict) return reply(NO_POWER);
		if (combat.downOf(targetShip) === 'derelict') return board();
		if (combat.downOf(targetShip)) return reply(`No answer from ${nameOf(targetShip)}`);
		const trader = traders.get(targetShip);
		if (!trader) return reply(`No answer from ${nameOf(targetShip)}`);
		const faction = factions.get(targetShip);
		const escort = escortFor(targetShip);
		const { name } = SHIPS[ship.shipClass];
		const angry = combat.answer(targetShip);
		if (radio.caller === targetShip) radio.endHail();
		if (targetShip === hector.ship) hector.answered();
		const rescue = helpers.kind === 'patrol' && targetShip === helpers.ship;
		if (rescue) helpers.answered();
		hail = {
			id: targetShip,
			name: trader.name,
			detail: [
				name,
				sizeClassOf(SHIPS[ship.shipClass]).name,
				...(faction ? [FACTIONS[faction].name] : [])
			].join(' · '),
			text: escort
				? escortGreeting(escort)
				: targetShip === hector.ship
					? hectorSays(hector.registered ? HECTOR_SAYS.registered : hectorAnswer(hector.day()))
					: rescue
						? HELP_SAYS.hailed
						: (angry ?? greetingFrom({ ...trader, shipClass: ship.shipClass })),
			voice: escort ? null : voiceFor(targetShip),
			helmet: helmetFor(targetShip),
			hostile: combat.isHostile(targetShip),
			options: shipOptions(targetShip)
		};
		const shark = SHARKS.find(({ id }) => id === trader.pilot);
		if (shark?.prize && !angry && !escort && !holdings.cards.found[shark.prize])
			hail.note = `Has an ${CARD_GAME} card. ${tableOf(shark)}`;
		else if (trader.pilot && !angry && !escort)
			sendToServer({ type: 'cards', hailed: targetShip === hector.ship ? HECTOR : targetShip });
		if (!angry && !escort && (shipHasJob(targetShip) || sandboxNow?.mission?.giver === targetShip))
			sendToServer({ type: 'mission', hail: targetShip });
		openChannel();
	}

	/** Opens the channel to whoever answered. The pilot goes on flying meanwhile. */
	function openChannel() {
		panel = 'hail';
		focusGame();
	}

	/** Closes the channel once one end can't talk anymore, and changes the subject if a fight starts or ends. */
	function watchChannel() {
		if (panel === 'merchant') return watchMerchant();
		if (panel !== 'hail' || !hail || hail.boarded) return;
		const { id } = hail;
		const ship = hail.hostile !== undefined;
		if (port || inHyperspace || condition.derelict || (ship && silent(id))) {
			panel = null;
			return;
		}
		const hostile = combat.isHostile(id);
		if (!ship || hostile === hail.hostile) return;
		hail = {
			...hail,
			hostile,
			text: (hostile && combat.answer(id)) || hail.text,
			offer: hostile ? undefined : hail.offer,
			options: shipOptions(id)
		};
	}

	function watchMerchant() {
		const id = [...traders.keys()].find(isMerchant);
		if (port || condition.derelict || !id || silent(id) || combat.isHostile(id)) panel = null;
	}

	function writeDownHail() {
		if (!hail) return;
		const { text, name, voice = null, translated = false } = hail;
		ask({ type: 'note', said: text, from: name, voice, translated });
	}

	/** Draws a ship on its own, without the shadows of the ships flying around. */
	function alone(draw: () => void) {
		ships.shadows = false;
		draw();
		ships.shadows = true;
	}

	/** The hailed ship as it was when it answered. */
	function drawHailed(ctx: CanvasRenderingContext2D, size: number) {
		if (hail?.port) return scene.portrait(ctx, hail.port, size, size);
		const ship = shown.find(([id]) => id === hail?.id)?.[1];
		if (!hail || !ship) return;
		const { id } = hail;
		const zoom = (size * 0.8) / SHIPS[ship.shipClass].stats.length;
		stage.print(ctx, () => {
			stage.translate(size / 2, size / 2);
			stage.zoom(zoom);
			alone(() => ships.draw(id, ship, 0, 0, paintOf(id)));
		});
	}

	/** What the right-click menu has for a ship. */
	function shipActions(id: string): SpaceMenuItem[] {
		const items: SpaceMenuItem[] = [
			{ label: 'Target', action: () => aimAtShip(id) },
			combat.downOf(id) === 'derelict'
				? {
						label: 'Board',
						action: () => {
							aimAtShip(id);
							board();
						}
					}
				: {
						label: 'Hail',
						action: () => {
							aimAtShip(id);
							hailTarget();
						}
					}
		];
		if (canFollow(id))
			items.push(
				follow?.id === id
					? { label: 'Stop following', action: () => stopFollowing() }
					: { label: 'Follow', action: () => followShip(id) }
			);
		const tow = towFor(id);
		if (tow) {
			items.push({
				label: towLabel(tow.hooked),
				action: () => {
					aimAtShip(id);
					hookUp(id);
				}
			});
			const ship = shown.find(([other]) => other === id)?.[1];
			if (ship && !tow.hooked)
				items.push({ label: 'Fly there', action: () => flyTo({ x: ship.x, y: ship.y }) });
		}
		if (mayPull(id))
			items.push({
				label: pullLabel(id),
				action: () => {
					aimAtShip(id);
					togglePull(id);
				}
			});
		const own = combat.wingmateOf(id);
		if (own) {
			if (escorts.some((escort) => escort.id === own))
				items.push({ label: 'Let go', action: () => dismissEscort(own) });
		} else if (flying.length && traders.has(id))
			items.push({
				label: 'Send escorts after it',
				action: () => {
					aimAtShip(id);
					sendEscorts();
				}
			});
		return items;
	}

	/** What the right-click menu has for a place. A probe goes to `at`, or else to its middle. */
	function objectActions(object: SystemObject, at?: { x: number; y: number }): SpaceMenuItem[] {
		const items: SpaceMenuItem[] = [];
		if (!port) {
			items.push({ label: 'Target', action: () => aimAt(object) });
			if (answers(object))
				items.push({
					label: 'Hail',
					action: () => {
						aimAt(object);
						hailTarget();
					}
				});
			items.push({ label: 'Fly there', action: () => flyTo(object) });
			if (isHarbor(object))
				items.push(
					matching(object)
						? { label: 'Stop matching speed', action: () => stopMatching(object) }
						: { label: 'Match Speed', action: () => matchSpeed(object) }
				);
			const { gateway } = asGate(object);
			if (object.landable || gateway)
				items.push({
					label: gateway ? 'Enter' : object.kind === 'station' ? 'Dock' : 'Land',
					action: () => pickLanding(object)
				});
			if (canSurvey(object) && effectsOf(ownShip).probes)
				items.push({ label: 'Send probe', action: () => launchProbe(object, at) });
		}
		if (rights.edit && !sandbox)
			items.push({
				label: `Edit ${object.kind}`,
				tone: 'admin',
				action: () => {
					aimAt(object);
					editTab = 'objects';
					panel = 'system';
				}
			});
		return items;
	}

	function openSpaceMenu(event: MouseEvent) {
		event.preventDefault();
		held = null;
		if (casting) {
			casting = false;
			return;
		}
		if (jump) return;
		if (commandGrid.open) {
			autopilot = null;
			takeOver();
			return commandGrid.face(toSystem(event.offsetX, event.offsetY));
		}
		const { offsetX: x, offsetY: y } = event;
		const place = toSystem(x, y);
		const onShip =
			!port && Math.hypot(place.x - me.x, place.y - me.y) < statsOf(ownShip).length / 2;
		const objects = objectsUnder(event);
		const crate = crateAt(x, y);
		const wreck = hulkAt(x, y);
		const beacon = beaconAt(x, y);
		const rock = port
			? null
			: chaseFrame
				? scene.asteroids.rockUnder(chaseFrame, x, y)
				: scene.asteroids.rockAt(place.x, place.y);

		const sections: SpaceMenuSection[] = [];
		if (onShip) sections.push({ title: SHIPS[shipClass].name, items: radialEntry({ x, y }) });
		for (const id of shipsUnder(x, y))
			sections.push({ title: nameOf(id), known: knownAs(id), items: shipActions(id) });
		if (crate) {
			const items = [
				{ label: 'Target', action: () => aimAtCrate(crate) },
				{ label: 'Fly there', action: () => flyTo({ x: crate.x, y: crate.y }) }
			];
			sections.push({ title: crateText(crate), items });
		}
		if (wreck) sections.push({ title: hulkTitle(wreck), items: hulkActions(wreck) });
		if (beacon)
			sections.push({
				title: 'Message',
				items: [{ label: 'Read message', action: () => openBeacon(beacon) }]
			});
		if (rock)
			sections.push({
				title: rockName(rock),
				items: [{ label: 'Break it up', action: () => breakRock(rock) }]
			});
		for (const object of objects)
			sections.push({ title: object.name, items: objectActions(object, place) });
		if (!objects.length && !port) {
			const items: SpaceMenuItem[] = [{ label: 'Fly here', action: () => flyTo(place) }];
			// Just past a planet's edge, where a probe swings around to its far side.
			const past = effectsOf(ownShip).probes && planetNear(place.x, place.y);
			if (past)
				items.push({ label: `Send probe to ${past.name}`, action: () => launchProbe(past, place) });
			if (canFish(ownShip.shipClass))
				items.push({ label: 'Cast line here', action: () => castLine(place) });
			if (!beacon) items.push({ label: 'Leave a message here', action: () => writeBeacon(place) });
			sections.push({ title: 'Open space', items });
		}
		if (!onShip) sections.push({ items: radialEntry({ x, y }) });
		const [first, ...more] = sections.filter(({ items }) => items.length);
		if (first) spaceMenu = { x, y, ...first, title: first.title ?? 'Open space', more };
	}

	/** Whether a mission is about this ship: any of a squad to destroy, the one to board or one to tow. */
	function isMissionShip(id: string): boolean {
		const tow = towFor(id);
		if (tow) return !tow.hooked;
		const quest = combat.questOf(id);
		if (!quest?.startsWith('target:')) return false;
		const mission = holdings.missions.find((one) => one.id === quest.slice(7));
		if (!mission?.ships || mission.shipsDone) return false;
		return mission.ships.goal === 'destroy' || combat.leaderOf(id) === quest;
	}

	/** How a ship without engines is doing, for its label. */
	function towState(id: string): string | null {
		const tow = towFor(id);
		return tow ? (tow.hooked ? 'In tow' : 'Adrift') : null;
	}

	/** Everything that can be targeted, for the list and the radar. */
	function targetables(): TargetEntry[] {
		const away = ({ x, y }: { x: number; y: number }) => ({
			x,
			y,
			distance: Math.hypot(x - me.x, y - me.y)
		});
		const others = shown
			.filter(([id, ship]) => canTarget(ship) && !unseen(id))
			.map(([id, ship]): TargetEntry => {
				const down = combat.downOf(id);
				const hostile = combat.isHostile(id);
				const known = knownAs(id);
				const state = down ? DOWN_LABELS[down] : hostile ? 'Hostile' : towState(id);
				const job = isMissionShip(id);
				return {
					key: id,
					group: 'Ships',
					name: nameOf(id),
					job,
					known,
					detail: [job && 'Mission', known && KNOWN[known], SHIPS[ship.shipClass].name, state]
						.filter(Boolean)
						.join(' · '),
					...away(ship),
					tone: down ? 'disabled' : hostile ? 'hostile' : undefined,
					on: id === targetShip,
					picture: () => wires.shape(ship.shipClass, ships.lookOf(id, ship.shipClass)),
					pick: () => aimAtShip(id)
				};
			});
		const places = noticed()
			.filter(({ untargetable }) => !untargetable)
			.map((object): TargetEntry => {
				const job = jobPorts.has(object.id);
				const star = starColor(object);
				return {
					key: object,
					group: 'Places',
					name: object.name,
					job,
					detail: job ? `Mission · ${kindOf(object)}` : kindOf(object),
					...away(object),
					on: object === target,
					picture: iconOf(object),
					color: star ? toHex(star) : undefined,
					pick: () => aimAt(object)
				};
			});
		const adrift = crates.crates.map(
			(crate): TargetEntry => ({
				key: crate,
				group: 'Cargo',
				name: crateName(crate),
				detail: crateDetail(crate),
				...away(crate),
				on: crate === targetCrate,
				picture: 'crate',
				pick: () => aimAtCrate(crate)
			})
		);
		const wrecked = hulksInReach().map(
			(hulk): TargetEntry => ({
				key: `hulk:${hulk.id}`,
				group: 'Wrecks',
				name: hulkTitle(hulk),
				detail: hulkDetail(hulk),
				...away(hulk.ship),
				tone: 'disabled',
				on: hulk.id === targetHulk,
				picture: () => wires.shape(hulk.ship.shipClass, ships.lookOf(hulk.id, hulk.ship.shipClass)),
				pick: () => aimAtHulk(hulk.id)
			})
		);
		return [...others, ...wrecked, ...places, ...adrift];
	}

	function openTargets() {
		if (!mayOpenRadial() || jump) return;
		held = null;
		spaceMenu = null;
		targetsOpen = true;
	}

	/** The row of the target list that the menu was opened from. */
	let menuRow: HTMLElement | null = null;

	/** Opens a menu of what can be done with something in the target list, which stays open behind it. */
	function offerTarget(
		{ key, name, known, pick }: TargetEntry,
		{ clientX, clientY, currentTarget }: MouseEvent & { currentTarget: HTMLElement }
	) {
		const object = system.objects.find((one) => one === key);
		const crate = crates.crates.find((one) => one === key);
		const wreck = hulks.all.find(({ id }) => key === `hulk:${id}`);
		const items = wreck
			? hulkActions(wreck)
			: typeof key === 'string'
				? shipActions(key)
				: object
					? objectActions(object)
					: [{ label: 'Target', action: pick }];
		if (crate) items.push({ label: 'Fly there', action: () => flyTo({ x: crate.x, y: crate.y }) });
		const edge = canvas.getBoundingClientRect();
		menuRow = currentTarget;
		spaceMenu = {
			x: clientX - edge.left,
			y: clientY - edge.top,
			title: name,
			known,
			items: items.map(({ label, action }) => ({
				label,
				action: () => {
					closeTargets();
					action();
				}
			}))
		};
	}

	function closeTargets() {
		targetsOpen = false;
		focusGame();
	}

	/** How far the radar shows things just now, on its way to what its range and the ship's speed ask for. */
	let radarReach = RADAR_RANGES.still;
	/** Pixels from something on the radar that a click still counts as on it. */
	const RADAR_CLICK = 5;
	/** How fast the radar's range follows, per second. */
	const RADAR_EASE = 2;

	/** Sensors an admin has switched on or off to see what the radar and the map would show. */
	let simulated = $state<Partial<Record<SensorId, boolean>>>({});
	let simulatedStatic = $state(false);

	/** Whether the radar and the map show what a sensor does. */
	function senses(id: SensorId): boolean {
		const wanted = simulated[id];
		if (wanted !== undefined) return wanted;
		const fitted = effectsOf(ownShip);
		if (id === 'mass') return fitted.scanMass;
		if (id === 'faction') return fitted.scanFaction;
		if (id === 'threat') return fitted.scanThreats;
		if (id === 'filter') return fitted.clearsInterference > 0;
		if (id === 'cloak') return fitted.seesCloaked;
		if (id === 'salvage') return salvages;
		return false;
	}

	const arrayPower = () => (senses('array') ? SENSOR_STRENGTHS.array : 1);

	/** The share of the static that the ship clears. */
	function staticCleared(): number {
		if (simulated.filter === undefined) return effectsOf(ownShip).clearsInterference;
		return simulated.filter ? SENSOR_STRENGTHS.filter : 0;
	}

	const ORE_MS = 500;
	let oreSeen: { at: number; rocks: Asteroid[] } = { at: -Infinity, rocks: [] };

	/** The rocks with something in them, for a simulated ore pinger. */
	function oreAround(): Asteroid[] {
		const now = performance.now();
		if (now - oreSeen.at > ORE_MS) {
			const { x, y } = eye();
			const near = scene.asteroids.within(x, y, RADAR_REACH * arrayPower());
			oreSeen = { at: now, rocks: near.filter((rock) => lodeOf(rock)) };
		}
		return oreSeen.rocks;
	}

	function toggleLocalMap() {
		localMapOpen = !localMapOpen && mayOpenRadial();
		focusGame();
	}

	/** Opens the local map, or with the right button offers what can be done with that spot. */
	function pressRadar(event: MouseEvent & { currentTarget: HTMLElement }) {
		const { clientX, clientY, type, currentTarget } = event;
		if (type === 'click' && localMapOpen) return toggleLocalMap();
		if (malfunctions.down('radar')) return reply(SYSTEM_DOWN.radar);
		if (type === 'click') return toggleLocalMap();
		if (jump) return;
		const size = radarSize(canvas.clientWidth);
		const box = currentTarget.getBoundingClientRect();
		const from = (at: number, start: number) => ((at - start) / box.width - 0.5) * size;
		const spot = placeOnRadar(
			[from(clientX, box.left), from(clientY, box.top)],
			size,
			eye(),
			radarReach * arrayPower()
		);
		if (!spot) return openTargets();
		offerSpot({ ...spot, reach: RADAR_CLICK }, event);
	}

	/** Targets something that was clicked on the local map. */
	function pickOnMap(key: TargetEntry['key']) {
		if (jump || malfunctions.down('radar')) return;
		targetables()
			.find((entry) => entry.key === key)
			?.pick();
	}

	/**
	 * Opens a menu of what can be done with a spot in the system, and with whatever has the `key`, or
	 * else is closest to the spot within `reach`, as `awayFrom` measures it.
	 */
	function offerSpot(
		spot: { x: number; y: number } & (
			| { key: TargetEntry['key'] | null }
			| { reach: number; awayFrom: (place: { x: number; y: number }) => number }
		),
		{ clientX, clientY }: MouseEvent
	) {
		if (jump || malfunctions.down('radar')) return;
		const [near] =
			'key' in spot
				? targetables().filter(({ key }) => key === spot.key)
				: targetables()
						.filter((entry) => spot.awayFrom(entry) <= spot.reach)
						.toSorted((a, b) => spot.awayFrom(a) - spot.awayFrom(b));
		const object = system.objects.find((one) => one === near?.key);
		const edge = canvas.getBoundingClientRect();
		spaceMenu = {
			x: clientX - edge.left,
			y: clientY - edge.top,
			title: near?.name ?? 'Open space',
			known: near?.known,
			items: [
				...(near ? [{ label: 'Target', action: near.pick }] : []),
				object
					? { label: 'Fly there', action: () => flyTo(object) }
					: { label: 'Fly here', action: () => flyTo({ x: spot.x, y: spot.y }) },
				{ label: 'List everything here', action: () => void tick().then(openTargets) },
				...radialEntry()
			]
		};
	}

	/** Opens a menu for an instrument where it was right-clicked. */
	function offerOne(
		{ clientX, clientY }: MouseEvent,
		title: string,
		label: string,
		action: () => void
	) {
		const edge = canvas.getBoundingClientRect();
		spaceMenu = {
			x: clientX - edge.left,
			y: clientY - edge.top,
			title,
			items: [{ label, action }, ...radialEntry()]
		};
	}

	/** Opens the menu that right-clicking the target itself would open. */
	function offerTargeted({ clientX, clientY }: MouseEvent) {
		if (jump) return;
		const crate = targetCrate;
		const wreck = hulks.withId(targetHulk);
		const items = wreck
			? hulkActions(wreck)
			: targetShip
				? shipActions(targetShip)
				: target
					? objectActions(target)
					: crate
						? [{ label: 'Fly there', action: () => flyTo({ x: crate.x, y: crate.y }) }]
						: [];
		const edge = canvas.getBoundingClientRect();
		spaceMenu = {
			x: clientX - edge.left,
			y: clientY - edge.top,
			title: targetName() ?? 'No target',
			known: targetShip ? knownAs(targetShip) : undefined,
			items: [
				...items.filter(({ label }) => label !== 'Target'),
				...(targetName() ? [{ label: 'Clear target', action: clearTarget }] : []),
				{ label: 'Pick from list', action: () => void tick().then(openTargets) },
				...radialEntry()
			]
		};
	}

	/** Opens a menu for the course, with only what can be done right now. */
	function offerCourse({ clientX, clientY }: MouseEvent) {
		const items: SpaceMenuItem[] = [];
		if (!mapOpen && !mapHeld && !inArena)
			items.push({ label: 'Open map', action: () => !mapOpen && toggleMap() });
		if (onward || jump?.preparing) items.push({ label: 'Cancel jump', action: cancelJump });
		else if (course && !jump && !port && !inArena)
			items.push({ label: 'Jump', action: () => !jump && !onward && startJump() });
		if (!items.length) return;
		const edge = canvas.getBoundingClientRect();
		spaceMenu = {
			x: clientX - edge.left,
			y: clientY - edge.top,
			title: 'Hyperspace',
			items
		};
	}

	function pressInstrument(part: HudPart, event: MouseEvent & { currentTarget: HTMLElement }) {
		if (part === 'radar') return pressRadar(event);
		if (part === 'ping') return press(sendPing);
		if (part === 'range') {
			const next = RADAR_RANGE_ORDER.indexOf(options.current.radarRange) + 1;
			return press(() =>
				options.change({ radarRange: RADAR_RANGE_ORDER[next % RADAR_RANGE_ORDER.length] }, false)
			);
		}
		if (part === 'target')
			return event.type === 'contextmenu' ? offerTargeted(event) : openTargets();
		if (part === 'course' && event.type === 'contextmenu') return offerCourse(event);
		if (part === 'own' && event.type === 'contextmenu')
			return offerOne(event, 'Your ship', 'Flip Direction', () =>
				options.change({ shipFlipped: !options.current.shipFlipped }, false)
			);
		if (part === 'performance' && event.type === 'contextmenu')
			return offerOne(event, 'Performance', 'Options', () => showOptions('graphics'));
		press(() => {
			if (part === 'system' && !inArena)
				openCodex(isDissonant(system.id) ? undefined : { tab: 'systems', id: system.id });
			else if (part === 'course') toggleMap();
			else if (part === 'music') togglePanel('music');
			else if (part === 'pilots') togglePanel('online');
			else if (part === 'performance') options.change({ metrics: !options.current.metrics });
			else toggleStatus(part === 'pilot' ? 'pilot' : 'ship');
		});
	}

	const crateDetail = ({ find, tons }: Crate) =>
		find ? ('card' in find ? CARD_GAME : 'Helmet') : `Crate of ${tons} t`;

	function rockName({ material, mixed }: Asteroid): string {
		if (!effectsOf(ownShip).scoop) return 'Asteroid';
		return (
			[material, mixed].flatMap((id) => (id ? [ROCK_KINDS[id].name] : [])).join(' and ') ||
			'Asteroid'
		);
	}

	/** What the radial menu offers, for things that are done less often. It has six places at most where that works. `at` is where the mouse was. */
	function radialItems(at: { x: number; y: number } | null): RadialItem[] {
		const fitted = effectsOf(ownShip);
		const goods = GOOD_IDS.filter((good) => holdings.cargo[good]);
		const aboard: RadialItem[] = [
			{
				label: 'Jettison cargo',
				icon: RADIAL_ICONS.crate,
				disabled: !goods.length,
				note: goods.length ? undefined : 'Nothing to jettison',
				items: goods.map((good) => ({
					label: GOODS[good].name,
					icon: RADIAL_ICONS.crate,
					note: `Drop all ${holdings.cargo[good]} t`,
					action: () => jettison(good)
				}))
			}
		];
		if (kit && pad.active)
			aboard.push({
				label: abilities.portal ? 'Back through the portal' : 'Open a portal',
				icon: RADIAL_ICONS.vent,
				action: usePortal
			});
		if (gameRules.allFade || fitted.fade || fitted.cloak)
			aboard.push({
				label: !fitted.cloak ? 'Fade' : cloak.on ? 'Drop cloak' : 'Cloak',
				icon: RADIAL_ICONS.cloak,
				action: fadeOut
			});
		if (fitted.coolantFlush)
			aboard.push({ label: 'Vent heat', icon: RADIAL_ICONS.vent, action: flushCoolant });
		if (fitted.probes)
			aboard.push({ label: 'Survey probe', icon: RADIAL_ICONS.probe, action: () => probeAhead(at) });
		if (canFish(ownShip.shipClass))
			aboard.push({
				label: 'Cast line',
				icon: RADIAL_ICONS.fish,
				action: () => castLine()
			});
		// Its key has no button on a controller.
		const craft = pad.active && combat.craftNow();
		if (craft)
			aboard.push({
				label: `${craft.doing === 'docked' ? 'Launch' : 'Dock'} ${craftName.toLowerCase()}`,
				icon: RADIAL_ICONS.escorts,
				action: deployCraft
			});
		const items: RadialItem[] =
			aboard.length > 1
				? [{ label: 'Ship', icon: RADIAL_ICONS.ship, items: aboard }]
				: [...aboard];
		if (flying.length)
			items.push({
				label: 'Escorts',
				icon: RADIAL_ICONS.escorts,
				items: [
					...ESCORT_ORDERS.map(({ id, label }) => ({
						label,
						icon: RADIAL_ICONS.escorts,
						note: id === escortOrder ? 'Their orders now' : undefined,
						action: () => setEscortOrder(id)
					})),
					{ label: 'Attack target', icon: RADIAL_ICONS.aim, action: sendEscorts }
				]
			});
		items.push(
			{
				label: 'Target',
				icon: RADIAL_ICONS.aim,
				note: targetName() ?? undefined,
				items: targetItems()
			},
			{
				label: 'Social',
				icon: RADIAL_ICONS.social,
				items: [
					{ label: 'Leave a message', icon: RADIAL_ICONS.message, action: () => writeBeacon(me) },
					{ label: 'Raise flag', icon: RADIAL_ICONS.flag, action: raiseFlag },
					...(holdings.cosmetics.owned.includes('confetti-cannon')
						? [{ label: 'Fire confetti', icon: RADIAL_ICONS.confetti, action: fireConfetti }]
						: [])
				]
			},
			{
				label: 'Radio',
				icon: RADIAL_ICONS.radio,
				note: music.playing ? music.track.title : undefined,
				action: () => showPanel('music')
			}
		);
		if (inArena)
			items.push({
				label: 'Leave the arena',
				icon: RADIAL_ICONS.home,
				action: () => void leaveArena()
			});
		return [...items, ...toolItems()];
	}

	/** The rings for testers and admins. */
	function toolItems(): RadialItem[] {
		const items: RadialItem[] = [];
		if (rights.test && !inArena)
			items.push({
				label: 'Tester',
				icon: RADIAL_ICONS.flask,
				tone: 'tester',
				items: toned('tester', [
					{ label: 'Change ship', icon: RADIAL_ICONS.ship, action: () => togglePanel('shipyard') },
					giftItem('test'),
					cardsItem('test'),
					{
						label: 'Reset factions',
						icon: RADIAL_ICONS.reset,
						note: 'As for a new pilot',
						action: resetFactions
					},
					...(sandbox ? [] : [homeItem()])
				])
			});
		if (rights.edit || rights.admin)
			items.push({
				label: 'Admin',
				icon: RADIAL_ICONS.sliders,
				tone: 'admin',
				items: toned('admin', adminItems())
			});
		return items;
	}

	const toned = (tone: Tone, items: RadialItem[]) => items.map((item) => ({ ...item, tone }));

	const targetName = () => {
		if (targetShip) return nameOf(targetShip);
		const wreck = hulks.withId(targetHulk);
		if (wreck) return hulkTitle(wreck);
		return target?.name ?? (targetCrate ? crateText(targetCrate) : null);
	};

	/** What's under Target in the radial menu: picking one, and what can be done with the one there is. */
	function targetItems(): RadialItem[] {
		const items: RadialItem[] = [
			{
				label: 'Pick from list',
				icon: RADIAL_ICONS.list,
				action: () => void tick().then(openTargets)
			}
		];
		const [object, crate] = [target, targetCrate];
		if (targetShip)
			items.push(
				combat.downOf(targetShip) === 'derelict'
					? { label: 'Board', icon: RADIAL_ICONS.ship, action: board }
					: { label: 'Hail', icon: RADIAL_ICONS.hail, action: hailTarget }
			);
		else if (object) {
			if (answers(object))
				items.push({ label: 'Hail', icon: RADIAL_ICONS.hail, action: hailTarget });
			const { gateway } = asGate(object);
			if (object.landable || gateway)
				items.push({
					label: gateway ? 'Enter' : object.kind === 'station' ? 'Dock' : 'Land',
					icon: RADIAL_ICONS.land,
					action: () => pickLanding(object)
				});
		}
		const wreck = targetHulk;
		if (wreck)
			items.push({
				label: towLabel(towsHulk(wreck)),
				icon: RADIAL_ICONS.escorts,
				action: () => towHulk(wreck)
			});
		const ship = targetShip;
		const tow = ship && towFor(ship);
		if (ship && tow)
			items.push({
				label: towLabel(tow.hooked),
				icon: RADIAL_ICONS.escorts,
				action: () => hookUp(ship)
			});
		if (ship && mayPull(ship))
			items.push({
				label: pullLabel(ship),
				icon: RADIAL_ICONS.escorts,
				action: () => togglePull(ship)
			});
		if (ship && canFollow(ship))
			items.push(
				follow?.id === ship
					? { label: 'Stop following', icon: RADIAL_ICONS.escorts, action: () => stopFollowing() }
					: { label: 'Follow', icon: RADIAL_ICONS.escorts, action: () => followShip(ship) }
			);
		const drifting = crate ?? hulks.withId(wreck)?.ship;
		const place = object ?? (drifting && { x: drifting.x, y: drifting.y });
		if (!targetShip && place)
			items.push({ label: 'Fly there', icon: RADIAL_ICONS.fly, action: () => flyTo(place) });
		if (!targetShip && object && isHarbor(object))
			items.push(
				matching(object)
					? {
							label: 'Stop matching speed',
							icon: RADIAL_ICONS.escorts,
							action: () => stopMatching(object)
						}
					: { label: 'Match Speed', icon: RADIAL_ICONS.escorts, action: () => matchSpeed(object) }
			);
		return items;
	}

	const giftItem = (from: keyof typeof GIFTS): RadialItem => ({
		label: 'Give credits',
		icon: RADIAL_ICONS.credits,
		note: formatCredits(GIFTS[from]),
		action: () =>
			notify(
				sendToServer({ type: 'gift', from })
					? `Given ${formatCredits(GIFTS[from])}`
					: 'Not connected to the server'
			)
	});

	function giftCredits(): void {
		if (rights.admin) sendToServer({ type: 'gift', from: 'admin' });
		else if (rights.test) sendToServer({ type: 'gift', from: 'test' });
	}

	const cardsItem = (from: keyof typeof GIFTS): RadialItem => ({
		label: 'Give cards',
		icon: RADIAL_ICONS.cards,
		note: `Half of ${CARD_GAME}`,
		action: () => {
			if (!sendToServer({ type: 'gift', from, what: 'cards' }))
				notify('Not connected to the server');
		}
	});

	function resetFactions() {
		if (!sendToServer({ type: 'reset-standing' })) return notify('Not connected to the server');
		holdings = { ...holdings, standing: STARTING_STANDING };
		truces.clear();
		pursuit = null;
		pursued = false;
		combat.forget(true);
		notify('Every faction thinks of you as they do of a new pilot');
	}

	function homeItem(): RadialItem {
		const here = system === STARTING_SYSTEM;
		return {
			label: 'Return to home system',
			icon: RADIAL_ICONS.home,
			note: here ? 'You’re in it' : STARTING_SYSTEM.name,
			disabled: here,
			action: () => jumpStraightTo(STARTING_SYSTEM)
		};
	}

	/** What's under Admin in the radial menu. Tuning and editing are only for the dev machine. */
	function adminItems(): RadialItem[] {
		const items: RadialItem[] = [];
		if (rights.edit)
			items.push({
				label: 'Tune ship',
				icon: RADIAL_ICONS.ship,
				action: () => togglePanel('ship')
			});
		if (rights.edit && !sandbox)
			items.push({
				label: 'Edit system',
				icon: RADIAL_ICONS.system,
				action: () => togglePanel('system')
			});
		if (rights.admin)
			items.push({
				label: hunted.on ? 'Stop being hunted' : 'Be hunted',
				icon: RADIAL_ICONS.aim,
				action: () =>
					notify(
						hunted.toggle() ? 'Hunted: pirate squads will come looking for you' : 'No longer hunted'
					)
			});
		if (rights.admin) items.push(giftItem('admin'), cardsItem('admin'));
		return items;
	}

	/** What the radial menu offers while landed. With only one ring of tools, it opens on that. */
	function portItems(): RadialItem[] {
		const tools = toolItems();
		return (tools.length === 1 && tools[0].items) || tools;
	}

	function nothingInFront() {
		if (inHyperspace || menuOpen || mapOpen || deathReport) return false;
		return !panel || panel === 'sandbox';
	}

	const mayOpenRadial = () => !port && nothingInFront();

	/** Only testers and admins can open it while landed, on the port's main page. */
	function mayOpenPortRadial() {
		if (!port || portView !== 'port' || intro || locked) return false;
		return (rights.test || rights.edit || rights.admin) && nothingInFront();
	}

	function openRadial(keyDown: boolean, at = pointer) {
		if (jump || !(mayOpenRadial() || mayOpenPortRadial())) return;
		drag = held = null;
		spaceMenu = null;
		casting = false;
		radial = { items: port ? portItems() : radialItems(at), held: keyDown };
	}

	/** Opens the radial menu from a right-click menu, wherever Q would open it. */
	function radialEntry(at = pointer): SpaceMenuItem[] {
		if (jump || !(mayOpenRadial() || mayOpenPortRadial())) return [];
		return [{ label: 'Open radial menu', action: () => openRadial(false, at) }];
	}

	function openPortMenu(event: MouseEvent) {
		if (!port || event.defaultPrevented) return;
		const items = radialEntry();
		if (!items.length) return;
		event.preventDefault();
		const edge = canvas.getBoundingClientRect();
		spaceMenu = {
			x: event.clientX - edge.left,
			y: event.clientY - edge.top,
			title: port.name,
			items
		};
	}

	function closeRadial() {
		radial = null;
		focusGame();
	}

	function closeSpaceMenu() {
		spaceMenu = null;
		if (targetsOpen && menuRow?.isConnected) menuRow.focus({ preventScroll: true });
		else focusGame();
	}

	/** A shuttle going down to a place or coming back up from it, for ships too big to land. */
	interface ShuttleRun {
		place: SystemObject;
		up: boolean;
		at: number;
	}

	let shuttle: ShuttleRun | null = null;
	/** Those of other ships, and where each of those ships has its shuttle, by the ship's ID. */
	const otherShuttles = new Map<string, ShuttleRun>();
	const shuttlesAt = new Map<string, string | null>();

	/** Sends another ship's shuttle down or back up, once it says that it has landed or left. */
	function followShuttle(id: string, { landed }: ShipState) {
		const before = shuttlesAt.get(id);
		shuttlesAt.set(id, landed);
		if (before === undefined || before === landed) return;
		const place = system.objects.find((object) => object.id === (landed ?? before));
		if (place) otherShuttles.set(id, { place, up: !landed, at: time.now() });
	}

	/** What a black hole does for this pilot, or null for anything they can't fly into. */
	const holeWay = (object: SystemObject) =>
		wayThrough(object, { missions: holdings.missions, crew: holdings.crew, ship: ownShip });

	/** An object as the pilot finds it: a black hole they can fly into is a gateway. */
	function asGate(object: SystemObject): SystemObject {
		const way = object.gateway ? null : holeWay(object);
		if (!way) return object;
		const { exit } = way;
		if (!sandbox) return { ...object, gateway: exit };
		const other = system.objects.some(({ id }) => id === exit.object) ? exit.object : object.id;
		return { ...object, gateway: { system: system.id, object: other } };
	}

	/** The closest place to land at or fly into. */
	function closestWayIn(): SystemObject | null {
		const closest = closestLandable(system.objects.map(asGate), me);
		return system.objects.find(({ id }) => id === closest?.id) ?? null;
	}

	/** How much farther than usual the ship can land from. Gateways are always entered up close. */
	function reachFor(object: SystemObject): number {
		if (asGate(object).gateway) return 0;
		return sizeClassOf(SHIPS[shipClass]).landingReach * statsOf(ownShip).length;
	}

	/** Opens the port once the shuttle is down, and forgets it once it's back. */
	function moveShuttle() {
		if (!shuttle || time.now() - shuttle.at < SHUTTLE_SECONDS * 1000) return;
		if (!shuttle.up) {
			port = shuttle.place;
		}
		shuttle = null;
	}

	/** Draws the shuttle on its way, getting smaller as it goes down. */
	function drawShuttle(
		id: string,
		run: ShuttleRun,
		from: ShipState,
		paint: ReturnType<typeof ownPaint>,
		placeShip: (ship: ShipState, size: number, draw: (view?: ShipCameraView) => void) => void
	) {
		const t = Math.min(1, (time.now() - run.at) / (SHUTTLE_SECONDS * 1000));
		const eased = t * t * (3 - 2 * t);
		const down = run.up ? 1 - eased : eased;
		const { x: px, y: py } = run.place;
		const [dx, dy] = [px - from.x, py - from.y];
		const state: ShipState = {
			shipClass: 'shuttle',
			x: from.x + dx * down,
			y: from.y + dy * down,
			vx: 0,
			vy: 0,
			angle: Math.atan2(dx, -dy) + (run.up ? Math.PI : 0),
			thrust: true,
			boost: false,
			retro: false,
			landed: null,
			jumping: false
		};
		// Drawn larger than it really is, and with a light on it, so it can be followed from far out.
		const scale = 3 * (1 - 0.75 * down);
		placeShip(state, scale, (view) => {
			stage.lights.glow(0, 0, 60, [0.6, 0.8, 1], 0.5);
			stage.lights.draw();
			ships.draw(
				`shuttle-${id}`,
				state,
				0,
				0,
				paint,
				shipLightAt(system, state.x, state.y),
				undefined,
				undefined,
				view
			);
		});
	}

	/** Why a port won't let the pilot land and what they can do about it, or null if it will. */
	function refusalOf(place: SystemObject): string | null {
		const blocked = landingBlock(place);
		if (!blocked || licenseMissing('ports', place.id, holdings.licenses)) return blocked;
		return `${blocked}. Hail it (Y) to pay for clearance`;
	}

	/** What a port that lets the pilot land warns them about. */
	function warningsOf(place: SystemObject): string[] {
		const warnings = landingWarnings({ ...holdings, ship: ownShip }, place, system, atTruce);
		if (siege) warnings.push(`Landing gives up your fight for tribute from ${siege.port.name}`);
		return warnings;
	}

	const giveClearance = (place: SystemObject) =>
		(clearance = { port: place.id, warnings: warningsOf(place).join() });

	/** Whether the pilot has an answer from a port that still holds. */
	const isClear = (place: SystemObject) =>
		clearance?.port === place.id &&
		clearance.warnings === warningsOf(place).join() &&
		!landingBlock(place);

	/** Whether a port wants to be asked before the pilot lands. Where nobody lives, there's nobody to ask. */
	const mustAsk = (place: SystemObject) =>
		!place.gateway && !!portFaction(place, system) && !isClear(place);

	/** Asks a port for clearance and passes on its answer. True if nothing speaks against landing. */
	function askToLand(place: SystemObject): boolean {
		const refusal = refusalOf(place);
		if (refusal) {
			clearance = null;
			notify(refusal, 'alert');
			return false;
		}
		giveClearance(place);
		const warnings = warningsOf(place);
		const wait = isOccluded(place, system.objects) ? `. ${OCCLUDED}, so wait for it to clear` : '';
		if (!warnings.length) notify(`${place.name}: You’re clear to land (L)${wait}`);
		else
			notify(
				`${place.name}: You can land, but be warned. ${warnings.join('. ')}. Ask again to land anyway (L)${wait}`,
				'alert'
			);
		return !warnings.length;
	}

	const canDecideToLand = () => !port && !shuttle && !jump && !condition.derelict;

	/** Asks the target for clearance the first time, and lands the next. Without one, picks the closest place to land. */
	function askOrLand() {
		stopOnward();
		if (canDecideToLand()) {
			if (!target?.landable && !(target && asGate(target).gateway)) {
				autopilot = follow = null;
				const closest = closestWayIn();
				if (isBeacon(target))
					reply(`You can’t land on the beacon.${closest ? ` ${closest.name} has a pad.` : ''}`);
				aimAt(closest);
				if (closest && mustAsk(closest)) askToLand(closest);
				return;
			}
			if (mustAsk(target)) {
				askToLand(target);
				return;
			}
		}
		land();
	}

	/** Lands at a place picked from a menu. Asking and landing are one step, unless there's something to know first. */
	function pickLanding(place: SystemObject) {
		aimAt(place);
		if (canDecideToLand() && mustAsk(place) && !askToLand(place)) return;
		flyTo(place, true);
	}

	/** Lands on the target, flying there first if it's out of reach. Without one, targets the closest place to land. Takes off when landed. */
	function land() {
		if (jump) return;
		if (condition.derelict) return reply(NO_POWER);
		const way = target && asGate(target);
		autopilot = follow = null;
		if (shuttle) return;
		if (port) {
			if (sendsShuttle(SHIPS[shipClass])) shuttle = { place: port, up: true, at: time.now() };
			const { vx, vy } = motionOf(port);
			Object.assign(me, { vx, vy, landed: null });
			port = null;
			portView = 'port';
			market = missionNews = hires = null;
			leaveTable();
			refused = '';
		} else if (
			target &&
			(target.landable || way?.gateway) &&
			approach(target, me, reachFor(target)) !== 'far'
		) {
			const occluded = !way?.gateway && isOccluded(target, system.objects);
			if (!occluded && approach(target, me, reachFor(target)) === 'fast') return;
			if (way?.gateway) return enterGate(way);
			const refusal = refusalOf(target);
			if (refusal) return notify(refusal, 'alert');
			if (occluded) return flyTo(target, true);
			if (siege) combat.callOff(`siege:${sieges}`);
			loseSiege();
			clearance = null;
			cloak.drop();
			if (sendsShuttle(SHIPS[shipClass])) shuttle = { place: target, up: false, at: time.now() };
			else port = target;
			releaseKeys();
			boosting = false;
			repair();
			Object.assign(me, {
				vx: 0,
				vy: 0,
				thrust: false,
				boost: false,
				retro: false,
				landed: target.id
			});
		} else if (target && (target.landable || way?.gateway)) flyTo(target, true);
		else aimAt(closestWayIn());
	}

	/** Out of port at once, without taking off. */
	function leavePort() {
		me.landed = null;
		port = shuttle = null;
		portView = 'port';
		market = missionNews = hires = null;
		leaveTable();
		refused = '';
	}

	/** A named pilot's answer to being asked for a game. */
	function meetingFor({ ship, invite }: { ship: string; invite: CardInvite | null }) {
		const place = invite && system.objects.find(({ id }) => id === invite.port);
		if (invite)
			cardInvites = [...cardInvites.filter(({ opponent }) => opponent !== invite.opponent), invite];
		if (panel !== 'hail' || hail?.id !== ship) return;
		hail = {
			...hail,
			text: place
				? `Sure, meet you at ${barAt(place).name} on ${place.name}.`
				: 'I would, but there’s no bar around here for us.',
			note: place ? 'They’re on their way there now' : undefined,
			options: shipOptions(ship).filter(({ label }) => label !== ASK_FOR_GAME)
		};
	}

	function leaveTable() {
		if (cardTable?.view?.turn && !cardTable.view.host)
			notify(
				`You left your card game with ${opponentIn(cardTable.view).name}, so you lose it`
			);
		cardTable = cardDuel = null;
		cardAsks = [];
		puckMatch = null;
		puckInvite = null;
		puckNote = '';
	}

	/** Flies into a gateway, once the system on its other side has loaded. */
	function enterGate(gate: SystemObject) {
		const missing = licenseMissing('gates', gate.id, holdings.licenses, shipClass);
		if (missing) return notify(`${gate.name} only lets through pilots with the ${missing.name}`);
		const blocked = holeWay(gate)?.blocked;
		if (blocked) {
			if (PATHFINDER in holdings.crew.days) {
				mapOpen = false;
				panel = 'status';
				statusTab = 'crew';
			}
			return notify(blocked, 'alert');
		}
		const exits = exitsOf(gate);
		if (gate.adrift) return goThrough(gate, exits[Math.floor(Math.random() * exits.length)]);
		if (exits.length < 2) return goThrough(gate, exits[0]);
		hail = {
			id: gate.id,
			name: gate.name,
			detail: gate.kind === 'station' ? 'Hypergate' : 'Wormhole',
			text: 'The gate is open at this end. Where do you want to come out?',
			leave: 'Stay here',
			options: exits.flatMap((exit) => {
				const to = findSystem(exit.system);
				const other = to?.objects.find(({ id }) => id === exit.object);
				if (!to || !other) return [];
				return {
					label: `${other.name}, ${to.name}`,
					action: () => {
						panel = hail = null;
						goThrough(gate, exit);
					}
				};
			})
		};
		openChannel();
	}

	function goThrough(gate: SystemObject, exit: Gateway | undefined) {
		const to = findSystem(exit?.system);
		if (!to || !exit) return reply('Nothing comes back out of this one');
		if (approach(gate, me) === 'far') return reply(`Fly back into ${gate.name} to go through`);
		prepare(to);
		gateAhead = gate;
		gateExit = exit;
		checkGate();
	}

	function checkGate() {
		if (!gateAhead) return nearGate();
		if (approach(gateAhead, me) === 'far') {
			gateAhead = null;
			return;
		}
		const to = findSystem(gateExit?.system);
		const exit = to?.objects.find(({ id }) => id === gateExit?.object);
		if (!to || !exit || spare?.system !== to || !spare.scene.ready) return;
		moveObjects(to.objects, Date.now());
		setOff(Jump.through(system, to, me, { entry: gateAhead, exit, calm: isCalm() }));
		gateAhead = null;
	}

	/** Starts loading the other side of a gateway that the ship is headed for. */
	function nearGate() {
		if (jump || !target || distanceTo(target, me) > GATE_PRELOAD) return;
		const exits = exitsOf(asGate(target));
		if (target.adrift || exits.length !== 1) return;
		const to = findSystem(exits[0].system);
		if (to) prepare(to);
	}

	/** Everything from the server other than where the ships are. */
	/** How many messages the server has sent, apart from where ships are. */
	let serverAnswers = 0;

	function receive(
		data: Exclude<OrbitalVelocityServerMessage, OvShipsMessage | OvMovesMessage | OvFightMessage>
	) {
		if (data.type === 'puck-invite') {
			puckInvite = data.invite;
			puckNote = data.note ?? '';
			return;
		}
		if (data.type === 'puck-start') {
			if (port && portView === 'bar')
				puckMatch = { ...data.match, rally: new PuckRally(data.match.side) };
			else sendToServer({ type: 'puck', leave: data.match.id });
			return;
		}
		if (data.type === 'puck-news') {
			if (puckMatch?.id === data.match) puckMatch.rally.receive(data.news, performance.now());
			return;
		}
		if (data.type === 'puck-end') {
			if (puckMatch?.id === data.match) {
				puckMatch = null;
				puckNote = data.note ?? '';
			}
			return;
		}
		if (data.type === 'hits') {
			if (inHyperspace) return;
			for (const hit of data.hits) combat.hitFrom(data.by, hit, inReach());
			return;
		}
		if (data.type === 'inherit') {
			if (!inHyperspace) combat.adopt(data.from, data.ships, shown);
			return;
		}
		serverAnswers++;
		if (data.type === 'pilot') {
			const {
				credits,
				cargo,
				ages,
				fish,
				missions,
				standing,
				record,
				day,
				surveys,
				artifacts,
				stamps,
				goldStamps,
				licenses,
				dominated,
				hangar,
				quest,
				spares,
				storage,
				deals,
				languages,
				notes,
				talk,
				rounds,
				puckWins,
				helmet,
				helmets,
				title,
				cosmetics,
				deeds,
				runs,
				visited,
				dissonant,
				country,
				crew,
				cards,
				mail,
				events: waiting,
				sentence,
				escorts: carriers,
				grudge
			} = data;
			const had = holdings.deeds;
			const over = holdings.events.find(({ id }) => id === 'encounter-over');
			earned = [...earned, ...deeds.filter((id) => !had.includes(id))];
			const withAdded = (news: StampId[], now: PilotSave['stamps'], had: PilotSave['stamps']) => [
				...news,
				...(Object.keys(now) as StampId[]).filter(
					(id) => had[id] === undefined && !news.includes(id)
				)
			];
			newStamps = withAdded(newStamps, stamps, holdings.stamps);
			newGold = withAdded(newGold, goldStamps, holdings.goldStamps);
			holdings = {
				credits,
				cargo,
				ages,
				fish,
				missions,
				standing,
				record,
				day,
				surveys,
				artifacts,
				stamps,
				goldStamps,
				licenses,
				dominated,
				hangar,
				quest,
				spares,
				storage,
				deals,
				languages,
				notes,
				talk,
				rounds,
				puckWins,
				helmet,
				helmets,
				title,
				cosmetics,
				deeds,
				runs,
				visited,
				dissonant,
				country,
				crew,
				cards,
				mail,
				events: waiting,
				sentence,
				grudge,
				escorts: carriers
			};
			counter.set(credits);
			if (over && !waiting.some(({ id }) => id === over.id)) leaveEncounter(over.words);
		} else if (data.type === 'online') online = data.pilots;
		else if (data.type === 'elites') {
			elitesAway = data.away;
			if (data.news && !port) notify(data.news);
		} else if (data.type === 'pinged') {
			const ship = shown.find(([id]) => id === data.id)?.[1];
			if (ship && !inHyperspace) pings.send(data.id, ship, data.ping);
		} else if (data.type === 'flag') {
			if (!inHyperspace) flags.raise(data.id, data.country);
		} else if (data.type === 'confetti') throwConfetti(data.id);
		else if (data.type === 'anomaly') startAnomaly(data.anomaly);
		else if (data.type === 'sandbox') sandboxSent = data.scene;
		else if (data.type === 'signals') {
			if (data.system === system.id) signals.receive(data.signals);
		} else if (data.type === 'beacons') {
			if (data.system === system.id) beacons.receive(data.beacons);
		} else if (data.type === 'crates') {
			if (data.system === system.id && !inHyperspace) {
				crates.receive(data.crates, !!data.all, myId);
				if (!data.all && data.crates.some(({ find }) => find))
					notify('Something fell out of that rock. Fly over it to pick it up');
			}
		} else if (data.type === 'crate') {
			const crate = data.to && data.by ? crates.withId(data.id) : undefined;
			if (crate) combat.collect(data.by!, crate);
			if (data.to) crates.move(data.id, data.to);
			else crates.remove(data.id);
		} else if (data.type === 'hulks') {
			if (data.system === system.id && !inHyperspace) receiveHulks(data);
		} else if (data.type === 'breakup') {
			if (!inHyperspace) breakUpHere(data.lost);
		} else if (data.type === 'fallen') {
			if (!data.back) fallen.set(data.id, 'breaking');
			else if (fallen.delete(data.id)) wrecks.forget(data.id);
		} else if (data.type === 'whale') calledWhale = { ...data.visit, start: time.date() };
		else if (data.type === 'port') {
			const prices = checkedPrices(data.prices);
			market = { ...data, prices };
			marketSilent = false;
			clearTimeout(marketWait);
			if (prices && !isDissonant(system.id))
				seenPrices = rememberPrices(seenPrices, data.port, prices, !trial);
		} else if (data.type === 'ready') {
			ready = data.saves;
			if (!ready)
				refuseStart(
					'The server is online but can’t save your progress right now. Try again in a few minutes.'
				);
		} else if (data.type === 'saving') saving = data.saving;
		else if (data.type === 'log')
			captainsLog = [...captainsLog.slice(0, data.from), ...data.entries];
		else if (data.type === 'copy') {
			if (account && !trial && !sandbox) storeCopySoon(account.id, account.name, data);
		} else if (data.type === 'missions') {
			if (port) missionNews = data;
			else notify(newsLines(data).join(' · '));
		} else if (data.type === 'world') {
			changePort(() => setProjects(data.world.projects));
			setEvents(data.world.events);
			setRoamers(data.world.roamers);
			setSharedEdits(data.world.edits);
			if (data.news) notify(data.news);
		} else if (data.type === 'projects') {
			changePort(() => {
				for (const id of projectIds()) setDeliveries(id, data.delivered[id] ?? 0);
			});
			const rebuilt = data.finished && projectPort(data.finished);
			if (rebuilt)
				notify(
					PROJECTS[data.finished!].closes
						? `${rebuilt.port.name} in the ${rebuilt.system.name} system has been rebuilt and is open again`
						: `${rebuilt.port.name} in the ${rebuilt.system.name} system has every delivery it asked for`
				);
		} else if (data.type === 'offer') {
			if (panel === 'hail' && hail?.id === data.ship) hail = { ...hail, offer: data.offer };
		} else if (data.type === 'rounds') rearmed(data.rounds, data.auto);
		else if (data.type === 'fuel') refueled(data);
		else if (data.type === 'surveyed') {
			if (data.pay) notify(`Survey data sold for ${formatCredits(data.pay)}`);
		} else if (data.type === 'hires') hires = data;
		else if (data.type === 'joined') welcome(data.crew);
		else if (data.type === 'mail') {
			addNews(mailNote(data.letters));
		} else if (data.type === 'arena') {
			arenaNews(data);
		} else if (data.type === 'battle') {
			cardTable = 'off' in data ? null : data;
			if (!cardTable?.view?.rival) cardDuel = null;
		} else if (data.type === 'duel') {
			const { left, ...duel } = data.duel;
			cardDuel = { ...duel, until: left === null ? null : Date.now() + left };
		} else if (data.type === 'card-asks') {
			cardAsks = data.asks;
		} else if (data.type === 'meet') {
			meetingFor(data);
		} else if (data.type === 'found') {
			const found = data.cards.filter((id) => id !== cardTable?.over?.card);
			const captains = CAPTAIN_CARD_IDS.filter((id) => holdings.cards.found[id]).length;
			const gift = found.find((id) => CARDS[id].pilot === traders.get(hail?.id ?? '')?.pilot);
			if (panel === 'hail' && hail && gift && CARDS[gift].pilot)
				hail = {
					...hail,
					note: `${hail.name} gave you their ${CARD_GAME} card. That’s ${captains} of ${CAPTAIN_CARD_IDS.length} captains.`
				};
			else if (found.length) addNews(cardNote(found));
		} else if (data.type === 'escorts') {
			escorts = data.escorts;
			const left = data.left ?? [];
			if (left.length)
				notify(
					`${left.join(' and ')} ${left.length > 1 ? 'have' : 'has'} flown the last jump of the contract`
				);
			if (data.spilled)
				notify(`${data.spilled} t of your cargo went adrift. Nobody has room for it now`, 'alert');
			const staying = escorts.filter(({ jumps }) => jumps !== 1);
			const short = shortWith({ ship: ownShip, ...holdings, escorts }, staying);
			if (short)
				notify(
					`An escort’s contract ends on your next jump, and you’ll be ${short} t of space short without them`,
					'alert'
				);
		} else if (data.type === 'refused') {
			if (eventShown) {
				eventRefused = data.text;
				return;
			}
			refused = data.text;
			if (panel === 'hail' && hail) hail = { ...hail, note: data.text };
			else if (!port) notify(data.text);
		} else if (data.type === 'astray') findShip();
		else if (data.type === 'yours') {
			takeBack(data.ship);
			if (data.swap) boardShip(data.swap);
			if (data.note) addNews(data.note);
		} else if (data.type === 'named') ownShip = renamed(ownShip, data.name);
		else outcome(data);
	}

	/** Says something along with the news in port, or on its own in space. */
	function addNews(note: string) {
		if (!port) return notify(note);
		const { done = [], failed = [], notes = [], asides = [] } = missionNews ?? {};
		missionNews = { done, failed, notes, asides: [...asides, note] };
	}

	/** The server wouldn't sell what the pilot tried to buy, so the ship goes back to what it was. */
	function takeBack(ship: SavedShip) {
		ownShip = ship;
		me.shipClass = ship.shipClass;
		fitSent = true;
		repair(ship.rounds ?? null);
	}

	/** The pilot has changed ships at a yard, which fills the tanks of whatever leaves it. */
	function boardShip(swap: number) {
		shipSwap = swap;
		condition.refuel(ownShip);
		chart();
	}

	/** What came of something the pilot asked for or did, which the server settles. */
	function outcome(data: OvOutcome) {
		if (data.type === 'cleared') {
			cleared.set(data.port, holdings.day);
			const place = system.objects.find(({ id }) => id === data.port);
			if (!place) return;
			giveClearance(place);
			notify(`${place.name} will let you land`);
			if (hail?.port === place)
				hail = portHail(place, 'Fine. Come in quietly, and don’t make us regret it.');
		} else if (data.type === 'fined') {
			const { name } = FACTIONS[data.faction];
			const fine = formatCredits(data.fine);
			notify(
				data.tons
					? `${name} took ${data.tons} t of contraband and fined you ${fine}`
					: data.fine
						? `${name} fined you ${fine} for what your ship is fitted with`
						: `${name} found nothing to fine you for`
			);
		} else if (data.type === 'plundered') {
			plundered.add(
				data.piece === undefined ? `${data.ship}:${data.take}` : `${data.ship}:gear:${data.piece}`
			);
			if (data.emptied) ships?.fill(data.ship, 0);
			if (data.fuel) condition.fuel = Math.min(fuelCapacityOf(ownShip), condition.fuel + data.fuel);
			if (hail?.id === data.ship)
				hail = { ...hail, note: data.text, options: plunderOptions(data.ship) };
			else notify(data.text);
		} else if (data.type === 'jettisoned') {
			notify(`${data.tons} t of ${GOODS[data.good].name.toLowerCase()} put out of the hold`);
		} else if (data.type === 'scooped') {
			scooping = 0;
			if (data.find) {
				// The server says which cards turned up by itself.
				if ('helmet' in data.find)
					notify(`You found the ${rockFindName(data.find)}. It’s on your Pilot page`);
				return;
			}
			if (data.good === LIGHTNING_ROD.good && data.tons)
				return notify(
					`Lightning rod: ${data.tons} t of ${GOODS[data.good].name.toLowerCase()}`
				);
			if (data.tons && GOODS[data.good].gas) {
				gasHaul = { tons: gasHaul.tons + data.tons, at: time.now(), good: data.good };
				return;
			}
			notify(
				data.tons
					? data.spare
						? `Picked up: ${spareName(data.spare)}`
						: `Picked up ${data.tons} t of ${GOODS[data.good].name.toLowerCase()}`
					: 'The hold is full'
			);
		} else if (data.type === 'missed') {
			scooping = 0;
			notify('Someone else got to that crate first');
		} else if (data.type === 'caught')
			notify(
				data.kept
					? `Caught a space fish · ${holdings.fish} aboard`
					: 'There’s no room in the hold for the fish'
			);
		else if (data.type === 'paid') paidShip(data);
		else if (data.type === 'bribed') bribedShip(data);
		else if (data.type === 'taught') taught(data);
		else if (data.type === 'spoke') spoke(data);
		else if (data.type === 'tribute') tributeNews(data);
		else dice = data;
	}

	/** A ship that was attacking leaves the pilot alone, and so do the others with it. */
	function breakOff(id: string) {
		combat.paidOff(id);
		truces.set(factions.get(id) ?? 'pirates', time.now() + TRUCE_MS);
		if (panel === 'hail' && hail?.id === id) {
			panel = null;
			focusGame();
		}
	}

	/** A crew taught the pilot some of their language. */
	function taught({
		ship: id,
		language,
		skill,
		word,
		notes
	}: Extract<OvOutcome, { type: 'taught' }>) {
		const { name } = LANGUAGES[language];
		if (notes) {
			const note = `They put ${notes === 1 ? 'one of your notes' : `${notes} of your notes`} into Common. Your ${name} is at ${skill}%`;
			if (hail?.id === id) hail = { ...hail, note, options: shipOptions(id) };
			else notify(note);
			return;
		}
		const learned = word ? `“${word.said}” means ${word.word}. ` : 'Mostly practice this time. ';
		const note = `${learned}Your ${name} is at ${skill}%`;
		if (hail?.id === id) hail = { ...hail, note, translated: true, options: shipOptions(id) };
		else notify(note);
	}

	/** How it went when the pilot tried someone's own language on them. */
	function spoke({ to, language, worked }: Extract<OvOutcome, { type: 'spoke' }>) {
		const { name } = LANGUAGES[language];
		const place = system.objects.find(({ id }) => id === to);
		if (place) {
			if (!worked && hail?.port === place)
				hail = portHail(place, 'What was that supposed to be? The answer is no.');
			return;
		}
		if (worked && combat.isHostile(to)) {
			breakOff(to);
			return notify(`${nameOf(to)} hears its own language and breaks off`);
		}
		const note = worked
			? `They’re glad to hear some ${name}, and think better of you for it`
			: 'You get a word wrong, and by the silence it was an important one';
		if (hail?.id === to) hail = { ...hail, note, options: shipOptions(to) };
		else notify(note);
	}

	/** A ship took the pilot's money: to break off, for fuel, or to patch the hull. */
	function paidShip({ ship: id, why }: Extract<OvOutcome, { type: 'paid' }>) {
		if (why === 'bribe') {
			breakOff(id);
			return notify(`${nameOf(id)} takes the money and breaks off`);
		}
		if (why === 'fuel') takeFuel();
		else condition.health = Math.min(condition.hull, condition.health + condition.hull * PATCHED);
		const note =
			why === 'fuel'
				? 'They pump a jump’s worth of fuel across'
				: 'Their crew patches the worst of the hull';
		if (hail?.id === id) hail = { ...hail, note, options: shipOptions(id) };
		else notify(note);
	}

	/** A ship paid the pilot to forget what's in its hold. */
	function bribedShip({ ship: id, credits }: Extract<OvOutcome, { type: 'bribed' }>) {
		bribedBy.add(id);
		const note = `They send over ${formatCredits(credits)}, and you never saw a thing`;
		if (hail?.id === id) hail = { ...hail, note, options: shipOptions(id) };
		else notify(`${nameOf(id)} sent over ${formatCredits(credits)}`);
	}

	/** A port's answer to a demand for tribute. */
	function tributeNews({ port: id, step }: Extract<OvOutcome, { type: 'tribute' }>) {
		const place = portNamed(id);
		if (!place) return;
		if (step === 'released') {
			notify(`${place.name} no longer pays you tribute`);
			if (hail?.port === place) hail = portHail(place, 'We won’t pretend we’ll miss you.');
			return;
		}
		if (step === 'won') {
			siege = null;
			return notify(
				`${place.name} gives in, and pays you ${formatCredits(tributeOf(place))} a day`
			);
		}
		siege = { port: place, wave: 0, waves: wavesOf(place), at: time.now() + 1500 };
		if (panel === 'hail' && hail?.port === place) {
			panel = null;
			focusGame();
		}
		notify(
			`${place.name} is sending out its defenders. Destroy or capture every one of them`,
			'alert'
		);
	}

	/** Brings out the next wave of the defenders of a port the pilot demanded tribute from. */
	function stepSiege() {
		if (!siege || siege.at === null || time.now() < siege.at) return;
		const { port: place, wave } = siege;
		siege.at = null;
		const arrived = combat.hunt(
			defendersOf(place, wave),
			{ ...me, x: place.x, y: place.y },
			place.radius + DEFENDERS_OUT,
			undefined,
			{
				quest: `siege:${++sieges}`,
				stays: true,
				faction: portFaction(place, system) ?? 'pirates'
			}
		);
		addLocalShips();
		for (const [id, ship] of arrived) dressNpc(id, ship.shipClass);
	}

	/** A wave of a port's defenders is beaten: the next comes out, or the port gives in. */
	function siegeEvent(what: 'cleared' | 'leader') {
		if (!siege || what !== 'cleared') return;
		siege.wave++;
		if (siege.wave >= siege.waves) {
			sendToServer({ type: 'tribute', port: siege.port.id, step: 'won' });
			return;
		}
		siege.at = time.now() + TRIBUTE.between * 1000;
		notify(`Wave ${siege.wave} of ${siege.waves} is beaten. ${siege.port.name} is sending another`);
	}

	/** Ends a fight for tribute, which only counts if it's won in one go. */
	function loseSiege() {
		if (!siege) return;
		notify(`${siege.port.name} has held out. You’d have to start over`);
		siege = null;
	}

	/** Why a port won't let the pilot land just now, or null if it will. */
	function landingBlock(place: SystemObject): string | null {
		if (cleared.get(place.id) === holdings.day || holdings.dominated.includes(place.id))
			return null;
		const refusal =
			clipperRun(holdings)?.to?.port === place.id ? null : landingRefused(place, holdings);
		if (refusal) return refusal;
		return portFaction(place, system) && effectsIn(system.id, Date.now()).closed
			? `${place.name} is under quarantine and isn’t letting anyone land`
			: null;
	}

	/** What a port says when it's hailed, and what the pilot can ask of it. */
	function portHail(place: SystemObject, text?: string): Hail {
		const faction = portFaction(place, system);
		const blocked = landingBlock(place);
		const pays = holdings.dominated.includes(place.id);
		const fighting = siege?.port.id === place.id;
		const options: HailOption[] = [];
		if (blocked && !licenseMissing('ports', place.id, holdings.licenses))
			options.push({
				label: `Pay for clearance · ${formatCredits(portBribe(place, shipClass))}`,
				icon: 'valuables',
				note: 'Good for the rest of the day',
				action: () => ask({ type: 'bribe', port: place.id })
			});
		if (blocked && faction && !licenseMissing('ports', place.id, holdings.licenses))
			options.push(
				...speakOption(faction, `${place.id}:${holdings.day}`, { type: 'speak', port: place.id })
			);
		if (pays)
			options.push({
				label: 'Stop taking tribute',
				calm: true,
				icon: 'standing',
				mood: 'friendly',
				note: `It pays you ${formatCredits(tributeOf(place))} a day`,
				action: () => ask({ type: 'tribute', port: place.id, step: 'release' })
			});
		else if (place.kind === 'station' && !fighting)
			options.push({
				label: 'Demand tribute',
				icon: 'standing',
				mood: 'hostile',
				note: `Beat ${wavesOf(place)} waves of defenders first`,
				title: `It sends out ${wavesOf(place)} waves of defenders. Beat them all without landing or losing power, and it pays you ${formatCredits(tributeOf(place))} a day.`,
				action: () => {
					const why = cantDemand(place, holdings, ratingOf(holdings.record).level);
					if (why && hail) hail = { ...hail, note: why };
					else ask({ type: 'tribute', port: place.id, step: 'demand' });
				}
			});
		return {
			id: `port:${place.id}`,
			port: place,
			helmet: crewHelmet(place.id, faction),
			name: place.name,
			detail: [
				kindOf(place),
				...(faction ? [FACTIONS[faction].name] : []),
				`Tech ${techOf(place)}`
			].join(' · '),
			text:
				text ??
				(fighting
					? 'You’ll have to get through all of us first.'
					: pays
						? 'Your tribute is ready, as always.'
						: blocked
							? 'You are not welcome here. Turn around.'
							: `You’re clear to land. Welcome to ${place.name}.`),
			note: text ? undefined : (blocked ?? (warningsOf(place).join('. ') || undefined)),
			options
		};
	}

	/** Calls a port, to pay for clearance to land or to demand tribute. */
	function hailPort(place: SystemObject) {
		if (!portFaction(place, system)) return reply(`Nobody answers from ${place.name}`);
		hail = portHail(place);
		if (!landingBlock(place)) giveClearance(place);
		openChannel();
	}

	const answers = (place: SystemObject) =>
		!!recordingOf(place) || (place.landable && !place.gateway && !!portFaction(place, system));

	function hailRecording(place: SystemObject) {
		const recording = recordingOf(place);
		if (!recording) return;
		hail = {
			id: `relic:${place.id}`,
			port: place,
			name: place.name,
			detail: recording.detail,
			text: recording.says,
			options: recording.asks.map(({ label, answer }) => ({
				label,
				calm: true,
				action: () => {
					if (hail?.port === place) hail = { ...hail, note: answer };
				}
			}))
		};
		openChannel();
	}

	/** What's left to take off a boarded ship. */
	function plunderOptions(id: string): HailOption[] {
		const ship = shown.find(([other]) => other === id)?.[1];
		if (!ship || combat.wingmateOf(id)) return [];
		const faction = factions.get(id) ?? null;
		const booty = bootyOf(id, ship.shipClass, faction);
		const left = (kind: PlunderKind) => !plundered.has(`${id}:${kind}`);
		const take = (kind: PlunderKind) => () =>
			ask({ type: 'plunder', ship: id, shipClass: ship.shipClass, faction, take: kind });
		const options: HailOption[] = [];
		if (booty.credits && left('credits'))
			options.push({
				label: `Take ${formatCredits(plunderedCredits(booty.credits, holdings.crew, ownShip.shipClass))}`,
				icon: 'valuables',
				action: take('credits')
			});
		if (booty.cargo && left('cargo') && !robbed.has(id))
			options.push({
				label: `Take ${cargoLine(booty.cargo).toLowerCase()}`,
				icon: 'cargo',
				action: take('cargo')
			});
		if (left('fuel'))
			options.push({
				label: `Take ${booty.fuel / JUMP_FUEL} jumps of fuel`,
				icon: 'liquids',
				action: take('fuel')
			});
		if (booty.rounds && left('ammo') && magazinesOf(ownShip).length)
			options.push({ label: 'Take ammunition', icon: 'weapons', action: take('ammo') });
		return options;
	}

	/** Equipment that's still aboard the boarded ship. */
	function lootOf(id: string): Loot[] {
		const ship = shown.find(([other]) => other === id)?.[1];
		if (!ship || combat.wingmateOf(id)) return [];
		const faction = factions.get(id) ?? null;
		const room = roomFor({ ship: ownShip, ...holdings }, null);
		return gearOf(id, ship.shipClass, faction).flatMap((spare, piece) => {
			const key = `${id}:gear:${piece}`;
			if (plundered.has(key)) return [];
			const tons = spareMass(spare);
			return [
				{
					id: key,
					name: spareName(spare),
					tons,
					why: tons > room ? `${tons} t, and your hold has room for ${room} t` : null,
					take: () =>
						ask({
							type: 'plunder',
							ship: id,
							shipClass: ship.shipClass,
							faction,
							take: 'gear',
							piece
						})
				}
			];
		});
	}
	let loot = $derived(hail?.boarded ? lootOf(hail.id) : []);

	/** A try at someone's own language, for a pilot who knows some of it and hasn't tried it on them yet. */
	function speakOption(
		faction: FactionId,
		to: string,
		message: OrbitalVelocityClientMessage
	): HailOption[] {
		const { language } = SPEECH[faction];
		const odds = speakingOdds(holdings.languages[language] ?? 0);
		if (!odds || spokenTo.has(to)) return [];
		return [
			{
				label: `Speak ${LANGUAGES[language].name} · ${Math.round(odds * 100)}%`,
				icon: 'talk',
				mood: 'friendly',
				note: 'It may win them over. You get one try',
				title: 'The more of it you know, the likelier it goes down well. You get one try.',
				action: () => {
					spokenTo.add(to);
					ask(message);
				}
			}
		];
	}

	/** What a pilot can do about a crew's language: learn some of it, or try it on them. */
	function languageOptions(id: string, faction: FactionId | null): HailOption[] {
		if (!faction) return [];
		const { language } = SPEECH[faction];
		const { name } = LANGUAGES[language];
		const options = speakOption(faction, id, { type: 'speak', ship: id, faction });
		if (
			!combat.isHostile(id) &&
			!taughtBy.has(id) &&
			(holdings.languages[language] ?? 0) < LEARNING.most
		)
			options.push({
				label: voiceFor(id)?.common === 'fluent' ? `Ask for some ${name}` : 'Ask for a translation',
				calm: true,
				icon: 'talk',
				mood: 'friendly',
				note: `You pick up a bit of ${name}`,
				title: `They explain what they’re saying, and you pick up a bit of ${name}. Each ship teaches you once.`,
				action: () => {
					taughtBy.add(id);
					ask({ type: 'lesson', ship: id, faction });
				}
			});
		const waiting = toTranslate(holdings, language).length;
		if (
			waiting &&
			!combat.isHostile(id) &&
			!translatedBy.has(id) &&
			voiceFor(id)?.common !== 'none'
		)
			options.push({
				label: waiting === 1 ? 'Show them a note' : `Show them ${waiting} notes`,
				calm: true,
				icon: 'notes',
				mood: 'friendly',
				note: `They put ${waiting === 1 ? 'it' : 'them'} into Common for you`,
				title: `They put your notes in ${name} into Common, and you pick up some of it along the way. Each ship does this once.`,
				action: () => {
					translatedBy.add(id);
					ask({ type: 'translate', ship: id, faction });
				}
			});
		return options;
	}

	const ASK_FOR_GAME = `Request a game of ${CARD_GAME}`;

	/** What the pilot can ask of a ship that answered a hail. */
	function shipOptions(id: string): HailOption[] {
		const ship = shown.find(([other]) => other === id)?.[1];
		const tow = towFor(id);
		if (tow)
			return [
				{
					label: towLabel(tow.hooked),
					calm: true,
					icon: 'missions',
					note: tow.hooked
						? 'They wait here until you come back'
						: 'You have to be right beside them',
					action: () => hookUp(id)
				}
			];
		if (!ship || combat.wingmateOf(id)) return [];
		if (id === hector.ship) return hectorOptions();
		if (id === helpers.ship && helpers.kind === 'patrol') return rescueOptions();
		const faction = factions.get(id) ?? null;
		const pay = (why: PayReason) => () =>
			ask({ type: 'pay', ship: id, shipClass: ship.shipClass, faction, why });
		if (combat.isHostile(id))
			return combat.bribable(id)
				? [
						...(takesBribes(holdings.standing, faction)
							? [
									{
										label: `Pay them off · ${formatCredits(shipBribe(ship.shipClass))}`,
										icon: 'valuables' as const,
										note: 'They leave you alone for a while',
										title: 'They break off, and so do the others with them, for a while.',
										action: pay('bribe')
									}
								]
							: []),
						...languageOptions(id, faction)
					]
				: [];
		const options = languageOptions(id, faction);
		if (isMerchant(id))
			options.unshift({
				label: 'See what’s for sale',
				calm: true,
				icon: 'valuables',
				note: 'None of it is cheap',
				action: () => showPanel('merchant')
			});
		if (canBribe(id, ship))
			options.unshift({
				label: `Take a bribe · ${formatCredits(shakedownPay(ship.shipClass))}`,
				icon: 'valuables',
				note:
					Math.hypot(ship.x - me.x, ship.y - me.y) > SHAKEDOWN.reach
						? 'You have to be closer'
						: 'You forget what’s in their hold',
				title: 'They pay you to forget about the contraband, and fly on. Each ship pays once.',
				action: () => ask({ type: 'shakedown', ship: id, shipClass: ship.shipClass, faction })
			});
		const player = playerOf(traders.get(id)?.pilot);
		if (player && !cardInvites.some((one) => one.opponent === player.id && one.until > Date.now()))
			options.unshift({
				label: ASK_FOR_GAME,
				calm: true,
				icon: 'cards',
				mood: 'friendly',
				note: 'In a bar around here',
				action: () => sendToServer({ type: 'cards', meet: id })
			});
		if (condition.fuel <= fuelCapacityOf(ownShip) - JUMP_FUEL)
			options.push({
				label: `Buy a jump of fuel · ${formatCredits(LAW.fuel)}`,
				icon: 'liquids',
				note: 'They pump it across',
				action: pay('fuel')
			});
		if (condition.health < condition.hull * 0.98)
			options.push({
				label: `Ask for repairs · ${formatCredits(repairsCost(shipClass))}`,
				icon: 'equipmentSpare',
				note: 'They patch up your hull',
				action: pay('repairs')
			});
		if (!robbed.has(id))
			options.push({
				label: 'Demand their cargo',
				icon: 'cargo',
				mood: 'hostile',
				note: 'They may shoot instead',
				title:
					'A bigger ship and a name for fighting make them likelier to hand it over. Warships never do, and whoever refuses may shoot.',
				action: () => demandCargo(id)
			});
		return options;
	}

	/** Tells a ship to hand its cargo over. It puts it out for the taking, or takes offence. */
	function demandCargo(id: string) {
		const ship = shown.find(([other]) => other === id)?.[1];
		if (!ship || !hail) return;
		const faction = factions.get(id) ?? null;
		const theirs = SHIPS[ship.shipClass];
		const temper = temperamentOf(theirs, faction, id).id;
		const edge = SHIPS[shipClass].tier - theirs.tier;
		const chance =
			temper === 'warship' || temper === 'raider'
				? 0
				: Math.max(0.05, Math.min(0.9, 0.25 + edge * 0.2 + ratingOf(holdings.record).level * 0.04));
		robbed.add(id);
		if (Math.random() >= chance) {
			combat.provoke(id, ship, inReach());
			panel = null;
			focusGame();
			return reply(`${nameOf(id)} won’t hand anything over`);
		}
		const booty = bootyOf(id, ship.shipClass, faction).cargo;
		const cargo = booty && { ...booty, tons: Math.min(booty.tons, PLUNDER.mostSpilled) };
		sendToServer({ type: 'robbed', faction });
		const handed = cargo && lostShip(id);
		if (handed) {
			sendToServer({ type: 'spill', handed: true, ...handed });
			ships.fill(id, 0);
		}
		hail = {
			...hail,
			text: cargo ? 'Take it. Just leave us the ship.' : 'Look for yourself. We’re running empty.',
			note: cargo ? `${cargoLine(cargo)} is drifting off their stern` : undefined,
			options: []
		};
	}

	const atTruce = (faction: FactionId) =>
		!!clipperRun(holdings) ||
		hasTruce(holdings.licenses, faction) ||
		(faction === 'pirates' && pirateTruce(holdings.crew, ownShip.shipClass)) ||
		(truces.get(faction) ?? 0) > time.now();

	/** Whether a faction doesn't bother with the pilot's ship, which it does once the ship picks a fight with one of its own. */
	const ignoredBy = (faction: FactionId) =>
		(isNomad(ownShip.shipClass) ||
			(faction === 'pirates' && hasUndesiredCargo(ownShip.shipClass))) &&
		!combat.hasProvoked(faction);

	/** Whether the pilot has to wait for a patrol to look through the hold. */
	const inspected = () => {
		const run = clipperRun(holdings);
		return !!run && !run.visited && inspections.holding;
	};

	/** Brings in the patrols that look through the hold on the way, and sends each one off once it's done. */
	function stepInspections(dt: number, run: Mission) {
		const cue = inspections.step(dt, run.to?.system === system.id ? 3 : 1);
		if (!cue) return;
		if (cue.do === 'leave') return combat.dismiss(cue.id);
		const rules = factionOf(system);
		const faction = rules && rules !== 'pirates' ? rules : 'blue';
		const name = INSPECTORS[Math.floor(Math.random() * INSPECTORS.length)];
		const ship: ShipClassId = 'corvette';
		const who = { name, ship, faction, behaviorClass: 'patrol' as const };
		const id = combat.visit(who, me, INSPECTIONS.arrives);
		inspections.came(id);
		addLocalShips();
		dressNpc(id, ship);
	}

	/**
	 * What the pilot's standing brings on them: warships of a faction that has them down as
	 * hostile open fire, pirates try their luck anywhere, patrols look through the hold, and a
	 * faction that's hunting them sends ships.
	 */
	function stepLaw(dt: number, fighting: [string, ShipState][], foe: Foe | null) {
		if (!foe || inHyperspace || inArena || (sandbox && !sandboxNow?.law)) return;
		const going = effectsIn(system.id, Date.now());
		const lent = clipperRun(holdings);
		const run = lent && !lent.visited ? lent : null;
		if (run) stepInspections(dt, run);
		for (const faction of LAWFUL)
			if (isHostileTo(holdings.standing, faction) && !atTruce(faction) && !ignoredBy(faction))
				combat.ambush(
					fighting,
					{ ...foe, shipClass: me.shipClass },
					faction,
					LAW.attack * dt,
					true
				);
		const friend = (holdings.standing.pirates ?? 0) >= LAW.pirateFriend;
		const empty =
			!GOOD_IDS.some((good) => holdings.cargo[good]) &&
			!holdings.missions.some(({ loaded, cargo }) => loaded && cargo?.kind === 'goods');
		const tempted = empty
			? fighting.filter(([id, ship]) => !npcScanner(id, ship.shipClass, factions.get(id)))
			: fighting;
		const spared = friend || atTruce('pirates') || ignoredBy('pirates');
		if (!regionOf(system.id)?.hostile && !spared)
			combat.ambush(
				tempted,
				{ ...foe, shipClass: me.shipClass },
				'pirates',
				(going.raid ? LAW.raid : LAW.piracy) * dt
			);
		const patrols = fighting.flatMap(([id, ship]) => {
			const faction = factions.get(id);
			if (!faction || faction === 'pirates' || combat.isHostile(id) || combat.downOf(id)) return [];
			if (combat.wingmateOf(id) || combat.isEscort(id)) return [];
			return temperamentOf(SHIPS[ship.shipClass], faction).id === 'warship'
				? [{ id, ship, faction }]
				: [];
		});
		const carrying = (faction: FactionId) =>
			carriesContraband({ ...holdings, ship: ownShip }, faction);
		const { started, finished } = scans.step(
			dt,
			patrols,
			me,
			going.scans || run ? 1 : LAW.scans * (1 - bonus('scans'))
		);
		if (run && started && inspections.began(started.id))
			notify(`${nameOf(started.id)} is scanning your hold`);
		if (run && finished) {
			inspections.finished(finished.id);
			notify(`${nameOf(finished.id)} tried to scan your hold and got nothing. You’re clear to go`);
		}
		const unscannable = isUnscannable(ownShip.shipClass);
		if (started && carrying(started.faction)) {
			if (unscannable) notify(`${nameOf(started.id)} tried to scan your hold and got nothing`);
			else
				notify(
					`${nameOf(started.id)} is scanning your hold. Get clear of it, or pay the fine`,
					'alert'
				);
		}
		if (finished && !unscannable && carrying(finished.faction))
			sendToServer({ type: 'scanned', faction: finished.faction });
		const rules = factionOf(system);
		if (!pursuit && !pursued && rules && rules !== 'pirates' && !atTruce(rules) && !ignoredBy(rules)) {
			if (isHuntedBy(holdings.standing, rules) && visitTime > PURSUIT.wait)
				pursuit = { faction: rules, at: 0 };
		}
		if (!pursuit || time.now() < pursuit.at || combat.squadsOut >= PURSUIT.most) return;
		const squad = patrolSquad(pursuit.faction, ratingOf(holdings.record).level);
		const arrived = combat.hunt(squad, me, HUNTER_DISTANCE[0], undefined, {
			faction: pursuit.faction
		});
		notify(`${FACTIONS[pursuit.faction].name} is sending ships after you`, 'alert');
		pursued = true;
		pursuit = null;
		addLocalShips();
		for (const [id, ship] of arrived) dressNpc(id, ship.shipClass);
	}

	const contrabandOn = (id: string, ship: ShipState) =>
		smugglers.get(id) ??
		contrabandOf(id, ship.shipClass, factions.get(id), factionOf(system));

	/** Whether the pilot can go through a ship's hold with a contraband scanner. */
	const canSearch = (id: string) =>
		effectsOf(ownShip).scanContraband && traders.has(id) && !combat.wingmateOf(id);

	function scanTarget(dt: number) {
		const job = holdings.missions.find(({ patrol }) => patrol);
		if (job && job.id !== lastPatrol) {
			lastPatrol = job.id;
			targetScan.clear();
			smugglers.clear();
		}
		const id = targetShip && canSearch(targetShip) ? targetShip : null;
		const ship = id ? shown.find(([other]) => other === id)?.[1] : null;
		const distance = ship && !inHyperspace ? Math.hypot(ship.x - me.x, ship.y - me.y) : Infinity;
		if (!targetScan.step(dt, id, distance) || !id || !ship) return;
		const { shipClass } = ship;
		const faction = factions.get(id) ?? null;
		const patrol = job?.patrol?.system === system.id && !job.patrolDone ? job : null;
		const found = contrabandFound(patrol, id, shipClass, faction, factionOf(system));
		if (found) {
			smugglers.set(id, found);
			notify(
				`${nameOf(id)} is carrying contraband: ${cargoLine(found)}${
					canBribe(id, ship) ? `. Hail it (${keyName('hail')}) to take a bribe` : ''
				}`
			);
		}
		if (patrol && isSuspect(shipClass, faction) && !patrol.searched?.includes(id))
			sendToServer({ type: 'mission', patrol: patrol.id, searched: id, shipClass, faction });
	}

	/** What the pilot's contraband scanner says about a ship, for the target readout. */
	function searchText(id: string, ship: ShipState): string {
		if (!canSearch(id)) return '';
		const progress = targetScan.progress(id);
		if (!progress) return 'Get closer to scan its hold';
		if (progress < 1) return `Scanning its hold: ${Math.floor(progress * 100)}%`;
		if (bribedBy.has(id)) return 'Paid you to forget its hold';
		return contrabandOn(id, ship) ? 'Contraband aboard' : 'Nothing illegal aboard';
	}

	/** Whether a ship has something in its hold, found by a scan, that it would pay a patrol captain to forget. */
	const canBribe = (id: string, { shipClass }: ShipState) =>
		isPatrolCaptain(ownShip.shipClass) &&
		canSearch(id) &&
		targetScan.progress(id) === 1 &&
		!bribedBy.has(id) &&
		!traders.get(id)?.pilot &&
		!combat.questOf(id) &&
		!combat.isCraft(id) &&
		!combat.isHostile(id) &&
		!!hushedCargo(id, shipClass, factions.get(id), factionOf(system));

	/** Leaves some of a ship's cargo drifting where it blew up, whoever destroyed it. */
	function spillCargo(id: string) {
		if (combat.isCraft(id) || robbed.has(id) || plundered.has(`${id}:cargo`)) return;
		const lost = lostShip(id);
		if (lost) sendToServer({ type: 'spill', handed: false, ...lost });
	}

	function lostShip(id: string): LostShip | null {
		const ship = shown.find(([other]) => other === id)?.[1] ?? combat.stateOf(id);
		if (!ship) return null;
		const { shipClass, x, y, vx, vy, angle } = ship;
		const faction = factions.get(id) ?? null;
		return { ship: id, name: nameOf(id), shipClass, faction, x, y, vx, vy, angle };
	}

	const RESTING = { thrust: false, boost: false, retro: false, landed: null, jumping: false };

	/** Shows a ship breaking up that another pilot destroyed. */
	function breakUpHere({ ship, name, shipClass, faction, ...at }: LostShip) {
		lostElsewhere.add(ship);
		const info = { name, faction: faction ?? undefined };
		combat.breakUp(ship, { ...RESTING, ...at, shipClass }, info);
		const isNew = !traders.has(ship);
		addLocalShips();
		if (isNew) dressNpc(ship, shipClass);
	}

	/** The faction of a ship the pilot destroyed may send help too late. */
	function afterKill(id: string) {
		if (sandbox && !sandboxNow?.mission && !sandboxNow?.law) return;
		const faction = factions.get(id) ?? null;
		if (!faction || faction === 'pirates' || faction !== factionOf(system)) return;
		if (pursuit || Math.random() >= PURSUIT.reinforced) return;
		const [soon, late] = PURSUIT.arrives;
		pursuit = { faction, at: time.now() + (soon + Math.random() * (late - soon)) * 1000 };
	}

	/** A rock the pilot broke up leaves something worth having, for a ship with a scoop. */
	function mineRock(rock: Asteroid) {
		const lode = effectsOf(ownShip).scoop && minedFrom(rock, ownShip.shipClass);
		const heavier = isMiningShip(ownShip.shipClass) ? MINER_YIELD : 1;
		if (lode) crates.drop(rock, lode.good, lode.tons, heavier);
	}

	/** Tons of what's in a crate that still fit in the hold. */
	const roomForCrate = ({ good, spare, find }: Crate) =>
		find
			? Infinity
			: spare && holdings.spares.length >= MOST_SPARES
				? 0
				: roomFor({ ship: ownShip, ...holdings }, spare ? null : good);

	/** The crate the salvage gear pulls in by itself: the one it's on, or the closest that a tractor beam reaches and there's room for. Fresh pieces of a wreck drift over without it. */
	function crateToHaul(): Crate | null {
		const reach = Math.max(
			0,
			...weaponsOn(ownShip).map(({ weapon }) =>
				weapon.tractor && !weapon.pullsShips ? rangeOf(weapon) : 0
			)
		);
		const fits = (crate: Crate) =>
			!(crate.salvaged && crate.age < SALVAGE.drifts) &&
			crate.tons <= roomForCrate(crate) - scooping;
		const kept = hauledCrate && crates.has(hauledCrate) && fits(hauledCrate) ? hauledCrate : null;
		if (kept && Math.hypot(kept.x - me.x, kept.y - me.y) < reach) return kept;
		return reach ? crates.nearest(me, reach, fits) : null;
	}

	/** Moves the crates drifting about, and takes aboard the one the ship flew over. */
	function stepCrates(dt: number) {
		if (!crates.count) return;
		const now = time.now();
		const ready = !port && !jump && !condition.derelict && now - scoopedAt > SCOOP_GAP_MS;
		const room = (crate: Crate) => roomForCrate(crate) - scooping;
		const reach = lengthOf(me) / 2 + SCOOP_REACH;
		const { x, y, vx, vy } = me;
		const pull = effectsOf(ownShip).scoop;
		const scooper = port || jump ? null : { x, y, vx, vy, reach, pull };
		const { taken, full } = crates.step(dt, scooper, ready, room);
		if (targetCrate && !crates.has(targetCrate)) {
			// On to the next one, so that a tractor beam clears up what's around by itself.
			const next = taken.length
				? crates.nearest(me, NEXT_CRATE, (crate) => crate.tons <= room(crate) - taken[0].tons)
				: null;
			targetCrate = next;
		}
		if (hauledCrate?.id && hauledCrate.hauled && now - hauledAt > HAUL_GAP_MS) {
			hauledAt = now;
			const { id, x, y, vx, vy } = hauledCrate;
			sendToServer({ type: 'haul', crate: id, x, y, vx, vy });
		}
		for (const { id, good, tons } of taken) {
			scooping += tons;
			scoopedAt = now;
			sendToServer(id ? { type: 'scoop', crate: id } : { type: 'scoop', good, tons });
		}
		if (full && now - fullSaidAt > 6000) {
			fullSaidAt = now;
			notify('There’s no room in the hold for that crate');
		}
	}

	/** The light on a ship, with what the gas around it does to that. */
	function shipLightAt(at: StarSystem, x: number, y: number) {
		const light = clearLightAt(at, x, y);
		const thick = at === system && gasClouds?.light ? (gasField?.inside(x, y) ?? 0) : 0;
		if (!thick) return light;
		const flashes = gasClouds!.flashesAt(nebulaWeather, x, y);
		return lightInGas(light, gasClouds!.light!, thick, { x, y }, flashes);
	}

	/** Gets the gas of the system the pilot is in, in place of the last one's. */
	function enterClouds() {
		const clouds = cloudsOf(system);
		gasField = clouds && new GasField(clouds, systemRadius(system));
		gasTaken = 0;
		mist.forget();
		combat.sight = sightThrough(clouds);
		combat.gasBetween = (one, other) => gasField?.between(one, other) ?? 0;
		gasClouds?.enter(clouds, gasField);
		nebulaWeather.enter(
			clouds,
			(x, y) => gasField?.inside(x, y) ?? 0,
			(x, y) => gasField?.at(x, y) ?? 0
		);
		clearAroundObjects(1);
	}

	/** Keeps gas off everything in the system, so ports and planets stay in sight. */
	function clearAroundObjects(dt: number) {
		for (const object of system.objects) {
			const { x, y } = object;
			const radius = isSun(object) ? shiningRadius(object) * 1.8 : object.radius * 1.5 + 160;
			gasField?.clear({ x, y, radius }, dt, true);
		}
	}

	/** Has ships clear the gas they fly through, and takes in what the own ship's scoop gets. */
	function stepClouds(dt: number) {
		const now = time.now();
		if (gasHaul.good && now - gasHaul.at > GAS_TOLD_MS) {
			notify(`Scooped up ${gasHaul.tons} t of ${GOODS[gasHaul.good].name.toLowerCase()}`);
			gasHaul = { tons: 0, at: 0 };
		}
		const clouds = gasField && cloudsOf(system);
		if (!gasField || !clouds || inHyperspace) return;
		gasField.step(dt);
		clearAroundObjects(dt);
		for (const [, ship] of shown) {
			if (Math.hypot(ship.x - me.x, ship.y - me.y) > GAS_SIGHT) continue;
			gasField.clear({ x: ship.x, y: ship.y, radius: lengthOf(ship) * 0.4 + GAS_CLOUDS.wake }, dt);
		}
		if (port || death?.gone) return;
		const scoop = effectsOf(ownShip).gasScoop;
		const works = !!scoop && !jump && !condition.derelict;
		const room = works ? roomFor({ ship: ownShip, ...holdings }, clouds.gas) - scooping : 0;
		const takes = room >= gasTaken + 1;
		const reach = lengthOf(me) * (scoop ? 0.5 : 0.4) + (scoop || GAS_CLOUDS.wake);
		const thick = gasField.at(me.x, me.y);
		const gone = gasField.clear({ x: me.x, y: me.y, radius: reach }, dt, takes);
		if (takes) gasTaken += gone / GAS_CLOUDS.tonArea;
		else if (works && thick > 0.3 && now - fullSaidAt > 20_000) {
			fullSaidAt = now;
			notify('The hold is full, so the gas scoop is off');
		}
		const pulling = takes && dt ? Math.min(1, gone / dt / 25_000) : 0;
		gasClouds?.step(dt, me, pulling, nebulaWeather);
		const tons = Math.floor(gasTaken);
		if (tons && !scooping && now - scoopedAt > GAS_GAP_MS) {
			gasTaken -= tons;
			scooping += tons;
			scoopedAt = now;
			sendToServer({ type: 'scoop', good: clouds.gas, tons });
		}
		const safe =
			!!jump || condition.derelict || !!boardedShip() || mapOpen || menuOpen || !!eventShown;
		nebulaWeather.step(dt, me, lengthOf(me), safe, struckByLightning, perils.threat);
	}

	/** Has a lightning rod take a hit, with something in the hold for it once in a while. */
	function catchLightning(from: { x: number; y: number }) {
		const now = time.now();
		const { good, tons, rest } = LIGHTNING_ROD;
		gasClouds?.catchLightning();
		const { x, y, vx, vy } = me;
		const color: LinearColor = [0.78, 0.86, 1];
		const at = { x: (x + from.x) / 2, y: (y + from.y) / 2 };
		effects.burst(SHOT_SPARKS, { ...at, vx, vy, color, count: 10, speed: 160, size: 1 });
		if (now - chargedAt < rest * 1000) return;
		if (roomFor({ ship: ownShip, ...holdings }, good) - scooping < tons) {
			if (now - fullSaidAt < 20_000) return;
			fullSaidAt = now;
			return notify('The hold is full, so nothing is kept from the lightning rod');
		}
		chargedAt = now;
		sendToServer({ type: 'scoop', good, tons });
	}

	/** Says whether a lightning rod caught it. */
	function struckByLightning(from: { x: number; y: number }): boolean {
		if (effectsOf(ownShip).catchesLightning) {
			catchLightning(from);
			return true;
		}
		const { shield, health } = condition;
		const most = toughnessOf(ownShip);
		const { storm } = NEBULA_WEATHER;
		const left = Math.max(0, health - most.health * storm.spares);
		const weak = !!cloudsOf(system)?.mix;
		const damage = weak
			? perilDamage(condition.hull) * SECTOR_STORM.damage * eased().damage
			: shield > 0
				? most.shield * storm.shield
				: most.health * storm.hull;
		condition.strike(Math.min(damage, shield + left));
		damageLog.accident(weak ? 'Cause unknown' : 'Lightning', shield - condition.shield, health - condition.health);
		const share = 1 - effectsOf(ownShip).clearsInterference;
		if (share > 0 && !weak) afflict(condition, HAZARDS.storm.effect, share);
		const [dx, dy] = [from.x - me.x || 1, from.y - me.y];
		if (shield > 0) ships.hitShield(myId, me, dx, dy, 1);
		const { x, y, vx, vy } = me;
		const color: LinearColor = [0.78, 0.86, 1];
		effects.burst(SHOT_SPARKS, { x, y, vx, vy, color, count: 30, speed: 300, size: 1.3 });
		return false;
	}

	function dropCloak(why: string) {
		if (cloak.drop()) notify(why);
	}

	/** F with a cloaking device fitted: out of sight until it's pressed again. */
	function toggleCloak() {
		if (cloak.on) return dropCloak('Cloak off');
		cloak.toggle();
		reply(`Cloaking. Firing drops it, and it runs until you press ${keyName(kit ? SLOT_ACTIONS[1] : 'cloak')} again`);
	}

	/** Runs the cloak: it burns fuel or shield as it goes, and whoever was after the ship loses it. */
	function stepCloak(dt: number) {
		const device = effectsOf(ownShip).cloak;
		if (cloak.step(dt, device)) slipAway();
		if (!cloak.on || !device) return;
		condition.fuel = Math.max(0, condition.fuel - device.fuel * dt);
		if (device.fuel && condition.fuel <= 0) return dropCloak('Out of fuel, and the cloak drops');
		if (device.dropsShield) condition.shield = 0;
		else if (device.shield) {
			const full = toughnessOf(ownShip).shield;
			condition.shield -= full * device.shield * dt;
			if (onEnergy()) condition.rest = Math.max(condition.rest ?? 0, 0.5);
			if (condition.shield <= (kit ? full * ABILITY_RESERVE : 0)) {
				condition.shield = Math.max(0, condition.shield);
				dropCloak(
					kit
						? 'Out of energy, and the cloak drops'
						: 'The shroud has run the shield flat, and drops'
				);
			}
		}
	}

	/** Everyone after the cloaked ship loses it, and starts looking for it. */
	function slipAway() {
		searchLeft = PING.search;
		for (const [id] of shown)
			if (combat.isHostile(id)) {
				searching.add(id);
				pings.search(id);
			}
		combat.forget();
	}

	/** R: sends out a radar ping, which everyone can see. */
	function sendPing() {
		if (port || jump || inHyperspace) return;
		if (condition.derelict) return reply(NO_POWER);
		if (malfunctions.down('radar')) return reply(SYSTEM_DOWN.radar);
		if (pingRest > 0) return reply(`The next ping is ready in ${Math.ceil(pingRest)} s`);
		const stats = pingOf(ownShip);
		pingRest = pingWait();
		pings.send(myId, me, stats);
		signals.ping(me, stats);
		sendToServer({ type: 'ping' });
		if (cloak.on || fade.drop()) {
			cloak.drop();
			notify('The ping gives you away');
		}
	}

	/** Raises the flag of the pilot's country, for everyone in the system to see. */
	function raiseFlag() {
		if (port || jump || inHyperspace || death || flags.isUp(myId)) return;
		if (!holdings.country)
			return reply('Pick your country first, on the Pilot tab of your status (C)');
		if (!sendToServer({ type: 'flag' })) reply('Not connected to the server');
	}

	const merchant = SPECIAL_PILOTS.find(({ id }) => id === MERCHANT)!;

	function fireConfetti() {
		if (port || jump || inHyperspace || death) return;
		if (!sendToServer({ type: 'confetti' })) reply('Not connected to the server');
	}

	function throwConfetti(id: string) {
		const ship = id === myId ? me : shown.find(([other]) => other === id)?.[1];
		if (!ship || inHyperspace) return;
		const { x, y, vx, vy } = ship;
		for (const color of CONFETTI_COLORS)
			effects?.burst(CONFETTI, { x, y, vx, vy, heading: 0, color, count: 45 });
	}

	/** Where on screen a ship's cockpit is and at what zoom, or null while the ship can't be seen. */
	function cockpitAt(
		id: string,
		onScreen: (place: { x: number; y: number }) => [number, number]
	): [x: number, y: number, near: number] | null {
		const ship = id === myId ? me : shown.find(([other]) => other === id)?.[1];
		if (!ship || ship.landed || unseen(id)) return null;
		if (chaseFrame) {
			const { x, y, scale, depth } = chaseFrame.project(ship);
			if (!scale) return null;
			const [dx, dy] = ships.cockpit(id, ship, chaseFrame.shipView(ship, 1 / depth));
			return [x + dx * scale, y + dy * scale, scale];
		}
		const [x, y] = ships.cockpit(id, ship);
		return [...onScreen({ x: ship.x + x, y: ship.y + y }), zoom.now];
	}

	/** Whether a ship is the one that pings for those of its faction around it: the one that finds the most. */
	function leadsSearch(id: string, ship: ShipState): boolean {
		if (combat.isCraft(id)) return false;
		const { finds } = npcPing(ship.shipClass, false);
		return !shown.some(([other, one]) => {
			if (other === id || !searching.has(other) || combat.isCraft(other) || combat.downOf(other))
				return false;
			if (factions.get(other) !== factions.get(id)) return false;
			if (Math.hypot(one.x - ship.x, one.y - ship.y) >= SHARES_PING) return false;
			const more = npcPing(one.shipClass, false).finds - finds;
			return more > 0 || (more === 0 && other < id);
		});
	}

	/** What a ship nobody is playing sends pings for: a pilot who cloaked on it, or ore if it's a miner. */
	function pingsFor(id: string, ship: ShipState): 'hunt' | 'ore' | 'survey' | null {
		if (ship.landed || ship.jumping || combat.downOf(id) || npcCloaks.unseen(id, false))
			return null;
		if (searching.has(id)) return leadsSearch(id, ship) ? 'hunt' : null;
		if (combat.isHostile(id) || combat.wingmateOf(id)) return null;
		const behavior = traders.get(id)?.behaviorClass;
		if (behavior && BEHAVIOR_CLASSES[behavior].pings === 'survey')
			return Math.hypot(ship.vx, ship.vy) < 5 ? 'survey' : null;
		return MINING_SHIPS.includes(ship.shipClass) ? 'ore' : null;
	}

	/** Moves every ping on, has other ships send theirs, and acts on whatever the waves go over. */
	function stepPings(dt: number) {
		pingRest = Math.max(0, pingRest - dt);
		if (spotted) {
			spotted = cloak.hidden ? Math.max(0, spotted - dt) : 0;
			if (!spotted && cloak.hidden) slipAway();
		}
		searchLeft = Math.max(0, searchLeft - dt);
		if (!cloak.on || !searchLeft) searching.clear();
		pings.keep((id) => id === myId || traders.has(id));
		for (const [id, ship] of shown) {
			const what = traders.has(id) && pingsFor(id, ship);
			if (!what || !pings.wants(id, what)) continue;
			pings.send(id, ship, npcPing(ship.shipClass, what === 'ore'), what === 'hunt');
		}
		pings.step(dt);
		for (const wave of pings.waves) {
			if (wave.from !== myId) {
				if (!cloak.hidden || !traders.has(wave.from) || !passes(wave, me, wave.finds)) continue;
				if (!spotted) notify(`A ping from ${nameOf(wave.from)} found you`, 'alert');
				spotted = PING.reveals;
				combat.resume(searching, shown);
				continue;
			}
			for (const [id, ship] of shown) {
				const cloaked = npcCloaks.unseen(id, cloakScanner);
				if (!(cloaked || mist.hides(id)) || !passes(wave, ship, wave.finds)) continue;
				pingShown.add(id, PING.reveals);
				if (!cloaked) continue;
				notify(`The ping found a cloaked ship: ${nameOf(id)}`, 'alert');
			}
			if (!wave.ore) continue;
			for (const rock of scene.asteroids.within(wave.x, wave.y, wave.reach))
				if (passes(wave, rock, wave.reach) && lodeOf(rock)) pingLodes.add(rock.phase, PING.marks);
		}
	}

	/** The rocks that a ping found something in and that are still there. */
	const lodesFound = () =>
		pingLodes.any
			? scene.asteroids
					.within(me.x, me.y, systemRadius(system) * 2)
					.filter(({ phase }) => pingLodes.has(phase))
			: [];

	/** Marks rocks with something in them: an open diamond for ore, a filled one for anything better. */
	function drawLodes(
		ctx: CanvasRenderingContext2D,
		rocks: Asteroid[],
		onScreen: (at: { x: number; y: number }) => [number, number],
		scaleAt: (at: { x: number; y: number }) => number,
		color: string
	) {
		ctx.save();
		ctx.lineWidth = 1.5;
		for (const rock of rocks) {
			const [x, y] = onScreen(rock);
			if (x < 0 || y < 0 || x > canvas.clientWidth || y > canvas.clientHeight) continue;
			const top = y - rock.radius * scaleAt(rock) - 10;
			ctx.beginPath();
			ctx.moveTo(x, top - 5);
			ctx.lineTo(x + 5, top);
			ctx.lineTo(x, top + 5);
			ctx.lineTo(x - 5, top);
			ctx.closePath();
			const good = lodeOf(rock)?.good;
			ctx.strokeStyle = ctx.fillStyle = (good && LODE_COLORS[good]) ?? color;
			if (good !== 'ore') ctx.fill();
			ctx.stroke();
		}
		ctx.restore();
	}

	/** Moves on the cloaks of the ships nobody is playing that have one. */
	function stepNpcCloaks(dt: number) {
		if (inArena) return;
		cloakScanner = effectsOf(ownShip).seesCloaked;
		for (const [id, ship] of shown) {
			if (!traders.has(id) || !hasCloak(id, ship.shipClass, factions.get(id))) continue;
			const away = Math.hypot(ship.x - me.x, ship.y - me.y);
			const striking = combat.isHostile(id) && !combat.isRunning(id);
			npcCloaks.step(id, dt, away, striking, !!combat.downOf(id));
		}
	}

	/** Has ships fade into thick gas and out of it. Firing or a ping gives one away, and the pilot's own always show. */
	function stepMist(dt: number) {
		for (const [id, ship] of shown) {
			const known =
				!!combat.wingmateOf(id) || combat.isEscort(id) || pingShown.has(id) || firedLately(id);
			const away = Math.hypot(ship.x - me.x, ship.y - me.y) - lengthOf(ship) / 2;
			mist.step(id, dt, known ? 0 : away, combat.sightAcross(me, ship));
		}
	}

	/** Whether something shows the pilot cloaked ships like this one: a scanner, or a ping that just found it. */
	const uncovered = (id: string) => cloakScanner || pingShown.has(id);

	/** Whether a ship is cloaked and the pilot has nothing that shows it, or has faded with the connection gone. */
	const vanished = (id: string) =>
		npcCloaks.unseen(id, uncovered(id)) || outOfTouch.shown(id) < 0.4;

	/** The same, or it's too far off in thick gas to make out, which doesn't lose the pilot's target. */
	const unseen = (id: string) => vanished(id) || mist.hides(id);

	/** N: targets the closest ship that's after the pilot. */
	function targetHostile() {
		if (port || inHyperspace) return;
		const away = ([, { x, y }]: [string, ShipState]) => Math.hypot(x - me.x, y - me.y);
		const [next] = shown
			.filter(([id, ship]) => combat.isHostile(id) && canTarget(ship) && !unseen(id))
			.toSorted((one, other) => away(one) - away(other));
		if (next) aimAtShip(next[0]);
		else reply('Nobody is after you');
	}

	/** Puts every ton of a good out of the hold, to drift where the ship is. */
	const jettison = (good: GoodId) =>
		ask({ type: 'jettison', good, tons: holdings.cargo[good] ?? 0 });

	/** Buys rounds for one kind of ammunition, or for every kind. */
	const rearm = (ammo: AmmoId | null) => ask({ type: 'rearm', ...(ammo ? { ammo } : {}) });

	/** The port has filled the tanks, or as much of them as the pilot could pay for. */
	function refueled({ fuel, cost, full }: { fuel: number; cost: number; full: boolean }) {
		const more = fuel > condition.fuel;
		condition.fuel = tank = fuel;
		const paid = formatCredits(cost);
		if (!full)
			notify(
				cost
					? `You could only pay for ${paid} of fuel, so your tanks aren’t full`
					: more
						? 'You can’t pay for fuel, so the port gave you enough for one jump'
						: 'You can’t pay for any more fuel',
				'alert'
			);
		else if (cost) notify(`Refueled for ${paid}`);
	}

	/** Loads the rounds the server says the ship has, after buying more. */
	function rearmed(rounds: SavedShip['rounds'], auto = 0) {
		if (auto) notify(`Bought ammunition for ${formatCredits(auto)}`);
		spentRounds = [];
		ownShip = { ...ownShip, rounds };
		if (!rounds) delete ownShip.rounds;
		magazine = loadMagazine(ownShip, rounds);
	}

	/** Tells the server about something the pilot did in a fight, for their record and standing. */
	function record(
		event: CombatRecord,
		faction?: FactionId | null,
		shipClass?: ShipClassId,
		at?: { x: number; y: number }
	) {
		const own = event === 'downed' || event === 'lost';
		if (cycling || (sandbox && !sandboxNow?.mission && !sandboxNow?.law && !own)) return;
		sendToServer({
			type: 'record',
			event,
			faction: faction ?? null,
			...(event === 'destroyed' && shipClass ? { shipClass } : {}),
			...(event === 'lost' ? { report: keptReport() } : {}),
			...(at ? { x: at.x, y: at.y } : {})
		});
	}

	/** What did the most to a lost ship, which is all of the log that's saved. */
	function keptReport(): DeathReport {
		const report = deathReport ?? damageLog.report(condition.overkill);
		const { killer, shield, hull, overkill, dealt } = report;
		return {
			killer,
			shield,
			hull,
			overkill,
			entries: report.entries.slice(0, MOST_SOURCES),
			dealt,
			ships: report.ships.slice(0, MOST_SHIPS)
		};
	}

	/** Sends a trade or a mission to the server, which answers with what the pilot has afterwards. */
	const newsLines = ({ done, failed, notes, asides = [] }: MissionNews) => [
		...done.map(
			({ title, pay, license }) =>
				`Mission done: ${title}, ${formatCredits(pay)}${license ? ` and the ${LICENSES[license].name}` : ''}`
		),
		...failed.map(({ title }) => `Mission failed: ${title}`),
		...notes,
		...asides
	];

	/** Sets a course to a system by the fewest jumps. */
	function courseTo(id: string) {
		const to = findSystem(id);
		if (!to || to === system) return;
		const path = pathBetween(system, to);
		if (!path) return reply(`There’s no way to ${to.name} from here`);
		setRoute(path);
		reply(`Course set for ${to.name}, ${legs.length} ${legs.length === 1 ? 'jump' : 'jumps'}`);
	}

	/** Answers the mission a hailed or boarded ship has on offer. */
	function answerOffer(id: string, accept: boolean) {
		if (accept) ask({ type: 'mission', accept: id });
		else sendToServer({ type: 'mission', refuse: id });
		if (hail) hail = { ...hail, offer: undefined };
	}

	function ask(message: OrbitalVelocityClientMessage) {
		refused = sendToServer(message) ? '' : 'Not connected to the server';
	}

	/** Changes stations, and shows the one the pilot is docked at again if it's one of them. */
	function changePort(change: () => void) {
		const before = JSON.stringify(port);
		change();
		if (JSON.stringify(port) !== before) edits++;
	}

	/** The special captains and other players that a message is about. */
	const namesIn = (text: string) =>
		mentionsIn(
			text,
			untrack(() => players).filter(({ id }) => id !== myId),
			[...traders.values()].map(({ pilot }) => pilot)
		);

	/** Tells the pilot something in the box at the top of the view. */
	function notify(text: string, weight?: EventWeight, speaker?: string) {
		text = padWords(text);
		time.tell(speaker ? `${nameOf(speaker)}: ${text}` : text);
		events.add(text, weight, speaker, namesIn(text));
	}

	/** Changes the graphics preset for a player who hasn't picked one, and says so once it has settled. */
	function fitGraphics(change: QualityChange | null) {
		if (!change) return;
		options.change(change.quality, false);
		if (change.tell)
			notify(
				`Graphics are on ${change.name} now, as the game was running slowly. Options has more`
			);
	}

	/** Says who has jumped in or out, once nothing covers the box that says it. */
	function announceArrivals() {
		if (port || menuOpen || mapOpen || (panel && panel !== 'sandbox')) return;
		for (const news of arrivals.take()) notify(news);
	}

	/** What the pilot has done and hasn't been told about, as a port's window would cover it. */
	let earned = $state.raw<DeedId[]>([]);
	let newStamps = $state.raw<StampId[]>([]);
	let newGold = $state.raw<StampId[]>([]);

	$effect(() => {
		if (!(newStamps.length || newGold.length) || port || panel) return;
		const text = stampNews(newStamps, newGold, holdings);
		newStamps = [];
		newGold = [];
		untrack(() => notify(text));
	});

	$effect(() => {
		if (!earned.length || port || panel) return;
		const news = earned.map((id) => {
			const { name, how, helmet } = DEEDS[id];
			const done = name ? `Achievement: ${name}` : `Milestone: ${how}`;
			const title = `the title “${TITLES[id]}”`;
			return helmet
				? `${done}. You’ve earned the ${HELMETS[helmet].name} helmet and ${title}`
				: `${done}. You’ve earned ${title}`;
		});
		earned = [];
		untrack(() => {
			for (const text of news) notify(text);
		});
	});

	/** Answers a key or a click, which only needs a glance. */
	function reply(text: string) {
		text = padWords(text);
		time.hear(text);
		events.add(text, 'quick', undefined, namesIn(text));
	}

	/** Counts from when the map has been drawn, which takes a while on slow computers. */
	function holdMap() {
		mapHeld = true;
		const release = () => setTimeout(() => (mapHeld = false), MAP_HOLD_MS);
		requestAnimationFrame(() => requestAnimationFrame(release));
	}

	function toggleMap() {
		if (mapHeld || inHyperspace || sandbox || inArena) return;
		mapOpen = !mapOpen;
		if (panel === 'hail') panel = null;
		if (!mapOpen) focusGame();
	}

	function explore(id: string) {
		if (explored.includes(id) || id === ARENA_SYSTEM.id || isUncharted(id)) return;
		explored.push(id);
		if (trial || sandbox) return;
		try {
			localStorage.setItem(EXPLORED_KEY, JSON.stringify(explored));
		} catch {
			// Only costs the player a reminder of where they've been.
		}
	}

	/** Adds what the ship's area map shows from here to the player's own map. */
	function chart() {
		const reach = mapReach(ownShip, system.id);
		if (!reach || isDissonant(system.id)) return;
		const found = systemsWithin(system, reach).filter(({ id }) => !charted.includes(id));
		if (!found.length) return;
		charted.push(...found.map(({ id }) => id));
		if (trial || sandbox) return;
		try {
			localStorage.setItem(CHARTED_KEY, JSON.stringify(charted));
		} catch {
			// The area map fills it in again next time.
		}
	}

	/** Loads the next system ahead of time, so that the jump doesn't have to wait for it. */
	function setRoute(next: StarSystem[], along: StarSystem[] = []) {
		route = next;
		stops = along;
		if (jump && course !== jump.to && jump.cancel()) {
			jump = null;
			onward = false;
			reply('Jump called off');
		}
		plannedFor = null;
		watchCourse();
	}

	/** Loads the end of the next jump, which changes with the ship, its fuel and the pilot's missions too. */
	function watchCourse() {
		if (jump || gateAhead) return;
		const fueled = Math.max(1, Math.floor(condition.fuel / JUMP_FUEL));
		leap = Math.min(leapOf(SHIPS[ownShip.shipClass]), fueled);
		if (course === plannedFor) return;
		plannedFor = course;
		if (course) prepare(course);
	}

	const NO_JUMP_FUEL =
		'Not enough fuel to jump. Land to fill up, buy some from a ship, or wait for the drive to gather a jump’s worth';

	/** Whether the ship can jump to a system now, which goes by what the map shows. */
	const hasLock = (to: StarSystem) => canPick(to.id, system.id, Date.now(), isCalm());
	/** How garbled the next system on the course is, or null if it can be made out. */
	const garblingNow = () =>
		course && !jump ? garblingOf(course.id, system.id, Date.now(), isCalm()) : null;

	/** Sets off on the course if the ship can jump from here. Otherwise the course stays set. Calls off a jump that's only just begun. */
	function startJump() {
		if (mapHeld) return;
		if (mapOpen && !jump && course && !hasLock(course)) return;
		mapOpen = false;
		focusGame();
		if (inArena) return reply('You can’t jump out of the arena. Leave it first');
		if (onward) return stopOnward();
		follow = null;
		if (jump) return cancelJump();
		if (condition.derelict) return reply(NO_POWER);
		if (shuttle && !shuttle.up) return reply('Your shuttle is on its way down');
		if (ailing(condition).grounded)
			return reply('The jump drive is being held. No hyperspace until it clears');
		if (!course) return reply('Pick a system on the map first (M)');
		if (!hasLock(course)) return reply('No lock on destination');
		if (port) return reply(`Course set for ${course.name}. Take off to jump`);
		if (!condition.canJump) return reply(NO_JUMP_FUEL);
		if (inspected()) return reply('A patrol wants to look at your hold first. It won’t take long');
		if (distanceToJumpRange(system, me, jumpDistanceOf(ownShip), heavyAround())) {
			gravityGrid?.sweep();
			jumpGauge.tooClose(course);
			return;
		}
		beginJump(course);
	}

	/** Calls off a jump until the ship launches, and the jumps that the hyperspace computer would make after it. */
	function cancelJump() {
		if (onward) return stopOnward();
		if (!jump?.cancel()) return;
		jump = follow = null;
		reply('Jump called off');
	}

	/** Skips the rest of the course, from wherever the ship is, for testers. */
	function jumpToEnd() {
		if (mapHeld) return;
		const end = route.at(-1);
		if (end) jumpStraightTo(end);
	}

	function jumpStraightTo(end: StarSystem) {
		if (jump) return;
		if (shuttle && !shuttle.up) return reply('Your shuttle is on its way down');
		mapOpen = false;
		focusGame();
		if (port) land();
		route = [end];
		beginJump(end);
	}

	/** Jumps out of the Sandbox and back to the same spot, or calls that off. */
	function tryJump() {
		if (jump) return startJump();
		if (port || shuttle || death || condition.derelict || ailing(condition).grounded)
			return reply('Not just now');
		focusGame();
		beginJump(system);
	}

	const outOfSystem = () => inHyperspace && !jump?.returns;

	/** The ship stops and turns while the next system loads, so that it can't drift out of jump range. */
	function beginJump(course: StarSystem) {
		if (course !== system) prepare(course);
		gravityGrid?.sweep();
		const { runningJump, jumpTime } = malfunctions.down('jump')
			? { runningJump: false, jumpTime: 1 }
			: effectsOf(ownShip);
		const { retroThrusters, inertialess } = effectsOf(ownShip);
		const calm = isCalm();
		setOff(
			new Jump(system, course, me, {
				jumpDistance: jumpDistanceOf(ownShip),
				calm,
				running: runningJump,
				straight: retroThrusters || inertialess,
				time: jumpTime,
				plotSeconds: 1.25 * jumpTime,
				minimumTunnel: 2.75 * jumpTime,
				transitionTime: calm ? 1 : 1.45,
				// Scene rehearsal reads back from the same GPU context that draws hyperspace.
				ready: () => course === system || (spare?.system === course && spare.scene.ready)
			})
		);
	}

	function setOff(next: Jump) {
		jump = next;
		boosting = false;
		drag = null;
		autopilot = null;
		if (!follow?.wayOut) follow = null;
		spaceMenu = radial = null;
		casting = false;
		targetsOpen = false;
	}

	/** Only two systems are ever kept, as each takes a lot of memory on the graphics card. */
	function prepare(next: StarSystem) {
		if (spare?.system === next) return;
		spare?.scene.dispose();
		spare = { system: next, scene: new SystemScene(stage, next, sceneWidth(), gentle, true) };
	}

	function sceneWidth() {
		return Math.max(canvas.clientWidth, screen.width) * (window.devicePixelRatio || 1);
	}

	/** A flash and a streak of light when someone else's ship goes into hyperspace. */
	function showJumpOut(id: string, ship: ShipState): void {
		if (!ship.jumping) {
			jumpedOut.delete(id);
			return;
		}
		const speed = Math.hypot(ship.vx, ship.vy);
		if (speed < JUMP_OUT_SPEED || jumpedOut.has(id)) return;
		jumpedOut.add(id);
		const heading = Math.atan2(ship.vx, -ship.vy);
		jumpOuts.add(ship.x, ship.y, heading, SHIPS[ship.shipClass].stats.length, JUMP_OUT_COLOR);
		jumpRipples.left(id, ship);
	}

	/** Whether the port covers the view, so only the sky has to be drawn. */
	function coversSpace(): boolean {
		const down = shipScale <= 0.01 || sendsShuttle(SHIPS[shipClass]);
		const editing = panel === 'system' || panel === 'ship';
		return !!port && down && !editing && loading === null && !snapWanted;
	}

	/** Whether the map is being moved over the view, which leaves the graphics card to the map. */
	function holdsBehindMap(now: number): boolean {
		const idle = !port && !jump && !inHyperspace && !death && !anomaly && loading === null;
		return mapOpen && idle && now - mapMovedAt < MAP_REST_MS;
	}

	/** Forgets everything in a system as the own ship leaves it. */
	function leaveSystem() {
		for (const id of combat.strand()) loseEscort(id, 'had no power and was left behind');
		inHyperspace = true;
		mapOpen = false;
		aimAt(null);
		others.clear();
		traders.clear();
		arrivals.clear();
		factions.clear();
		docking.clear();
		shuttlesAt.clear();
		otherShuttles.clear();
		effects.clear();
		jumpOuts.clear();
		jumpRipples.clear();
		gravityGrid?.clear();
		shots.clear();
		probes?.clear();
		fishing.clear();
		beacons.clear();
		signals.clear();
		flags.clear();
		combat.clear();
		otherShots.clear();
		outOfFights.clear();
		wrecks.clear();
		hulks.clear();
		targetHulk = null;
		crates.clear();
		lostElsewhere.clear();
		fallen.clear();
		scans.clear();
		inspections.clear();
		targetScan.clear();
		smugglers.clear();
		hardened.clear();
		npcCloaks.clear();
		outOfTouch.clear();
		pings.clear();
		pingShown.clear();
		pingLodes.clear();
		searching.clear();
		spotted = 0;
		plundered.clear();
		robbed.clear();
		if (!follow) cloak.drop();
		siege = pursuit = null;
		pursued = false;
		scooping = 0;
		hunted.arrived();
		hector.leftSystem();
		helpers.leftSystem();
		visitTime = 0;
		questsHere.clear();
		hunterPlans.clear();
		jobCalled = false;
		nextGreeting = GREETING.wait;
		radio.clear();
		defenses.clear();
	}

	/** Swaps in the system that `prepare` has loaded. */
	function enterSystem(next: StarSystem) {
		const left = { system, scene };
		scene = spare!.scene;
		spare = left;
		system = next;
		moveObjects(system.objects, time.date());
		// A gateway can come out somewhere that the course has nothing to do with.
		const passed = route.indexOf(system) + 1;
		route = passed ? route.slice(passed) : [];
		inHyperspace = false;
		clearance = null;
		follow?.arrived();
		pilots = 1;
		explore(system.id);
		chart();
	}

	/** Moves a jump on, leaving one system and entering the next as it gets there. */
	function followJump(dt: number) {
		if (!jump) return;
		const before = jump.phase;
		jump.step(dt, ownStats());
		me.retro &&= effectsOf(ownShip).retroThrusters;
		if (jump.phase === before) return;
		if (jump.phase === 'launch') {
			onward = false;
			if (!jump.returns)
				condition.burnJump(follow?.wayOut ? 1 : Math.max(1, route.indexOf(jump.to) + 1));
			if (!cloak.on) jumpRipples.left(myId, me);
		}
		if (jump.returns) {
			inHyperspace = jump.phase === 'tunnel';
			if (jump.phase === 'done') jump = null;
			return;
		}
		if (jump.phase === 'launch' || jump.phase === 'enter') combat.jumpOut();
		if (jump.phase === 'tunnel') {
			leaveSystem();
			moveObjects(jump.to.objects, time.date());
		} else if (jump.phase === 'arrive') {
			enterSystem(jump.to);
			enterDissonance(true);
			enterClouds();
			prisonWatch.enter(system.id, true);
		} else if (jump.phase === 'done') {
			const lost = isDissonant(system.id);
			const far = isFarSide(system.id);
			if (!lost)
				notify(
					jump.gated
						? `Out of the ${far || isFarSide(jump.from.id) ? 'black hole' : 'gateway'}, in the ${system.name} system`
						: `Welcome to the ${system.name} system`
				);
			if (far)
				notify(
					holdings.missions.some(({ rescue, rescued }) => rescue && !rescued)
						? 'None of these stars are on your map. Send out radar pings (R, or click Ping) from a few spots to find the ship you’re looking for'
						: 'None of these stars are on your map'
				);
			greetFromBeacon();
			const weather = cloudsOf(system)?.weather;
			if (weather && !lost) notify(NEBULA_NOTES[weather].arrival);
			if (hasBlackHole(system) && !lost && !far)
				notify(
					'Captain, a stellar anomaly is bending the light in this system. Don’t trust your eyes here. You may need your sensors to navigate.'
				);
			jump = plannedFor = null;
			watchCourse();
			clearing = null;
			onward = !!course && !lost && !follow && effectsOf(ownShip).autoJump;
		}
	}

	function swapShip(id: ShipClassId, free = false) {
		if (id === ownShip.shipClass) return;
		gratis ||= free;
		ownShip = newShip(id);
		me.shipClass = id;
		fitSent = false;
		repair(null);
		condition.refuel(ownShip);
	}

	function refit(fit: ShipFit) {
		const before = { ...ownShip, rounds: magazine.left };
		ownShip = { ...ownShip, ...fit };
		fitSent = false;
		repair(keptRounds(before, ownShip) ?? null);
		chart();
	}

	/** Fits the ship in the Sandbox, where everything is free. */
	function refitFree(fit: ShipFit) {
		gratis = true;
		refit(fit);
	}

	/** Puts the ship back to 100% in the Sandbox: shield, hull, systems, fuel, power and rounds. */
	function repairFully() {
		repair(null);
		condition.refuel(ownShip);
		notify('Ship repaired');
	}

	function setCondition(change: SandboxCondition) {
		if (change.repair) {
			repair(null);
			condition.refuel(ownShip);
		}
		condition.set(change, ownShip);
	}

	/** Breaks the own ship up in the Sandbox, with an escape pod if it's to have one whatever it's fitted with. */
	function destroyOwn(pod: boolean) {
		if (port || jump || death) return reply('Not just now');
		const { shield, health, hull } = condition;
		condition.destroy();
		damageLog.accident('Self-destruct', shield, health + hull * WRECK_RESERVE);
		podLent = pod;
	}

	/** There's only ever one of each named pilot, so they come again instead. */
	function makeWayFor(pilot: string) {
		combat.remove(combat.locals().flatMap(([id, one]) => (one.pilot === pilot ? [id] : [])));
		tidySandbox();
		greeted.delete(pilot);
		nextGreeting = Math.min(nextGreeting, visitTime);
	}

	function spawnShips(commands: SpawnCommand[]) {
		for (const command of commands) {
			if (command.do === 'kill') {
				combat.kill(command.which, me);
				continue;
			}
			const { pilot } = command;
			if (pilot) {
				makeWayFor(pilot);
				if (pilot === HECTOR) {
					hector.summon();
					continue;
				}
			}
			combat.spawn(command, me);
			if (pilot) {
				const name = SPECIAL_PILOTS.find(({ id }) => id === pilot)?.name;
				notify(command.arrival === 'jump' ? `${name} is jumping in` : `${name} is here`);
				continue;
			}
			const ships = `${command.count} × ${SHIPS[command.ship].name}`;
			notify(command.arrival === 'jump' ? `${ships} jumping in` : `Spawned ${ships}`);
		}
	}

	/** The ships in the Sandbox that the server flies. */
	let trafficHere = new Set<string>();
	/** What's in the Sandbox, as the server last said. */
	let sandboxNow = $state.raw<ShownSandbox | null>(null);
	/** The ports, sights and planets to survey here that a mission wants the pilot at next. */
	let jobPorts = $derived(
		new Set(
			holdings.missions.flatMap((mission) => {
				const { scan, scanDone } = mission;
				if (scan && !scanDone) return scan.system === system.id ? [scan.object] : [];
				const next = nextStep(mission);
				const sights = sightsLeft(mission).filter((stop) => stop.system === system.id);
				if (sights.length) return sights.map(({ object }) => object);
				return next.system === system.id && next.port ? [next.port] : [];
			})
		)
	);
	/** The systems that a mission wants the pilot in next, which no jump goes past. */
	let jobSystems = $derived(
		new Set(
			holdings.missions.flatMap((mission) => [
				nextStep(mission).system,
				...(mission.scan && !mission.scanDone ? [mission.scan.system] : []),
				...sightsLeft(mission).map((stop) => stop.system)
			])
		)
	);
	/** Where each jump on the course ends. */
	let legs = $derived(
		legsOf(system, route, leap, (next) => stops.includes(next) || jobSystems.has(next.id))
	);
	let course = $derived<StarSystem | null>(legs[0] ?? null);
	/** The end of the next jump that was last loaded. */
	let plannedFor: StarSystem | null = null;
	let gameRules = $derived(sandbox ? (sandboxNow?.rules ?? SANDBOX_RULES) : GAME_RULES);
	let hidePlayer = false;
	const TIDY_MS = 2000;
	const SETTLE_MS = 150;

	/** The Sandbox's scene as it last came, which isn't shown until the game has loaded. */
	let sandboxSent = $state.raw<ShownSandbox | null>(null);
	$effect(() => {
		const next = sandboxSent;
		if (next && loading === null) untrack(() => showSandbox(next));
	});
	$effect(() => {
		if (!sandbox || loading !== null) return;
		const timer = setInterval(tidySandbox, TIDY_MS);
		return () => clearInterval(timer);
	});

	/** Clears away what an earlier visit to this session left. The game loads after that. */
	async function emptySession() {
		const res = await fetch(sandboxApi(session), { method: 'DELETE' }).catch(() => null);
		if (!res?.ok)
			trouble = 'The Sandbox session could not be emptied. Reload the page to try again.';
	}

	async function changeSandbox(command: { do: string } & Record<string, unknown>) {
		const res = await fetch(sandboxApi(session), {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ commands: [command], inGame: true })
		}).catch(() => null);
		if (res?.ok) return;
		const answer = (await res?.json().catch(() => null)) as { message?: string } | null;
		notify(answer?.message ?? 'The Sandbox could not be changed', 'alert');
	}

	/** Brings the view in line with the scene, touching only what's different, and does what's new in it. */
	function showSandbox(next: ShownSandbox) {
		const before = sandboxNow;
		sandboxNow = next;
		const differs = (key: Exclude<keyof ShownSandbox, 'saved'>) =>
			JSON.stringify(next[key]) !== JSON.stringify((before ?? emptySandbox())[key]);
		hidePlayer = next.hidePlayer;
		system.faction = next.faction ?? undefined;
		holdEvents(system.id, next.events);
		if (differs('light')) Object.assign(system.light, next.light);
		system.gravity = next.gravity;
		if (differs('sky')) {
			Object.assign(system.sky, next.sky);
			void scene.remakeSky(sceneWidth()).catch(remakeFailed);
		}
		if (differs('clouds')) {
			system.clouds = next.clouds;
			enterClouds();
		}
		if (differs('sector')) enterDissonance(false);
		const moved = differs('objects') && placeSandboxObjects(next.objects, before?.objects ?? {});
		if (port && !(port.id in next.objects)) leavePort();
		if (differs('rocks') || differs('asteroids') || (moved && next.asteroids)) {
			system.asteroids = sandboxRocks(next);
			void scene.remakeAsteroids().catch(remakeFailed);
		}

		const done = before?.actions.at(-1)?.id ?? 0;
		const fresh = before ? next.actions.filter(({ id }) => id > done) : [];
		const wiped = fresh.findLastIndex(({ action }) => action.do === 'reset');
		if (wiped >= 0) clearSandboxShips();
		placeSandboxShips(next.ships, wiped >= 0 ? [] : (before?.ships ?? []));
		for (const { id, action } of fresh.slice(wiped + 1)) {
			if (action.do === 'play') void playFor(id, action.command, action.args);
			else doInSandbox(action);
		}
		if (next.mission && next.mission.run !== before?.mission?.run) readyFor(next.mission.offer);
		if (before) return;
		const last = next.actions.findLast(({ action }) => action.do === 'player');
		if (last) doInSandbox(last.action);
		doInSandbox({ do: 'view', view: next.view });
	}

	async function playFor(id: number, command: string, args: unknown[]) {
		const { playtest: commands = {} } = window as { playtest?: object };
		const known = commands as Record<string, (...args: unknown[]) => unknown>;
		await new Promise((resolve) => setTimeout(resolve, SETTLE_MS));
		const result = await (async () => {
			if (!Object.hasOwn(known, command))
				throw new Error(`No command "${command}". There are: ${Object.keys(known).join(', ')}`);
			return known[command](...args);
		})().catch((err: Error) => ({ error: err.message }));
		await fetch(sandboxApi(session), {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ answer: id, result })
		}).catch(() => {});
	}

	/** Puts the pilot in a ship that can take a mission, if theirs can't, with the hold and tanks full. */
	function readyFor(offer: MissionOffer) {
		const ship = shipFor(offer, ownShip);
		if (!ship) return notify('No ship can take this mission', 'alert');
		if (ship !== ownShip) {
			flyFree(ship);
			notify(`Your ship can’t take this mission, so you’re flying a ${SHIPS[ship.shipClass].name}`);
		} else repair(null);
		condition.refuel(ownShip);
	}

	const remakeFailed = (err: unknown) =>
		console.error('[orbital-velocity] remaking the Sandbox failed:', err);

	/** Changes objects in place, as each keeps its maps while new ones are made. Returns whether any were different. */
	function placeSandboxObjects(
		entries: ShownSandbox['objects'],
		before: ShownSandbox['objects']
	): boolean {
		const { objects } = system;
		const sameThing = (a: SystemObject, b: SystemObject) =>
			a.kind === b.kind && (a.kind !== 'station' || a.stationClass === (b as Station).stationClass);
		let remake = false;
		const next = Object.entries(entries).flatMap(([id, entry]) => {
			const known = objects.find((object) => object.id === id);
			if (known && JSON.stringify(entry) === JSON.stringify(before[id])) return known;
			const placed = placeAdded(id, entry);
			if (!placed) return [];
			if (!known || !sameThing(known, placed)) {
				remake = true;
				return placed;
			}
			setOrbit(known, null);
			const { orbit, ...rest } = placed;
			if (known.kind === 'station') delete known.defenses;
			Object.assign(known, rest);
			setOrbit(known, orbit);
			return known;
		});
		remake ||= next.length !== objects.length;
		objects.splice(0, objects.length, ...next);
		if (target && !objects.includes(target)) aimAt(null);
		if (remake) void remakeSandbox();
		return true;
	}

	let remaking = false;
	let remakeAgain = false;

	/** One at a time, as an older one could otherwise finish after a newer one. */
	async function remakeSandbox() {
		remakeAgain = true;
		if (remaking) return;
		remaking = true;
		while (remakeAgain) {
			remakeAgain = false;
			await scene.updateObjects().catch(remakeFailed);
		}
		remaking = false;
	}

	function placeSandboxShips(next: SandboxShip[], before: SandboxShip[]) {
		const same = (a: SandboxShip) => {
			const b = before.find(({ id }) => id === a.id);
			return !!b && JSON.stringify(a) === JSON.stringify(b);
		};
		const changed = next.filter((ship) => !same(ship));
		const gone = before.filter(({ id }) => !next.some((ship) => ship.id === id));
		for (const { id } of [...changed, ...gone]) {
			combat.remove([id]);
			wrecks.forget(id);
			traders.delete(id);
			factions.delete(id);
			if (targetShip === id) targetShip = null;
		}
		for (const ship of changed) {
			combat.put(ship);
			if (ship.faction) factions.set(ship.id, ship.faction);
			const look = ship.look ?? (ship.pilot && specialLook(ship.pilot));
			if (look) {
				ships.dress(ship.id, look);
				markings.delete(ship.id);
			} else dressNpc(ship.id, ship.ship);
		}
		tidySandbox();
	}

	/** Takes away every ship, wreck and shot but the player's. */
	function clearSandboxShips() {
		combat.clear();
		wrecks.clear();
		hulks.clear();
		shots.clear();
		crates.clear();
		sendToServer({ type: 'sweep' });
		defenses.clear();
		inspections.clear();
		targetShip = null;
		visitTime = 0;
		questsHere.clear();
		hunterPlans.clear();
		plundered.clear();
		robbed.clear();
		hail = null;
		if (panel === 'hail') panel = null;
		siege = pursuit = null;
		pursued = false;
		truces.clear();
		tidySandbox();
	}

	/** Forgets ships that are gone, which the server's list does for everywhere else. */
	function tidySandbox() {
		traders = new Map([...traders].filter(([id]) => trafficHere.has(id)));
		addLocalShips();
		const here = new Set([...trafficHere, ...combat.locals().map(([id]) => id)]);
		const guards = defenses.placed(system).map(({ id }) => id);
		ships.keep(
			new Set([
				...here,
				...guards,
				...wrecks.ids(),
				...hulks.ids(),
				...[myId, 'pod', 'preview', 'fitting', 'diagram', shownCaptain]
			])
		);
		for (const ids of [docking, markings, factions])
			for (const id of ids.keys()) if (!here.has(id) && !wrecks.ids().includes(id)) ids.delete(id);
	}

	function doInSandbox(action: SandboxAction) {
		if (action.do === 'view') {
			const { view: shown } = action;
			zoom.hold(null);
			focus = null;
			if (!shown) return;
			// Fitted in between the window on the left and the instruments on the right.
			const open = view.querySelector('.game-sidebar')?.clientWidth ?? 0;
			const across = canvas.clientWidth - hudRight;
			const left = open < across * 0.65 ? open : 0;
			const near = Math.min((across - left) / shown.width, canvas.clientHeight / shown.height);
			zoom.hold(near);
			focus = { x: shown.x + (hudRight - left) / 2 / near, y: shown.y };
		} else if (action.do === 'player') {
			const { ship, fit, x = me.x, y = me.y, angle } = action;
			if (ship && fit) flyFree({ ...newShip(ship), ...fit });
			else if (ship) swapShip(ship, true);
			autopilot = follow = null;
			if (port || shuttle) leavePort();
			Object.assign(me, { x, y, vx: 0, vy: 0 });
			if (angle !== undefined) me.angle = (angle * Math.PI) / 180;
		} else if (action.do === 'destroy') combat.destroy(action.ids);
		else if (action.do === 'reset') clearSandboxShips();
		else if (action.do === 'visit') {
			// The server flies everyone but Hector, who looks for each player herself.
			makeWayFor(action.pilot);
			if (action.pilot === HECTOR) hector.summon();
		} else if (action.do === 'condition') setCondition(action.condition);
		else if (action.do === 'play') return;
		else if (action.do === 'speed') time.setSpeed(action.speed);
		else if (action.do === 'run') runAhead(action);
		else if (action.do === 'days')
			notify(action.count === 1 ? 'A day goes by' : `${action.count} days go by`);
		// The server changes the pilot, and sends what they have now. It starts anomalies too.
		else if (action.do === 'pilot' || action.do === 'anomaly' || action.do === 'event') return;
		else if (action.do === 'class') {
			if (action.what === 'rescue') helpers.summon('patrol');
			else if (action.what === 'guardian') helpers.summon('guardian');
		}
		else if (action.do === 'signal') return;
		else spawnShips([action]);
	}

	/** Makes the planet in the middle of the view sharp enough for how close it is, as the Sandbox can zoom in further. */
	function sharpenSandbox() {
		if (!sandbox || zoom.flight <= 1 || remaking) return;
		const [x, y] = [eye().x + shift.x, eye().y + shift.y];
		const near = system.objects.find(
			(object) => object.kind === 'planet' && Math.hypot(object.x - x, object.y - y) < object.radius
		);
		if (near?.kind === 'planet') scene.sharpen(near, near.radius * zoom.flight * viewScale());
	}

	const SYSTEM_DOWN: Record<ShipSystem, string> = {
		radar: 'The radar is offline',
		scanners: 'The scanners are offline',
		afterburner: 'The afterburner is offline',
		jump: 'The jump drive’s upgrades are offline'
	};
	const SYSTEM_NAMES: Record<ShipSystem, string> = {
		radar: 'Radar',
		scanners: 'Scanners',
		afterburner: 'Afterburner',
		jump: 'Jump upgrades'
	};
	/** The systems the pilot was told are offline. */
	let offline: ShipSystem[] = [];
	/** What the pilot has been warned about, until it's better again. */
	const warned = { shield: false, hull: false, heat: false };
	/** The share of the hull under which it's failing. */
	const HULL_FAILING = 0.25;

	/** Warns once when the shield goes down, when the hull is nearly gone and when the ship overheats. */
	function warnOfDamage() {
		const most = toughnessOf(ownShip);
		const [shield, hull] = [condition.shield / (most.shield || 1), condition.health / most.health];
		if (condition.derelict || !most.shield || shield > 0.15) warned.shield = false;
		else if (shield <= 0 && !warned.shield) {
			warned.shield = true;
			notify(onEnergy() ? 'Out of energy' : 'The shield is down', 'alert');
		}
		const { over } = condition.heat;
		if (over && !warned.heat && !condition.derelict)
			notify('Overheated. Weapon power won’t recharge until the ship cools down', 'alert');
		warned.heat = over;
		if (condition.derelict || hull > HULL_FAILING + 0.1) warned.hull = false;
		else if (hull < HULL_FAILING && !warned.hull) {
			warned.hull = true;
			notify('The hull is failing', 'alert');
		}
	}

	/** What's wrong with the own ship at the moment, the worst first, or null. */
	function troubleNow(): string | null {
		const ails = ailing(condition);
		if (ails.offline) return 'Weapons offline';
		if (ails.grounded) return 'Jump drive held';
		if (condition.heat.over) return 'Overheated';
		if (offline.length) return `${SYSTEM_NAMES[offline[0]]} offline`;
		if (condition.health < condition.hull * HULL_FAILING) return 'Hull failing';
		if (toughnessOf(ownShip).shield && condition.shield <= 0)
			return onEnergy() ? 'Out of energy' : 'Shield down';
		return heatEffects(condition.heat).hot ? 'Running hot' : null;
	}

	/** Follows the whale, and says so when it comes up or is gone. */
	function followWhale() {
		const now = time.date();
		const called = calledWhale && isUp(calledWhale, now) ? calledWhale : null;
		const visit = inHyperspace ? null : (called ?? whaleIn(system.id, now));
		if (visit?.start !== whale?.start) {
			if (visit)
				notify(
					now - visit.start < 5000
						? 'The instruments say something very large is coming up. They don’t say from where'
						: 'There’s something very large on the radar, and it’s swimming'
				);
			else if (whale?.system === system.id && !inHyperspace)
				notify('It has gone back under, whatever that means out here');
			whale = visit;
		}
		whaleNow = whale && whaleAt(whale, now);
	}

	/** Follows the anomaly that's going on, until it's over or the pilot leaves. */
	function followAnomaly() {
		if (jump || inHyperspace || port) anomaly = null;
		if (!anomaly) return;
		const now = time.now();
		const { id, seconds, pilot } = anomaly;
		anomalyAge = (now - anomalySince) / 1000 / seconds;
		if (anomalyAge >= 1) {
			anomaly = null;
			return;
		}
		if (id !== 'echo') return;
		const ship = pilot === myId ? me : shown.find(([other]) => other === pilot)?.[1];
		if (!ship || (pilot === myId ? cloak.on : unseen(pilot))) {
			anomaly = null;
			return;
		}
		wake.push({ at: now, ship: { ...ship } });
		while (wake.length > 1 && wake[1].at <= now - ECHO_DELAY * 1000) wake.shift();
	}

	const dissonantId = () =>
		sandboxNow?.sector ? placeIn(sandboxNow.sector, sandboxNow.settled) : system.id;
	const eased = () => easedIn(dissonantId(), isResilient(ownShip.shipClass));
	const falseContacts = () =>
		isResilient(ownShip.shipClass) || isSettled(dissonantId()) ? [] : dissonance.contacts;

	/** Puts up the system's title on arrival and starts what it does in dissonant space, in place of whatever the last one did. */
	function enterDissonance(arriving: boolean) {
		dissonance.enter({ id: dissonantId(), name: system.name }, time.now() / 1000, arriving);
		perils.enter(system.id === LIVABLE ? null : dissonance.sector);
		if (dissonance.sector === 'void') perilLooks?.prepare(system);
	}

	/** Has the danger of the sector the pilot is in, if there is one, try to hurt the ship. */
	function stepPerils(dt: number, handling: Handling) {
		if (!dissonance.sector) return;
		const { objects } = system;
		const suns = objects
			.filter(isSun)
			.map((sun) => ({ x: sun.x, y: sun.y, radius: shiningRadius(sun) }))
			.sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y));
		const around = {
			me,
			length: lengthOf(me),
			handling,
			overheated: condition.heat.over,
			copy: dissonance.copy?.ship ?? null,
			star: suns[0] ?? null,
			planets: objects.filter((object) => object.kind === 'planet' && !isSun(object)),
			covered: mapOpen || menuOpen || !!eventShown || !!nebulaWeather.strikes.length
		};
		perils.step(dt, around, {
			hurt: hurtByPeril,
			hold() {
				const said = `Hold still, ${nameOf(myId)}.`;
				time.hear(said);
				radio.add({ speaker: 'stray', name: 'Unknown', text: said, hostile: false });
				return true;
			}
		});
	}

	/** The beacon of a settled system says hello to whoever arrives. */
	function greetFromBeacon() {
		const greeting = greetingIn(system);
		if (!greeting) return;
		const { from, text } = greeting;
		time.hear(`${from.name}: ${text}`);
		radio.add({ speaker: `port:${from.id}`, name: from.name, text, color: '#ffb35c', hostile: false });
	}

	function hurtByPeril(from: { x: number; y: number }) {
		if (perils.shown?.kind === 'lightning' && effectsOf(ownShip).catchesLightning)
			return catchLightning(from);
		const { shield, health } = condition;
		condition.strike(perilDamage(condition.hull) * eased().damage);
		damageLog.accident('Cause unknown', shield - condition.shield, health - condition.health);
		let [dx, dy] = [from.x - me.x, from.y - me.y];
		if (!dx && !dy) [dx, dy] = [Math.random() - 0.5, Math.random() - 0.5];
		if (shield > 0) ships.hitShield(myId, me, dx, dy, 1);
		if (health <= condition.health) return;
		const away = Math.hypot(dx, dy);
		const { x, y, vx, vy } = me;
		const reach = Math.min(away, lengthOf(me) * 0.25) / away;
		effects.burst(SHOT_SPARKS, {
			x: x + dx * reach,
			y: y + dy * reach,
			vx,
			vy,
			color: [1, 0.72, 0.4],
			count: 40,
			speed: 260,
			size: 1.4
		});
	}

	/** Has the sector of dissonant space the pilot is in do what it does. */
	function stepDissonance() {
		if (condition.derelict || boardedShip() || chase) perils.wait();
		if (jump || inHyperspace || port || death) {
			dissonance.wait(time.now() / 1000);
			perils.wait();
			return;
		}
		dissonance.step(time.now() / 1000, me, cloak.on, {
			ripple: () => jumpRipples.leave(me.x, me.y, me.shipClass),
			radio(name, text) {
				if (!options.current.comms || menuOpen) return;
				const said = fill(text, { player: nameOf(myId) });
				time.hear(`${name}: ${said}`);
				radio.add({ speaker: 'stray', name, text: said, hostile: false });
			}
		});
	}

	function startAnomaly(started: Anomaly) {
		if (jump || inHyperspace || port) return;
		if (started.id === 'echo' && started.pilot === myId && cloak.on) return;
		anomaly = started;
		anomalySince = time.now();
		anomalyAge = 0;
		wake = [];
		const kind = ANOMALIES[started.id];
		if (!kind.scheduled && kind.says && started.pilot === myId) notify(kind.says);
	}

	/** What the system itself does to the ship: stars heat it, and ion storms scramble it now and then. */
	function stepHazards(dt: number) {
		if (condition.derelict) return;
		const over = system.objects.find(
			(object) =>
				isSun(object) && Math.hypot(object.x - me.x, object.y - me.y) < shiningRadius(object)
		);
		if (over)
			warm(condition.heat, (condition.heat.base * HAZARDS.star.heat * dt) / growthOf(over));
		warm(condition.heat, dissonance.heatFor(condition.heat, dt, me.thrust));
		if (!effectsIn(system.id, Date.now()).interference) {
			nextGust = null;
			return;
		}
		const wait = () => visitTime + between(Math.random, HAZARDS.storm.every);
		if (nextGust === null || nextGust > visitTime + HAZARDS.storm.every[1]) nextGust = wait();
		if (visitTime < nextGust) return;
		nextGust = wait();
		const share = 1 - effectsOf(ownShip).clearsInterference;
		if (share > 0) afflict(condition, HAZARDS.storm.effect, share);
	}

	/** How badly what's around the ship throws its instruments off, 0 to 1. */
	function strainNow(): number {
		if (jump || inHyperspace || port) return 0;
		const place = eye();
		const strange = anomaly ? distortionOf(anomaly.id, place, anomaly, anomalyAge) : 0;
		const deep = whale && whaleNow ? (time.date() - whale.start) / 1000 / whale.seconds : 0;
		const whales = whaleNow ? distortionOf('whale', place, whaleNow, deep) : 0;
		return Math.max(distortionNear(place, system.objects), strange, whales);
	}

	/** Lets damaged internals knock things out, and says so for those the ship has. */
	function malfunction(dt: number) {
		malfunctions.strain = strainNow();
		malfunctions.step(dt, condition.parts.internals);
		warnOfDamage();
		const back = offline.filter((system) => !malfunctions.down(system));
		if (back.length) {
			offline = offline.filter((system) => malfunctions.down(system));
			if (!condition.derelict)
				for (const system of back) reply(`${SYSTEM_NAMES[system]} back online`);
		}
		const effects = effectsOf(ownShip);
		const has: Record<ShipSystem, boolean> = {
			radar: true,
			scanners: effects.scanMass || effects.scanFaction || effects.scanThreats,
			afterburner: effects.afterburner,
			jump: effects.runningJump || effects.jumpTime < 1
		};
		for (const system of malfunctions.failed()) {
			if (!has[system]) continue;
			if (system === 'afterburner') boosting = false;
			if (!offline.includes(system)) offline.push(system);
			if (!condition.derelict) notify(SYSTEM_DOWN[system], 'alert');
		}
	}

	/** Makes the HUD's text come out scrambled while there's interference, until `ungarble`. */
	function garble(ctx: CanvasRenderingContext2D) {
		const fillText = CanvasRenderingContext2D.prototype.fillText;
		ctx.fillText = (text, x, y, most) =>
			most === undefined
				? fillText.call(ctx, malfunctions.scramble(text), x, y)
				: fillText.call(ctx, malfunctions.scramble(text), x, y, most);
	}

	function ungarble(ctx: CanvasRenderingContext2D) {
		delete (ctx as Partial<CanvasRenderingContext2D>).fillText;
	}

	/**
	 * Puts the own ship back as new: full shield, hull and power, every part working and in one
	 * piece. Rounds are only bought, so they stay as they were, or are `rounds` (null for full).
	 * Internals are mended only in port, so out of one they come back at `internals`.
	 */
	function repair(rounds: SavedShip['rounds'] | null = magazine.left, internals = 1) {
		condition.restore(ownShip, internals);
		abilities.reset();
		hardened.clear();
		if (internals === 1) {
			malfunctions.clear();
			combat.restockCraft();
			ownShip = withCraftLost(ownShip, 0);
		}
		const left = rounds?.some((count) => count !== null) ? rounds : undefined;
		if (rounds === null) spentRounds = [];
		if (left || ownShip.rounds) {
			ownShip = { ...ownShip, rounds: left };
			if (!left) delete ownShip.rounds;
		}
		magazine = loadMagazine(ownShip, left);
		wrecks?.forget(myId);
		death = deathReport = null;
		podLent = wasDerelict = returning = false;
		damageLog.clear();
	}

	/**
	 * Gets the own ship going again with damaged internals, and whoever was after it leaves. Its
	 * escorts go back to formation, or they'd start the fight again.
	 */
	function comeBack(now: number, internals = WRECKED_INTERNALS) {
		repair(magazine.left, internals);
		combat.callOff();
		if (escorts.length) setEscortOrder('form');
		for (const { id, ships: wanted, shipsDone } of holdings.missions)
			if (wanted && !shipsDone && questsHere.has(`target:${id}`))
				notify(
					`${wanted.name} has gone, but will be in ${system.name} the next time you come here`
				);
		leftAloneUntil = now + LEFT_ALONE * 1000;
	}

	/** Has the own ship lose power when its hull runs out, and get it back after a while unless it breaks up. */
	function checkOwnShip(now: number, dt: number) {
		if (!condition.derelict) return;
		if (!wasDerelict) {
			wasDerelict = true;
			if (inArena) condition.destroy();
			derelictHit = now;
			const way = Math.random() < 0.5 ? -1 : 1;
			tumble = way * (0.1 + Math.random() * 0.25) * Math.min(1, Math.sqrt(60 / lengthOf(me)));
			gateAhead = null;
			dropCloak('The cloak drops with the power');
			record('downed');
			loseSiege();
			if (!condition.breaking) notify('The hull has given out. The ship has no power', 'alert');
		}
		if (condition.breaking) die(dt);
		else if (now - derelictHit > DERELICT_FOR * 1000) {
			comeBack(now);
			notify('Power is back on, but the internals are badly damaged. Get to a port', 'alert');
		}
	}

	/** Counts the own ship as lost once it breaks up, flies the pilot off if there's a pod, then opens the window about it. */
	function die(dt: number) {
		if (inArena) {
			if (!death) notify('The ship is breaking up. The bout is over', 'alert');
			death ??= new OwnDeath(me, false);
			death.step(dt);
			if (death.ready) void leaveArena();
			return;
		}
		if (!death) {
			death = new OwnDeath(me, podLent || effectsOf(ownShip).escapePod);
			sendToServer({ type: 'breakup' });
			lossCost = costOfLoss(holdings, shipClass, gameRules);
			record('lost');
			notify(
				death.pod ? 'The ship is breaking up. The escape pod is away' : 'The ship is breaking up',
				'alert'
			);
		}
		death.step(dt);
		if (death.pod) keepInSystem(death.pod, systemRadius(system));
		if (deathReport || !death.ready) return;
		showLoss(death, damageLog.report(condition.overkill));
		if (panel !== 'sandbox') panel = null;
		mapOpen = false;
		closeSpaceMenu();
	}

	/** Opens the window about a lost ship. */
	function showLoss(death: OwnDeath, report: DeathReport) {
		const place = whereToReturn(!!death.pod);
		const { internals } = death;
		const friendly =
			place && isHostileAt(holdings.standing, place.port, place.system)
				? nearestFriendly(system, eye(), holdings, ({ id }) => !!effectsIn(id, Date.now()).closed)
				: null;
		deathReport = { ...report, pod: !!death.pod, internals, place, friendly, cost: lossCost };
		// It loads while the pilot reads the window.
		if (place) prepareReturn(friendly ?? place);
	}

	/** Goes back to the window about a ship that was lost before the game was last closed. */
	function resumeLoss({ pod, x, y, report, fee, tons }: ShipLoss) {
		lossCost = { fee, tons };
		Object.assign(me, { x, y });
		condition.destroy();
		wasDerelict = true;
		death = OwnDeath.over(me, pod);
		showLoss(death, report);
	}

	function whereToReturn(hasPod: boolean): ReturnPlace | null {
		const closest = portToReturnTo(system.objects, eye(), (place) => !landingBlock(place));
		const there = lastPort?.system === system.id ? system : findSystem(lastPort?.system);
		const last = there?.objects.find(({ id }) => id === lastPort?.port);
		return placeToReturnTo(
			hasPod,
			closest && { system, port: closest },
			there && last ? { system: there, port: last, last: true } : null
		);
	}

	/** Starts loading the system the pilot comes back in, if it's another one, and says whether it's there. */
	function prepareReturn({ system: next }: ReturnPlace): boolean {
		if (next === system) return true;
		prepare(next);
		return !!spare?.scene.ready;
	}

	/** Has the pilot come back at the port they picked, after being asked about a hostile one. */
	function returnTo(friendly: FriendlyPlace | null) {
		if (!deathReport) return;
		const place = friendly ?? deathReport.place;
		deathReport = { ...deathReport, place, friendly: null, rerouted: !!friendly };
		respawn();
	}

	/**
	 * Gives the pilot their ship back beside the port they return to. `here` has it where it was
	 * destroyed or its pod got to instead, as happens anyway when there's no port to go to.
	 */
	function respawn(here = false) {
		if (!deathReport || !death) return;
		const place = here ? null : deathReport.place;
		returning = !!place && !prepareReturn(place);
		if (returning) return;
		const { x, y, angle } = eye();
		const at =
			place && deathReport.rerouted ? { system: place.system.id, port: place.port.id } : undefined;
		comeBack(time.now(), death.internals);
		lastRespawn = { at: time.now(), port: place?.port.id ?? null };
		sendToServer({ type: 'respawned', ...(at && { at }) });
		Object.assign(me, { x, y, angle, vx: 0, vy: 0 });
		if (place) {
			if (place.system !== system) {
				leaveSystem();
				enterSystem(place.system);
				enterDissonance(false);
				enterClouds();
				cameBack = true;
			}
			putBeside(me, place.port);
			aimAt(place.port);
		}
		plannedFor = null;
		watchCourse();
		notify(
			place
				? `Your ship is back, at ${place.port.name}. Land there to mend its internals`
				: 'Your ship is back. Land at a port to mend its internals'
		);
		focusGame();
	}

	/** The escape pod on its way, with a light on it so it can be followed. */
	function drawPod(pod: ShipState, cx: number, cy: number, zoomed: (draw: () => void) => void) {
		zoomed(() => {
			stage.translate(cx + pod.x, cy + pod.y);
			stage.lights.glow(0, 0, 45, [0.6, 0.8, 1], 0.4);
			stage.lights.draw();
			ships.draw('pod', pod, 0, 0, ownPaint('dinghy'), shipLightAt(system, pod.x, pod.y));
		});
	}

	/** Replaces the ship and everything on it with a test ship, which the server allows testers anywhere. */
	function flyTestShip(test: TestShip, fit: ShipFit) {
		flyFree({ ...newShip(test.shipClass), ...fit });
		chart();
		notify(`Flying the ${test.name} test ship`);
	}

	/** Swaps the ship for one that costs nothing. */
	function flyFree(ship: SavedShip) {
		ownShip = ship;
		gratis = true;
		me.shipClass = ship.shipClass;
		fitSent = false;
		repair(null);
		condition.refuel(ownShip);
	}

	/** A ship without a faction has its markings in its accent color. */
	function paintFor(accent: LinearColor, faction?: FactionId | null): ShipPaint {
		return { accent, faction: faction ? FACTIONS[faction].color : accent };
	}

	const ownPaint = (shipClass = ownShip.shipClass) =>
		paintFor(
			SHIP_ACCENTS.own,
			(panel === 'ship' ? triedFaction : null) ?? SHIPS[shipClass].faction
		);

	const paintOf = (id: string): ShipPaint => {
		const paint = paintFor(
			traders.has(id) ? SHIP_ACCENTS.trader : SHIP_ACCENTS.other,
			factions.get(id)
		);
		const marking = markings.get(id);
		return marking ? { ...paint, faction: marking } : paint;
	};

	function drawFitting(
		ctx: CanvasRenderingContext2D,
		size: number,
		angle: number,
		tilt: number,
		worn: CosmeticId[]
	) {
		const ship = SHIPS[shipClass];
		const { model, look, stats } = ship;
		ships.wear('fitting', shipClass, worn);
		const { vintage } = ships;
		ships.vintage = isVintage(worn);
		if (!drawPreview(ctx, ship, size, angle, 'fitting', tilt)) {
			ships.vintage = vintage;
			return [];
		}
		fittingEngines =
			fittingEngines?.model === model
				? fittingEngines
				: { model, engines: model.build(look.details).engines };
		ships.viewTilt = tilt;
		ships.leaning = false;
		const state: ShipState = { ...me, angle, thrust: false, boost: false };
		const zoom = (size * 0.8) / stats.length;
		const shown = fittingEngines.engines.map(({ at: [x, y, z], radius }) => {
			const from = ships.spot('fitting', state, [x, y, z]);
			const to = ships.spot('fitting', state, [x, y - 1, z]);
			return {
				x: size / 2 + from[0] * zoom,
				y: size / 2 + from[1] * zoom,
				backX: (to[0] - from[0]) * zoom,
				backY: (to[1] - from[1]) * zoom,
				radius: radius * size * 0.4
			};
		});
		ships.viewTilt = VIEW_TILT;
		ships.vintage = vintage;
		ships.leaning = true;
		return shown;
	}

	function drawDressed(
		ctx: CanvasRenderingContext2D | null,
		ship: ShipClass,
		size: number,
		angle?: number,
		_id?: string,
		tilt?: number
	): boolean {
		if (ships?.ready) ships.wear('dressed', ship.id, holdings.cosmetics.worn);
		return drawPreview(ctx, ship, size, angle, 'dressed', tilt);
	}
	let fittingEngines: { model: ShipModel; engines: ShipEngine[] } | null = null;

	/** The own ship from above, pointing up. Returns where its hardpoints are. */
	function drawDiagram(ctx: CanvasRenderingContext2D, size: number): [number, number][] {
		const state: ShipState = { ...me, angle: 0, thrust: false, boost: false };
		const zoom = (size * 0.86) / SHIPS[shipClass].stats.length;
		const weapons = weaponsOn(ownShip).map((weapon) => ({ ...weapon, aim: 0 }));
		ships.ensure(shipClass);
		ships.wear('diagram', shipClass, holdings.cosmetics.worn);
		stage.print(ctx, () => {
			stage.translate(size / 2, size / 2);
			stage.zoom(zoom);
			alone(() => ships.draw('diagram', state, 0, 0, ownPaint(), undefined, weapons));
		});
		return hardpointsOf(shipClass).map(({ at }) => {
			const [x, y] = ships.spot('diagram', state, at);
			return [size / 2 + x * zoom, size / 2 + y * zoom];
		});
	}

	/** The own ship as the sensors show it, for the outfitter. Null until its outline is worked out. */
	function outlineShip(ctx: CanvasRenderingContext2D, size: number): [number, number][] | null {
		const { shipClass } = ownShip;
		const shape = wires.shape(shipClass, ships.lookOf(myId, shipClass));
		if (!shape) return null;
		const color = getComputedStyle(ctx.canvas).getPropertyValue('--orb-highlight') || '#66ccff';
		return drawOutline(
			ctx,
			shape,
			size,
			color,
			hardpointsOf(shipClass).map(({ at }) => at)
		);
	}

	/** Draws on a 2D canvas, or without one straight onto the game's own, from where the stage is at. */
	const printed = (ctx: CanvasRenderingContext2D | null, draw: () => void) =>
		ctx ? stage.print(ctx, draw) : stage.within(draw);

	/** Lets go of what draws the Codex's ships while the game isn't loaded. */
	let stopDrawing: (() => void) | null = null;

	/** Whether ships can be drawn. The game is never loaded for those who can't play, so the Codex gets only its ships then. */
	function canDraw(): boolean {
		const loads = sandbox || trial || (account && rights.play);
		if (!stage && !stopDrawing && !loads && panel === 'codex') {
			const made = Stage.create(document.createElement('canvas'));
			stopDrawing = () => {};
			if (made) {
				const drawn = new ShipRenderer(made, SHIPS);
				drawn.lazy = true;
				drawn
					.start([SHIPS.shuttle.id])
					.catch((err) => console.error('[orbital-velocity] ships failed:', err));
				[stage, ships] = [made, drawn];
				stopDrawing = () => {
					drawn.dispose();
					made.dispose();
				};
			}
		}
		return !!stage && !!ships?.ready;
	}

	function drawPreview(
		ctx: CanvasRenderingContext2D | null,
		ship: ShipClass,
		size: number,
		angle = 0.6,
		id = 'preview',
		tilt = VIEW_TILT,
		at: [number, number] = [size / 2, size / 2],
		paint = ownPaint(ship.id),
		live = false
	): boolean {
		if (!canDraw()) return false;
		if (id === 'measured') ships.ensure(ship.id);
		else if (!ships.has(ship.id)) {
			void ships.prepare(ship.id);
			return false;
		}
		ships.viewTilt = tilt;
		ships.leaning = false;
		const state: ShipState = { ...me, shipClass: ship.id, angle, thrust: false, boost: false };
		const zoom = (size * 0.8) / ship.stats.length;
		const draw = () => {
			stage.translate(...at);
			stage.zoom(zoom);
			alone(() => ships.draw(id, state, 0, 0, paint));
		};
		let drawn = true;
		if (live && ctx) drawn = stage.printLive(ctx, draw);
		else printed(ctx, draw);
		ships.viewTilt = VIEW_TILT;
		ships.leaning = true;
		return drawn;
	}

	/** Draws a ship in the Codex the same way, dressed as asked. */
	function drawCodexShip(
		ctx: CanvasRenderingContext2D,
		ship: ShipClass,
		size: number,
		angle?: number,
		id?: string,
		tilt?: number,
		as?: ShownAs
	): boolean {
		// The pictures a ship is measured on aren't on the page, and have to be there at once.
		const live = !!as && ctx.canvas.isConnected;
		if (!as || (!as.variation && as.full === STAGES) || !canDraw())
			return drawPreview(ctx, ship, size, angle, id, tilt, undefined, undefined, live);
		const look = as.variation?.look ?? ship.look;
		if (ships.lookOf(shownTried, ship.id) !== look) ships.dress(shownTried, look);
		ships.fill(shownTried, as.full);
		const usual = ownPaint(ship.id);
		const paint = { ...usual, faction: as.variation?.marking ?? usual.faction };
		return drawPreview(ctx, ship, size, angle, shownTried, tilt, undefined, paint, live);
	}
	const shownTried = 'codex-tried';

	/** What the captain's ship in the Codex is dressed as. */
	let shownCaptain = 'captain';

	/** Draws a captain's ship the same way, looking the way theirs does. */
	function drawCaptainShip(
		ctx: CanvasRenderingContext2D,
		captain: string,
		size: number,
		angle: number,
		tilt = VIEW_TILT
	): boolean {
		const pilot = SPECIAL_PILOTS.find(({ id }) => id === captain);
		if (!pilot || !canDraw()) return false;
		const ship = SHIPS[pilot.ship];
		shownCaptain = `captain-${captain}`;
		if (ships.lookOf(shownCaptain, ship.id) === ship.look)
			ships.dress(shownCaptain, specialLook(captain)!);
		const paint = paintFor(SHIP_ACCENTS.trader, pilot.faction);
		const drawn = drawPreview(ctx, ship, size, angle, shownCaptain, tilt, undefined, paint);
		return drawn && ships.has(shownCaptain);
	}

	/** Draws one weapon on its own, turning, in the middle of a square canvas. Returns false until it can. */
	function drawWeapon(
		ctx: CanvasRenderingContext2D | null,
		weapon: Weapon,
		size: number,
		angle: number,
		tilt = VIEW_TILT
	) {
		if (!canDraw()) return false;
		const ship = SHIPS.shuttle;
		if (!ships.has(ship.id)) {
			void ships.prepare(ship.id);
			return false;
		}
		ships.viewTilt = tilt;
		ships.leaning = false;
		const state: ShipState = { ...me, shipClass: ship.id, angle, thrust: false, boost: false };
		const mount: MountKind = weapon.turret ? 'turret' : 'gun';
		const shown = [{ mount, at: [0, 0, 0] as [number, number, number], aim: 0, weapon }];
		// Long weapons are drawn smaller, so the whole of each fits.
		const scale = 0.9 * Math.min(1, 1.4 / weaponReach(weapon.look));
		printed(ctx, () => {
			stage.translate(size / 2, size / 2);
			stage.zoom((size * 0.75) / ship.stats.length);
			ships.draw('codex-weapon', state, 0, 0, ownPaint(), undefined, shown, scale);
		});
		ships.viewTilt = VIEW_TILT;
		ships.leaning = true;
		return true;
	}

	/** Waits for a closing menu, which keeps the game from taking the focus. */
	/** Ends the introduction on a screen of the port. Taking the job targets where it goes. */
	function finishIntro(opens: 'port' | 'missions', job: boolean) {
		intro = false;
		portView = opens;
		ask({ type: 'introduced', job });
		if (job) aimAt(system.objects.find(({ id }) => id === FIRST_JOB.to?.port) ?? null);
		focusGame();
	}

	function focusGame() {
		// The introduction and the window about a lost ship take the focus themselves, and the game's keys wait for them.
		if (intro || deathReport) return;
		void tick().then(() => canvas.focus({ preventScroll: true }));
	}

	let eventNext = $derived(
		nextEvent(holdings.events, port && portView === 'bar' ? port.id : null)
	);

	/** The dialog over everything else. It makes way for the menu, and comes back after a dropped connection. */
	let eventShown = $derived(
		!menuOpen &&
			!inHyperspace &&
			!deathReport &&
			status === 'open' &&
			eventNext?.id === eventOpen
			? eventNext
			: null
	);

	/** Asks the pilot about the next event at a quiet moment, so it never takes the controls away in a fight. */
	function offerEvent() {
		const next = eventNext?.id ?? null;
		if (next === eventOpen) return;
		const talking = panel === 'hail' || !!radial;
		const fighting =
			!port &&
			(combat.squadsOut > 0 ||
				inReach().some(([id]) => combat.isHostile(id) && !combat.downOf(id)));
		if (next && (intro || menuOpen || death || inHyperspace || talking || fighting || blackout))
			return;
		const entered = next === 'dissonant-space' || next === 'dissonant-settled';
		if (entered && (jump || dissonance.arriving)) return;
		if (next) stopOnward();
		eventOpen = next;
		eventRefused = '';
	}

	/** Fills the tank after an encounter that left some fuel, and brings out whoever was lying in wait. */
	function leaveEncounter(words: Record<string, string> = {}) {
		const { fuel, hunters } = encounterLeaves(words);
		condition.fuel = Math.min(fuelCapacityOf(ownShip), condition.fuel + fuel * JUMP_FUEL);
		if (!hunters || port || inHyperspace || death) return;
		const { squad, name } = hunters;
		const arrived = combat.hunt(MISSION_SQUADS[squad], me, HUNTER_DISTANCE[0], undefined, { name });
		notify(`It was a trap. ${name} is coming for you`, 'alert');
		addLocalShips();
		for (const [id, ship] of arrived) dressNpc(id, ship.shipClass);
	}

	function answerEvent(choice: number) {
		if (!eventShown) return;
		eventRefused = '';
		sendToServer({ type: 'event', answer: eventShown.id, choice });
	}

	$effect.pre(() => {
		if (!eventShown) return;
		const before = document.activeElement;
		untrack(releaseKeys);
		return () =>
			void tick().then(() => {
				if (before instanceof HTMLElement && before !== document.body && before.isConnected)
					before.focus({ preventScroll: true });
				else focusGame();
			});
	});

	function openMenu() {
		releaseKeys();
		drag = null;
		panel = null;
		mapOpen = false;
		menuOpen = true;
	}

	function closeMenu() {
		menuOpen = false;
		started = true;
		focusGame();
	}

	/** How often the Trade screen asks for the market, and how long the server has to answer, in ms. */
	const MARKET_ASK_MS = 10_000;
	const MARKET_WAIT_MS = 5000;
	let marketWait: ReturnType<typeof setTimeout> | undefined;

	$effect(() => {
		if (!port || portView !== 'trade' || status !== 'open') return;
		const check = () => {
			sendToServer({ type: 'market' });
			clearTimeout(marketWait);
			marketWait = setTimeout(() => (marketSilent = true), MARKET_WAIT_MS);
		};
		check();
		const timer = setInterval(check, MARKET_ASK_MS);
		return () => {
			clearInterval(timer);
			clearTimeout(marketWait);
			marketSilent = false;
		};
	});

	/** Stays on the title screen, saying why, if the game was about to start. */
	function refuseStart(why: string) {
		if (!startWhenReady || sandbox) return;
		clearTimeout(serverWait);
		startWhenReady = false;
		blocked = why;
	}

	/**
	 * Checks the browser, loads the game if it hasn't been, and goes in once the server says it can save
	 * the pilot. Without an account, goes to log in and comes back.
	 */
	function startGame() {
		if (account && !rights.play) return;
		const again = !!blocked;
		blocked = trouble;
		if (blocked) return;
		if (!account && !sandbox)
			void goto(`/login?redirectTo=${encodeURIComponent('/orbital-velocity')}`);
		else {
			startWhenReady = true;
			ready = false;
			clearTimeout(serverWait);
			serverWait = setTimeout(() => {
				if (ready) return;
				loadWanted = false;
				refuseStart('The multiplayer server isn’t answering. Try again in a moment.');
			}, SERVER_WAIT_MS);
			if (!unload) loadWanted = true;
			else if (again || !sendToServer({ type: 'check' })) reconnect();
		}
	}

	/** Closes whatever is in front, or opens the menu when nothing is. */
	function onEscape(event: KeyboardEvent) {
		if (event.key !== 'Escape' || event.repeat || event.defaultPrevented) return;
		const { target: focused } = event;
		if (focused !== document.body && !(focused instanceof Node && view.contains(focused))) return;
		event.preventDefault();
		if (panel && panel !== 'sandbox') {
			panel = null;
			focusGame();
		} else if (mapOpen) toggleMap();
		else if (casting) casting = false;
		else if (localMapOpen) toggleLocalMap();
		else if (!menuOpen && commandGrid.open) commandGrid.open = false;
		else if (!menuOpen && intro) openMenu();
		else if (!menuOpen && locked) openMenu();
		else if (!menuOpen && port && portView !== 'port') portView = 'port';
		else if (!menuOpen && port && !goingBack) press(land);
		else if (!menuOpen) openMenu();
		else if (started) closeMenu();
	}

	/** Opens a panel from the menu. On the title screen the menu stays behind it. */
	/** Where the Codex opens, which changes when it's opened from a shortcut. */
	let codexStart = $state.raw<CodexStart | undefined>(
		screenAt(page.url.pathname) === 'codex' ? readCodexSearch(page.url.search) : undefined
	);
	/** What follows the Codex's address, for the page that's open in it. */
	let codexQuery = $state(untrack(() => codexSearch(codexStart)));
	let codexWasOpen = false;
	$effect(() => {
		if (panel === 'codex') codexWasOpen = true;
		else if (codexWasOpen) {
			codexWasOpen = false;
			codexStart = undefined;
			codexQuery = '';
		}
	});

	/** Opens the Codex, on a tab and entry if one is given, or closes it if it's already there. */
	function openCodex(start?: { tab: string; id?: string }) {
		if (panel === 'codex' && JSON.stringify(start) === JSON.stringify(codexStart)) {
			panel = null;
			return;
		}
		codexStart = start;
		panel = 'codex';
	}

	/** The tab that Options opens on. Controls has its own address, so it's a panel of its own. */
	let optionsTab = $state<Exclude<OptionsTab, 'controls'>>('graphics');

	function showOptions(tab: OptionsTab) {
		if (tab !== 'controls') optionsTab = tab;
		panel = tab === 'controls' ? 'controls' : 'options';
	}

	function showPanel(which: NonNullable<typeof panel>) {
		if (started) closeMenu();
		togglePanel(which);
	}

	/** Opens a panel in place, so nothing the server does can put the site's error page over the game. */
	const titleLink = (screen: Screen) => ({
		href: screenPath(screen),
		action: async (event?: MouseEvent | KeyboardEvent) => {
			if (!event || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
			event.preventDefault();
			if (await updated.check()) location.href = screenPath(screen);
			else named = screen;
		}
	});

	/** On the title screen a panel is a link to its address. In the game it opens in place. */
	const screenItem = (screen: Screen) =>
		started ? { action: () => showPanel(screen) } : titleLink(screen);

	/** A screen of its own, such as Ship catalog, which opens in front of the menu and goes back to it. */
	const pageItem = (screen: Screen) =>
		started ? { action: () => (panel = screen) } : titleLink(screen);

	function leaveGame(go: (pilot: PilotSave) => void) {
		const rounds = magazine.left.some((left) => left !== null) ? magazine.left : undefined;
		const save: PilotSave = {
			system: system.id,
			landed: port?.id ?? null,
			lastPort: lastPort ?? saved.lastPort,
			loss: death && {
				pod: !!death.pod,
				x: eye().x,
				y: eye().y,
				report: keptReport(),
				...lossCost
			},
			internals:
				death?.internals ?? (condition.derelict ? WRECKED_INTERNALS : condition.parts.internals),
			ship: { ...ownShip, fuel: Math.round(condition.fuel), rounds },
			...holdings,
			bits: saved.bits,
			signals: saved.signals,
			escorts,
			log: captainsLog,
			introduced: !intro
		};
		go(inArena ? backInGame(save, Date.now()).save : save);
	}

	/** A link to the Sandbox. In the game it takes the pilot as they are now along. */
	const sandboxItem = () => ({
		href: SANDBOX_PATH,
		action: started
			? (event?: MouseEvent) => {
					if (event?.ctrlKey || event?.metaKey || event?.shiftKey || event?.altKey) return;
					event?.preventDefault();
					leaveGame(onsandbox);
				}
			: undefined
	});

	let adminMenu = $derived(
		[
			...(rights.admin
				? [
						{ label: 'Server', ...pageItem('server') },
						{ label: 'Issues', ...pageItem('issues') }
					]
				: []),
			...(rights.accounts ? [{ label: 'Users', ...pageItem('users') }] : []),
			...(rights.admin && account && !started
				? [{ label: 'New player start', action: ontrial }]
				: []),
			...(rights.edit && !sandbox ? [{ label: 'Sandbox', ...sandboxItem() }] : [])
		].map((item) => ({ ...item, tone: 'admin' as const }))
	);

	let menuItems = $derived([
		{
			label: started
				? 'Resume'
				: blocked
					? 'Try again'
					: account
						? 'Start game'
						: 'Log in to start',
			key: started ? 'Esc' : undefined,
			disabled:
				(!!unload && loading !== null && !blocked) ||
				startWhenReady ||
				(!started && !!account && !rights.play),
			action: started ? closeMenu : startGame
		},
		...(started
			? [
					{
						label: 'Map',
						key: keyName('map') || undefined,
						disabled: inHyperspace || sandbox || inArena,
						action: () => {
							closeMenu();
							toggleMap();
						}
					}
				]
			: []),
		...(started && sandbox
			? [
					{
						label: 'Sandbox',
						action: () => {
							closeMenu();
							toggleSandbox();
						}
					}
				]
			: []),
		{ label: 'Options', key: keyName('options') || undefined, ...screenItem('options') },
		...(started
			? [
					{
						label: 'Radio',
						key: keyName('radio') || undefined,
						action: () => showPanel('music')
					}
				]
			: []),
		{
			label: 'Star guides',
			items: [
				{ label: 'How to Play', ...pageItem('how-to-play') },
				{ label: 'Ship catalog', ...pageItem('ship-catalog') },
				{ label: 'Outfitting', ...pageItem('outfitting') },
				{ label: 'Space objects', ...pageItem('objects') },
				{ label: 'Helmets', ...pageItem('helmets') },
				{ label: 'Codex', key: keyName('codex') || undefined, ...pageItem('codex') }
			]
		},
		...(started ? [] : [{ label: 'Planet Creator', href: '/orbital-velocity/planet-creator' }]),
		...(!started && rights.tune
			? [{ label: 'Ship Studio', tone: 'creator' as const, href: SHIP_STUDIO_PATH }]
			: []),
		...(adminMenu.length ? [{ label: 'Admin', tone: 'admin' as const, items: adminMenu }] : []),
		...(started
			? [
					{
						label: 'Return to main menu',
						confirm: 'Leave?',
						action: () => leaveGame(onquit)
					}
				]
			: [])
	]);

	let viewChoices = $derived(
		VIEW_SIZES.map(([size, label]) => ({
			label,
			on: size === viewSize,
			pick: () => void setView(size)
		}))
	);

	let graphicsChoices = $derived.by(() => {
		const on = matchingPreset(options.current);
		return PRESETS.map((preset) => ({
			label: preset.name,
			on: preset === on,
			pick: () => options.change(preset.quality)
		}));
	});

	const screenOf = (shown: typeof panel) => (isScreen(shown) ? shown : null);

	/** Whether this visitor may open a screen. */
	function mayOpen(screen: Screen): boolean {
		if (['server', 'issues', 'special-ships'].includes(screen)) return rights.admin;
		if (screen === 'ship-classes') return rights.test || rights.admin;
		if (screen === 'users') return rights.accounts;
		return true;
	}

	/** The screen the address names. Panels change the address without SvelteKit loading a page. */
	let named = $state.raw(screenAt(browser ? location.pathname : page.url.pathname) ?? null);

	/** What the loading screen says for an address that names a screen, so the title screen isn't seen first. */
	const opening = untrack(() =>
		named && mayOpen(named) && !OVER_TITLE.includes(named) ? (COVERS[named] ?? 'Loading') : null
	);
	const arriving = browser && opening ? loadingScreen.cover(opening, true) : null;
	onDestroy(() => arriving?.lift());

	function readAddress() {
		const screen = screenAt(location.pathname);
		if (screen !== undefined) named = screen;
		if (screen !== 'codex' || location.search === codexQuery) return;
		const start = readCodexSearch(location.search);
		if (start) codexStart = start;
	}

	let mainMenu = $state.raw<MainMenu>();
	/** There's something to go back from. Without it, Back leaves the page as usual. */
	let inside = $derived(
		started || sandbox || loadHidden || !!panel || discord.modalOpen || !!mainMenu?.inGroup()
	);
	/** The game is handling the browser's Back button. */
	let goingBack = false;

	/** Closes what's in front like Esc, but opens the menu rather than taking off. */
	function goBack() {
		if (loadHidden || blackout) return;
		if (discord.modalOpen) {
			discord.modalOpen = false;
			return;
		}
		if (menuOpen && !panel && mainMenu?.goBack()) return;
		const focused = document.activeElement;
		goingBack = true;
		(focused && view.contains(focused) ? focused : document.body).dispatchEvent(
			new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
		);
		goingBack = false;
	}

	/** Browsers skip history entries that were left without a click or key press on them. */
	let touched = false;
	/** Where the game itself is moving in the history. */
	let moving: 'up' | 'down' | null = null;
	/** Back was pressed, so the extra entry is the next one. */
	let below = false;
	let settling: ReturnType<typeof setTimeout> | undefined;

	/** Keeps an extra history entry on top while there's something to go back from, and the address on the open panel. */
	function settle() {
		const at = screenAt(location.pathname);
		if (moving || navigating.to || (!sandbox && at === undefined)) return;
		const above = onBackEntry();
		const screen = screenOf(panel);
		const query = screen === 'codex' ? codexQuery : '';
		const address = sandbox ? location.href : screenPath(screen) + query;
		const moved = at !== screen || (screen === 'codex' && location.search !== query);
		if (inside && !above && below) {
			moving = 'up';
			history.forward();
		} else if (inside && !above && touched) pushState(address, BACK_ENTRY);
		else if (!inside && above) {
			moving = 'down';
			history.back();
		} else if (!sandbox && moved) replaceState(address, above ? BACK_ENTRY : {});
		below = false;
	}

	/** Waits for SvelteKit, which hears of a change in the history after the game does. */
	function settleSoon() {
		clearTimeout(settling);
		settling = setTimeout(settle);
	}

	function onHistory() {
		const above = onBackEntry();
		const own = moving === (above ? 'up' : 'down');
		moving = null;
		if (!own && inside) {
			below = !above;
			goBack();
		}
		settleSoon();
	}

	function onTouched() {
		if (touched) return;
		touched = true;
		settleSoon();
	}

	$effect(() => {
		void [inside, screenOf(panel), codexQuery];
		settleSoon();
	});

	onDestroy(() => clearTimeout(settling));

	afterNavigate(({ type, from, to }) => {
		if (type !== 'popstate' || from?.route.id !== to?.route.id) readAddress();
		settleSoon();
	});

	/** Opens the panel the address names, as on a link to /orbital-velocity/ship-catalog or going back. */
	$effect(() => {
		const wanted = named;
		untrack(() => {
			const screen = wanted && mayOpen(wanted) ? wanted : null;
			if (!screen) arriving?.lift();
			if (screen === screenOf(panel)) return;
			if (screen === 'codex' && account && rights.play) loadWanted = true;
			if (screen) panel = screen;
			else if (screenOf(panel)) panel = null;
			if (!screen || !arriving) return;
			const downloads: Partial<Record<Screen, () => Promise<unknown>>> = { ...SCREENS, ...TOOLS };
			void Promise.allSettled([downloads[screen]?.()])
				.then(tick)
				.then(() => arriving.lift());
		});
	});

	/** Changes what the ship catalog shows while the loading screen hides it. */
	async function showShips(view: ShipView) {
		const change = loadingScreen.cover('Loading the ships');
		await change.black;
		panel = SHIP_SCREENS[view];
		await tick();
		change.lift();
	}

	/** Keeps the address on the open panel, so it can be linked to and reloaded. */
	$effect(() => {
		const screen = screenOf(panel);
		if (sandbox) return;
		untrack(() => {
			if (screen === named) return;
			if (named && !mayOpen(named)) {
				void goto(screenPath(screen), { noScroll: true, keepFocus: true, replaceState: true });
				return;
			}
			named = screen;
		});
	});

	function togglePanel(which: NonNullable<typeof panel>) {
		panel = panel === which ? null : which;
	}

	/** Opens the status window on a tab, or closes it if it's already there. */
	function toggleStatus(tab: StatusTab) {
		panel = panel === 'status' && statusTab === tab ? null : 'status';
		statusTab = tab;
	}

	function toggleSandbox() {
		sandboxOff = panel === 'sandbox';
		togglePanel('sandbox');
	}

	function press(action: () => void) {
		action();
		focusGame();
	}

	/** What each key does once, as it's pressed. Those for flying and the secondaries are held instead. */
	const commands: Partial<Record<KeyAction, () => void>> = {
		// Taking off is only for the port's main page, so it can't happen by accident in the others.
		land: () => portView === 'port' && askOrLand(),
		map: toggleMap,
		jump: startJump,
		hail: () => (panel === 'hail' ? (panel = null) : hailTarget()),
		board: boardOrPull,
		cloak: fadeOut,
		craft: deployCraft,
		order: nextEscortOrder,
		ping: sendPing,
		escorts: sendEscorts,
		probe: probeAhead,
		fish: () => castLine(pointer ? toSystem(pointer.x, pointer.y) : undefined),
		vent: flushCoolant,
		ring: () => openRadial(true),
		next: selectNext,
		hostile: targetHostile,
		targets: openTargets,
		status: () => toggleStatus('ship'),
		missions: () => toggleStatus('missions'),
		online: () => togglePanel('online'),
		radio: () => togglePanel('music'),
		options: () => togglePanel('options'),
		controls: () => togglePanel('controls')
	};
	/** These work while the pilot can't do anything else. */
	const ALWAYS: KeyAction[] = ['status', 'missions', 'online', 'radio', 'options', 'controls'];
	const STOP_ONWARD: KeyAction[] = ['board', 'craft', 'targets', 'probe', 'ring', 'fish', 'hail'];

	/** Shift+Tab still leaves the game, and Tab reaches the port's buttons while landed. */
	function onCommand(event: KeyboardEvent): boolean {
		if (intro) return false;
		if (event.ctrlKey || event.altKey || event.metaKey) return false;
		if (mapHeld) return true;
		const action = actionFor(event);
		if (!action || (port && (action === 'next' || event.key === 'Tab'))) return false;
		const command = commands[action];
		if (!command || (locked && !ALWAYS.includes(action))) return false;
		event.preventDefault();
		if (event.repeat) return true;
		if (STOP_ONWARD.includes(action)) stopOnward();
		command();
		return true;
	}

	/** The key for the status window closes it from inside it too, and the one for missions goes to them or closes it there. */
	function onStatusKey(event: KeyboardEvent) {
		const action = actionInWindow(event);
		if (action !== 'status' && action !== 'missions') return;
		if (event.ctrlKey || event.altKey || event.metaKey || event.repeat) return;
		event.preventDefault();
		event.stopPropagation();
		press(() => (action === 'status' ? (panel = null) : toggleStatus('missions')));
	}

	/** The map has the focus while it's open, so it takes the keys that close it. */
	function onMapKey(event: KeyboardEvent) {
		const action = actionInWindow(event);
		if (!action || !['map', 'jump', 'radio'].includes(action) || !onCommand(event)) return;
		event.stopPropagation();
	}

	/** Opens or closes the Codex from anywhere in the game. F1 does it in place of the browser's own help. */
	function onCodexKey(event: KeyboardEvent) {
		if (event.defaultPrevented) return;
		if ((event.target === canvas ? actionFor(event) : actionInWindow(event)) !== 'codex') return;
		if (event.ctrlKey || event.altKey || event.metaKey) return;
		event.preventDefault();
		if (event.repeat || eventShown || mapHeld || (!menuOpen && (intro || deathReport))) return;
		if (panel === 'codex') press(() => (panel = null));
		else if (started) press(() => openCodex());
		else void titleLink('codex').action(event);
	}

	/** Clicking a button that then goes away, such as Set course here, leaves nothing in the map with the focus. */
	function onWindowKey(event: KeyboardEvent) {
		const { target } = event;
		const inGame = target === document.body || (target instanceof Node && view.contains(target));
		const typing = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
		if (mapOpen && !panel && !eventShown && inGame && !typing && !event.defaultPrevented)
			onMapKey(event);
		if (inGame) onCodexKey(event);
		onEscape(event);
	}

	function onKey(event: KeyboardEvent, down: boolean) {
		const place = event.code || event.key;
		if (!down) return letGo(event, place);
		const action = actionFor(event);
		const slot = action ? SLOT_ACTIONS.indexOf(action) : -1;
		if (action && slot >= 0) {
			if (event.ctrlKey || event.altKey || event.metaKey) return;
			event.preventDefault();
			if (event.repeat) return;
			heldFor.set(place, action);
			pressSlot(slot, true);
			return;
		}
		if (onCommand(event) || !action || !isFlightAction(action)) return;
		event.preventDefault();
		heldFor.set(place, action);
		if (action !== 'fire') takeOver();
		if (action === 'fire' && !event.repeat) gearPressed = true;
		keys[action] = true;
	}

	function letGo(event: KeyboardEvent, place: string) {
		const action = heldFor.get(place);
		if (!action) return;
		heldFor.delete(place);
		event.preventDefault();
		if (isFlightAction(action)) keys[action] = false;
		else pressSlot(SLOT_ACTIONS.indexOf(action), false);
	}

	/** What A does in flight: whatever can be done with the target, or else landing. */
	function useTarget() {
		if (fishing.busy) return reelIn();
		const id = targetShip;
		const boards = !!id && (!!combat.downOf(id) || !!towFor(id) || mayPull(id));
		if (!targetHulk && !boards) return askOrLand();
		stopOnward();
		boardOrPull();
	}

	const padActions: Record<PadAction, () => void> = {
		use: useTarget,
		hail: () => (answerAt ? answerHail() : hailTarget()),
		next: selectNext,
		list: openTargets,
		radial: () => openRadial(true),
		map: toggleMap,
		jump: startJump,
		ping: sendPing,
		hostile: targetHostile,
		menu: openMenu
	};
	const PAD_KEEPS_COURSE: PadAction[] = ['map', 'jump', 'use', 'hostile', 'menu'];
	let radialMenu = $state.raw<RadialMenu>();
	const padFocus = new PadFocus(() => {
		if (discord.modalOpen) return document.body;
		// The instruments around a hail are left alone, as the ship is still being flown.
		const talking = padMode() === 'talk' && view.querySelector<HTMLElement>('.game-window-layer');
		return talking || view;
	});

	/** These stay open beside the ship while it's flown. */
	const isBeside = () => !panel || ['sandbox', 'system', 'ship'].includes(panel);

	function padMode(): PadMode {
		if (loadHidden || blackout || mapHeld) return 'off';
		if (discord.modalOpen || menuOpen || eventShown || deathReport) return 'menu';
		if (radial) return 'radial';
		if (port || mapOpen || targetsOpen || spaceMenu) return 'menu';
		if (panel === 'merchant' || (panel === 'hail' && !hail?.boarded)) return 'talk';
		return isBeside() ? 'fly' : 'menu';
	}

	function padBack() {
		if (spaceMenu) return closeSpaceMenu();
		if (targetsOpen) return closeTargets();
		const atPort = port && portView === 'port' && !panel && !mapOpen;
		if (!menuOpen && !eventShown && !discord.modalOpen && (atPort || deathReport)) return;
		goBack();
	}

	const padDriver = new PadDriver({
		mode: padMode,
		sticks: () => pad.sticks,
		bindings: () => controls.pad,
		front: () => [panel, portView, menuOpen, mapOpen, eventShown?.id, !!spaceMenu].join(),
		keys,
		steer: (to, go) => ([stick, stickGoes] = [to, go]),
		likeKeys: () => !!chaseFrame || !options.current.directional,
		slot: pressSlot,
		act(action) {
			if (!PAD_KEEPS_COURSE.includes(action)) stopOnward();
			padActions[action]();
		},
		zoom: (amount) => turnWheel(new WheelEvent('wheel', { deltaY: -amount * PAD_ZOOM })),
		radial: () => radialMenu,
		menu: {
			move: (direction) => padFocus.move(direction),
			choose: () => padFocus.choose(),
			more: () => padFocus.more(),
			back: padBack,
			tab: (step) => padFocus.tab(step),
			scroll: (...how) => padFocus.scroll(...how),
			settle: (now) => pad.active && padFocus.settle(now),
			map: () =>
				(mapOpen || (!menuOpen && !eventShown && !deathReport && isBeside())) && toggleMap(),
			menu: () => (menuOpen ? goBack() : openMenu())
		}
	});

	onMount(() => watchPad((state, now) => padDriver.step(state, now)));

	function hold(key: keyof typeof keys) {
		return (node: HTMLElement) => {
			const on = (e: PointerEvent) => {
				e.preventDefault();
				keys[key] = true;
			};
			const off = () => (keys[key] = false);
			node.addEventListener('pointerdown', on);
			node.addEventListener('pointerup', off);
			node.addEventListener('pointerleave', off);
			node.addEventListener('pointercancel', off);
			return () => {
				node.removeEventListener('pointerdown', on);
				node.removeEventListener('pointerup', off);
				node.removeEventListener('pointerleave', off);
				node.removeEventListener('pointercancel', off);
			};
		};
	}

	function step(dt: number) {
		moveShuttle();
		watchCourse();
		stepFishing(dt);
		if (shuttle && !shuttle.up) releaseKeys();
		const shrink = dt / LANDING_SECONDS;
		const away = port && !sendsShuttle(SHIPS[shipClass]);
		shipScale = Math.max(0, Math.min(1, shipScale + (away ? -shrink : shrink)));
		if (port) {
			const { vx, vy } = motionOf(port);
			// A ship that sent its shuttle down waits where it is, keeping up with the port.
			if (!away) {
				me.x += vx * dt;
				me.y += vy * dt;
				return;
			}
			const glide = Math.min(1, dt * 8);
			// Moves along with the port, and all the way over it if it landed from beside it.
			me.x += vx * dt;
			me.y += vy * dt;
			const spot = landingSpot(port, me, landingRoom(SHIPS[shipClass], port));
			me.x += (spot.x - me.x) * glide;
			me.y += (spot.y - me.y) * glide;
			return;
		}
		checkGate();
		sunshine = sunshineAt(system.objects, me.x, me.y);
		const { health, breach } = condition;
		const kind = condition.burning.left > 0 ? 'Fire' : 'Acid';
		condition.crew = {
			shields: bonus('shields'),
			hull: bonus('hull'),
			armor: bonus('armor'),
			cooling: bonus('cooling'),
			fuel: bonus('fuel'),
			afterburner: bonus('afterburner')
		};
		const lost = isDissonant(dissonantId());
		const resilient = isResilient(ownShip.shipClass);
		const drain = death ? 0 : drainIn(dissonantId(), resilient);
		const { shield } = condition;
		condition.step(dt, ownShip, sunshine, {
			drain,
			gathers: lost
				? JUMP_FUEL / (resilient ? DISSONANT.resilient : DISSONANT).fuelSeconds
				: 0,
			led: combat.captains.some(
				({ id, x, y }) => id !== myId && Math.hypot(x - me.x, y - me.y) < FLAGSHIP.reach
			)
		});
		hardened.step(dt, isCommander(ownShip.shipClass) && !condition.derelict && !inHyperspace);
		const hurt = health - condition.health;
		if (drain) damageLog.accident('Cause unknown', shield - condition.shield, 0);
		if (!death) damageLog.lingering(kind, hurt + condition.breach - breach);
		const most = toughnessOf(ownShip);
		if (condition.health >= most.health && condition.shield >= most.shield) damageLog.clear();
		if (jump && condition.derelict && jump.cancel()) jump = null;
		if (!jump) stepHazards(dt);
		malfunction(dt);
		if (fade.step(dt)) combat.forget();
		stepCloak(dt);
		stepAbilities(dt);
		watchFollowJump();
		watchOnward();
		if (jump) {
			followJump(dt);
			return;
		}
		checkCargo();
		if (!condition.derelict) showSights(dt);
		checkOwnShip(time.now(), dt);
		if (condition.derelict) {
			// Nobody can fly it: it slows to a stop and turns over.
			autopilot = follow = null;
			boosting = false;
			Object.assign(me, { thrust: false, boost: false, retro: false });
			if (death?.pod && death?.gone) {
				const { x, y, vx, vy } = death.pod;
				Object.assign(me, { x, y, vx, vy });
				return;
			}
			me.angle += tumble * dt;
			coast(me, dt);
			if (!death?.gone) hitRocks();
			keepInSystem(me, systemRadius(system));
			return;
		}
		const alongside = boardedShip();
		if (alongside) {
			autopilot = follow = null;
			boosting = false;
			Object.assign(me, { thrust: false, boost: false, retro: false });
			driftWith(me, alongside, berth, dt);
			return;
		}
		stepBoost(dt);
		const parts = partEffects(condition.parts);
		const turn = parts.turn * heatEffects(condition.heat).turn;
		const drive = parts.drive * ailing(condition).drive;
		const whole = ownStats();
		const towed = hulks.towedBy(myId);
		const behind = towed
			? hulkMass(towed.info)
			: hauled && SHIPS[hauled.shipClass].specs.mass;
		const load = behind ? burdenOf(condition.mass, behind) : undefined;
		const flown = {
			...whole,
			maxSpeed: whole.maxSpeed * drive * (load?.maxSpeed ?? 1) * (gearOn ? GEAR_PACE : 1),
			acceleration: whole.acceleration * drive * (load?.acceleration ?? 1),
			turnRate: whole.turnRate * turn * (load?.turnRate ?? 1)
		};
		const { maxSpeed, acceleration, turnRate } = flown;
		const byHand = steering();
		const leadTo = byHand ? null : heldPlace();
		if (byHand || leadTo) autopilot = null;
		if (byHand || leadTo || boosting) takeOver();
		if (stick || keys.left || keys.right || keys.reverse || leadTo || autopilot || follow)
			commandGrid.facing = null;
		me.angle += commandGrid.turn(me.angle, turnRate * dt);
		if (keys.left) me.angle -= turnRate * dt;
		if (keys.right) me.angle += turnRate * dt;
		let going = false;
		if (stick && (chaseFrame || !options.current.directional)) me.angle += stick.x * turnRate * dt;
		else if (stick) {
			const turn = shortestTurn(me.angle, Math.atan2(stick.x, -stick.y));
			me.angle += Math.sign(turn) * Math.min(Math.abs(turn), turnRate * dt);
			going = stickGoes && Math.abs(turn) < STICK_GO_WITHIN;
		}
		const { retroThrusters: hasRetros, inertiaDampeners, inertialess } = effectsOf(ownShip);
		const straight = hasRetros || inertialess;
		const quirks = { brakes: straight, dampeners: inertiaDampeners, inertialess };
		stepPerils(dt, { acceleration, maxSpeed, turnRate, ...quirks });
		const backsUp = (!!chaseFrame && !hasRetros) || (!!kit && !straight);
		const reverseThrust = backsUp && keys.reverse && !keys.thrust && !boosting;
		const slowing =
			!backsUp && straight && keys.reverse && !keys.thrust && brake(me, acceleration, dt);
		me.retro = hasRetros && slowing;
		const turning = !!stick || keys.left || keys.right;
		if (!backsUp && keys.reverse && !straight && !turning && Math.hypot(me.vx, me.vy) > 1) {
			const retro = Math.atan2(-me.vx, me.vy);
			const turn = shortestTurn(me.angle, retro);
			me.angle += Math.sign(turn) * Math.min(Math.abs(turn), turnRate * dt);
		}
		const led = !!leadTo && lead(me, flown, leadTo, dt, inertialess);
		me.thrust = keys.thrust || going || led || boosting || abilities.rocketing;
		me.boost = boosting || abilities.rocketing;
		stepFollow(dt, flown);
		if (jump) return;
		if (autopilot) {
			const { object, land: landing } = autopilot;
			const arrived = autopilot.steer(
				me,
				flown,
				dt,
				(...path) => scene.asteroids.inTheWay(...path),
				straight
			);
			me.retro &&= hasRetros;
			const near = landing && object && approach(object, me, reachFor(object)) === 'ready';
			const waiting = near && isOccluded(object, system.objects);
			if (waiting && holding !== autopilot) {
				holding = autopilot;
				reply(OCCLUDED);
			}
			if (near && !waiting) {
				aimAt(object);
				land();
				return;
			}
			if (arrived && !waiting) autopilot = null;
		}
		if (inertialess && !autopilot && !follow && !reverseThrust)
			alignMomentum(me, { acceleration, turnRate }, dt);
		const coasting = !autopilot && !follow && !leadTo && !me.thrust && !slowing && !reverseThrust;
		if (coasting && inertiaDampeners) {
			brake(me, acceleration * INERTIA_DAMPENING, dt);
		}
		if (!autopilot && !follow && !shuttle && !fishing.busy)
			pullShip(me, system.objects, system.gravity ?? 0, acceleration, dt);
		if (!autopilot && !follow && !shuttle && !fishing.busy && gasField) {
			const wind = nebulaWeather.pushOn(me);
			me.vx += wind.x * acceleration * dt;
			me.vy += wind.y * acceleration * dt;
		}
		if (coasting) {
			const kept = dissonance.drag(dt);
			me.vx *= kept;
			me.vy *= kept;
			if (commandGrid.open) brake(me, acceleration, dt);
		}
		const push = abilities.rocketing
			? ROCKET
			: me.boost
				? { ...AFTERBURNER, ...(kit && { acceleration: KIT_BOOST }) }
				: { acceleration: 1, speed: 1 };
		const before = chaseFrame && { x: me.x, y: me.y };
		fly(me, acceleration * push.acceleration, maxSpeed * push.speed, dt, reverseThrust);
		const speed = Math.hypot(me.vx, me.vy);
		if (!me.boost && speed > maxSpeed) {
			const kept = Math.max(maxSpeed, speed - AFTERBURNER.slowing * dt) / speed;
			me.vx *= kept;
			me.vy *= kept;
		}
		hitRocks();
		if (before)
			stopAtPlanet(me, before, system.objects, (body) =>
				body.landable
					? Math.min(lengthOf(me) / 2, LANDING_REACH + reachFor(body) - 1)
					: lengthOf(me) / 2
			);
		keepInSystem(me, systemRadius(system));
	}

	/** Where the autopilot is headed, if that's just a spot in space. */
	function drawDestination(
		ctx: CanvasRenderingContext2D,
		onScreen: (place: { x: number; y: number }) => [number, number],
		now: number
	) {
		const spot = autopilot?.spot;
		if (!spot) return;
		const pulse = isCalm() ? 0 : (now / 1200) % 1;
		const [x, y] = onScreen(spot);
		ctx.save();
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.arc(x, y, 4, 0, Math.PI * 2);
		ctx.stroke();
		ctx.globalAlpha = 1 - pulse;
		ctx.beginPath();
		ctx.arc(x, y, 8 + pulse * 10, 0, Math.PI * 2);
		ctx.stroke();
		ctx.restore();
	}

	/** The path of the object being edited. The middle of the system is at (`cx`, `cy`). */
	function drawOrbit(ctx: CanvasRenderingContext2D, orbit: ObjectOrbit, cx: number, cy: number) {
		const parent = system.objects.find(({ id }) => id === orbit.parent);
		const { x, y } = parent ?? { x: 0, y: 0 };
		const { tilt, angle } = orbit;
		const distance = orbitDistance(orbit, parent);
		ctx.save();
		ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
		ctx.setLineDash([6, 8]);
		ctx.beginPath();
		ctx.ellipse(cx + x, cy + y, distance, distance * Math.cos(tilt), angle, 0, Math.PI * 2);
		ctx.stroke();
		ctx.restore();
	}

	/**
	 * How big the instruments are, as the player picked it, as far as there is room. A bar for damaged
	 * systems always counts, so that taking a hit doesn't resize the column.
	 */
	function hudLayout(w: number, h: number, bars: HudBar[], meters: HudMeter[]): HudLayout {
		const wanted = Math.min(options.current.hudSize * HUD_NORMAL, w / HUD_ROOM);
		const count = bars.filter(({ label }) => label !== 'Systems').length + 1;
		const rows = { bars: count, meters: meters.length };
		return layoutHud(wanted, h - (boxed ? 0 : barHeight), radarSize(w), rows, {
			gap: HUD_GAP,
			seam: HUD_SEAM,
			own: w >= 640,
			facts: w >= 640
		});
	}

	const pingWait = () => pingOf(ownShip).rest * (1 - bonus('pings'));
	const pingReady = () => 1 - pingRest / pingWait();

	/** The line for fuel in the course's box. */
	function fuelMeter(palette: HudPalette): HudMeter {
		const jumps = condition.fuel / JUMP_FUEL;
		const most = fuelCapacityOf(ownShip) / JUMP_FUEL;
		return {
			label: 'Fuel',
			share: most ? jumps / most : 0,
			blocks: Math.ceil(most),
			color: boosting ? palette.afterburner : palette.fuel,
			note: `${Math.floor(jumps)} ${Math.floor(jumps) === 1 ? 'jump' : 'jumps'}`,
			alarm: jumps < 1
		};
	}

	/** What the own ship's box shows under its name. */
	function hudMeters(palette: HudPalette): HudMeter[] {
		const hot = heatShare(condition.heat);
		const { capacity, charge } = magazine;
		return [
			...(capacity
				? [
						{
							label: 'Power',
							share: charge,
							color: palette.power,
							note: `${Math.round(charge * 100)}%`,
							alarm: charge < 0.25
						}
					]
				: []),
			{
				label: 'Heat',
				share: hot,
				color: palette.heat,
				note: `${Math.round(hot * 100)}%`,
				alarm: condition.heat.over || hot > 0.85
			},
			{
				label: 'Hold',
				share: holdSpace.most ? holdSpace.used / holdSpace.most : 0,
				color: palette.highlight,
				note: holdNote(),
				alarm: holdSpace.used > holdSpace.most
			}
		];
	}

	/** The part of the own ship that's the most damaged, and how well it works. */
	function worstPart(): { name: string; working: number } {
		const worst = SHIP_PARTS.reduce((a, b) => (condition.parts[b] < condition.parts[a] ? b : a));
		return { name: PART_NAMES[worst], working: condition.parts[worst] };
	}

	/** What the bars under the radar show where the own ship's box doesn't fit. */
	function hudBars(palette: HudPalette): HudBar[] {
		const { shield, health } = toughnessOf(ownShip);
		const bars: HudBar[] = [
			{
				label: onEnergy() ? 'Energy' : 'Shield',
				value: condition.shield,
				most: shield,
				color: palette.shield,
				warns: 'empty'
			},
			{
				label: 'Hull',
				value: condition.health,
				most: health,
				color: palette.hull,
				warns: 'empty',
				note: ownDown()
			},
			{
				label: 'Fuel',
				value: condition.fuel,
				most: fuelCapacityOf(ownShip),
				color: boosting ? palette.afterburner : palette.fuel,
				note: `${Math.floor(condition.fuel / JUMP_FUEL)} jumps`
			}
		];
		const { name, working } = worstPart();
		if (working < 0.995 && !condition.derelict)
			bars.splice(2, 0, {
				label: 'Systems',
				value: working,
				most: 1,
				color: palette.hull,
				warns: 'empty',
				note: `${name} ${Math.round(working * 100)}%`
			});
		if (magazine.capacity)
			bars.push({
				label: 'Power',
				value: magazine.charge,
				most: 1,
				color: palette.power,
				warns: 'empty',
				note: magazine.charge ? `${Math.round(magazine.charge * 100)}%` : 'Stalled'
			});
		const hot = heatShare(condition.heat);
		bars.push({
			label: 'Heat',
			value: hot,
			most: 1,
			color: palette.heat,
			warns: 'full',
			note: condition.heat.over ? 'Overheated' : `${Math.round(hot * 100)}%`
		});
		bars.push({
			label: 'Hold',
			value: holdSpace.used,
			most: holdSpace.most,
			color: holdSpace.used > holdSpace.most ? palette.low : palette.highlight,
			note: holdNote()
		});
		return bars;
	}

	/** The system's name and everything under the radar. Returns where its left edge and its bottom are, and each box. */
	function drawHud(
		ctx: CanvasRenderingContext2D,
		palette: HudPalette,
		w: number,
		now: number,
		bars: HudBar[],
		meters: HudMeter[],
		{ picture, ownPicture, own, facts }: HudLayout,
		/** Keeps the column's place without drawing it. */
		hidden: boolean
	): { left: number; bottom: number; boxes: HudBox[] } {
		const size = radarSize(w);
		const width = w < 640 ? size : HUD_WIDTH;
		const place = { x: w - width - HUD_GAP, y: HUD_GAP, width };
		const boxes: HudBox[] = [];
		if (hidden) return { left: place.x, bottom: HUD_GAP, boxes };
		const add = (part: HudPart, height: number) => {
			boxes.push({ part, ...place, height });
			place.y += height + HUD_SEAM;
		};
		const sector = sectorOf(system.id);
		if (!inHyperspace)
			drawSystemName(
				ctx,
				system.name,
				place,
				palette,
				sector ? { name: sector.name, color: sectorColor(sector) } : undefined
			);
		add('system', HUD_NAME_HEIGHT);
		const corners: HudBox[] = inHyperspace
			? []
			: [
					{
						part: 'range',
						...drawRange(ctx, options.current.radarRange, place, size, palette)
					},
					{ part: 'ping', ...drawPing(ctx, pingReady(), place, size, palette) }
				];
		add('radar', size);
		boxes.push(...corners);
		const seconds = isCalm() ? 0 : now / 1000;
		if (own) add('own', drawOwnShip(ctx, describeOwnShip(meters), place, palette, ownPicture));
		else add('bars', drawBars(ctx, bars, place, palette));
		const fuel = own ? fuelMeter(palette) : null;
		add('course', drawCourse(ctx, describeCourse(), fuel, place, palette));
		const aimed = describeTarget();
		if (aimed || w >= 640)
			add('target', drawTarget(ctx, aimed, place, palette, seconds, picture, facts));
		const { status: heard, track, elapsed, duration } = music;
		const status = drawStatus(
			ctx,
			{
				name: account?.name ?? 'Guest',
				credits: counter,
				pilots: inHyperspace ? null : pilotCount,
				radio: { status: heard, title: track.title, elapsed, duration },
				fps,
				latency
			},
			place,
			palette
		);
		boxes.push(...status.boxes);
		place.y += status.height + HUD_GAP;
		return { left: place.x, bottom: place.y, boxes };
	}

	function kindOf(object: SystemObject): string {
		if (object.kind === 'phenomenon') return PHENOMENA[object.phenomenon].name;
		const relic = relicOf(object);
		if (relic) return relic.kind;
		if (object.kind === 'station') return object.gateway ? 'Gateway' : 'Station';
		return object.surface.type === 'star' ? 'Star' : 'Planet';
	}

	function describeCourse(): HudCourse | null {
		const end = route.at(-1);
		if (!course || !end) return null;
		const away = distanceToJumpRange(system, me, jumpDistanceOf(ownShip), heavyAround());
		const waiting = !jump && !port && !away;
		const garbling = garblingNow();
		return {
			garbling,
			mood: waiting ? (condition.canJump && !garbling ? 'ready' : 'stuck') : undefined,
			destination: end.name,
			jumps: legs.length,
			next: end === course ? null : course.name,
			status: jump
				? 'Jumping'
				: port
					? 'Landed'
					: away
						? `${distanceText(away)} to jump range`
						: garbling
							? 'No lock on destination'
							: condition.canJump
								? padWords('Ready to jump (J)')
								: 'Not enough fuel'
		};
	}

	function describeOwnShip(meters: HudMeter[]): HudOwnShip {
		const { shield, health } = toughnessOf(ownShip);
		const shipClass = SHIPS[ownShip.shipClass];
		const down = ownDown();
		const trouble = down || port ? null : troubleNow();
		const { name, working } = worstPart();
		const worn =
			!down && !port && !trouble && working < PART_WORN
				? `${name} ${Math.round(working * 100)}%`
				: null;
		return {
			name: shipNameOf(ownShip),
			detail:
				down ??
				(port
					? 'Landed'
					: (trouble ?? worn ?? (ownShip.name ? shipClass.name : sizeClassOf(shipClass).name))),
			trouble: trouble || (worn && working < PART_FAILING) ? 'bad' : worn ? 'warning' : undefined,
			meters,
			left: { shield: condition.shield, hull: condition.health },
			parts: condition.parts,
			strain: condition.strain,
			onEnergy: onEnergy(),
			flipped: options.current.shipFlipped,
			speed: port ? 0 : Math.hypot(me.vx, me.vy),
			shape: wires.shape(ownShip.shipClass, ships.lookOf(myId, ownShip.shipClass)),
			condition: {
				shield: shield ? condition.shield / shield : 0,
				hull: health ? condition.health / health : 0
			},
			disabled: down
		};
	}

	/** How a ship's strength compares with the pilot's own, and how fast it's going. */
	function shipFacts({ shipClass, vx, vy }: ShipState): HudFact[] {
		const odds = strengthOf(shipClass) / strengthOf(ownShip.shipClass);
		const [, value, mood] = STRENGTHS.find(([most]) => odds < most)!;
		return [
			{ label: 'Threat', value, mood },
			{ label: 'Speed', value: speedText(Math.hypot(vx, vy)) }
		];
	}

	/** Whether a port lets the pilot land, and what else it sells. */
	function portFacts(place: SystemObject): HudFact[] {
		if (!place.landable || place.gateway) return [];
		if (isDesolate(place)) return [{ label: 'Port', value: 'None, desolate' }];
		const shops = [place.shipyard && 'Ships', place.outfitter && 'Outfits'].filter(Boolean);
		return [
			landingBlock(place)
				? { label: 'Port', value: 'Closed to you', mood: 'bad' }
				: { label: 'Port', value: isClear(place) ? 'Clear to land' : 'Open' },
			...(sellsFuel(place) ? [] : [{ label: 'Fuel', value: 'None', mood: 'bad' as const }]),
			...(shops.length ? [{ label: 'Sells', value: shops.join(', ') }] : [])
		];
	}

	function describeTarget(): HudTarget | null {
		const down = targetShip ? combat.downOf(targetShip) : null;
		const ship = shown.find(([id]) => id === targetShip)?.[1];
		const jams =
			targetShip && ship && traders.has(targetShip) && effectsOf(ownShip).scanFaction
				? jammingText(npcJamming(targetShip, ship.shipClass, factions.get(targetShip)))
				: '';
		const scanner =
			targetShip && ship && traders.has(targetShip) && effectsOf(ownShip).scanFaction
				? npcScanner(targetShip, ship.shipClass, factions.get(targetShip))
				: null;
		if (targetShip && ship) {
			const faction = factions.get(targetShip);
			const shipName = shipNames.get(targetShip);
			const behavior = sandbox && traders.get(targetShip)?.behaviorClass;
			if (mist.hides(targetShip))
				return {
					name: nameOf(targetShip),
					known: knownAs(targetShip),
					owner: '',
					detail: 'Lost in the gas',
					distance: null,
					wire: null
				};
			const kind = behavior
				? BEHAVIOR_CLASSES[behavior].name
				: sizeClassOf(SHIPS[ship.shipClass]).name;
			return {
				name: shipName ?? nameOf(targetShip),
				known: knownAs(targetShip),
				owner: shipName
					? `${traders.has(targetShip) ? 'Pilot' : 'Player'}: ${nameOf(targetShip)}`
					: faction
						? FACTIONS[faction].name
						: traders.has(targetShip)
							? 'Independent'
							: 'Player',
				detail:
					down || combat.isHostile(targetShip)
						? SHIPS[ship.shipClass].name
						: `${SHIPS[ship.shipClass].name} · ${kind}`,
				scans: [
					effectsOf(ownShip).scanCargo && traders.has(targetShip) && !combat.wingmateOf(targetShip)
						? cargoLine(bootyOf(targetShip, ship.shipClass, factions.get(targetShip)).cargo)
						: '',
					searchText(targetShip, ship),
					sightText(targetShip, ship),
					pulling === targetShip ? 'In your tractor beam' : '',
					heldBy === targetShip ? 'Has you in its tractor beam' : '',
					jams,
					scanner ? `Has a ${OUTFITS[scanner].name.toLowerCase()}` : ''
				].filter(Boolean),
				distance: Math.hypot(ship.x - me.x, ship.y - me.y),
				wire: null,
				shape: wires.shape(ship.shipClass, ships.lookOf(targetShip, ship.shipClass)),
				strain: combat.strainOf(targetShip),
				side: onShip(ship.angle, 1, me.x - ship.x, me.y - ship.y),
				facts: shipFacts(ship),
				condition:
					combat.conditionOf(targetShip) ??
					(traders.has(targetShip)
						? { shield: SHIPS[ship.shipClass].specs.shield ? 1 : 0, hull: 1 }
						: null),
				hostile: combat.isHostile(targetShip),
				disabled: down ? DOWN_LABELS[down] : undefined
			};
		}
		const wreck = hulks.withId(targetHulk);
		if (wreck) {
			const { info, ship } = wreck;
			return {
				name: hulkTitle(wreck),
				owner: info.old ? 'Been here a while' : 'Adrift',
				detail: hulkDetail(wreck),
				scans: [
					towsHulk(wreck.id) ? 'On your tow line' : info.tow ? 'On someone else’s tow line' : '',
					canTow(condition.mass, info) ? '' : 'Too heavy to tow'
				].filter(Boolean),
				distance: Math.hypot(ship.x - me.x, ship.y - me.y),
				wire: null,
				shape: wires.shape(ship.shipClass, ships.lookOf(wreck.id, ship.shipClass)),
				disabled: 'Wreck'
			};
		}
		if (targetCrate) {
			const { tons } = targetCrate;
			const room = roomForCrate(targetCrate);
			return {
				name: crateName(targetCrate),
				owner: 'Adrift',
				detail: `${crateDetail(targetCrate)}${tons > room ? ' · No room for it' : ''}`,
				distance: Math.hypot(targetCrate.x - me.x, targetCrate.y - me.y),
				wire: CRATE_WIRE
			};
		}
		if (!target) return null;
		const star = starColor(target);
		if (star) {
			const scoops = effectsOf(ownShip).fuelRegen > 0;
			return {
				name: target.name,
				owner: starKind(target)!,
				detail: scoops ? `Scoop at ${scoopRate(sunshine).toFixed(1)}×` : richnessText(target),
				distance: distanceTo(target, me),
				wire: wires.object(target),
				tone: toHex(star)
			};
		}
		const runBy = target.landable && !target.gateway ? portFaction(target, system) : null;
		return {
			name: target.name,
			owner: runBy ? FACTIONS[runBy].name : '',
			detail:
				holdings.surveys.includes(target.id) && canSurvey(target)
					? surveyText(target)
					: kindOf(target),
			distance: distanceTo(target, me),
			wire: wires.object(target),
			facts: portFacts(target)
		};
	}

	function showRadar(ctx: CanvasRenderingContext2D, palette: HudPalette, w: number, dt: number) {
		const { vx, vy } = eye();
		const wanted = radarReachAt(options.current.radarRange, Math.hypot(vx, vy));
		radarReach += (wanted - radarReach) * (1 - Math.exp(-dt * RADAR_EASE));
		const size = radarSize(w);
		drawRadar(
			ctx,
			w - size / 2 - HUD_GAP,
			HUD_GAP + HUD_NAME_HEIGHT + HUD_SEAM + size / 2,
			size,
			palette,
			radarView()
		);
	}

	/** What sensors tell about a ship beyond its place. */
	function sensed(id: string, ship: ShipState) {
		const faction = factions.get(id);
		const standing = (faction && holdings.standing[faction]) || 0;
		return {
			friend:
				combat.isEscort(id) || !!combat.wingmateOf(id) || standing >= SENSOR_STRENGTHS.friends,
			ghost: npcCloaks.unseen(id, false),
			hot: senses('heat') && (ship.thrust || ship.boost || firedLately(id)),
			condition: senses('hulls') ? combat.conditionOf(id) : null
		};
	}

	/** A ship's name on the local map. The Null's false contacts have none, so there the names of others would give those away. */
	function nameOnMap(id: string, ship: ShipState): string | undefined {
		const matters = id === targetShip || !traders.has(id) || isMissionShip(id);
		const hides = dissonance.sector === 'null' && !isSettled(dissonantId());
		if (!matters && (hides || !canTarget(ship))) return undefined;
		if (!senses('cargo') || !traders.has(id)) return nameOf(id);
		const { cargo } = bootyOf(id, ship.shipClass, factions.get(id));
		return `${nameOf(id)} · ${cargoLine(cargo).toLowerCase()}`;
	}

	/** What the ship's radar and scanners pick up, for the radar and the local map, which has names too. */
	function radarView(named = false): LocalMapView {
		const scanned = !malfunctions.down('scanners');
		const blockers =
			course || senses('gravity')
				? jumpBlockers(system, jumpDistanceOf(ownShip), heavyAround())
				: [];
		const cloaksShow = senses('cloak');
		const hidden = (id: string) =>
			npcCloaks.unseen(id, cloaksShow || pingShown.has(id)) ||
			outOfTouch.shown(id) < 0.4 ||
			mist.hides(id);
		return {
			jammed: malfunctions.down('radar'),
			calm: isCalm(),
			systemRadius: systemRadius(system),
			objects: noticed(),
			target,
			jobPorts,
			me: eye(),
			reach: radarReach * arrayPower(),
			far: commander?.seesAll ? Infinity : RADAR_REACH * arrayPower(),
			trail: senses('wakes') ? SENSOR_STRENGTHS.wakes : undefined,
			ahead: senses('vectors') ? SENSOR_STRENGTHS.vectors : undefined,
			missiles: senses('missiles') ? combat.threats() : [],
			fields: blockers,
			interference:
				Math.max(
					Math.max(
						interferenceIn(system, Date.now(), gasField?.inside(me.x, me.y)),
						malfunctions.distortion,
						simulatedStatic ? SENSOR_STRENGTHS.static : 0
					) *
						(1 - staticCleared()),
					dissonance.snow * eased().snow
				),
			distortion: malfunctions.distortion,
			ships: [
				...shown
					.filter(([id]) => !hidden(id))
					.map(([id, ship]) => ({
						key: canTarget(ship) ? id : undefined,
						ship,
						trader: traders.has(id),
						known: knownAs(id),
						faction: factions.get(id),
						targeted: id === targetShip,
						hostile: combat.isHostile(id),
						disabled: !!combat.downOf(id),
						job: isMissionShip(id),
						name: named ? nameOnMap(id, ship) : undefined,
						...sensed(id, ship)
					})),
				...falseContacts()
			],
			ping: pings.waves.find(({ from }) => from === myId),
			whale: whaleNow && {
				...whaleNow,
				shown: Math.max(0, 1 - Math.abs(whaleNow.depth) * 1.6)
			},
			lodes: simulated.ore ? oreAround() : simulated.ore === false ? [] : lodes,
			crates: crates.crates.map((crate) => ({
				x: crate.x,
				y: crate.y,
				key: crate,
				name: named ? crateName(crate) : undefined
			})),
			crate: targetCrate,
			wrecks: (senses('salvage') && !inHyperspace ? hulks.all : []).map((hulk) => ({
				x: hulk.ship.x,
				y: hulk.ship.y,
				key: `hulk:${hulk.id}`,
				name: named ? hulkTitle(hulk) : undefined
			})),
			wreck: hulks.withId(targetHulk)?.ship,
			beacons: beacons.all.map(({ x, y }) => ({ x, y, name: 'Message' })),
			echoes: signals.rings,
			signals: (senses('signals') ? signals.hidden : signals.found).map(({ x, y, kind }) => ({
				x,
				y,
				name: SIGNAL_KINDS[kind].name
			})),
			scanMass: scanned && senses('mass'),
			scanFaction: scanned && senses('faction'),
			scanThreats: scanned && senses('threat'),
			next: course?.name,
			garbling: garblingNow(),
			course: course && {
				bearing: bearingTo(system, course),
				blockers
			}
		};
	}

	/** Says what's in the crates that are pointed at or closest to the ship. The target has its own name. */
	function nameCrates(
		ctx: CanvasRenderingContext2D,
		onScreen: (place: { x: number; y: number }) => [number, number],
		scaleAt: (place: { x: number; y: number }) => number,
		{ highlight, letters }: HudPalette
	) {
		if (!crates.count) return;
		const under = pointer && crateAt(pointer.x, pointer.y);
		const named = new Set([under, crates.nearest(me, lengthOf(me) / 2 + 250)]);
		crates.draw(ctx, onScreen, scaleAt, highlight, letters, named, targetCrate);
	}

	let incoming: Incoming[] = [];

	/** Arrows at the edges of the view toward hostile ships, players and the target, and to the middle of the system from far out. */
	function pointOutOfView(
		ctx: CanvasRenderingContext2D,
		palette: HudPalette,
		onScreen: (place: { x: number; y: number }) => [number, number],
		view: { width: number; height: number; bottom: number },
		covers: Box[]
	) {
		const markOf = (
			place: { x: number; y: number },
			radius: number,
			targeted: boolean,
			color: string
		): EdgeMark => {
			const [x, y] = onScreen(place);
			const distance = Math.hypot(place.x - me.x, place.y - me.y);
			return {
				x,
				y,
				reach: radius * (chaseFrame?.project(place).scale ?? zoom.now),
				distance,
				targeted,
				color
			};
		};
		const places = shown
			.filter(
				([id, ship]) =>
					!unseen(id) &&
					(!traders.has(id) ||
						(commandGrid.open && canTarget(ship)) ||
						((combat.isHostile(id) || id === targetShip) && canTarget(ship)))
			)
			.map(([id, ship]) => {
				const up = nameColor(palette, knownAs(id)) ?? palette.highlight;
				const calm = combat.downOf(id) ? palette.disabled : up;
				const mood = combat.isHostile(id) ? palette.low : calm;
				const color = isMissionShip(id) ? palette.job : mood;
				return markOf(ship, lengthOf(ship) / 2, id === targetShip, color);
			});
		if (target) {
			const color = jobPorts.has(target.id) ? palette.job : palette.highlight;
			const mark = markOf(target, target.radius, true, color);
			places.push({ ...mark, distance: distanceTo(target, me) });
		} else if (targetCrate) places.push(markOf(targetCrate, 0, true, palette.highlight));
		const wreck = hulks.withId(targetHulk);
		if (wreck) places.push(markOf(wreck.ship, lengthOf(wreck.ship) / 2, true, palette.disabled));
		for (const signal of signals.found) places.push(markOf(signal, 0, false, palette.highlight));
		const targetsMiddle = target && Math.hypot(target.x, target.y) < target.radius;
		if (Math.hypot(me.x, me.y) > CENTER_ARROW_FROM && !targetsMiddle)
			places.push({ ...markOf({ x: 0, y: 0 }, 0, false, palette.ink), label: 'Center' });
		for (const one of incoming)
			if (threatens(one, me, lengthOf(me)))
				places.push({ ...markOf(one, 0, false, palette.low), label: 'Shells' });
		if (!places.length) return;
		const boxes = [...covers, events.area, radio.area].filter((box) => box !== null);
		drawEdgeMarkers(ctx, places, view, boxes, palette);
	}

	/** The lines at the bottom of the view: the target, the course, and anything that just happened. */
	function drawHints(
		ctx: CanvasRenderingContext2D,
		{ highlight, job, letters, outline }: HudPalette,
		w: number,
		h: number,
		/** Leaves out what the boxes at the side and the jump gauge already say. */
		brief: boolean
	): number {
		const lines: string[] = [];
		let wanted: string | null = null;
		let lost: string | null = null;
		if (jump) {
			const loaded = jump.returns ? 1 : spare?.system === jump.to ? spare.scene.progress : 0;
			const plotted = Math.floor(Math.min(jump.plotProgress, loaded) * 100);
			if (jump.waiting) lines.push(`Plotting the jump to ${jump.to.name} · ${plotted}%`);
			else if (jump.hint) lines.push(jump.hint);
		} else if (!port) {
			if (casting) lines.push('Pick a spot to cast the line');
			if (follow) {
				const { name, wayOut, here } = follow;
				if (wayOut) {
					const garbling = garblingOf(wayOut.to.id, system.id, Date.now(), isCalm());
					const to = garbling ? garbleText(wayOut.to.name, garbling) : wayOut.to.name;
					lines.push(`Following ${name} to ${to}`);
					if (garbling) lost = lines.at(-1)!;
				}
				else lines.push(here ? `Following ${name}` : `Waiting for ${name}`);
			}
			if (autopilot instanceof MatchSpeed)
				lines.push(`Matching speed with ${autopilot.object.name}`);
			if (target) {
				const hint = recordingOf(target)
					? `${target.name} · Hail it (Y)`
					: targetHint(asGate(target), me, system.objects, reachFor(target), mustAsk(target));
				if (jobPorts.has(target.id)) wanted = padWords(hint);
				if (!brief || wanted || !hint.endsWith(' away')) lines.push(padWords(hint));
			}
			for (const { planet, cover } of probes?.underWay() ?? [])
				lines.push(
					`Surveying ${planet.name} · ${Math.floor(cover * 100)}% of ${SURVEY.cover * 100}% covered`
				);
			const beyond = gateAhead && findSystem(gateExit?.system);
			if (beyond) {
				const done = Math.floor((spare?.scene.progress ?? 0) * 100);
				lines.push(`Opening the way to ${beyond.name} · ${done}%`);
			} else if (course && !brief) {
				const later = legs.length > 1 ? ` · ${legs.length - 1} more after that` : '';
				const garbling = garblingNow();
				if (garbling) lines.push((lost = `No lock on ${garbleText(course.name, garbling)}${later}`));
				else
					lines.push(
						jumpHint(system, course, me, jumpDistanceOf(ownShip), heavyAround()) + later
					);
			}
		}
		ctx.save();
		ctx.font = `18px ${letters}`;
		ctx.strokeStyle = outline;
		ctx.lineWidth = 4;
		ctx.lineJoin = 'round';
		lines.forEach((line, i) => {
			const y = h - floorOf() - 10 - i * 24;
			ctx.fillStyle = line === wanted ? job : highlight;
			ctx.strokeText(line, w / 2, y, w - HUD_GAP * 2);
			if (line === lost) writeApart(ctx, line, w / 2, y, 1.5, highlight, w - HUD_GAP * 2);
			else ctx.fillText(line, w / 2, y, w - HUD_GAP * 2);
		});
		ctx.restore();
		return lines.length * 24;
	}

	/** Generates the first system, connects and starts drawing. Returns what undoes all of it. */
	function load(): () => void {
		const log = new SessionLog(!sandbox && !trial);
		sessionLog = log;
		stopDrawing?.();
		stopDrawing = null;
		const made = Stage.create(canvas);
		if (!made) {
			trouble = "This game needs WebGL 2, which this browser has turned off or doesn't have.";
			refuseStart(trouble);
			return () => log.close();
		}
		stage = made;
		fetchScreens();
		probes = new Probes(made);
		pingRings = new PingRings(made);
		gravityGrid = new GravityGrid(made);
		edgeGrid = new EdgeGrid(made);
		whales = new WhaleRenderer(made);
		anomalies = new AnomalyRenderer(made);
		perilLooks = new PerilLooks(made);
		enterDissonance(false);
		gasClouds = new GasCloudRenderer(made);
		gasClouds.start().catch((err) => console.error('[orbital-velocity] gas clouds failed:', err));
		enterClouds();
		const onLost = () => {
			log.add('The graphics card stopped drawing');
			trouble = 'The graphics card stopped drawing. Reload the page to go on.';
			refuseStart(trouble);
		};
		canvas.addEventListener('webglcontextlost', onLost);
		const marks = overlay.getContext('2d')!;
		const targetFlare = new TargetFlare();
		const palette = readHudPalette(canvas);

		if (!trial && !sandbox)
			try {
				const known: unknown = JSON.parse(localStorage.getItem(EXPLORED_KEY) ?? '[]');
				if (Array.isArray(known)) for (const id of known) if (findSystem(id)) explore(id);
				const drawn: unknown = JSON.parse(localStorage.getItem(CHARTED_KEY) ?? '[]');
				if (Array.isArray(drawn)) charted = drawn.filter((id) => findSystem(id) && !isDissonant(id));
				seenPrices = loadPrices();
			} catch {
				// Starts again from the first system.
			}
		chart();

		// Nothing is moving behind the title screen, so only the page transition has to be waited for.
		const settled = afterPaint();
		scene = new SystemScene(stage, system, sceneWidth(), () => settled.then(nextFrame));
		const hyperspace = new HyperspaceRenderer(stage);
		hyperspace.start().catch((err) => console.error('[orbital-velocity] hyperspace failed:', err));
		pingRings.start().catch((err) => console.error('[orbital-velocity] pings failed:', err));
		gravityGrid
			.start()
			.catch((err) => console.error('[orbital-velocity] gravity grid failed:', err));
		edgeGrid.start().catch((err) => console.error('[orbital-velocity] edge grid failed:', err));
		ships = new ShipRenderer(stage, SHIPS);
		const showing = new ShowroomScene(stage);
		ships.shadows = true;
		ships.lazy = true;
		ships.start([ownShip.shipClass]).catch((err) => {
			console.error('[orbital-velocity] ships failed:', err);
			trouble = "The ships couldn't be drawn. Reload the page to try again.";
			refuseStart(trouble);
		});

		wrecks = new Wrecks(ships);
		hulks = new Hulks(ships);
		effects = new Effects(stage);
		effects.start().catch((err) => console.error('[orbital-velocity] effects failed:', err));
		Promise.all([stage.blasts.start(), stage.shotModels.start()]).catch((err) =>
			console.error('[orbital-velocity] shots failed:', err)
		);

		if (saved.loss) resumeLoss(saved.loss);
		if (sandbox) setApart(system);
		let roster: OvShipsMessage | null = null;
		const playBack = (now: number, ships: OvShipsMessage['ships']) =>
			others.receive(
				now,
				performance.now(),
				ships.filter((ship) => ship.id !== myId && !combat.isRemote(ship.id))
			);
		const reports = new FightReports();
		const socket: GameSocket<OrbitalVelocityClientMessage> = connectGame<
			OrbitalVelocityClientMessage,
			OrbitalVelocityServerMessage
		>(
			sandbox ? sandboxGame(session) : 'orbital-velocity',
			{
				status: (s, reason) => {
					status = s;
					statusReason = reason ?? '';
					if (s !== 'open') ready = astray = false;
					if (s !== 'open') saving = 'works';
					if (s !== 'open') {
						connection = null;
						if (puckMatch) puckNote = 'Connection lost. The match ended.';
						puckMatch = null;
						puckInvite = null;
					}
					if (s !== 'open' && bout) {
						bout = null;
						notify('The connection dropped, so the bout is over', 'alert');
						void leaveArena();
					}
					if (s === 'closed') refuseStart(`The server ended the connection: ${reason}`);
				},
				latency: (report) => (connection = report),
				failed: () => refuseStart('The multiplayer server is offline. Try again in a moment.'),
				welcome: (you) => {
					myId = you.id;
					combat.me = you.id;
					// A deploy restarts the server, so this is when there can be a new version.
					void updated.check().then((newer) => (outdated ||= newer));
					// Every time, as the server forgets it when the connection drops.
					if (trial) socket.send({ type: 'trial', ship: saved.ship.shipClass });
					if (!sandbox) socket.send({ type: 'check' });
					// The Sandbox's server starts from any ship, and takes this one as it is.
					if (sandbox) {
						gratis = true;
						fitSent = false;
					}
				},
				room: (room) => {
					players = room?.players ?? [];
				},
				game: (data) => {
					heardAt = performance.now();
					if (data.type !== 'ships' && data.type !== 'moves' && data.type !== 'fight')
						return receive(data);
					if (data.system !== system.id || outOfSystem()) return;
					if (data.type === 'fight') {
						const { by, now, news } = data;
						const flown = combat.heard(by, news).map((ship) => ({ ...ship, at: now }));
						others.receive(now, performance.now(), flown);
						otherShots.heard(by, news);
						if (!news.out) outOfFights.delete(by);
						else if (!outOfFights.has(by)) {
							outOfFights.add(by);
							combat.lose(by);
						}
						return;
					}
					if (data.type === 'moves') {
						if (data.roster === roster?.roster) playBack(data.now, withMoves(roster.ships, data));
						return;
					}
					roster = data;
					pilots = data.ships.filter((ship) => ship.name === undefined).length;
					factions = new Map(
						data.ships.flatMap(({ id, faction }) => (faction ? [[id, faction]] : []))
					);
					for (const { id, name, shipClass, pilot, plain, full } of data.ships) {
						if (id !== myId && full !== undefined)
							ships.fill(id, full, name === undefined ? mixFor(id) : undefined);
						if (name === undefined || traders.has(id)) continue;
						const special = pilot && specialLook(pilot);
						if (special) ships.dress(id, special);
						else dressNpc(id, shipClass, plain);
					}
					traders = new Map(
						data.ships.flatMap(({ id, name, pilot, behaviorClass }) =>
							name === undefined ? [] : [[id, { name, pilot, behaviorClass }]]
						)
					);
					shipNames = new Map(
						data.ships.flatMap(({ id, shipName }) => (shipName ? [[id, shipName]] : []))
					);
					titles = new Map(data.ships.flatMap(({ id, title }) => (title ? [[id, title]] : [])));
					trafficIds = new Set(data.ships.map(({ id }) => id));
					const playersHere = data.ships.filter(
						({ id, name }) => name === undefined && id !== myId
					);
					for (const { id, shipClass, fit, fight, worn } of playersHere) {
						ships.wear(id, shipClass, worn ?? []);
						if (fit) {
							otherShots.fit(id, shipClass, fit);
							ships.fit(id, fit.outfits);
						}
						combat.watch(id, fight?.list ?? 0, fight?.ships ?? []);
					}
					const playerIds = new Set(playersHere.map(({ id }) => id));
					combat.watchOnly(playerIds);
					otherShots.keep(playerIds);
					for (const id of outOfFights) if (!playerIds.has(id)) outOfFights.delete(id);
					addLocalShips();
					arrivals.update(data.ships, myId, nameOf, (id) => combat.flies(id));
					const here = new Set(data.ships.map((ship) => ship.id));
					for (const id of fallen.keys()) if (!here.has(id)) fallen.delete(id);
					if (sandbox) trafficHere = new Set([...here].filter((id) => id !== myId));
					others.keep(new Set([...here, ...combat.remotes]));
					for (const [id] of combat.locals()) here.add(id);
					const guards = defenses.placed(system).map(({ id }) => id);
					ships.keep(
						new Set([
							...here,
							...guards,
							...wrecks.ids(),
							...hulks.ids(),
							...[myId, 'pod', 'preview', 'fitting', 'diagram', shownCaptain]
						])
					);
					for (const ids of [docking, shuttlesAt, otherShuttles, markings])
						for (const id of ids.keys()) if (!here.has(id)) ids.delete(id);
					outOfTouch.keep(here);
					playBack(data.now, data.ships);
				}
			},
			{ guest: true }
		);
		reconnect = socket.retry;
		sendToServer = (message) => {
			if (status !== 'open') return false;
			socket.send(message);
			return true;
		};

		const stats = new FrameStats();
		frameStats = stats;
		const quality = new QualityWatch();
		let last = performance.now();
		/** When the next frame may be drawn, if the frame rate is limited. */
		let due = 0;
		/** What the sky kept while landed was drawn for, or empty without one. */
		let keptSky = '';
		/** There's nothing but that sky on the canvas. */
		let onlySky = false;
		/** When the HUD's canvas is drawn again while landed. */
		let marksDue = 0;
		let lastSent = 0;
		let sentThrust = false;
		let sentRetro = false;
		let sentLanded: string | null = null;
		let sentClass = me.shipClass;
		let sentJumping = false;
		let sentSystem: string | null = null;
		tellShip = (now, changed = false) => {
			if (bout || inArena) return;
			const systemId = outOfSystem() ? null : system.id;
			const watched = (pilots > 1 || combat.againstElite) && systemId === sentSystem && !!systemId;
			const moving =
				(watched && (combat.active || shots.busy)) ||
				me.landed !== sentLanded ||
				me.retro !== sentRetro ||
				me.jumping !== sentJumping ||
				systemId !== sentSystem ||
				(jump && !outOfSystem()) ||
				!fitSent ||
				spentRounds.length > 0 ||
				me.shipClass !== sentClass ||
				me.thrust !== sentThrust ||
				(!port && (me.thrust || autopilot || follow || held || steering())) ||
				// Still easing back after the afterburner.
				(!port && Math.hypot(me.vx, me.vy) > ownStats().maxSpeed + 1);
			const turned =
				changed &&
				(me.landed !== sentLanded || me.jumping !== sentJumping || systemId !== sentSystem);
			if (status === 'open' && (turned || now - lastSent > (moving ? SEND_MS : IDLE_SEND_MS))) {
				const { mounts, outfits } = ownShip;
				const fit = me.landed || !fitSent ? { mounts, outfits } : undefined;
				if (!watched) reports.forget(combat, shots);
				const fight = watched
					? reports.next(now, combat, shots, targetShip, !fightable)
					: undefined;
				const brawl = systemId ? combat.brawl() : [];
				if (brawl.some(([x, y]) => Math.hypot(x - me.x, y - me.y) < 2500))
					brawl.push([Math.round(me.x), Math.round(me.y)]);
				const spent = spentRounds.length ? Array.from(spentRounds, (n) => n ?? 0) : undefined;
				socket.send({
					type: 'ship',
					system: systemId,
					...me,
					unshielded: condition.shield <= 0,
					fit,
					fuel: condition.fuel,
					autoFuel: options.current.autoFuel,
					autoAmmo: options.current.autoAmmo,
					spent,
					...(wingOf(ownShip.shipClass).most ? { craftLost: ownShip.craftLost ?? 0 } : {}),
					...(gratis ? { gratis } : {}),
					...(cameBack ? { returned: true } : {}),
					...(shipSwap ? { swap: shipSwap } : {}),
					...(fight ? { fight } : {}),
					...(crates.crates.length || hulks.all.length ? { busy: combat.busy() } : {}),
					...(brawl.length ? { brawl } : {})
				});
				gratis = false;
				spentRounds = [];
				fitSent = true;
				sentSystem = systemId;
				sentJumping = me.jumping;
				lastSent = now;
				sentThrust = me.thrust;
				sentRetro = me.retro;
				sentLanded = me.landed;
				sentClass = me.shipClass;
			}
		};
		let frame = requestAnimationFrame(function loop(now) {
			// As in a hidden tab, where the browser stops the frames by itself.
			if (graphics.pauseUnfocused && loading === null && !document.hasFocus()) {
				last = now;
				frame = requestAnimationFrame(loop);
				return;
			}
			const vintage = isVintage(holdings.cosmetics.worn);
			const limit = vintage
				? Math.min(graphics.frameLimit || VINTAGE_FPS, VINTAGE_FPS)
				: graphics.frameLimit;
			const gap = limit && 1000 / limit;
			// Lets a frame through that's only just early, as a limit at the screen's own rate needs.
			if (gap && now < due - 1) {
				frame = requestAnimationFrame(loop);
				return;
			}
			ships.vintage = vintage;
			due = now - due > gap ? now + gap : due + gap;
			stats.begin();
			log.mark(now, jump?.phase ?? null, () => ({
				system: system.id,
				landed: port?.id ?? null,
				menu: menuOpen,
				jump: jump && { to: jump.to.id, phase: jump.phase },
				performance: performanceNow(stats)
			}));
			if (options.untouched && !vintage && !session && loading === null && document.hasFocus())
				fitGraphics(quality.frame(now, now - last));
			const real = Math.min(0.05, (now - last) / 1000);
			const dt = rights.edit && loading === null ? time.frame(real) : real;
			last = now;
			moveObjects(system.objects, time.date());
			if (loading === null) {
				if (dt) {
					step(dt);
					shoot(dt);
				}
			} else {
				const { shipClass } = ownShip;
				if (ships.ready && !ships.has(shipClass)) void ships.prepare(shipClass);
				const ready = scene.ready && ships.ready && ships.has(shipClass);
				loading = ready ? null : Math.round(scene.progress * 100) / 100;
			}
			if (
				loading === null &&
				startWhenReady &&
				(ready || sandbox) &&
				loadingScreen.phase === 'black'
			) {
				startWhenReady = false;
				closeMenu();
			}
			moveCamera(real);
			const w = canvas.clientWidth;
			const h = canvas.clientHeight;
			zoom.pullBack(commandGrid.open ? commandGrid.zoomFor(w, h, real) : null, real);
			zoom.step(real, statsOf(ownShip).length);
			const jumpCloseUp = jump && !jump.calm && !jump.gated && jump.phase !== 'arrive';
			zoom.frameShip(
				real,
				lengthOf(me),
				jumpCloseUp ? jumpShipPixels(Math.min(w, h), SHIPS[me.shipClass].meters) : 0
			);
			sharpenSandbox();
			followPointer();
			if (loading === null) {
				followWhale();
				followAnomaly();
				stepDissonance();
				if (returning) respawn();
				offerEvent();
			}

			if (me.landed || me.jumping) cameBack = false;
			if (me.landed && me.landed !== lastPort?.port && !isDissonant(system.id))
				lastPort = { system: system.id, port: me.landed };
			tellShip(now);

			const dpr = viewScale();
			const [columns, rows] = [Math.round(w * dpr), Math.round(h * dpr)];
			const resized = canvas.width !== columns || canvas.height !== rows;
			if (resized) {
				canvas.width = columns;
				canvas.height = rows;
			}
			const landed = coversSpace();
			const held = !landed && !resized && holdsBehindMap(now);
			const inPort = landed || held;
			const still = landed && scene.skyShown;
			const sky = still ? JSON.stringify([system.id, columns, rows, graphics]) : '';
			const kept = still && sky === keptSky;
			const unchanged = held || (kept && onlySky && !showroom.now);
			keptSky = sky;
			onlySky = still && !showroom.now;
			viewRests(unchanged && landed);
			if (!unchanged) stage.begin(dpr);
			const sharp = window.devicePixelRatio || 1;
			const [across, down] = [Math.round(w * sharp), Math.round(h * sharp)];
			if (overlay.width !== across || overlay.height !== down) {
				overlay.width = across;
				overlay.height = down;
				marksDue = 0;
			}
			const resting = held || (unchanged && (now < marksDue || drawsGround()));
			if (!resting) {
				marksDue = now + LANDED_HUD_MS;
				marks.setTransform(sharp, 0, 0, sharp, 0, 0);
				marks.clearRect(0, 0, w, h);
			}
			if (!held) {
				chaseFrame =
					chase &&
					!zoom.away &&
					w > 0 &&
					h > 0 &&
					loading === null &&
					!port &&
					!jump &&
					!inHyperspace &&
					!death &&
					!anomaly &&
					!showroom.now &&
					panel !== 'system'
						? new ChaseCamera(me, lengthOf(me), w, h, chaseDistance)
						: null;
			}
			const camera = chaseFrame;
			const gasShown = !!gasField && !inHyperspace && !inPort;
			const gasOver = !gasShown || (!!jump && jump.opening.outer > 0);
			/** Draws the gas far below, around a place in the system. */
			const drawDepths = (x: number, y: number, scale: number, chased?: ChaseCamera) => {
				if (gasOver) return;
				const view = { x, y, w, h, zoom: scale, heading: chased?.heading };
				gasClouds?.drawDepths(view, me, nebulaWeather, (at, reach) => {
					if (!chased)
						return { x: (at.x - x) * scale, y: (at.y - y) * scale, reach: reach * scale };
					const seen = chased.glow(at, reach);
					return { x: seen.x - w / 2, y: seen.y - h / 2, reach: seen.reach };
				});
			};
			const layer = camera && !inPort ? (chaseLayer ??= new ChaseLayer(stage)) : null;
			let rocks = 0;
			let occluders: PlanetOccluder[] = [];
			if (camera && layer) {
				scene.drawSky(me.x, me.y, w, h, camera);
				drawDepths(me.x, me.y, 1, camera);
				occluders = scene.drawChase(camera, w, h);
				rocks = scene.asteroids.draw(me.x, me.y, w, h, false, camera, occluders);
				const drifting = jump || inHyperspace || death ? null : perils.shown;
				if (drifting?.kind === 'rocks')
					perilLooks?.drawRocks(drifting.rocks, me, lengthOf(me), [me.x, me.y, w, h], camera);
				layer.begin(dpr);
			}
			const viewX = camera?.x ?? eye().x + shift.x;
			const viewY = camera?.y ?? eye().y + shift.y;
			const rush = jump?.rush ?? { x: 0, y: 0 };
			const near = camera?.zoom ?? zoom.now;
			if (!camera && !inHyperspace && !inPort) {
				const depths = () => drawDepths(viewX, viewY, near);
				rocks = scene.draw(viewX, viewY, w, h, rush, near, true, depths);
			}
			if (!inPort) stage.forget();
			else if (kept && !unchanged) stage.putBack();
			else if (!kept && !held) {
				scene.drawSky(viewX, viewY, w, h);
				if (still) stage.keep();
			}
			if (!inHyperspace && !inPort && probes?.busy)
				stage.within(() => {
					stage.zoom(near);
					probes?.drawShells(
						w / near / 2 - viewX,
						h / near / 2 - viewY,
						time.now() / 1000,
						isCalm()
					);
				});

			// Ships and everything else in the system are drawn zoomed, with its middle at (cx, cy).
			const [wide, tall] = [w / near, h / near];
			const cx = wide / 2 - viewX;
			const cy = tall / 2 - viewY;
			/** Where a place in the system is on screen, for text and markers, which stay the same size. */
			const onScreen = (place: { x: number; y: number }): [number, number] => {
				if (!camera) return [(cx + place.x) * near, (cy + place.y) * near];
				const { x, y } = camera.project(place);
				return [x, y];
			};
			const scaleAt = (place: { x: number; y: number }) => camera?.project(place).scale ?? near;
			const markZoom = scaleAt(me);
			const zoomed = (draw: () => void) =>
				stage.within(() => {
					stage.zoom(near);
					draw();
				});
			const projectEffects = (draw: () => void) =>
				stage.within(() => {
					if (camera) stage.projectEffects(camera, cx, cy);
					zoomed(draw);
				});
			if (!inHyperspace && !inPort)
				zoomed(() =>
					gravityGrid?.draw({
						ship: me,
						blockers: jumpBlockers(system, jumpDistanceOf(ownShip), heavyAround()),
						cx,
						cy,
						w: wide,
						h: tall,
						down: camera ? [-Math.sin(me.angle), Math.cos(me.angle)] : [0, 1]
					})
				);
			if (!inHyperspace && !inPort)
				zoomed(() => edgeGrid?.draw({ cx, cy, w: wide, h: tall }));
			const gasReach = lengthOf(me) / 2 + (effectsOf(ownShip).gasScoop || GAS_CLOUDS.wake);
			const drawGas = (above: boolean) => {
				if (gasOver) return;
				if (above && !graphics.fog && !hasWeather(cloudsOf(system), 'murk')) return;
				const view = { x: viewX, y: viewY, w: wide, h: tall };
				gasClouds?.draw(view, me, gasReach, nebulaWeather, above);
			};
			const drawWeather = () => {
				gasClouds?.drawWeather(cx, cy, nebulaWeather);
				if (!death && !shuttle) gasClouds?.drawHull(cx, cy, me, nebulaWeather);
			};
			if (!gasOver) projectEffects(() => gasClouds?.drawFar(cx, cy, nebulaWeather));
			drawGas(false);
			if (whaleNow && !inHyperspace && !inPort) {
				const pose = whaleNow;
				const { sun } = shipLightAt(system, pose.x, pose.y);
				zoomed(() => whales?.draw(pose, sun, cx, cy, wide, tall));
			}
			const { decoy } = abilities;
			if (decoy && !inHyperspace && !inPort) {
				const { ship, left } = decoy;
				const light = shipLightAt(system, ship.x, ship.y);
				zoomed(() => {
					stage.translate(cx + ship.x, cy + ship.y);
					stage.alpha = 0.8 * Math.min(1, left);
					ships.draw('decoy', ship, 0, 0, ownPaint(), light);
				});
			}
			const past = anomaly?.id === 'echo' && wake[0]?.at <= time.now() - ECHO_DELAY * 1000;
			if (past) {
				const { ship } = wake[0];
				const light = shipLightAt(system, ship.x, ship.y);
				zoomed(() => {
					stage.translate(cx + ship.x, cy + ship.y);
					stage.alpha = 0.45 * Math.min(1, (1 - anomalyAge) * 8);
					const paint = anomaly!.pilot === myId ? ownPaint() : paintOf(anomaly!.pilot);
					ships.draw('echo', ship, 0, 0, paint, light);
				});
			}
			const { copy, lamp, crackNow } = dissonance;
			const lost = !inHyperspace && !inPort && !jump && !death;
			const peril = lost ? perils.shown : null;
			const drawPeril = () => {
				if (!peril) return;
				if (peril.kind === 'rocks' && !camera)
					zoomed(() =>
						perilLooks?.drawRocks(peril.rocks, me, lengthOf(me), [viewX, viewY, wide, tall])
					);
				if (peril.kind === 'whirlpool' && !anomaly && !camera) {
					const { warning, lasts } = PERILS.whirlpool;
					const age = peril.age / (warning + lasts);
					const place = { id: 'whirlpool', pilot: '', seconds: 0, ...peril } as const;
					zoomed(() => anomalies?.draw('whirlpool', place, age, cx, cy, wide, tall));
				}
				projectEffects(() => {
					stage.translate(cx, cy);
					perilLooks?.drawUnder(peril, me, copy?.ship ?? null, isCalm());
				});
			};
			// A ship that fills the view would hide them.
			const perilOver = lengthOf(me) > PERILS.longest;
			if (!perilOver) drawPeril();
			if (lost && copy)
				zoomed(() => {
					const { ship, alpha } = copy;
					stage.translate(cx + ship.x, cy + ship.y);
					stage.alpha = peril?.kind === 'copy' ? 0.85 : alpha;
					const light = shipLightAt(system, ship.x, ship.y);
					ships.draw('copy', ship, 0, 0, ownPaint(), light);
				});
			if (lost && lamp)
				zoomed(() => {
					const reach = lamp.reach + lengthOf(me);
					stage.lights.glow(cx + me.x, cy + me.y, reach, lamp.color, lamp.strength);
					stage.lights.draw();
				});
			marks.fillStyle = palette.highlight;
			marks.font = `16px ${palette.letters}`;
			marks.textAlign = 'center';
			if (zoom.away && !inPort && !jump && !inHyperspace && !resting) {
				const at = pointer && commandGrid.open ? toSystem(pointer.x, pointer.y) : null;
				commandGridView.draw(marks, commandGrid, shots.plotted(), {
					width: w,
					height: h,
					zoom: near,
					room: {
						width: w - radarSize(w) - HUD_GAP * 2,
						height: h - (boxed ? 8 : barHeight) - slotsHeight
					},
					shown: zoom.away,
					onScreen,
					palette,
					ship: me,
					length: lengthOf(me),
					aim: at && commandGrid.aim(at, near),
					target: targetShip,
					under: (at && commandGrid.shipAt(at, near)?.id) ?? null,
					seconds: now / 1000,
					calm: isCalm()
				});
			}
			incoming = inHyperspace || inPort || death ? [] : incomingFrom(combat.landings());
			drawIncoming(marks, incoming, {
				width: w,
				height: h,
				onScreen,
				scaleAt,
				tilted: !!camera,
				calm: isCalm(),
				palette
			});
			const distorted = !isCalm() && !inPort && malfunctions.distortion > 0;
			const view = { width: w, height: h };
			const heard = (name: string) => (distorted ? malfunctions.scramble(name) : name);
			const markOf = (object: SystemObject) => {
				const [x, y] = onScreen(object);
				const half = object.radius * 1.1 * scaleAt(object) + 8;
				return { name: heard(object.name), x, y, half };
			};
			const wantedToo: SystemObject[] = [];
			for (const object of inHyperspace || inPort ? [] : system.objects) {
				if (object === target) continue;
				if (jobPorts.has(object.id)) {
					wantedToo.push(object);
					continue;
				}
				const [x, y] = onScreen(object);
				const under = y + object.radius * 1.1 * scaleAt(object) + 18;
				drawName(marks, heard(object.name), x, under, palette.highlight, palette, {
					targeted: false
				});
			}
			for (const object of wantedToo)
				drawMark(marks, markOf(object), palette.job, palette, view, null);

			if (!inHyperspace && !inPort) nameCrates(marks, onScreen, scaleAt, palette);
			const orbit = panel === 'system' && !inHyperspace && target?.orbit;
			if (orbit) {
				marks.save();
				marks.scale(near, near);
				drawOrbit(marks, orbit, cx, cy);
				marks.restore();
			}
			marks.strokeStyle = palette.highlight;
			if (!inPort) drawDestination(marks, onScreen, now);
			if (target && !inPort && !inHyperspace) {
				const color = jobPorts.has(target.id) ? palette.job : palette.highlight;
				const flare = targetFlare.of(target.id, color, now);
				drawMark(marks, markOf(target), color, palette, view, flare);
			} else if (targetCrate && !targetShip && !inPort && !inHyperspace) {
				const [x, y] = onScreen(targetCrate);
				const half = Math.max(11, 13 * scaleAt(targetCrate));
				const crate = { name: heard(crateText(targetCrate)), x, y, half };
				const flare = targetFlare.of(targetCrate, palette.highlight, now);
				drawMark(marks, crate, palette.highlight, palette, view, flare);
			}
			const wreck = !inPort && !inHyperspace && hulks.withId(targetHulk);
			if (wreck) {
				const place = hulks.placeOf(wreck);
				const [x, y] = onScreen(place);
				const half = (lengthOf(place) / 2) * scaleAt(place) + 10;
				const flare = targetFlare.of(wreck.id, palette.disabled, now);
				const mark = { name: heard(hulkTitle(wreck)), x, y, half };
				drawMark(marks, mark, palette.disabled, palette, view, flare);
			}

			const late = connection?.overdue ? Math.min(connection.latest, now - heardAt) / 1000 : 0;
			outOfTouch.step(real, status === 'open' ? late : null, flownHere);
			findShips(dt, now);
			if (targetShip && (vanished(targetShip) || !shown.some(([id]) => id === targetShip)))
				targetShip = null;
			if (target || targetShip) targetCrate = null;
			if (target || targetShip || targetCrate || !salvages || !hulks.withId(targetHulk))
				targetHulk = null;
			effects.begin(viewX, viewY, wide, tall);
			jumpOuts.step(dt);
			showDamage(dt);
			hulks.step(dt, wrecks, effects, leaderOf);
			ships.wear(myId, me.shipClass, holdings.cosmetics.worn);
			if (fullness !== undefined) ships.fill(myId, fullness, mixFor(myId));
			if (!inPort && !inHyperspace) drawTowLine(marks, onScreen, palette);
			for (const [id, ship] of shown)
				if (npcCloaks.shown(id, false) > 0.5 && outOfTouch.shown(id) > 0.5 && !mist.hides(id))
					ships.exhaust(effects, id, ship, sizeOf(id));
			for (const [id, ship] of shown) showJumpOut(id, ship);
			jumpRipples.step(dt);
			gravityGrid?.step(dt, jump && (jump.preparing ? 'preparing' : 'left'));
			if (edgeGrid) edgeGrid.systemRadius = systemRadius(system);
			edgeGrid?.step(dt);
			for (const [id, ship] of shown) {
				if (npcCloaks.shown(id, false) <= 0.5 || outOfTouch.shown(id) <= 0.5 || mist.hides(id))
					continue;
				jumpRipples.follow(id, ship, dt);
				edgeGrid?.follow(id, ship);
			}
			if (!jump && !inPort && !death?.gone) edgeGrid?.follow(myId, me);
			if (jump?.preparing && !cloak.on) jumpRipples.follow(myId, me, dt, jump.charge);
			const mine = showBurning && !port ? { ...me, thrust: true } : me;
			if (shipScale > 0.01 && fade.shown > 0.5 && !cloak.on && !hidePlayer)
				ships.exhaust(effects, myId, mine, shipScale * (jump?.scale ?? 1));
			if (death?.pod) ships.exhaust(effects, 'pod', death.pod);
			// Hyperspace covers whatever is under it, the own ship's exhaust included.
			const covered = !!jump && jump.opening.outer > 0;
			shots.smoke(effects, now, dt);
			combat.smoke(effects, now, dt);
			otherShots.smoke(effects, now, dt);
			defenses.smoke(effects, now, dt);
			if (inPort) effects.skip();
			else if (!covered) effects.draw();
			let tunnelShot: TunnelShot | null = null;
			const drawOwn = () => {
				if (inPort || shipScale <= 0.01 || death?.gone || hidePlayer) return;
				const draw = (view?: ShipCameraView) => {
					stage.alpha = fade.shown * (spotted ? Math.max(SPOTTED_GHOST, cloak.shown) : cloak.shown);
					const light = inHyperspace ? undefined : shipLightAt(system, me.x, me.y);
					ships.strainShield(myId, heatOf(condition.strain), condition.shield > 0);
					ships.draw(myId, mine, 0, 0, ownPaint(), light, ownWeapons(), undefined, view);
				};
				if (!tunnelShot) return placeShip(me, shipScale * (jump?.scale ?? 1), draw);
				const { x, y, scale, blend, view } = tunnelShot;
				const pixels = lengthOf(me) * scale;
				const color = SHIPS[me.shipClass].exhaust.color;
				stage.within(() => {
					if (!cloak.on && !jump?.gated) {
						const dx = Math.sin(view.heading);
						const dy = -Math.cos(view.heading) * Math.cos(view.tilt);
						const tailX = x - dx * pixels * 0.48;
						const tailY = y - dy * pixels * 0.48;
						const strength = blend * fade.shown;
						stage.lights.glow(tailX, tailY, pixels * 0.4, color, strength * 0.64);
						stage.lights.draw();
					}
					stage.translate(x, y);
					stage.zoom(scale);
					draw(view);
				});
			};
			const showCrates = crates.count && !covered && !inHyperspace && !inPort;
			const drawCrates = () => {
				crates.addModels(stage, cx, cy, camera ? Math.max(1, markZoom) : near, isCalm());
				const { sun } = shipLightAt(system, viewX, viewY);
				stage.shotModels.draw(sun.from, colorLeft(sun));
			};
			if (!camera && showCrates) zoomed(drawCrates);
			const drawRings = (waves: Ping[], ripples: Ripple[]) => {
				if (!covered && !inHyperspace && !inPort)
					zoomed(() => pingRings?.draw(waves, ripples, cx, cy, wide, tall));
			};
			drawRings([], jumpRipples.shown);
			if (camera && layer) layer.draw(camera);
			if (camera && showCrates) projectEffects(drawCrates);
			function placeShip(
				ship: ShipState,
				size: number,
				draw: (view?: ShipCameraView) => void,
				lights = false
			) {
				if (!camera) {
					zoomed(() => {
						if (lights) stage.lights.draw();
						stage.translate(cx + ship.x, cy + ship.y);
						stage.zoom(size);
						draw();
					});
					return;
				}
				const { x, y, scale, depth } = camera.project(ship);
				if (!scale) return;
				stage.within(() => {
					stage.translate(x, y);
					stage.zoom(scale * size);
					stage.setClarity(camera.clarity(depth));
					draw(camera.shipView(ship, size / depth));
				});
			}
			function drawLostShip(id: string, x: number, y: number) {
				const { shipClass, accent, angle, damage, left } = LOST_SHIP;
				const ship = {
					...me,
					shipClass,
					x,
					y,
					vx: 0,
					vy: 0,
					angle: angle + (isCalm() ? 0 : performance.now() / 60_000),
					thrust: false,
					boost: false,
					retro: false,
					landed: null,
					jumping: false,
					enginesLit: false
				};
				const gone = missingPieces(id, ships.piecesOf(id, ship).length, left);
				ships.wreck(id, { damage, dark: true, loose: new Map(), gone, burning: 0 });
				const light = { ...shipLightAt(system, x, y), haze: hazeOver(system, shipClass) };
				placeShip(
					ship,
					1,
					(view) => ships.draw(id, ship, 0, 0, paintFor(accent), light, [], undefined, view),
					true
				);
			}
			for (const hulk of inPort || inHyperspace ? [] : hulks.all) {
				const ship = hulks.placeOf(hulk);
				const [sx, sy] = onScreen(ship);
				const margin = (lengthOf(ship) + 60) * scaleAt(ship);
				if (!margin || sx < -margin || sx > w + margin || sy < -margin || sy > h + margin) continue;
				const light = {
					...shipLightAt(system, ship.x, ship.y),
					haze: hazeOver(system, ship.shipClass)
				};
				const paint = hulkPaints.get(hulk.id) ?? paintFor(SHIP_ACCENTS.trader);
				placeShip(
					ship,
					1,
					(view) => ships.draw(hulk.id, ship, 0, 0, paint, light, [], undefined, view),
					true
				);
			}
			for (const { id, kind, x, y } of inPort || inHyperspace ? [] : signals.found)
				if (kind === 'wreck') drawLostShip(id, x, y);
			const hovered = pointer && shipUnder(pointer.x, pointer.y);
			const guards = inPort ? [] : defenses.placed(system);
			for (const guard of guards) {
				const { id, state, turret } = guard;
				const [x, y] = [cx + state.x, cy + state.y];
				if (!camera && (x < -200 || x > wide + 200 || y < -200 || y > tall + 200)) continue;
				defenses.dress(ships, guard);
				placeShip(
					state,
					1,
					(view) => {
						ships.draw(
							id,
							state,
							0,
							0,
							paintFor(SHIP_ACCENTS.other, turret.faction),
							shipLightAt(system, state.x, state.y),
							[defenses.shown(guard)],
							undefined,
							view
						);
					},
					true
				);
			}
			let ownDrawn = false;
			const distantFirst = camera
				? shown.toSorted(([, a], [, b]) => camera.project(b).depth - camera.project(a).depth)
				: shown;
			for (const [id, ship] of inPort ? [] : distantFirst) {
				// A jump covers the view, so the own ship then goes on top of that instead.
				if (
					!jump &&
					!ownDrawn &&
					(camera
						? camera.project(ship).depth < camera.project(me).depth
						: lengthOf(ship) < lengthOf(me))
				) {
					ownDrawn = true;
					drawOwn();
				}
				const x = cx + ship.x;
				const y = cy + ship.y;
				const { length } = SHIPS[ship.shipClass].stats;
				const margin = length + 60;
				const [sx, sy] = onScreen(ship);
				const shipZoom = scaleAt(ship);
				if (
					camera
						? !shipZoom ||
							sx < -margin * shipZoom ||
							sx > w + margin * shipZoom ||
							sy < -margin * shipZoom ||
							sy > h + margin * shipZoom
						: x < -margin || x > wide + margin || y < -margin || y > tall + margin
				)
					continue;
				const light = {
					...shipLightAt(system, ship.x, ship.y),
					haze: hazeOver(system, ship.shipClass)
				};
				const paint = paintOf(id);
				const scale = sizeOf(id);
				const weapons = traders.has(id)
					? combat.shown(id, ship.shipClass, factions.get(id), ship)
					: otherShots.shown(id);
				const covered = cloak.on && combat.wingmateOf(id) && effectsOf(ownShip).cloakEscorts;
				const ghost =
					npcCloaks.shown(id, uncovered(id)) *
					(covered ? cloak.shown : 1) *
					outOfTouch.shown(id) *
					mist.of(id);
				if (ghost < 0.02) continue;
				placeShip(
					ship,
					scale,
					(view) => {
						stage.alpha = ghost;
						ships.strainShield(
							id,
							traders.has(id) ? heatOf(combat.strainOf(id)) : null,
							shieldUp(id, ship)
						);
						ships.draw(id, ship, 0, 0, paint, light, weapons, undefined, view);
					},
					true
				);
				if (unseen(id) || zoom.away > 0.5) continue;
				const hostile = combat.isHostile(id);
				const down = combat.downOf(id);
				const player = !traders.has(id);
				const calm = nameColor(palette, knownAs(id)) ?? palette.highlight;
				const job = isMissionShip(id);
				const state = down ? palette.disabled : hostile ? palette.low : calm;
				const mood = job ? palette.job : state;
				const half = (length / 2) * shipZoom + 10;
				if (
					player ||
					id === targetShip ||
					id === hovered ||
					job ||
					hostile ||
					down ||
					combat.wingmateOf(id)
				) {
					const lift = length * (camera ? 0.3 : 0.6) * shipZoom;
					const flag = flags.heightOf(id, shipZoom);
					const name = player ? playerLabel(id) : nameOf(id);
					const state = down ? DOWN_LABELS[down] : towState(id);
					const text = state ? `${name} · ${state}` : name;
					if (id === targetShip) {
						const flare = targetFlare.of(id, mood, now);
						const above = flag ? Math.max(38, lift, half + 14) + flag : undefined;
						const mark = { name: text, x: sx, y: sy, half, above };
						drawMark(marks, mark, mood, palette, view, flare);
						continue;
					}
					const over = sy - Math.max(38, lift) - flag;
					const ty = player ? Math.max(NAME_TOP, over) : over;
					drawName(marks, text, sx, ty, mood, palette, {
						targeted: false,
						within: player ? w : undefined
					});
				}
			}
			for (const [id, ship] of inPort ? [] : wrecks.remains()) {
				const paint = id === myId ? ownPaint() : paintOf(id);
				placeShip(
					ship,
					1,
					(view) => {
						ships.draw(
							id,
							ship,
							0,
							0,
							paint,
							shipLightAt(system, ship.x, ship.y),
							undefined,
							undefined,
							view
						);
					},
					true
				);
			}
			if (jump) {
				tunnelShot = hyperspace.draw(
					jump,
					dt,
					w,
					h,
					me,
					onScreen(me),
					near * shipScale * jump.scale
				);
				if (covered && !inPort) {
					if (tunnelShot) effects.skip();
					else effects.draw();
				}
			}
			if (!ownDrawn) drawOwn();
			if (options.current.ownRing && !inPort && !jump && !inHyperspace && !death && !hidePlayer)
				drawOwnRing(
					marks,
					...onScreen(me),
					(lengthOf(me) / 2) * markZoom,
					camera ? 0 : me.angle,
					palette
				);
			for (const [id, ship] of shown) {
				const run = otherShuttles.get(id);
				if (run && !inPort) drawShuttle(id, run, ship, paintOf(id), placeShip);
				if (run && time.now() - run.at > SHUTTLE_SECONDS * 1000) otherShuttles.delete(id);
			}
			if (shuttle && !inPort) drawShuttle(myId, shuttle, me, ownPaint(), placeShip);
			if (death?.pod && !inPort) drawPod(death.pod, cx, cy, zoomed);
			// Over the ship, so that they can be seen leaving the barrels.
			const drawWeapons = () => {
				shots.addShots(stage, cx, cy);
				combat.addShots(stage, cx, cy);
				otherShots.addShots(stage, cx, cy);
				if (abilities.portal) drawPortal(stage.lights, cx, cy, abilities.portal);
				flares.draw(stage.lights, cx, cy);
				wrecks.addLights(stage, cx, cy);
				for (const [id, ship] of [[myId, me] as const, ...shown]) {
					for (const [i, [x, y]] of ships.beacons(id, ship).entries()) {
						const way = isCalm() ? Math.PI / 2 : performance.now() / 260 + i * 1.6;
						drawBeacon(stage.lights, cx + ship.x + x, cy + ship.y + y, way);
					}
					for (const { at } of ships.burns(id, ship))
						drawTorch(stage.lights, cx + ship.x + at[0], cy + ship.y + at[1], 1.3);
				}
				for (const [id, ship] of shown) {
					const theirs = traders.has(id) ? combat.shotsOf(id) : otherShots.shotsOf(id);
					if (!theirs?.busy && !combat.isHostile(id)) continue;
					stage.translate(cx + ship.x, cy + ship.y);
					theirs?.addFlashes(
						stage,
						ship,
						weaponSize(SHIPS[ship.shipClass].stats.length),
						(weapon, shot) => ships.muzzle(id, ship, weapon, shot, true)
					);
					stage.translate(-(cx + ship.x), -(cy + ship.y));
				}
				for (const guard of guards) {
					guard.shots.addShots(stage, cx, cy);
					stage.translate(cx + guard.state.x, cy + guard.state.y);
					guard.shots.addFlashes(
						stage,
						guard.state,
						weaponSize(SHIPS[guard.state.shipClass].stats.length),
						(weapon, shot) => ships.muzzle(guard.id, guard.state, weapon, shot, true)
					);
					stage.translate(-(cx + guard.state.x), -(cy + guard.state.y));
				}
				jumpOuts.addLights(stage, cx, cy, wide / 2, tall / 2);
				probes?.addLights(stage, cx, cy, now / 1000);
				const effectZoom = camera ? Math.max(1, markZoom) : near;
				fishing.draw(stage, cx, cy, me, effectZoom, isCalm());
				if (!inHyperspace) beacons.draw(stage, cx, cy, effectZoom, time.now() / 1000, isCalm());
				if (!inHyperspace) signals.draw(stage, cx, cy, effectZoom, time.now() / 1000, isCalm());
				stage.translate(cx + me.x, cy + me.y);
				shots.addFlashes(stage, me, weaponSize(SHIPS[me.shipClass].stats.length), (weapon, shot) =>
					ships.muzzle(myId, me, weapon, shot, true)
				);
				const { sun } = shipLightAt(system, viewX, viewY);
				stage.shotModels.draw(sun.from, colorLeft(sun));
				stage.blasts.draw();
				stage.lights.draw();
			};
			const showWeapons = !covered && !port && !held;
			if (!camera && showWeapons) zoomed(drawWeapons);
			if (!camera && !inHyperspace && !inPort) rocks += scene.drawFront(viewX, viewY, w, h, near);
			if (layer) layer.begin(dpr);
			drawGas(true);
			drawRings(pings.waves, []);
			if (camera && layer) layer.draw(camera);
			if (camera && showWeapons) projectEffects(drawWeapons);
			if (gasShown && !covered) projectEffects(drawWeather);
			if (camera && !inPort)
				rocks += scene.asteroids.draw(me.x, me.y, w, h, true, camera, occluders);
			if (anomaly) {
				const bending = anomaly;
				const { id } = bending;
				if (id !== 'echo' && id !== 'whale')
					zoomed(() => anomalies?.draw(id, bending, anomalyAge, cx, cy, wide, tall));
			} else if (lost && crackNow && !peril && !camera) {
				const { anomaly: crack, age } = crackNow;
				zoomed(() => anomalies?.draw(crack.id, crack, age, cx, cy, wide, tall));
			}
			if (perilOver) drawPeril();
			if (lost && (peril || perils.burning))
				projectEffects(() => {
					stage.translate(cx, cy);
					const now = { seconds: time.now() / 1000, fine: 1 / markZoom, calm: isCalm() };
					perilLooks?.drawOver(peril, me, lengthOf(me), perils.burning, now);
				});
			if (showroom.now)
				try {
					showing.draw(showroom.now, () => scene.drawSky(viewX, viewY, w, h));
				} catch (error) {
					// A showroom that can't be drawn mustn't stop the game with it.
					showroom.now = null;
					console.error(error);
				}
			lodes = inHyperspace || inPort ? [] : lodesFound();
			if (lodes.length) drawLodes(marks, lodes, onScreen, scaleAt, palette.fuel);
			if (!covered && !inHyperspace && !port && !held)
				beacons.drawNames(marks, onScreen, scaleAt, myId, palette);
			if (!covered && !inHyperspace && !port && !held)
				signals.drawNames(marks, onScreen, scaleAt, palette);
			flags.step(dt);
			if (!covered && !inHyperspace && !port && !held)
				flags.draw(marks, (id) => cockpitAt(id, onScreen), isCalm());
			const inView = () => ({
				columns,
				rows,
				asteroids: rocks,
				particles: effects.count,
				zoom: markZoom,
				shipLength: statsOf(ownShip).length * markZoom
			});
			if (resting) {
				stats.end(inView, connection);
				fps = stats.summary.fps;
				frame = requestAnimationFrame(loop);
				return;
			}

			const bars = hudBars(palette);
			const meters = hudMeters(palette);
			const layout = hudLayout(w, h, bars, meters);
			const hudSize = layout.scale;
			const garbled = !isCalm() && !inPort && malfunctions.interference > 0;
			if (garbled) garble(marks);
			marks.save();
			marks.translate(w, 0);
			marks.scale(hudSize, hudSize);
			marks.translate(-w, 0);
			if (!inHyperspace && !inPort) showRadar(marks, palette, w, dt);
			const hud = drawHud(marks, palette, w, now, bars, meters, layout, inPort);
			marks.restore();
			const right = Math.round((w - hud.left) * hudSize);
			if (right !== hudRight) hudRight = right;
			const boxes = hud.boxes.map(({ part, x, y, width, height }) => ({
				part,
				x: Math.round(w - (w - x) * hudSize),
				y: Math.round(y * hudSize),
				width: Math.round(width * hudSize),
				height: Math.round(height * hudSize)
			}));
			if (JSON.stringify(boxes) !== JSON.stringify(hudBoxes)) hudBoxes = boxes;
			const plotted = Math.min(
				jump?.plotProgress ?? 0,
				jump?.returns ? 1 : spare && spare.system === jump?.to ? spare.scene.progress : 0
			);
			const gaugeRoom = {
				left: HUD_GAP,
				right: w - right - HUD_GAP * 2,
				top: Math.max(h * 0.2, events.area ? events.area.y + events.area.height + HUD_SEAM : 0),
				middle: w / 2,
				tall: h
			};
			const gauge = inPort
				? null
				: jumpGauge.draw(
						marks,
						{
							jump,
							course: port || death ? null : course,
							later: jump && jump.to !== course ? 0 : legs.length - 1,
							plotted,
							away: () => distanceToJumpRange(system, me, jumpDistanceOf(ownShip), heavyAround()),
							garbling: garblingNow()
						},
						gaugeRoom,
						hudSize,
						palette,
						now / 1000,
						isCalm()
					);
			const roomy = gaugeFits(gaugeRoom);
			const destination =
				!inPort &&
				!gauge &&
				(dissonance.drawTitle(marks, placeDestination(gaugeRoom), palette, isCalm()) ||
					(jump && drawJumpDestination(marks, jump, gaugeRoom, palette)));
			const told = destination || (jump && !jump.gated && roomy);
			const hints = told ? 0 : drawHints(marks, palette, w, h, roomy);
			const left = w - (w - hud.left) * hudSize;
			const column = { x: left, y: 0, width: w - left, height: hud.bottom * hudSize };
			if (garbled) {
				ungarble(marks);
				if (!distorted) drawInterference(marks, column, malfunctions.interference, palette.muted);
			}
			if (distorted) distort(marks, column, malfunctions.distortion, now / 1000, palette.muted);
			// After the interference, as these have to stay readable.
			const icons = Math.min(effectsNow.length, w < 640 ? 2 : 6) * EFFECT_ICON;
			const besides = Math.max(buttonsWidth + 4, w < 640 ? icons : icons + 12);
			if (!inHyperspace) announceArrivals();
			if (!inHyperspace) passBeacons();
			if (radio.caller && callerGone(radio.caller)) radio.endHail();
			watchCombat();
			watchChannel();
			events.draw(
				marks,
				{
					left: HUD_GAP,
					right: w - right - besides - HUD_GAP * 2,
					top: HUD_GAP,
					middle: w / 2,
					most: w < 640 ? 3 : undefined
				},
				palette,
				isCalm()
			);
			const corner = w >= RADIO_CORNER;
			radio.draw(
				marks,
				{
					left: HUD_GAP,
					// On a phone the instruments end well above the box.
					right: corner ? w / 2 - SLOTS_ROOM : w - (w < 640 ? 0 : right) - HUD_GAP,
					middle: corner ? 0 : w / 2,
					bottom: h - (corner ? (boxed ? 8 : barHeight) : floorOf() + hints) - HUD_GAP
				},
				palette,
				isCalm()
			);
			const { answer } = radio;
			if (JSON.stringify(answer) !== JSON.stringify(answerAt)) answerAt = answer;
			if (!covered && !inHyperspace && !port)
				pointOutOfView(
					marks,
					palette,
					onScreen,
					{ width: w, height: h, bottom: h - floorOf() - hints },
					[
						{ x: w - right, y: 0, width: right, height: hud.bottom * hudSize },
						// The buttons beside the instruments.
						{ x: w - right - besides, y: 0, width: besides, height: HUD_GAP + 40 },
						...(gauge ? [gauge] : [])
					]
				);
			onMessage =
				!!pointer &&
				(speakerAt(pointer.x, pointer.y) !== null ||
					onBobber(pointer.x, pointer.y) ||
					(panel !== 'system' && beaconAt(pointer.x, pointer.y) !== null));
			if (showroom.now) {
				// The readouts are under the window as well, and would show through where a showroom is.
				const { shown } = showroom.now;
				const edge = overlay.getBoundingClientRect();
				marks.clearRect(shown.left - edge.left, shown.top - edge.top, shown.width, shown.height);
			}
			stats.end(inView, connection);
			fps = stats.summary.fps;
			if (snapWanted) {
				snapWanted = false;
				saveScreenshot();
			}

			frame = requestAnimationFrame(loop);
		});
		return () => {
			cancelAnimationFrame(frame);
			log.close();
			canvas?.removeEventListener('webglcontextlost', onLost);
			socket.close();
			scene.dispose();
			chaseLayer?.dispose();
			spare?.scene.dispose();
			hyperspace.dispose();
			ships.dispose();
			helmetPictures.dispose();
			effects.dispose();
			stage.dispose();
		};
	}

	onMount(() => {
		const early = takeEarlyStart();
		if (trial || sandbox || early) startGame();
		else if (account && rights.play && options.current.autoLoad && !returned) loadWanted = true;
		return () => {
			clearTimeout(serverWait);
			options.flush();
			unload?.();
			stopDrawing?.();
		};
	});
</script>

<svelte:window
	onpagehide={() => options.flush()}
	onkeydown={onWindowKey}
	onpopstate={onHistory}
	onpointerup={onTouched}
	onkeyup={onTouched}
/>

{#snippet savingNotice(docked: boolean)}
	<SavingNotice
		unread={saving === 'unread'}
		foot={barHeight + (slotsShown ? slotsHeight : 0)}
		{docked}
		onreconnect={() => {
			reconnect();
			focusGame();
		}}
	/>
{/snippet}

<div
	bind:this={view}
	data-pad={pad.active || undefined}
	onfullscreenchange={() => (full = document.fullscreenElement === view)}
	class={[
		'game-ui flex flex-col overflow-hidden',
		!boxed && 'bg-black',
		full
			? 'fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none border-0 p-0'
			: small
				? 'relative'
				: 'relative h-full'
	]}
	style:height={boxed ? `calc(max(65vh, 20rem) + ${barHeight}px)` : null}
	style:--game-foot={boxed ? null : `${barHeight}px`}
>
	<div
		class={[
			'absolute inset-0',
			boxed &&
				'overflow-hidden border border-border-faint bg-black focus-within:border-orb-highlight'
		]}
		style:bottom={boxed ? `${barHeight}px` : null}
		inert={menuOpen || !!eventShown}
	>
		<canvas
			bind:this={canvas}
			tabindex="0"
			aria-label="Orbital Velocity game view"
			class={[
				'absolute inset-0 block h-full w-full touch-manipulation outline-none',
				options.current.pixelated && '[image-rendering:pixelated]',
				casting || commandGrid.open
					? 'cursor-crosshair'
					: onMessage
						? 'cursor-pointer'
						: panel === 'system' && 'cursor-grab active:cursor-grabbing'
			]}
			onclick={onClick}
			onpointerdown={startDrag}
			onpointermove={moveDrag}
			onpointerup={endDrag}
			onpointercancel={() => (drag = held = panFrom = null)}
			onpointerleave={() => (pointer = panFrom = null)}
			ondblclick={onDoubleClick}
			oncontextmenu={openSpaceMenu}
			onwheel={onWheel}
			onkeydown={(e) => onKey(e, true)}
			onkeyup={(e) => onKey(e, false)}
			onblur={releaseKeys}
		></canvas>
		{#if hudRight}
			<div
				bind:clientWidth={buttonsWidth}
				class="absolute top-2.5 flex gap-2"
				style:right="{hudRight + HUD_GAP}px"
			>
				{#if rights.accounts}
					<UserCount onclick={() => press(() => togglePanel('users'))} />
				{/if}
				{#if rights.admin}
					<IssueCount onclick={() => press(() => togglePanel('issues'))} />
				{/if}
				{#if rights.edit}
					<button
						class="game-btn-secondary game-btn-icon game-tone-admin hidden sm:inline-flex"
						aria-label="Reload"
						title="Reload the page"
						onclick={() => location.reload()}
					>
						<svg
							class="size-4"
							viewBox="0 0 16 16"
							fill="none"
							stroke="currentColor"
							stroke-width="1.75"
							aria-hidden="true"
						>
							<path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9L13.5 5.7M13.5 1.8v3.9H9.6" />
						</svg>
					</button>
					<button
						type="button"
						class="game-btn-secondary game-btn-icon game-tone-admin"
						aria-label="Chase camera"
						aria-pressed={chase}
						title={chase ? 'Switch to isometric view' : 'Switch to chase camera'}
						onclick={() =>
							press(() => {
								chase = !chase;
								chaseFrame = null;
								if (!chase) chaseLayer?.dispose();
							})}
					>
						<svg
							class={['size-4', chase && 'text-white']}
							viewBox="0 0 16 16"
							fill="none"
							stroke="currentColor"
							stroke-width="1.4"
							stroke-linejoin="round"
							aria-hidden="true"
						>
							<path d="M8 2 2 12l6-2 6 2L8 2ZM5.5 14h5" />
						</svg>
					</button>
				{/if}
				<button
					class="game-btn-secondary game-btn-icon"
					aria-label="Screenshot"
					title="Save the view as a picture"
					onclick={() => press(() => (snapWanted = true))}
				>
					<svg class="size-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
						<path
							fill-rule="evenodd"
							d="M5.5 2h5L12 4h3v10H1V4h3zM8 5.5a3.25 3.25 0 1 0 0 6.5 3.25 3.25 0 0 0 0-6.5zM8 7a1.75 1.75 0 1 1 0 3.5A1.75 1.75 0 0 1 8 7z"
						/>
					</svg>
				</button>
				{#if header && !full}
					{@const label = header.hidden ? 'Show header' : 'Hide header'}
					<button
						class={[
							'game-btn-secondary game-btn-icon',
							header.hidden ? 'inline-flex' : 'hidden md:inline-flex'
						]}
						aria-label={label}
						title={label}
						onclick={header.toggle}
						><span aria-hidden="true">{header.hidden ? '▼' : '▲'}</span></button
					>
				{/if}
			</div>
		{/if}
		{#if effectsNow.length && hudRight}
			<div class="absolute top-14" style:right="{hudRight + HUD_GAP}px">
				<EffectIcons effects={effectsNow} />
			</div>
		{/if}
		<canvas
			bind:this={overlay}
			aria-hidden="true"
			class="pointer-events-none absolute inset-0 h-full w-full"
		></canvas>
		{#if sandbox && padTest.shown}<PadTest />{/if}
		{#if !deathReport}
			<HudButtons
				boxes={hudBoxes}
				titles={hudTitles}
				tips={hudTips}
				onpress={pressInstrument}
				onwheel={onWheel}
			/>
		{/if}
		{#if answerAt && !port && !inHyperspace && panel !== 'hail'}
			<div
				class={[
					'absolute flex -translate-x-full -translate-y-1/2 gap-1',
					answerAt.beside ? 'flex-col' : 'flex-row-reverse'
				]}
				style:left="{answerAt.x}px"
				style:top="{answerAt.y}px"
			>
				<button class="game-btn-primary game-btn-small" onclick={() => press(answerHail)}
					>Answer hail</button
				>
				<button
					class="game-btn-secondary game-btn-small"
					onclick={() => press(() => radio.endHail())}>Ignore</button
				>
			</div>
		{/if}
		{#if slotsShown}
			<div
				bind:clientHeight={slotsHeight}
				{@attach scrambleText(() => (slotsDead ? DEAD_TEXT : 1 - malfunctions.distortion))}
				class="pointer-events-none absolute inset-x-0"
				style:bottom="{boxed ? 8 : barHeight}px"
			>
				{#if commander}
					<CommandBar
						open={commandGrid.open}
						dead={slotsDead}
						ontoggle={() => press(toggleGrid)}
					/>
				{/if}
				<SecondaryBar
					dead={slotsDead}
					glitches={!isCalm()}
					slots={slotsNow}
					craft={craftNow}
					gear={gearShip || minesAside ? gearOn : null}
					gearKeyed={gearShip}
					gearName={gearMines ? 'Mining mode' : 'Salvage gear'}
					ongear={() => press(toggleGear)}
					onpress={pressSlot}
				/>
			</div>
		{/if}
		{#if trouble}
			<p class="absolute inset-x-4 top-1/2 m-0 text-center text-white" role="alert">{trouble}</p>
		{/if}
		{#if !port && !mapOpen && (!panel || panel === 'sandbox')}
			<JobClock missions={missionsNow} />
			{#if bout && inArena}
				<ArenaBoutLine {bout} next={waveIn} onleave={() => press(() => void leaveArena())} />
			{/if}
		{/if}
		{#if localMapOpen}
			<LocalMap
				name={system.name}
				across={systemWidth(system)}
				read={() => radarView(true)}
				right={hudRight + HUD_GAP}
				bottom={floorOf() + 8}
				onpick={pickOnMap}
				onmenu={offerSpot}
				onclose={toggleLocalMap}
				below={rights.admin ? sensorBox : undefined}
			/>
			{#snippet sensorBox()}
				<SensorBox
					on={senses}
					noisy={simulatedStatic}
					changed={simulatedStatic || Object.keys(simulated).length > 0}
					onset={(id, on) => press(() => (simulated[id] = on))}
					onnoise={(on) => press(() => (simulatedStatic = on))}
					onreset={() =>
						press(() => {
							simulated = {};
							simulatedStatic = false;
						})}
				/>
			{/snippet}
		{/if}
		{#if options.current.metrics && frameStats && !menuOpen && !localMapOpen && !targetsOpen && panel !== 'options' && panel !== 'controls'}
			{@const row = hudBoxes.find(({ part }) => part === 'performance')}
			{#if row}
				<PerformanceWindow
					stats={frameStats}
					at={{ right: hudRight + HUD_GAP, top: row.y, bottom: floorOf() + 8 }}
					onoptions={() => showOptions('graphics')}
				/>
			{/if}
		{/if}
		{#if targetsOpen}
			<TargetList
				list={targetables}
				right={hudRight + HUD_GAP}
				top={hudBoxes.find(({ part }) => part === 'target')?.y ?? HUD_GAP}
				onmenu={offerTarget}
				onclose={closeTargets}
			/>
		{/if}
		{#if spaceMenu && !port}
			<SpaceMenu {...spaceMenu} onclose={closeSpaceMenu} />
		{/if}
		{#if radial && !port}
			<RadialMenu bind:this={radialMenu} {...radial} onclose={closeRadial} />
		{/if}
	</div>
	<div
		class={[
			'pointer-events-none relative min-h-0 flex-1 *:pointer-events-auto',
			menuOpen && panel && 'z-20'
		]}
		inert={(menuOpen && !panel) || !!eventShown}
	>
		{#if deathReport && !menuOpen}
			<DeathWindow
				ship={shipNameOf(ownShip)}
				report={deathReport}
				preview={drawPreview}
				pod={deathReport.pod}
				internals={deathReport.internals}
				without={WRECKED_INTERNALS}
				cost={deathReport.cost}
				aside={panel === 'sandbox'}
				covered={mapOpen || (!!panel && panel !== 'sandbox')}
				port={deathReport.place?.port.name ?? null}
				away={deathReport.place && deathReport.place.system !== system
					? deathReport.place.system.name
					: null}
				last={!!deathReport.place?.last}
				rerouted={!!deathReport.rerouted}
				friendly={deathReport.friendly && {
					port: deathReport.friendly.port.name,
					system: deathReport.friendly.system.name,
					jumps: deathReport.friendly.jumps
				}}
				{returning}
				volume={options.current.flightMusic}
				muted={music.muted}
				onmusic={(playing) => music.hush(playing)}
				onrespawn={() => respawn()}
				onpick={(friendly) => returnTo(friendly ? (deathReport?.friendly ?? null) : null)}
				onhere={rights.admin && deathReport.place ? () => respawn(true) : undefined}
			/>
		{/if}
		{#if sandbox && sandboxOff && !panel && !port && !menuOpen && !mapOpen && loading === null}
			<button
				class="game-btn-secondary game-btn-icon game-sandbox-open"
				aria-label="Expand the Sandbox window"
				title="Expand the Sandbox window"
				onclick={() => press(toggleSandbox)}
			>
				<svg
					viewBox="0 0 16 16"
					class="size-4 fill-none stroke-current stroke-2"
					aria-hidden="true"
				>
					<path d="M9.5 2.5h4v4M13.5 2.5 9 7M6.5 13.5h-4v-4M2.5 13.5 7 9" />
				</svg>
			</button>
		{/if}
		{#if panel === 'how-to-play'}
			<HowToPlay onclose={() => press(() => togglePanel('how-to-play'))} />
		{:else if panel === 'codex'}
			{#key codexStart}
				{#if !loadHidden || loadingScreen.phase === 'black'}
					<Late load={SCREENS.codex} onclose={() => press(() => togglePanel('codex'))}>
						{#snippet children(Codex)}
							<Codex
								admin={rights.admin}
								creator={rights.text || rights.tune}
								local={rights.edit}
								comments={rights.play}
								start={codexStart}
								current={system}
								{explored}
								beaten={Object.keys(holdings.cards.beaten)}
								preview={drawCodexShip}
								previewWeapon={drawWeapon}
								previewCaptain={drawCaptainShip}
								onrelease={focusGame}
								onmove={(search) => (codexQuery = search)}
								onclose={() => press(() => togglePanel('codex'))}
							/>
						{/snippet}
					</Late>
				{/if}
			{/key}
		{:else if shipView}
			{#key shipView}
				<Late
					load={SCREENS.ships}
					cover={COVERS['ship-catalog']}
					onclose={() => press(() => (panel = null))}
				>
					{#snippet children(ShipLineup, cover)}
						<ShipLineup
							{cover}
							admin={rights.admin}
							view={shipView}
							onview={mayOpen('ship-classes') ? showShips : undefined}
							onclose={() => press(() => (panel = null))}
						/>
					{/snippet}
				</Late>
			{/key}
		{:else if panel === 'objects'}
			<Late
				load={SCREENS.objects}
				cover={COVERS.objects}
				onclose={() => press(() => togglePanel('objects'))}
			>
				{#snippet children(ObjectLineup, cover)}
					<ObjectLineup {cover} onclose={() => press(() => togglePanel('objects'))} />
				{/snippet}
			</Late>
		{:else if panel === 'outfitting'}
			<Late
				load={SCREENS.outfitting}
				cover={COVERS.outfitting}
				onclose={() => press(() => togglePanel('outfitting'))}
			>
				{#snippet children(OutfitGuide, cover)}
					<OutfitGuide {cover} onclose={() => press(() => togglePanel('outfitting'))} />
				{/snippet}
			</Late>
		{:else if panel === 'helmets'}
			<Late load={SCREENS.helmets} onclose={() => press(() => togglePanel('helmets'))}>
				{#snippet children(HelmetGuide)}
					<HelmetGuide onclose={() => press(() => togglePanel('helmets'))} />
				{/snippet}
			</Late>
		{:else if panel === 'changes'}
			<Late load={SCREENS.changes} onclose={() => press(() => togglePanel('changes'))}>
				{#snippet children(ChangeLog)}
					<ChangeLog onclose={() => press(() => togglePanel('changes'))} />
				{/snippet}
			</Late>
		{:else if panel === 'server'}
			<Late load={TOOLS.server} onclose={() => press(() => togglePanel('server'))}>
				{#snippet children(ServerStatus)}
					<ServerStatus onclose={() => press(() => togglePanel('server'))} />
				{/snippet}
			</Late>
		{:else if panel === 'issues'}
			<Late load={TOOLS.issues} onclose={() => press(() => togglePanel('issues'))}>
				{#snippet children(AdminIssues)}
					<AdminIssues onclose={() => press(() => togglePanel('issues'))} />
				{/snippet}
			</Late>
		{:else if panel === 'users'}
			<Late load={TOOLS.users} onclose={() => press(() => togglePanel('users'))}>
				{#snippet children(AdminUsers)}
					<AdminUsers onclose={() => press(() => togglePanel('users'))} />
				{/snippet}
			</Late>
		{:else if panel === 'status' && shipNow}
			{@const now = shipNow}
			<div
				role="presentation"
				onkeydown={onStatusKey}
				{@attach scrambleText(() => condition.parts.internals)}
			>
				<Late load={SCREENS.status} onclose={() => press(() => (panel = null))}>
					{#snippet children(ShipStatus)}
						<ShipStatus
							pilot={nameOf(myId)}
							labels={online?.find(({ id }) => id === myId)?.labels ?? []}
							admin={rights.admin}
							ship={ownShip}
							holdings={{ ...holdings, missions: missionsNow }}
							log={captainsLog}
							{now}
							bind:tab={statusTab}
							current={system}
							{refused}
							oncourse={courseTo}
							onabandon={(id) => ask({ type: 'mission', abandon: id })}
							onforget={(id) => ask({ type: 'note', forget: id })}
							onpin={(id, on) => ask({ type: 'note', pin: id, on })}
							modes={fireModes}
							onmode={setFireMode}
							landed={!!port && sellsAmmo(port)}
							onrearm={rearm}
							{escorts}
							order={escortOrder}
							onorder={setEscortOrder}
							formation={options.current.formation}
							discipline={options.current.discipline}
							onformation={(changes) => options.change(changes, false)}
							comms={options.current.comms}
							oncomms={setComms}
							ondismiss={dismissEscort}
							onrevive={(id) => ask({ type: 'escort', revive: id })}
							onjettison={jettison}
							onrelease={(id) => ask({ type: 'tribute', port: id, step: 'release' })}
							onhelmet={(helmet) => ask({ type: 'helmet', helmet })}
							ontitle={(title) => ask({ type: 'title', title })}
							oncountry={(country) => ask({ type: 'country', country })}
							onwear={(wear, on) => ask({ type: 'cosmetic', wear, on })}
							onseat={(id) => ask({ type: 'crew', seat: id })}
							onrest={(id) => ask({ type: 'crew', rest: id })}
							preview={drawDressed}
							diagram={drawDiagram}
							ongift={giftCredits}
							onoptions={() => press(() => togglePanel('options'))}
							oncontrols={() => press(() => togglePanel('controls'))}
							onclose={() => press(() => (panel = null))}
						/>
					{/snippet}
				</Late>
			</div>
		{:else if panel === 'online'}
			<OnlinePilots
				pilots={started ? online : titleOnline}
				myId={started ? myId : (account?.id ?? '')}
				connected={started ? status === 'open' : titleOnline !== null}
				onclose={() => press(() => (panel = null))}
			/>
		{:else if panel === 'report'}
			<ReportIssue context={reportContext} onclose={() => press(() => (panel = null))} />
		{:else if panel === 'beacon' && beaconOpen}
			{@const { beacon, x, y } = beaconOpen}
			<BeaconWindow
				{beacon}
				mine={beacon?.by === myId}
				admin={rights.admin}
				onleave={(text) => {
					ask({ type: 'beacon', leave: text, x, y });
					closeBeacon();
				}}
				onremove={(id) => {
					ask({ type: 'beacon', remove: id });
					closeBeacon();
				}}
				onclose={closeBeacon}
			/>
		{:else if panel === 'hail' && hail}
			{@const answered = hail}
			<Late load={SCREENS.hail} onclose={() => press(() => (panel = null))}>
				{#snippet children(HailWindow)}
					<HailWindow
						hail={answered}
						known={knownAs(answered.id)}
						fighting={inCombat}
						{loot}
						languages={holdings.languages}
						notes={holdings.notes}
						day={holdings.day}
						why={answered.offer ? cantTake({ ship: ownShip, ...holdings }, answered.offer) : null}
						picture={drawHailed}
						onaccept={(id) => answerOffer(id, true)}
						ondecline={(id) => answerOffer(id, false)}
						oncapture={tryCapture}
						onkeep={writeDownHail}
						onclose={() => press(() => (panel = null))}
					/>
				{/snippet}
			</Late>
		{:else if panel === 'merchant'}
			<Late load={SCREENS.merchant} onclose={() => press(() => (panel = null))}>
				{#snippet children(MerchantWindow)}
					<MerchantWindow
						name={merchant.name}
						ship={SHIPS[merchant.ship].name}
						helmet={merchant.helmet}
						cosmetics={holdings.cosmetics}
						credits={holdings.credits}
						freeShops={gameRules.freeShops}
						{refused}
						flown={shipClass}
						picture={drawFitting}
						onbuy={(buy) => ask({ type: 'cosmetic', buy })}
						onwear={(wear, on) => ask({ type: 'cosmetic', wear, on })}
						onclose={() => press(() => (panel = null))}
					/>
				{/snippet}
			</Late>
		{:else if panel === 'music'}
			<Late load={SCREENS.music} onclose={() => press(() => (panel = null))}>
				{#snippet children(MusicPlayer)}
					<MusicPlayer
						{music}
						volume={options.current[musicLevel]}
						onvolume={(level) => options.change({ [musicLevel]: level })}
						ontune={tuneRadio}
						onclose={() => press(() => (panel = null))}
					/>
				{/snippet}
			</Late>
		{:else if panel === 'options' || panel === 'controls'}
			<OptionsPanel
				{options}
				tab={panel === 'controls' ? 'controls' : optionsTab}
				ontab={showOptions}
				stats={loading === null ? frameStats : null}
				copiesOf={account?.copies && !trial && !sandbox ? account.id : null}
				onrelease={focusGame}
				onclose={() => press(() => (panel = null))}
			/>
		{:else if panel === 'ship'}
			{#if rights.edit}
				<div class="game-tone-admin contents">
					<Late load={TOOLS.tuner}>
						{#snippet children(ShipTuner)}
							<ShipTuner
								{shipClass}
								onswap={(id) => swapShip(id, true)}
								onrelease={focusGame}
								onburn={(on) => (showBurning = on)}
								faction={triedFaction}
								onfaction={(id) => (triedFaction = id)}
								onclose={() => press(() => (panel = null))}
							/>
						{/snippet}
					</Late>
				</div>
			{/if}
		{:else if panel === 'sandbox'}
			<Late load={TOOLS.sandbox} onclose={() => press(toggleSandbox)}>
				{#snippet children(SandboxPanel)}
					<SandboxPanel
						scene={sandboxNow}
						pilot={{ ...holdings, escorts, bits: sandboxNow?.pilot.bits ?? [] }}
						oncondition={setCondition}
						onpilot={(change) => void changeSandbox({ do: 'pilot', ...change })}
						now={sandboxCounts}
						{time}
						onrun={(order) => press(() => runAhead(order))}
						onsend={(command) => press(() => void changeSandbox(command))}
						others={players.length - 1}
						onjoin={(command) =>
							press(
								() =>
									void changeSandbox({
										do: 'join',
										x: Math.round(me.x),
										y: Math.round(me.y),
										...command
									})
							)}
						onspawn={(spawn) => press(() => spawnShips([{ do: 'spawn', ...spawn }]))}
						onkill={(which) => press(() => spawnShips([{ do: 'kill', which }]))}
						onchange={() => (panel = 'shipyard')}
						onrepair={() => press(repairFully)}
						onjump={() => press(tryJump)}
						ondestroy={(pod) => press(() => destroyOwn(pod))}
						onoutfit={() => (panel = 'outfitter')}
						onclose={() => press(toggleSandbox)}
					/>
				{/snippet}
			</Late>
		{:else if panel === 'shipyard' && rights.test}
			<GameWindow
				title="Change ship"
				kicker={sandbox ? 'Sandbox' : 'Tester'}
				tone="tester"
				size="full"
				flush
				onclose={() => press(() => (panel = null))}
			>
				<Late load={SCREENS.shipyard}>
					{#snippet children(Shipyard)}
						<Shipyard
							current={ownShip.shipClass}
							port={null}
							own={ownShip}
							{holdings}
							preview={drawPreview}
							onswap={(id) => {
								swapShip(id, true);
								press(() => (panel = null));
							}}
							tests={{
								onpick: (test, fit) => {
									flyTestShip(test, fit);
									press(() => (panel = null));
								},
								cycling,
								oncycle: setCycling,
								specials: rights.admin
							}}
						/>
					{/snippet}
				</Late>
			</GameWindow>
		{:else if panel === 'outfitter'}
			<GameWindow
				title="Outfitter"
				kicker="Sandbox"
				size="full"
				flush
				onclose={() => press(() => (panel = 'sandbox'))}
			>
				<Late load={SCREENS.outfitter}>
					{#snippet children(Outfitter)}
						<Outfitter
							ship={ownShip}
							port={null}
							{holdings}
							outline={outlineShip}
							previewWeapon={drawWeapon}
							onfit={refitFree}
						/>
					{/snippet}
				</Late>
			</GameWindow>
		{:else if panel === 'system'}
			<div class="game-tone-admin contents">
				<Late load={TOOLS.system}>
					{#snippet children(EditSystem)}
						<EditSystem
							{system}
							object={target}
							revision={edits}
							here={me}
							bind:tab={editTab}
							onclose={() => press(() => (panel = null))}
							onselect={(object) => {
								aimAt(object);
								focus = object;
							}}
							onedit={() => edits++}
							onrelease={focusGame}
							onasteroids={() => void scene.remakeAsteroids()}
							onadded={(object) => {
								void scene.remakeObjects();
								aimAt(object);
								edits++;
							}}
							landed={port?.id ?? null}
							onremoved={() => {
								target = null;
								focus = null;
								void scene.remakeObjects();
								edits++;
							}}
						/>
					{/snippet}
				</Late>
			</div>
		{/if}
		{#if mapOpen}
			<div role="presentation" onkeydown={onMapKey}>
				{#if isDissonant(system.id)}
					<Late load={SCREENS.dissonantMap} onclose={toggleMap}>
						{#snippet children(DissonantMap)}
							<DissonantMap
								current={system}
								{course}
								explorer={SHIPS[shipClass].career === 'explorer'}
								found={holdings.dissonant.found}
								admin={rights.admin}
								oncourse={(to) => setRoute(to ? [to] : [])}
								onjump={startJump}
								onclose={toggleMap}
							/>
						{/snippet}
					</Late>
				{:else}
					<Late load={SCREENS.map} onclose={toggleMap}>
						{#snippet children(SystemMap)}
							<SystemMap
								current={system}
								{route}
								{stops}
								{legs}
								explored={holdings.visited.includes(FAR_SIDE.system)
									? [...explored, FAR_SIDE.system]
									: explored}
								{charted}
								entrances={holdings.dissonant.found}
								onroute={setRoute}
								onjump={startJump}
								live={rights.admin}
								{elitesAway}
								prices={seenPrices}
								missions={missionsNow}
								notes={holdings.notes}
								languages={holdings.languages}
								licenses={holdings.licenses}
								{shipClass}
								dominated={holdings.dominated}
								day={holdings.day}
								pilots={online?.filter(({ id }) => id !== myId)}
								onskip={rights.test ? jumpToEnd : undefined}
								oncodex={(picked) => {
									if (mapHeld) return;
									toggleMap();
									openCodex({ tab: 'systems', id: picked.id });
								}}
								onpointout={holdMap}
								onmove={() => (mapMovedAt = performance.now())}
								onclose={toggleMap}
							/>
						{/snippet}
					</Late>
				{/if}
			</div>
		{/if}
		<div
			class={[
				'pointer-events-none! absolute inset-0 z-25',
				(mapOpen || panel === 'status' || panel === 'codex' || panel === 'shipyard') &&
					'invisible'
			]}
			inert={panel === 'music'}
			role="group"
			aria-live="polite"
			oncontextmenu={openPortMenu}
		>
			{#key edits}{#if port && intro}
					{@const here = port}
					{#if !menuOpen && !panel && !mapOpen}
						<Late load={SCREENS.intro}>
							{#snippet children(Intro)}
								<Intro
									name={account?.name ?? 'Pilot'}
									place={here.name}
									ship={ownShip}
									credits={holdings.credits}
									bind:step={introStep}
									bind:reply={introReply}
									portrait={(ctx, w, h) => scene.portrait(ctx, here, w, h)}
									preview={drawPreview}
									ondone={finishIntro}
								/>
							{/snippet}
						</Late>
					{/if}
				{:else if locked && !menuOpen}
					{@const sentence = locked}
					<Late load={SCREENS.prison}>
						{#snippet children(PrisonScreen)}
							<PrisonScreen
								{sentence}
								credits={holdings.credits}
								star={system}
								covered={!!panel || !!eventShown || blackout}
								preview={drawPreview}
								{refused}
								onwork={(work) => ask({ type: 'prison', work })}
								onleave={(leave) => ask({ type: 'prison', leave })}
							/>
						{/snippet}
					</Late>
				{:else if port && !menuOpen}
					{@const here = port}
					<Late load={SCREENS.port}>
						{#snippet children(PortScreen)}
							<PortScreen
								port={here}
								freeShops={gameRules.freeShops}
								system={system.name}
								star={system}
								{dice}
								puck={{
									wins: holdings.puckWins,
									match: puckMatch,
									invite: puckInvite,
									note: puckNote,
									connected: status === 'open',
									onaction: (action) => sendToServer({ type: 'puck', ...action })
								}}
								cards={{
									table: cardTable,
									invites: cardInvites,
									asks: cardAsks,
									duel: cardDuel,
									helmet: helmetOf(holdings.helmet, nameOf(myId)),
									onask: (change) => ask({ type: 'cards', ...change }),
									ondone: () => (cardTable = null)
								}}
								arena={{
									me: myId,
									scores: arenaScores,
									result: arenaResult,
									onscores: () => sendToServer({ type: 'arena', scores: true }),
									onenter: askForBout
								}}
								ongamble={(stake, table) => ask({ type: 'gamble', stake, table })}
								onlanguage={meetLanguage}
								onnote={(turn, line) => ask({ type: 'note', turn, line })}
								onheard={(turn) => ask({ type: 'heard', turn })}
								radio={music}
								onmusic={() => press(() => togglePanel('music'))}
								playing={status === 'open' ? online?.length : undefined}
								ononline={() => press(() => togglePanel('online'))}
								ongift={giftCredits}
								volume={options.current.music}
								onvolume={(music) => options.change({ music })}
								crowd={options.current.crowd}
								oncrowd={(crowd) => options.change({ crowd })}
								onlicense={(license) => ask({ type: 'license', license })}
								onpardon={() => ask({ type: 'pardon' })}
								ship={ownShip}
								view={portView}
								ready={loading === null}
								aside={panel === 'system' || panel === 'ship'}
								covered={!!panel || mapOpen || !!eventShown || !!radial || !!spaceMenu}
								portrait={(ctx, ...framing) => scene.portrait(ctx, here, ...framing)}
								globe={(...drawn) => scene.globe(...drawn)}
								preview={drawPreview}
								previewWeapon={drawWeapon}
								diagram={drawDiagram}
								outline={outlineShip}
								{holdings}
								market={market?.port === here.id ? market : null}
								{marketOffline}
								news={missionNews}
								{refused}
								onrefuse={(id) => ask({ type: 'mission', refuse: id })}
								onview={(view) => press(() => (portView = view))}
								onspot={(spot) => (portSpot = spot)}
								onswap={swapShip}
								onhangar={(change) => ask({ type: 'hangar', ...change })}
								onfit={refit}
								onspares={(change) => ask({ type: 'spares', ...change })}
								ontrade={(good, tons) => ask({ type: 'trade', good, tons })}
								onsellfish={() => ask({ type: 'sell-fish' })}
								onround={() => ask({ type: 'round' })}
								name={nameOf(myId)}
								onaccept={(id) => ask({ type: 'mission', accept: id })}
								onabandon={(id) => ask({ type: 'mission', abandon: id })}
								onteststart={(rights.test || rights.admin) && !sandbox
									? (id) => ask({ type: 'mission', test: id })
									: undefined}
								onrearm={rearm}
								others={online?.filter(({ id }) => id !== myId) ?? []}
								hires={hires?.port === here.id ? hires.pilots : []}
								{tank}
								autoFuel={options.current.autoFuel}
								onrefuel={() => ask({ type: 'refuel' })}
								autoAmmo={options.current.autoAmmo}
								onautoammo={(autoAmmo) => {
									options.change({ autoAmmo }, false);
									if (autoAmmo && rearmOf(ownShip).rounds) rearm(null);
								}}
								onautofuel={(autoFuel) => {
									options.change({ autoFuel }, false);
									if (autoFuel) ask({ type: 'refuel' });
								}}
								{escorts}
								onhire={(id, keep) => ask({ type: 'escort', hire: id, keep })}
								onjoin={(id) => ask({ type: 'crew', join: id })}
								onread={(id) => ask({ type: 'mail', read: id })}
								oncopy={(letter) => ask({ type: 'note', letter })}
								onleave={() => press(land)}
							/>
						{/snippet}
					</Late>
				{/if}{/key}
		</div>
	</div>

	<div
		bind:clientHeight={barHeight}
		{@attach scrambleText(() => 1 - malfunctions.distortion)}
		inert={menuOpen || mapHeld || !!eventShown}
		class={[
			menuOpen && (boxed ? 'invisible' : 'hidden'),
			'game-foot pointer-events-none relative flex flex-wrap items-center justify-between gap-2 text-sm *:pointer-events-auto',
			boxed ? 'pt-2' : 'bg-linear-to-t from-black/80 to-transparent px-3 pt-4 pb-2'
		]}
	>
		{#if port && !menuOpen && started && saving !== 'works' && !cutOff && !astray}
			{@render savingNotice(true)}
		{/if}
		<div class="game-text text-base text-orb-subtle">
			{#if account && trial}
				<div class="truncate text-white">New player start, not saved</div>
			{/if}
			{#if sandbox}
				{status === 'open'
					? `${session ? `Sandbox session “${session}”` : 'Sandbox'}, not part of the game${timeNote}${players.length > 1 ? ` · ${players.length} players` : ''}`
					: 'Sandbox, connecting…'}
			{:else if status === 'open' || (!port && !menuOpen)}
				{timeNote.slice(3)}
			{:else if status === 'connecting'}
				Connecting…
			{:else}
				Offline: {statusReason}
			{/if}
		</div>
		<div class={['flex gap-2 select-none sm:hidden', port && 'hidden']}>
			<button class="game-btn-secondary" {@attach hold('left')}>◀</button>
			<button class="game-btn-secondary" {@attach hold('reverse')}>Reverse</button>
			<button class="game-btn-secondary" {@attach hold('thrust')}>Thrust</button>
			<button class="game-btn-secondary" {@attach hold('right')}>▶</button>
		</div>
		<div class={['flex flex-wrap gap-2 select-none sm:hidden', port && 'hidden']}>
			<button class="game-btn-secondary" {@attach hold('fire')}
				>{!gearShip
					? commander
						? 'Grid'
						: 'Fire'
					: gearMines
						? gearOn
							? 'Stop mining'
							: 'Mine'
						: gearOn
							? 'Stow gear'
							: 'Salvage'}</button
			>
			{#if effectsOf(ownShip).afterburner}
				<button class="game-btn-secondary" {@attach hold('boost')}>Boost</button>
			{/if}
			{#if effectsOf(ownShip).coolantFlush}
				<button class="game-btn-secondary" onclick={() => press(flushCoolant)}>Cool</button>
			{/if}
			{#if canFish(ownShip.shipClass)}
				<button class="game-btn-secondary" onclick={() => press(() => castLine())}>Cast</button>
			{/if}
			<button class="game-btn-secondary" onclick={() => press(sendPing)}>Ping</button>
			<button class="game-btn-secondary" onclick={() => press(selectNext)}>Target</button>
			<button class="game-btn-secondary" onclick={hailTarget}>Hail</button>
			<button class="game-btn-secondary" onclick={() => press(askOrLand)}>Land</button>
			<button class="game-btn-secondary" onclick={startJump}>Jump</button>
			<button class="game-btn-secondary" onclick={() => openRadial(false)}>More</button>
		</div>
		<div class="flex flex-wrap justify-end gap-2">
			<button
				class="game-btn-secondary"
				aria-pressed={panel === 'status'}
				title={padWords('How your ship is doing, its weapons, cargo and missions (C)')}
				onclick={() => press(() => toggleStatus('ship'))}>Status</button
			>
			<button
				class="game-btn-secondary"
				title={padWords('Everything there is to look up about the game (F1)')}
				onclick={() => press(() => openCodex())}>Codex</button
			>
			{#if rights.test}
				<button
					class="game-btn-secondary game-tone-tester"
					aria-pressed={panel === 'report'}
					onclick={() => press(() => togglePanel('report'))}
					>{reportDraft.started ? 'Continue report' : 'Report issue'}</button
				>
			{/if}
			<button class="game-btn-secondary" onclick={openMenu}>Menu</button>
		</div>
		<p
			class={[
				'm-0 w-full text-center text-xs text-orb-subtle 2xl:absolute 2xl:inset-x-0 2xl:pointer-events-none',
				boxed ? '2xl:bottom-3' : '2xl:bottom-5'
			]}
		>
			Orbital Velocity v{VERSION}
		</p>
	</div>
	{#if spaceMenu && port}
		<div class="absolute inset-0 z-35" style:bottom={boxed ? `${barHeight}px` : null}>
			<SpaceMenu {...spaceMenu} onclose={closeSpaceMenu} />
		</div>
	{/if}
	{#if radial && port}
		<div
			class="absolute inset-0 z-35 bg-(--game-scrim)"
			style:bottom={boxed ? `${barHeight}px` : null}
		>
			<RadialMenu bind:this={radialMenu} {...radial} onclose={closeRadial} />
		</div>
	{/if}
	{#if eventShown}
		{#key eventShown.id}
			<div class="absolute inset-0 z-40">
				<EventDialog event={eventShown} refused={eventRefused} onpick={answerEvent} />
			</div>
		{/key}
	{/if}
	<div
		class={[
			'pointer-events-none absolute inset-0 z-45 bg-black',
			!isCalm() && 'transition-opacity duration-[1.4s]',
			!blackout && 'opacity-0'
		]}
		aria-hidden="true"
	></div>
	{#if sandbox && !started}
		<div class="absolute inset-0 z-10 flex items-center justify-center bg-black p-4">
			{#if trouble}
				<p class="m-0 text-center text-white" role="alert">{trouble}</p>
			{/if}
		</div>
	{:else if menuOpen}
		<MainMenu
			bind:this={mainMenu}
			items={menuItems}
			view={viewChoices}
			graphics={graphicsChoices}
			header={full ? null : header}
			changes={pageItem('changes')}
			codex={pageItem('codex')}
			{started}
			loading={loadHidden}
			starting={startWhenReady}
			note={started
				? 'The game keeps going while the menu is open.'
				: account && !rights.play
					? 'Your account needs approval to play the alpha.'
					: account
						? `Pilot: ${account.name}`
						: 'You need an Orb account and approval to play.'}
			problem={started ? '' : blocked || trouble}
			behind={!!panel}
			bind:online={titleOnline}
			ononline={() => (panel = 'online')}
			calm={options.current.reducedMotion ?? deviceWantsCalm()}
		/>
	{/if}
	{#if sandbox && !menuOpen}
		<SandboxStatusLine
			status={sandboxNow?.status ?? null}
			activity={activity.line}
			entered={activity.entered}
			aside={panel === 'sandbox'}
		/>
	{/if}
	{#if cutOff || astray}
		<ConnectionNotice
			{astray}
			ended={status === 'closed' ? statusReason : null}
			onreconnect={() => {
				reconnect();
				focusGame();
			}}
		/>
	{:else if started && saving !== 'works'}
		{#if !port || menuOpen}{@render savingNotice(false)}{/if}
	{:else if outdated}
		<UpdateNotice
			onlater={() => {
				outdated = false;
				focusGame();
			}}
		/>
	{/if}
	<LoadingScreen {opening} />
</div>
