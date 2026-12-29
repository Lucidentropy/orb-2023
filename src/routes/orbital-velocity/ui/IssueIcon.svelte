<script module lang="ts">
	import type { IssueArea, IssueKind } from '$lib/types/orbitalVelocity';

	/** Each picture on a 16 by 16 grid, as lines. */
	const ICONS: Record<IssueKind | IssueArea, string> = {
		bug: 'M4.5 8.5a3.5 3.5 0 0 1 7 0V10a3.5 3.5 0 0 1-7 0zM8 5v8.5M5.8 5.2a2.2 2.2 0 0 1 4.4 0M6 3 4.8 1.6M10 3l1.2-1.4M4.5 7.5 2 6M4.5 9.5h-3M5 11.5l-2.5 2M11.5 7.5 14 6M11.5 9.5h3M11 11.5l2.5 2',
		looks: 'M1 8c2-3.3 4.3-5 7-5s5 1.7 7 5c-2 3.3-4.3 5-7 5S3 11.3 1 8zM8 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
		slow: 'M2.5 12.5a6.5 6.5 0 1 1 11 0M8 9.5 4.8 6.8M7.2 12.5h1.6',
		balance: 'M8 2v12M5 14h6M2.5 4.5h11M2.7 4.5 1 9.5h3.4zM13.3 4.5l-1.7 5H15z',
		idea: 'M6 11.5c0-1.5-2-2.3-2-5a4 4 0 0 1 8 0c0 2.7-2 3.5-2 5zM6.5 14h3',
		other: 'M2 3h12v8H7l-3 3v-3H2zM5 7h.01M8 7h.01M11 7h.01',
		flight: 'M8 1.5l4.5 12L8 11l-4.5 2.5z',
		combat:
			'M8 3.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM8 1v4.5M8 10.5V15M1 8h4.5M10.5 8H15',
		ships: 'M8 1.5l5.5 3v7L8 14.5l-5.5-3v-7zM2.5 4.5l5.5 3 5.5-3M8 7.5v7',
		npcs: 'M8 1l2.2 5.5L8 5.5l-2.2 1zM3.5 8.5l2.2 5.5-2.2-1-2.2 1zM12.5 8.5l2.2 5.5-2.2-1-2.2 1z',
		landing: 'M8 1.5v8M4.5 6.5 8 10l3.5-3.5M2 13.5h12',
		jumping: 'M1.5 8h9M7.5 5l3 3-3 3M14 2.5v11',
		space:
			'M8 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4.2 9.2C2.1 10.5.9 11.7 1.2 12.3c.5.9 4-.4 7.8-2.6s6.3-4.6 5.8-5.5c-.3-.6-1.9-.3-4.1.6',
		interface: 'M1.5 3h13v10h-13zM1.5 6h13M4 9h5'
	};
</script>

<script lang="ts">
	import type { ClassValue } from 'svelte/elements';

	interface Props {
		icon: IssueKind | IssueArea;
		class?: ClassValue;
	}

	let { icon, class: extra = 'size-4' }: Props = $props();
</script>

<svg
	viewBox="0 0 16 16"
	fill="none"
	stroke="currentColor"
	stroke-width="1.2"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
	class={['shrink-0', extra]}
>
	<path d={ICONS[icon]} />
</svg>
