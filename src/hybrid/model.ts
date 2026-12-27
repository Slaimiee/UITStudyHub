import { parseLibrary, type Library, type Course } from "../study";
import { sha } from "./encryption";

export const groupNames = {
  core: "Thông tin môn và chương",
  lessons: "Bài học, thẻ và tiến độ đọc",
  docs: "Tài liệu, tệp và ghi chú nguồn",
  exams: "Câu hỏi, đề thi, nhiệm vụ và lượt thi",
  lab: "Thực hành, chẩn đoán và kho đề",
};
export type Group = keyof typeof groupNames;
export const groups = Object.keys(groupNames) as Group[];
export function section(
  data: Library,
  id: string,
  group: Group,
): Section | undefined {
  const c = data.courses.find((row) => row.id === id);
  if (!c) return;
  const { studio, labs, pack, diagnostic, lastLesson, ...core } = c;
  const chapters = new Set(c.chapters.map((h) => h.id));
  switch (group) {
    case "core":
      return core;
    case "lessons": {
      const notes = data.notes.filter((n) => chapters.has(n.chapter));
      const ids = new Set(notes.map((n) => n.id));
      return {
        notes,
        readLessons: data.readLessons.filter((key) => ids.has(key)),
        lastLesson,
      };
    }
    case "docs":
      return { docs: data.docs.filter((d) => d.course === id) };
    case "exams": {
      const exams = data.exams.filter((e) => e.course === id);
      const ids = new Set(exams.map((e) => e.id));
      return {
        questions: data.questions.filter((q) => q.course === id),
        exams,
        runs: data.runs.filter((r) => ids.has(r.exam)),
        tasks: data.tasks.filter(
          (t) =>
            t.course === id ||
            (!t.course && t.review && ids.has(t.review.exam)),
        ),
      };
    }
    case "lab":
      return { studio, labs, pack, diagnostic };
  }
}
export type Section =
  | Omit<Course, "studio" | "labs" | "pack" | "diagnostic" | "lastLesson">
  | Pick<Course, "studio" | "labs" | "pack" | "diagnostic">
  | (Pick<Library, "notes" | "readLessons"> & Pick<Course, "lastLesson">)
  | Pick<Library, "docs">
  | Pick<Library, "exams" | "tasks" | "questions" | "runs">;
