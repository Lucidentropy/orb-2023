<PageMeta
	title="GTA 5 Online — Vehicle Collection"
	description="Searchable GTA Online vehicle reference: prices, storage, upgrade locations and removed vehicles."
/>

<script lang="ts">
	// routes/gta/vehicles/+page.svelte
	import { onMount, untrack } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { prefersReducedMotion } from 'svelte/motion';
	import { slide } from 'svelte/transition';
	import PageMeta from '$lib/components/PageMeta.svelte';
	import Icon from 'svelte-awesome/components/Icon.svelte';
	import {
		faCar, faParking, faBicycle, faUnlock,
		faPersonWalking, faMotorcycle, faPlane, faHelicopter,
		faTableList, faFileExcel
	} from '@fortawesome/free-solid-svg-icons';
	import { vehicles } from '$lib/data/gta/gta-db';
	import { removed_vehicles } from '$lib/data/gta/removed-vehicles.js';
	import { buildXlsx, type XlsxRow } from '$lib/client/xlsx';

	let { data } = $props();

	type IconDef = typeof faCar;
	type VehicleIcon = { icon: IconDef; color: string };

	type VehicleDisplay = {
		label: string;
		radar_icon: string;
		icons: VehicleIcon[];
		storage: string;
		upgradeLocation: string;
		manufacturer: string;
		lastAvailable: string;
		category: string;
		removed: boolean;
		cost: number;
		source: string;
		sourceName: string;
		whereName: string;
		storageName: string;
		dlc: string;
		hsw: boolean;
		_isLowrider?: boolean;
	};

	type VehicleCategoryMap = Record<string, VehicleDisplay[]>;

	const SITE_COLORS: { site: string; color: string }[] = [
		{ site: 'warstock',   color: 'text-gray-500' },
		{ site: 'docktease',  color: 'text-blue-800' },
		{ site: 'elitas',     color: 'text-sky-400' },
		{ site: 'legendary',  color: 'text-rose-500' },
		{ site: 'ssasa',      color: 'text-yellow-500' },
		{ site: 'pandm',      color: 'text-lime-600' },
		{ site: 'arena',      color: 'text-pink-500' },
		{ site: 'benny',      color: 'text-purple-600' },
	];

	const BENNYS_EXCEPTIONS = ['Insurgent Pick-Up Custom', 'Technical Custom', 'Astron Custom'];

	const CLASS_ICON: Record<string, IconDef> = {
		Motorcycles: faMotorcycle,
		Planes:      faPlane,
		Helicopters: faHelicopter
	};

	const VALID_STORAGE = ['garage','pegasus','submarine','hangar','warehouse','nightclub','facility','freakshop','arena','bail office','salvage yard'];

	function getSrc(label: string): string {
		return (vehicles.find(v => v.Vehicle.replace(/\s\(hsw\)$/i, '').trim() === label)?.Source ?? '').toLowerCase();
	}

	function buildIcons(d: VehicleDisplay): VehicleIcon[] {
		const icons: VehicleIcon[] = [];
		const srcLower = getSrc(d.label);
		const catLower = d.category.toLowerCase();
		const lastAvailable = d.lastAvailable.toLowerCase();

		if (d.storage.includes('pegasus') || d.storage.includes('hangar')) {
			let color = SITE_COLORS.find(s => srcLower.includes(s.site))?.color ?? 'text-white';
			let icon: IconDef = faParking;
			if (catLower.includes('planes'))            icon = CLASS_ICON.Planes;
			else if (catLower.includes('helicopters')) icon = CLASS_ICON.Helicopters;
			else if (catLower.includes('motorcycles')) icon = CLASS_ICON.Motorcycles;
			if (lastAvailable.includes('arena levels')) { icon = faUnlock; color = 'text-pink-500'; }
			icons.push({ icon, color });
		} else if (d.storage.includes('garage')) {
			if (srcLower.includes('p and m')) {
				icons.push({ icon: faBicycle, color: 'text-lime-600' });
			} else if (lastAvailable.includes('arena levels')) {
				icons.push({ icon: faUnlock, color: 'text-pink-500' });
			} else if (catLower.includes('benny') || lastAvailable.includes('benny')) {
				icons.push({ icon: faCar, color: 'text-violet-600' });
			} else if (srcLower.includes('traffic') || (d.cost < 100000 && d.cost > 1000 && !d.removed)) {
				icons.push({ icon: faPersonWalking, color: 'text-gray-500' });
			} else if (lastAvailable.includes('arena workshop')) {
				icons.push({ icon: faCar, color: 'text-pink-500' });
			} else if (catLower.includes('motorcycles')) {
				const match = SITE_COLORS.find(s => srcLower.includes(s.site));
				icons.push({ icon: CLASS_ICON.Motorcycles, color: match?.color ?? 'text-white' });
			} else {
				const match = SITE_COLORS.find(s => srcLower.includes(s.site));
				icons.push({ icon: faCar, color: match?.color ?? 'text-white' });
			}
		}

		if (!icons.length) icons.push({ icon: faCar, color: 'text-white' });
		return icons;
	}

	const vehiclesByCategory = $derived.by((): VehicleCategoryMap => {
		const baseMap = new Map<string, VehicleDisplay[]>();

		for (const v of vehicles) {
			const storage = (v['storageLocation'] ?? '').toLowerCase();
			if (!storage || !VALID_STORAGE.some(s => storage.includes(s))) continue;

			const isHSW = /\s\(hsw\)$/i.test(v.Vehicle);
			const baseName = v.Vehicle.replace(/\s\(hsw\)$/i, '').trim();
			const radar = v.radar_icon?.toLowerCase() || '';
			const manufacturer = v['Manufacturer']?.trim() || '';
			const upgradeLocation = v['Upgrade Location']?.toLowerCase() || '';
			const lastAvailable = v['Where/Last Available']?.toLowerCase() || '';
			const removed = removed_vehicles.includes(baseName);
			const cost = v.Cost ? parseInt(v.Cost.replace(/,/g, ''), 10) : 0;
			const source = v.Source?.toLowerCase() || '';
			const dlc = v.DLC?.toLowerCase() || '';
			const label = lastAvailable.includes('arena levels') ? `[${cost}] ${baseName}` : baseName;

			let cat: string = v.Class;
			if      (isHSW)                                                   cat = "Hao's Special Works";
			else if (storage.includes('warehouse'))                           cat = 'Special Vehicle Warehouse';
			else if (storage.includes('nightclub'))                           cat = 'Nightclub Vehicles';
			else if (storage.includes('facility'))                            cat = 'Facility Vehicles';
			else if (storage.includes('pegasus') && lastAvailable.includes('arena')) cat = 'Arena War Vehicles';
			else if (/\(Arena\)/i.test(label) || lastAvailable.includes('arena levels')) cat = 'Arena War Vehicles';
			else if (
				/\sCustom$/.test(label) && !BENNYS_EXCEPTIONS.includes(label) && !isHSW ||
				(lastAvailable.includes('benny') && source.includes('upgrade'))
			) cat = "Benny's Original Motor Works";
			else if (cat === 'Helicopters') {
				if (['Havok','Annihilator','Sparrow'].includes(label) || source.includes('warstock'))
					cat = 'Helicopters, weaponized';
			} else if (cat === 'Planes') {
				if (['Ultralight','Seabreeze'].includes(label) || source.includes('warstock'))
					cat = 'Planes, weaponized';
			}

			const entry: VehicleDisplay = { label, radar_icon: radar, manufacturer, upgradeLocation, removed, dlc, cost, source, sourceName: v.Source?.trim() || '', whereName: v['Where/Last Available']?.trim() || '', storageName: v.storageLocation?.trim() || '', lastAvailable, category: cat, icons: [], storage, hsw: isHSW };
			if (!baseMap.has(cat)) baseMap.set(cat, []);
			baseMap.get(cat)!.push(entry);
		}

		for (const list of baseMap.values()) {
			for (const d of list) {
				if (!d.radar_icon) d.icons = buildIcons(d);
			}
		}

		const out: VehicleCategoryMap = {};
		[...baseMap.entries()]
			.sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
			.forEach(([k, v]) => {
				if (k === "Benny's Original Motor Works") {
					v.forEach(vehicle => {
						if (
							(vehicle.dlc?.includes('lowriders') || vehicle.dlc?.includes('summer special'))
							&& vehicle.icons.length
						) {
							vehicle.icons[0].color = 'text-green-800';
							vehicle._isLowrider = true;
						}
					});
					out[k] = v.sort((a, b) => {
						if (!!a._isLowrider !== !!b._isLowrider) return a._isLowrider ? -1 : 1;
						return a.label.localeCompare(b.label, undefined, { numeric: true });
					});
				} else if (k === 'Arena War Vehicles') {
					out[k] = v.sort((a, b) => {
						if (!!a.radar_icon !== !!b.radar_icon) return b.radar_icon ? 1 : -1;
						return a.label.localeCompare(b.label, undefined, { numeric: true });
					});
				} else {
					out[k] = v.sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
				}
			});

		return out;
	});

	const allVehicles = $derived(Object.values(vehiclesByCategory).flat());

	const SOURCE_NAMES: Record<string, string> = {
		SSASA: 'Southern San Andreas Super Autos',
		legendary: 'Legendary Motorsport',
		Warstock: 'Warstock Cache & Carry',
		Elitas: 'Elitas Travel',
		Traffic: 'Found in traffic',
		DockTease: 'DockTease',
		ArenaWar: 'Arena War website',
		'P and M': 'Pedal and Metal Cycles',
		MOC: 'Bought as a Mobile Operations Center cab',
		Submarine: 'Bought through the Kosatka submarine',
		Casino: 'Lucky Wheel prize at the Diamond Casino'
	};

	const UPGRADE_PLACES: Record<string, string> = {
		"Benny's Workshop": "Benny's",
		'LSCM Workshop': 'the LS Car Meet',
		'Arena Workshop': 'the Arena Workshop',
		'MOC Workshop': 'a Mobile Operations Center'
	};

	const UNLOCKS: Record<string, string> = {
		'Career Progress': 'Career Progress reward',
		'Casino Missions': 'Reward for the Diamond Casino story missions'
	};

	const OWNED_KEY = 'gta-owned-vehicles';
	const COOKIE_KEY = 'gta-checklist';
	const vehicleKey = (v: VehicleDisplay) => (v.hsw ? `${v.label} (HSW)` : v.label);

	// The cookie is a render hint (mode flag + one bit per vehicle) so the server can draw ticks
	// before hydration; localStorage, keyed by name, stays the source of truth.
	function encodeHint(on: boolean): string {
		const bytes = new Uint8Array(Math.ceil(allVehicles.length / 8));
		allVehicles.forEach((v, i) => {
			if (owned.has(vehicleKey(v))) bytes[i >> 3] |= 1 << (i & 7);
		});
		const bits = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
		return `${on ? 1 : 0}.${bits}`;
	}

	function decodeHint(hint: string): string[] {
		try {
			const bin = atob((hint.split('.')[1] ?? '').replace(/-/g, '+').replace(/_/g, '/'));
			return allVehicles
				.filter((_, i) => (bin.charCodeAt(i >> 3) >> (i & 7)) & 1)
				.map(vehicleKey);
		} catch {
			return [];
		}
	}

	const hint = untrack(() => data.checklist);
	const owned = new SvelteSet<string>(hint ? decodeHint(hint) : []);
	let checklist = $state(hint?.startsWith('1') ?? false);
	let loaded = false;


	onMount(() => {
		let saved: string[] = [];
		try {
			const parsed = JSON.parse(localStorage.getItem(OWNED_KEY) ?? '[]');
			if (Array.isArray(parsed)) saved = parsed;
		} catch {
			localStorage.removeItem(OWNED_KEY);
		}
		const savedSet = new Set(saved);
		for (const k of [...owned]) if (!savedSet.has(k)) owned.delete(k);
		for (const k of saved) owned.add(k);
		if (!hint && owned.size) checklist = true;
		loaded = true;
	});

	$effect(() => {
		const keys = [...owned];
		const on = checklist;
		if (!loaded) return;
		if (keys.length) localStorage.setItem(OWNED_KEY, JSON.stringify(keys));
		else localStorage.removeItem(OWNED_KEY);
		document.cookie = on || keys.length
			? `${COOKIE_KEY}=${encodeHint(on)}; path=/gta/vehicles; max-age=31536000; samesite=lax${location.protocol === 'https:' ? '; secure' : ''}`
			: `${COOKIE_KEY}=; path=/gta/vehicles; max-age=0`;
	});

	function setOwned(v: VehicleDisplay, value: boolean) {
		if (value) owned.add(vehicleKey(v));
		else owned.delete(vehicleKey(v));
	}

	function setCategory(list: VehicleDisplay[], value: boolean) {
		for (const v of list) setOwned(v, value);
	}

	let dragValue: boolean | null = $state(null);
	let dragLast: { list: VehicleDisplay[]; index: number } | null = null;
	let lastPointer = '';

	// Mouse ticks on press and drags across rows; touch and keyboard toggle on click/change.
	function rowPointerDown(e: PointerEvent, list: VehicleDisplay[], index: number) {
		lastPointer = e.pointerType;
		if (e.pointerType !== 'mouse' || e.button !== 0) return;
		e.preventDefault();
		dragValue = !owned.has(vehicleKey(list[index]));
		dragLast = { list, index };
		setOwned(list[index], dragValue);
	}

	// Fills in rows skipped between pointer events when the mouse moves fast.
	function rowPointerEnter(list: VehicleDisplay[], index: number) {
		if (dragValue === null) return;
		const from = dragLast?.list === list ? dragLast.index : index;
		for (let i = Math.min(from, index); i <= Math.max(from, index); i++) {
			setOwned(list[i], dragValue);
		}
		dragLast = { list, index };
	}

	function rowClick(v: VehicleDisplay) {
		if (lastPointer && lastPointer !== 'mouse') setOwned(v, !owned.has(vehicleKey(v)));
		lastPointer = '';
	}

	function selectAllOwned() {
		if (confirm('This will mark all vehicles as collected.')) setCategory(allVehicles, true);
	}

	function clearOwned() {
		if (confirm('This will reset all vehicles to uncollected.')) owned.clear();
	}

	const UPGRADE_BASES: Record<string, string> = { 'Elegy Retro Custom': 'Elegy RH8' };

	// "an" before vowels and before initialisms read as letters ("an FMJ", "an FR36").
	const withArticle = (name: string) =>
		`${/^[aeiou]/i.test(name) || /^[FHLMNRSX][A-Z0-9]/.test(name) ? 'an' : 'a'} ${name}`;

	// Upgrades have no base-vehicle field, so the base is the longest other vehicle name the label starts with.
	function describeSource(v: VehicleDisplay, names: string[]): string {
		switch (v.sourceName) {
			case 'Upgrade': {
				if (v.hsw) return `Upgrade ${withArticle(v.label)} at the LS Car Meet (Hao's Special Works)`;
				const place = UPGRADE_PLACES[v.whereName] ?? v.whereName;
				const base = UPGRADE_BASES[v.label] ?? names.find(n => n !== v.label && v.label.startsWith(`${n} `));
				return base ? `Upgrade ${withArticle(base)} at ${place}` : `Upgrade at ${place}`;
			}
			case 'Unlock':
				return v.whereName === 'Arena Levels'
					? `Unlock at Arena War level ${v.cost}`
					: (UNLOCKS[v.whereName] ?? v.whereName);
			case 'Property':
				return `${v.cost > 0 ? 'Bought through' : 'Comes with'} the ${v.storageName}`;
			default:
				return SOURCE_NAMES[v.sourceName] ?? v.sourceName;
		}
	}

	function exportChecklist() {
		const baseNames = [...new Set(allVehicles.filter(v => !v.hsw).map(v => v.label))].sort(
			(a, b) => b.length - a.length
		);
		const rows: XlsxRow[] = [
			{ style: 'header', cells: ['Collected', 'Vehicle', 'Manufacturer', 'Price', 'Source', 'Removed', 'Notes'] }
		];
		for (const [category, list] of Object.entries(vehiclesByCategory)) {
			const got = list.filter(v => owned.has(vehicleKey(v))).length;
			rows.push({ cells: [] }, { style: 'group', cells: [`${category} (${got} / ${list.length})`] });
			for (const v of list) {
				rows.push({
					cells: [
						owned.has(vehicleKey(v)) ? 'Yes' : '',
						vehicleKey(v),
						v.manufacturer,
						v.cost > 1000 ? v.cost : null,
						describeSource(v, baseNames),
						v.removed ? 'Removed' : '',
						''
					]
				});
			}
		}
		const blob = buildXlsx({
			name: 'Vehicles',
			freezeFirstRow: true,
			columns: [
				{ width: 11 },
				{ width: 32 },
				{ width: 16 },
				{ width: 14, currency: true },
				{ width: 32 },
				{ width: 10 },
				{ width: 40 }
			],
			rows
		});
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = 'gta-online-vehicle-checklist.xlsx';
		a.click();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
	}

	function statsFor(list: VehicleDisplay[], first: string): [string, string][] {
		const cat = (v: VehicleDisplay) => v.category.toLowerCase();
		const cost = list
			.filter(v => v.source && !v.source.includes('traffic') && v.cost > 1000)
			.reduce((sum, v) => sum + v.cost, 0);
		const n = (f: (v: VehicleDisplay) => boolean) => String(list.filter(f).length);
		return [
			[first, String(list.length)],
			['Cars', n(v => v.storage.includes('garage') && !cat(v).includes('motorcycle') && !cat(v).includes('cycle'))],
			['Planes', n(v => v.storage.includes('hangar'))],
			['Helicopters', n(v => cat(v).includes('helicopter'))],
			['Boats', n(v => cat(v).includes('boat'))],
			['Bikes', n(v => v.source.toLowerCase().includes('p and m'))],
			['Motorcycles', n(v => cat(v).includes('motorcycle'))],
			['Special', n(v =>
				!v.storage.includes('garage') &&
				!cat(v).includes('motorcycle') &&
				!cat(v).includes('cycle') &&
				!cat(v).includes('helicopter') &&
				!cat(v).includes('plane') &&
				!v.storage.includes('pegasus')
			)],
			['Pegasus', n(v => v.storage.includes('pegasus'))],
			['Total Cost', `$${cost.toLocaleString()}`]
		];
	}

	const stats = $derived(statsFor(allVehicles, 'Total'));
	const ownedStats = $derived(statsFor(allVehicles.filter(v => owned.has(vehicleKey(v))), 'Your Collection').map(([label, value], i): [string, string] => i === 0 ? [label, `${value} / ${allVehicles.length}`] : [label, value]));
