import { gradable, score } from "./mock";
import { normalizeSearch } from "./searchIndex";
import { parseLibrary, type Course, type Library } from "./study";

export function scopedLibrary(data: Library, course: Course): Library {
  // Never trust a stale caller's chapter list when switching classes.
  const active = data.courses.find((c) => c.id === course.id);
  if (!active) throw Error("Không tìm thấy học phần.");
  const chapters = new Set(active.chapters.map((c) => c.id));
  const notes = data.notes.filter((n) => chapters.has(n.chapter));
  const lessons = new Set(notes.map((n) => n.id));
  const belongs = (item: { course: string }) => item.course === active.id;
  const exams = data.exams.filter(belongs);
  const papers = new Set(exams.map((e) => e.id));
  const current =
    [data.current, active.lastLesson].find((id) => id && lessons.has(id)) ??
    null;
  return {
    version: data.version,
    current,
    courses: [active],
    notes,
    readLessons: data.readLessons.filter((id) => lessons.has(id)),
    docs: data.docs.filter(belongs),
    questions: data.questions.filter(belongs),
    exams,
    runs: data.runs.filter((r) => papers.has(r.exam)),
    tasks: data.tasks.filter((t) =>
      t.review ? papers.has(t.review.exam) : t.course === active.id,
    ),
  };
}

// Replace scoped slots in sequence so reorderings stay local even for interleaved rows.
function spliceScope<T>(all: T[], before: T[], after: T[]): T[] {
  const owned = new Set(before);
  const merged: T[] = [];
  let cursor = 0;
  for (const item of all) {
    if (!owned.has(item)) merged.push(item);
    else if (cursor < after.length) merged.push(after[cursor++]);
  }
  return merged.concat(after.slice(cursor));
}

export function mergeScopedLibrary(
  data: Library,
  course: Course,
  next: Library,
): Library {
  const before = scopedLibrary(data, course);
  if (
    next.courses.length !== 1 ||
    next.courses[0].id !== course.id ||
    next.tasks.some(
      (t) => (!t.review && !t.course) || (t.course && t.course !== course.id),
    )
  )
    throw Error("Thay đổi nằm ngoài học phần đang mở.");
  // A reference to an external object would otherwise be valid in the combined library.
  const checked = parseLibrary(next);
  const updated = { ...checked.courses[0] };
  if (checked.current) updated.lastLesson = checked.current;
  else delete updated.lastLesson;
  const keepExternal =
    before.current === checked.current &&
    data.current &&
    !before.notes.some((n) => n.id === data.current);
  return parseLibrary({
    ...data,
    current: keepExternal ? data.current : checked.current,
    courses: data.courses.map((c) => (c.id === course.id ? updated : c)),
    notes: spliceScope(data.notes, before.notes, checked.notes),
    docs: spliceScope(data.docs, before.docs, checked.docs),
    questions: spliceScope(data.questions, before.questions, checked.questions),
    exams: spliceScope(data.exams, before.exams, checked.exams),
    runs: spliceScope(data.runs, before.runs, checked.runs),
    tasks: spliceScope(data.tasks, before.tasks, checked.tasks),
    readLessons: spliceScope(
      data.readLessons,
      before.readLessons,
      checked.readLessons,
    ),
  });
}

export type CourseHit = {
  kind: "question" | "note" | "chapter" | "doc";
  id: string;
  title: string;
  source: string;
  course: string;
  term: string;
  number?: number;
};

export function courseSearch(
  data: Library,
  course: Course,
  query: string,
): CourseHit[] {
  const scope = scopedLibrary(data, course);
  const c = scope.courses[0];
  const words = normalizeSearch(query).split(" ").filter(Boolean);
  const hits: CourseHit[] = [];
  const chapters = new Map(c.chapters.map((h) => [h.id, h.name]));
  const docs = new Map(scope.docs.map((d) => [d.id, d]));
  function add(hit: Omit<CourseHit, "course" | "term">, detail = "") {
    const text = normalizeSearch(
      [hit.id, hit.title, hit.source, c.code, c.name, c.term, detail].join(" "),
    );
    if (words.every((word) => text.includes(word)))
      hits.push({ ...hit, course: c.code, term: c.term });
  }
  scope.questions.forEach((q, i) => {
    const number = i + 1;
    const doc = docs.get(q.source);
    const code = q.code || "Q" + number;
    const source = doc
      ? [doc.title, doc.source, "trang " + q.page].join(" · ")
      : "Ngân hàng câu hỏi";
    const kind = q.choices ? "Trắc nghiệm" : "Tự luận";
    add(
      {
        kind: "question",
        id: q.id,
        title: code + " · " + q.prompt,
        source,
        number,
      },
      [
        q.topic,
        kind,
        "Câu " + number,
        "Q" + number,
        ...q.chapters.map((id) => chapters.get(id)),
      ].join(" "),
    );
  });
  for (const n of scope.notes)
    add(
      {
        kind: "note",
        id: n.id,
        title: n.title,
        source: chapters.get(n.chapter) ?? c.name,
      },
      n.body,
    );
  for (const h of c.chapters)
    add({ kind: "chapter", id: h.id, title: h.name, source: c.name });
  for (const d of scope.docs)
    add(
      { kind: "doc", id: d.id, title: d.title, source: d.source },
      [d.name, d.memo, d.type].join(" "),
    );
  return hits;
}

export function courseProgress(data: Library, course: Course) {
  const scope = scopedLibrary(data, course);
  const done = scope.readLessons.length,
    total = scope.notes.length;
  const cards = scope.notes.flatMap((n) => n.cards);
  const attempts = scope.runs
    .filter((r) => r.submittedAt !== null)
    .sort((a, b) => a.submittedAt! - b.submittedAt!);
  const exams = new Map(scope.exams.map((e) => [e.id, e]));
  const answers = new Map<string, boolean>();
  let latestScore: number | null = null;
  for (const run of attempts) {
    const exam = exams.get(run.exam)!;
    const count = exam.frozen.filter(gradable).length;
    latestScore = count
      ? Math.round((score(run, exam) * 100) / count) / 10
      : null;
    exam.frozen.forEach((q, i) => {
      if (run.answers[i] >= 0)
        answers.set(q.id, gradable(q) && run.answers[i] === q.correct);
    });
  }
  return {
    done,
    total,
    percent: total ? Math.round((done * 100) / total) : 0,
    attempts: attempts.length,
    latestScore,
    attempted: answers.size,
    correct: Array.from(answers.values()).filter(Boolean).length,
    cards: cards.length,
    remembered: cards.filter((c) => c.attempts.at(-1)?.remembered).length,
  };
}
