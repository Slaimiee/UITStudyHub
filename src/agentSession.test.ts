import { it, expect } from "vitest";
import { blank, type Library } from "./study";
import { handle, tools, type Grant, type Request } from "./agentSession";
const grant: Grant = {
  id: "g",
  course: "a",
  chapters: ["a1"],
  permissions: ["read"],
  auto: false,
  name: "Tester",
};
const lib: Library = {
  ...blank,
  courses: ["a", "b"].map((id) => ({
    id,
    code: id,
    name: id,
    term: "1",
    archived: false,
    chapters: [1, 2].map((n) => ({ id: id + n, name: id + n })),
  })),
  notes: ["a1", "a2", "b1"].map((chapter) => ({
    id: "n" + chapter,
    title: chapter,
    body: chapter,
    chapter,
    position: 0,
    cards: [],
  })),
};
function req(name: string, args: Record<string, unknown> = {}): Request {
  return {
    id: "g",
    request: "r",
    path: "/call",
    body: { name, arguments: args },
  };
}
it("limits reads and disallows stale grants and other workspaces", async () => {
  const out = await handle(lib, grant, req("contents"));
  expect(out.response).toEqual({
    notes: [lib.notes[0]],
    docs: [],
    questions: [],
  });
  await expect(
    handle(lib, { ...grant, id: "new" }, req("contents")),
  ).rejects.toThrow();
  await expect(handle(blank, grant, req("contents"))).rejects.toThrow();
  await expect(
    handle(lib, grant, req("read_file", { id: "foreign" })),
  ).rejects.toThrow();
});
it("enforces actual permissions beyond tool discovery", async () => {
  const writer = { ...grant, permissions: ["lessons"] };
  expect(tools(writer).tools.map((t) => t.name)).toEqual(["outline", "submit"]);
  await expect(handle(lib, writer, req("contents"))).rejects.toThrow();
  const add = req("submit", {
    actions: [{ op: "lesson", title: "L", body: "B", chapter: "a1" }],
  });
  await expect(handle(lib, grant, add)).rejects.toThrow();
  expect((await handle(lib, writer, add)).plan?.data.notes).toHaveLength(4);
  await expect(
    handle(
      lib,
      writer,
      req("submit", { actions: [{ op: "delete", kind: "lesson", id: "na1" }] }),
    ),
  ).rejects.toThrow();
  expect(lib.notes).toHaveLength(3);
});
