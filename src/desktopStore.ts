import { invoke } from "@tauri-apps/api/core";
import type { StorageProvider, Stored } from "./files";
import { fileFormat } from "./resources";
import { blank, parseLibrary, type Library } from "./study";

// Keep each JSON command small. Only vault_save publishes a new revision,
// after the native receiver has verified all staged content by digest.
const chunkSize = 256 * 1024;
const mime = new Map<string, string>();

function rememberFormats(data: Library) {
  mime.clear();
  for (const d of data.docs) {
    if (d.hash) mime.set(d.hash, fileFormat(d.name).mime);
  }
}

async function call<T>(command: string, args?: Record<string, unknown>) {
  try {
    return await invoke<T>(command, args);
  } catch (error) {
    throw error instanceof Error ? error : new Error(String(error));
  }
}

export async function loadDesktop() {
  const row = await call<{ revision: number; data: unknown }>("vault_load");
  if (
    !Number.isSafeInteger(row.revision) ||
    row.revision < 0 ||
    (row.revision === 0) !== (row.data === null)
  )
    throw Error("Không đọc được phiên bản kho trên máy.");
  const data = row.data === null ? blank : parseLibrary(row.data);
  rememberFormats(data);
  return { revision: row.revision, data };
}

export const desktopStore: StorageProvider = {
  list: () => call<Stored[]>("vault_list"),
  async read(hash, start = 0, end) {
    const bytes = await call<ArrayBuffer>("vault_read", {
      hash,
      start,
      end: end ?? null,
    });
    if (!(bytes instanceof ArrayBuffer))
      throw Error("Không đọc được nội dung tệp.");
    return new Blob([bytes], { type: mime.get(hash) });
  },
  remove: (hash) => call<void>("vault_remove", { hash }),
  async write(data, revision, files, audit) {
    const docs = new Map(data.docs.map((d) => [d.hash, d]));
    const staged = new Set<string>();
    for (const { hash, size, type, blob } of files) {
      const d = docs.get(hash);
      if (
        !hash ||
        !d ||
        size !== d.size ||
        size !== blob.size ||
        type !== d.type
      )
        throw Error("Tệp không khớp với tài liệu trong kho.");
      if (staged.has(hash)) continue;
      for (let offset = 0; offset < size; offset += chunkSize) {
        const bytes = new Uint8Array(
          await blob.slice(offset, offset + chunkSize).arrayBuffer(),
        );
        await call<void>("vault_stage", {
          hash,
          size,
          offset,
          bytes: Array.from(bytes),
        });
      }
      staged.add(hash);
    }
    const next = await call<number>("vault_save", {
      data,
      revision,
      ...(audit ? { audit } : {}),
    });
    if (!Number.isSafeInteger(next) || next !== revision + 1)
      throw Error("Không xác nhận được phiên bản đã lưu. Hãy mở lại kho.");
    rememberFormats(data);
    return next;
  },
};
