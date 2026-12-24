<PageMeta
	title="GTA 5 Online — Info &amp; References"
	description="Quick GTA Online reference: safe codes, stash locations, business payouts, phone contacts and garage space."
/>

<script lang="ts">
	// routes/gta/guides/+page.svelte
	import PageMeta from '$lib/components/PageMeta.svelte';
	import { formatTake, heists } from '$lib/data/gta/heists';
	const stashCodes = ['73-27-38','24-10-81','01-23-45','72-68-83','77-79-73','28-03-98','02-12-87','28-11-97','44-23-37','05-02-91'];

	const acidLabStings = [
		{ location: 'LSIA Airport Parking',       dropOff: 'Rancho Warehouse Near the LSCM' },
		{ location: 'Von Crastenburg Richman',    dropOff: 'Davis near the drain' },
		{ location: 'Pillbox Hill Ammu-nation',   dropOff: 'Up the street of the Diamond Casino Entrance' },
	];

	const gameDayMinutes = 48;
	function safeRate(daily: number[], minutes = gameDayMinutes) {
		return daily.map(amount => '$' + (amount * minutes / gameDayMinutes).toLocaleString('en-US')).join('–');
	}

	const businessPayouts = [
		{
			name: 'Nightclub', investment: '$1,080,000–$1,700,000\n+$1,425,000 – Equipment\n+$475,000 – Staff',
			daily: [50000], capacity: '$250,000', condition: 'Full popularity',
			repeatable: '$10k – Club management event',
			big: '$1,931,500 – Full warehouse before Tony’s cut'
		},
		{
			name: 'Agency', investment: '$2,010,000–$2,830,000',
			daily: [20000], capacity: '$250,000', condition: '201 Security Contracts',
			repeatable: '$31k–$70k – Security Contract\n$45k – Payphone Hit with bonus',
			big: '$1,099,800 – First weekly Dr. Dre finale\n$900k – Repeat finale'
		},
		{
			name: 'Arcade', investment: '$1,235,000–$2,530,000',
			daily: [5000], capacity: '$100,000', condition: 'Fill every machine slot',
			repeatable: '—',
			big: '$2,753,730 – Host’s first Casino finale of the week\n$1,480,500 – Repeat finales\nCash on Normal. Potential crew take before fees and splits.'
		},
		{
			name: 'Salvage Yard', investment: '$1,620,000–$2,690,000\n+$650,000 – Tow truck (starting price)\n+$625,000 – Staff',
			daily: [24000], capacity: '$100,000 ($250,000 upgraded)', condition: 'Keep towing with the optional truck',
			repeatable: '$30k–$40k – Tow after 96 min (48 with staff)',
			big: '~$240k–$410k – Per car, 3 robberies per week'
		},
		{
			name: 'Darnell Bros Garment Factory', investment: '$2,350,000',
			daily: [1500, 2000], capacity: '$100,000', condition: 'Estimated factory income',
			repeatable: '~$150k–$158k – FIB File',
			big: '~$300k–$316k – Weekly Priority File (2×)'
		},
		{
			name: 'Hands On Car Wash', investment: '$1,000,000',
			daily: [30000], capacity: '$100,000', condition: 'Approx. combined safe with linked businesses and low heat',
			repeatable: '$35k – Laundering',
			big: '—'
		},
		{
			name: 'Smoke on the Water', investment: '$850,000\n$1,850,000 including Car Wash',
			daily: [750, 1500], capacity: '$100,000 shared', condition: 'Included in Car Wash safe. Rate doubles after 15 laundering jobs here.',
			repeatable: '$35k – Laundering',
			big: '—'
		},
		{
			name: 'Higgins Helitours', investment: '$900,000\n$1,900,000 including Car Wash',
			daily: [750, 1500], capacity: '$100,000 shared', condition: 'Included in Car Wash safe. Rate doubles after 15 laundering jobs here.',
			repeatable: '$35k – Laundering',
			big: '—'
		},
		{
			name: 'Bail Office', investment: '$1,650,000–$2,620,000\n+$750,000 per agent',
			daily: [5000, 10000], capacity: '$100,000', condition: 'Per hired agent. Redispatch every 48 min.',
			repeatable: '~$35k–$40k – Live bounty',
			big: '~$120k–$130k – Daily Most Wanted, alive'
		},
		{
			name: 'Auto Shop', investment: '$1,670,000–$1,920,000',
			daily: [], condition: '',
			repeatable: '$20k – Each Exotic Export\n$300k – Daily total for all 10',
			big: '$170k–$185k – Contracts\n$300k – Union Depository solo before 10% cut'
		},
		{
			name: 'McKenzie Field Hangar', investment: '$1,475,000',
			daily: [], condition: '',
			repeatable: '$500k – Titan Job repeat, Normal\n$750k – Repeat, Hard',
			big: '$750k – First weekly Titan Job, Normal\n$1,125,000 – First weekly run, Hard'
		},
		{
			name: 'Mansion Art Studio', investment: '$4,700,000 studio\n$16,200,000–$17,500,000 including mansion',
			daily: [], condition: '',
			repeatable: '$304,500–$365,000 – Repeat painting sale (Normal)',
			big: '$1,218,000–$1,460,000 – First weekly sale (Normal)\n$1,925,000 – Intro painting only'
		},
		{
			name: 'Acid Lab', investment: '$750,000 after First Dose\n+$250,000 – Equipment after 10 Fooligan Jobs',
			daily: [], condition: '',
			repeatable: '4h – Full production with equipment and continuous supplies, before boosts',
			big: '$335,200 – Full upgraded batch\n$351,960 – Same batch with a product name'
		},
		{
			name: 'Bunker', investment: '$1,165,000–$2,375,000\n+$1,155,000 – Equipment\n+$598,500 – Staff',
			daily: [], condition: '',
			repeatable: '$50k – Ammu-Nation delivery',
			big: '$1,050,000 – Full upgraded stock sold in Los Santos (11h 40m with all staff manufacturing)'
		},
		{
			name: 'Hangar · Air Freight Cargo', investment: '$1,200,000–$3,250,000',
			daily: [], condition: '',
			repeatable: '$30,000 – Base per crate. See freight table below.',
			big: '$2,550,000 – 50 crates of one top-tier type before Ron’s cut'
		},
		{
			name: 'Special Cargo Warehouse', investment: '$250,000 minimum + Executive Office',
			daily: [], condition: '',
			repeatable: '$240,000 – 16 crates (small)\n$735,000 – 42 crates (medium)',
			big: '$2,220,000 – 111 crates (large)'
		},
		{
			name: 'Vehicle Warehouse', investment: '$1,500,000 minimum + Executive Office',
			daily: [], condition: '',
			repeatable: '$100,000 – Top Range export to Specialist Dealer',
			big: '$80,000 – After modification fee, before damage'
		},
		{
			name: 'MC Clubhouse', investment: '$200,000 minimum',
			daily: [5000], capacity: '$100,000', condition: 'Stock the bar. Collect from the office cash bag.',
			repeatable: 'Clubhouse Contracts and customer bikes with the Custom Bike Shop',
			big: 'See the five MC businesses below'
		},
	];

	const dailyActivities = [
		['Daily Challenges · complete all three', '$30,000', 'Streak milestones pay $150,000 on day 7, 14 or 21 and $750,000 on day 28'],
		['Acid Lab production boost', 'No cash', 'Speeds up production'],
		['Stash House', 'Supplies or $30,000', 'Cash if no eligible business is owned'],
		['G’s Cache', '~$15,000–$22,500', 'Also includes ammo and snacks'],
		['Street Dealers · all three', '~$250,000', 'Gross estimate for selling all requested stock. Prices vary.'],
		['Gun Van', 'No cash', 'Rotating location and discounts'],
		['Diamond Casino Lucky Wheel', '$20,000–$50,000', 'Only on a cash segment. Other prizes vary.'],
		['Casino visitor bonus', '1,000 chips', 'Exchange at the cashier for $1,000'],
		['Shipwreck', '$25,000', 'One chest'],
		['Hidden Caches', '$100,000', 'Ten underwater caches at $10,000 each'],
		['Cayo Perico Treasure Chests', '$50,000', 'Two at $25,000 each during Gather Intel'],
		['Cayo Perico Buried Stashes', '$50,000', 'Two at $25,000 each with the metal detector'],
		['LS Tags', '$100,000', 'Five posters at $15,000 each plus $25,000 for the set'],
		['Smoke on the Water products', '$100,000', 'Ten at $7,500 each plus $25,000 for the set'],
		['Junk Energy Skydives', '$150,000 max', 'Finish all ten with gold medals'],
		['Junk Energy bicycle Time Trial', '~$51,000', 'First time beating par today'],
		['RC Bandito Time Trial', '~$51,000', 'First time beating par today'],
		['Wildlife Photography (Enhanced)', '$100,000', 'Three photos at $20,000 each plus $40,000 for the set'],
		['Madrazo Hit · Bail Office', '$20,000–$30,000', 'Includes up to $10,000 for the requested method'],
		['Most Wanted bounty · Bail Office', '~$120,000–$130,000', 'Bring the target in alive'],
		['Exotic Exports · Auto Shop', '$300,000', 'Ten deliveries at $20,000 each plus $100,000 for the set'],
		['LS Car Meet Prize Ride progress', 'No fixed cash', 'Some weekly challenges require consecutive days']
	];

	const weeklyActivities = [
		['Weekly Challenge', '$100,000', 'See the current objective in the Interaction Menu'],
		['Standard Time Trial', '$100,000', 'Beat par for the first time this week'],
		['HSW Time Trial (Enhanced)', '$250,000', 'Beat par in an eligible vehicle'],
		['LS Car Meet Prize Ride Challenge', 'Vehicle', 'Claim the prize car after completing the challenge'],
		['Event bonuses, discounts, Test Rides and podium vehicle', 'Varies', 'Check the weekly event update']
	];

	const phoneContacts = [
		{ contact: 'Agent 14', feature: 'Check research progress, start Bunker Research or request transport.', access: 'Bunker' },
		{ contact: 'AI Concierge', feature: 'Request a driverless limo or a luxury car.', access: 'Mansion' },
		{ contact: 'Assistant', feature: 'Recover an impounded personal vehicle or request a luxury helicopter.', access: 'Executive Office' },
		{ contact: 'Brucie', feature: 'Order a Bull Shark Testosterone pickup.', access: 'Rank 17' },
		{ contact: 'Dax', feature: 'Request a Fooligan Job.', access: 'Complete First Dose – Welcome to the Troupe' },
		{ contact: 'Downtown Cab Co.', feature: 'Order a taxi to your location.', access: 'Freemode' },
		{ contact: 'Franklin', feature: 'Request a Security Contract, Payphone Hit, SUV or Supply Stash.', access: 'Agency. Complete 3 Security Contracts and the first ringing payphone hit to request more.' },
		{ contact: 'Gerald', feature: 'Request a contact mission invite.', access: 'Previously completed job' },
		{ contact: 'Imani', feature: 'Use Out of Sight to hide in a fixed area or locate a motorcycle.', access: 'Agency' },
		{ contact: 'Jamal Amir', feature: 'Cancel the current vehicle robbery.', access: 'Salvage Yard' },
		{ contact: 'Lamar', feature: 'Send a mugger after another player.', access: 'Rank 50' },
		{ contact: 'Lester', feature: 'Remove a wanted level, go Off the Radar, set a bounty, reveal players, locate vehicles or manage eligible heists.', access: 'Options unlock by rank and heist progress' },
		{ contact: 'Martin Madrazo', feature: 'Request a contact mission invite.', access: 'Previously completed job' },
		{ contact: 'Mechanic', feature: 'Choose a stored personal vehicle for delivery nearby.', access: 'Paid mechanic and accessible road' },
		{ contact: 'Merryweather', feature: 'Request ammo, boat or helicopter pickup, helicopter backup, mercenaries or an airstrike.', access: 'Services unlock by rank' },
		{ contact: 'Mors Mutual Insurance', feature: 'Claim a replacement for a destroyed insured vehicle.', access: 'Insured vehicle' },
		{ contact: 'Ms. Baker', feature: 'Request Casino Work, a limo or a car.', access: 'Casino Penthouse' },
		{ contact: 'Mutt', feature: 'Buy supplies or start a resupply mission.', access: 'Acid Lab' },
		{ contact: 'Oscar Guzman', feature: 'Request Arms Trafficking work.', access: 'McKenzie Field Hangar' },
		{ contact: 'Pavel', feature: 'Cancel the active Cayo Perico Heist.', access: 'Kosatka and prior heist completion' },
		{ contact: 'Pegasus', feature: 'Have an owned Pegasus vehicle sent to a pickup point.', access: 'Eligible vehicle' },
		{ contact: 'Raf De Angelis', feature: 'Request Mr. Faber Work or launch Kortz Center Heist prep.', access: 'Money Front for Faber work, Mansion Art Studio for heist prep' },
		{ contact: 'Ron', feature: 'Request a contact mission invite.', access: 'Previously completed job' },
		{ contact: 'Sessanta', feature: 'Cancel the active Robbery Contract.', access: 'Auto Shop' },
		{ contact: 'Simeon', feature: 'Request a contact mission invite.', access: 'Previously completed job' },
		{ contact: 'Tony', feature: 'Check popularity, start Nightclub Management or request the club limo.', access: 'Nightclub' },
		{ contact: 'Yohan', feature: 'Source goods for the Nightclub warehouse.', access: 'Nightclub' },
	];

	const garageSpaces = [
		{ location: 'Apartments/Garages ×10', garage: 100, dedicated: 0,  notes: '10 high-end properties with 10 spaces each' },
		{ location: 'Office',                 garage: 60,  dedicated: 0,  notes: '3 garages with 20 spaces each' },
		{ location: 'Mansions ×3',            garage: 60,  dedicated: 0,  notes: '20 per mansion. The podium and driveway use existing garage spaces.' },
		{ location: 'Eclipse Blvd',           garage: 50,  dedicated: 0,  notes: '' },
		{ location: 'Nightclub',              garage: 31,  dedicated: 5,  notes: '30 on B2–B4 plus 1 at the service entrance. Terrorbyte, Oppressor Mk II, Speedo Custom, Mule Custom, Pounder Custom' },
		{ location: 'Arena Workshop',         garage: 27,  dedicated: 4,  notes: '3x Cerberus, RC Bandito' },
		{ location: 'Agency',                 garage: 20,  dedicated: 0,  notes: '' },
		{ location: 'Auto Shop',              garage: 10,  dedicated: 0,  notes: '' },
		{ location: 'Darnell Bros Garment Factory', garage: 10, dedicated: 0, notes: 'Shares the Terrorbyte with the Nightclub' },
		{ location: 'Casino Penthouse',       garage: 10,  dedicated: 0,  notes: '' },
		{ location: 'Arcade',                 garage: 10,  dedicated: 0,  notes: '' },
		{ location: 'MC Clubhouse',           garage: 0,   dedicated: 10, notes: 'Motorcycles' },
		{ location: 'Facility',               garage: 7,   dedicated: 5,  notes: 'Avenger, TM-02 Khanjali, Chernobog, RCV, Thruster' },
		{ location: 'Bail Office',            garage: 2,   dedicated: 1,  notes: 'Bail Office Transporter' },
		{ location: 'Vehicle Warehouse',      garage: 0,   dedicated: 8,  notes: 'Ruiner 2000, Rocket Voltic, Armored Boxville, Wastelander, Phantom Wedge, Ramp Buggy, Technical Aqua, Blazer Aqua' },
		{ location: 'Kosatka',                garage: 0,   dedicated: 3,  notes: 'Sparrow, Avisa, Toreador or Stromberg' },
		{ location: 'Freakshop',              garage: 0,   dedicated: 2,  notes: 'Acid Lab, Delivery Bike' },
		{ location: 'Bunker',                 garage: 0,   dedicated: 2,  notes: 'Mobile Operations Center, Anti-Aircraft Trailer' },
		{ location: 'Mobile Operations Center', garage: 1, dedicated: 0, notes: 'Requires Personal Vehicle Storage in Bay 3' },
		{ location: 'Vinewood Club Garage', garage: 100, dedicated: 0, gtaPlus: true, notes: 'GTA+ on PS5, Xbox Series X|S or PC Enhanced' },
	];
	const garageTotal = garageSpaces.reduce((n, row) => n + row.garage, 0);
	const standardTotal = garageSpaces.reduce((n, row) => n + (row.gtaPlus ? 0 : row.garage), 0);
