import { z } from "zod";
import { batchSchema, planChanges } from "./agentChanges";
import type { Library } from "./study";

const maxBytes = 2 * 1024 * 1024;
const envelope = z.strictObject({
  version: z.literal(1),
  courseCode: z.string().trim().min(1).max(180),
  sources: z
    .array(
      z.strictObject({
        name: z
          .string()
          .min(1)
          .max(180)
          .regex(/^[^\\/:*?"<>|\x00-\x1f]+$/),
        ref: z.string().regex(/^\$[a-zA-Z0-9_-]{1,60}$/),
      }),
    )
    .max(20)
    .optional(),
  actions: batchSchema,
});

// Keep this list explicit: a new MCP operation must be reviewed before offline use.
const additions = new Set([
  "chapter",
  "lesson",
  "card",
  "link",
  "question",
  "exam",
  "path",
]);
const codeKey = (value: string) => value.normalize().trim().toUpperCase();

export async function previewPackage(
  data: Library,
  file: File,
  selected: File[] = [],
) {
  if (!/\.uitagent$/i.test(file.name)) throw Error("Hãy chọn tệp .uitagent.");
  if (file.size > maxBytes) throw Error("Gói .uitagent vượt quá 2 MiB.");
  let value: unknown;
  try {
    const content = new TextDecoder("utf-8", { fatal: true }).decode(
      await file.arrayBuffer(),
    );
    value = JSON.parse(content);
  } catch {
    throw Error("Không đọc được gói. Hãy kiểm tra JSON và mã hóa UTF-8.");
  }
  const parsed = envelope.safeParse(value);
  if (!parsed.success)
    throw Error("Gói .uitagent không đúng cấu trúc phiên bản 1.");
  const { courseCode, actions } = parsed.data;
  if (actions.some((a) => !additions.has(a.op)))
    throw Error(
      "Gói chỉ được thêm nội dung mới, không được sửa, xóa hoặc nhúng tệp.",
    );

  const code = codeKey(courseCode);
  const matches = data.courses.filter(
    (c) => !c.archived && codeKey(c.code) === code,
  );
  if (matches.length === 0)
    throw Error("Không tìm thấy môn đang học có mã " + courseCode + ".");
  if (matches.length > 1)
    throw Error(
      "Nhiều môn đang học có cùng mã " +
        courseCode +
        ". Hãy phân biệt mã môn trước khi nhập.",
    );
  const course = matches[0].id;
  const sources = parsed.data.sources ?? [];
  const files = new Map(selected.map((f) => [f.name.normalize(), f]));
  if (
    files.size !== selected.length ||
    new Set(sources.map((s) => s.name.normalize())).size !== sources.length
  )
    throw Error("Trùng tên tệp nguồn.");
  const originals = sources.map(({ name, ref }) => {
    const file = files.get(name.normalize());
    if (!file) throw Error("Chọn lại gói cùng tệp nguồn " + name + ".");
    return { file, ref };
  });
  if (originals.length !== files.size)
    throw Error("Có tệp ngoài danh sách nguồn. Hãy bỏ chọn tệp thừa.");
  if (selected.reduce((n, f) => n + f.size, 0) > 64 * 1024 * 1024)
    throw Error("Tổng tệp nguồn mỗi đợt tối đa 64 MiB.");
  const plan = await planChanges(data, course, [], actions, originals);
  if (plan.sensitive || plan.files.length !== originals.length)
    throw Error("Gói có thao tác không được phép.");
  return { plan, course };
}
