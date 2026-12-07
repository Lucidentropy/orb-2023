// A character's active talent loadout laid out like the in-game talent tree.
import { wowCacheFetch } from '$lib/server/cacheHandler';
import {
	region,
	TTL,
	apiUrl,
	apiQuery,
	getAccessToken,
	cachedFetch,
	batchedMap,
	charBaseUrl,
	profileNs
} from './blizzard';
import type {
	WowMediaResponse,
	WowTalentChoice,
	WowTalentData,
	WowTalentNode,
	WowTalentTree
} from '$lib/types/wow';
import { TIMEOUT } from '$lib/apiConfig';

// Trees and spell icons only change with a patch.
const LAYOUT_TTL = TTL.talentLayout;
const SPELL_MEDIA_TTL = TTL.spellMedia;
const BLURB_TTL = TTL.talentBlurb;
// Blizzard places neighbouring talent columns this far apart.
const COLUMN = 600;

type NodeType = WowTalentNode['type'];

interface TooltipRef {
	talent?: { id: number; name: string };
	spell_tooltip?: { spell?: { id: number; name: string }; description?: string };
}

interface RawNode {
	id: number;
	locked_by?: number[];
	node_type?: { type?: string };
	ranks?: { rank: number; tooltip?: TooltipRef; choice_of_tooltips?: TooltipRef[] }[];
	raw_position_x: number;
	raw_position_y: number;
}

interface RawTree {
	name?: string;
	playable_class?: { name?: string };
	playable_specialization?: { name?: string };
	class_talent_nodes?: RawNode[];
	spec_talent_nodes?: RawNode[];
	hero_talent_trees?: { id: number; name: string; hero_talent_nodes?: RawNode[] }[];
}

interface SelectedTalent {
	id: number;
	rank?: number;
	tooltip?: TooltipRef;
}

interface Loadout {
	is_active?: boolean;
	talent_loadout_code?: string;
	selected_class_talents?: SelectedTalent[];
	selected_spec_talents?: SelectedTalent[];
	selected_hero_talents?: SelectedTalent[];
	selected_spec_talent_tree?: { key?: { href?: string } };
	selected_hero_talent_tree?: { id?: number };
}

interface SpecializationsResponse {
	active_specialization?: { id: number };
	specializations?: { specialization?: { id: number }; loadouts?: Loadout[] }[];
}

type LayoutNode = Omit<WowTalentNode, 'rank' | 'chosen'>;
type LayoutTree = Omit<WowTalentTree, 'nodes' | 'spent'> & { nodes: LayoutNode[] };

interface Layout {
	className: string;
	specName: string;
	classTree: LayoutTree;
	specTree: LayoutTree;
	heroTree: LayoutTree | null;
}

function tooltipsOf(node: RawNode): TooltipRef[] {
	const rank = node.ranks?.[0];
	return rank?.choice_of_tooltips ?? (rank?.tooltip ? [rank.tooltip] : []);
}

/** Shifts a group of nodes so the top left one sits at 0,0, dropping empty placeholders. */
function layoutTree(name: string, raw: RawNode[], icons: Map<number, string | null>): LayoutTree {
	const real = raw.filter((n) => tooltipsOf(n).length);
	const ids = new Set(real.map((n) => n.id));
	const minX = Math.min(...real.map((n) => n.raw_position_x));
	const minY = Math.min(...real.map((n) => n.raw_position_y));

	const nodes = real.map((n): LayoutNode => {
		const choices = tooltipsOf(n)
			.map(
				(t): WowTalentChoice => ({
					talentId: t.talent?.id ?? 0,
					spellId: t.spell_tooltip?.spell?.id ?? 0,
					name: t.talent?.name ?? t.spell_tooltip?.spell?.name ?? '',
					icon: icons.get(t.spell_tooltip?.spell?.id ?? 0) ?? null
				})
			)
			.filter((c) => c.spellId);
		const type = n.node_type?.type;
		return {
			id: n.id,
			x: n.raw_position_x - minX,
			y: n.raw_position_y - minY,
			type: (type === 'ACTIVE' || type === 'CHOICE' ? type : 'PASSIVE') as NodeType,
			maxRank: n.ranks?.length ?? 1,
			parents: (n.locked_by ?? []).filter((p) => ids.has(p)),
			choices
		};
	});

	return {
		name,
		nodes,
		width: Math.max(0, ...nodes.map((n) => n.x)),
		height: Math.max(0, ...nodes.map((n) => n.y))
	};
}

