import { openDB } from "idb";
import {
  blank as empty,
  parseLibrary as validate,
  type Library as Snapshot,
} from "./study";
export type State = { revision: number; data: Snapshot };
export interface Repository {
  load(): Promise<State>;
  save(data: Snapshot, revision: number): Promise<State>;
}

export function createRepository(name = "uitstudyhub"): Repository {
  const connect = () =>
    openDB(name, 1, {
      upgrade(db) {
        db.createObjectStore("workspace");
      },
    });
  return {
    async load() {
      const db = await connect();
      try {
        const row = await db.get("workspace", "local");
        if (row === undefined) return { revision: 0, data: empty };
        if (!Number.isSafeInteger(row.revision) || row.revision < 1)
          throw new Error("Không đọc được phiên bản kho.");
        return { revision: row.revision, data: validate(row.data) };
      } finally {
        db.close();
      }
    },
    async save(data, revision) {
      const next = { revision: revision + 1, data: validate(data) };
      const db = await connect();
      try {
        const tx = db.transaction("workspace", "readwrite");
        const previous = await tx.store.get("local");
        if ((previous?.revision ?? 0) !== revision) {
          throw new Error(
            "Dữ liệu đã thay đổi ở tab khác. Hãy xuất bản của bạn trước khi tải lại.",
          );
        }
        try {
          await tx.store.put(next, "local");
          await tx.done;
        } catch (error) {
          await tx.done.catch(() => {});
          throw error;
        }
        return next;
      } finally {
        db.close();
      }
    },
  };
}
