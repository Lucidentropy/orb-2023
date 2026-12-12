<PageMeta title="Joining Orb" description="How to join our community and get in touch." />

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import Container from '$lib/ThemeHandler.svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { DISCORD_INVITE, openDiscordModal } from '$lib/stores/discord.svelte';

	const rules = ['Be a nice person', "Don't talk politics"];
</script>

<Container>
	<PageHeader title="Joining Orb" subtitle="Membership is by referral, through a game or our Discord" />

	<div class="mx-auto flex max-w-4xl flex-col py-4">
		<p class="lead m-0 font-display text-2xl leading-snug text-white sm:text-3xl">
			Orb is a group of friends who've been gaming together since 2000. New people come in
			through people already here.
		</p>

		<dl class="m-0 mt-10">
			<div class="row">
				<dt class="row-label">How it works</dt>
				<dd class="m-0 leading-relaxed text-orb-highlight">
					Joining Orb is done by referral. Most people get to know us by playing alongside us in a
					game, like our WoW guild, or by being brought in by someone already in the community.
					There are no open applications and no form to fill out.
				</dd>
			</div>

			<div class="row">
				<dt class="row-label">Getting started</dt>
				<dd class="m-0 flex flex-col items-start gap-4 leading-relaxed text-orb-highlight">
					<span
						>Group up with us in one of the games we play, or come hang out in our Discord and get
						to know everyone.</span
					>
					<a
						class="btn btn-primary items-center gap-2"
						href={DISCORD_INVITE}
						onclick={openDiscordModal}
					>
						<img src="/images/discord.svg" alt="" class="size-4" />
						Orb Discord
					</a>
				</dd>
			</div>

			<div class="row">
				<dt class="row-label">House rules</dt>
				<dd class="m-0 flex flex-wrap items-center gap-x-4 gap-y-1 font-display text-lg text-white">
					{#each rules as rule, i (rule)}
						{#if i > 0}<span class="text-orb-subtle">{'{-o-}'}</span>{/if}
						<span>{rule}</span>
					{/each}
				</dd>
			</div>
		</dl>
	</div>
</Container>

<style>
	.lead {
		text-shadow: 0 0 24px color-mix(in srgb, var(--orb-highlight) 35%, transparent);
	}

	.row {
		display: grid;
		gap: 0.5rem;
		padding: 1.5rem 0;
		border-top: 1px solid var(--orb-border-faint);
	}

	.row:last-child {
		border-bottom: 1px solid var(--orb-border-faint);
	}

	.row-label {
		font-family: var(--font-mono);
		font-size: 0.75rem;
		text-transform: uppercase;
		letter-spacing: 0.2em;
		color: var(--color-orb-subtle);
		padding-top: 0.3rem;
	}

	@media (min-width: 640px) {
		.row {
			grid-template-columns: 12rem minmax(0, 1fr);
			gap: 2rem;
		}
	}
</style>
