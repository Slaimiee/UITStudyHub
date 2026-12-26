export type Connection = { pid: number; seen: number };
export function liveClients(rows: Connection[], now: number, pid?: unknown) {
  const live = rows.filter((row) => now - row.seen < 45000);
  if (
    typeof pid !== "number" ||
    !Number.isSafeInteger(pid) ||
    pid <= 0 ||
    pid > 0xffffffff
  )
    return live.length === rows.length ? rows : live;
  const next = { pid, seen: now };
  if (live.some((row) => row.pid === pid))
    return live.map((row) => (row.pid === pid ? next : row));
  return [...live.slice(-119), next];
}

export function connectionState(lastSeen: number | null, now: number) {
  if (lastSeen === null) return "Chưa kết nối";
  return now - lastSeen < 45000 ? "Đã kết nối" : "Đã mất tín hiệu";
}
