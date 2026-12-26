<script lang="ts">
	import type { ClassValue } from 'svelte/elements';
	import type { ArtifactId } from '$lib/types/orbitalVelocity';
	import { artifactPictures } from '../artifactPictures';

	interface Props {
		id: ArtifactId;
		class?: ClassValue;
	}

	let { id, class: extra = 'size-28' }: Props = $props();

	let picture = $state('');

	$effect(() => {
		const wanted = id;
		void artifactPictures().then((pictures) => {
			if (wanted === id) picture = pictures.get(wanted) ?? '';
		});
	});
</script>

<div class={['shrink-0', extra]}>
	{#if picture}
		<img src={picture} alt="" class="h-full w-full object-contain" draggable="false" />
	{/if}
</div>
