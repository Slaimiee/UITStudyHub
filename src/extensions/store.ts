import {
  compilePackage,
  copyData,
  limits,
  newer,
  type ExtensionPackage,
  type ExtensionRenderer,
  type Permission,
} from "./sdk";
import { z } from "zod";
export type Origin = "catalog" | "file" | "editor";
export type Release = {
  pkg: ExtensionPackage;
  source: Origin;
  digest: string;
  value: unknown;
};
export type Entry = Release & {
  enabled: boolean;
  fault: boolean;
  previous?: Release;
};
export type Catalog = { version: 1; safe: boolean; entries: Entry[] };
type StorageAdapter = Pick<Storage, "getItem" | "setItem">;
const fresh = (): Catalog => ({ version: 1, safe: false, entries: [] });
const releaseSchema = z.strictObject({
  pkg: z.unknown(),
  source: z.enum(["catalog", "file", "editor"]),
  digest: z.string().regex(/^[0-9a-f]{64}$/),
  value: z.unknown(),
});
const catalogSchema = z.strictObject({
  version: z.literal(1),
  safe: z.boolean(),
  entries: z
    .array(
      releaseSchema.extend({
        enabled: z.boolean(),
        fault: z.boolean(),
        previous: releaseSchema.optional(),
      }),
    )
    .max(32),
});
function validRelease(
  input: z.infer<typeof releaseSchema>,
  renderers: Record<string, ExtensionRenderer>,
): Release {
  return {
    ...input,
    pkg: compilePackage(input.pkg, renderers),
    value: copyData(input.value),
  };
}
const bytes = (s: string) => new TextEncoder().encode(s).byteLength;
export function decodeCatalog(
  raw: string,
  renderers: Record<string, ExtensionRenderer> = {},
): Catalog {
  if (bytes(raw) > limits.catalog)
    throw Error("Kho tiện ích vượt giới hạn 2 MiB.");
  const parsed = catalogSchema.parse(JSON.parse(raw));
  const ids = new Set<string>();
  const entries = parsed.entries.map((row) => {
    const current = validRelease(row, renderers);
    const previous = row.previous && validRelease(row.previous, renderers);
    const id = current.pkg.manifest.id;
    if (ids.has(id) || (previous && previous.pkg.manifest.id !== id))
      throw Error("Xung đột phiên bản tiện ích.");
    ids.add(id);
    return {
      ...current,
      enabled: row.enabled && !row.fault,
      fault: row.fault,
      previous,
    };
  });
  return { ...parsed, entries };
}
export type Change =
  | {
      action: "install";
      pkg: ExtensionPackage;
      source: Origin;
      digest: string;
      approved: Permission[];
    }
  | { action: "safe"; safe: boolean }
  | { action: "save"; id: string; value: unknown; digest: string }
  | { action: "toggle"; id: string; enabled: boolean }
  | { action: "fault"; id: string; digest: string }
  | { action: "rollback"; id: string; approved: Permission[] }
  | { action: "remove"; id: string };

