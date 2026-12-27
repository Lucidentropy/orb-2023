<script lang="ts">
	import { canManageAdmin } from '$lib/admin';
	import { FLAGS, type Flag } from '$lib/types/auth';

	let {
		flag,
		value,
		name,
		saving = false
	}: { flag: Flag; value: boolean | undefined; name?: string; saving?: boolean } = $props();

	const info = $derived(FLAGS[flag]);
	const label = $derived(name ? `${info.label} for ${name}` : info.label);
	const submit = (event: Event) => (event.currentTarget as HTMLInputElement).form?.requestSubmit();
</script>

<input type="hidden" name="flag" value={flag} />
<fieldset disabled={saving || !canManageAdmin()} class="contents">
	{#if 'states' in info}
		<select
			name="value"
			class="field-input w-44"
			aria-label={label}
			value={value === undefined ? 'unset' : value ? 'on' : 'off'}
			onchange={submit}
		>
			<option value="unset">{info.states.unset}</option>
			<option value="on">{info.states.on}</option>
			<option value="off">{info.states.off}</option>
		</select>
	{:else}
		<input type="hidden" name="value" value={value ? 'unset' : 'on'} />
		<label class="check">
			<input
				type="checkbox"
				role="switch"
				class="switch-input"
				aria-label={label}
				checked={value === true}
				onchange={submit}
			/>
			{value ? 'On' : 'Off'}
		</label>
	{/if}
</fieldset>
