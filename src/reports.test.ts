import { expect, test } from "vitest";
import { reportFor } from "./reports";

function fixture(): Parameters<typeof reportFor>[0] {
  const q = {
    topic: "HAVING",
    label: "Chính thức" as const,
    correct: 1,
    chapters: ["h", "h2"],
  };
  const paper = {
    id: "p",
    title: "Giữa kỳ",
    course: "c",
    frozen: [q, { ...q, topic: " having ", chapters: ["h"], correct: 0 }],
  };
  return {
    courses: [
      {
        id: "c",
        name: "SQL",
        code: "IT004",
        term: "HK1",
        archived: false,
        chapters: [
          { id: "h", name: "Nhóm" },
          { id: "h2", name: "Tổng hợp" },
        ],
      },
      {
        id: "next",
        name: "SQL",
        code: "IT004",
        term: "HK2",
        archived: false,
        chapters: [],
      },
    ],
    notes: [
      {
        id: "n",
        title: "Bài",
        body: "",
        position: 0,
        chapter: "h",
        cards: [
          {
            id: "x",
            prompt: "?",
            answer: "!",
            attempts: [
              { at: 1, remembered: true },
              { at: 2, remembered: false },
            ],
          },
        ],
      },
    ],
    readLessons: ["n"],
    exams: [
      paper,
      {
        ...paper,
        id: "p2",
        frozen: [
          { ...q, topic: "JOIN", label: "Tham khảo" },
          { ...q, topic: "JOIN", label: "Chưa có" },
        ],
      },
      { ...paper, id: "draft", frozen: [] },
    ],
    runs: [
      { id: "b", exam: "p", submittedAt: 20, answers: [1, 0] },
      { id: "a", exam: "p", submittedAt: 10, answers: [1, -1] },
      { id: "c", exam: "p", submittedAt: null, answers: [1, 0] },
    ],
  };
}
test("Tách đọc khỏi trạng thái nhớ gần nhất, độc lập từng học kỳ", () => {
  expect(reportFor(fixture(), "c")).toMatchObject({
    read: 1,
    lessons: 1,
    cards: 1,
    remembered: 0,
  });
  expect(reportFor(fixture(), "next")).toMatchObject({
    read: 0,
    lessons: 0,
    cards: 0,
    remembered: 0,
    history: [],
    papers: 0,
  });
});
test("Tần suất chủ đề theo đề chốt, thống kê khóa theo câu", () => {
  expect(reportFor(fixture(), "")).toMatchObject({
    papers: 2,
    topics: [
      { title: "HAVING", count: 1 },
      { title: "JOIN", count: 1 },
    ],
    keys: { "Chính thức": 2, "Tham khảo": 1, "Chưa có": 1 },
  });
});
test("So lượt đã nộp theo thứ tự, bỏ trống vẫn tính vào mẫu số từng chương", () => {
  expect(reportFor(fixture(), "")).toMatchObject({
    chapters: [
      { total: 4, correct: 3 },
      { total: 2, correct: 2 },
    ],
    history: [
      {
        id: "p",
        total: 2,
        rows: [
          { id: "a", correct: 1 },
          { id: "b", correct: 2 },
        ],
      },
    ],
  });
});
