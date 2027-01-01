<script lang="ts">
	import { CARDS } from '$lib/data/orbitalVelocity/arcadianCards';
	import { captainPicture } from '$lib/data/orbitalVelocity/pictures';
	import { BATTLE } from '$lib/orbitalVelocity/arcadian';
	import { seededRandom } from '$lib/orbitalVelocity/random';
	import type { PilotHelmet, ShipClassId } from '$lib/types/orbitalVelocity';
	import type { BattleEvent, BattleSide } from '$lib/types/ovArcadian';
	import { onMount } from 'svelte';
	import { ArcadianFight, LANDS } from './arcadianFight';
	import { Stage } from './stage';
	import HelmetView from './ui/HelmetView.svelte';

	interface Props {
		ships: Record<BattleSide, ShipClassId>;
		/** Who the other one is, whose ship can have its own paint. */
		opponent: string;
		helmets: Record<BattleSide, PilotHelmet>;
		/** What's happening right now, which `step` counts up for. */
		events: BattleEvent[];
		step: number;
		calm: boolean;
	}

	let { ships, opponent, helmets, events, step, calm }: Props = $props();

	const random = seededRandom(7);
	const STARS = Array.from({ length: 70 }, () => ({
		left: random() * 100,
		top: random() * 100,
		size: random() < 0.15 ? 2 : 1,
		light: 0.25 + random() * 0.6
	}));

	const at = (side: BattleSide) => events.filter((event) => victimOf(event) === side);
	/** Whose ship it shows on: a shot shows on the one it's fired at. */
	const victimOf = ({ side, what }: BattleEvent): BattleSide =>
		what === 'hit' || what === 'miss' ? (side === 'me' ? 'foe' : 'me') : side;

	const pictureOf = (side: BattleSide) => {
		const captain = side === 'foe' ? opponent : '';
		return captainPicture(captain, ships[side], 'large') ?? captainPicture(captain, ships[side]);
	};

	let down = $derived(events.find(({ what }) => what === 'down')?.side);

	function says({ what, card, amount, opening }: BattleEvent): string {
		switch (what) {
			case 'charge':
				return `+${BATTLE.charge.order} charge`;
			case 'brace':
				return 'Brace';
			case 'hit':
				return `${opening ? 'Locked on! ' : ''}${amount}`;
			case 'miss':
				return 'Miss';
			case 'repair':
				return `+${amount}`;
			case 'burn':
				return `−${amount}`;
			case 'mirrored':
				return `Mirrored −${amount}`;
			case 'saved':
				return `Back with ${amount}`;
			case 'undone':
				return 'Repair ruined';
			case 'intercepted':
				return 'Shot down';
			case 'spent':
				return 'No charge';
			case 'jammed':
				return 'Jammed';
			case 'down':
				return '';
			default:
				return CARDS[card!].name;
		}
	}

	let screen: HTMLCanvasElement;
	const places = $state<Partial<Record<BattleSide, HTMLElement>>>({});
	let waiting: BattleEvent[] = [];
	let wake = () => {};

	$effect(() => {
		waiting = events;
		if (events.length) wake();
	});

	const berthOf = ({ offsetLeft, offsetTop, offsetWidth, offsetHeight }: HTMLElement) => ({
		x: offsetLeft + offsetWidth / 2,
		y: offsetTop + offsetHeight / 2,
		w: offsetWidth,
		h: offsetHeight
	});

	onMount(() => {
		const stage = calm ? null : Stage.create(screen, true);
		if (!stage) return;
		const fight = new ArcadianFight(stage);
		let frame = 0;
		let last = 0;
		let gone = false;
		const move = (now: number) => {
			const dt = Math.min(0.1, Math.max(0, now - last) / 1000);
			last = now;
			const { clientWidth: w, clientHeight: h } = screen;
			const scale = Math.min(2, devicePixelRatio);
			const [columns, rows] = [Math.round(w * scale), Math.round(h * scale)];
			if (screen.width !== columns) screen.width = columns;
			if (screen.height !== rows) screen.height = rows;
			fight.place(w, h, { me: berthOf(places.me!), foe: berthOf(places.foe!) });
			if (waiting.length) fight.show(waiting);
			waiting = [];
			fight.step(dt);
			fight.draw(scale, dt);
			frame = fight.busy ? requestAnimationFrame(move) : 0;
			screen.style.visibility = frame ? 'visible' : 'hidden';
		};
		fight
			.start()
			.then(() => {
				if (gone) return;
				wake = () => {
					if (frame) return;
					last = performance.now();
					frame = requestAnimationFrame(move);
				};
				if (waiting.length) wake();
			})
			.catch((err) => console.error('[orbital-velocity] card battle effects failed:', err));
		return () => {
			gone = true;
			cancelAnimationFrame(frame);
			fight.dispose();
			stage.dispose();
		};
	});
