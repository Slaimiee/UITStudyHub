import { maxPages } from "./knowledge";

// Per-panel cache. The caller verifies file bytes before lookup and supplies
// live citation metadata afterwards. Keep at most ~8 MiB of UTF-16 text.
export class PdfTextCache {
  private entries = new Map<
    string,
    { pages: readonly string[]; size: number }
  >();
  private chars = 0;
  private count = 0;
  constructor(private readonly capacity = 4 * 1024 * 1024) {}

  async read(
    hash: string,
    remaining: number,
    extract: (remaining: number) => Promise<string[] | undefined>,
  ): Promise<readonly string[] | undefined> {
    const hit = this.entries.get(hash);
    if (hit) {
      if (hit.pages.length > remaining) return;
      this.entries.delete(hash);
      this.entries.set(hash, hit);
      return hit.pages;
    }
    const pages = await extract(remaining);
    if (!pages || pages.length > remaining) return;
    const size = pages.reduce((sum, page) => sum + page.length, 0);
    if (
      !hash ||
      !pages.length ||
      size > this.capacity ||
      pages.length > maxPages ||
      this.entries.has(hash)
    )
      return pages;
    for (const [key, old] of this.entries) {
      if (
        this.chars + size <= this.capacity &&
        this.count + pages.length <= maxPages
      )
        break;
      this.entries.delete(key);
      this.chars -= old.size;
      this.count -= old.pages.length;
    }
    this.entries.set(hash, { pages, size });
    this.chars += size;
    this.count += pages.length;
    return pages;
  }
}
