<script lang="ts" module>
	import type { ArcadianCard, CardEffect, CardKind, ManeuverId } from '$lib/types/ovArcadian';

	/** Guns, cover, repairs and people each have a color. */
	const CARD_TONES: Record<CardKind, string> = {
		cannon: 'var(--game-afterburner)',
		repeater: 'var(--game-afterburner)',
		torpedo: 'var(--game-afterburner)',
		heavy: 'var(--game-afterburner)',
		guard: 'var(--game-shield)',
		repair: 'var(--game-fuel)',
		crew: 'var(--game-crew)',
		maneuver: 'var(--game-maneuver)'
	};

	const CARD_KINDS: Record<CardKind, string> = {
		cannon: 'Cannon',
		repeater: 'Repeater',
		torpedo: 'Torpedo',
		heavy: 'Big gun',
		guard: 'Cover',
		repair: 'Repair',
		crew: 'Crew',
		maneuver: 'Maneuver'
	};

	export const toneOf = ({ kind, electronic }: ArcadianCard) =>
		electronic ? 'var(--game-electronics)' : CARD_TONES[kind];
	/** What a card's shots do, in words, or nothing if it doesn't shoot. */
	export const statsOf = ({ hits, power, aim = 1 }: ArcadianCard) =>
		power ? `${hits ? `${hits} × ` : ''}${power} dmg, ${Math.round(aim * 100)}% hit` : '';
	const MANEUVER_GISTS: Record<ManeuverId, string> = {
		'close-in': 'All dmg +30%',
		'pull-away': 'All dmg −30%',
		'get-behind': 'More locks',
		'into-clouds': 'More cover',
		'hold-steady': 'Ends a maneuver'
	};
	const share = (by: number) => `${Math.round(by * 100)}%`;

	function effectGist(effect: CardEffect): string {
		switch (effect.kind) {
			case 'charge':
				return `${effect.by} charge`;
			case 'repair':
				return `${effect.by} hull back`;
			case 'absorb':
				return `${effect.by} shield`;
			case 'drain':
				return `They lose ${effect.by}`;
			case 'steal':
				return `Steal ${effect.by}`;
			case 'strain':
				return `${effect.by} to you`;
			case 'boost':
				return `${share(effect.by)} more dmg`;
			case 'aim':
				return `${share(effect.by)} better aim`;
			case 'dodge':
				return `Dodge ${share(effect.by)}`;
			case 'guard':
				return `Take ${share(effect.by)} less`;
			case 'mend':
				return `${effect.by} hull × ${effect.rounds}`;
			case 'jam':
				return `Jam ${effect.rounds} rounds`;
			case 'opening':
				return effect.rounds > 1 ? `${effect.rounds} target locks` : 'Target lock';
			case 'mark':
				return 'Lock you pick';
			case 'calm':
				return `${effect.by} hull, later`;
			case 'gun':
				return `${effect.rounds} gun rounds`;
			case 'intercept':
				return 'Stops torpedoes';
			case 'reverse':
				return 'Turns torpedoes';
			case 'scramble':
				return 'Ends their boosts';
			case 'cleanse':
				return 'Fixes your ship';
			case 'decoy':
				return `Decoys ${effect.rounds} rounds`;
			case 'mirror':
				return `${share(effect.by)} goes back`;
			case 'hard':
				return `Safe ${effect.rounds} rounds`;
			case 'burn':
				return `Burn ${effect.by} × ${effect.rounds}`;
			case 'leak':
				return `Leak ${effect.by} × ${effect.rounds}`;
			case 'blind':
				return `They miss ${share(effect.by)}`;
			case 'crack':
				return `They take ${share(effect.by)} more`;
			case 'pin':
				return `Hold ${effect.rounds} rounds`;
			case 'twist':
				return `New rule × ${effect.rounds}`;
			case 'deal':
				return `Draw ${effect.by}`;
			case 'train':
				return 'For good';
			case 'swap':
				return 'Swap statuses';
			case 'echo':
				return 'Copies a card';
			case 'ram':
				return `−${share(effect.by)} hull each`;
			case 'trade':
				return 'Swap charge';
			case 'snatch':
				return `Steal ${effect.by} cards`;
			case 'now':
				return 'Lands it all now';
			case 'maneuver':
				return MANEUVER_GISTS[effect.maneuver];
		}
	}

	/** The main thing a card does, in as few words as a small card has room for. */
	export const gistOf = ({ hits, power, effects }: ArcadianCard) =>
		power ? `${hits ? `${hits} × ` : ''}${power} dmg` : effects ? effectGist(effects[0]) : '';
	export const kindOf = ({ kind, electronic, captain }: ArcadianCard) =>
		captain ? 'Captain' : electronic ? 'Electronics' : CARD_KINDS[kind];