</script>

<div class={['stage', calm && 'calm']} style:--lands="{LANDS}s" aria-hidden="true">
	{#each STARS as { left, top, size, light }, index (index)}
		<i
			class="star"
			style:left="{left}%"
			style:top="{top}%"
			style:width="{size}px"
			style:height="{size}px"
			style:opacity={light}
		></i>
	{/each}
	{#each ['me', 'foe'] as const as side (side)}
		<div bind:this={places[side]} class={['ship', side, down === side && 'down']}>
			{#key at(side).some(({ what }) => what === 'hit') ? step : 0}
				<img
					src={pictureOf(side)}
					alt=""
					class={{ hit: at(side).some(({ what }) => what === 'hit') }}
				/>
			{/key}
			{#if at(side).some(({ what }) => what === 'brace')}<i class="braced"></i>{/if}
		</div>
	{/each}
	{#each ['me', 'foe'] as const as side (side)}
		<div class={['head', side]}>
			<HelmetView helmet={helmets[side]} live bare mirrored={side === 'foe'} class="h-full" />
		</div>
	{/each}
	<canvas class="shots" bind:this={screen}></canvas>
	{#key step}
		{#each ['me', 'foe'] as const as side (side)}
			{#each at(side) as event, index (index)}
				<span
					class={['says game-text', side, event.what, event.opening && 'opening']}
					style:--index={index}>{says(event)}</span
				>
			{/each}
		{/each}
	{/key}
</div>

<style>
	.stage {
		position: absolute;
		inset: 0;
		overflow: clip;
		background: radial-gradient(
			ellipse at 70% 120%,
			color-mix(in srgb, var(--orb-highlight) 16%, var(--orb-bg-deep)),
			var(--orb-bg-deep) 65%
		);
	}

	.star {
		position: absolute;
		background: white;
	}

	.ship {
		position: absolute;
		top: 22%;
		bottom: 3.5rem;
		width: 20%;
		transition: opacity 0.4s 1s ease-in;
	}

	.ship.me {
		left: 1%;
	}

	.ship.foe {
		right: 1%;
	}

	.ship img {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}

	.ship.foe {
		transform: scaleX(-1);
	}

	.ship.down {
		opacity: 0.15;
	}

	.hit {
		animation: shake 0.45s var(--lands);
	}

	.braced {
		position: absolute;
		inset: 5% -4%;
		border: 2px solid var(--game-shield);
		border-radius: 50%;
		background: color-mix(in srgb, var(--game-shield) 18%, transparent);
	}

	.head {
		position: absolute;
		bottom: 0;
		height: 36%;
		aspect-ratio: 1;
		pointer-events: none;
	}

	.head.me {
		left: 0;
	}

	.head.foe {
		right: 0;
	}

	.says {
		position: absolute;
		z-index: 4;
		bottom: calc(40% + var(--index) * 1.75rem);
		width: 20%;
		color: white;
		font-size: 1.125rem;
		line-height: 1.75rem;
		text-align: center;
		text-shadow:
			0 0 0.375rem black,
			0 0 0.375rem black,
			0 0 0.375rem black;
		animation: rise 0.9s both;
	}

	.says.me {
		left: 1%;
	}

	.says.foe {
		right: 1%;
	}

	.says:is(.hit, .miss) {
		animation-delay: var(--lands);
	}

	.says.hit {
		color: var(--orb-danger-muted);
		font-size: 2rem;
	}

	.says.hit.foe {
		color: white;
	}

	.says.opening {
		color: var(--orb-warning);
		font-size: 2.5rem;
	}

	.says.repair {
		color: var(--game-fuel);
	}

	.says.burn,
	.says.mirrored {
		color: var(--game-afterburner);
	}

	.says.charge {
		color: var(--game-power);
	}

	.says.miss {
		color: var(--orb-highlight);
	}

	.shots {
		position: absolute;
		inset: 0;
		z-index: 3;
		width: 100%;
		height: 100%;
		pointer-events: none;
		visibility: hidden;
	}

	.calm :is(.hit, .says) {
		animation: none;
	}

	@media (width < 48rem) {
		.ship {
			top: 4.25rem;
			bottom: auto;
			width: 25%;
			height: 4rem;
		}

		.says {
			top: calc(4.5rem + var(--index) * 1.75rem);
			bottom: auto;
			width: 40%;
		}
	}

	@keyframes shake {
		20% {
			translate: -8px 3px;
		}
		40% {
			translate: 7px -4px;
		}
		60% {
			translate: -5px -2px;
		}
		80% {
			translate: 3px 2px;
		}
	}

	@keyframes rise {
		from {
			opacity: 0;
			translate: 0 0.75rem;
		}
		25% {
			opacity: 1;
			translate: 0 0;
		}
	}
</style>