</script>

<svelte:window onpointerup={() => (dragValue = null)} onpointercancel={() => (dragValue = null)} />

<div>
	<div class="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 mb-6">
		<div class="flex-1 min-w-64">
			<h3>GTA 5 Online — Vehicle Collection</h3>
			<p class="text-sm text-orb-muted m-0">An all-in-one-page reference for all vehicles that can be stored in GTA 5 Online.<br />Removed cars can be purchased from other players through the LS Car Meet.</p>
		</div>
		<button
			type="button"
			class="{checklist ? 'btn-secondary' : 'btn-primary'} inline-flex items-center gap-2 px-4 py-2.5 text-sm"
			aria-pressed={checklist}
			onclick={() => (checklist = !checklist)}
		>
			<Icon data={faTableList} />
			{checklist ? 'Hide checklist' : 'Generate a vehicle collection spreadsheet'}
		</button>
	</div>

	{#snippet statRow(row: [string, string][], mine = false)}
		<div class="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-[repeat(9,minmax(0,1fr))_9.5rem] gap-px {mine ? '' : 'bg-border-faint border border-border-faint'}">
			{#each row as [label, value] (label)}
				<div class="flex flex-col justify-center gap-1 px-3 py-2.5 {mine ? '' : 'bg-bg-deep'}">
					<span class="field-label">{label}</span>
					<span class="font-display text-xl font-bold uppercase text-white leading-none tabular-nums whitespace-nowrap">{value}</span>
				</div>
			{/each}
		</div>
	{/snippet}

	<div class="mb-4">
		{@render statRow(stats)}
	</div>


	{#if checklist}
		<div
			class="flex flex-col gap-2 my-6 py-3 text-sm border border-orb-accent/40 bg-orb-accent/10 rounded"
			transition:slide={{ duration: prefersReducedMotion.current ? 0 : 250 }}
		>
			<div class="flex flex-wrap items-center gap-x-4 gap-y-3 px-3">
				<h2 class="grow m-0 flex flex-wrap items-baseline gap-x-4">
					Collection Checklist
					<span class="font-sans text-sm font-normal normal-case tracking-normal text-orb-muted">Select what you own. It's saved in this browser, or you can export it to a spreadsheet.</span>
				</h2>
				<button type="button" class="btn-secondary inline-flex items-center gap-2 px-3 py-1.5 text-sm text-white border-transparent bg-transparent" onclick={exportChecklist}>
					<Icon data={faFileExcel} /> Download .xlsx
				</button>
				<button type="button" class="btn-secondary px-3 py-1.5 text-sm text-white border-transparent bg-transparent" onclick={selectAllOwned}>Select all</button>
				<button type="button" class="btn-secondary px-3 py-1.5 text-sm text-white border-transparent bg-transparent" onclick={clearOwned}>Clear</button>
			</div>
			{@render statRow(ownedStats, true)}
		</div>
	{/if}

	<div class="flex flex-wrap items-center gap-3 text-xs mb-6 text-orb-highlight/70">
		<span class="flex items-center gap-1.5"><Icon data={faCar} class="text-pink-500" /> Arena</span>
		<span class="flex items-center gap-1.5"><Icon data={faCar} class="text-violet-600" /> Benny's</span>
		<span class="flex items-center gap-1.5"><Icon data={faCar} class="text-green-800" /> Lowrider</span>
		<span class="flex items-center gap-1.5"><Icon data={faPlane} class="text-sky-400" /> Elitas</span>
		<span class="flex items-center gap-1.5"><Icon data={faParking} class="text-blue-800" /> DockTease</span>
		<span class="flex items-center gap-1.5"><Icon data={faParking} class="text-gray-500" /> Warstock</span>
		<span class="flex items-center gap-1.5"><Icon data={faCar} class="text-rose-500" /> Legendary</span>
		<span class="flex items-center gap-1.5"><Icon data={faCar} class="text-yellow-500" /> Southern SASA</span>
		<span class="flex items-center gap-1.5"><Icon data={faPersonWalking} class="text-gray-500" /> Stealable</span>
		<span class="flex items-center gap-1.5 text-orange-400"><img src="/images/gta/blips/radar_car_meet.png" alt="" class="w-4 h-4" /> Removed</span>
		<span class="flex items-center gap-1.5 text-orb-subtle">[Variant]</span>
	</div>

	<div class="space-y-10">
		{#each Object.entries(vehiclesByCategory) as [category, list] (category)}
			<section class="w-full">
				<h2 class="flex justify-between items-baseline gap-3">
					<span>{category}</span>
					<span class="flex items-center gap-2 body-secondary text-sm font-normal">
						{#if checklist}
							{@const allOwned = list.every(v => owned.has(vehicleKey(v)))}
							<button type="button" class="btn-secondary px-3 py-1.5 text-sm text-white border-transparent bg-transparent" onclick={() => setCategory(list, !allOwned)}>
								{allOwned ? 'Select none' : 'Select all'}
							</button>
						{/if}
						({list.length})
					</span>
				</h2>
				<ul class="columns-1 sm:columns-2 md:columns-3 gap-4 list-none pl-0" style="column-fill: balance;">
					{#each list as vehicle, index (vehicle.label)}
						<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
						<li
							class="grid items-center gap-2 break-inside-avoid mb-1 text-sm whitespace-nowrap text-left rounded"
							class:grid-cols-[5rem_1.5rem_minmax(0,1fr)]={!checklist}
							class:grid-cols-[1rem_5rem_1.5rem_minmax(0,1fr)]={checklist}
							class:text-orange-400={vehicle.removed}
							class:checklist-row={checklist}
							class:owned={checklist && owned.has(vehicleKey(vehicle))}
							onpointerdown={checklist ? (e) => rowPointerDown(e, list, index) : undefined}
							onpointerenter={checklist ? () => rowPointerEnter(list, index) : undefined}
							onclick={checklist ? () => rowClick(vehicle) : undefined}
						>
							{#if checklist}
								<input
									type="checkbox"
									class="check-input pointer-events-none"
									checked={owned.has(vehicleKey(vehicle))}
									onchange={(e) => setOwned(vehicle, e.currentTarget.checked)}
									aria-label={`Own ${vehicleKey(vehicle)}`}
								/>
							{/if}
							<span class="w-20 text-right text-xs text-orb-subtle">
								{vehicle.manufacturer ?? ''}
							</span>

							{#if vehicle.radar_icon}
								<img
									src={`/images/gta/blips/${vehicle.radar_icon}`}
									alt=""
									class="w-6 h-6 inline-block shrink-0"
									loading="lazy"
								/>
							{:else if vehicle.removed}
								<img
									src="/images/gta/blips/radar_car_meet.png"
									alt=""
									title="LS Car Meet"
									class="w-6 h-6 inline-block shrink-0 p-0.5"
									loading="lazy"
								/>
							{:else}
								<span class="relative inline-flex w-6 h-6 items-center justify-center shrink-0">
									{#each vehicle.icons as ico, i (i)}
										<Icon
											data={ico.icon}
											class={`text-xs absolute ${ico.color}`}
											style={`transform:translate(${i * 0.2}rem,${-i * 0.2}rem);z-index:${10 - i}`}
										/>
									{/each}
								</span>
							{/if}

							<span class="min-w-0 overflow-hidden text-ellipsis" class:text-xs={vehicle.label.length > 30}>
								{vehicle.label}{vehicle.hsw ? ' (HSW)' : ''}
							</span>
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	</div>
</div>
<style>
	.checklist-row {
		cursor: pointer;
		user-select: none;
	}
	.checklist-row:hover {
		background: color-mix(in srgb, var(--orb-accent) 12%, transparent);
	}
	.checklist-row.owned {
		background: color-mix(in srgb, var(--orb-accent) 25%, transparent);
		color: white;
	}
	.checklist-row.owned:hover {
		background: color-mix(in srgb, var(--orb-accent) 32%, transparent);
	}
</style>
