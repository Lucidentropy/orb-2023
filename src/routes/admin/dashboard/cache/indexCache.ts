import type { CacheSnapshotRow, CacheTreeNode } from '$lib/types/admin';

interface Branch {
	children: Map<string, Branch>;
	rows: CacheSnapshotRow[];
	entries: number;
	bytes: number;
}

function branch(): Branch {
	return { children: new Map(), rows: [], entries: 0, bytes: 0 };
}

export function indexCache(rows: CacheSnapshotRow[], rootPath: string[]) {
	const root = branch();
	for (const row of rows) {
		let current = root;
		for (const segment of row.path.slice(rootPath.length)) {
			let child = current.children.get(segment);
			if (!child) {
				child = branch();
				current.children.set(segment, child);
			}
			child.entries++;
			child.bytes += row.bytes;
			current = child;
		}
		current.rows.push(row);
	}

	const levels = new Map<string, CacheTreeNode[]>();
	function visit(current: Branch, path: string[]) {
		const children: CacheTreeNode[] = current.rows.map(entry => ({ path, entry, bytes: entry.bytes, entries: 1 }));
		for (const [segment, child] of current.children) {
			const childPath = [...path, segment];
			let end = child;
			while (!end.rows.length && end.children.size === 1) {
				const [next, descendant] = end.children.entries().next().value!;
				childPath.push(next);
				end = descendant;
			}
			const entry = end.entries === 1 ? end.rows[0] : null;
			children.push({ path: childPath, entries: end.entries, bytes: end.bytes, entry });
			if (!entry) visit(end, childPath);
		}
		levels.set(JSON.stringify(path), children);
	}
	visit(root, rootPath);
	return levels;
}
