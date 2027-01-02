import { z } from "zod";
import { parseLibrary, uid, type Library } from "./study";
import { prepare, type Payload } from "./files";
import { safeUrl, type Resource, type Question } from "./resources";

const name = z.string().trim().min(1).max(180);
const text = z.string().trim().min(1).max(10000);
const short = z.string().trim().min(1).max(400);
const ref = z
  .string()
  .regex(/^\$[a-zA-Z0-9_-]{1,60}$/)
  .optional();
const kind = z.enum(["chapter", "lesson", "card", "file", "question", "exam"]);
const page = z.int().positive().max(100000).optional();
const provenance = { source: name.optional(), page };
export const batchSchema = z
  .array(
    z.discriminatedUnion("op", [
      z.strictObject({ op: z.literal("chapter"), ref, name }),
      z.strictObject({
        op: z.literal("lesson"),
        ref,
        chapter: name,
        title: name,
        body: z.string().trim().min(1).max(100000),
        ...provenance,
      }),
      z.strictObject({
        op: z.literal("card"),
        ref,
        lesson: name,
        prompt: short,
        answer: text,
        ...provenance,
      }),
      z.strictObject({
        op: z.literal("file"),
        ref,
        name: name.regex(/^[^\\/:*?"<>|\x00-\x1f]+$/),
        base64: z.string().min(1).max(89478488),
        lesson: name.optional(),
        title: short.optional(),
      }),
      z.strictObject({
        op: z.literal("link"),
        ref,
        url: z.string().max(4096),
        lesson: name.optional(),
        title: short,
      }),
      z.strictObject({
        op: z.literal("question"),
        ref,
        chapter: name,
        source: name,
        page,
        prompt: short,
        answer: text,
        solution: text.optional(),
        choices: z
          .array(z.string().trim().min(1).max(1000))
          .min(2)
          .max(6)
          .optional(),
        correct: z.int().min(0).max(5).optional(),
      }),
      z.strictObject({
        op: z.literal("exam"),
        ref,
        title: short,
        source: name,
        questions: z.array(name).min(1).max(200),
      }),
      z.strictObject({
        op: z.literal("path"),
        ref,
        chapter: name,
        title: name,
        steps: z.array(name).min(1).max(200),
      }),
      z.strictObject({
        op: z.literal("edit"),
        kind,
        id: name,
        field: z.enum([
          "name",
          "title",
          "memo",
          "prompt",
          "answer",
          "body",
          "solution",
        ]),
        value: text,
      }),
      z.strictObject({ op: z.literal("delete"), kind, id: name }),
    ]),
  )
  .min(1)
  .max(200);
export const actionsSchema = z.toJSONSchema(batchSchema);
function requireScope<T>(value: T | undefined): T {
  if (!value) throw Error("Không tìm thấy nội dung trong phạm vi đã cấp.");
  return value;
}
function unique(values: string[], value: string) {
  const key = (s: string) =>
    s.normalize().trim().toLowerCase().replace(/\s+/g, " ");
  if (values.some((v) => key(v) === key(value)))
    throw Error("Nội dung đã tồn tại. Hãy kiểm tra lại trước khi gửi.");
}
function remove<T>(arr: T[], item: T) {
  arr.splice(arr.indexOf(item), 1);
}
function decode(base64: string) {
  if (base64.length % 4 !== 0 || /[^A-Za-z0-9+/=]/.test(base64))
    throw Error("Dữ liệu tệp không hợp lệ.");
  const raw = atob(base64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return new Blob([bytes]);
}

export async function planChanges(
  input: Library,
  course: string,
  chapters: string[],
  actions: unknown,
  originals: { file: File; ref: string }[] = [],
) {
  const batch = [
    ...originals.map(({ file, ref }) => ({
      op: "file" as const,
      ref,
      name: file.name,
      file,
      lesson: undefined,
      title: undefined,
    })),
    ...batchSchema.parse(actions),
  ];
  if (batch.length > 200) throw Error("Tối đa 200 thao tác kể cả tài liệu.");
  const data = structuredClone(input);
  const c = requireScope(
    data.courses.find((x) => x.id === course && !x.archived),
  );
  const allowed = (id: string) =>
    c.chapters.some((x) => x.id === id) &&
    (!chapters.length || chapters.includes(id));
  chapters.forEach((h) => requireScope(allowed(h)));
  const aliases = new Map<string, string>();
  const resolve = (v: string) =>
    v.startsWith("$") ? requireScope(aliases.get(v)) : v;
  const chapter = (v: string) =>
    requireScope(c.chapters.find((h) => h.id === resolve(v) && allowed(h.id)));
  const lesson = (v: string) =>
    requireScope(
      data.notes.find((n) => n.id === resolve(v) && allowed(n.chapter)),
    );
  const docAllowed = (d: Resource) =>
    d.course === course &&
    (!chapters.length ||
      data.notes.some((n) => n.id === d.lesson && allowed(n.chapter)));
  const doc = (v: string) =>
    requireScope(data.docs.find((d) => d.id === resolve(v) && docAllowed(d)));
  const questionAllowed = (q: Question) =>
    q.course === course &&
    (!chapters.length ||
      (q.chapters.length > 0 &&
        q.chapters.every(allowed) &&
        (!q.source ||
          data.docs.some((d) => d.id === q.source && docAllowed(d)))));
  const question = (v: string) =>
    requireScope(
      data.questions.find((q) => q.id === resolve(v) && questionAllowed(q)),
    );
  const sourceLine = (a: { source?: string; page?: number }) => {
    if (a.page && !a.source) throw Error("Cần nguồn cho số trang.");
    return (
      "\n\nAgent · Tham khảo" +
      (a.source
        ? " · " + doc(a.source).title + (a.page ? " · tr. " + a.page : "")
        : " · Chưa có nguồn")
    );
  };
  const summary: string[] = [],
    files: Payload[] = [];
  const linked = new Map<string, string[]>();
  const permissions = new Set<string>();
  let sensitive = false;
  for (const a of batch) {
    const id = uid();
    const type = a.op === "edit" || a.op === "delete" ? a.kind : a.op;
    permissions.add(
      type === "file" || type === "link"
        ? "materials"
        : type === "exam" || type === "question"
          ? "questions"
          : "lessons",
    );
    let label: string;
    switch (a.op) {
      case "chapter": {
        if (chapters.length) throw Error("Chỉ quyền toàn môn được tạo chương.");
        unique(
          c.chapters.map((h) => h.name),
          a.name,
        );
        c.chapters.push({ id, name: a.name });
        label = "Thêm chương · " + a.name;
        break;
      }
      case "lesson":
      case "path": {
        const ch = chapter(a.chapter);
        unique(
          data.notes.filter((n) => n.chapter === ch.id).map((n) => n.title),
          a.title,
        );
        if (a.op === "lesson" && a.source) linked.get(a.source)?.push(id);
        const body =
          a.op === "lesson"
            ? a.body + sourceLine(a)
            : "Lộ trình học · Agent\n\n" +
              a.steps
                .map((v, i) => {
                  const n = lesson(v);
                  return (
                    i + 1 + ". " + chapter(n.chapter).name + " · " + n.title
                  );
                })
                .join("\n");
        data.notes.push({
          id,
          chapter: ch.id,
          title: a.title,
          body,
          cards: [],
          position: 0,
        });
        label =
          (a.op === "lesson" ? "Thêm bài · " : "Thêm lộ trình · ") + a.title;
        break;
      }
      case "card": {
        const n = lesson(a.lesson);
        unique(
          n.cards.map((k) => k.prompt),
          a.prompt,
        );
        n.cards.push({
          id,
          prompt: a.prompt,
          answer: a.answer + sourceLine(a),
          attempts: [],
        });
        label = "Thêm thẻ · " + a.prompt;
        break;
      }
      case "file":
      case "link": {
        const target = a.lesson ? lesson(a.lesson).id : "";
        if (!target && chapters.length)
          throw Error("Cần gắn tài liệu với bài đã cấp quyền.");
        const url = a.op === "link" ? a.url : "";
        if (a.op === "link" && !safeUrl(url))
          throw Error("Liên kết phải dùng HTTPS.");
        const f =
          a.op === "file"
            ? await prepare("file" in a ? a.file : decode(a.base64), a.name)
            : undefined;
        if (
          data.docs.some(
            (d) => docAllowed(d) && (f ? d.hash === f.hash : d.url === url),
          )
        )
          throw Error("Tài liệu đã tồn tại trong phạm vi này.");
        if (f) files.push(f);
        if (a.op === "file" && a.ref && !target) linked.set(a.ref, []);
        const title = a.op === "file" ? (a.title ?? a.name) : a.title;
        data.docs.push({
          id,
          course,
          lesson: target,
          title,
          source: "Agent · Người dùng cung cấp",
          rights: "Cá nhân",
          type: f?.type ?? "Liên kết",
          hash: f?.hash ?? "",
          size: f?.size ?? 0,
          name: a.op === "file" ? a.name : "",
          url,
          page: 1,
          start: 0,
          end: 0,
          resume: 0,
          memo: "",
        });
        label = "Nhập tài liệu · " + title;
        break;
      }
      case "question": {
        const ch = chapter(a.chapter);
        unique(
          data.questions.filter(questionAllowed).map((q) => q.prompt),
          a.prompt,
        );
        data.questions.push({
          id,
          course,
          prompt: a.prompt,
          answer: a.answer,
          solution: a.solution ?? "",
          chapters: [ch.id],
          source: doc(a.source).id,
          page: a.page ?? 1,
          topic: ch.name,
          label: "Tham khảo",
          code: "Agent",
          choices: a.choices,
          correct: a.correct,
        });
        label = "Thêm câu hỏi · " + a.prompt;
        break;
      }
      case "exam": {
        const qs = a.questions.map(question);
        data.exams.push({
          id,
          course,
          title: a.title,
          category: "Tự luyện",
          group: "Agent",
          term: c.term,
          source: doc(a.source).id,
          questions: qs.map((q) => q.id),
          frozen: [],
        });
        label = "Thêm đề · " + a.title;
        break;
      }
      case "edit":
      case "delete": {
        sensitive = true;
        const target = resolve(a.id);
        const drop = a.op === "delete";
        if (drop) permissions.add("delete");
        function mutate<T extends object>(
          list: T[],
          item: T,
          fields: string[],
          title: string,
        ) {
          if (a.op === "delete") {
            remove(list, item);
            return "Xóa " + a.kind + " · " + title;
          }
          if (a.op !== "edit" || !fields.includes(a.field))
            throw Error("Trường không cho phép sửa.");
          const old = Reflect.get(item, a.field);
          Reflect.set(item, a.field, a.value);
          return (
            "Sửa " +
            a.kind +
            " · " +
            title +
            " · " +
            a.field +
            " · " +
            String(old) +
            " → " +
            a.value
          );
        }
        switch (a.kind) {
          case "chapter": {
            const ch = chapter(a.id);
            if (drop && c.chapters.length === 1)
              throw Error("Phải giữ một chương.");
            label = mutate(c.chapters, ch, ["name"], ch.name);
            break;
          }
          case "lesson": {
            const n = lesson(a.id);
            if (drop) {
              if (n.cards.length)
                throw Error("Hãy xử lý các thẻ trước khi xóa bài.");
              if (data.current === n.id) data.current = null;
              data.readLessons = data.readLessons.filter((v) => v !== n.id);
              if (c.lastLesson === n.id) delete c.lastLesson;
            }
            label = mutate(data.notes, n, ["title", "body"], n.title);
            break;
          }
          case "card": {
            const n = requireScope(
              data.notes.find(
                (n) =>
                  allowed(n.chapter) && n.cards.some((k) => k.id === target),
              ),
            );
            const card = requireScope(n.cards.find((k) => k.id === target));
            label = mutate(n.cards, card, ["prompt", "answer"], card.prompt);
            break;
          }
          case "file": {
            const d = doc(a.id);
            label = mutate(data.docs, d, ["title", "memo"], d.title);
            break;
          }
          case "question": {
            const q = question(a.id);
            label = mutate(
              data.questions,
              q,
              ["prompt", "answer", "solution"],
              q.prompt,
            );
            if (!drop) {
              q.label = "Tham khảo";
              q.code = "Agent";
            }
            break;
          }
          case "exam": {
            const e = requireScope(
              data.exams.find((x) => x.id === target && x.course === course),
            );
            if (chapters.length) {
              requireScope(
                e.questions.length && e.frozen.every(questionAllowed),
              );
              e.questions.forEach(question);
              if (e.source) doc(e.source);
            }
            label = mutate(data.exams, e, ["title"], e.title);
            break;
          }
        }
        break;
      }
    }
    if ("ref" in a && a.ref) {
      if (aliases.has(a.ref))
        throw Error("Tham chiếu trùng trong cùng một đợt.");
      aliases.set(a.ref, id);
    }
    summary.push(label);
  }
  // A source shared by multiple lessons stays at course level.
  for (const [ref, ids] of linked)
    if (ids.length === 1) doc(ref).lesson = ids[0];
  const checked = parseLibrary(data);
  return {
    data: checked,
    files: files.filter((f) => checked.docs.some((d) => d.hash === f.hash)),
    summary,
    sensitive,
    permissions: [...permissions],
  };
}
