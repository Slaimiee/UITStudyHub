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

import { connectionState } from "./agentConnections";
it("distinguishes waiting, live, lost and reconnected without rotating a grant", () => {
  expect(connectionState(null, 50000)).toBe("Chưa kết nối");
  expect(connectionState(100, 45099)).toBe("Đã kết nối");
  expect(connectionState(100, 45100)).toBe("Đã mất tín hiệu");
  expect(connectionState(47000, 47001)).toBe("Đã kết nối");
});
import { describeFailure } from "./agentConnections";
it("separates rejected credentials, busy and ambiguous timeouts", () => {
  expect(describeFailure(401)).toContain("Token");
  expect(describeFailure(409)).toContain("Kho bận");
  expect(describeFailure(504)).toContain("nhật ký");
});