async function buildLayout(
	treeId: number,
	specId: number,
	heroId: number | undefined,
	accessToken: string
): Promise<Layout> {
	const raw = await cachedFetch<RawTree>(
		['talent-tree', region, String(treeId), String(specId)],
		LAYOUT_TTL,
		`${apiUrl}/data/wow/talent-tree/${treeId}/playable-specialization/${specId}?${apiQuery('static')}`,
		accessToken
	);

	const hero = raw.hero_talent_trees?.find((h) => h.id === heroId);
	const heroIds = new Set(
		(raw.hero_talent_trees ?? []).flatMap((h) => (h.hero_talent_nodes ?? []).map((n) => n.id))
	);
	// The spec list also carries every hero tree's nodes, which are drawn on their own.
	const specNodes = (raw.spec_talent_nodes ?? []).filter((n) => !heroIds.has(n.id));
	const classNodes = raw.class_talent_nodes ?? [];
	const heroNodes = hero?.hero_talent_nodes ?? [];

	const spellIds = [
		...new Set(
			[...classNodes, ...specNodes, ...heroNodes]
				.flatMap(tooltipsOf)
				.map((t) => t.spell_tooltip?.spell?.id)
				.filter((id): id is number => !!id)
		)
	];
	const icons = new Map(
		await batchedMap(
			spellIds,
			async (id) => {
				const media = await cachedFetch<WowMediaResponse>(
					['spell-media', region, String(id)],
					SPELL_MEDIA_TTL,
					`${apiUrl}/data/wow/media/spell/${id}?${apiQuery('static')}`,
					accessToken
				).catch(() => null);
				return [id, media?.assets?.find((a) => a.key === 'icon')?.value ?? null] as const;
			},
			10
		)
	);

	return {
		className: raw.playable_class?.name ?? '',
		specName: raw.playable_specialization?.name ?? '',
		classTree: layoutTree(raw.playable_class?.name ?? 'Class', classNodes, icons),
		specTree: layoutTree(raw.playable_specialization?.name ?? 'Spec', specNodes, icons),
		heroTree: hero ? layoutTree(hero.name, heroNodes, icons) : null
	};
}

/**
 * Drops nodes joined to nothing that sit outside the tree, then moves the rest back to 0,0. Blizzard files some
 * granted spells under a tree well away from it (Priest's Halo and Void Torrent), and
 * the game doesn't draw them there either.
 */
function withoutStrays(nodes: LayoutNode[]): LayoutNode[] {
	if (nodes.length < 2) return nodes;
	const linked = new Set(nodes.flatMap((n) => n.parents));
	const joined = nodes.filter((n) => n.parents.length || linked.has(n.id));
	// An apex talent sits alone below its tree, so only loose nodes off to the side go.
	const left = Math.min(...joined.map((n) => n.x)) - COLUMN;
	const right = Math.max(...joined.map((n) => n.x)) + COLUMN;
	const kept = nodes.filter((n) => joined.includes(n) || (n.x >= left && n.x <= right));
	const minX = Math.min(...kept.map((n) => n.x));
	const minY = Math.min(...kept.map((n) => n.y));
	return kept.map((n) => ({ ...n, x: n.x - minX, y: n.y - minY }));
}

function withSelection(tree: LayoutTree, selected: SelectedTalent[] = []): WowTalentTree {
	const byNode = new Map(selected.map((s) => [s.id, s]));
	// Blizzard sometimes lists the same parent twice (Feral's node 82109 does).
	const cleaned = withoutStrays(
		tree.nodes.map((n) => ({ ...n, parents: [...new Set(n.parents)] }))
	);
	const nodes = cleaned.map((n): WowTalentNode => {
		const pick = byNode.get(n.id);
		return { ...n, rank: pick?.rank ?? 0, chosen: pick?.tooltip?.talent?.id ?? null };
	});
	return {
		...tree,
		nodes,
		width: Math.max(0, ...nodes.map((n) => n.x)),
		height: Math.max(0, ...nodes.map((n) => n.y)),
		spent: nodes.reduce((sum, n) => sum + n.rank, 0)
	};
}

