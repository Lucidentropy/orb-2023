<PageMeta title="Privacy" description="What the Clan Orb website stores about visitors and accounts, and why." />

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import Container from '$lib/ThemeHandler.svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { openDiscordModal } from '$lib/stores/discord.svelte';
</script>

<Container>
	<PageHeader title="Privacy" subtitle="What this site keeps, and why" />

	<div class="mx-auto max-w-2xl space-y-2 text-orb-highlight">
		<section>
			<h2>The short version</h2>
			<p>
				Clan Orb is a hobby site run by members of the community. It keeps what it needs for accounts and a rough idea of
				how many people visit. Nothing is sold, shared with advertisers or used to track you around the web.
			</p>
		</section>

		<section>
			<h2>If you make an account</h2>
			<ul class="space-y-2">
				<li><span class="text-white">Display name and avatar.</span> Shown to other people on the site and in games.</li>
				<li><span class="text-white">Email address.</span> Used to sign in, confirm your address and reset your password. It isn't shown to anyone else.</li>
				<li><span class="text-white">Password.</span> Stored only as an Argon2 hash, so nobody can read it, including us.</li>
				<li><span class="text-white">Discord.</span> If you sign in with Discord, the site keeps your Discord ID, username and avatar, and your email if Discord shares a confirmed one.</li>
				<li><span class="text-white">Messages from Orbot.</span> Orbital Velocity can have Orbot, our Discord bot, send you news or questions about an issue you reported, if you say so in the game. The site keeps that choice and which questions it sent. Your answers stay on Discord, where whoever works on the game reads them, with help from Claude, an AI made by Anthropic.</li>
				<li><span class="text-white">Profile.</span> The games you list, your Tribes name, GTA Online crew and who can see your profile.</li>
				<li><span class="text-white">Battle.net.</span> If you sign in with it or link it, the site keeps your Battle.net ID and BattleTag and a list of your WoW characters (name, realm, level, race, class and faction), shown on your profile.</li>
				<li><span class="text-white">Two-step authentication.</span> If you turn it on, the key your authenticator app uses and hashed copies of your recovery codes.</li>
				<li><span class="text-white">Signed-in devices.</span> For each session: when it started, when it was last used, the IP address and the browser's user agent. You can see and sign out of these from your account.</li>
				<li>
					<span class="text-white">Account activity.</span> Sign-ins, failed sign-in attempts and changes to your account
					(password, two-step authentication, linked accounts, and anything an admin changes) are logged with the time and IP address,
					so admins can spot misuse. A failed attempt with an email that has no account keeps that email. Entries are deleted
					after a year.
				</li>
				<li><span class="text-white">Role and flags.</span> Whether you're a guest, member, officer or admin on the site, plus any extra access you've been given (such as testing a game) and whether you've started or been banned from one.</li>
			</ul>
			<p class="body-secondary">
				Guest accounts, made when you play a game without signing up, hold only a generated name. They're deleted after 30 days
				without a visit.
			</p>
		</section>

		<section>
			<h2>Visiting the site</h2>
			<ul class="space-y-2">
				<li>
					<span class="text-white">Page views.</span> The site records which page was viewed, the referring site, browser,
					operating system, screen size, language and country. Visitors are counted with a hash of the IP address and browser
					mixed with a value that changes every day, so the same person can't be followed from one day to the next and the IP
					address itself isn't stored.
				</li>
				<li>
					<span class="text-white">GoatCounter.</span> Page views are also counted by
					<a href="https://www.goatcounter.com/help/privacy" target="_blank" rel="noopener noreferrer">GoatCounter</a>, a
					privacy-friendly analytics service that doesn't use cookies.
				</li>
				<li>
					<span class="text-white">Game data.</span> Pages like the WoW roster and the Tribes server list show data from
					Blizzard, Steam and game servers. Your browser talks to this site, not to them.
				</li>
			</ul>
		</section>

		<section>
			<h2>Cookies and local storage</h2>
			<ul class="space-y-2">
				<li><span class="text-white">orb_session</span> keeps you signed in. It's only set when you log in, sign up or play as a guest.</li>
				<li><span class="text-white">Discord sign-in</span> sets three short-lived cookies for about ten minutes while you're sent to Discord and back.</li>
				<li>
					<span class="text-white">Settings</span> such as your theme, layout and a few page preferences are kept in your
					browser's local storage and never sent to the server.
				</li>
			</ul>
			<p class="body-secondary">There are no advertising or tracking cookies.</p>
		</section>

		<section>
			<h2>Deleting your account</h2>
			<p>
				Open your account and choose Delete account at the bottom. Your account, sign-ins and devices are removed
				straight away. Questions go to an admin in the <button type="button" class="btn-link hover:underline" onclick={openDiscordModal}
					>Discord</button
				>.
			</p>
		</section>
	</div>
</Container>
