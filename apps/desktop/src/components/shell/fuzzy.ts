/**
 * Scores how well `query` matches `text` as an in-order subsequence.
 * Returns null when it does not match. Higher is better: contiguous runs,
 * word starts and a match at the beginning are rewarded.
 */
export function fuzzyScore(query: string, text: string): number | null {
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  const s = text.toLowerCase();
  if (s.includes(q)) return 1000 - s.indexOf(q) * 2 - (s.length - q.length);
  let score = 0;
  let last = -2;
  let from = 0;
  for (const char of q) {
    if (char === " ") continue;
    const index = s.indexOf(char, from);
    if (index < 0) return null;
    score += 10;
    if (index === last + 1) score += 15;
    if (index === 0 || /[\s\-_/·]/.test(s[index - 1])) score += 20;
    score -= Math.min(index - from, 10);
    last = index;
    from = index + 1;
  }
  return score;
}

export function fuzzyFilter<T>(
  items: readonly T[],
  query: string,
  label: (item: T) => string,
): T[] {
  return items
    .map((item, order) => ({
      item,
      order,
      score: fuzzyScore(query, label(item)),
    }))
    .filter((entry) => entry.score !== null)
    .sort((a, b) => b.score! - a.score! || a.order - b.order)
    .map((entry) => entry.item);
}
