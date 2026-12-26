import { actionsSchema, planChanges } from "./agentChanges";
import type { Library } from "./study";
import { local } from "./files";
export type Grant = {
  id: string;
  course: string;
  chapters: string[];
  permissions: string[];
  auto: boolean;
  name: string;
};
export type Plan = Awaited<ReturnType<typeof planChanges>>;
export type Request = {
  id: string;
  request: string;
  path: string;
  body: { name: string; arguments: Record<string, unknown> };
};
export type Pending = { base: Library; plan: Plan; id: string; grant: Grant };
const obj = (
  properties: Record<string, unknown> = {},
  required: string[] = [],
) => ({ type: "object", properties, required, additionalProperties: false });
export function tools(g: Grant) {
  const tools = [
    {
      name: "outline",
      description: "Môn và chương được cấp quyền",
      inputSchema: obj(),
    },
  ];
  if (g.permissions.includes("read")) {
    tools.push({
      name: "contents",
      description: "Đọc bài, thẻ và danh mục tài liệu trong phạm vi đã cấp",
      inputSchema: obj(),
    });
    tools.push({
      name: "read_file",
      description: "Đọc tối đa 192 KiB tệp theo mã tài liệu. Kết quả base64.",
      inputSchema: obj(
        { id: { type: "string" }, offset: { type: "integer", minimum: 0 } },
        ["id"],
      ),
    });
  }
  if (g.permissions.some((p) => p !== "read"))
    tools.push({
      name: "submit",
      description:
        "Gửi một đợt thay đổi. Dùng ref $alias cho đối tượng mới. Khi pending, chờ người học duyệt.",
      inputSchema: obj({ actions: actionsSchema }, ["actions"]),
    });
  return { tools };
}
export async function handle(data: Library, g: Grant, r: Request) {
  if (r.id !== g.id) throw Error("Phiên đã bị thu hồi.");
  const course = data.courses.find((c) => c.id === g.course && !c.archived);
  if (!course) throw Error("Không còn môn.");
  const chapters = course.chapters.filter(
    (c) => !g.chapters.length || g.chapters.includes(c.id),
  );
  if (!chapters.length) throw Error("Không còn chương.");
  const scope = new Set(chapters.map((c) => c.id));
  const notes = data.notes.filter((n) => scope.has(n.chapter));
  const docs = data.docs.filter(
    (d) =>
      d.course === course.id &&
      (!g.chapters.length || notes.some((n) => n.id === d.lesson)),
  );
  if (r.path === "/tools") return { response: tools(g) };
  const { name, arguments: args } = r.body;
  if (r.path !== "/call" || !tools(g).tools.some((t) => t.name === name))
    throw Error("Thiếu quyền.");
  if (name === "outline")
    return {
      response: {
        code: course.code,
        name: course.name,
        chapters,
        permissions: g.permissions,
        mode: g.auto ? "auto" : "assist",
      },
    };
  if (name === "contents")
    return {
      response: {
        notes,
        docs: docs.map(({ id, name, lesson, title, url, size }) => ({
          id,
          name,
          lesson,
          title,
          url,
          size,
        })),
        questions: data.questions.filter(
          (q) =>
            q.course === course.id &&
            (!g.chapters.length ||
              (q.chapters.length > 0 &&
                q.chapters.every((c) => scope.has(c)) &&
                (!q.source || docs.some((d) => d.id === q.source)))),
        ),
      },
    };
  if (name === "read_file") {
    const d = docs.find((x) => x.id === args.id && x.hash);
    const offset = Number(args.offset ?? 0);
    if (!d || !Number.isSafeInteger(offset) || offset < 0 || offset >= d.size)
      throw Error("Tệp ngoài phạm vi.");
    const b = new Uint8Array(
      await (
        await local.read(d.hash, offset, Math.min(offset + 196608, d.size))
      ).arrayBuffer(),
    );
    let raw = "";
    for (let i = 0; i < b.length; i += 8192)
      raw += String.fromCharCode(...b.subarray(i, i + 8192));
    return { response: { size: d.size, offset, base64: btoa(raw) } };
  }
  const plan = await planChanges(data, g.course, g.chapters, args.actions);
  if (plan.permissions.some((p) => !g.permissions.includes(p)))
    throw Error("Thiếu quyền.");
  return { plan };
}
