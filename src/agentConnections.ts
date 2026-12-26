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
export type Health = {
  listening: boolean | null;
  errors: { at: number; code: number }[];
};
export function describeFailure(code: number) {
  const messages: Record<number, string> = {
    400: "Yêu cầu không đúng định dạng",
    401: "Token bị từ chối",
    403: "Kiểm tra quyền và phạm vi truy cập",
    408: "Quá thời gian nhận yêu cầu",
    409: "Kho bận hoặc đang chờ duyệt",
    413: "Yêu cầu quá lớn",
    429: "Quá nhiều yêu cầu",
    503: "Desktop chưa sẵn sàng",
    504: "Quá thời gian phản hồi. Kiểm tra nhật ký trước khi gửi lại",
  };
  return (
    "HTTP " + code + " · " + (messages[code] ?? "Không xử lý được yêu cầu")
  );
}
