import { expect, test } from "vitest";
import { blank } from "./study";
import { wouldEraseRemote } from "./syncGuard";

test("an empty device cannot replace a populated backup even at the same revision", () => {
  const remote = {
    ...blank,
    courses: [
      {
        id: "qa",
        code: "QA",
        name: "Test",
        term: "1",
        chapters: [],
        archived: true,
      },
    ],
  };
  expect(wouldEraseRemote(blank, remote)).toBe(true);
  expect(wouldEraseRemote(remote, remote)).toBe(false);
  expect(wouldEraseRemote(remote, null)).toBe(false);
  expect(wouldEraseRemote(blank, blank)).toBe(false);
});
