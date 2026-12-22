import { expect, it } from "vitest";
import { draft, review, fromFile, supplement } from "./importReview";
import { blank } from "./study";
import { indexedPassages, rank } from "./knowledge";
const data = {
  ...blank,
  courses: ["IT004", "IT007"].map((code) => ({
    code,
    id: code,
    name: code,
    term: "HK1",
    archived: false,
    chapters: [{ id: "c" + code, name: "Mở đầu" }],
  })),
};
it("previews course mismatch, one shared blob, isolated chapters and duplicate refusal", async () => {
  const file = new File(["Hệ điều hành\nChương 2\nGV: Test\nHK2"], "IT007.txt");
  const a = await fromFile(data, "IT004", file),
    b = await fromFile(data, "IT004", file);
  expect([a.code, a.chapter, a.lecturer, a.term]).toEqual([
    "IT007",
    "Chương 2",
    "Test",
    "HK2",
  ]);
  expect(() => review(data, [a, b])).toThrow(/trùng/);
  b.target = "IT007";
  const result = review(data, [a, b]);
  expect(result.files.length).toBe(1);
  expect(result.data.notes[0].chapter).not.toBe(result.data.notes[1].chapter);
  expect(data.docs).toHaveLength(0);
  expect((await fromFile(result.data, "IT007", file)).selected).toBe(false);
});
it("requires evidence and explicit creation, retains timed source and retires old results", () => {
  const url = "https://www.youtube.com/watch?v=OsxsIX2zUng";
  const r = draft(data, "IT004", "Operating systems", url, []);
  expect(() => review(data, [{ ...r, selected: true }])).toThrow(/vị trí/);
  const item = {
    ...supplement(r, "01:32 Quản lý tiến trình"),
    selected: true,
    create: true,
    newCode: "OS",
    courseName: "OS",
  };
  const result = review(data, [item]);
  const d = result.data.docs[0];
  const hits = rank("tiến trình", indexedPassages(d));
  expect(hits[0].seconds).toBe(92);
  const replacement = draft(result.data, result.first, "Video", url, [
    { text: "Nội dung cập nhật" },
  ]);
  const changed = review(result.data, [
    { ...replacement, selected: true, replace: d.id },
  ]);
  expect(changed.data.docs[0].index?.stale).toBe(true);
  expect(indexedPassages(changed.data.docs[0])).toEqual([]);
  expect(result.data.docs[0].index?.stale).toBeUndefined();
  expect(() => draft(data, "IT004", "x", "javascript:void(0)", [])).toThrow();
});

import { outline } from "./courseOutline";
import { transcript } from "./importAnalysis";
it("keeps manual OCR positions independent and rejects incorrect AI attribution", async () => {
  const segments = transcript("[Trang 4] Khóa chính\n[Slide 2] Liên kết");
  expect(segments[0].page).toBe(4);
  expect(segments[1].slide).toBe(2);
  expect(segments[1].page).toBeUndefined();
  const r = draft(data, "IT004", "SQL", "https://example.org/", segments);
  const model = (source: number) => ({
    availability: async () => "available",
    create: async () => ({
      prompt: async () =>
        JSON.stringify({
          items: [
            {
              source,
              title: "Khóa",
              chapter: "Quan hệ",
              goal: "Nhận diện",
              requires: "Bảng",
              focus: "Khóa",
              lesson: "Đọc ví dụ",
              check: "Cột nào?",
            },
          ],
        }),
      destroy() {},
    }),
  });
  await expect(outline([r], model(3))).rejects.toThrow(/nguồn/);
  const [result] = await outline([r], model(0));
  expect(result.body).toContain("chưa kiểm chứng");
  expect(result.segments).toBe(r.segments);
});
