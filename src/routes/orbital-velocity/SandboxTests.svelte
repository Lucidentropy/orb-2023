<script lang="ts" module>
	import { SvelteSet } from 'svelte/reactivity';

	/** The open categories and submenus, kept while the window is closed. */
	const open = new SvelteSet<string>();

	export function revealTest(group: string, subgroup?: string) {
		open.add(group);
		if (subgroup) open.add(group + '/' + subgroup);
	}
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import {
		SANDBOX_GROUPS,
		SANDBOX_SCENARIOS,
		type SandboxScenario
	} from '$lib/data/orbitalVelocity/sandboxScenarios';
	import { padTest } from './PadTest.svelte';
	import HoverTip from './ui/HoverTip.svelte';

	interface Props {
		/** Tests to draw attention to, by ID, each with why or an empty text. */
		flags: Record<string, string>;
		/** Changes the Sandbox, here and in every other game that's there. */
		onsend: (command: { do: string } & Record<string, unknown>) => void;
	}

	let { flags, onsend }: Props = $props();

	const anyFlagged = (tests: SandboxScenario[]) => tests.some(({ id }) => id in flags);

	const groups = SANDBOX_GROUPS.toSorted().map((group) => {
		const tests = SANDBOX_SCENARIOS.filter((one) => one.group === group).sort((a, b) =>
			a.label.localeCompare(b.label)
		);
		const names = [...new Set(tests.flatMap(({ subgroup }) => subgroup ?? []))].sort();
		return {
			group,
			count: tests.length + (group === 'Controller' ? 1 : 0),
			submenus: names.map((name) => ({
				name,
				tests: tests.filter(({ subgroup }) => subgroup === name)
			})),
			tests: tests.filter(({ subgroup }) => !subgroup),
			all: tests
		};
	});
</script>

{#each groups as { group, count, submenus, tests, all } (group)}
	{#snippet inside()}
		{#if group === 'Controller'}
			{#snippet padAbout()}
				Shows every button and stick you use on a controller, with its code, at the bottom of the
				screen. This one leaves the game as it is.
			{/snippet}
			<HoverTip reachable class="block">
				<button
					class="game-btn-secondary w-full"
					id="sandbox-tool-controller"
					aria-pressed={padTest.shown}
					onclick={() => (padTest.shown = !padTest.shown)}
					>{padTest.shown ? 'Hide the controller test' : 'Controller test'}</button
				>
				{#snippet tip()}{@render box(padAbout)}{/snippet}
			</HoverTip>
		{/if}
		{#each submenus as { name, tests } (name)}
			{#snippet submenu()}{@render buttons(tests)}{/snippet}
			{@render menu(`${group}/${name}`, name, tests.length, anyFlagged(tests), submenu)}
		{/each}
		{@render buttons(tests)}
	{/snippet}
	{@render menu(group, group, count, anyFlagged(all), inside)}
{/each}

{#snippet menu(id: string, name: string, count: number, flagged: boolean, inside: Snippet)}
	<div>
		<svelte:element this={id === name ? 'h3' : 'h4'} class="m-0">
			<button
				class="game-btn-secondary game-btn-small w-full"
				aria-expanded={open.has(id)}
				onclick={() => open.delete(id) || open.add(id)}
			>
				<span class="w-3" aria-hidden="true">{open.has(id) ? '−' : '+'}</span>
				<span class={['grow text-left', flagged && 'text-(--orb-warning)']}
					>{name}{#if flagged}{@render alert()}{/if}</span
				>
				<span class="tabular-nums">{count}</span>
			</button>
		</svelte:element>
		{#if open.has(id)}
			<div class="ml-3 flex flex-col gap-2 border-l border-border-faint py-2 pl-3">
				{@render inside()}
			</div>
		{/if}
	</div>
{/snippet}

{#snippet buttons(tests: SandboxScenario[])}
	{#each tests as { id, label, about } (id)}
		{#snippet text()}
			{#if flags[id]}<span class="mb-1 block text-(--orb-warning)">{flags[id]}</span>{/if}
			{about}
			<span class="mt-1 block text-(--orb-muted)">Starts over with a new pilot.</span>
		{/snippet}
		<HoverTip reachable class="block">
			<button
				id="sandbox-tool-test-{id}"
				class={['game-btn-secondary w-full', id in flags && 'text-(--orb-warning)!']}
				onclick={() => onsend({ do: 'scenario', what: id })}
			>
				{label}{#if id in flags}{@render alert()}{/if}
			</button>
			{#snippet tip()}{@render box(text)}{/snippet}
		</HoverTip>
	{/each}
{/snippet}

{#snippet alert()}
	<span class="sr-only">, something to look at</span>
{/snippet}

{#snippet box(text: Snippet)}
	<span class="block border border-border bg-bg-deep px-3 py-1.5 text-orb-highlight"
		>{@render text()}</span
	>
{/snippet}
