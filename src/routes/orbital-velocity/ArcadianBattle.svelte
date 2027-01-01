<script module lang="ts">
	/** The last game whose table has been set up on screen. */
	let latest = 0;
</script>

<script lang="ts">
	import { chanceOf } from '$lib/data/orbitalVelocity/arcadian';
	import { ACES, CARDS, HURTS, STANDING } from '$lib/data/orbitalVelocity/arcadianCards';
	import { aboard, CREW } from '$lib/data/orbitalVelocity/crew';
	import {
		BATTLE,
		busyUntil,
		cardIdOf,
		chargeWith,
		costFrom,
		forecastWith,
		jammedIn,
		MANEUVERS,
		opponentIn,
		POSTS,
		problemWith,
		suits,
		WINDOW
	} from '$lib/orbitalVelocity/arcadian';
	import type { PilotHelmet, PilotHoldings, ShipClassId } from '$lib/types/orbitalVelocity';
	import type {
		AceId,
		ArcadianCard,
		BasicOrder,
		BattleEvent,
		BattleOrder,
		BattleSide,
		BattleView,
		CardId,
		CardTable,
		DuelClock,
		DuelEnd,
		ForecastRound,
		Lasting,
		LastingKind,
		ManeuverId,
		PostId
	} from '$lib/types/ovArcadian';
	import { onDestroy, untrack } from 'svelte';
	import ArcadianHowTo from './ArcadianHowTo.svelte';
	import ArcadianScene from './ArcadianScene.svelte';
	import { isCalm } from './graphics';
	import CardPicture from './ui/CardPicture.svelte';
	import HoverTip from './ui/HoverTip.svelte';
	import StarsCard, { gistOf, statsOf, toneOf } from './ui/StarsCard.svelte';
	import Difficulty from './ui/Difficulty.svelte';
	import HelmetView from './ui/HelmetView.svelte';
	import HullBar from './ui/HullBar.svelte';
	import PrizeChance from './ui/PrizeChance.svelte';
	import StatusIcon, { type StatusIconId } from './ui/StatusIcon.svelte';

	interface Props {
		table: CardTable;
		holdings: Pick<PilotHoldings, 'cards' | 'crew'>;
		shipClass: ShipClassId;
		helmet: PilotHelmet;
		refused: string;
		/** How far the turn is in a game with another player. */
		duel: DuelClock | null;
		now: number;
		/** Whether the pilot is waiting for another player's answer to a challenge. */
		asking: (id: string) => boolean;
		onask: (
			change:
				| { orders: BattleOrder[]; discard?: number[] }
				| { maneuver: ManeuverId }
				| { concede: true }
				| { play: string }
				| { challenge: string }
		) => void;
		ondone: () => void;
		onleave: () => void;
		canRepeat: (opponent: string) => boolean;
	}

	let {
		table,
		holdings,
		shipClass,
		helmet,
		refused,
		duel,
		now,
		asking,
		onask,
		ondone,
		onleave,
		canRepeat
	}: Props = $props();

	/** How long each part of a turn is shown, in ms. */
	const PACE = { orders: 900, quiet: 450, landing: 1200, other: 700, captain: 2600, down: 1900 };

	/** The turn on screen, which stays until what happened in it has been shown. */
	let view = $state.raw<BattleView | null>(untrack(() => table.view ?? null));
	let over = $state.raw(untrack(() => table.over ?? null));
	let orders = $state.raw<BattleOrder[]>([]);
	/** The card or order that's picked up, to be put in a round. */
	let held = $state<BattleOrder['card'] | null>(null);
	/** The crew whose shot still wants a round to land in, or to fire until. */
	let aiming = $state<number | null>(null);
	/** The gunner who's being given an order, or null once everyone has one. */
	let active = $state<number | null>(untrack(() => nextGunner([], -1)));
	let hint = $state('');
	let sent = $state(false);
	let playing = $state.raw<{ key: number; events: BattleEvent[] } | null>(null);
	let giving = $state(false);
	let learning = $state(false);
	let hurry = false;
	let wake = () => {};
	let gone = false;

	/** How long the table takes to be set up, in ms, as the styles have it. */
	const SETUP = 2400;
	let setting = $state(false);
	$effect.pre(() => {
		const id = view?.id;
		if (!id || id === latest) return;
		latest = id;
		if (view!.turn || isCalm()) return;
		setting = true;
		const timer = setTimeout(() => (setting = false), SETUP);
		return () => {
			clearTimeout(timer);
			setting = false;
		};
	});

	let opponent = $derived(opponentIn(over ?? view!));
	/** The opponent is another player. */
	let versus = $derived(!!(over ?? view!).rival);
	let chance = $derived(chanceOf(holdings, opponent));
	let last = $derived(playing?.events.at(-1));
	let hull = $derived(last?.hull ?? view?.hull ?? { me: 0, foe: 0 });
	let shield = $derived(last?.shield ?? view?.shield ?? { me: 0, foe: 0 });
	let round = $derived(playing ? playing.events[0].round : null);
	let busy = $derived(sent || !!playing || !!duel?.done.me);
	let choosing = $derived(!!view?.tell && !playing);
	let locked = $derived(busy || !!view?.tell);
	let forecast = $derived(view ? forecastWith(view, orders) : []);
	let after = $derived(view && chargeWith(view, orders));
	let charge = $derived(last?.charge ?? view?.charge ?? 0);
	/** The charge before what's being shown now, so that what was just spent can flash. */
	let before = $state(0);
	/** The card or order under the pointer. */
	let looking = $state<BattleOrder['card'] | null>(null);
	let price = $derived.by(() => {
		const card = held ?? looking;
		const id = card === null ? null : idOf({ card });
		if (locked || !view || !id) return 0;
		return costFrom(view, rowFor(card!) ?? active ?? 0, id);
	});
	let queued = $derived(
		orders.reduce((sum, order) => {
			const id = idOf(order);
			return sum + (id ? costFrom(view!, order.row, id, order.rounds) : 0);
		}, 0)
	);
	let left = $derived(after?.at(-1) ?? charge);

	/** How a block of the charge bar looks: spent and about to be spent, then what's still to come. */
	function chargeBlock(at: number) {
		if (playing) return at < charge ? 'on' : at < before ? 'flash' : undefined;
		if (at < left) return at >= left - price ? 'flash' : at < charge ? 'on' : 'soon';
		return at < left + queued ? 'queued' : undefined;
	}

	const crews = $derived.by(() => {
		const seated = aboard(holdings.crew, shipClass).slice(0, BATTLE.rows - 1);
		return Array.from({ length: BATTLE.rows }, (_, at) => {
			const crew = at ? seated[at - 1] : undefined;
			return crew && CREW[crew].name.split(' ')[0];
		});
	});

	/** Puts a period at the end of a sentence that has nothing there yet. */
	const ended = (text: string) => (/[^.?!]$/.test(text) ? `${text}.` : text);
	const share = (by: number) => `${Math.round(by * 100)}%`;

	/** What each row is called, and what it's better at. */
	const POST: Record<PostId, { name: string; tone: string; about: string }> = {
		captain: {
			name: 'Captain',
			tone: 'var(--game-afterburner)',
			about: `Shots do ${share(BATTLE.posts.power)} more, and captains, crew, dodges, decoys and other tricks cost ${BATTLE.posts.thrift} less when played in this row.`
		},
		guns: {
			name: 'Gunner',
			tone: 'var(--game-afterburner)',
			about: `Shots do ${share(BATTLE.posts.power)} more when played in this row.`
		},
		engineer: {
			name: 'Engineer',
			tone: 'var(--game-shield)',
			about: `Repairs, shields, armor, braces and charge cards do ${share(BATTLE.posts.care)} more when played in this row.`
		},
		comms: {
			name: 'Comms',
			tone: 'var(--game-electronics)',
			about: `Electronic cards cost ${BATTLE.posts.thrift} less when played in this row.`
		}
	};
	const nameOfRow = (row: number) => POST[POSTS[row]].name;

	/** What a gunner has learned from cards in this battle. */
	const learned = (row: number) => {
		const { power, aim, care, thrift } = view!.trained[row];
		return [
			power && `${share(power)} more damage`,
			aim && `${share(aim)} better aim`,
			care && `${share(care)} better repairs and cover`,
			thrift && `orders cost ${thrift} less`
		].filter(Boolean);
	};

	const isFree = (row: number) =>
		!!view &&
		!orders.some((order) => order.row === row) &&
		busyUntil(view, row) < BATTLE.rounds - 1;

	/** Who's free and better at a card than the others, with the captain last, who's good at more than one kind. */
	function rowFor(card: BattleOrder['card']): number | null {
		const id = view && (idOf({ card }) ?? (card as BasicOrder));
		const row = POSTS.findLastIndex((_, at) => id && isFree(at) && suits(at, id));
		return row < 0 ? null : row;
	}

	const idOf = (order: Pick<BattleOrder, 'card'>) => cardIdOf(view!, order);
	const cardOf = (order: Pick<BattleOrder, 'card'>) => {
		const id = idOf(order);
		return id === null ? null : CARDS[id];
	};

	/** An order for a card, landing as soon as it can or in the first round in reach with a target lock. */
	function orderFor(held: BattleOrder['card'], row: number, round: number): BattleOrder {
		const order: BattleOrder = { row, round, card: held };
		const card = cardOf(order);
		if (card?.reach) {
			const [least, most] = card.reach;
			const reach = Array.from({ length: most - least + 1 }, (_, at) => round + least + at);
			order.lands =
				reach.find((at) => at < WINDOW && forecast[at].opening === !!card.power) ?? reach[0];
		}
		if (card?.kind === 'repeater') order.rounds = 1;
		return order;
	}

	/** The rounds that the shot being aimed could land in, or fire until. */
	let targets = $derived.by(() => {
		const order = orders.find(({ row }) => row === aiming);
		const card = order && cardOf(order);
		if (!order || !card || !view) return [];
		const [from, to] = card.reach
			? [order.round + card.reach[0], order.round + card.reach[1]]
			: [order.round, order.round + card.most! - 1];
		return Array.from({ length: to - from + 1 }, (_, at) => from + at).filter(
			(at) => at < WINDOW && (card.reach || !problemWith(view!, orders, aimed(order, at)))
		);
	});

	/** Whether the shot being aimed can go into the next turn, which only shows then. */
	let ahead = $derived(!locked && targets.some((at) => at >= BATTLE.rounds));
	/** The pointer is on the bar that shows the next turn. */
	let peeking = $state(false);

	/** Whether an order still wants a round to land in, or to fire until. */
	const picksRound = (order: BattleOrder) => {
		const card = cardOf(order);
		return !!card?.reach || card?.kind === 'repeater';
	};

	const aimed = (order: BattleOrder, at: number): BattleOrder =>
		order.lands === undefined
			? { ...order, rounds: at - order.round + 1 }
			: { ...order, lands: at };

	/** What's wrong with putting what's held in a square, or null when it fits or nothing is held. */
	const problemAt = (row: number, round: number) =>
		held === null || !view ? null : problemWith(view, orders, orderFor(held, row, round));

	/** The next gunner after a row who's free and still wants an order. */
	function nextGunner(given: BattleOrder[], row: number): number | null {
		if (given.some((order) => cardOf(order)?.alone)) return null;
		const rows = Array.from({ length: BATTLE.rows }, (_, at) => (row + 1 + at) % BATTLE.rows);
		return (
			rows.find(
				(one) =>
					!given.some((order) => order.row === one) &&
					view &&
					busyUntil(view, one) < BATTLE.rounds - 1
			) ?? null
		);
	}

	const nameOf = (card: BattleOrder['card']) => cardOf({ card })?.name ?? NAMES[card as BasicOrder];

	/** Why nobody who's free can do something, or null if someone can. */
	function stuck(card: BattleOrder['card']): string | null {
		if (!view || locked) return null;
		if (active === null) return 'Everyone has an order';
		const kinds = Array.from(
			{ length: BATTLE.rounds * BATTLE.rows },
			(_, at) =>
				problemWith(
					view!,
					orders,
					orderFor(card, Math.floor(at / BATTLE.rounds), at % BATTLE.rounds)
				)?.kind
		);
		if (kinds.includes(undefined)) return null;
		if (kinds.includes('twice')) return 'One of these a turn is the most';
		if (kinds.includes('alone')) return 'It has to be the only order';
		if (kinds.includes('charge')) return 'Not enough charge';
		if (kinds.includes('gun')) return 'No gun round';
		return kinds.includes('jammed') ? 'Jammed' : 'No round left for it';
	}

	/** The rounds nobody has an order for, in which a gunner who's free charges by themselves. */
	let idle = $derived.by(() => {
		const rows = Array<number | null>(BATTLE.rows).fill(null);
		if (!view || playing) return rows;
		const rounds = Array.from({ length: BATTLE.rounds }, (_, at) => at).filter(
			(at) => !orders.some((order) => order.round === at) && !jammedIn(view!, at)
		);
		for (let row = 0; row < BATTLE.rows; row++) {
			if (orders.some((order) => order.row === row)) continue;
			const at = rounds.findIndex((one) => one > busyUntil(view!, row));
			if (at >= 0) [rows[row]] = rounds.splice(at, 1);
		}
		return rows;
	});

	const watch = (card: BattleOrder['card']) => {
		const look = () => (looking = card);
		const away = () => (looking = null);
		return { onpointerenter: look, onpointerleave: away, onfocus: look, onblur: away };
	};

	/** The card on its way to the board. */
	let drag = $state<BattleOrder['card'] | null>(null);
	/** The square it's over, as the row and round in one number, or -1. */
	let under = $state(-1);
	let carried = $state<HTMLElement>();
	/** A click follows when a card is dropped where it came from, and shouldn't do anything. */
	let dropped = false;
	let letGo = () => {};
	let surface = $state<HTMLElement>()!;

	/** Starts dragging a card, or one that's on the board already, once the pointer has moved a little. */
	function grab(start: PointerEvent, card: BattleOrder['card'], from?: BattleOrder) {
		if (locked || start.button || !start.isPrimary) return;
		let { clientX, clientY } = start;
		let frame = 0;
		const squareUnder = () => {
			const square = document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>('.cell');
			const [row, at] = [Number(square?.dataset.row), Number(square?.dataset.at)];
			return square && at < BATTLE.rounds ? row * BATTLE.rounds + at : -1;
		};
		const follow = () => {
			frame = 0;
			if (!carried) return;
			const box = surface.getBoundingClientRect();
			under = squareUnder();
			carried.style.translate = `${clientX - box.left}px ${clientY - box.top}px`;
			carried.style.visibility = 'visible';
		};
		const moved = (event: PointerEvent) => {
			if (event.pointerId !== start.pointerId) return;
			({ clientX, clientY } = event);
			if (drag === null) {
				if (Math.hypot(clientX - start.clientX, clientY - start.clientY) < 6) return;
				if (from) {
					takeBack(from);
					if (orders.includes(from)) return letGo();
				}
				hint = '';
				aiming = null;
				held = drag = card;
				looking = tip = null;
			}
			frame ||= requestAnimationFrame(follow);
		};
		const done = (event: PointerEvent) => {
			if (event.pointerId !== start.pointerId) return;
			const dragged = drag !== null;
			letGo();
			if (!dragged) return;
			({ clientX, clientY } = event);
			const at = event.type === 'pointerup' ? squareUnder() : -1;
			dropped = true;
			setTimeout(() => (dropped = false));
			if (at >= 0) place(Math.floor(at / BATTLE.rounds), at % BATTLE.rounds);
			held = null;
		};
		letGo = () => {
			cancelAnimationFrame(frame);
			drag = null;
			under = -1;
			removeEventListener('pointermove', moved);
			removeEventListener('pointerup', done);
			removeEventListener('pointercancel', done);
		};
		addEventListener('pointermove', moved);
		addEventListener('pointerup', done);
		addEventListener('pointercancel', done);
	}

	function hold(card: BattleOrder['card']) {
		if (locked || dropped) return;
		hint = '';
		aiming = null;
		held = held === card ? null : card;
	}

	function pick(row: number) {
		if (locked) return;
		hint = '';
		held = null;
		active = row;
		const order = orders.find((one) => one.row === row);
		aiming = order && picksRound(order) ? row : null;
	}

	/** Takes an order off the table, unless another one only works because of it. */
	function takeBack(order: BattleOrder | undefined) {
		if (locked || !view || !order) return;
		const rest = orders.filter((one) => one !== order);
		const needs = rest.find((one) => problemWith(view!, rest, one));
		pick(order.row);
		aiming = null;
		if (needs)
			return void (hint = `The ${nameOf(needs.card)} in round ${needs.round + 1} needs that one. Take it back first`);
		orders = rest;
	}

	function press(row: number, round: number) {
		if (locked || dropped || !view) return;
		hint = '';
		if (aiming === row && targets.includes(round)) {
			orders = orders.map((order) => (order.row === row ? aimed(order, round) : order));
			aiming = null;
			active = nextGunner(orders, row);
			return;
		}
		if (round >= BATTLE.rounds) return;
		if (orders.some((order) => order.row === row)) {
			pick(row);
			if (aiming === null) hint = 'Right-click a card or drag it off the board to take it back';
			return;
		}
		if (held === null) return pick(row);
		place(row, round);
	}

	/** Puts what's held in a square, or says why it can't go there. A card that's there already goes back to the hand. */
	function place(row: number, round: number) {
		if (held === null || !view) return;
		const order = orderFor(held, row, round);
		const problem = problemWith(view, orders, order);
		if (problem) return void (hint = problem.text);
		const rest = orders.filter((one) => one.row !== row || one.round !== round);
		const needs = rest.find((one) => problemWith(view!, [...rest, order], one));
		if (needs)
			return void (hint = `The ${nameOf(needs.card)} in round ${needs.round + 1} needs what’s there now`);
		orders = [...rest, order];
		tossed = tossed.filter((at) => at !== held);
		held = null;
		aiming = picksRound(order) ? row : null;
		active = nextGunner(orders, row);
	}

	/** Cards that will be thrown away, by their place in the hand. */
	let tossed = $state<number[]>([]);
	/** Cards in the hand go once. Everything else can be given to several gunners. */
	let used = $derived(new Set(orders.map(({ card }) => card)));

	/** Marks a card to go when the turn ends, or keeps it after all. */
	function toss(at: number) {
		if (locked) return;
		held = null;
		const kept = tossed.includes(at);
		tossed = kept ? tossed.filter((one) => one !== at) : [...tossed, at];
		const name = nameOf(at);
		hint = kept ? `You keep the ${name}` : `The ${name} goes when the turn ends`;
	}

	function send() {
		if (locked) return;
		sent = true;
		held = aiming = null;
		hint = '';
		onask(tossed.length ? { orders, discard: tossed } : { orders });
	}

	/** Seconds until the game goes on without whoever it's waiting for, or null while there's no hurry. */
	let clock = $derived(
		duel && duel.until !== null ? Math.max(0, Math.floor((duel.until - now) / 1000)) : null
	);
	let hurried = $derived.by(() => {
		if (!duel || clock === null || playing) return '';
		if (duel.away) return `${opponent.name} lost the connection, and has ${clock} s to come back.`;
		return duel.done.me
			? `They have ${clock} s left.`
			: `${opponent.name} has ended their turn. You have ${clock} s.`;
	});
	/** Orders that are on the board as the time runs out still count. */
	const LAST_CALL = 2;
	$effect(() => {
		if (!duel?.done.foe || duel.done.me || duel.away || clock === null || clock > LAST_CALL) return;
		untrack(() => {
			letGo();
			if (orders.length) send();
		});
	});

	const wait = (ms: number) =>
		new Promise<void>((resolve) => {
			if (hurry) return resolve();
			const timer = setTimeout(resolve, ms);
			wake = () => {
				clearTimeout(timer);
				resolve();
			};
		});

	/** Splits a turn into what's shown at once: both ships' orders for a round, then each hit by itself. */
	function* parts(events: BattleEvent[]): Generator<BattleEvent[]> {
		const together = ['charge', 'brace', 'fire', 'launch', 'play', 'spent', 'jammed'];
		let part: BattleEvent[] = [];
		for (const event of events) {
			const joins = together.includes(event.what);
			const [first] = part;
			if (first && !(joins && together.includes(first.what) && first.round === event.round)) {
				yield part;
				part = [];
			}
			part.push(event);
		}
		if (part.length) yield part;
	}

	/** The other captain plays the card that's all their own. */
	const isCaptainOut = ({ side, what, card }: BattleEvent) =>
		side === 'foe' && what === 'play' && !!CARDS[card!].captain;
	let shown = $derived(playing?.events.find(isCaptainOut)?.card);

	function paceOf(events: BattleEvent[]): number {
		const [{ what }] = events;
		if (events.some(isCaptainOut)) return PACE.captain;
		if (what === 'down') return PACE.down;
		if (what === 'hit' || what === 'miss') return PACE.landing;
		if (
			what === 'repair' ||
			what === 'burn' ||
			what === 'mirrored' ||
			what === 'undone' ||
			what === 'saved' ||
			what === 'intercepted'
		)
			return PACE.other;
		return events.every((event) => event.what === 'charge') ? PACE.quiet : PACE.orders;
	}

	let showing = 0;
	async function show(next: CardTable) {
		const own = ++showing;
		const again = next.view?.rival && !next.events && !playing && view;
		if (again && next.view!.id === again.id && next.view!.turn === again.turn) {
			view = next.view!;
			sent = false;
			return;
		}
		if (next.events?.length && view) {
			hurry = false;
			let key = 0;
			for (const events of parts(next.events)) {
				before = charge;
				playing = { key: ++key, events };
				await wait(paceOf(events));
				if (gone || own !== showing) return;
			}
		}
		playing = null;
		sent = giving = false;
		held = aiming = null;
		orders = [];
		tossed = [];
		if (next.view) {
			view = next.view;
			active = nextGunner([], -1);
			over = null;
		} else over = next.over ?? null;
	}

	let seen = untrack(() => table);
	$effect(() => {
		if (table === seen) return;
		seen = table;
		untrack(() => void show(table));
	});

	$effect(() => {
		if (refused) sent = false;
	});

	onDestroy(() => {
		gone = true;
		wake();
		letGo();
	});

	const NAMES: Record<BasicOrder, string> = { charge: 'Charge', brace: 'Brace' };

	/** What a maneuver does, for the player and against them. */
	function outcomes(range: number): { good: boolean; text: string }[] {
		if (!range)
			return [
				{ good: true, text: 'Win 2 locks' },
				{ good: false, text: 'Risk 2 locks' }
			];
		const much = `${range > 0 ? '+' : '−'}${Math.round(Math.abs(range) * 100)}%`;
		return [
			{ good: range > 0, text: `Deal ${much}` },
			{ good: range < 0, text: `Take ${much}` }
		];
	}

	/** How this turn's maneuver changes things, or nothing if there wasn't one. */
	let distance = $derived.by(() => {
		const range = view?.stance ? MANEUVERS[view.stance].range : 0;
		if (!range) return '';
		const much = `${Math.round(Math.abs(range) * 100)}% ${range > 0 ? 'more' : 'less'}`;
		return `${range > 0 ? 'Up close' : 'Far off'}: all damage is ${much} this turn.`;
	});

	const HOW: Record<ManeuverId, string> = {
		close: 'Every shot that lands this turn does more, yours and theirs.',
		away: 'Every shot that lands this turn does less, yours and theirs.',
		behind:
			'If it works, you get two target locks and a round for big guns. If it doesn’t, they lock on to you twice. What they’re doing is a hint.'
	};

	const PICTURES = { close: 'weapons', away: 'engines', behind: 'steering' } as const;

	const BASICS: Record<BasicOrder, string> = {
		charge: `Gives you ${BATTLE.charge.order} charge. A gunner without an order does it anyway.`,
		brace: 'Hits only do half to you in that round.'
	};

	/** The cards still in the hand, by their place in it. */
	let inHand = $derived(
		(view?.hand ?? []).map((id, at) => ({ id, at })).filter(({ at }) => !used.has(at))
	);

	const fullOf = (card: ArcadianCard) =>
		[card.name, `Costs ${card.cost} charge`, statsOf(card), card.text].filter(Boolean).join('. ');

	function say({ side, what, card, amount, opening, braced }: BattleEvent): string {
		const mine = side === 'me';
		const who = mine ? 'You' : opponent.name;
		const what_ = card ? CARDS[card].name : '';
		switch (what) {
			case 'charge':
				return mine ? 'You charge' : `${who} charges`;
			case 'brace':
				return mine ? 'You brace' : `${who} braces`;
			case 'jammed':
				return mine
					? what_
						? `You’re jammed, so your ${what_} does nothing`
						: 'You’re jammed'
					: `${opponent.name} is jammed and can’t do anything`;
			case 'spent':
				return mine
					? `Not enough charge left, so your ${what_} doesn’t fire`
					: `${who} has run out of charge`;
			case 'hit':
				return `${what_} ${mine ? 'hits' : 'hits you'} for ${amount}${opening ? ', locked on' : ''}${braced ? ', braced' : ''}`;
			case 'miss':
				return `${what_} misses${mine ? '' : ' you'}`;
			case 'intercepted':
				return `${what_} was shot down`;
			case 'repair':
				return `${mine ? 'You repair' : `${who} repairs`} ${amount}`;
			case 'undone':
				return mine
					? 'You took too much damage, and your repair is ruined'
					: `${who} took too much damage to finish their repair`;
			case 'burn':
				return mine ? `Your ship is on fire, and loses ${amount}` : `${who} burns for ${amount}`;
			case 'mirrored':
				return mine
					? `${amount} of it comes right back at you`
					: `${amount} of it goes right back to ${who}`;
			case 'saved':
				return `${mine ? 'You’re' : `${who} is`} back with ${amount} hull, thanks to ${what_}`;
			case 'down':
				return mine ? 'Your ship is out of the fight' : `${who} is out of the fight`;
			default:
				return card && !mine && CARDS[card].captain
					? `${who} plays their captain card`
					: `${who}: ${what_}`;
		}
	}

	let told = $derived.by(() => {
		if (playing) return playing.events.map(say).join('. ');
		if (sent || duel?.done.me)
			return `Waiting for ${versus ? opponent.name : 'the other captain'}`;
		if (!view) return '';
		if (setting) return 'Setting up the table';
		if (view.tell) return 'Time for a maneuver';
		if (drag !== null) {
			const problem =
				under < 0 ? null : problemAt(Math.floor(under / BATTLE.rounds), under % BATTLE.rounds);
			return problem?.text ?? `Drop the ${nameOf(drag)} on a square`;
		}
		if (hint) return hint;
		if (typeof looking === 'number')
			return `Drag it to a square, or right-click to ${tossed.includes(looking) ? 'keep' : 'discard'} it`;
		if (aiming !== null) {
			const order = orders.find(({ row }) => row === aiming);
			if (order?.lands === undefined) return 'Pick how long it fires (◎), or the next order';
			return cardOf(order)?.power
				? 'Pick where it lands (◎), or the next order'
				: 'Pick the round to lock on in (◎), or the next order';
		}
		if (held !== null) {
			const why = stuck(held);
			const name = nameOf(held);
			return why ? `${name}: ${why.toLowerCase()}` : `${name}: pick one of the squares marked +`;
		}
		if (active === null) return 'Everyone has an order';
		const why = looking === null ? null : stuck(looking);
		if (why) return `${nameOf(looking!)}: ${why.toLowerCase()}`;
		const ask = active
			? `What does ${crews[active] ?? `your ${nameOfRow(active).toLowerCase()}${POSTS[active] === 'comms' ? ' officer' : ''}`} do?`
			: 'What do you do, Captain?';
		return view.said && !orders.length ? `${view.said} ${ask}` : ask;
	});

	const DANGER = {
		quiet: { tone: 'var(--orb-success)', says: 'Hardly any fire is coming at you.' },
		medium: { tone: 'var(--orb-warning)', says: 'Some fire is coming at you.' },
		heavy: { tone: 'var(--orb-danger)', says: 'Heavy fire is coming at you.' }
	};
	/** Without anyone's plans to go by, a square only tells what's known of another player. */
	const COMING = 'Nothing is on its way to you yet.';
	const EXPOSED =
		'They have a target lock on you: whatever they land then always hits, for half as much again.';
	const dangerAt = ({ danger, exposed }: ForecastRound) =>
		exposed ? EXPOSED : versus && danger === 'quiet' ? COMING : DANGER[danger].says;
	const LOCK = 'Target lock: your shots that land now always hit, for half as much again.';
	const GUN = 'Your big guns can fire.';

	const roundName = (at: number) =>
		at < BATTLE.rounds ? `Round ${at + 1}` : `Round ${at - BATTLE.rounds + 1} of the next turn`;

	const about = (at: number, round: ForecastRound) =>
		[
			dangerAt(round),
			round.opening && LOCK,
			round.gun && GUN,
			incoming[at].length && 'A torpedo reaches you.'
		]
			.filter(Boolean)
			.join(' ');

	/** The square that the pointer or the keyboard is on, and where its explanation goes. */
	let tip = $state<{ row: number; at: number; x: number; y: number; over: boolean } | null>(null);
	const TIP_WIDTH = 272;
	let board = $state<HTMLElement>()!;

	function explain(square: HTMLElement, row: number, at: number) {
		if (drag !== null) return;
		const [box, own] = [board.getBoundingClientRect(), square.getBoundingClientRect()];
		const over = row >= BATTLE.rows / 2;
		const edge = board.parentElement!.getBoundingClientRect().right - box.left - TIP_WIDTH / 2;
		tip = {
			row,
			at,
			over,
			x: Math.min(own.left + own.width / 2 - box.left, edge),
			y: over ? box.bottom - own.top : own.bottom - box.top
		};
	}

	let noted = $derived.by(() => {
		if (!tip) return null;
		const { row, at } = tip;
		const order = orders.find((one) => one.row === row && one.round === at);
		if (order) {
			const card = cardOf(order);
			const does = card && (statsOf(card) || gistOf(card));
			return `${nameOf(order.card)}${does ? `, ${does}` : ''}. Right-click to take it back`;
		}
		const mark = marks[row].find((one) => at >= one.from && at <= one.to && one.id);
		if (mark) {
			const name = CARDS[mark.id!].name;
			if (mark.steady) return `Your ${name} is still firing`;
			if (!CARDS[mark.id!].power) return `${name} picks out this round`;
			return at === mark.to
				? `Your ${name} lands here`
				: `Your ${name} is on its way, and lands in ${roundName(mark.to).toLowerCase()}`;
		}
		if (locked || at >= BATTLE.rounds) return null;
		if (held === null)
			return idle[row] === at ? `No order yet, so they charge ${BATTLE.charge.order}` : null;
		return problemAt(row, at)?.text ?? `Click to put the ${nameOf(held)} here`;
	});

	interface Mark {
		id: CardId | null;
		basic?: BasicOrder;
		from: number;
		to: number;
		/** It has several rounds of firing rather than one landing. */
		steady: boolean;
		/** It was fired in an earlier turn. */
		old: boolean;
	}

	/** What each crew's row shows: orders, and shots that are still on their way. */
	let marks = $derived.by(() => {
		const rows: Mark[][] = Array.from({ length: BATTLE.rows }, () => []);
		if (!view) return rows;
		for (const { side, row, card, lands } of view.flying)
			if (side === 'me' && CARDS[card].kind === 'torpedo')
				rows[row].push({ id: card, from: -1, to: lands, steady: false, old: true });
		for (let row = 0; row < BATTLE.rows; row++) {
			const until = busyUntil(view, row);
			const firing = view.flying.find(
				(shot) =>
					shot.side === 'me' &&
					!shot.again &&
					shot.row === row &&
					CARDS[shot.card].kind === 'repeater'
			);
			if (firing) rows[row].push({ id: firing.card, from: -1, to: until, steady: true, old: true });
		}
		for (const order of orders) {
			const basic = idOf(order) === null ? (order.card as BasicOrder) : undefined;
			rows[order.row].push({
				id: idOf(order),
				basic,
				from: order.round,
				to: order.lands ?? order.round + (order.rounds ?? 1) - 1,
				steady: order.lands === undefined,
				old: false
			});
		}
		return rows;
	});

	let incoming = $derived(
		Array.from({ length: WINDOW }, (_, at) =>
			(view?.flying ?? []).filter(
				({ side, card, lands }) => side === 'foe' && lands === at && CARDS[card].kind === 'torpedo'
			)
		)
	);

	/** What each status is called, and what gets around it or ends it. */
	const LASTING: Record<
		Exclude<LastingKind, 'twist'>,
		{ icon: StatusIconId; text: string; about: (by: number) => string }
	> = {
		boost: { icon: 'weapons', text: 'Hits harder', about: (by) => `Shots do ${share(by)} more` },
		aim: { icon: 'survey', text: 'Better aim', about: (by) => `${share(by)} likelier to hit` },
		dodge: {
			icon: 'engines',
			text: 'Hard to hit',
			about: (by) =>
				`Guns are ${share(by)} likelier to miss. Torpedoes and target locks hit anyway, and a tractor beam stops it`
		},
		guard: {
			icon: 'plates',
			text: 'Armored',
			about: (by) => `Hits do ${share(by)} less. Armor-piercing shots go right through`
		},
		mend: { icon: 'equipmentSpare', text: 'Repairing', about: (by) => `${by} hull back a round` },
		calm: {
			icon: 'equipmentSpare',
			text: 'Repair coming',
			about: (by) => `Repairs ${by} hull at the end, unless too much damage gets through first`
		},
		decoy: {
			icon: 'flares',
			text: 'Decoys',
			about: () => 'Torpedoes and missiles go for the decoys. Guns don’t'
		},
		mirror: {
			icon: 'mirror',
			text: 'Mirrored',
			about: (by) => `${share(by)} of what cannons do goes back. Repeaters and torpedoes are fine`
		},
		hard: {
			icon: 'lock',
			text: 'Firewall',
			about: () => 'Nothing bad sticks to this ship. A signal scrambler ends it'
		},
		jam: { icon: 'signal', text: 'Jammed', about: () => 'Orders do nothing' },
		burn: {
			icon: 'fire',
			text: 'On fire',
			about: (by) => `Loses ${by} hull a round. Any repair puts it out`
		},
		leak: {
			icon: 'liquids',
			text: 'Leaking',
			about: (by) => `Loses ${by} charge a round. Reboot or a firewall ends it`
		},
		blind: {
			icon: 'blind',
			text: 'Blinded',
			about: (by) => `Shots are ${share(by)} likelier to miss. Target locks still hit`
		},
		crack: {
			icon: 'crack',
			text: 'Cracked',
			about: (by) => `Takes ${share(by)} more damage. Reboot or a firewall ends it`
		},
		pin: { icon: 'pin', text: 'Held', about: () => 'Can’t dodge anything' }
	};
	/** Why a game with another player ended before its time, for whoever won and whoever lost. */
	const ENDED: Record<DuelEnd, [won: string, lost: string]> = {
		forfeit: ['They gave up.', 'You gave up.'],
		left: ['They left the port.', 'You left the port.'],
		gone: ['They lost the connection and didn’t come back.', 'You lost the connection for too long.'],
		idle: ['They let two turns in a row go by.', 'You let two turns in a row go by.']
	};
	const ACE_ICONS: Record<AceId, StatusIconId> = {
		chaff: 'flares',
		thief: 'valuables',
		fixer: 'equipmentSpare',
		plates: 'plates',
		shields: 'generator',
		warheads: 'weapons'
	};
	const aboutOf = ({ kind, by, card }: Lasting) =>
		kind === 'twist' ? CARDS[card!].text : `${LASTING[kind].about(by)}.`;
	/** What's on a ship now, with how many rounds are left of it. */
	const lastingOf = (side: BattleSide) => {
		const now = last?.round ?? 0;
		return ((last ?? view)?.lasting[side] ?? []).map((one) => ({
			one,
			left: one.until - Math.max(now, one.from) + 1
		}));
	};
