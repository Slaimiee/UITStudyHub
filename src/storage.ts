import { connect, localProvider, type Payload } from "./files";
import {
  blank as empty,
  parseLibrary as validate,
  type Library as Snapshot,
} from "./study";
export type State = { revision: number; data: Snapshot };
export interface Repository {
  load(): Promise<State>;
  save(data: Snapshot, revision: number, files?: Payload[]): Promise<State>;
}

export function createRepository(name = "uitstudyhub"): Repository {
  const storage = localProvider(name);
  return {
    async load() {
      const db = await connect(name);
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
    async save(data, revision, files = []) {
      const checked = validate(data);
      return {
        revision: await storage.write(checked, revision, files),
        data: checked,
      };
    },
  };
}
