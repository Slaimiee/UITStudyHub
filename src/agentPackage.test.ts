import { describe, expect, it } from "vitest";
import { previewPackage } from "./agentPackage";
import { blank, type Library } from "./study";

const course = (id: string, code: string, archived = false) => ({
  id,
  code,
  archived,
  name: "Cơ sở dữ liệu",
  term: "HK1",
  chapters: [{ id: id + "1", name: "SQL" }],
});
const fixture = (): Library => ({
  ...structuredClone(blank),
  courses: [
    course("a", "IT004"),
    course("b", "IT007"),
    course("c", "IT004", true),
  ],
});
const chapter = { op: "chapter", name: "Truy vấn", ref: "$chapter" };
const lesson = {
  op: "lesson",
  chapter: "$chapter",
  title: "Đếm",
  body: "COUNT(*)",
  ref: "$lesson",
};
const sample = {
  version: 1,
  courseCode: " it004 ",
  actions: [
    chapter,
    lesson,
    { op: "card", lesson: "$lesson", prompt: "Hàm đếm?", answer: "COUNT" },
  ],
};
const pack = (value: unknown, name = "hoc.uitagent") =>
  new File([JSON.stringify(value)], name);
describe("offline .uitagent", () => {
  it("previews a batch without writing or changing the original", async () => {
    const data = fixture();
    const { course, plan } = await previewPackage(
      data,
      pack(sample, "bài.UITAGENT"),
    );
    expect(course).toBe("a");
    expect(plan.sensitive).toBe(false);
    expect(plan.files).toEqual([]);
    expect(plan.data.notes[0].cards).toHaveLength(1);
    expect(plan.data.courses[0].chapters).toHaveLength(2);
    expect(plan.data.courses.slice(1)).toEqual(data.courses.slice(1));
    expect(data).toEqual(fixture());
    await expect(previewPackage(plan.data, pack(sample))).rejects.toThrow(
      /đã tồn tại/,
    );
  });
  it("rejects unknown, archived-only or ambiguous course codes", async () => {
    const data = fixture();
    data.courses[0].archived = true;
    await expect(previewPackage(data, pack(sample))).rejects.toThrow(
      /Không tìm thấy/,
    );
    data.courses[0].archived = false;
    data.courses.push(course("d", "it004"));
    await expect(previewPackage(data, pack(sample))).rejects.toThrow(
      /Nhiều môn/,
    );
  });
  it.each([
    { op: "edit", kind: "chapter", id: "a1", field: "name", value: "Đổi" },
    { op: "delete", kind: "chapter", id: "a1" },
    { op: "file", name: "abc.txt", base64: "YQ==" },
  ])("rejects mixed batches containing $op", async (action) => {
    const data = fixture();
    await expect(
      previewPackage(data, pack({ ...sample, actions: [chapter, action] })),
    ).rejects.toThrow(/chỉ được thêm/);
    expect(data).toEqual(fixture());
  });
  it("rejects out-of-course references and unsafe links", async () => {
    for (const action of [
      { ...lesson, chapter: "b1" },
      { op: "link", url: "javascript:alert(1)", title: "Test" },
    ]) {
      await expect(
        previewPackage(fixture(), pack({ ...sample, actions: [action] })),
      ).rejects.toThrow();
    }
  });
  it("rejects malformed files and unsupported envelopes", async () => {
    for (const file of [
      new File(["{"], "x.uitagent"),
      new File([new Uint8Array([255])], "x.uitagent"),
      pack(sample, "x.json"),
      pack({ ...sample, version: 2 }),
      pack({ ...sample, extra: true }),
      pack({ ...sample, actions: [] }),
      pack({ ...sample, actions: [{ ...chapter, base64: "YQ==" }] }),
    ]) {
      await expect(previewPackage(fixture(), file)).rejects.toThrow();
    }
  });
  it("caps file bytes before decoding", async () => {
    const large = new File(
      [new Uint8Array(2 * 1024 * 1024 + 1)],
      "big.uitagent",
    );
    await expect(previewPackage(fixture(), large)).rejects.toThrow(/2 MiB/);
  });
});
describe("source files chosen alongside a chat package", () => {
  const source = { name: "Bài học.txt", ref: "$original" };
  const request = {
    ...sample,
    sources: [source],
    actions: [
      chapter,
      { ...lesson, source: source.ref, page: 2 },
      sample.actions[2],
    ],
  };
  const attachment = new File(["COUNT(*)"], source.name);
  it("links the selected bytes and citation in a single preview without writing", async () => {
    const data = fixture();
    const { plan } = await previewPackage(data, pack(request), [attachment]);
    expect(plan.files).toHaveLength(1);
    expect(plan.data.docs[0].lesson).toBe(plan.data.notes[0].id);
    expect(await plan.files[0].blob.text()).toBe("COUNT(*)");
    expect(plan.data.docs[0]).toMatchObject({
      course: "a",
      hash: plan.files[0].hash,
      name: source.name,
    });
    expect(plan.data.notes[0].body).toContain("Bài học.txt · tr. 2");
    expect(data).toEqual(fixture());
    await expect(
      previewPackage(plan.data, pack(request), [attachment]),
    ).rejects.toThrow(/tồn tại/);
  });
  it("keeps a shared source at course level", async () => {
    const { plan } = await previewPackage(
      fixture(),
      pack({
        ...request,
        actions: [
          ...request.actions,
          { ...lesson, title: "Lọc", ref: "$second", source: source.ref },
        ],
      }),
      [attachment],
    );
    expect(plan.data.docs[0].lesson).toBe("");
  });
  it("rejects missing, unrequested, ambiguous, invalid or path-like sources", async () => {
    for (const chosen of [
      [],
      [attachment, attachment],
      [attachment, new File(["x"], "other.txt")],
      [new File([""], source.name)],
      [new File(["y"], "other.txt")],
    ]) {
      await expect(
        previewPackage(fixture(), pack(request), chosen),
      ).rejects.toThrow();
    }
    await expect(
      previewPackage(
        fixture(),
        pack({ ...request, sources: [{ ...source, name: "../Bài học.txt" }] }),
        [attachment],
      ),
    ).rejects.toThrow();
    await expect(
      previewPackage(fixture(), pack(sample), [attachment]),
    ).rejects.toThrow();
  });
});
