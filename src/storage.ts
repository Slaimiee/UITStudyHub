import { openDB } from "idb";

export type Note = { id: string; course: string; title: string; body: string };
export type Snapshot = { version: 2; notes: Note[]; current: string | null };
export type State = { revision: number; data: Snapshot };
export interface Repository {
  load(): Promise<State>;
  save(data: Snapshot, revision: number): Promise<State>;
}
export const empty: Snapshot = { version: 2, notes: [], current: null };
export const maxBytes = 5 * 1024 * 1024;
export function validate(value: unknown): Snapshot {
  const invalid = new Error(
    "Bản sao không hợp lệ hoặc phiên bản chưa được hỗ trợ.",
  );
  if (
    !value ||
    typeof value !== "object" ||
    !("version" in value) ||
    (value.version !== 1 && value.version !== 2) ||
    !("notes" in value) ||
    !Array.isArray(value.notes)
  )
    throw invalid;
  const ids = new Set<string>();
  const notes = value.notes.map((row) => {
    if (!row || typeof row !== "object") throw invalid;
    const { id, course, title, body } = row;
    if (
      [id, course, title].some(
        (v) => typeof v !== "string" || !v.trim() || v.length > 180,
      ) ||
      typeof body !== "string" ||
      ids.has(id)
    )
      throw invalid;
    ids.add(id);
    return { id, course, title, body };
  });
  // Version 1 saved the list only. Version 2 remembers the active note.
  const current =
    value.version === 1
      ? (notes[0]?.id ?? null)
      : "current" in value
        ? value.current
        : undefined;
  if (current !== null && (typeof current !== "string" || !ids.has(current)))
    throw invalid;
  const result: Snapshot = { version: 2, notes, current };
  if (new Blob([JSON.stringify(result)]).size > maxBytes)
    throw new Error("Kho ghi chú vượt giới hạn 5 MB của bản thử.");
  return result;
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
