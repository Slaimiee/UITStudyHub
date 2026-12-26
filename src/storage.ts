import { openDB } from "idb";
import { desktopStore, loadDesktop } from "./desktopStore";
import {
  checkOfflineScope,
  connect,
  legacyName,
  localProvider,
  offlineName,
  offlineOwnerName,
  pack,
  type Payload,
} from "./files";
export { selectOfflineOwner } from "./files";
import {
  blank as empty,
  parseLibrary as validate,
  type Library as Snapshot,
} from "./study";
export type State = { revision: number; data: Snapshot };
export interface Repository {
  load(): Promise<State>;
  save(
    data: Snapshot,
    revision: number,
    files?: Payload[],
    audit?: string,
  ): Promise<State>;
}

export function createRepository(name = offlineName()): Repository {
  const desktop = import.meta.env?.MODE === "desktop" && name === legacyName;
  const storage = desktop ? desktopStore : localProvider(name);
  return {
    async load() {
      if (desktop) return loadDesktop();
      const db = await connect(name);
      try {
        const row = await db.get("workspace", "local");
        checkOfflineScope(name);
        if (row === undefined) return { revision: 0, data: empty };
        if (!Number.isSafeInteger(row.revision) || row.revision < 1)
          throw new Error("Không đọc được phiên bản kho.");
        return { revision: row.revision, data: validate(row.data) };
      } finally {
        db.close();
      }
    },
    async save(data, revision, files = [], audit) {
      const checked = validate(data);
      return {
        revision: await storage.write(checked, revision, files, audit),
        data: checked,
      };
    },
  };
}

// Read without upgrading the original workspace, even for old v1 stores.
export async function readLegacyBackup(): Promise<Blob | null> {
  const name = offlineName();
  if (name === legacyName) throw Error("Hãy đăng nhập trước khi sao lưu.");
  return backupIndexedDb(name);
}

export async function legacyDesktopPack(): Promise<Blob> {
  if (import.meta.env?.MODE !== "desktop" || offlineName() !== legacyName)
    throw Error("Chỉ chuyển được kho cũ trong ứng dụng trên máy.");
  const backup = await backupIndexedDb(legacyName);
  if (!backup) throw Error("Không tìm thấy kho cũ trên máy này.");
  return backup;
}

async function backupIndexedDb(name: string): Promise<Blob | null> {
  let missing = false;
  const db = await openDB(legacyName, undefined, {
    upgrade(_db, oldVersion, _newVersion, tx) {
      if (!oldVersion) {
        missing = true;
        tx.abort();
      }
    },
  }).catch((err) => {
    if (!missing) throw err;
    return null;
  });
  if (!db) return null;
  try {
    const row = await db.get("workspace", "local");
    if (row === undefined) return null;
    const backup = await pack(validate(row.data), {
      async read(hash) {
        checkOfflineScope(name);
        const file = await db.get("blobs", hash);
        if (!file) throw Error("Bản cũ thiếu tệp gốc.");
        return file;
      },
    });
    const latest = await db.get("workspace", "local");
    checkOfflineScope(name);
    if (latest?.revision !== row.revision)
      throw Error("Kho cũ vừa thay đổi. Vui lòng sao lưu lại.");
    return backup;
  } finally {
    db.close();
  }
}

// Keep a revision tombstone so a tab holding the previous snapshot cannot
// recreate a purged library with a stale write.
export async function purgeOfflineCopy(
  uuid: string,
  expectedRevision: number,
  verified?: { files: Payload[]; check: () => void },
) {
  const name = offlineOwnerName(uuid);
  if (
    offlineName() !== name ||
    !Number.isSafeInteger(expectedRevision + 1) ||
    expectedRevision < 1
  )
    throw Error("Không xác nhận được bản cần dọn.");
  const db = await connect(name);
  try {
    const tx = db.transaction(["workspace", "blobs", "sizes"], "readwrite");
    const workspace = tx.objectStore("workspace");
    const row = await workspace.get("local");
    checkOfflineScope(name);
    if (row?.revision !== expectedRevision)
      throw Error("Kho đã thay đổi. Hãy kiểm tra lại bản sao.");
    if (verified) {
      // Every local upload bumps revision, but orphan removal need not.
      // Check both stores inside the final write transaction.
      const [keys, sizes, workspaceKeys] = await Promise.all([
        tx.objectStore("blobs").getAllKeys(),
        tx.objectStore("sizes").getAll(),
        workspace.getAllKeys(),
      ]);
      const expected = new Map(verified.files.map((file) => [file.hash, file]));
      if (
        workspaceKeys.length !== 1 ||
        keys.length !== expected.size ||
        sizes.length !== expected.size ||
        keys.some((key, i) => {
          const file = expected.get(String(key));
          const info = sizes[i];
          return (
            !file ||
            info.hash !== key ||
            info.type !== file.type ||
            info.size !== file.size
          );
        })
      )
        throw Error("Kho có tệp chưa đồng bộ hoặc dữ liệu khác. Chưa dọn.");
      checkOfflineScope(name);
      verified.check();
    }
    await Promise.all([
      tx.objectStore("blobs").clear(),
      tx.objectStore("sizes").clear(),
      workspace.put({ revision: expectedRevision + 1, data: empty }, "local"),
      tx.done,
    ]);
  } finally {
    db.close();
  }
}
