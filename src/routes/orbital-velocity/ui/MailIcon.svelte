<script lang="ts">
	import type { ClassValue } from 'svelte/elements';

	interface Props {
		/** The letter has been read. */
		opened?: boolean;
		class?: ClassValue;
	}

	let { opened = false, class: extra = 'size-6' }: Props = $props();

	const SEALED = 'M2 4.5h20v1.2l-10 7.8L2 5.7zM2 8.3l10 7.8 10-7.8v11.2H2z';
	const OPENED = 'M12 1.5l10 7v13H2v-13zM12 4L4.6 9.2l7.4 5.2 7.4-5.2zM4 11.2v8.3h16v-8.3l-8 5.6z';
</script>

<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class={['shrink-0', extra]}>
	<path d={opened ? OPENED : SEALED} fill-rule="evenodd" />
</svg>
