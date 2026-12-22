import { expect, test } from "vitest";
import { arithmeticConflict, extractPaper, frequency } from "./paperExtract";
import type { Resource } from "./resources";

function resource(
  text: string,
  kind = "Đề thi",
  title = "GK HK1 2024-2025",
): Resource {
  return {
    course: "it",
    title,
    id: text,
    name: "",
    memo: "",
    index: {
      kind,
      version: "1",
      segments: text.split("\n").map((text) => ({ text })),
    },
  } as Resource;
}
test("retains segment offsets and maps only matching official keys", () => {
  const doc = resource(
    "Mã đề 01\nCâu 1: Chọn\nA. X B. Y\nBài 2. Viết hàm\n3) Thực hành",
  );
  const key = resource("Mã đề 01\n1. B", "Đáp án");
  const other = resource("Mã đề 02\n1. A", "Đáp án");
  expect(extractPaper(doc, [other])[0].status).toBe("Chưa có");
  const result = extractPaper(doc, [other, key]);
  expect(result[0]).toMatchObject({
    code: "Mã đề 01 · Câu 1",
    position: 1,
    options: ["X", "Y"],
    answer: "Y",
    status: "Chính thức",
  });
  expect(result.map((q) => q.format)).toEqual([
    "Trắc nghiệm",
    "Mã nguồn",
    "Thực hành",
  ]);
});
test("isolates simple calculations and flags conflicts", () => {
  const doc = resource(
    "Câu 1: Tính 2 * 3 = ?\nCâu 2: 1/0\nCâu 3: 2+4; foo()\nCâu 4: -4-3",
  );
  expect(extractPaper(doc, []).map((q) => q.answer)).toEqual([
    "6",
    "",
    "",
    "-7",
  ]);
  expect(extractPaper(doc, [resource("Câu 1: 9", "Đáp án")])[0]).toMatchObject({
    answer: "",
    status: "Mâu thuẫn",
  });
});
test("counts distinct exams once per topic and separates terms and categories", () => {
  const doc = resource("1. SQL\n2. Truy vấn");
  const rows = frequency([
    doc,
    doc,
    resource("1. 2+2"),
    resource("1. SQL", "Bài tập"),
    resource("1. SQL", "Đề thi", "CK HK1"),
    resource("1. SQL", "Đề thi", "GK HK2"),
    resource("1. SQL", "Đề thi", "AI GK HK1"),
  ]);
  expect(rows).toHaveLength(4);
  expect(rows[0]).toMatchObject({
    topic: "SQL",
    term: "HK1 2024-2025",
    kind: "Giữa kỳ",
    count: 1,
    total: 2,
  });
  expect(rows[0].evidence[0].source).toBe(doc.id);
});
test("compact answer grids and division without rounding", () => {
  const doc = resource(
    "1. Chọn A. đỏ B. tím\n2. Chọn A. bé B. lớn\n3. 1/3\n4. 3÷6",
  );
  const key = resource("ĐÁP ÁN\n1-B 2.A", "Đáp án");
  expect(extractPaper(doc, [key]).map((q) => q.answer)).toEqual([
    "tím",
    "bé",
    "",
    "0.5",
  ]);
});

test("catches local AI selecting 10 for 4 × 5 despite a correct explanation", () => {
  const q = {
    prompt: "Hãy tính tích của số 4 và số 5.",
    answer: "A",
    options: ["10", "12", "15", "20"],
    solution: "4 × 5 = 20.",
  };
  expect(arithmeticConflict(q)).toContain("20");
  expect(arithmeticConflict({ ...q, answer: "D" })).toBe("");
  expect(
    arithmeticConflict({ ...q, answer: "D", solution: "4 × 5 = 10." }),
  ).toContain("Sai phép tính");
});
