export function normalizeSearch(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll("đ", "d")
    .replace(/\s+/g, " ")
    .trim();
}

/** Rebuild when the indexed collection changes. Keep text and row order stable. */
export function createSearchIndex<T>(
  items: readonly T[],
  text: (item: T) => string,
): (query: string, limit?: number) => T[] {
  const rows = Array.from(items);
  const keys = rows.map((item) => normalizeSearch(text(item)));
  const postings = new Map<string, number[]>();
  for (const [id, key] of keys.entries()) {
    for (let i = 0; i + 3 <= key.length; i++) {
      const gram = key.slice(i, i + 3);
      const ids = postings.get(gram);
      if (!ids) postings.set(gram, [id]);
      else if (ids.at(-1) !== id) ids.push(id);
    }
  }
  return (query, limit = Infinity) => {
    if (!(limit >= 1)) return [];
    const needle = normalizeSearch(query);
    if (!needle) return rows.slice(0, limit);
    // Start with the rarest substring, then verify the entire literal phrase.
    // For 1–2 character searches, scan the already normalized text directly.
    let candidates: number[] | undefined;
    for (let i = 0; i + 3 <= needle.length; i++) {
      const list = postings.get(needle.slice(i, i + 3));
      if (!list) return [];
      if (!candidates || list.length < candidates.length) candidates = list;
    }
    const hits: T[] = [];
    for (const id of candidates ?? keys.keys()) {
      if (keys[id].includes(needle)) hits.push(rows[id]);
      if (hits.length >= Math.floor(limit)) break;
    }
    return hits;
  };
}
