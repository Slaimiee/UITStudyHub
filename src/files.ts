import { openDB } from "idb";
import { desktopStore } from "./desktopStore";
import {
  bucketLimit,
  fileLimit,
  MiB,
  fileFormat,
  type Resource,
} from "./resources";
import { maxBytes, parseLibrary, type Library } from "./study";

export type Stored = { hash: string; size: number; type: Resource["type"] };
export type Payload = Stored & { blob: Blob };
export type StorageProvider = {
  list(): Promise<Stored[]>;
  read(hash: string, start?: number, end?: number): Promise<Blob>;
  remove(hash: string): Promise<void>;
  write(
    data: Library,
    revision: number,
    files: Payload[],
    audit?: string,
  ): Promise<number>;
};
export const legacyName = "uitstudyhub";
let scope: string | null = legacyName;
export function offlineName() {
  if (!scope) throw Error("Hãy đăng nhập để mở kho ngoại tuyến.");
  return scope;
}
export function checkOfflineScope(name: string) {
  if (scope !== legacyName && offlineName() !== name)
    throw Error("Tài khoản đã thay đổi. Hãy mở lại kho.");
}
export async function connect(name: string) {
  checkOfflineScope(name);
  const db = await openDB(name, 2, {
    upgrade(db) {
      for (const key of ["workspace", "blobs", "sizes"])
        if (!db.objectStoreNames.contains(key)) db.createObjectStore(key);
    },
  });
  try {
    checkOfflineScope(name);
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}
export function localProvider(name = offlineName()): StorageProvider {
  return {
    async list() {
      const db = await connect(name);
      try {
        const sizes = await db.getAll("sizes");
        checkOfflineScope(name);
        return sizes;
      } finally {
        db.close();
      }
    },
    async read(hash, start, end) {
      const db = await connect(name);
      try {
        const blob: Blob | undefined = await db.get("blobs", hash);
        checkOfflineScope(name);
        if (!blob) throw Error("Thiếu tệp gốc. Khôi phục từ bản sao đầy đủ.");
        return blob.slice(start, end, blob.type);
      } finally {
        db.close();
      }
    },
    async remove(hash) {
      const db = await connect(name);
      try {
        const tx = db.transaction(["workspace", "blobs", "sizes"], "readwrite");
        const row = await tx.objectStore("workspace").get("local");
        if (row?.data.docs?.some((d: Resource) => d.hash === hash))
          throw Error("Tệp vẫn được tham chiếu.");
        await Promise.all([
          tx.objectStore("sizes").delete(hash),
          tx.objectStore("blobs").delete(hash),
          tx.done,
        ]);
      } finally {
        db.close();
      }
    },
    async write(data, revision, files) {
      const db = await connect(name);
      try {
        const tx = db.transaction(["workspace", "blobs", "sizes"], "readwrite");
        try {
          const ws = tx.objectStore("workspace"),
            sizes = tx.objectStore("sizes"),
            blobs = tx.objectStore("blobs");
          const prev = await ws.get("local");
          if ((prev?.revision ?? 0) !== revision)
            throw Error(
              "Dữ liệu đã thay đổi ở tab khác. Hãy xuất bản của bạn trước khi tải lại.",
            );
          if (
            files.length ||
            (data.docs.length &&
              JSON.stringify(data.docs) !== JSON.stringify(prev?.data.docs))
          ) {
            const existing: Stored[] = await sizes.getAll();
            const map = new Map(existing.map((x) => [x.hash, x]));
            const added = files.filter((f) => !map.has(f.hash));
            for (const f of added) map.set(f.hash, f);
            if ([...map.values()].reduce((n, f) => n + f.size, 0) > bucketLimit)
              throw Error(
                "Vượt hạn mức 256 MiB. Hãy dọn tệp không dùng hoặc dùng liên kết.",
              );
            for (const d of data.docs) {
              if (
                d.hash &&
                (map.get(d.hash)?.size !== d.size ||
                  map.get(d.hash)?.type !== d.type)
              )
                throw Error(
                  "Thiếu tệp hoặc tệp sai kích thước. Chọn bản sao đầy đủ.",
                );
            }
            for (const { blob, ...info } of added) {
              await blobs.put(blob, info.hash);
              await sizes.put(info, info.hash);
            }
          }
          await ws.put({ revision: revision + 1, data }, "local");
          await tx.done;
          return revision + 1;
        } catch (err) {
          try {
            tx.abort();
          } catch {
            /* already aborted */
          }
          await tx.done.catch(() => {});
          throw err;
        }
      } finally {
        db.close();
      }
    },
  };
}
export let local =
  import.meta.env?.MODE === "desktop" ? desktopStore : localProvider();
export function offlineOwnerName(id: string) {
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id))
    throw Error("Mã tài khoản không hợp lệ.");
  return legacyName + ":user:" + id.toLowerCase();
}
export function selectOfflineOwner(uuid: string | null) {
  scope = null;
  if (uuid !== null) {
    scope = offlineOwnerName(uuid);
    local = localProvider(scope);
  }
}
export const allowed =
  ".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,.webp,.mp3,.wav,.m4a,.mp4";