function authorize(pkg: ExtensionPackage, approved: Permission[]) {
  if (pkg.manifest.permissions.some((p) => !approved.includes(p)))
    throw Error("Hãy duyệt đủ quyền trước khi cài đặt.");
}
function snapshot(entry: Entry): Release {
  return {
    pkg: entry.pkg,
    value: entry.value,
    digest: entry.digest,
    source: entry.source,
  };
}
export function changeCatalog(
  state: Catalog,
  change: Change,
  renderers: Record<string, ExtensionRenderer> = {},
): Catalog {
  if (change.action === "safe") return { ...state, safe: change.safe };
  if (change.action === "install") {
    const pkg = compilePackage(change.pkg, renderers);
    const old = state.entries.find(
      (e) => e.pkg.manifest.id === pkg.manifest.id,
    );
    if (old && !newer(pkg.manifest.version, old.pkg.manifest.version))
      throw Error("Chỉ nhận bản cập nhật có phiên bản mới hơn.");
    if (!old && state.entries.length >= 32)
      throw Error("Đã có 32 tiện ích. Hãy gỡ bớt trước khi cài.");
    authorize(pkg, change.approved);
    const sameSource =
      old &&
      old.pkg.manifest.author === pkg.manifest.author &&
      old.source === change.source &&
      old.pkg.view.type === pkg.view.type;
    const next: Entry = {
      pkg,
      enabled: !state.safe,
      fault: false,
      digest: change.digest,
      source: change.source,
      value:
        sameSource && pkg.manifest.permissions.includes("storage")
          ? old.value
          : null,
      previous: old && snapshot(old),
    };
    return {
      ...state,
      entries: old
        ? state.entries.map((e) => (e === old ? next : e))
        : [...state.entries, next],
    };
  }
  const old = state.entries.find((e) => e.pkg.manifest.id === change.id);
  if (!old) throw Error("Tiện ích không còn trong kho.");
  if (change.action === "remove")
    return { ...state, entries: state.entries.filter((e) => e !== old) };
  let next: Entry;
  if (change.action === "rollback") {
    if (!old.previous) throw Error("Không có phiên bản trước để khôi phục.");
    authorize(old.previous.pkg, change.approved);
    next = {
      ...old.previous,
      enabled: false,
      fault: false,
      previous: snapshot(old),
    };
  } else if (change.action === "toggle") {
    if (change.enabled && state.safe)
      throw Error("Hãy thoát chế độ an toàn để bật tiện ích.");
    next = { ...old, enabled: change.enabled, fault: false };
  } else {
    if (old.digest !== change.digest)
      throw Error("Phiên bản đã thay đổi. Mở lại tiện ích.");
    if (change.action === "fault") {
      if (old.fault) return state;
      next = { ...old, enabled: false, fault: true };
      state = { ...state, safe: true };
    } else {
      if (
        state.safe ||
        !old.enabled ||
        !old.pkg.manifest.permissions.includes("storage")
      )
        throw Error("Tiện ích chưa được phép lưu trong kho này.");
      next = { ...old, value: copyData(change.value) };
    }
  }
  return {
    ...state,
    entries: state.entries.map((e) => (e === old ? next : e)),
  };
}

export function createStore(
  scope: string,
  renderers: Record<string, ExtensionRenderer> = {},
  storage?: StorageAdapter,
) {
  const key = "uit.extensions.v1." + encodeURIComponent(scope);
  let raw: string | null = null;
  let current = fresh();
  let damaged = false;
  let message = "";
  const db = () => storage ?? window.localStorage;
  function read() {
    try {
      if (!scope.trim()) throw Error();
      raw = db().getItem(key);
      current = raw === null ? fresh() : decodeCatalog(raw, renderers);
      damaged = false;
      message = "";
    } catch {
      current = { ...fresh(), safe: true };
      damaged = true;
      message =
        "Không mở được dữ liệu tiện ích. Kho học tập vẫn dùng được. Hãy lưu bản gốc trước khi đặt lại.";
    }
  }
  read();
  function commit(change: Change) {
    if (damaged) throw Error(message);
    const next = changeCatalog(current, change, renderers);
    const text = JSON.stringify(next);
    if (bytes(text) > limits.catalog)
      throw Error("Dữ liệu tiện ích vượt 2 MiB. Hãy gỡ bớt tiện ích.");
    decodeCatalog(text, renderers);
    try {
      if (db().getItem(key) !== raw) throw Error("stale");
      db().setItem(key, text);
    } catch (error) {
      if (change.action === "fault") current = next;
      if (error instanceof Error && error.message === "stale")
        throw Error(
          "Kho đã đổi ở cửa sổ khác. Tải lại danh sách trước khi tiếp tục.",
        );
      throw Error("Không đủ chỗ hoặc bộ nhớ bị chặn. Thay đổi chưa được lưu.");
    }
    current = next;
    raw = text;
  }
  return {
    key,
    read,
    commit,
    get state() {
      return current;
    },
    get damaged() {
      return damaged;
    },
    get message() {
      return message;
    },
    get backup() {
      return raw;
    },
    reset() {
      if (
        !scope.trim() ||
        !damaged ||
        raw === null ||
        db().getItem(key) !== raw
      )
        throw Error("Không thể đặt lại. Hãy mở lại kho.");
      db().setItem(key, JSON.stringify({ ...fresh(), safe: true }));
      read();
    },
  };
}
