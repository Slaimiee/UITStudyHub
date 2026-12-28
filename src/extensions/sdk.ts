import { z } from "zod";
import type { ComponentType } from "react";

export const permissionNames = {
  storage: "Lưu dữ liệu riêng trên máy",
  courses: "Xem mã và tên môn học",
  documents: "Xem danh mục tài liệu và cho bạn mở tệp",
  sidebar: "Hiển thị ở thanh bên",
  dashboard: "Hiển thị trên trang Hôm nay",
};
export type Permission = keyof typeof permissionNames;
export type ExtensionPackage = {
  manifest: {
    sdk: 1;
    id: string;
    version: string;
    name: string;
    author: string;
    description: string;
    permissions: Permission[];
  };
  view: { type: string; config: Record<string, unknown> };
  theme?: {
    accent?: "blue" | "green" | "rust";
    density?: "normal" | "compact";
  };
  settings?: Record<string, unknown>;
  assets?: Record<string, string>;
};
export type ExtensionProps = {
  config: Record<string, unknown>;
  settings: Record<string, unknown>;
  assets: Record<string, string>;
  courses: { id: string; code: string; name: string }[];
  documents: { id: string; name: string; course: string; type: string }[];
  openDocument?: (id: string) => void;
  compact: boolean;
  value: unknown;
  onChange: (value: unknown) => void;
};
export type ExtensionRenderer = ComponentType<ExtensionProps> & {
  validateConfig?: (config: Record<string, unknown>) => boolean;
};
export const limits = {
  package: 128 * 1024,
  state: 256 * 1024,
  catalog: 2 * 1024 * 1024,
};
const byteLength = (s: string) => new TextEncoder().encode(s).byteLength;
const forbidden = new Set(["__proto__", "prototype", "constructor"]);
const id = z
  .string()
  .regex(/^[a-z][a-z0-9-]{0,59}$/)
  .refine((x) => !forbidden.has(x));
const printable = z
  .string()
  .trim()
  .min(1)
  .regex(/^[^\p{Cc}\u202A-\u202E\u2066-\u2069]+$/u);
const label = printable.max(100);
const metadata = z.strictObject({
  sdk: z.literal(1),
  id,
  version: z
    .string()
    .regex(/^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/),
  name: label,
  description: printable.max(400),
  author: label,
  permissions: z
    .array(z.enum(permissionNamesKeys()))
    .max(5)
    .refine((p) => p.length === new Set(p).size),
});
function permissionNamesKeys() {
  return Object.keys(permissionNames) as [Permission, ...Permission[]];
}
const bag = z.record(z.string(), z.unknown());
const pkgSchema = z.strictObject({
  manifest: metadata,
  view: z.strictObject({ type: id, config: bag }),
  settings: bag.optional(),
  theme: z
    .strictObject({
      accent: z.enum(["blue", "green", "rust"]).optional(),
      density: z.enum(["normal", "compact"]).optional(),
    })
    .optional(),
  assets: z.record(id, z.string().max(4000)).optional(),
});

function safeTree(v: unknown, depth: number, source: boolean) {
  if (depth > 16) throw Error("Cấu trúc dữ liệu quá sâu.");
  if (
    v === null ||
    typeof v === "boolean" ||
    (typeof v === "number" && Number.isFinite(v))
  )
    return;
  if (typeof v === "string" && (!source || v.length <= 4000)) return;
  if (typeof v !== "object")
    throw Error(
      "Chỉ hỗ trợ dữ liệu JSON hữu hạn. Mỗi đoạn văn trong gói tối đa 4.000 ký tự.",
    );
  if (Array.isArray(v)) {
    if (source && v.length > 100)
      throw Error("Mỗi danh sách trong gói có tối đa 100 mục.");
    for (const child of v) safeTree(child, depth + 1, source);
    return;
  }
  if (
    Object.getPrototypeOf(v) !== Object.prototype &&
    Object.getPrototypeOf(v) !== null
  )
    throw Error("Dữ liệu không thuộc định dạng JSON.");
  for (const [k, child] of Object.entries(v)) {
    if (!k || k.length > 100 || forbidden.has(k))
      throw Error("Tên trường không an toàn.");
    safeTree(child, depth + 1, source);
  }
}
export function copyData(value: unknown, source = false) {
  const max = source ? limits.package : limits.state;
  safeTree(value, 0, source);
  const text = JSON.stringify(value);
  if (byteLength(text) > max)
    throw Error(
      source ? "Gói vượt quá 128 KiB." : "Dữ liệu tiện ích vượt quá 256 KiB.",
    );
  return JSON.parse(text) as unknown;
}