export async function prepare(blob: Blob, name: string): Promise<Payload> {
  if (!blob.size || blob.size > fileLimit)
    throw Error("Tệp phải có dữ liệu và không quá 64 MiB.");
  const { type, mime, ext } = fileFormat(name);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const prefix = (...values: number[]) =>
    values.every((b, i) => bytes[i] === b);
  const sig = String.fromCharCode(...bytes.slice(0, 12));
  const valid: Record<string, boolean> = {
    pdf: sig.startsWith("%PDF-"),
    png: prefix(137, 80, 78, 71, 13, 10, 26, 10),
    jpg: prefix(255, 216, 255),
    jpeg: prefix(255, 216, 255),
    webp: sig.startsWith("RIFF") && sig.endsWith("WEBP"),
    mp3:
      sig.startsWith("ID3") || (bytes[0] === 255 && (bytes[1] & 224) === 224),
    wav: sig.startsWith("RIFF") && sig.endsWith("WAVE"),
    mp4: sig.slice(4, 8) === "ftyp",
    m4a: sig.slice(4, 8) === "ftyp",
    doc: prefix(208, 207, 17, 224, 161, 177, 26, 225),
    ppt: prefix(208, 207, 17, 224, 161, 177, 26, 225),
    docx: prefix(80, 75, 3, 4),
    pptx: prefix(80, 75, 3, 4),
  };
  if (
    type === "Văn bản"
      ? bytes.includes(0) && !prefix(255, 254) && !prefix(254, 255)
      : !valid[ext]
  )
    throw Error("Đầu tệp không khớp định dạng. Hãy kiểm tra lại bản gốc.");
  const hash = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
  return { hash, type, size: blob.size, blob: blob.slice(0, blob.size, mime) };
}
export function saveFile(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
// Four-byte manifest length, UTF-8 JSON, then unique blobs in first reference order.
function unique(data: Library) {
  return [
    ...new Map(
      data.docs.filter((d) => d.hash).map((d) => [d.hash, d]),
    ).values(),
  ];
}
export async function pack(
  data: Library,
  store: Pick<StorageProvider, "read"> = local,
) {
  const json = new Blob([JSON.stringify(parseLibrary(data))]);
  const head = new DataView(new ArrayBuffer(4));
  head.setUint32(0, json.size);
  const parts: BlobPart[] = [head, json];
  for (const d of unique(data)) {
    const blob = await store.read(d.hash);
    const verified = await prepare(blob, d.name);
    if (verified.hash !== d.hash || blob.size !== d.size)
      throw Error("Tệp bị lỗi kiểm tra toàn vẹn.");
    parts.push(blob);
  }
  return new Blob(parts, { type: "application/octet-stream" });
}
export async function unpack(file: Blob) {
  if (
    import.meta.env?.MODE !== "desktop" &&
    file.size > bucketLimit + maxBytes + 4
  )
    throw Error("Bản sao quá lớn.");
  const length = new DataView(await file.slice(0, 4).arrayBuffer()).getUint32(
    0,
  );
  if (length > maxBytes) throw Error("Danh mục vượt 5 MiB.");
  let offset = 4 + length;
  const data = parseLibrary(JSON.parse(await file.slice(4, offset).text()));
  const files: Payload[] = [];
  for (const d of unique(data)) {
    const f = await prepare(file.slice(offset, offset + d.size), d.name);
    if (f.hash !== d.hash || f.type !== d.type || f.size !== d.size)
      throw Error("Tệp trong bản sao bị thay đổi.");
    files.push(f);
    offset += d.size;
  }
  if (offset !== file.size) throw Error("Độ dài bản sao không đúng.");
  return { data, files };
}
export const formatBytes = (n: number) =>
  n >= MiB
    ? (n / MiB).toFixed(2) + " MiB"
    : n >= 1024
      ? (n / 1024).toFixed(1) + " KiB"
      : n + " B";