</script>

{#snippet payout(value: string)}
	{#each value.split('\n') as line, i (i)}
		{@const amount = line.match(/^[+~]?\$\S+/)?.[0] ?? ''}
		<div>{#if amount}<span class="text-emerald-300 font-semibold tabular-nums whitespace-nowrap">{amount}</span>{/if}{line.slice(amount.length)}</div>
	{/each}
{/snippet}

{#snippet reference(title: string, note: string, headers: string[], rows: string[][])}
	<h5 class="mt-5 text-lg font-display text-white">{title}</h5>
	<p class="text-xs text-orb-muted my-2">{note}</p>
	<div class="overflow-x-auto">
		<table aria-label={title} class="w-full text-sm text-left text-slate-300">
			<thead><tr>
				{#each headers as header, i (i)}
					<th class="p-2 text-xs text-orb-muted">{header}</th>
				{/each}
			</tr></thead>
			<tbody>
				{#each rows as cells, i (i)}
					<tr class="border-t border-border-faint hover:bg-orb-highlight/5">
						{#each cells as cell, i (i)}
							<td class="p-2">{@render payout(cell)}</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/snippet}

<div class="flex flex-col gap-6">
	<h3>GTA 5 Online — Info &amp; References</h3>
	<p class="body-secondary -mt-4">A collection of reference tables and lookup guides. Credit to the GTA community for the data.</p>

	<nav id="gta-guide-links" aria-label="Jump to guide" class="flex flex-wrap gap-2 text-sm">
		{#each [
			['business-payouts', 'Business Information'],
			['heist-payouts', 'Heist Information'],
			['daily-weekly', 'Daily & Weekly'],
			['acid-lab', 'Acid Lab Stings'],
			['casino-route', 'Casino Helicopter Route'],
			['stash-codes', 'Stash House Codes'],
			['phone-contacts', 'Phone Contacts'],
			['garage-space', 'Garage Space']
		] as [id, title] (id)}
			<a href={'#' + id} class="rounded border border-border-faint px-3 py-2 text-orb-highlight hover:bg-orb-highlight/10 focus-visible:underline">{title}</a>
		{/each}
	</nav>

	<section id="business-payouts" class="scroll-mt-24">
		<div class="section-label">Business Information</div>
		<p class="text-sm text-orb-muted mb-2">
			One in-game day lasts {gameDayMinutes} real minutes online. Hourly rates average the deposits
			over time, assuming you maintain the listed conditions and empty the safe before it fills.
			Stock earns cash only when sold.
		</p>
		<p class="text-xs text-orb-muted mb-3">
			December 2026 · Investment shows base prices by location and selected add-ons. Gross payouts exclude event multipliers and public lobby bonuses.
			Weekly runs follow the host’s reset.
		</p>
		<div class="overflow-x-auto">
			<table class="w-full text-sm">
				<thead>
					<tr class="border-b border-border-faint">
						{#each ['Business','Investment','Passive / safe','Repeatable','Big Payout'] as h (h)}
							<th class="text-left p-2 font-mono text-xs uppercase tracking-widest text-orb-muted">{h}</th>
						{/each}
					</tr>
				</thead>
				<tbody>
					{#each businessPayouts as row (row.name)}
						<tr class="border-b border-border-faint/40 hover:bg-orb-highlight/5 transition-colors align-top">
							<td class="p-2 text-white">{row.name}</td>
							<td class="p-2 font-mono text-xs text-slate-300 min-w-44">{@render payout(row.investment)}</td>
							<td class="p-2 text-slate-300 text-xs">
								{#if row.daily.length}
									<div class="whitespace-nowrap">
										{@render payout(safeRate(row.daily) + ' / game day')}
										{@render payout(safeRate(row.daily, 60) + ' / real hour')}
									</div>
									{#if row.capacity}{@render payout(row.capacity + ' – Capacity')}{/if}
									<div class="mt-1 text-orb-muted">{row.condition}</div>
								{:else}
									—
								{/if}
							</td>
							<td class="p-2 text-slate-300 text-xs">{@render payout(row.repeatable)}</td>
							<td class="p-2 text-slate-300 text-xs">{@render payout(row.big)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		{@render reference('Hangar · Air Freight Cargo',
			'Each crate starts at $30,000. Bonuses apply separately to each cargo type. The first three rows assume 50 crates of a single type. All values are before Ron’s cut. Higgins Helitours adds 10%.',
			['Cargo type', 'Same-type bonus', '50 crates', 'With Helitours'], [
				['Narcotics, Chemicals or Medical Supplies', '35% per 25', '$2,550,000', '$2,805,000'],
				['Animal Materials, Art & Antiques or Jewelry & Gemstones', '12% per 10', '$2,400,000', '$2,640,000'],
				['Tobacco & Alcohol or Counterfeit Goods', '5% per 5', '$2,250,000', '$2,475,000'],
				['Mixed load without any set bonus', 'None', '$1,500,000', '$1,650,000']
			])}

		{@render reference('Nightclub · Warehouse',
			'With the equipment upgrade and all storage floors, assign up to five technicians to active businesses. The first five rows earn the most per hour. Tony takes 10% of a sale, capped at $100,000.',
			['Goods', 'Linked business', 'Units', 'Time to fill', 'Full value'], [
				['South American Imports', 'Cocaine Lockup', '10', '20h', '$270,000'],
				['Pharmaceutical Research', 'Meth Lab', '20', '20h', '$229,500'],
				['Cash Creation', 'Counterfeit Cash Factory', '40', '20h', '$189,000'],
				['Cargo and Shipments', 'Special Cargo Warehouse or Hangar', '50', '58h 20m', '$500,000'],
				['Sporting Goods', 'Bunker', '100', '66h 40m', '$500,000'],
				['Organic Produce', 'Weed Farm', '80', '26h 40m', '$162,000'],
				['Printing and Copying', 'Document Forgery Office', '60', '15h', '$81,000']
			])}

		{@render reference('Motorcycle Club · Stock sales',
			'Requires a Clubhouse. Full distant sales assume staff and equipment upgrades, before supply costs and Money Fronts bonuses. Full stock can require multiple delivery vehicles.',
			['Business', 'Starting price', 'Production time', 'Full distant sale'], [
				['Cocaine Lockup', '$975,000', '5h', '$525,000'],
				['Meth Lab', '$910,000', '6h', '$446,250'],
				['Counterfeit Cash Factory', '$845,000', '5h 20m', '$367,500'],
				['Weed Farm', '$715,000', '5h 20m', '$315,000'],
				['Document Forgery Office', '$650,000', '3h', '$157,500']
			])}
	</section>

	<section id="heist-payouts" class="scroll-mt-24">
		<div class="section-label">Heist Information</div>
		<p class="text-sm text-orb-muted mb-3">
			First weekly means the host’s first completion of that finale this week. Repeat covers later runs.
			Amounts show the potential crew take before fees and player splits, excluding secondary loot,
			challenge rewards and temporary bonuses.
		</p>
		<p class="text-sm text-slate-300 mb-3">
			Beat the listed Elite Challenge time (minutes:seconds) with no deaths, Quick Restarts or Trip Skips.
			Complete the listed objectives in the same run. Each player earns the bonus on top of their cut.
		</p>
		{#each heists as heist (heist.name)}
			<section class="border-b border-border-faint py-5">
				<div class="grid gap-4 mb-3 lg:grid-cols-2 lg:gap-8">
					<div>
						<h4 class="mb-2 font-display text-2xl sm:text-3xl text-cyan-200">{heist.name}</h4>
						<dl class="grid grid-cols-2 {heist.requirements ? 'sm:grid-cols-4' : ''} gap-px overflow-hidden rounded border border-border-faint bg-white/10 text-sm text-slate-200 tabular-nums">
							{#if heist.requirements}
								<div class="bg-slate-950/80 p-3">
									<dt>Players</dt>
									<dd>{heist.requirements.players}</dd>
								</div>
								<div class="bg-slate-950/80 p-3">
									<dt>Host setup</dt>
									<dd class="text-emerald-300">{heist.requirements.setup}</dd>
								</div>
							{/if}
							<div class="bg-slate-950/80 p-3">
								<dt>Cooldown</dt>
								<dd>{heist.soloCooldown ? '48 min crew' : '48 min'}{#if heist.soloCooldown}<br />{heist.soloCooldown} min solo{/if}</dd>
							</div>
							<div class="bg-slate-950/80 p-3">
								<dt>First weekly</dt>
								<dd>{heist.multiplier === 1 ? 'No bonus' : heist.multiplier + '×'}</dd>
							</div>
						</dl>
						<p class="text-xs text-orb-muted my-2">{heist.note}</p>
					</div>
					<div class="border-l-2 border-cyan-300/40 bg-cyan-300/5 px-4 py-3">
						<div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
							<h5 class="text-sm font-semibold text-cyan-200">Elite Challenge</h5>
							<span class="text-sm font-semibold text-emerald-300 tabular-nums">{heist.eliteBonus}</span>
						</div>
						<ul class="mt-2 space-y-1 text-sm text-slate-300">
							{#if heist.elite}<li>Finish in under {heist.elite}.</li>{/if}
							{#each heist.eliteGoals as goal (goal)}
								<li>{goal}</li>
							{/each}
						</ul>
					</div>
				</div>
				<div class="overflow-x-auto">
					<table class="w-full text-xs text-right tabular-nums" aria-label={heist.name}>
						<thead class="text-orb-muted">
							<tr>
								<th rowspan="2" class="p-2 text-left w-1/3">Finale / target</th>
								{#if !heist.requirements}
									<th rowspan="2" scope="col" class="p-2">Players</th>
									<th rowspan="2" scope="col" class="p-2">Setup</th>
								{/if}
								{#each ['Normal', 'Hard'] as difficulty (difficulty)}
									<th colspan="2" class="p-2 text-center border-l border-border-faint">{difficulty}</th>
								{/each}
							</tr>
							<tr>
								{#each ['Normal', 'Hard'] as difficulty (difficulty)}
									<th class="p-2 whitespace-nowrap border-l border-border-faint">First weekly</th>
									<th class="p-2">Repeat</th>
								{/each}
							</tr>
						</thead>
						<tbody>
							{#each heist.targets as [name, normal, hard, req] (name)}
								<tr class="border-t border-border-faint/40 hover:bg-orb-highlight/5">
									<th scope="row" class="text-left text-sm text-slate-300 font-normal p-2">
										{name}
									</th>
									{#if !heist.requirements}
										<td class="p-2 text-slate-300">{req?.players}</td>
										<td class="p-2 font-semibold text-emerald-300">{req?.setup}</td>
									{/if}
									{#each [normal, hard] as amount, i (i)}
										<td class="p-2 border-l border-border-faint">{@render payout(formatTake(amount, heist.multiplier))}</td>
										<td class="p-2">{@render payout(formatTake(amount))}</td>
									{/each}
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				{#if heist.secondaryLoot}
					{@render reference('Cayo Perico · Secondary loot',
						'Estimated base values per stack, before primary target bonuses. Each player carries one bag.',
						['Loot', 'Stack value', 'Bag space', 'Notes'], heist.secondaryLoot)}
				{/if}
			</section>
		{/each}
	</section>

	<section id="daily-weekly" class="scroll-mt-24">
		<div class="section-label">Daily &amp; Weekly Activities</div>
		{@render reference('Daily rewards',
			'Most collectibles rotate at 06:00 UTC. The Lucky Wheel and visitor bonus each use a 24-hour timer. Set totals include completion bonuses.',
			['Activity', 'Reward', 'Conditions'], dailyActivities)}
		{@render reference('Weekly rewards',
			'Check the Thursday event update for rotating rewards and discounts. Temporary event multipliers are excluded.',
			['Activity', 'Reward', 'Conditions'], weeklyActivities)}
	</section>

	<section id="acid-lab" class="scroll-mt-24">
		<div class="section-label">Acid Lab Sting Locations</div>
		<div class="overflow-x-auto">
			<table class="w-full text-sm">
				<thead>
					<tr class="border-b border-border-faint">
						<th class="text-left p-2 font-mono text-xs uppercase tracking-widest text-orb-muted">Sting Location</th>
						<th class="text-left p-2 font-mono text-xs uppercase tracking-widest text-orb-muted">Actual Drop Off</th>
					</tr>
				</thead>
				<tbody>
					{#each acidLabStings as row (row.location)}
						<tr class="border-b border-border-faint/40 hover:bg-orb-highlight/5 transition-colors">
							<td class="p-2 text-white">{row.location}</td>
							<td class="p-2 text-orb-highlight/70">{row.dropOff}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<section id="casino-route" class="scroll-mt-24">
		<div class="section-label">Diamond Casino Helicopter Spawn Route</div>
		<p class="text-sm text-orb-muted mb-3">Path in green shows the guaranteed helicopter spawn route.</p>
		<img src="https://i.redd.it/r2xuudyiheg51.jpg" class="w-full max-w-2xl rounded border border-border-faint" alt="Diamond Casino Helicopter Spawn Route" />
	</section>

	<section id="stash-codes" class="scroll-mt-24">
		<div class="section-label">Stash House Safe Codes</div>
		<ul class="grid grid-cols-2 sm:grid-cols-5 gap-2 list-none pl-0">
			{#each stashCodes as code (code)}
				<li class="font-mono text-lg text-center text-white tracking-widest py-2 border border-border-faint bg-black/30 rounded">{code}</li>
			{/each}
		</ul>
	</section>

	<section id="phone-contacts" class="scroll-mt-24">
		<div class="section-label">Phone Contacts</div>
		<p class="text-sm text-orb-muted mb-3">
			Useful calls in Freemode. If a contact is missing, check Phone Contact Favorites in the Interaction Menu.
			Some services are unavailable during missions or cooldowns.
		</p>
		<div class="overflow-x-auto">
			<table class="w-full text-sm">
				<thead>
					<tr class="border-b border-border-faint">
						<th class="text-left p-2 font-mono text-xs uppercase tracking-widest text-orb-muted">Contact</th>
						<th class="text-left p-2 font-mono text-xs uppercase tracking-widest text-orb-muted">Features</th>
						<th class="text-left p-2 font-mono text-xs uppercase tracking-widest text-orb-muted">Access</th>
					</tr>
				</thead>
				<tbody>
					{#each phoneContacts as row (row.contact)}
						<tr class="border-b border-border-faint/40 hover:bg-orb-highlight/5 transition-colors">
							<td class="p-2 text-white">{row.contact}</td>
							<td class="p-2 text-orb-highlight/70">{row.feature}</td>
							<td class="p-2 text-xs text-orb-muted">{row.access}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<section id="garage-space" class="scroll-mt-24">
		<div class="section-label">Garage Space</div>
		<p class="body-secondary mb-2">
			Up to {standardTotal} personal vehicle spaces per character, or {garageTotal} with GTA+.
			Assumes all garage upgrades. Dedicated spaces are reserved for specific vehicles or types.
			Excludes aircraft hangars, bicycle racks and temporary parking.
		</p>
		<div class="overflow-x-auto">
			<table class="w-full text-sm">
				<thead>
					<tr class="border-b border-border-faint">
						<th class="text-left p-2 font-mono text-xs uppercase tracking-widest text-orb-muted">Location</th>
						<th class="text-right p-2 font-mono text-xs uppercase tracking-widest text-orb-muted">Garage</th>
						<th class="text-right p-2 font-mono text-xs uppercase tracking-widest text-orb-muted">Dedicated</th>
						<th class="text-left p-2 font-mono text-xs uppercase tracking-widest text-orb-muted">Notes</th>
					</tr>
				</thead>
				<tbody>
					{#each garageSpaces as row (row.location)}
						<tr class="border-b border-border-faint/40 hover:bg-orb-highlight/5 transition-colors">
							<td class="p-2 text-white">{row.location}</td>
							<td class="p-2 text-right font-mono text-orb-highlight/70">{row.garage || '—'}</td>
							<td class="p-2 text-right font-mono text-orb-highlight/70">{row.dedicated || '—'}</td>
							<td class="p-2 text-xs text-orb-muted">{row.notes}</td>
						</tr>
					{/each}
				</tbody>
				<tfoot>
					<tr class="border-t border-border-faint">
						<td class="p-2 text-white font-display">Total with GTA+</td>
						<td class="p-2 text-right font-mono text-white">{garageTotal}</td>
						<td class="p-2 text-right font-mono text-white">{garageSpaces.reduce((n, r) => n + r.dedicated, 0)}</td>
						<td class="p-2 text-xs text-orb-subtle">{standardTotal} garage spaces without GTA+</td>
					</tr>
				</tfoot>
			</table>
		</div>
	</section>
</div>

<style>
	#heist-payouts > section + section {
		margin-top: 1rem;
	}

	dt {
		font-size: 0.75rem;
		color: var(--color-orb-muted);
		margin-bottom: 0.25rem;
	}

	.section-label {
		color: #67e8f9;
	}

	@media (prefers-reduced-motion: no-preference) {
		:global(html:has(#gta-guide-links)) {
			scroll-behavior: smooth;
		}
	}
</style>
