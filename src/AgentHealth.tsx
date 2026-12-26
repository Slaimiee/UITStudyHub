import { useEffect, useState, useRef, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { describeFailure, type Health } from "./agentConnections";

export function useAgentHealth(
  id: string | undefined,
  state: string,
  port: number | undefined,
) {
  const [health, setHealth] = useState<Health | null>(null);
  const [entries, setEntries] = useState<{ at: number; text: string }[]>([]);
  const latest = useRef(0);
  const [checked, setChecked] = useState<number | null>(null);
  const record = useCallback((text: string, at = Date.now()) => {
    setEntries((rows) => [...rows.slice(-59), { at, text }]);
    void invoke("agent_profiles", {
      action: "event",
      id: "",
      input: { at, text },
    }).catch(() =>
      setEntries((rows) => [
        ...rows.slice(-59),
        {
          at: Date.now(),
          text: "Không lưu được sự kiện vào nhật ký trên máy.",
        },
      ]),
    );
  }, []);
  const check = useCallback(
    async (manual = false) => {
      if (!id) return;
      const seq = ++latest.current;
      try {
        const next = await invoke<Health>("agent_health", { id });
        if (seq !== latest.current) return;
        setHealth(next);
        if (manual) setChecked(Date.now());
        if (manual)
          record(
            next.listening
              ? "Cổng đang mở. Kiểm tra này không tạo kết nối MCP."
              : "Không tìm thấy cổng đang mở.",
          );
      } catch {
        if (seq === latest.current) {
          setHealth({ listening: null, errors: [] });
          if (manual) record("Không kiểm tra được cổng.");
        }
      }
    },
    [id, record],
  );
  useEffect(() => {
    setHealth(null);
    setChecked(null);
    if (!id) return;
    record("Mở phiên trên cổng " + port);
    void check();
    const timer = setInterval(() => void check(), 5000);
    return () => {
      ++latest.current;
      clearInterval(timer);
    };
  }, [id, port, check, record]);
  const last = useRef(0);
  useEffect(() => {
    if (!id) {
      last.current = 0;
      return;
    }
    for (const e of health?.errors ?? []) {
      if (e.at <= last.current) continue;
      record(describeFailure(e.code), e.at);
      last.current = e.at;
    }
  }, [health, id, record]);
  useEffect(() => {
    if (id && state !== "Chưa kết nối") record(state + " · Cổng " + port);
  }, [id, state, port, record]);
  const listening = health?.listening;
  useEffect(() => {
    if (id && listening === false)
      record("Cổng đã đóng. Thu hồi và mở lại phiên.");
    if (id && listening === null) record("Không kiểm tra được cổng trên máy.");
  }, [id, listening, record]);
  return {
    health,
    check,
    record,
    entries,
    checked,
    restoreHistory: setEntries,
  };
}

export function ConnectionHistory({
  entries,
}: {
  entries: { at: number; text: string }[];
}) {
  return (
    <details>
      <summary>Nhật ký kết nối ({entries.length})</summary>
      <small>
        Giữ tối đa 60 sự kiện gần nhất của kho trên máy này. Không ghi token hay
        nội dung bài học.
      </small>
      <ol>
        {[...entries]
          .sort((a, b) => b.at - a.at)
          .map(({ at, text }, i) => (
            <li key={i}>
              {new Date(at).toLocaleString("vi-VN")} · {text}
            </li>
          ))}
      </ol>
    </details>
  );
}
