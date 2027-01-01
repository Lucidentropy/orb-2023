<script lang="ts">
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { FIRST_JOB, INTRO, INTRO_SPEAKER } from '$lib/data/orbitalVelocity/intro';
	import { cargoText } from '$lib/data/orbitalVelocity/missions';
	import { passengerRoomOf } from '$lib/data/orbitalVelocity/outfits';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import type { IntroChoice, SavedShip, ShipClass } from '$lib/types/orbitalVelocity';
	import GameWindow from './ui/GameWindow.svelte';
	import HelmetView from './ui/HelmetView.svelte';
	import Key from './ui/Key.svelte';

	interface Props {
		/** The pilot's name. */
		name: string;
		/** Where they're docked. */
		place: string;
		ship: SavedShip;
		credits: number;
		/** How far along it is, kept outside so that opening the menu doesn't start it over. */
		step: number;
		/** What the dockmaster says to the last thing the pilot picked. */
		reply: string;
		portrait: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
		preview: (ctx: CanvasRenderingContext2D, ship: ShipClass, size: number) => void;
		ondone: (opens: 'port' | 'missions', takesJob: boolean) => void;
	}

	let {
		name,
		place,
		ship,
		credits,
		step = $bindable(),
		reply = $bindable(),
		portrait,
		preview,
		ondone
	}: Props = $props();

	/** How long things take to fade in the first time they're drawn, in ms. */
	const SETTLED = 1000;

	let now = $derived(INTRO[step]);
	let ofPort = $derived(now.shows === 'port' || now.shows === 'job');
	let hull = $derived(SHIPS[ship.shipClass]);
	let spoken = $derived(
		[reply, now.says]
			.filter(Boolean)
			.join(' ')
			.replace('{name}', () => name)
			.replace('{ship}', () => hull.name)
			.replace('{credits}', () => formatCredits(credits))
	);
	let facts = $derived.by((): [string, string][] => {
		if (now.shows === 'credits') return [['Your account', formatCredits(credits)]];
		if (now.shows === 'job')
			return [
				['Cargo', cargoText(FIRST_JOB.cargo!)],
				['Pays', formatCredits(FIRST_JOB.pay)]
			];
		if (now.shows !== 'ship') return [];
		return [
			['Your ship', hull.name],
			['Hold', `${hull.specs.cargo} t`],
			['Passengers', `${passengerRoomOf(ship)}`]
		];
	});

	function choose({ reply: answer, opens, takesJob = false }: IntroChoice) {
		if (opens) return ondone(opens, takesJob);
		reply = answer ?? '';
		step++;
	}

	const picture = (port: boolean) => (canvas: HTMLCanvasElement) => {
		const draw = () => {
			const dpr = window.devicePixelRatio || 1;
			const { clientWidth: w, clientHeight: h } = canvas;
			if (!w || !h) return;
			canvas.width = Math.round(w * dpr);
			canvas.height = Math.round(h * dpr);
			const ctx = canvas.getContext('2d')!;
			ctx.scale(dpr, dpr);
			if (port) return portrait(ctx, w, h);
			const size = Math.min(w, h);
			ctx.translate((w - size) / 2, (h - size) / 2);
			preview(ctx, hull, size);
		};
		draw();
		const timer = setTimeout(draw, SETTLED);
		return () => clearTimeout(timer);
	};
</script>

<GameWindow title={INTRO_SPEAKER.name} kicker="{INTRO_SPEAKER.role} · {place}">
	<div class="grid gap-4 md:grid-cols-[18rem_1fr]">
		<div class="game-well h-36 md:aspect-square md:h-auto">
			{#key ofPort}
				<canvas class="size-full" aria-hidden="true" {@attach picture(ofPort)}></canvas>
			{/key}
		</div>
		<div class="flex flex-col gap-4">
			<div class="flex items-start gap-4">
				<HelmetView helmet={INTRO_SPEAKER.helmet} live class="w-28 shrink-0 sm:w-36" />
				<p class="m-0 max-w-prose text-xl text-white" aria-live="polite">“{spoken}”</p>
			</div>
			<div class="flex flex-col gap-3 empty:hidden" aria-live="polite">
				{#if now.note}
					<p class="m-0 max-w-prose text-orb-muted">{now.note}</p>
				{/if}
				{#if now.keys || now.mouse}
					<div class="grid max-w-5xl items-start gap-x-8 gap-y-3 lg:grid-cols-[2fr_3fr]">
						{#if now.keys}
							<dl class="game-facts">
								{#each now.keys as { actions, does } (does)}
									<dt class="flex gap-1 self-start">
										{#each actions as action (action)}
											<Key {action} unset="No key" />
										{/each}
									</dt>
									<dd>{does}</dd>
								{/each}
							</dl>
						{/if}
						{#if now.mouse}
							<div class="flex flex-col gap-1">
								<h3 class="game-heading m-0">With the mouse</h3>
								<dl class="game-facts">
									{#each now.mouse as { how, does } (how)}
										<dt>{how}</dt>
										<dd>{does}</dd>
									{/each}
								</dl>
							</div>
						{/if}
					</div>
				{/if}
				{#if facts.length}
					<dl class="game-facts">
						{#each facts as [label, value] (label)}
							<dt>{label}</dt>
							<dd>{value}</dd>
						{/each}
					</dl>
				{/if}
			</div>
			{#key step}
				<div
					class="flex max-w-prose flex-col gap-1.5"
					role="group"
					aria-label="Your answer"
					{@attach (node) => node.querySelector('button')?.focus({ preventScroll: true })}
				>
					{#each now.choices as choice (choice.label)}
						<button class="game-tile" onclick={() => choose(choice)}>{choice.label}</button>
					{/each}
				</div>
			{/key}
		</div>
	</div>
	{#snippet actions()}
		{#if step < INTRO.length - 1}
			<button class="game-btn-secondary" onclick={() => ondone('port', false)}>Skip</button>
		{/if}
	{/snippet}
</GameWindow>
