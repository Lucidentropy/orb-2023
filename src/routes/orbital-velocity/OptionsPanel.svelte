<script lang="ts">
	import {
		FRAME_LIMITS,
		HUD_SIZES,
		LEVELS,
		PIXEL_LIMITS,
		PLANET_DETAIL,
		PRESETS,
		SHIP_DETAIL,
		matchingPreset,
		type LevelKey
	} from '$lib/data/orbitalVelocity/options';
	import type { GameOptions } from '$lib/types/orbitalVelocity';
	import Blocks from './ui/Blocks.svelte';
	import GameWindow from './ui/GameWindow.svelte';
	import PerformanceWindow from './PerformanceWindow.svelte';
	import { chooseDiscordNews, loadDiscordChoice, type DiscordChoice } from './discordNews';
	import type { FrameStats } from './frameStats';
	import SavedCopies from './SavedCopies.svelte';
	import Segmented from './ui/Segmented.svelte';
	import { deviceWantsCalm } from './graphics';
	import { startingOptions, type PlayerOptions } from './playerOptions.svelte';
	import TuneSlider from './ui/TuneSlider.svelte';

	interface Props {
		options: PlayerOptions;
		/** How the game is running, or null while it isn't. */
		stats: FrameStats | null;
		/** The account whose copies of the pilot can be sent in from this browser, or null for none. */
		copiesOf: string | null;
		onrelease: () => void;
		onclose: () => void;
	}

	let { options, stats, copiesOf, onrelease, onclose }: Props = $props();

	let current = $derived(options.current);

	const starting = startingOptions();

	/** Whether the options already match these. */
	const isSet = (wanted: Partial<GameOptions>) =>
		Object.entries(wanted).every(([key, value]) => current[key as keyof GameOptions] === value);

	const QUALITY_NOTES: Record<string, string> = {
		Low: 'For phones and older computers',
		Medium: 'Nearly everything, drawn a little softer',
		High: 'How the game is meant to look'
	};

	let preset = $derived(matchingPreset(current)?.name ?? null);

	/** Null until it's known, and for good without an account. */
	let discord = $state.raw<DiscordChoice | null>(null);
	let newsSaving = $state(false);
	let newsFailed = $state(false);

	$effect(() => {
		if (options.signedIn)
			loadDiscordChoice().then(
				(choice) => (discord = choice),
				() => {}
			);
	});

	async function setNews(input: HTMLInputElement) {
		newsSaving = true;
		newsFailed = false;
		try {
			discord = await chooseDiscordNews(input.checked);
		} catch {
			newsFailed = true;
			input.checked = !!discord?.news;
		} finally {
			newsSaving = false;
		}
	}
</script>

{#snippet level(key: LevelKey)}
	<div class="setting">
		<div class="flex-1">
			<TuneSlider
				id="option-{key}"
				control={LEVELS[key]}
				value={current[key]}
				onchange={(value) => options.change({ [key]: value })}
				{onrelease}
			/>
		</div>
	</div>
{/snippet}

{#snippet choice(
	key: 'pixelLimit' | 'shipDetail' | 'planetDetail' | 'frameLimit' | 'hudSize',
	label: string,
	choices: { value: number; label: string }[]
)}
	<div class="setting">
		<span>{label}</span>
		<Segmented
			{label}
			options={choices.map(({ value, label }) => ({ id: value, label }))}
			value={current[key]}
			onpick={(value) => options.change({ [key]: value })}
		/>
	</div>
{/snippet}

