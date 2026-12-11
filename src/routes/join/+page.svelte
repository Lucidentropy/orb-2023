<PageMeta title="Joining Orb" description="How to join our community and get in touch." />

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import Container from '$lib/ThemeHandler.svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { DISCORD_INVITE, openDiscordModal } from '$lib/stores/discord.svelte';
</script>

<Container>
	<PageHeader title="Joining Orb" subtitle="Membership is by referral, through our Discord" />

	<div class="flex flex-col gap-8 py-2">
		<div class="orb-card flex flex-col gap-4 leading-relaxed">
			<p class="mb-0">
				Joining Orb is generally done by referral from someone already in the community.
			</p>
			<p class="mb-0">
				If you're interested, the best way to get started is to jump into our Discord and get to
				know the group.
			</p>
			<div class="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2">
				<a
					class="btn btn-primary items-center gap-2"
					href={DISCORD_INVITE}
					onclick={openDiscordModal}
				>
					<img src="/images/discord.svg" alt="" class="size-4" />
					Orb Discord
				</a>
			</div>
		</div>

		<div class="alert-info">
			<span class="font-mono">ℹ</span>
			<div>
				<p class="mb-0 font-semibold">No open applications</p>
				<p class="mb-0 opacity-80">Membership is referral-based, so there's no form to fill out.</p>
			</div>
		</div>
	</div>
</Container>
