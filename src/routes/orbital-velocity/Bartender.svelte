<script lang="ts">
	import {
		DRINKS,
		GREETINGS,
		NO_MORE_TIPS,
		NO_TIPS,
		NOBODY,
		SIPS,
		SMALL_TALK
	} from '$lib/data/orbitalVelocity/bartender';
	import { greet, KEEPER_HELLOS } from '$lib/data/orbitalVelocity/barRounds';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import type { BarPalette, BarPerson } from '$lib/types/ovBars';
	import { DRINK, drawKeeper, JAR, KEEPER, MIXING, SIPS_IN, type Mood } from './barKeeper';
	import { drawTable, TABLE_TOP } from './barPatron';
	import { isCalm } from './graphics';

	interface Props {
		/** The drinks they have here, by their IDs. */
		menu: string[];
		/** Everyone who wants something from a pilot, or null until the server has said who's here. */
		people: BarPerson[] | null;
		/** The pilot goes over to one of them. */
		onmeet: (id: string) => void;
		/** Looks up what there is to know about other bars. */
		tips: () => string[];
		/** How many people a round is for, and what it costs. */
		round: { people: number; cost: number };
		credits: number;
		/** The pilot's name, if they've bought a round here before. */
		regular: string | null;
		/** Everyone still has a drink that the pilot bought. */
		served: boolean;
		onround: () => void;
		palette: BarPalette;
		/** How many of the screen's pixels one of the picture's is across. */
		pixel: number;
		/** How wide the window is, in the picture's pixels. */
		width: number;
	}

	let {
		menu,
		people,
		onmeet,
		tips,
		round,
		credits,
		regular,
		served,
		onround,
		palette,
		pixel,
		width
	}: Props = $props();

	const TICK_MS = 100;
	/** How high the front of the counter is, for the buttons, in the screen's pixels. */
	const FRONT = 104;
	/** The narrowest window that has the robot and what it says side by side, in the screen's pixels. */
	const SIDE_BY_SIDE = 760;

	let canvas: HTMLCanvasElement;
	let tick = $state(0);
	/** Which of a few lines comes next. */
	let turn = Math.floor(Math.random() * 100);
	const next = (lines: string[]) => lines[turn++ % lines.length];
	const hellos = () => (regular ? KEEPER_HELLOS.map((line) => greet(line, regular)) : GREETINGS);

	/** What comes with a line to pick from: someone to talk to, or a round to pay for. */
	type Offer = 'people' | 'round';

	let said = $state.raw<{ line: string; mood: Mood; since: number; offer?: Offer }>({
		line: next(hellos()),
		mood: 'happy',
		since: 0
	});
	let order = $state.raw<{ id: string; since: number; left: number } | null>(null);
	/** What it hasn't said yet of what it has heard. It starts over once that's all. */
	let untold: string[] = [];

	const say = (line: string, mood: Mood = 'plain', offer?: Offer) =>
		(said = { line, mood, since: tick, offer });

	function offerRound() {
		const cost = formatCredits(round.cost);
		if (served) return say('They’re all still drinking yours. Give them half an hour.', 'happy');
		if (round.cost > credits)
			return say(`A round comes to ${cost}, and you have ${formatCredits(credits)}. Nice thought.`);
		say(`There are ${round.people} people in here. One each comes to ${cost}.`, 'happy', 'round');
	}

	function pour(id: string) {
		order = { id, since: isCalm() ? tick - MIXING : tick, left: SIPS_IN };
		say(DRINKS[id].pour, 'happy');
	}

	function sip() {
		if (!order?.left) return;
		order = { ...order, left: order.left - 1 };
		if (order.left) say(next(SIPS), 'happy');
		else say(DRINKS[order.id].gone);
	}

	function hear() {
		if (!untold.length) {
			const all = tips();
			untold = all.length ? [...all, NO_MORE_TIPS] : [NO_TIPS];
		}
		say(untold.shift()!, 'aside');
	}

	const NUMBERS = [
		'Nobody',
		'One',
		'Two',
		'Three',
		'Four',
		'Five',
		'Six',
		'Seven',
		'Eight',
		'Nine'
	];
	function point() {
		if (!people) return say('Give me a second. I’m still counting helmets.');
		if (!people.length) return say(NOBODY);
		const count = NUMBERS[people.length] ?? people.length;
		say(
			people.length === 1
				? 'Just the one, at the long table.'
				: `${count} of them, at the long table. Who do you want to talk to?`,
			'plain',
			'people'
		);
	}

	const QUESTIONS = [
		{ label: 'Who needs a pilot?', ask: point },
		{ label: 'Heard anything useful?', ask: hear },
		{ label: 'How’s business?', ask: () => say(next(SMALL_TALK)) }
	];

	let mixing = $derived(!!order && tick - order.since < MIXING);
	/** It goes on for as long as the line takes to say. */
	let talking = $derived(!isCalm() && tick - said.since < said.line.length * 0.55);

	$effect(() => {
		if (isCalm()) return;
		const timer = setInterval(() => tick++, TICK_MS);
		return () => clearInterval(timer);
	});

	$effect(() => {
		drawKeeper(canvas.getContext('2d')!, {
			palette,
			mood: said.mood,
			talking,
			order: order && { drink: DRINKS[order.id], since: tick - order.since, left: order.left },
			full: served,
			tick
		});
	});

	let front = $derived(TABLE_TOP + 1 + Math.ceil(FRONT / pixel));
	let view = $derived(width * pixel);
	let beside = $derived(view >= SIDE_BY_SIDE);
	/** Where the robot's picture starts, in the screen's pixels. */
	let left = $derived(
		beside
			? Math.max(0, view * 0.24 - (KEEPER.width * pixel) / 2)
			: Math.max(-20 * pixel, (view - KEEPER.width * pixel) / 2)
	);
	/** Where what it says goes, clear of its arm while it's shaking a drink. */
	let clear = $derived(left + 116 * pixel);