{#snippet flag(
	key:
		| 'pixelated'
		| 'smoothing'
		| 'shadows'
		| 'twinkle'
		| 'asteroids'
		| 'pauseUnfocused'
		| 'metrics'
		| 'ownRing'
		| 'directional'
		| 'clickToFly'
		| 'autoLoad'
		| 'reducedMotion',
	label: string,
	note?: string
)}
	<label class="setting cursor-pointer">
		<span>
			{label}
			{#if note}
				<span id="option-{key}-note" class="block text-sm text-orb-subtle">{note}</span>
			{/if}
		</span>
		<input
			type="checkbox"
			role="switch"
			class="game-switch"
			aria-label={label}
			aria-describedby={note && `option-${key}-note`}
			checked={current[key] ?? deviceWantsCalm()}
			onchange={(e) => options.change({ [key]: e.currentTarget.checked })}
		/>
	</label>
{/snippet}

{#snippet performance()}
	{#if stats}<PerformanceWindow {stats} />{/if}
{/snippet}

<GameWindow title="Options" beside={stats ? performance : undefined} {onclose}>
	{#if stats}
		<div class="@6xl:hidden"><PerformanceWindow {stats} brief /></div>
	{/if}
	<div>
		<h3 class="game-heading">
			Graphics quality
			{#if !preset}<span class="game-tag">Custom</span>{/if}
		</h3>
		<div class="mt-2 grid grid-cols-3 gap-2 sm:gap-3" role="group" aria-label="Graphics quality">
			{#each PRESETS as { name, quality }, at (name)}
				<button
					class="game-tile game-card"
					aria-pressed={preset === name}
					onclick={() => options.change(quality)}
				>
					<span class="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
						<span class="game-text text-xl leading-none text-white uppercase">{name}</span>
						<span class="w-16"><Blocks lit={at + 1} of={PRESETS.length} /></span>
					</span>
					<span class="text-sm text-orb-muted max-sm:hidden">{QUALITY_NOTES[name]}</span>
				</button>
			{/each}
		</div>
	</div>

	<div class="grid gap-x-6 gap-y-3 lg:grid-cols-2">
		<div class="flex min-w-0 flex-col gap-3">
			<section class="group">
				<h3 class="game-heading">Sharpness</h3>
				{@render flag('pixelated', 'Big pixels, at half resolution')}
				{#if !current.pixelated}
					{@render level('resolution')}
					{@render choice('pixelLimit', 'Most pixels drawn', PIXEL_LIMITS)}
					{@render flag('smoothing', 'Smooth edges')}
				{/if}
			</section>
			<section class="group">
				<h3 class="game-heading">Ships</h3>
				{@render choice('shipDetail', 'Ship detail', SHIP_DETAIL)}
				{@render flag('shadows', 'Shadows of ships on each other')}
				{@render level('sparks')}
			</section>
			<section class="group">
				<h3 class="game-heading">Space</h3>
				{@render choice('planetDetail', 'Planet detail', PLANET_DETAIL)}
				{@render level('stars')}
				{@render flag('twinkle', 'Twinkling stars')}
				{@render level('nebula')}
				{@render level('fog')}
				{@render flag('asteroids', 'Asteroids')}
			</section>
		</div>
		<div class="flex min-w-0 flex-col gap-3">
			<section class="group">
				<h3 class="game-heading">Frame rate</h3>
				{@render choice('frameLimit', 'Limit (FPS)', FRAME_LIMITS)}
				{@render flag(
					'pauseUnfocused',
					'Stop drawing when the window isn’t in focus',
					'The game holds still until you’re back'
				)}
				{@render flag('metrics', 'Show performance numbers')}
			</section>
			<section class="group">
				<h3 class="game-heading">Display</h3>
				{@render choice('hudSize', 'Radar and instruments', HUD_SIZES)}
				{@render flag('ownRing', 'Ring around your own ship')}
				{@render flag(
					'reducedMotion',
					'Reduced motion',
					'Stars and fog hold still, and jumps fade instead of streaking past. Matches your device until you change it'
				)}
			</section>
			<section class="group">
				<h3 class="game-heading">Sound</h3>
				{@render level('flightMusic')}
				{@render level('music')}
				{@render level('crowd')}
			</section>
			<section class="group">
				<h3 class="game-heading">Mouse</h3>
				{@render flag(
					'clickToFly',
					'Click to fly',
					'The ship flies where you click or hold the mouse. When off, clicking only picks targets'
				)}
			</section>
			<section class="group">
				<h3 class="game-heading">Controller</h3>
				{@render flag(
					'directional',
					'Directional controls',
					'The ship goes the way you point. When off, left and right turn it, and up and down on the D-pad are thrust and brake'
				)}
			</section>
			<section class="group">
				<h3 class="game-heading">Starting up</h3>
				{@render flag('autoLoad', 'Load the game when the page opens')}
			</section>
			{#if discord}
				<section class="group">
					<h3 class="game-heading">Discord</h3>
					<label class="setting cursor-pointer">
						<span>
							Get news about the game from Orbot
							<span id="option-news-note" class="block text-sm text-orb-subtle">
								{#if newsFailed}
									<span class="text-danger" role="alert">That didn’t save. Try again</span>
								{:else if discord.linked}
									Now and then, as a direct message. You have to be in Orb’s Discord server
								{:else}
									You need Discord linked to your Orb account for this
								{/if}
							</span>
						</span>
						<input
							type="checkbox"
							role="switch"
							class="game-switch"
							aria-label="Get news about the game from Orbot"
							aria-describedby="option-news-note"
							checked={discord.news}
							disabled={newsSaving || (!discord.linked && !discord.news)}
							onchange={(e) => void setNews(e.currentTarget)}
						/>
					</label>
				</section>
			{/if}
			{#if copiesOf}<SavedCopies account={copiesOf} />{/if}
		</div>
	</div>
	{#snippet status()}
		{#if options.failed}
			Couldn't save your last change
		{:else if options.signedIn}
			Changes are saved to your account
		{:else}
			Changes are saved in this browser. Sign in to keep them on your account
		{/if}
	{/snippet}
	{#snippet actions()}
		<button
			class="game-btn-secondary"
			disabled={isSet(starting)}
			onclick={() => options.change(starting)}>Reset</button
		>
	{/snippet}
</GameWindow>

<style>
	.group {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.setting {
		display: flex;
		min-height: 2rem;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.25rem var(--game-gap);
		padding: 1px 0.625rem;
		border-left: 2px solid var(--orb-border);
		background: var(--game-bar);
		color: var(--orb-highlight);
		line-height: 1.25;
		transition:
			color var(--game-quick),
			background-color var(--game-quick);
	}

	label.setting {
		flex-wrap: nowrap;
	}

	.setting:is(:hover, :focus-within) {
		border-left-color: white;
		background: var(--game-lit);
		color: white;
	}
</style>
