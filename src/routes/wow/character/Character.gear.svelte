<script lang="ts">
	import type { Snippet } from 'svelte';
	import { fade } from 'svelte/transition';
	import { WOW_POSES, readyAnimations } from '$lib/data/wow/poses';
	import CharacterModel, { START_TURN } from './Character.model.svelte';
	import CharacterSlot from './Character.slot.svelte';
	import type {
		WowCharacterData,
		WowEditionConfig,
		WowSlotItem,
		WowMediaAsset
	} from '$lib/types/wow';

	let {
		charData,
		edition,
		panel,
		panelWide = false
	}: {
		charData: WowCharacterData | null;
		edition: WowEditionConfig;
		/** Shown over the gear in place of the slots, with the model still behind it. */
		panel?: Snippet;
		/** Lets the panel run across the info panel too on wide screens. */
		panelWide?: boolean;
	} = $props();

	const TURN = Math.PI / 4;
	const PET_SIT = ['SitGround', 'SitGroundDown', 'Sit'];

	const leftSlots = [
		'HEAD',
		'NECK',
		'SHOULDER',
		'BACK',
		'CHEST',
		'SHIRT',
		'TABARD',
		'WRIST',
		'MAIN_HAND'
	];
	const rightSlots = $derived([
		'HANDS',
		'WAIST',
		'LEGS',
		'FEET',
		'FINGER_1',
		'FINGER_2',
		'TRINKET_1',
		'TRINKET_2',
		'OFF_HAND',
		...(edition.id === 'forever' ? ['RANGED'] : [])
	]);

	const slotMap = $derived(charData?.equipment?.slotMap ?? ({} as Record<string, WowSlotItem>));
	const equipped = $derived(Object.values(slotMap));
	const hasMog = $derived(equipped.some((item) => item.look));
	let mogged = $state(false);

	let model = $state<ReturnType<typeof CharacterModel>>();
	let ready = $state(false);
	let animations = $state<string[]>([]);
	let animation = $state('Stand');
	let paused = $state(false);
	let showControls = $state(false);
	let companionReady = $state(false);
	let companionAnimations = $state<string[]>([]);

	const companion = $derived(charData?.companion ?? null);
	const isHunterPet = $derived(companion?.guessed === false);
	// Hunter pets sit at their owner's side when the model has a sit; demons stand ready.
	const companionAnimation = $derived(
		(isHunterPet && PET_SIT.find((a) => companionAnimations.includes(a))) || 'Stand'
	);

	const poses = $derived.by(() => {
		const available = new Set(animations);
		const stance = readyAnimations(slotMap['MAIN_HAND']?.inventory_type?.type);
		return WOW_POSES.map((pose) => ({
			label: pose.label,
			animation: (pose.id === 'ready' ? stance : pose.animations).find((a) => available.has(a))
		})).filter((pose): pose is { label: string; animation: string } => !!pose.animation);
	});

	const otherAnimations = $derived(
		animations.filter((a) => !poses.some((p) => p.animation === a)).sort()
	);

	function pick(name: string) {
		animation = name;
		paused = false;
	}

	function reset() {
		pick('Stand');
		model?.resetView();
	}
</script>

