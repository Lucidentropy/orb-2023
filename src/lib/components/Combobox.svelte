<script lang="ts">
	import type { ComboOption } from '$lib/types/combobox';

	let {
		value = $bindable(''),
		options: all,
		id,
		name,
		placeholder = '',
		required = false,
		maxlength,
		allowNew = true,
		newLabel = 'New'
	}: {
		value: string;
		options: ComboOption[];
		id: string;
		name?: string;
		placeholder?: string;
		required?: boolean;
		maxlength?: number;
		allowNew?: boolean;
		newLabel?: string;
	} = $props();

	let open = $state(false);
	let typed = $state(false);
	let active = $state(-1);

	const options = $derived.by(() => {
		const query = typed ? value.trim().toLowerCase() : '';
		return all.filter((o) => o.value.toLowerCase().includes(query));
	});
	const isNew = $derived(
		allowNew && value.trim() !== '' && !all.some((o) => o.value.toLowerCase() === value.trim().toLowerCase())
	);

	let anchor = $state<HTMLDivElement | null>(null);

	/** Shows the list in the top layer under the field, so the modal's scrolling panel can't clip it. */
	function floating(list: HTMLElement) {
		const place = () => {
			if (!anchor) return;
			const box = anchor.getBoundingClientRect();
			const below = window.innerHeight - box.bottom - 8;
			const up = below < 160 && box.top > below;
			list.style.left = `${box.left}px`;
			list.style.width = `${box.width}px`;
			list.style.maxHeight = `${Math.min(256, (up ? box.top : below) - 8)}px`;
			list.style.top = up ? 'auto' : `${box.bottom + 4}px`;
			list.style.bottom = up ? `${window.innerHeight - box.top + 4}px` : 'auto';
		};
		list.showPopover();
		place();
		window.addEventListener('scroll', place, true);
		window.addEventListener('resize', place);
		return {
			destroy() {
				window.removeEventListener('scroll', place, true);
				window.removeEventListener('resize', place);
			}
		};
	}

	function show() {
		open = true;
		typed = false;
		active = options.findIndex((o) => o.value === value);
	}

	function choose(option: string) {
		value = option;
		open = false;
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			if (!open) return show();
			const by = event.key === 'ArrowDown' ? 1 : -1;
			active = (active + by + options.length) % options.length;
		} else if (event.key === 'Enter' && open && options[active]) {
			event.preventDefault();
			choose(options[active].value);
		} else if (event.key === 'Escape' && open) {
			event.stopPropagation();
			open = false;
		}
	}
</script>

<div class="relative">
	<div class="flex" bind:this={anchor}>
		<input
			{id}
			{name}
			class="field-input rounded-r-none"
			{placeholder}
			autocomplete="off"
			role="combobox"
			aria-expanded={open}
			aria-controls="{id}-list"
			{maxlength}
			{required}
			bind:value
			onclick={() => !open && show()}
			onblur={() => (open = false)}
			oninput={() => {
				open = true;
				typed = true;
				active = 0;
			}}
			{onkeydown}
		/>
		<button
			type="button"
			class="btn-secondary rounded-l-none border-l-0 px-3"
			tabindex="-1"
			aria-label="Show all options"
			onmousedown={(e) => {
				e.preventDefault();
				if (open) open = false;
				else {
					document.getElementById(id)?.focus();
					show();
				}
			}}>▼</button
		>
	</div>
	{#if open && (options.length || isNew)}
		<ul id="{id}-list" role="listbox" class="combo-list m-0 list-none p-0 shadow-panel" popover="manual" use:floating>
			{#each options as option, i (option.value)}
				<li role="option" aria-selected={i === active}>
					<button
						type="button"
						class="btn-ghost combo-option"
						class:active={i === active}
						tabindex="-1"
						onmousedown={(e) => {
							e.preventDefault();
							choose(option.value);
						}}
					>
						<span class="truncate">{option.value}</span>
						{#if option.hint !== undefined}<span class="text-orb-subtle tabular-nums">{option.hint}</span>{/if}
					</button>
				</li>
			{/each}
			{#if isNew}
				<li class="px-3 py-2 text-sm text-orb-muted">{newLabel}: <span class="text-white">{value.trim()}</span></li>
			{/if}
		</ul>
	{/if}
</div>

<style>
	.combo-list {
		position: fixed;
		inset: auto;
		margin: 0;
		overflow-y: auto;
		color: inherit;
		background: var(--color-bg-deep);
		border: 1px solid var(--color-border-faint);
		border-radius: 0.25rem;
	}

	.combo-option {
		display: flex;
		width: 100%;
		justify-content: space-between;
		gap: 0.75rem;
		border: 0;
		border-radius: 0;
		text-align: left;
	}

	.combo-option.active {
		color: white;
		background: color-mix(in srgb, var(--orb-highlight) 10%, transparent);
	}
</style>