/** Splits one CSV line, keeping commas inside quoted fields. */
function csvFields(line: string): string[] {
	const fields: string[] = [];
	let field = '';
	let quoted = false;
	for (let i = 0; i < line.length; i++) {
		const ch = line[i];
		if (quoted) {
			if (ch === '"' && line[i + 1] === '"') {
				field += '"';
				i++;
			} else if (ch === '"') quoted = false;
			else field += ch;
		} else if (ch === '"') quoted = true;
		else if (ch === ',') {
			fields.push(field);
			field = '';
		} else field += ch;
	}
	fields.push(field);
	return fields;
}

/**
 * The hero tree's blurb from the game's hero talent screen. Blizzard's API leaves it out,
 * so it comes from the TraitSubTree table on wago.tools, which uses the same tree ids.
 */
async function heroBlurb(heroId: number): Promise<string | null> {
	const { blurb } = await wowCacheFetch(
		['hero-tree-blurb', String(heroId)],
		async () => {
			const res = await fetch(
				`https://wago.tools/db2/TraitSubTree/csv?filter%5BID%5D=exact%3A${heroId}`,
				{ signal: AbortSignal.timeout(TIMEOUT.wow.wagoTools) }
			);
			if (!res.ok) throw new Error(`wago.tools error: ${res.status}`);
			const [header, row] = (await res.text()).trim().split(/\r?\n/).map(csvFields);
			const col = header.indexOf('Description_lang');
			return { blurb: (row && col >= 0 && row[col]) || null };
		},
		{ ttlMs: BLURB_TTL }
	);
	return blurb;
}

/** The top talent of a hero tree, read from the same cached tree the layout is built from. */
async function heroKeystone(
	treeId: number,
	specId: number,
	heroId: number,
	accessToken: string
): Promise<WowTalentData['heroKeystone']> {
	const raw = await cachedFetch<RawTree>(
		['talent-tree', region, String(treeId), String(specId)],
		LAYOUT_TTL,
		`${apiUrl}/data/wow/talent-tree/${treeId}/playable-specialization/${specId}?${apiQuery('static')}`,
		accessToken
	);
	const nodes = raw.hero_talent_trees?.find((h) => h.id === heroId)?.hero_talent_nodes ?? [];
	const top = nodes.reduce<RawNode | null>(
		(best, n) => (!best || n.raw_position_y < best.raw_position_y ? n : best),
		null
	);
	const tip = top ? tooltipsOf(top)[0] : null;
	const name = tip?.talent?.name ?? tip?.spell_tooltip?.spell?.name;
	const description = tip?.spell_tooltip?.description;
	return name && description ? { name, description } : null;
}

/** The active loadout of the character's current spec, or null if Blizzard has none. */
export async function getCharacterTalents(
	realm: string,
	name: string
): Promise<WowTalentData | null> {
	const accessToken = await getAccessToken();
	const specs = await cachedFetch<SpecializationsResponse>(
		['char', region, realm, name, 'specializations'],
		TTL.character,
		`${charBaseUrl(realm, name)}/specializations?${profileNs(realm)}`,
		accessToken
	);

	const specId = specs.active_specialization?.id;
	const loadout = specs.specializations
		?.find((s) => s.specialization?.id === specId)
		?.loadouts?.find((l) => l.is_active);
	const treeId = Number(
		loadout?.selected_spec_talent_tree?.key?.href?.match(/talent-tree\/(\d+)/)?.[1]
	);
	if (!specId || !loadout || !treeId) return null;

	const heroId = loadout.selected_hero_talent_tree?.id;
	const layout = await wowCacheFetch(
		['talent-layout', region, String(treeId), String(specId), String(heroId ?? 0)],
		() => buildLayout(treeId, specId, heroId, accessToken),
		{ ttlMs: LAYOUT_TTL }
	);
	const [blurb, keystone] = heroId
		? await Promise.all([
				heroBlurb(heroId).catch(() => null),
				heroKeystone(treeId, specId, heroId, accessToken).catch(() => null)
			])
		: [null, null];

	return {
		heroBlurb: blurb,
		heroKeystone: keystone,
		className: layout.className,
		specName: layout.specName,
		loadoutCode: loadout.talent_loadout_code ?? null,
		classTree: withSelection(layout.classTree, loadout.selected_class_talents),
		specTree: withSelection(layout.specTree, loadout.selected_spec_talents),
		heroTree: layout.heroTree ? withSelection(layout.heroTree, loadout.selected_hero_talents) : null
	};
}