{#if charData?.equipment}
	<div
		class="relative grid h-full grid-cols-1 gap-x-3 gap-y-1 md:gap-y-5 p-4 md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)_minmax(0,17rem)] md:p-6"
	>
		<div
			class="relative mb-4 h-[26rem] md:mb-0 md:col-span-3 md:col-start-1 md:row-start-1 md:h-auto md:min-h-[44rem]"
		>
			<!-- Drawn first, so the character stands in front of it; it ignores the mouse to keep the slots usable -->
			{#if companion && edition.features.model3d}
				<div
					class="companion pointer-events-none absolute hidden md:block"
					class:hunter-pet={isHunterPet}
				>
					<div class="companion-model absolute inset-0">
						<CharacterModel
							npcDisplayId={companion.displayId}
							bind:ready={companionReady}
							bind:animations={companionAnimations}
							animation={companionAnimation}
							startTurn={START_TURN}
						/>
					</div>
					{#if companionReady && !companion.guessed}
						<p
							class="companion-label absolute inset-x-0 bottom-0 mb-0 text-center text-xs leading-tight"
							transition:fade={{ duration: 400 }}
						>
							<span class="block font-semibold text-white"
								>{companion.name ?? companion.creature}</span
							>
							{#if companion.name && companion.name !== companion.creature}
								<span class="text-orb-muted">{companion.creature}</span>
							{/if}
						</p>
					{/if}
				</div>
			{/if}
			<!-- On wide screens the model reaches under the info panel, staying centred over the gear -->
			<div class="model-reach absolute inset-0" class:pointer-events-none={panel}>
				<CharacterModel
					bind:this={model}
					bind:ready
					bind:animations
					{animation}
					{paused}
					realm={edition.features.model3d ? charData.meta?.realm : undefined}
					name={edition.features.model3d ? charData.meta?.name : undefined}
					fallbackUrl={charData.media?.assets?.find((a: WowMediaAsset) => a.key === 'main-raw')
						?.value}
				/>
			</div>

			{#if (ready || hasMog) && !panel}
				<div
					class="controls pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-1.5 px-2"
					transition:fade={{ duration: 200 }}
				>
					{#if showControls}
						<div
							id="model-controls"
							class="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 rounded border border-border-faint/50 bg-black/60 p-1.5 backdrop-blur-sm"
							transition:fade={{ duration: 150 }}
						>
							<button
								type="button"
								class="btn-ghost btn-sm"
								title="Turn left"
								aria-label="Turn left"
								onclick={() => model?.turn(-TURN)}>⟲</button
							>
							<label class="sr-only" for="pose-select">Pose</label>
							<select
								id="pose-select"
								class="field-input w-40 py-1 text-xs"
								value={animation}
								onchange={(e) => pick(e.currentTarget.value)}
							>
								<optgroup label="Poses">
									{#each poses as pose (pose.label)}
										<option value={pose.animation}>{pose.label}</option>
									{/each}
								</optgroup>
								<optgroup label="All animations">
									{#each otherAnimations as name (name)}
										<option value={name}>{name.replace(/([a-z])([A-Z0-9])/g, '$1 $2')}</option>
									{/each}
								</optgroup>
							</select>
							<button
								type="button"
								class="btn-ghost btn-sm"
								title="Turn right"
								aria-label="Turn right"
								onclick={() => model?.turn(TURN)}>⟳</button
							>
							<button
								type="button"
								class="btn-ghost btn-sm w-16"
								aria-pressed={paused}
								onclick={() => (paused = !paused)}>{paused ? 'Play' : 'Pause'}</button
							>
							<button type="button" class="btn-ghost btn-sm" onclick={reset}>Reset</button>
						</div>
					{/if}
					<div class="flex items-center gap-4">
						{#if ready}
							<button
								type="button"
								class="btn-link pointer-events-auto text-xs uppercase tracking-wider text-orb-subtle hover:text-orb-highlight"
								aria-expanded={showControls}
								aria-controls="model-controls"
								onclick={() => (showControls = !showControls)}
								>{showControls ? 'Hide animation controls' : 'Animation controls'}</button
							>
						{/if}
						{#if hasMog}
							<button
								type="button"
								class="btn-link pointer-events-auto text-xs uppercase tracking-wider hover:text-orb-highlight {mogged
									? 'text-orb-highlight'
									: 'text-orb-subtle'}"
								aria-pressed={mogged}
								onclick={() => (mogged = !mogged)}
								>{mogged ? 'Show equipped gear' : 'Show transmog'}</button
							>
						{/if}
					</div>
				</div>
			{/if}
		</div>

		<!-- The columns sit over the model, so only the slots themselves take the mouse -->
		<div
			class="slots pointer-events-none z-10 flex flex-col gap-1 md:col-start-1 md:row-start-1"
			class:hidden-slots={panel}
		>
			{#each leftSlots as slotType (slotType)}
				<CharacterSlot {slotType} item={slotMap[slotType]} {equipped} {edition} {mogged} />
			{/each}
		</div>

		<div
			class="slots pointer-events-none z-10 flex flex-col gap-1 md:col-start-3 md:row-start-1"
			class:hidden-slots={panel}
		>
			{#each rightSlots as slotType (slotType)}
				<CharacterSlot
					{slotType}
					item={slotMap[slotType]}
					{equipped}
					{edition}
					{mogged}
					align="right"
				/>
			{/each}
		</div>

		{#if panel}
			<!-- The blur sits on its own layer: on the panel itself it would trap fixed-position tooltips inside -->
			<div
				class="tab-panel-bg absolute inset-3 z-20 rounded border border-border-faint/50 md:inset-6"
				class:panel-wide={panelWide}
				transition:fade={{ duration: 250 }}
			></div>
			<div
				class="tab-panel absolute inset-3 z-20 overflow-y-auto rounded md:inset-6"
				class:panel-wide={panelWide}
				transition:fade={{ duration: 250 }}
			>
				{@render panel()}
			</div>
		{/if}
	</div>
{:else}
	<div class="py-8 text-center text-xs text-orb-subtle">Loading gear...</div>
{/if}

<style>
	@media (min-width: 48rem) {
		.model-reach {
			top: -1.5rem;
			bottom: -1.5rem;
		}
	}

	@media (min-width: 64rem) {
		.model-reach {
			left: calc(-1 * (var(--aside-w, 0px) + 1.5rem));
			right: calc(-1 * (var(--aside-w, 0px) + 1.5rem));
		}
	}

	/* Behind the character and off to its right, standing a little further back on the ground */
	.companion {
		left: calc(50% + 4rem);
		bottom: 4%;
		width: min(30rem, 50%);
		height: 65%;
	}

	.hunter-pet {
		bottom: 0;
		height: 100%;
	}

	.hunter-pet .companion-model {
		top: auto;
		bottom: 4%;
		height: 65%;
		transform: translateY(100px) scale(1.3);
	}

	.companion-label {
		text-shadow:
			0 1px 3px #000,
			0 0 10px #000;
	}

	.slots {
		transition: opacity 250ms ease;
	}

	.slots.hidden-slots {
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 250ms ease,
			visibility 0s 250ms;
	}

	@media (min-width: 64rem) {
		.panel-wide {
			right: calc(1.5rem - var(--aside-w, 0px));
		}
	}

	.tab-panel {
		container-type: size;
	}

	.tab-panel-bg {
		background: color-mix(in srgb, var(--orb-bg-deep) 78%, transparent);
		backdrop-filter: blur(3px);
		box-shadow:
			0 0 0 1px rgba(0, 0, 0, 0.6),
			0 0 24px 10px rgba(0, 0, 0, 0.85),
			0 0 60px 24px rgba(0, 0, 0, 0.6);
	}
</style>
