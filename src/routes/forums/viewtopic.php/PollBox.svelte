<script lang="ts">
	import type { PollData } from '$lib/types/forums';

	let { poll }: { poll: PollData } = $props();

	const percent = (votes: number) =>
		poll.totalVotes ? Math.round((votes / poll.totalVotes) * 100) : 0;
	const bar = (pct: number) => `pollbar${Math.min(5, Math.floor(pct / 20) + 1)}`;
</script>

<form method="post">
	<div class="panel">
		<div class="inner">
			<span class="corners-top"><span></span></span>
			<div class="content">
				<!-- eslint-disable svelte/no-at-html-tags -->
				<h2>{@html poll.title}</h2>
				<fieldset class="polls">
					{#each poll.options as option (option.id)}
						{@const pct = percent(option.votes)}
						<dl>
							<dt>{@html option.text}</dt>
							<dd class="resultbar">
								<div class={bar(pct)} style:width="{pct}%">{option.votes}</div>
							</dd>
							<dd>{option.votes === 0 ? 'No votes' : `${pct}%`}</dd>
						</dl>
					{/each}
					<dl>
						<dt>&nbsp;</dt>
						<dd class="resultbar">Total votes : {poll.totalVotes}</dd>
					</dl>
				</fieldset>
			</div>
			<span class="corners-bottom"><span></span></span>
		</div>
	</div>
</form>
