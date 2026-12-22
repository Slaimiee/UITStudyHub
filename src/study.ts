import { packSchema, type StudyPack } from "./studyPack";
import { labSchema, type LabRecord } from "./labProgress";
import { studioSchema, type Studio } from "./paper";
import { parseExtra, type Extra } from "./resources";
import { profileSchema, type CourseProfile } from "./courseProfile";
import { diagnosticSchema, type DiagnosticState } from "./diagnostic";
export type Chapter = { id: string; name: string };
export type Course = {
  studio?: Studio;
  labs?: LabRecord[];
  pack?: StudyPack;
  profile?: CourseProfile;
  diagnostic?: DiagnosticState;
  lastLesson?: string;
  id: string;
  code: string;
  name: string;
  term: string;
  archived: boolean;
  chapters: Chapter[];
};
export type Card = {
  id: string;
  prompt: string;
  answer: string;
  attempts: { at: number; remembered: boolean }[];
};
export type Lesson = {
  id: string;
  chapter: string;
  title: string;
  body: string;
  cards: Card[];
  position: number;
};
export type Library = Extra & {
  version: 5;
  courses: Course[];
  notes: Lesson[];
  current: string | null;
};
export const blank: Library = {
  version: 5,
  docs: [],
  questions: [],
  exams: [],
  tasks: [],
  runs: [],
  readLessons: [],
  courses: [],
  notes: [],
  current: null,
};
export const maxBytes = 5 * 1024 * 1024;
export const uid = () => crypto.randomUUID();
export function courseFor(data: Library, n: Lesson) {
  return data.courses.find((c) => c.chapters.some((h) => h.id === n.chapter))!;
}
export function activeNotes(data: Library) {
  const chapters = new Set(
    data.courses
      .filter((c) => !c.archived)
      .flatMap((c) => c.chapters.map((h) => h.id)),
  );
  return data.notes.filter((n) => chapters.has(n.chapter));
}
export function mistakes(data: Library) {
  return activeNotes(data).flatMap((note) =>
    note.cards
      .filter((card) => card.attempts.at(-1)?.remembered === false)
      .map((card) => ({ note, card })),
  );
}
export function updateLesson(data: Library, note: Lesson): Library {
  const exists = data.notes.some((n) => n.id === note.id);
  return {
    ...data,
    current: note.id,
    notes: exists
      ? data.notes.map((n) => (n.id === note.id ? note : n))
      : [...data.notes, note],
  };
}
export function grade(
  data: Library,
  lesson: string,
  id: string,
  remembered: boolean,
): Library {
  const n = data.notes.find((n) => n.id === lesson)!;
  return updateLesson(data, {
    ...n,
    cards: n.cards.map((c) =>
      c.id === id
        ? { ...c, attempts: [...c.attempts, { at: Date.now(), remembered }] }
        : c,
    ),
  });
}
export function reorder<T extends { id: string }>(
  rows: T[],
  id: string,
  step: number,
) {
  const next = rows.slice(),
    i = rows.findIndex((r) => r.id === id);
  if (i >= 0 && next[i + step])
    [next[i], next[i + step]] = [next[i + step], next[i]];
  return next;
}
export function moveLesson(data: Library, note: Lesson, step: number): Library {
  const siblings = data.notes.filter((n) => n.chapter === note.chapter);
  const ordered = reorder(siblings, note.id, step);
  let i = 0;
  return {
    ...data,
    notes: data.notes.map((n) =>
      n.chapter === note.chapter ? ordered[i++] : n,
    ),
  };
}

function check(ok: unknown): asserts ok {
  if (!ok) throw Error("Bản sao không hợp lệ, trùng mã hoặc sai phiên bản.");
}
function record(value: unknown): asserts value is Record<string, unknown> {
  check(value && typeof value === "object" && !Array.isArray(value));
}
function label(s: unknown) {
  check(typeof s === "string" && s.trim() && s.length <= 180);
  return s;
}
function unique(s: unknown, ids: Set<string>) {
  const id = label(s);
  check(!ids.has(id));
  ids.add(id);
  return id;
}
function migrate(input: Record<string, unknown>): Library {
  check(Array.isArray(input.notes));
  const courses: Course[] = [];
  const notes = input.notes.map((item: unknown) => {
    record(item);
    const name = label(item.course);
    let course = courses.find((c) => c.name === name);
    if (!course) {
      const id = "legacy-" + courses.length;
      course = {
        id,
        name,
        code: "",
        term: "Chưa xếp kỳ",
        archived: false,
        chapters: [{ id, name: "Bài đã lưu" }],
      };
      courses.push(course);
    }
    check(typeof item.body === "string");
    return {
      id: label(item.id),
      chapter: course.id,
      title: label(item.title),
      body: item.body,
      cards: [],
      position: 0,
    };
  });
  const current = input.version === 1 ? (notes[0]?.id ?? null) : input.current;
  check(current === null || typeof current === "string");
  return { ...blank, courses, notes, current };
}