const fields = { id, label };
const units = z.number().finite().min(-1e9).max(1e9);
const control = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("text"),
    text: z.string().min(1).max(4000),
  }),
  z.strictObject({ kind: z.literal("asset"), key: id }),
  z.strictObject({ kind: z.literal("note"), ...fields }),
  z.strictObject({ kind: z.literal("date"), ...fields }),
  z.strictObject({ kind: z.literal("check"), ...fields }),
  z.strictObject({
    kind: z.literal("number"),
    ...fields,
    min: units.optional(),
    max: units.optional(),
    step: z.number().positive().max(1e9).optional(),
  }),
  z.strictObject({
    kind: z.literal("select"),
    ...fields,
    choices: z.array(label).min(1).max(30),
  }),
  z.strictObject({ kind: z.literal("course"), ...fields }),
  z.strictObject({
    kind: z.literal("total"),
    label,
    op: z.enum(["sum", "average", "progress"]),
    fields: z.array(id).min(1).max(30),
  }),
]);
export const formSchema = z.strictObject({
  controls: z.array(control).min(1).max(60),
});
export type Form = z.infer<typeof formSchema>;
function compileForm(pkg: ExtensionPackage) {
  const parsed = formSchema.safeParse(pkg.view.config);
  if (!parsed.success)
    throw Error(
      "Kiểm tra khai báo các trường giao diện trong view.config.controls.",
    );
  const controls = parsed.data.controls;
  const inputs = new Map<string, string>();
  for (const c of controls) {
    if (c.kind === "asset" && !Object.hasOwn(pkg.assets ?? {}, c.key))
      throw Error("Không tìm thấy tài nguyên văn bản.");
    if (c.kind === "course" && !pkg.manifest.permissions.includes("courses"))
      throw Error("Trường chọn môn cần quyền xem môn học.");
    if (c.kind === "number" && (c.min ?? -1e9) > (c.max ?? 1e9))
      throw Error("Giới hạn số không hợp lệ.");
    if ("id" in c) {
      if (inputs.has(c.id)) throw Error("Các trường nhập không được trùng mã.");
      inputs.set(c.id, c.kind);
    }
  }
  for (const c of controls)
    if (c.kind === "total") {
      const kind = c.op === "progress" ? "check" : "number";
      if (
        new Set(c.fields).size !== c.fields.length ||
        c.fields.some((k) => inputs.get(k) !== kind)
      )
        throw Error("Công thức tham chiếu trường sai hoặc trùng.");
    }
  return parsed.data;
}
export function compilePackage(
  input: unknown,
  renderers: Record<string, ExtensionRenderer> = {},
): ExtensionPackage {
  const result = pkgSchema.safeParse(copyData(input, true));
  if (!result.success) {
    const path = result.error.issues[0].path.join(".");
    throw Error(
      "Gói không đúng định dạng SDK 1" + (path ? " tại " + path : "") + ".",
    );
  }
  const pkg = result.data;
  if (pkg.view.type === "form") pkg.view.config = compileForm(pkg);
  else if (!Object.hasOwn(renderers, pkg.view.type))
    throw Error("Ứng dụng chưa hỗ trợ giao diện " + pkg.view.type + ".");
  else if (renderers[pkg.view.type].validateConfig?.(pkg.view.config) === false)
    throw Error("Cấu hình chưa phù hợp với giao diện " + pkg.view.type + ".");
  return pkg;
}
export function newer(a: string, b: string) {
  const parts = b.split(".").map(Number);
  for (const [i, n] of a.split(".").map(Number).entries())
    if (n !== parts[i]) return n > parts[i];
  return false;
}
export async function packageDigest(pkg: ExtensionPackage) {
  const text = JSON.stringify(pkg, (_key, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, v[k]]),
        )
      : v,
  );
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

export function decodeJSON(text: string): unknown {
  if (byteLength(text) > limits.package) throw Error("Tệp vượt quá 128 KiB.");
  try {
    return JSON.parse(text);
  } catch {
    throw Error("Không đọc được JSON. Hãy dùng UTF-8 và kiểm tra dấu ngoặc.");
  }
}

export function sharePackage(pkg: ExtensionPackage) {
  const { id, version } = pkg.manifest;
  return { name: id + "-" + version + ".uitext", text: JSON.stringify(pkg) };
}

export async function readPackage(files: File[]) {
  if (
    !files.length ||
    files.length > 5 ||
    files.reduce((n, f) => n + f.size, 0) > limits.package
  )
    throw Error("Chọn một gói hoặc thư mục SDK tối đa 128 KiB.");
  const read = async (f: File) => decodeJSON(await f.text());
  if (
    files.length === 1 &&
    (/\.uitext$/i.test(files[0].name) || files[0].name === "extension.json")
  )
    return read(files[0]);
  const pkg: Record<string, unknown> = {};
  const dirs = new Set<string>();
  for (const file of files) {
    const relative = file.webkitRelativePath;
    if (relative) {
      const parts = relative.split("/");
      if (parts.length !== 2)
        throw Error("Chỉ chọn một thư mục tiện ích không có thư mục con.");
      dirs.add(parts[0]);
    }
    const key = /^(manifest|view|theme|settings|assets)\.json$/.exec(
      file.name,
    )?.[1];
    if (!key || Object.hasOwn(pkg, key) || dirs.size > 1)
      throw Error(
        "Thư mục cần có manifest.json và view.json, chỉ nhận thêm theme.json, assets.json và settings.json.",
      );
    pkg[key] = await read(file);
  }
  return pkg;
}
export const starter: ExtensionPackage = {
  manifest: {
    id: "study-targets",
    name: "Mục tiêu buổi học",
    sdk: 1,
    version: "1.0.0",
    description: "Theo dõi ba bước tự học, từ đọc lý thuyết đến tự kiểm tra.",
    author: "UITStudyHub",
    permissions: ["storage", "sidebar", "dashboard"],
  },
  theme: { accent: "green" },
  assets: { hint: "Hoàn tất từng bước theo thứ tự bạn muốn." },
  view: {
    type: "form",
    config: {
      controls: [
        { kind: "asset", key: "hint" },
        { kind: "note", id: "goal", label: "Chủ đề hôm nay" },
        { kind: "check", id: "theory", label: "Đọc lý thuyết" },
        { kind: "check", id: "practice", label: "Làm bài tập" },
        { kind: "check", id: "review", label: "Tự kiểm tra" },
        {
          kind: "total",
          label: "Tiến độ",
          op: "progress",
          fields: ["theory", "practice", "review"],
        },
      ],
    },
  },
};
