import { useEffect, useRef, useState } from "react";
import { createRepository } from "./storage";
import type { Library } from "./study";
import type { Payload } from "./files";

export function useLibrary() {
  const [repo] = useState(() => createRepository());
  const [data, setData] = useState<Library>();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const generation = useRef(0);
  const currentGeneration = generation.current;
  const revision = useRef(0);
  const pending = useRef<Library | undefined>(undefined);
  const writing = useRef(false);
  const timer = useRef<number>(0);

  // One writer per tab. Coalesce keystrokes while a transaction is pending.
  async function flush() {
    clearTimeout(timer.current);
    if (writing.current || !pending.current) return;
    writing.current = true;
    try {
      while (pending.current) {
        const next: Library = pending.current;
        const saved = await repo.save(next, revision.current);
        revision.current = saved.revision;
        if (pending.current === next) pending.current = undefined;
      }
      setError("");
    } catch (e) {
      setError(
        e instanceof Error && e.name === "Error"
          ? e.message
          : "Không thể lưu. Kiểm tra dung lượng và tải bản nháp trước khi rời trang.",
      );
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }
  function change(next: Library, delay = 0) {
    generation.current++;
    pending.current = next;
    setData(next);
    setSaving(true);
    clearTimeout(timer.current);
    if (delay) timer.current = window.setTimeout(flush, delay);
    else void flush();
  }
  useEffect(() => {
    repo
      .load()
      .then((state) => {
        revision.current = state.revision;
        setData(state.data);
      })
      .catch(() =>
        setError(
          "Không đọc được dữ liệu. Kiểm tra quyền lưu trữ trước khi tải lại. Không xóa dữ liệu trình duyệt.",
        ),
      );
    function leave(event: BeforeUnloadEvent) {
      if (pending.current) {
        void flush();
        event.preventDefault();
        event.returnValue = true;
      }
    }
    function hidden() {
      if (document.hidden) void flush();
    }
    window.addEventListener("beforeunload", leave);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      void flush();
      window.removeEventListener("beforeunload", leave);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, []);
  async function transact(
    next: Library,
    files: Payload[] = [],
    audit?: string,
  ) {
    if (
      writing.current ||
      pending.current ||
      generation.current !== currentGeneration
    )
      throw Error("Hãy đợi lưu xong trước khi nhập.");
    writing.current = true;
    setImporting(true);
    setSaving(true);
    try {
      const state = await repo.save(next, revision.current, files, audit);
      revision.current = state.revision;
      generation.current++;
      setData(state.data);
      setError("");
    } finally {
      writing.current = false;
      setImporting(false);
      setSaving(false);
    }
  }
  return { data, error, saving, change, flush, transact, importing };
}
export function download(data: Library) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download =
    "uit-" + new Date().toISOString().slice(0, 10) + ".studyhub.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
