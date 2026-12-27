import { z } from "zod";
import { pack, unpack, local, type StorageProvider } from "../files";
import { type Library } from "../study";
import { prefKey, readBook, storeBook } from "../layout";
import {
  compilePackage,
  packageDigest,
  type ExtensionRenderer,
} from "../extensions/sdk";
import { createStore } from "../extensions/store";
import { MiB } from "../resources";

const marker = new TextEncoder().encode("UITX1");
const schema = z.strictObject({
  layouts: z.array(
    z.strictObject({ course: z.string().nullable(), book: z.string() }),
  ),
  packages: z
    .array(
      z.strictObject({
        digest: z.string().regex(/^[a-f0-9]{64}$/),
        pkg: z.unknown(),
      }),
    )
    .max(32),
});
export type Extras = z.infer<typeof schema>;
type Renderers = Record<string, ExtensionRenderer>;
export function extrasFor(
  data: Library,
  scope: string,
  renderers: Renderers,
  storage: Pick<Storage, "getItem" | "setItem"> = localStorage,
) {
  if (!scope) throw Error("Chưa xác định kho.");
  const store = createStore(scope, renderers, storage);
  if (store.damaged) throw Error(store.message);
  const layouts: Extras["layouts"] = [];
  for (const course of [null, ...data.courses.map((c) => c.id)]) {
    const book = storage.getItem(prefKey(scope, course ?? undefined));
    if (book) layouts.push({ course, book });
  }
  return {
    layouts,
    packages: store.state.entries.map(({ digest, pkg }) => ({ digest, pkg })),
  };
}
export function importLayouts(
  extras: Extras,
  data: Library,
  scope: string,
  storage: Pick<Storage, "getItem" | "setItem"> = localStorage,
) {
  if (!scope) throw Error("Chưa xác định kho.");
  let count = 0;
  for (const { course, book } of extras.layouts) {
    if (course !== null && !data.courses.some((c) => c.id === course)) continue;
    const key = prefKey(scope, course ?? undefined);
    if (storage.getItem(key) !== null) continue;
    const parsed = readBook(book);
    if (JSON.stringify(parsed) !== book) continue;
    storeBook(storage, key, parsed);
    count++;
  }
  return count;
}
export async function checkedPackage(
  entry: Extras["packages"][number],
  renderers: Renderers,
) {
  const pkg = compilePackage(entry.pkg, renderers);
  if ((await packageDigest(pkg)) !== entry.digest)
    throw Error("Gói tiện ích không khớp dấu kiểm.");
  return pkg;
}
export async function archive(
  data: Library,
  provider: Pick<StorageProvider, "read"> = local,
  extras?: Extras,
) {
  const body = await pack(data, provider);
  if (!extras) return body;
  const extra = new Blob([JSON.stringify(schema.parse(extras))]);
  if (extra.size > 8 * MiB) throw Error("Gói tùy chỉnh vượt 8 MiB.");
  const length = new DataView(new ArrayBuffer(4));
  length.setUint32(0, extra.size);
  return new Blob([marker, length, extra, body]);
}
export async function extract(blob: Blob) {
  if ((await blob.slice(0, 5).text()) !== "UITX1")
    return { ...(await unpack(blob)), extras: undefined };
  const size = new DataView(await blob.slice(5, 9).arrayBuffer()).getUint32(0);
  if (!size || size > 8 * MiB || size + 9 >= blob.size)
    throw Error("Phần tùy chỉnh không hợp lệ.");
  const extras = schema.parse(JSON.parse(await blob.slice(9, 9 + size).text()));
  return { ...(await unpack(blob.slice(9 + size))), extras };
}