</script>

{#snippet bolt()}
	<svg class="bolt" viewBox="0 0 10 14" aria-hidden="true"><path d="M6 0 0 8h4l-1 6 7-9H5z" /></svg>
{/snippet}

{#snippet cost(charge: number)}
	<span class="cost">
		{#if charge}
			{charge}{@render bolt()}<span class="sr-only">charge</span>
		{:else}
			Free
		{/if}
	</span>
{/snippet}

{#snippet face(id: CardId | null, basic?: BasicOrder)}
	{#if id}
		<CardPicture {id} class="min-h-0 flex-1" />
	{:else}
		<span class="basic" aria-hidden="true">
			{#if basic === 'charge'}{@render bolt()}{:else}<StatusIcon
					icon="generator"
					class="size-full"
				/>{/if}
		</span>
	{/if}
{/snippet}

{#snippet square(row: number, at: number)}
	{@const { danger, opening, gun } = forecast[at]}
	{@const target = aiming === row && targets.includes(at)}
	{@const here = marks[row].filter(({ from, to }) => at >= from && at <= to)}
	{@const start = here.find(({ from }) => from === at)}
	{@const hovered = at < BATTLE.rounds && under === row * BATTLE.rounds + at}
	{@const asked =
		held !== null &&
		(drag !== null || isFree(row)) &&
		!locked &&
		at < BATTLE.rounds &&
		(!start || hovered)}
	{@const problem = asked ? problemAt(row, at) : null}
	{@const open = asked && !problem}
	<button
		class={[
			'cell',
			danger,
			opening && 'lock',
			gun && 'gun',
			round === at && 'now',
			(target || (open && hovered)) && 'open',
			problem && 'shut',
			hovered && 'over'
		]}
		data-row={row}
		data-at={at}
		style:--order={row + at}
		aria-disabled={locked}
		aria-label="{nameOfRow(row)}, {roundName(at).toLowerCase()}{start
			? `: ${start.basic ? NAMES[start.basic] : CARDS[start.id!].name}`
			: ''}. {about(at, forecast[at])}"
		onpointerenter={(event) => explain(event.currentTarget, row, at)}
		onpointerleave={() => (tip = null)}
		onfocus={({ currentTarget }) => {
			if (currentTarget.matches(':focus-visible')) explain(currentTarget, row, at);
		}}
		onblur={() => (tip = null)}
		onpointerdown={(event) => {
			const order = start && !start.old && orders.find((one) => one.row === row);
			if (order) grab(event, order.card, order);
		}}
		onclick={() => press(row, at)}
		oncontextmenu={(event) => {
			event.preventDefault();
			if (start && !start.old) takeBack(orders.find((order) => order.row === row));
		}}
	>
		{#if (open || target) && !here.length}
			<span class="plus" aria-hidden="true">{target ? '◎' : '+'}</span>
		{:else if idle[row] === at && held === null && !here.length}
			<span class="ghost">{@render bolt()}</span>
		{/if}
		{#each here as mark, index (index)}
			{@const tone = mark.id ? toneOf(CARDS[mark.id]) : 'var(--orb-highlight)'}
			<span class={['mark', mark.old && 'old']} style:--tone={tone}>
				{#if mark.to > mark.from && !(mark.steady && mark.old && at === mark.to)}
					<i
						class={[
							'line',
							at === mark.from && 'first',
							at === mark.to && 'last',
							mark.steady && 'steady'
						]}
					></i>
				{/if}
				{#if at === mark.from}
					<span class={['order', mark.id && CARDS[mark.id].rarity]}>
						{@render face(mark.id, mark.basic)}
					</span>
				{:else if mark.steady}
					<i class="shot"></i>
				{:else if at === mark.to}
					<i class="landing"></i>
				{/if}
			</span>
		{/each}
	</button>
{/snippet}

{#snippet plate(side: BattleSide, name: string)}
	<div class={['plate', side]}>
		{#if side === 'foe' && !versus}<Difficulty level={opponent.level} short />{/if}
		<p class="game-text m-0 truncate pb-0.5 text-lg leading-tight text-white" title={name}>
			{name}
		</p>
		<HullBar value={hull[side]} most={view!.most[side]} calm={isCalm()} />
		{#if side === 'foe' && opponent.prize && chance}
			<div class="to-win">
				<span class="text-(--orb-warning) tabular-nums" aria-hidden="true">
					{Math.round(chance * 100)}%
				</span>
				<PrizeChance id={opponent.prize} {chance} />
			</div>
		{/if}
		<p class="m-0 leading-tight text-white tabular-nums" title="Hull left">
			{hull[side]}
			{#if shield[side]}<span class="text-(--game-shield)">+{shield[side]}</span>{/if}
		</p>
	</div>
	<div class={['lasting', side]}>
		{#if side === 'foe' && opponent.ace}
			{@const { name, text } = ACES[opponent.ace]}
			<HoverTip class="inline-flex">
				<span class="lasts ace">
					<StatusIcon icon={ACE_ICONS[opponent.ace]} class="size-4" />
					{name}
					<span class="sr-only">{text}</span>
				</span>
				{#snippet tip()}
					<span class="note">
						<span class="block text-(--orb-warning)">{opponent.name}’s ace: {name}</span>
						<span class="block">{text}</span>
					</span>
				{/snippet}
			</HoverTip>
		{/if}
		{#each lastingOf(side) as { one, left }, at (at)}
			{@const name = one.kind === 'twist' ? CARDS[one.card!].name : LASTING[one.kind].text}
			<HoverTip class="inline-flex">
				<span class={['lasts', HURTS.includes(one.kind) && 'bad', one.kind === 'twist' && 'twist']}>
					{#if one.kind === 'twist'}
						<CardPicture id={one.card!} class="size-6" />
					{:else}
						<StatusIcon icon={LASTING[one.kind].icon} class="size-4" />
					{/if}
					{name}
					<span class="tabular-nums">{left}</span>
					<span class="sr-only">{aboutOf(one)}</span>
				</span>
				{#snippet tip()}
					<span class="note">
						<span class="block text-white">{name}: {left} more {left > 1 ? 'rounds' : 'round'}</span
						>
						<span class="block">{aboutOf(one)}</span>
					</span>
				{/snippet}
			</HoverTip>
		{/each}
	</div>
{/snippet}

{#if over && !playing}
	{@const { won, card, turns, even, why } = over}
	<div
		class="game-well relative flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center"
	>
		<h4 class="game-title mx-auto">{even ? 'Nobody won' : won ? 'You won' : 'You lost'}</h4>
		<div class="flex items-center gap-4 text-left">
			<HelmetView helmet={opponent.helmet} class="size-28 shrink-0" />
			<div class="max-w-md">
				<p class="game-label m-0">{opponent.name}</p>
				{#if !versus}
					<p class="m-0 text-xl leading-snug text-white">“{won ? opponent.loses : opponent.wins}”</p>
				{:else if even}
					<p class="m-0 text-xl leading-snug text-white">Both ships have as much hull left.</p>
				{:else if why}
					<p class="m-0 text-xl leading-snug text-white">{ENDED[why][won ? 0 : 1]}</p>
				{/if}
				<p class="m-0 mt-1 text-orb-muted">
					{turns}
					{turns === 1 ? 'turn' : 'turns'}
				</p>
			</div>
		</div>
		{#if card}
			<div>
				<p class="game-label m-0 mb-2">A card for you</p>
				<div class="mx-auto h-60 w-40"><StarsCard id={card} /></div>
			</div>
		{/if}
		<div class="flex flex-wrap justify-center gap-2">
			{#if versus}
				<button
					class="game-btn-secondary"
					disabled={asking(opponent.id)}
					onclick={() => onask({ challenge: opponent.id })}
				>
					Ask for another game
				</button>
			{:else if canRepeat(opponent.id)}
				<button class="game-btn-secondary" onclick={() => onask({ play: opponent.id })}>
					Play again
				</button>
			{/if}
		</div>
		{#if versus && refused}<p class="m-0 text-(--orb-warning)" role="alert">{refused}</p>{/if}
		<button class="game-btn-primary absolute right-4 bottom-4" onclick={ondone}
			>Back to card game</button
		>
	</div>
{:else if view}
	<div class="room">
		<div class={['battle', setting && 'setup']} bind:this={surface}>
			<div class="field game-well" inert={choosing}>
				<ArcadianScene
					ships={{ me: shipClass, foe: opponent.shipClass }}
					opponent={opponent.id}
					helmets={{ me: helmet, foe: opponent.helmet }}
					events={playing?.events ?? []}
					step={playing?.key ?? 0}
					calm={isCalm()}
				/>
				{@render plate('me', 'You')}
				{@render plate('foe', opponent.name)}
				{#if shown}
					<div class="played" aria-hidden="true"><StarsCard id={shown} /></div>
				{/if}
				<div class="board" bind:this={board}>
					<div class="grid-box" role="group" aria-label="Orders, by gunner and round">
						<span></span>
						{#each { length: BATTLE.rounds }, at (at)}
							<span class={['column', round === at && 'text-white']}>
								{at + 1}
								{#if incoming[at].length}<span class="coming" title="A torpedo reaches you.">▼</span
									>{/if}
							</span>
						{/each}
						{#each POSTS as post, row (post)}
							{@const given = orders.some((order) => order.row === row)}
							{@const skills = learned(row)}
							{@const does = POST[post].about}
							<HoverTip class="grid min-w-0">
								<button
									class={['who', (aiming ?? active) === row && !locked && 'active']}
									style:--tone={POST[post].tone}
									disabled={locked}
									aria-pressed={active === row}
									aria-label={[
										`${POST[post].name}.`,
										crews[row] && `${crews[row]}.`,
										does,
										skills.join(', ')
									]
										.filter(Boolean)
										.join(' ')}
									onclick={() => pick(row)}
								>
									<span class={['truncate', given && 'given']}>{POST[post].name}</span>
									{#if skills.length}<span class="text-(--game-power)">▲</span>{/if}
									{#if given}<span class="ml-auto text-(--orb-success)">✓</span>{/if}
								</button>
								{#snippet tip()}
									<span class="note">
										<span class="block text-white"
											>{POST[post].name}{crews[row] ? `: ${crews[row]}` : ''}</span
										>
										<span class="block">{does}</span>
										{#each skills as skill (skill)}
											<span class="block text-(--game-power)">▲ Trained: {skill}</span>
										{/each}
									</span>
								{/snippet}
							</HoverTip>
							{#each { length: BATTLE.rounds }, at (at)}{@render square(row, at)}{/each}
						{/each}
					</div>
					<div
						class="coming-up"
						role="presentation"
						onpointerenter={({ pointerType }) => {
							if (pointerType === 'mouse') peeking = true;
						}}
						onpointerleave={() => (peeking = false)}
					>
						<button
							class={['bar', (ahead || peeking) && 'on']}
							aria-expanded={ahead || peeking}
							onclick={(event) => {
								if ((event as unknown as PointerEvent).pointerType !== 'mouse') peeking = !peeking;
							}}
						>
							<span>Next turn</span>
							{#if incoming.slice(BATTLE.rounds).some((shots) => shots.length)}
								<span class="coming" title="A torpedo reaches you next turn.">▼</span>
							{/if}
						</button>
						{#if (ahead || peeking) && !playing}
							<div class="ahead" role="group" aria-label="The next turn">
								<div class="grid-box">
									{#each { length: BATTLE.rounds }, at (at)}
										<span class="column">
											{at + 1}
											{#if incoming[at + BATTLE.rounds].length}<span class="coming">▼</span>{/if}
										</span>
									{/each}
									{#each { length: BATTLE.rows }, row (row)}
										{#each { length: BATTLE.rounds }, at (at)}
											{@render square(row, at + BATTLE.rounds)}
										{/each}
									{/each}
								</div>
							</div>
						{/if}
					</div>
					{#if tip && !playing && drag === null}
						{@const { at, x, y, over } = tip}
						{@const { danger, opening, gun } = forecast[at]}
						<div
							class="tip"
							role="tooltip"
							style:left="{x}px"
							style:top={over ? null : `${y}px`}
							style:bottom={over ? `${y}px` : null}
						>
							<p class="m-0 text-white">{roundName(at)}</p>
							{#if noted}<p class="m-0 text-white">{ended(noted)}</p>{/if}
							<p class="key-line"><i class={danger}></i>{dangerAt(forecast[at])}</p>
							{#if incoming[at].length}
								<p class="key-line"><i class="coming">▼</i>A torpedo reaches you.</p>
							{/if}
							{#if opening}<p class="key-line"><i class="lock"></i>{LOCK}</p>{/if}
							{#if gun}<p class="key-line"><i class="gun"></i>{GUN}</p>{/if}
							{#if distance && at < BATTLE.rounds}<p class="m-0">{distance}</p>{/if}
							{#if at < BATTLE.rounds && after}
								<p class="key-line">{@render bolt()}{after[at]} charge left after it.</p>
							{/if}
						</div>
					{/if}
				</div>
			</div>
			<p class="told">
				<span class="game-label">Turn {view.turn + 1} of {BATTLE.turns}</span>
				<span role="status">{ended(told)}</span>
				{#if distance}<span class="text-(--orb-warning)">{distance}</span>{/if}
				{#if hurried}<span class="text-(--orb-warning) tabular-nums">{hurried}</span>{/if}
			</p>
			<div class="lower" inert={choosing}>
				<div
					class={['deck', busy && 'opacity-50', !view.pile && 'empty']}
					title="{view.pile} cards left to draw, one a turn. Used ones don’t come back."
				>
					<span class="sr-only">Cards in your deck:</span>
					<span>{view.pile}</span>
				</div>
				<div
					class={['hand', busy && 'pointer-events-none opacity-50']}
					role="group"
					aria-label="Your hand"
				>
					{#each inHand as { id, at }, place (at)}
						{@const card = CARDS[id]}
						<div class="slot" style:--at={place} style:--off={place - (inHand.length - 1) / 2}>
							<button
								class={[
									'choice special',
									card.rarity,
									stuck(at) && 'stuck',
									tossed.includes(at) && 'tossed',
									drag === at && 'away'
								]}
								style:--tone={toneOf(card)}
								aria-label={fullOf(card)}
								aria-pressed={held === at}
								aria-disabled={locked}
								{...watch(at)}
								ondragstart={(event) => event.preventDefault()}
								oncontextmenu={(event) => {
									event.preventDefault();
									toss(at);
								}}
								onpointerdown={(event) => grab(event, at)}
								onclick={() => hold(at)}
							>
								<span class="chip">{@render cost(card.cost)}</span>
								<CardPicture {id} class="min-h-0 w-full flex-1" />
								<span class="game-text name">{card.name}</span>
								{#if tossed.includes(at)}<span class="toss game-text">Discard</span>{/if}
							</button>
							{#if looking === at && drag === null}
								<div class="large" aria-hidden="true"><StarsCard {id} /></div>
							{/if}
						</div>
					{/each}
				</div>
				<div class={['middle', busy && 'opacity-50']}>
					<div>
						<div class="flex items-baseline gap-2">
							<span class="game-label">Charge</span>
							<span class="text-lg leading-none whitespace-nowrap text-(--game-power) tabular-nums"
								>{charge}{@render bolt()}</span
							>
							<span class="ml-auto truncate text-sm">
								{#if price}
									Uses {price}
								{:else if !playing}
									{left} after this turn
								{/if}
							</span>
						</div>
						<div class={['power', price > left && 'short']} aria-hidden="true">
							{#each { length: BATTLE.charge.most }, at (at)}<i class={chargeBlock(at)}></i>{/each}
						</div>
					</div>
					<div
						class={['always', busy && 'pointer-events-none']}
						role="group"
						aria-label="Always ready"
					>
						{#each ['charge', 'brace', ...STANDING] as id (id)}
							{@const card = CARDS[id]}
							<button
								class={['choice', stuck(id) && 'stuck']}
								style:--tone={card ? toneOf(card) : 'var(--orb-highlight)'}
								aria-label={card
									? fullOf(card)
									: `${NAMES[id as BasicOrder]}. ${BASICS[id as BasicOrder]}`}
								aria-pressed={held === id}
								disabled={locked}
								{...watch(id)}
								onpointerdown={(event) => grab(event, id)}
								onclick={() => hold(id)}
							>
								<span class="game-text name">{nameOf(id)}</span>
								{#if card}{@render cost(card.cost)}{/if}
							</button>
						{/each}
						{#if typeof looking === 'string' && drag === null}
							<div class="large" class:plain={!CARDS[looking]} aria-hidden="true">
								{#if CARDS[looking]}
									<StarsCard id={looking} />
								{:else}
									<p class="m-0 text-white">{NAMES[looking as BasicOrder]}</p>
									<p class="m-0">{BASICS[looking as BasicOrder]}</p>
								{/if}
							</div>
						{/if}
					</div>
				</div>
				<div class="buttons">
					{#if playing}
						<button
							class="game-btn-primary go"
							onclick={() => {
								hurry = true;
								wake();
							}}>Skip</button
						>
					{:else if giving}
						<button class="game-btn-danger go" onclick={() => onask({ concede: true })}
							>{view.turn ? 'Forfeit and lose' : 'Forfeit'}</button
						>
						<button class="game-btn-secondary game-btn-small" onclick={() => (giving = false)}
							>Keep playing</button
						>
					{:else}
						<button
							class={['game-btn-primary go main', active === null && 'due']}
							disabled={locked}
							onclick={send}>End turn</button
						>
						<button
							class="game-btn-secondary game-btn-small"
							disabled={sent && !versus}
							onclick={() => (giving = true)}>Forfeit game</button
						>
					{/if}
					{#if !giving}
						<button class="game-btn-secondary game-btn-small" onclick={() => (learning = true)}
							>How to play</button
						>
						<button
							class="game-btn-secondary"
							title={versus ? 'The game goes on, so don’t be long.' : 'Your game waits for you.'}
							onclick={onleave}
							>Back to bar</button
						>
					{/if}
				</div>
			</div>
			{#if drag !== null}
				{@const id = idOf({ card: drag })}
				<span
					bind:this={carried}
					class={['order carried', id && CARDS[id].rarity]}
					style:--tone={id ? toneOf(CARDS[id]) : 'var(--orb-highlight)'}
					aria-hidden="true">{@render face(id, drag as BasicOrder)}</span
				>
			{/if}
			{#if choosing}
				<div class="over-all">
					<div class="centered">
						<div
							class="maneuvers"
							role="dialog"
							aria-label="Pick a maneuver"
							tabindex="-1"
							{@attach (node) => node.focus({ preventScroll: true })}
						>
							<p class="game-label m-0">Pick a maneuver</p>
							<p class="m-0 text-lg text-white">{view.tell}</p>
							<div class="picks">
								{#each Object.entries(MANEUVERS) as [id, { name, range }] (id)}
									<button
										class="choice maneuver"
										style:--tone="var(--orb-highlight)"
										disabled={sent}
										title={HOW[id as ManeuverId]}
										onclick={() => onask({ maneuver: id as ManeuverId })}
									>
										<StatusIcon icon={PICTURES[id as ManeuverId]} class="size-10" />
										<span class="game-text name">{name}</span>
										{#each outcomes(range) as { good, text } (text)}
											<span class={good ? 'good' : 'bad'}>{text}</span>
										{/each}
									</button>
								{/each}
							</div>
						</div>
					</div>
				</div>
			{/if}
			{#if learning}<ArcadianHowTo onclose={() => (learning = false)} />{/if}
			{#if refused}<p class="game-error relative z-20 m-0" role="alert">{refused}</p>{/if}
		</div>
	</div>
{/if}

<style>
	.room {
		min-height: 0;
		flex: 1;
		container-type: size;
	}

	.battle {
		--low: clamp(9.5rem, 36cqh, 11.5rem);
		--row: clamp(2.5rem, (100cqh - var(--low) - 5.25rem) / 4, 5.75rem);
		--card: calc(var(--low) - 1.75rem);
		--cell: max(3.5rem, var(--row) * 0.85);
		--board: calc(6.5rem + var(--cell) * 4 + 12px);

		position: relative;

		display: flex;
		min-height: 100%;
		flex-direction: column;
		justify-content: center;
		gap: 0.5rem;
		padding-bottom: 0.5rem;
	}

	.setup {
		pointer-events: none;

		& :global(.ship.me) {
			animation: from-left 0.8s ease-out both;
		}

		& :global(.ship.foe) {
			animation: from-right 0.8s ease-out both;
		}

		& .board > .grid-box > .cell {
			animation: put-down 0.35s calc(0.3s + var(--order) * 0.12s) ease-in both;
		}

		& .plate,
		& .who,
		& .column,
		& .bar {
			animation: appear 0.4s 0.7s both;
		}

		& .deck {
			animation: put-down 0.4s 1s ease-in both;
		}

		& .slot {
			animation: deal 0.4s calc(1.3s + var(--at) * 0.13s) ease-out both;
		}

		& :is(.middle, .buttons) {
			animation: appear 0.4s 1.9s both;
		}
	}

	@keyframes from-left {
		from {
			opacity: 0;
			translate: -100% 0;
		}
	}

	@keyframes from-right {
		from {
			opacity: 0;
			translate: 100% 0;
		}
	}

	@keyframes put-down {
		from {
			opacity: 0;
			scale: 1.5;
		}
	}

	@keyframes appear {
		from {
			opacity: 0;
		}
	}

	@keyframes deal {
		from {
			opacity: 0;
			rotate: -12deg;
			translate: calc(var(--at) * -100% - 90%) 0;
		}
	}

	.field {
		position: relative;
		display: grid;
		flex: none;
		justify-content: center;
		grid-template-columns: minmax(0, var(--board));
		padding: 0.25rem 0;
	}

	.lower {
		display: grid;
		flex: none;
		grid-template-columns: auto minmax(0, 1fr) 16.5rem 10.5rem;
		gap: 1rem;
	}

	.deck {
		display: grid;
		width: calc(var(--card) * 0.714);
		height: var(--card);
		place-items: center;
		margin-top: 0.625rem;
		border: 2px solid var(--orb-highlight);
		border-radius: 0.5rem;
		background:
			radial-gradient(circle, var(--orb-bg-deep) 1.5rem, transparent 1.5625rem),
			repeating-linear-gradient(45deg, var(--orb-border) 0 2px, transparent 2px 0.5rem),
			repeating-linear-gradient(-45deg, var(--orb-border) 0 2px, transparent 2px 0.5rem),
			var(--orb-bg-deep);
		box-shadow:
			3px 3px 0 -1px var(--orb-bg-deep),
			3px 3px 0 var(--orb-border),
			6px 6px 0 -1px var(--orb-bg-deep),
			6px 6px 0 var(--orb-border);
		color: white;
		font-size: 1.5rem;
	}

	.deck.empty {
		border-style: dashed;
		opacity: 0.5;
	}

	.hand {
		display: flex;
		height: var(--low);
		padding: 0.625rem 0.5rem 0 0.375rem;
	}

	.slot {
		position: relative;
		z-index: calc(10 - var(--at));
		min-width: 0;
		height: var(--card);
		flex: 0 1 calc(var(--card) * 0.714 + 0.25rem);
	}

	.slot:last-child {
		flex-shrink: 0;
	}

	.slot:is(:hover, :focus-within) {
		z-index: 11;
	}

	.middle {
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
	}

	.power {
		display: flex;
		height: 0.75rem;
		gap: 2px;
	}

	.power i {
		flex: 1;
		background: color-mix(in srgb, var(--game-power) 14%, transparent);
	}

	.power .on {
		background: var(--game-power);
	}

	.power .soon {
		background: color-mix(in srgb, var(--game-power) 45%, transparent);
	}

	.power .queued {
		background: repeating-linear-gradient(135deg, var(--orb-warning) 0 2px, transparent 2px 4px);
	}

	.power .flash {
		background: white;
	}

	.power.short .flash {
		background: var(--orb-danger);
	}

	@media (prefers-reduced-motion: no-preference) {
		.power .flash {
			animation: power-flash 0.7s ease-in-out infinite alternate;
		}
	}

	@keyframes power-flash {
		to {
			opacity: 0.25;
		}
	}

	.buttons {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 0.375rem;
	}

	.buttons .go {
		min-height: 3rem;
		padding: 0 0.5rem;
		border-color: var(--orb-highlight);
		border-radius: 0.5rem;
		font-size: 1.5rem;
	}

	.buttons .go.main {
		background: var(--orb-highlight);
		color: black;
		text-shadow: none;
	}

	.buttons .go.main:is(:hover, :focus-visible):not(:disabled) {
		background: white;
		color: black;
	}

	.buttons .go.due {
		box-shadow: 0 0 1rem var(--orb-highlight);
	}

	.bolt {
		display: inline-block;
		width: 0.625em;
		height: 0.875em;
		margin-left: 0.1em;
		fill: var(--game-power);
		vertical-align: -0.06em;
	}

	.plate {
		position: absolute;
		top: 0.375rem;
		width: 18%;
	}

	.lasting {
		position: absolute;
		bottom: 0.375rem;
		z-index: 2;
		display: flex;
		width: 20%;
		flex-direction: column;
		align-items: center;
		gap: 0.125rem;
	}

	.lasting.me {
		left: 1%;
	}

	.lasting.foe {
		right: 1%;
	}

	.lasts {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		padding: 0.0625rem 0.5rem;
		border: 1px solid currentcolor;
		border-radius: 0.375rem;
		background: color-mix(in srgb, var(--orb-bg-deep) 85%, transparent);
		color: var(--orb-highlight);
		font-size: 0.9375rem;
		line-height: 1.3;
		white-space: nowrap;
		cursor: help;
	}

	.lasts.ace {
		border-width: 2px;
		color: var(--orb-warning);
	}

	.played {
		position: absolute;
		top: 50%;
		right: 3%;
		z-index: 11;
		width: 11rem;
		height: 16rem;
		border-radius: 0.5rem;
		box-shadow: 0 0 2rem black;
		pointer-events: none;
		transform: translateY(-50%);
		animation: appear 0.3s;
	}

	.lasts.twist {
		color: var(--game-crew);
	}

	.lasts.bad {
		color: var(--orb-warning);
	}

	.plate.me {
		left: 0.5rem;
	}

	.plate.foe {
		right: 0.5rem;
	}

	.to-win {
		position: absolute;
		right: 0;
		bottom: 0;
		display: flex;
		align-items: center;
		gap: 0.375rem;
		transform: translateY(50%);
	}

	.told {
		display: flex;
		min-height: 1.375rem;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: center;
		gap: 0 0.75rem;
		margin: 0;
		color: white;
		line-height: 1.2;
		text-align: center;
	}

	.board {
		position: relative;
	}

	.grid-box {
		display: grid;
		grid-template-columns: 6.5rem repeat(4, minmax(0, 1fr));
		gap: 3px;
	}

	.column {
		position: relative;
		color: var(--orb-highlight);
		font-size: 0.8125rem;
		line-height: 1.125rem;
		text-align: center;
	}

	.coming {
		color: var(--orb-danger-muted);
	}

	.who {
		display: flex;
		min-width: 0;
		height: var(--row);
		align-items: center;
		gap: 0.375rem;
		padding: 0 0.5rem;
		border: 0;
		background: color-mix(in srgb, var(--orb-bg-deep) 65%, transparent);
		color: color-mix(in srgb, var(--tone) 55%, white);
		text-align: left;
		text-transform: none;
	}

	.who .given {
		opacity: 0.55;
	}

	.note {
		display: block;
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--orb-highlight);
		border-radius: 0.375rem;
		background: var(--orb-bg-deep);
		font-size: 0.9375rem;
		line-height: 1.25;
	}

	.who:disabled {
		opacity: 1;
	}

	.who:hover:not(:disabled) {
		background: var(--game-lit);
	}

	.who.active {
		outline: 2px solid var(--orb-highlight);
		background: var(--game-lit-strong);
	}

	.quiet {
		--danger: var(--orb-success);
		--much: 16%;
	}

	.medium {
		--danger: var(--orb-warning);
		--much: 34%;
	}

	.heavy {
		--danger: var(--orb-danger);
		--much: 58%;
	}

	.grid-box .cell {
		position: relative;
		min-width: 0;
		height: var(--row);
		padding: 0;
		border: 1px solid color-mix(in srgb, var(--danger) 60%, transparent);
		border-radius: 0.375rem;
		background:
			linear-gradient(225deg, var(--corner, transparent) 0 1.125rem, transparent 1.1875rem),
			linear-gradient(
				to top,
				color-mix(in srgb, var(--danger) var(--much), var(--orb-bg-deep)),
				color-mix(in srgb, var(--danger) calc(var(--much) / 3), var(--orb-bg-deep))
			);
	}

	.gun {
		--corner: var(--game-afterburner);
	}

	.grid-box .cell.lock {
		border: 2px dashed white;
	}

	.grid-box .cell.open {
		outline: 2px solid var(--orb-highlight);
		box-shadow: inset 0 0 0.5rem var(--orb-highlight);
	}

	.grid-box .cell.shut {
		opacity: 0.45;
	}

	.key-line {
		display: flex;
		align-items: baseline;
		gap: 0.375rem;
	}

	.key-line {
		margin: 0;
	}

	.key-line i {
		width: 0.75rem;
		height: 0.75rem;
		flex: none;
		border-radius: 0.1875rem;
		background: color-mix(in srgb, var(--danger, transparent) 75%, transparent);
		font-style: normal;
		line-height: 0.75rem;
	}

	.key-line i.lock {
		border: 1px dashed white;
	}

	.key-line i.gun {
		background: linear-gradient(225deg, var(--corner) 50%, transparent 52%);
	}

	.key-line .bolt {
		width: 0.75rem;
		flex: none;
		margin: 0;
	}

	.coming-up {
		position: absolute;
		top: 1.3125rem;
		left: calc(100% + 0.25rem);
		z-index: 5;
	}

	.bar {
		display: flex;
		width: 1.5rem;
		height: calc(var(--row) * 4 + 9px);
		align-items: center;
		justify-content: center;
		gap: 0.375rem;
		padding: 0;
		border: 1px solid var(--orb-border);
		border-radius: 0.375rem;
		background: var(--orb-bg-deep);
		color: var(--orb-highlight);
		font-size: 0.875rem;
		letter-spacing: 0.06em;
		line-height: 1;
		text-transform: none;
		writing-mode: vertical-rl;
	}

	.bar:is(.on, :hover, :focus-visible) {
		border-color: var(--orb-highlight);
		color: white;
	}

	.ahead {
		position: absolute;
		top: -1.625rem;
		left: 1.5rem;
		width: calc(50cqw - var(--board) / 2 - 2.125rem);
		padding: 0.25rem;
		border: 1px solid var(--orb-highlight);
		border-radius: 0.375rem;
		background: var(--orb-bg-deep);
		box-shadow: 0 0 1.5rem black;
	}

	.ahead .grid-box {
		grid-template-columns: repeat(4, minmax(0, 1fr));
	}

	.tip {
		position: absolute;
		z-index: 6;
		width: max-content;
		max-width: 17rem;
		border: 1px solid var(--orb-highlight);
		border-radius: 0.375rem;
		background: var(--orb-bg-deep);
		box-shadow: 0 0 1.5rem black;
		margin: 0.375rem 0;
		padding: 0.5rem 0.75rem;
		font-size: 0.9375rem;
		line-height: 1.25;
		pointer-events: none;
		translate: -50% 0;
	}

	.plus,
	.ghost {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
	}

	.plus {
		color: white;
		font-size: 1.5rem;
		line-height: 1;
	}

	.ghost {
		display: flex;
		align-items: center;
		justify-content: center;
		color: var(--game-power);
		font-size: 1.5rem;
		opacity: 0.4;
	}

	.grid-box .cell.now {
		outline: 2px solid white;
	}

	.grid-box .cell:is(:hover, :focus-visible):not([aria-disabled='true']) {
		border-color: white;
	}

	.mark {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		color: var(--tone);
	}

	.mark.old {
		opacity: 0.7;
	}

	.order {
		position: absolute;
		top: 0.1875rem;
		bottom: 0.1875rem;
		left: 50%;
		z-index: 1;
		display: flex;
		aspect-ratio: 5 / 7;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		overflow: clip;
		border: 2px solid var(--tone);
		border-radius: 0.375rem;
		background:
			radial-gradient(
				circle at bottom left,
				color-mix(in srgb, var(--quality, var(--orb-subtle)) 70%, transparent),
				transparent 60%
			),
			radial-gradient(
				circle at top right,
				color-mix(in srgb, var(--tone) 80%, transparent),
				transparent 95%
			),
			var(--orb-bg-deep);
		box-shadow:
			0 3px 6px black,
			inset 0 0 0 1px rgb(255 255 255 / 0.25);
		color: white;
		transform: translateX(-50%);
	}

	.basic {
		width: 60%;
		color: var(--tone);
	}

	.basic .bolt {
		width: 100%;
		height: auto;
		margin: 0;
	}

	.line {
		position: absolute;
		top: calc(50% - 1.5px);
		right: -5px;
		left: -5px;
		height: 3px;
		background: var(--tone);
		pointer-events: none;
	}

	.line.first {
		left: calc(50% + (var(--row) - 0.375rem) * 0.357);
	}

	.line.last {
		right: 50%;
	}

	.line.last:not(.steady) {
		right: calc(50% + 1.125rem);
	}

	.line.last:not(.steady)::after {
		content: '';
		position: absolute;
		top: 50%;
		right: -0.5rem;
		border: 0.375rem solid transparent;
		border-left-color: var(--tone);
		transform: translateY(-50%);
	}

	.shot {
		width: 0.75rem;
		height: 0.75rem;
		background: var(--tone);
	}

	.landing {
		z-index: 3;
		width: 0.875rem;
		height: 0.875rem;
		border: 2px solid white;
		background: var(--tone);
		transform: rotate(45deg);
	}

	.cell:has(.order) .landing {
		align-self: end;
		margin-bottom: 0.5rem;
	}

	.over-all {
		position: absolute;
		z-index: 15;
		background: color-mix(in srgb, var(--orb-bg-deep) 70%, transparent);
		inset: 0;
	}

	.centered {
		position: sticky;
		top: 0;
		display: grid;
		height: 100cqh;
		place-items: center;
	}

	.maneuvers {
		display: grid;
		width: min(100%, 38rem);
		gap: 0.75rem;
		padding: 1.25rem;
		border: 1px solid var(--orb-highlight);
		outline: none;
		background: var(--orb-bg-deep);
		box-shadow: 0 0.5rem 2.5rem black;
		text-align: center;
	}

	.picks {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.75rem;
	}

	.always {
		position: relative;
		display: grid;
		min-height: 0;
		flex: 1;
		gap: 0.1875rem;
	}

	.always {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}

	.large {
		position: absolute;
		bottom: calc(100% + 0.75rem);
		left: 50%;
		z-index: 12;
		width: 11rem;
		height: 16rem;
		border-radius: 0.5rem;
		box-shadow: 0 0 1.5rem black;
		pointer-events: none;
		transform: translateX(-50%);
	}

	.large.plain {
		width: 14rem;
		height: auto;
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--orb-highlight);
		border-radius: 0.375rem;
		background: var(--orb-bg-deep);
		line-height: 1.25;
	}

	.choice {
		position: relative;
		display: flex;
		min-width: 0;
		align-items: center;
		justify-content: space-between;
		gap: 0.375rem;
		padding: 0 0.5rem;
		border: 1px solid var(--edge, var(--orb-border));
		border-radius: 0.375rem;
		background: linear-gradient(
			90deg,
			color-mix(in srgb, var(--tone) 24%, var(--orb-bg-deep)),
			var(--orb-bg-deep) 80%
		);
		color: var(--orb-highlight);
		text-align: left;
		text-transform: none;
		touch-action: none;
		user-select: none;
	}

	.choice:is(:hover, :focus-visible):not(:disabled) {
		border-color: white;
	}

	.choice[aria-pressed='true'] {
		outline: 2px solid white;
		background: color-mix(in srgb, var(--tone) 45%, var(--orb-bg-deep));
	}

	.choice.away {
		opacity: 0.25;
	}

	.choice.stuck {
		opacity: 0.5;
	}

	.choice.special {
		width: calc(var(--card) * 0.714);
		height: 100%;
		flex-direction: column;
		align-items: stretch;
		gap: 0;
		overflow: clip;
		padding: 0.25rem 0.375rem;
		border-width: 2px;
		border-radius: 0.5rem;
		background:
			radial-gradient(
				circle at bottom left,
				color-mix(in srgb, var(--quality, var(--orb-subtle)) 70%, transparent),
				transparent 60%
			),
			radial-gradient(
				circle at top right,
				color-mix(in srgb, var(--tone) 75%, transparent),
				transparent 95%
			),
			var(--orb-bg-deep);
		box-shadow: 0 3px 8px black;
		cursor: grab;
		transform: translateY(calc(var(--off) * var(--off) * 0.125rem)) rotate(calc(var(--off) * 2deg));
		transform-origin: bottom;
	}

	.choice.special:is(:hover, :focus-visible, [aria-pressed='true']) {
		transform: scale(1.08);
	}

	.choice.special.stuck {
		opacity: 1;
	}

	.toss {
		position: absolute;
		z-index: 3;
		top: 50%;
		right: 0;
		left: 0;
		background: var(--orb-danger);
		color: white;
		font-size: 0.875rem;
		line-height: 1.6;
		padding-right: 0.375rem;
		text-align: right;
	}

	.choice.special.tossed {
		border-color: var(--orb-danger);
	}

	.choice.special:is(.stuck, .tossed)::after {
		position: absolute;
		z-index: 2;
		background: color-mix(in srgb, var(--orb-bg-deep) 55%, transparent);
		content: '';
		inset: 0;
	}

	@media (prefers-reduced-motion: no-preference) {
		.choice.special {
			transition: transform 0.12s ease-out;
		}
	}

	.special .name {
		flex: none;
		font-size: 0.875rem;
		line-height: 1.05;
		text-align: right;
		white-space: normal;
	}

	.slot:not(:first-child) .name {
		padding-left: calc(var(--card) * 0.1);
	}

	.always .name {
		letter-spacing: 0;
	}

	.chip {
		position: absolute;
		top: 0;
		right: 0;
		z-index: 1;
		padding: 0 0.375rem;
		border-bottom-left-radius: 0.375rem;
		background: var(--orb-bg-deep);
	}

	.choice.maneuver {
		height: auto;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.25rem;
		padding: 1rem 0.5rem;
		border-color: var(--orb-highlight);
	}

	.maneuver .name {
		flex: none;
		margin-bottom: 0.25rem;
		font-size: 1.125rem;
		text-align: center;
		white-space: normal;
	}

	.good {
		color: var(--orb-success);
	}

	.bad {
		color: var(--orb-danger-muted);
	}

	.order.carried {
		z-index: 20;
		top: 0;
		bottom: auto;
		left: 0;
		height: calc(var(--row) * 1.1);
		cursor: grabbing;
		pointer-events: none;
		transform: translate(-50%, -50%) rotate(-4deg);
		visibility: hidden;
		will-change: translate;
	}

	.grid-box .cell.over.open {
		outline-color: white;
		box-shadow: inset 0 0 1.25rem white;
	}

	.uncommon {
		--edge: color-mix(in srgb, var(--orb-highlight) 75%, transparent);
		--quality: var(--orb-highlight);
	}

	.rare {
		--edge: var(--game-power);
		--quality: var(--game-power);
	}

	.legendary {
		--edge: var(--orb-warning);
		--quality: var(--orb-warning);
	}

	.cost {
		flex: none;
		white-space: nowrap;
		color: white;
		font-variant-numeric: tabular-nums;
		line-height: 1.2;
	}

	.name {
		display: block;
		overflow: hidden;
		color: white;
		line-height: 1.2;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	@container (width < 48rem) {
		.lower,
		.field {
			grid-template-columns: minmax(0, 1fr);
		}

		.deck {
			display: none;
		}

		.always .choice {
			min-height: 2.25rem;
		}

		.battle {
			--row: 3rem;
		}

		.field {
			padding-top: 8.5rem;
		}

		.plate,
		.lasting {
			width: 40%;
		}

		.lasting {
			top: 7rem;
			bottom: auto;
		}

		.grid-box {
			grid-template-columns: 5rem repeat(4, minmax(0, 1fr));
		}

		.who {
			padding: 0 0.25rem;
			font-size: 0.875rem;
		}

		.board {
			margin-right: 1.75rem;
		}

		.ahead {
			right: 0;
			left: auto;
			width: calc(100cqw - 6rem);
			top: calc(100% + 0.25rem);
		}
	}
</style>
