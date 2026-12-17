import type { Course, Lesson } from "./study";
import type { Question } from "./resources";

type Item = Pick<Question, "topic" | "chapters" | "label"> & {
  correct?: number;
};
type Paper = { id: string; title: string; course: string; frozen: Item[] };
type Submission = {
  exam: string;
  submittedAt: number | null;
  answers: number[];
  id: string;
};
type Source = {
  courses: Course[];
  notes: Lesson[];
  exams: Paper[];
  runs?: Submission[];
  readLessons?: string[];
};

export function reportFor(data: Source, courseId: string) {
  const courses = data.courses.filter((c) => !courseId || c.id === courseId);
  const selected = new Set(courses.map((c) => c.id));
  const chapters = new Map<
    string,
    { title: string; correct: number; total: number }
  >();
  for (const c of courses)
    for (const h of c.chapters)
      chapters.set(h.id, {
        title: [c.code || c.name, c.term, h.name].join(" · "),
        correct: 0,
        total: 0,
      });
  const notes = data.notes.filter((n) => chapters.has(n.chapter));
  const read = new Set(data.readLessons);
  const cards = notes.flatMap((n) => n.cards);
  const papers = data.exams.filter(
    (e) => selected.has(e.course) && e.frozen.length > 0,
  );
  const keys = { "Chính thức": 0, "Tham khảo": 0, "Chưa có": 0 };
  const topics = new Map<string, { title: string; count: number }>();
  const runsByExam = new Map<string, Submission[]>();
  for (const run of data.runs ?? []) {
    if (run.submittedAt === null) continue;
    const runs = runsByExam.get(run.exam) ?? [];
    runs.push(run);
    runsByExam.set(run.exam, runs);
  }
  const uncategorized = { title: "Chưa gắn chương", total: 0, correct: 0 };
  const history = papers.flatMap((paper) => {
    const seen = new Set<string>();
    for (const q of paper.frozen) {
      keys[q.label]++;
      const title =
        q.topic.normalize("NFC").trim().replace(/\s+/g, " ") ||
        "Chưa gắn chủ đề";
      const key = title.toLocaleLowerCase("vi-VN");
      if (!seen.has(key)) {
        seen.add(key);
        const topic = topics.get(key) ?? { title, count: 0 };
        topic.count++;
        topics.set(key, topic);
      }
    }
    const submissions = runsByExam.get(paper.id);
    if (
      !submissions ||
      !paper.frozen.every(
        (q) =>
          q.label === "Chính thức" && q.correct !== undefined && q.correct >= 0,
      )
    )
      return [];
    const rows = submissions
      .map((run) => {
        let correct = 0;
        paper.frozen.forEach((q, i) => {
          const point = Number(run.answers[i] === q.correct);
          correct += point;
          for (const id of new Set(q.chapters.length ? q.chapters : [""])) {
            const row = chapters.get(id) ?? uncategorized;
            row.total++;
            row.correct += point;
          }
        });
        return { id: run.id, at: run.submittedAt!, correct };
      })
      .sort((a, b) => a.at - b.at);
    const course = courses.find((c) => c.id === paper.course)!;
    return [
      {
        id: paper.id,
        title: paper.title,
        course: [course.code || course.name, course.term].join(" · "),
        total: paper.frozen.length,
        rows,
      },
    ];
  });
  return {
    lessons: notes.length,
    read: notes.filter((n) => read.has(n.id)).length,
    cards: cards.length,
    remembered: cards.filter((c) => c.attempts.at(-1)?.remembered).length,
    papers: papers.length,
    keys,
    topics: [...topics.values()].sort(
      (a, b) => b.count - a.count || a.title.localeCompare(b.title, "vi"),
    ),
    chapters: [
      ...chapters.values(),
      ...(uncategorized.total ? [uncategorized] : []),
    ],
    history,
  };
}
