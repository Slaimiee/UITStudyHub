import { expect, test } from "vitest";
import { blank, grade } from "./study";
import { withSamples } from "./samples";
import {
  nextReview,
  reviewItems,
  session,
  markExam,
  dueCount,
} from "./practice";
const day = 86400000;
test("khoảng ôn tăng dần, quên thì đặt lại", () => {
  const timeline: { at: number; remembered: boolean }[] = [];
  expect(nextReview(timeline)).toBe(0);
  for (const days of [1, 3, 7, 14, 30, 30]) {
    const at = nextReview(timeline);
    timeline.push({ at, remembered: true });
    expect(nextReview(timeline)).toBe(at + days * day);
  }
  const failed = nextReview(timeline);
  timeline.push({ at: failed, remembered: false });
  expect(nextReview(timeline)).toBe(failed + 600000);
  timeline.push({ at: failed + 600000, remembered: true });
  expect(nextReview(timeline)).toBe(failed + 600000 + day);
});
test("việc thủ công, thẻ mới và thẻ đã học tuân theo hạn và học kỳ", () => {
  const data = withSamples(blank);
  data.tasks = [{ id: "t", title: "Đọc", due: 12, done: false }];
  const note = data.notes[0];
  const next = grade(data, note.id, note.cards[0].id, true);
  expect(dueCount(next, 11)).toBe(9);
  expect(dueCount(next, 12)).toBe(10);
  expect(session(reviewItems(next), 4)).toHaveLength(4);
  next.courses[0].archived = true;
  expect(dueCount(next, 12)).toBe(6);
});
test("chỉ xét lần nộp gần nhất, không sửa điểm thi sau luyện lại", () => {
  const data = withSamples(blank);
  const course = data.courses[0].id;
  data.exams = [
    {
      id: "e",
      title: "Đề",
      course,
      category: "Quiz",
      group: "Lớp",
      term: "HK1",
      source: "file",
      questions: ["q"],
      frozen: [
        {
          id: "q",
          course,
          prompt: "1+1",
          choices: ["1", "2"],
          correct: 1,
          answer: "2",
          solution: "",
          chapters: [],
          label: "Chính thức",
          source: "file",
          page: 1,
          topic: "",
        },
      ],
    },
  ];
  const run = {
    id: "r",
    exam: "e",
    startedAt: 10,
    duration: 60000,
    deadline: 60010,
    remaining: 0,
    submittedAt: 60010,
    paused: false,
    index: 0,
    answers: [-1],
    causes: [""],
  };
  data.runs = [run];
  const list = reviewItems(data);
  expect(session(list, 1)[0].source.kind).toBe("card");
  const source = session(list, 2)[0].source;
  if (source.kind !== "exam") throw Error("Thiếu câu bỏ trống");
  const revised = markExam(data, source, 1, "review", 70000);
  expect(dueCount(revised, 70001)).toBe(10);
  expect(dueCount(revised, 70000 + day)).toBe(11);
  expect(run.answers).toEqual([-1]);
  revised.runs = [{ ...run, id: "new", submittedAt: 80000, answers: [1] }, run];
  expect(reviewItems(revised)).toHaveLength(10);
});
