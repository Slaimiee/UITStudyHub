import { z } from "zod";
const list = z.array(z.string().max(180)).max(512);
export const design = z.object({
  accent: z.enum(["blue", "jade", "violet", "clay"]),
  font: z.enum(["default", "serif", "system"]),
  single: z.boolean(),
  profile: z.enum(["classic", "center", "private"]),
  order: list,
  hidden: list,
  menu: list,
  omit: list,
});
const book = z.object({
  current: z.string(),
  layouts: z
    .array(z.object({ name: z.string().trim().min(1).max(50), design }))
    .min(1)
    .max(12),
});
export type Design = z.infer<typeof design>;
export type Book = z.infer<typeof book>;
export const original: Design = {
  accent: "blue",
  font: "default",
  single: false,
  profile: "classic",
  order: [],
  hidden: [],
  menu: [],
  omit: [],
};
export function prefKey(owner: string, course?: string) {
  return "uit-layout-v1:" + JSON.stringify([owner, course ?? null]);
}
export function readBook(raw: string | null): Book {
  try {
    const b = book.parse(JSON.parse(raw || "null"));
    if (
      b.layouts.some((x) => x.name === b.current) &&
      new Set(b.layouts.map((x) => x.name)).size === b.layouts.length
    )
      return b;
  } catch {}
  return {
    current: "Mặc định",
    layouts: [{ name: "Mặc định", design: original }],
  };
}
export function sorted(ids: string[], order: string[]) {
  const available = new Set(ids);
  return [...new Set([...order.filter((id) => available.has(id)), ...ids])];
}
export function move(ids: string[], id: string, to: string) {
  const i = ids.indexOf(id),
    j = ids.indexOf(to);
  if (i < 0 || j < 0 || i === j) return ids;
  const next = [...ids];
  next.splice(i, 1);
  next.splice(j, 0, id);
  return next;
}
export function chosen(b: Book) {
  return b.layouts.find((x) => x.name === b.current)!.design;
}
// Native storage events reach other tabs only. Notify this window after a
// successful save or Hybrid import, scoped to the same storage and layout.
const changes = new EventTarget();
export function watchBook(
  storage: Pick<Storage, "setItem">,
  key: string,
  notify: () => void,
) {
  const onChange = (e: Event) => {
    if ((e as CustomEvent).detail === storage) notify();
  };
  changes.addEventListener(key, onChange);
  return () => changes.removeEventListener(key, onChange);
}
export function storeBook(
  storage: Pick<Storage, "setItem">,
  key: string,
  b: Book,
) {
  storage.setItem(key, JSON.stringify(book.parse(b)));
  changes.dispatchEvent(new CustomEvent(key, { detail: storage }));
}