</script>

<script lang="ts">
	import { CARDS, RARITY_NAMES } from '$lib/data/orbitalVelocity/arcadianCards';
	import type { CardId, CardRarity } from '$lib/types/ovArcadian';
	import CardPicture from './CardPicture.svelte';

	interface Props {
		id: CardId;
		/** The pilot hasn't got it yet. */
		missing?: boolean;
	}

	let { id, missing = false }: Props = $props();

	const PIPS: Record<CardRarity, number> = { common: 1, uncommon: 2, rare: 3, legendary: 4 };
	let card = $derived(CARDS[id]);
</script>

<span class={['card', card.rarity, missing && 'missing']} style:--tone={toneOf(card)}>
	<span class="kind">
		<span>{kindOf(card)}</span>
		<span class="mr-auto flex gap-0.5" title={RARITY_NAMES[card.rarity]}>
			<span class="sr-only">{RARITY_NAMES[card.rarity]}</span>
			{#each { length: PIPS[card.rarity] }, at (at)}<i class="pip"></i>{/each}
		</span>
		<span class="cost" title="Costs {card.cost} charge">
			{card.cost}<svg
				class="inline-block h-4 w-3 align-[-0.1em]"
				viewBox="0 0 10 14"
				aria-hidden="true"><path d="M6 0 0 8h4l-1 6 7-9H5z" /></svg
			><span class="sr-only"> charge</span>
		</span>
	</span>
	<span class="picture">
		<CardPicture {id} class="absolute inset-0 m-auto h-full" />
		{#if card.power}
			<span class="power">{statsOf(card)}</span>
		{/if}
	</span>
	<span class="game-text name">{card.name}</span>
	<span class="text">{card.text}</span>
</span>

<style>
	.card {
		position: relative;
		display: flex;
		width: 100%;
		height: 100%;
		flex-direction: column;
		overflow: hidden;
		border-radius: 0.5rem;
		border: 1px solid var(--edge, var(--orb-border));
		border-top: 3px solid var(--tone);
		background:
			radial-gradient(
				circle at bottom left,
				color-mix(in srgb, var(--quality, var(--orb-subtle)) 45%, transparent),
				transparent 60%
			),
			radial-gradient(
				circle at top right,
				color-mix(in srgb, var(--tone) 60%, transparent),
				transparent 85%
			),
			var(--orb-bg-deep);
		color: var(--orb-highlight);
		text-align: left;
	}

	.uncommon {
		--quality: var(--orb-highlight);
		--edge: color-mix(in srgb, var(--orb-highlight) 75%, transparent);
	}

	.rare {
		--quality: var(--game-power);
		--edge: var(--game-power);
	}

	.legendary {
		--quality: var(--orb-warning);
		--edge: var(--orb-warning);
	}

	.missing {
		border-style: dashed;
		background: none;
	}

	.missing .cost {
		opacity: 0.6;
	}

	.missing .picture {
		filter: grayscale(0.7);
		opacity: 0.6;
	}

	.picture {
		position: relative;
		display: block;
		min-height: 3rem;
		flex: 1 1 3rem;
		overflow: hidden;
	}

	.cost {
		min-width: 1.75rem;
		padding: 0 0.375rem;
		background: var(--game-power);
		color: black;
		font-size: 1.25rem;
		line-height: 1.75rem;
		text-align: center;
	}

	.power {
		position: absolute;
		inset-inline: 0;
		bottom: 0;
		color: white;
		text-align: center;
		font-variant-numeric: tabular-nums;
		text-shadow:
			0 0 0.25rem black,
			0 0 0.25rem black;
	}

	.kind {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		color: color-mix(in srgb, var(--tone) 70%, var(--orb-subtle));
		font-size: 0.75rem;
		letter-spacing: 0.08em;
		line-height: 1.25;
		padding-left: 0.5rem;
		text-transform: uppercase;
	}

	.pip {
		width: 0.375rem;
		height: 0.375rem;
		background: var(--edge, var(--orb-highlight));
		transform: rotate(45deg);
	}

	.name {
		padding: 0.25rem 0.5rem 0;
		color: white;
		font-size: 1.0625rem;
		line-height: 1.15;
	}

	.text {
		padding: 0.125rem 0.5rem 0.375rem;
		font-size: 0.875rem;
		line-height: 1.2;
	}
</style>