</script>

<section class="relative z-1 min-h-0 flex-1 overflow-clip" aria-label="Bartender">
	<canvas
		bind:this={canvas}
		class="keeper absolute max-w-none"
		style:left="{left}px"
		style:bottom="{-(KEEPER.height - KEEPER.table) * pixel}px"
		style:width="{KEEPER.width * pixel}px"
		width={KEEPER.width}
		height={KEEPER.height}
		aria-hidden="true"
	></canvas>
	{#if order?.left && !mixing}
		<button
			class="sip"
			aria-label="Take a sip"
			style:left="{left + DRINK.x * pixel}px"
			style:bottom="{(KEEPER.table - DRINK.y - DRINK.height) * pixel}px"
			style:width="{DRINK.width * pixel}px"
			style:height="{DRINK.height * pixel}px"
			onclick={sip}
		>
			<span class="hint game-text" aria-hidden="true">Take a sip</span>
		</button>
	{/if}
	<button
		class="sip jar"
		style:left="{left + JAR.x * pixel}px"
		style:bottom="{(KEEPER.table - JAR.y - JAR.height) * pixel}px"
		style:width="{JAR.width * pixel}px"
		style:height="{JAR.height * pixel}px"
		onclick={offerRound}
	>
		<span class="hint game-text">Tip jar</span>
	</button>
	<div
		class={['bubble game-text px-4 py-3 text-xl leading-snug text-white', beside && 'beside']}
		style:left="{beside ? clear : 16}px"
		style:top={beside ? undefined : '1rem'}
		style:bottom={beside ? `${62 * pixel}px` : undefined}
	>
		<p class="m-0" role="status">{said.line}</p>
		{#if said.offer === 'round'}
			<button class="game-btn-primary mt-2" disabled={served} onclick={onround}>
				Buy everyone a round
			</button>
		{:else if said.offer === 'people' && people}
			<ul class="m-0 mt-2 flex list-none flex-col gap-1 p-0">
				{#each people as { id, name, wants, mission } (id)}
					<li class="m-0">
						<button class="who" onclick={() => onmeet(id)}>
							<span>{name}</span>
							<span class={['text-base', mission ? 'text-(--game-mission)' : 'text-orb-highlight']}>
								{wants}
							</span>
						</button>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</section>
<div class="relative z-1 shrink-0" style:height="{front * pixel}px">
	<canvas
		class="table absolute inset-0 max-w-none"
		style:width="{(width + 1) * pixel}px"
		style:height="{front * pixel}px"
		width={width + 1}
		height={front}
		aria-hidden="true"
		{@attach (canvas) => drawTable(canvas.getContext('2d')!, palette, width + 1, front, width + 1)}
	></canvas>
	<div
		class="absolute inset-x-0 bottom-0 flex gap-6 overflow-x-auto px-4 py-2 sm:px-5"
		style:top="{(TABLE_TOP + 1) * pixel}px"
	>
		<div class="group" role="group" aria-label="Order a drink">
			{#each menu as id (id)}
				{@const { name, color } = DRINKS[id]}
				<button class="slip game-text" disabled={mixing} onclick={() => pour(id)}>
					<span class="drop" style:background={color} aria-hidden="true"></span>
					{name}
				</button>
			{/each}
		</div>
		<div class="group" role="group" aria-label="Ask something">
			{#each QUESTIONS as { label, ask } (label)}
				<button class="slip game-text" onclick={ask}>{label}</button>
			{/each}
		</div>
	</div>
</div>

<style>
	.keeper,
	.table {
		image-rendering: pixelated;
	}

	.keeper {
		pointer-events: none;
	}

	.bubble {
		position: absolute;
		right: 1rem;
		max-width: 28rem;
		max-height: calc(100% - 2rem);
		overflow-y: auto;
		border: 2px solid var(--neon);
		background: color-mix(in srgb, var(--orb-bg-deep) 94%, transparent);
	}

	.beside {
		width: fit-content;
	}

	.who {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0 1rem;
		width: 100%;
		padding: 0.25rem 0.625rem;
		border: 1px solid color-mix(in srgb, var(--neon) 35%, transparent);
		background: none;
		color: white;
		font-size: 1.125rem;
		text-align: left;
	}

	.sip {
		position: absolute;
		padding: 0;
		border: 0;
		background: none;
	}

	.hint {
		position: absolute;
		bottom: 100%;
		left: 50%;
		padding: 0.125rem 0.625rem;
		border: 1px solid transparent;
		background: color-mix(in srgb, var(--orb-bg-deep) 78%, transparent);
		color: white;
		font-size: 1.125rem;
		line-height: 1.25;
		white-space: nowrap;
		transform: translateX(-50%);
	}

	.jar .hint {
		left: 0;
		transform: none;
	}

	.sip:is(:hover, :focus-visible) .hint {
		border-color: var(--neon);
		background: var(--orb-bg-deep);
	}

	.group {
		display: flex;
		flex: 1 1 0;
		gap: 0.5rem;
	}

	.slip {
		display: flex;
		flex: 1 1 0;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.375rem;
		min-width: 6.5rem;
		padding: 0.25rem 0.5rem;
		border: 1px solid color-mix(in srgb, var(--neon) 35%, transparent);
		background: color-mix(in srgb, var(--orb-bg-deep) 82%, transparent);
		color: white;
		font-size: 1.125rem;
		line-height: 1.2;
		text-align: center;
	}

	.slip:disabled {
		opacity: 0.6;
	}

	.slip:not(:disabled):is(:hover, :focus-visible),
	.who:is(:hover, :focus-visible) {
		border-color: var(--neon);
		background: var(--orb-bg-deep);
	}

	.drop {
		width: 1.5rem;
		height: 0.375rem;
	}
</style>