export function parseLibrary(input: unknown): Library {
  record(input);
  const value: Record<string, unknown> =
    input.version === 1 || input.version === 2 ? migrate(input) : input;
  check(
    (value.version === 3 || value.version === 4 || value.version === 5) &&
      Array.isArray(value.notes) &&
      Array.isArray(value.courses),
  );
  const courseIds = new Set<string>(),
    chapterIds = new Set<string>(),
    noteIds = new Set<string>(),
    cardIds = new Set<string>();
  const courses: Course[] = value.courses.map((c: unknown) => {
    record(c);
    check(
      typeof c.archived === "boolean" &&
        typeof c.code === "string" &&
        c.code.length <= 180 &&
        Array.isArray(c.chapters) &&
        c.chapters.length,
    );
    const chapters = c.chapters.map((h: unknown) => {
      record(h);
      return { id: unique(h.id, chapterIds), name: label(h.name) };
    });
    const diagnostic =
      c.diagnostic === undefined
        ? undefined
        : diagnosticSchema.parse(c.diagnostic);
    if (diagnostic) check(diagnostic.courseId === c.id);
    return {
      ...(c.pack === undefined ? {} : { pack: packSchema.parse(c.pack) }),
      ...(c.labs === undefined ? {} : { labs: labSchema.parse(c.labs) }),
      ...(c.studio === undefined
        ? {}
        : { studio: studioSchema.parse(c.studio) }),
      ...(c.profile === undefined
        ? {}
        : { profile: profileSchema.parse(c.profile) }),
      ...(diagnostic ? { diagnostic } : {}),
      ...(c.lastLesson === undefined
        ? {}
        : { lastLesson: label(c.lastLesson) }),
      id: unique(c.id, courseIds),
      code: c.code,
      name: label(c.name),
      term: label(c.term),
      archived: c.archived,
      chapters,
    };
  });
  const notes = value.notes.map((n: unknown) => {
    record(n);
    const chapter = label(n.chapter);
    check(
      chapterIds.has(chapter) &&
        typeof n.body === "string" &&
        typeof n.position === "number" &&
        Number.isFinite(n.position) &&
        n.position >= 0 &&
        Array.isArray(n.cards),
    );
    const cards = n.cards.map((c: unknown) => {
      record(c);
      check(
        typeof c.prompt === "string" &&
          c.prompt.trim() &&
          typeof c.answer === "string" &&
          c.answer.trim() &&
          Array.isArray(c.attempts),
      );
      const attempts = c.attempts.map((a: unknown) => {
        record(a);
        check(
          typeof a.at === "number" &&
            Number.isSafeInteger(a.at) &&
            a.at >= 0 &&
            typeof a.remembered === "boolean",
        );
        return { at: a.at, remembered: a.remembered };
      });
      return {
        id: unique(c.id, cardIds),
        prompt: c.prompt,
        answer: c.answer,
        attempts,
      };
    });
    return {
      id: unique(n.id, noteIds),
      title: label(n.title),
      chapter,
      body: n.body,
      position: n.position,
      cards,
    };
  });
  const current = value.current;
  check(
    current === null || (typeof current === "string" && noteIds.has(current)),
  );
  const extra =
    value.version === 3
      ? {
          docs: [],
          questions: [],
          exams: [],
          tasks: [],
          runs: [],
          readLessons: [],
        }
      : parseExtra(
          value.version === 4
            ? { ...value, tasks: [], runs: [], readLessons: [] }
            : value,
          courses,
          notes,
        );
  for (const c of courses) {
    for (const p of c.studio?.papers ?? [])
      for (const q of p.items) {
        const d = extra.docs.find(
          (d) => d.id === q.source && d.course === c.id,
        );
        check(d?.index?.segments[q.position]);
        for (const id of q.refs ?? [])
          check(extra.docs.some((d) => d.id === id && d.course === c.id));
      }
    if (
      c.lastLesson &&
      !notes.some(
        (n: Lesson) =>
          n.id === c.lastLesson && c.chapters.some((h) => h.id === n.chapter),
      )
    )
      delete c.lastLesson;
  }
  const data: Library = { version: 5, current, courses, notes, ...extra };
  if (new Blob([JSON.stringify(data)]).size > maxBytes)
    throw Error(
      "Kho vượt giới hạn 5 MB. Hãy tải bản nháp trước khi rời trang.",
    );
  return data;
}
