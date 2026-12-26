import { expect, it } from "vitest";
import { liveClients } from "./agentConnections";
it("refreshes one process and expires inactive connections independently", () => {
  const initial = liveClients([], 0, 10);
  const two = liveClients(initial, 1000, 20);
  const refreshed = liveClients(two, 12000, 10);
  expect(refreshed.map((c) => c.pid)).toEqual([10, 20]);
  expect(liveClients(refreshed, 46000)).toEqual([{ pid: 10, seen: 12000 }]);
  expect(liveClients(refreshed, 57000)).toEqual([]);
});
it("ignores untrusted labels and malformed IDs", () => {
  for (const pid of ["token", 0, -1, NaN, 2.5, 2 ** 32, null])
    expect(liveClients([], 0, pid)).toEqual([]);
});
