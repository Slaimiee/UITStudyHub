import { expect, test } from "vitest";
import {
  grade,
  mistakes,
  moveLesson,
  parseLibrary,
  activeNotes,
} from "./study";
const item = {
  course: "IT004",
  title: "Truy vấn",
  id: "a",
  body: "Dữ liệu tiếng Việt",
};
function fixture() {
  const data = parseLibrary({
    version: 2,
    current: "a",
    notes: [item, { ...item, id: "b" }],
  });
  data.notes[0].cards.push({
    id: "q",
    prompt: "Câu hỏi",
    answer: "Lời giải",
    attempts: [],
  });
  return data;
}
test("giữ dữ liệu phiên bản 1 và 2", () => {
  for (const version of [1, 2]) {
    const d = parseLibrary({ version, notes: [item], current: "a" });
    expect(d.current).toBe("a");
    expect(d.notes[0].body).toBe(item.body);
    expect(d.courses[0].name).toBe(item.course);
    expect(parseLibrary(JSON.parse(JSON.stringify(d)))).toEqual(d);
  }
});
test("hai lần quên chỉ có một mục, nhớ xong vẫn có ba lượt", () => {
  let d = grade(grade(fixture(), "a", "q", false), "a", "q", false);
  expect(mistakes(d)).toHaveLength(1);
  d = grade(d, "a", "q", true);
  expect(mistakes(d)).toHaveLength(0);
  expect(parseLibrary(d).notes[0].cards[0].attempts).toHaveLength(3);
});
test("đổi thứ tự, lưu trữ một kỳ không ảnh hưởng kỳ khác", () => {
  const base = fixture();
  base.courses.push({
    ...base.courses[0],
    term: "HK2",
    id: "second",
    chapters: [{ id: "second", name: "Bài khác" }],
  });
  base.notes.splice(1, 0, { ...base.notes[1], chapter: "second", id: "other" });
  const d = moveLesson(base, base.notes[0], 1);
  expect(d.notes.map((n) => n.id)).toEqual(["b", "other", "a"]);
  d.courses[0].archived = true;
  expect(activeNotes(parseLibrary(d)).map((n) => n.id)).toEqual(["other"]);
});
test("từ chối mã câu trùng và bài mồ côi", () => {
  const d = fixture();
  d.notes[1].cards = d.notes[0].cards;
  expect(() => parseLibrary(d)).toThrow();
  d.notes[1].cards = [];
  d.notes[0].chapter = "missing";
  expect(() => parseLibrary(d)).toThrow();
});
