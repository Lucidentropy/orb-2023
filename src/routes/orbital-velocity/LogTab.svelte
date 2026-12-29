<script lang="ts">
	import { dateOf } from '$lib/data/orbitalVelocity/calendar';
	import {
		daysOf,
		isBig,
		lineOf,
		LOG_FILTERS,
		LOG_KINDS
	} from '$lib/data/orbitalVelocity/captainsLog';
	import type { LogEntry, LogFilter } from '$lib/types/ovLog';
	import Segmented from './ui/Segmented.svelte';
	import StatusIcon, { type StatusIconId } from './ui/StatusIcon.svelte';

	interface Props {
		log: LogEntry[];
	}

	let { log }: Props = $props();

	/** How many days show at first, and how many more each press adds. */
	const PAGE = 60;
	const ICONS = { trips: 'steering', fights: 'weapons', work: 'cargo' } as const;
	const OWN_ICONS: Partial<Record<LogEntry['what'], StatusIconId>> = {
		start: 'log',
		begin: 'log',
		land: 'pin',
		lost: 'crack',
		dark: 'reboot',
		capture: 'escorts',
		hire: 'escorts',
		'escort-lost': 'escorts',
		tribute: 'standing',
		done: 'missions',
		failed: 'missions',
		quit: 'missions',
		ship: 'engines',
		license: 'skills',
		survey: 'survey',
		fish: 'fish',
		fined: 'contraband',
		jail: 'lock',
		free: 'lock',
		shark: 'cards',
		crew: 'crew',
		artifact: 'artifacts',
		stamp: 'stamps',
		rating: 'career',
		deed: 'achievements'
	};

	let filter = $state<LogFilter>('all');
	let shown = $state(PAGE);
	let days = $derived(daysOf(log, filter));

	function iconOf({ what }: LogEntry): StatusIconId {
		const { group } = LOG_KINDS[what];
		return OWN_ICONS[what] ?? (group ? ICONS[group] : 'log');
	}

	function pick(next: LogFilter) {
		filter = next;
		shown = PAGE;
	}
</script>

<div class="flex min-h-full flex-col gap-5">
	<Segmented label="What to show" options={LOG_FILTERS} value={filter} onpick={pick} />
	{#each days.slice(0, shown) as { day, entries } (day)}
		<section class="m-0 flex flex-col gap-2">
			<h3 class="game-heading m-0">
				{dateOf(day)}
				<span class="text-sm tracking-normal text-orb-subtle normal-case">Day {day}</span>
			</h3>
			<ul class="m-0 flex list-none flex-col gap-1 p-0">
				{#each entries as entry, index (index)}
					{@const big = isBig(entry)}
					<li class="m-0 flex items-start gap-3">
						<StatusIcon
							icon={iconOf(entry)}
							class={['mt-1 size-4', big ? 'text-orb-highlight' : 'text-orb-subtle']}
						/>
						<span class={big ? 'text-white' : 'text-orb-highlight'}>{lineOf(entry)}</span>
						{#if entry.first}
							<span class="mt-0.5 shrink-0 text-sm text-orb-muted">First time</span>
						{/if}
					</li>
				{/each}
			</ul>
		</section>
	{:else}
		<div class="game-empty gap-4">
			<StatusIcon icon="log" class="size-20 text-orb-subtle opacity-50" />
			<p class="m-0">Nothing like that has happened yet.</p>
		</div>
	{/each}
	{#if days.length > shown}
		<button class="game-btn-secondary self-start" onclick={() => (shown += PAGE)}>
			Show earlier days
		</button>
	{/if}
</div>