export function keyOf(course: string, group: Group) {
  return JSON.stringify([course, group]);
}
export function fingerprint(s: Section) {
  return sha(new Blob([JSON.stringify(s)]));
}
export type Selection = { courses: string[]; groups: Group[] };
export type Entry = {
  course: string;
  group: Group;
  name: string;
  hash: string;
  object: string;
};
export type Baseline = Record<string, string>;
export type Decision = "local" | "remote" | "conflict" | "same";
export type Change = {
  key: string;
  name: string;
  course: string;
  group: Group;
  local?: Section;
  remote?: Section;
  decision: Decision;
  hash?: string;
};
export async function compare(
  data: Library,
  remote: Entry[],
  selection: Selection,
  base: Baseline,
  load: (entry: Entry) => Promise<Section>,
) {
  const index = new Map(remote.map((e) => [keyOf(e.course, e.group), e]));
  const changes: Change[] = [];
  for (const course of new Set(selection.courses)) {
    for (const group of new Set<Group>(["core", ...selection.groups])) {
      const key = keyOf(course, group);
      const local = section(data, course, group);
      const target = index.get(key);
      if (!local && !target) continue;
      const hash = local ? await fingerprint(local) : undefined;
      const name =
        data.courses.find((c) => c.id === course)?.name ||
        target?.name ||
        course;
      // A missing whole course is never a delete signal.
      const decision: Decision = !local
        ? "remote"
        : !target
          ? "local"
          : hash === target.hash
            ? "same"
            : base[key] === target.hash
              ? "local"
              : base[key] === hash
                ? "remote"
                : "conflict";
      const remoteValue =
        target && decision !== "same" && decision !== "local"
          ? await load(target)
          : undefined;
      if (remoteValue && (await fingerprint(remoteValue)) !== target?.hash)
        throw Error("Dữ liệu khác dấu kiểm.");
      changes.push({
        key,
        name,
        course,
        group,
        local,
        remote: remoteValue,
        decision,
        hash,
      });
    }
  }
  return changes;
}
export type Choices = Record<string, "local" | "remote">;
export function direction(row: Change, choices: Choices) {
  if (row.decision === "conflict") {
    const choice = choices[row.key];
    if (choice !== "remote" && choice !== "local")
      throw Error("Cần chọn bản để hợp nhất. Hai bản vẫn được giữ nguyên.");
    return choice;
  }
  return row.decision;
}
// Preserve out-of-scope courses, unselected categories and independent tasks.
// Validation runs once across the complete graph before any transfer or write.
export function merge(data: Library, rows: Change[], choices: Choices) {
  const next = structuredClone(data);
  const changed = new Set<string>();
  for (const row of rows) {
    if (direction(row, choices) !== "remote") continue;
    const { course, group, remote } = row;
    if (!remote) throw Error("Không có dữ liệu máy chủ.");
    changed.add(row.key);
    const courseRow = next.courses.find((c) => c.id === course);
    if (group === "core") {
      if (!("id" in remote) || remote.id !== course) throw Error("Sai môn.");
      const { id, code, name, term, archived, chapters, profile } = remote;
      const core = { id, code, name, term, archived, chapters, profile };
      if (courseRow) Object.assign(courseRow, core);
      else next.courses.push(core);
      continue;
    }
    if (!courseRow) throw Error("Cần đồng bộ thông tin môn trước.");
    switch (group) {
      case "lab": {
        const { studio, labs, pack, diagnostic } = remote as Partial<Course>;
        Object.assign(courseRow, { studio, labs, pack, diagnostic });
        break;
      }
      case "lessons": {
        if (!("notes" in remote)) throw Error("Sai nhóm bài.");
        const old = section(data, course, group);
        const ids = new Set(
          old && "notes" in old ? old.notes.map((n) => n.id) : [],
        );
        next.notes = next.notes
          .filter((n) => !ids.has(n.id))
          .concat(remote.notes);
        next.readLessons = next.readLessons
          .filter((id) => !ids.has(id))
          .concat(remote.readLessons);
        courseRow.lastLesson = remote.lastLesson;
        break;
      }
      case "docs": {
        if (!("docs" in remote)) throw Error("Sai nhóm tài liệu.");
        next.docs = next.docs
          .filter((d) => d.course !== course)
          .concat(remote.docs);
        break;
      }
      case "exams": {
        if (!("exams" in remote)) throw Error("Sai nhóm đề.");
        const previous = new Set(
          data.exams.filter((e) => e.course === course).map((e) => e.id),
        );
        next.questions = next.questions
          .filter((q) => q.course !== course)
          .concat(remote.questions);
        next.exams = next.exams
          .filter((e) => e.course !== course)
          .concat(remote.exams);
        next.runs = next.runs
          .filter((r) => !previous.has(r.exam))
          .concat(remote.runs);
        next.tasks = next.tasks
          .filter(
            (t) =>
              t.course !== course &&
              (t.course || !t.review || !previous.has(t.review.exam)),
          )
          .concat(remote.tasks);
        break;
      }
    }
  }
  if (!next.notes.some((n) => n.id === next.current)) next.current = null;
  let checked: Library;
  try {
    checked = parseLibrary(next);
  } catch {
    throw Error(
      "Thiếu dữ liệu liên kết. Chọn thêm bài học, tài liệu và đề liên quan, sau đó so sánh lại.",
    );
  }
  for (const course of checked.courses) {
    for (const group of groups) {
      const k = keyOf(course.id, group);
      const before = section(data, course.id, group);
      const after = section(checked, course.id, group);
      if (changed.has(k)) {
        const row = rows.find((r) => r.key === k);
        if (JSON.stringify(after) !== JSON.stringify(row?.remote))
          throw Error("Dữ liệu lẫn môn hoặc thiếu tham chiếu.");
      } else if (before && JSON.stringify(before) !== JSON.stringify(after))
        throw Error(
          "Thay đổi này ảnh hưởng phần chưa chọn. Hãy chọn đủ nhóm liên quan.",
        );
    }
  }
  return checked;
}
