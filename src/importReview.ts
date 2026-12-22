import { analyze, transcript } from "./importAnalysis";
import { extractFile, type Segment } from "./extractSource";
import { prepare, type Payload } from "./files";
import { safeUrl, type Resource } from "./resources";
import { uid, parseLibrary, type Library } from "./study";

export function draft(
  data: Library,
  target: string,
  name: string,
  url: string,
  segments: Segment[],
  file?: Payload,
  warning = "",
) {
  if (!file && !safeUrl(url)) throw Error("Hãy dùng đường dẫn HTTPS hợp lệ.");
  const a = analyze(name, segments);
  a.title = a.title.slice(0, 180);
  const existing = data.docs.find(
    (d) => d.course === target && (file ? d.hash === file.hash : d.url === url),
  );
  const first = segments.findIndex((s) => s.text.trim().length > 40);
  return {
    ...a,
    id: uid(),
    name,
    url,
    segments,
    file,
    warning,
    target,
    selected: !existing && !!segments.length,
    create: false,
    courseName: "",
    newCode: a.code,
    kind: a.kind || "Khác",
    chapter: a.chapter || a.kind || "Tài liệu học tập",
    position: Math.max(first, 0),
    lesson: true,
    body: "",
    replace: "",
  };
}
export type Draft = ReturnType<typeof draft>;
export async function fromFile(data: Library, target: string, f: File) {
  const payload = await prepare(f, f.name);
  try {
    return draft(data, target, f.name, "", await extractFile(f), payload);
  } catch (e) {
    return draft(data, target, f.name, "", [], payload, String(e));
  }
}
export function supplement(row: Draft, text: string) {
  const segments = transcript(text);
  return {
    ...row,
    segments,
    position: 0,
    warning: "",
    ...analyze(row.name, segments),
    lecturer: row.lecturer,
    term: row.term,
    title: row.title,
    kind: row.kind,
    chapter: row.chapter,
  };
}
export function review(data: Library, items: Draft[]) {
  const next = structuredClone(data),
    files = new Map<string, Payload>();
  const created = new Map<string, string>();
  let first = "";
  for (const r of items.filter((i) => i.selected)) {
    let target = r.target;
    if (r.create) {
      const code = r.newCode.trim().toUpperCase(),
        name = r.courseName.trim();
      if (!code || !name) throw Error("Nhập mã và tên môn mới.");
      const key = JSON.stringify([code, name, r.term]);
      target = created.get(key) ?? uid();
      if (!created.has(key)) {
        next.courses.push({
          id: target,
          code,
          name,
          term: r.term || "Chưa xếp kỳ",
          archived: false,
          chapters: [{ id: uid(), name: r.chapter.trim() || "Mở đầu" }],
        });
        created.set(key, target);
      }
    }
    const course = next.courses.find((c) => c.id === target && !c.archived);
    if (!course) throw Error("Chọn môn đích cho " + r.name);
    if (
      !r.title.trim() ||
      !r.kind.trim() ||
      !r.segments.length ||
      !r.segments[r.position] ||
      (r.lesson && !r.chapter.trim())
    )
      throw Error(
        "Cần tiêu đề, loại, nội dung và vị trí trích dẫn cho " + r.name,
      );
    const old = next.docs.find(
      (d) => d.course === target && d.id === r.replace,
    );
    if (r.replace && !old) throw Error("Cần chọn lại nguồn cũ.");
    if (
      next.docs.some(
        (d) =>
          d.course === target &&
          !d.index?.stale &&
          (r.file ? d.hash === r.file.hash : d.url === r.url && d !== old),
      )
    )
      throw Error(
        "Nguồn trùng trong môn " +
          course.code +
          " · " +
          r.name +
          ". Bỏ chọn một bản hoặc chọn môn khác.",
      );
    if (old?.index) old.index.stale = true;
    const file = r.file,
      seg = r.segments[r.position];
    const resource: Resource = {
      id: r.id,
      course: target,
      title: r.title.trim(),
      source: r.name.slice(0, 400),
      rights: "Cá nhân",
      name: file ? r.name : "",
      url: r.url,
      hash: file?.hash ?? "",
      size: file?.size ?? 0,
      type: file?.type ?? "Liên kết",
      page: seg.page ?? seg.slide ?? 1,
      start: seg.seconds ?? 0,
      end: 0,
      resume: 0,
      lesson: "",
      memo: [r.lecturer, r.term, old && "Thay cho " + old.title]
        .filter(Boolean)
        .join(" · "),
      index: {
        version: uid(),
        position: r.position,
        segments: r.segments,
        kind: r.kind,
      },
    };
    if (r.lesson) {
      let chapter = course.chapters.find((h) => h.name === r.chapter.trim());
      if (!chapter) {
        chapter = { id: uid(), name: r.chapter.trim() };
        course.chapters.push(chapter);
      }
      resource.lesson = uid();
      next.notes.push({
        id: resource.lesson,
        chapter: chapter.id,
        title: r.title.trim(),
        cards: [],
        position: 0,
        body:
          (r.body.trim() ? r.body + "\n\n" : "") +
          "### Trích nguồn\n\n" +
          seg.text
            .slice(0, 1800)
            .split("\n")
            .map((t) => "> " + t.replace(/[\\`*_{}[\]()<>#!|]/g, "\\$&"))
            .join("\n"),
      });
    }
    if (file) files.set(file.hash, file);
    next.docs.push(resource);
    first ||= target;
  }
  if (!first) throw Error("Hãy chọn ít nhất một nguồn.");
  return { data: parseLibrary(next), files: [...files.values()], first };
}
