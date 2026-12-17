import { useEffect, useRef, useState } from "react";
import { activeNotes, courseFor, type Library, type Lesson } from "./study";
import { normalizeSearch } from "./searchIndex";
export function QuickFind({
  data,
  open,
  source,
}: {
  data: Library;
  open: (n: Lesson) => void;
  source: (id: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [query, set] = useState("");
  const [expanded, toggle] = useState(false);
  function show() {
    set("");
    toggle(true);
    ref.current?.showModal();
  }
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        show();
      }
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);
  const rows = expanded
    ? [
        ...activeNotes(data).map((n) => ({
          title: n.title,
          kind: "Bài học · " + courseFor(data, n).code,
          go: () => open(n),
        })),
        ...data.docs
          .filter((d) =>
            data.courses.some((c) => !c.archived && c.id === d.course),
          )
          .map((d) => ({
            title: d.title,
            kind: "Tài liệu · " + d.type,
            go: () => source(d.id),
          })),
      ].filter((x) =>
        normalizeSearch(x.title + " " + x.kind).includes(
          normalizeSearch(query),
        ),
      )
    : [];
  return (
    <>
      <button
        className="finder"
        aria-label="Tìm nhanh"
        aria-keyshortcuts="Control+k Meta+k"
        onClick={show}
      >
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <circle cx="10" cy="10" r="7" />
          <path d="M15 15l6 6" />
        </svg>
        <span>Tìm nhanh</span>
        <kbd>Ctrl K</kbd>
      </button>
      <dialog
        className="quick"
        ref={ref}
        onClose={() => toggle(false)}
        aria-label="Tìm nhanh"
      >
        <div className="row">
          <input
            aria-label="Tên bài hoặc tài liệu"
            type="search"
            autoFocus
            placeholder="Tìm bài học, tài liệu…"
            value={query}
            onChange={(e) => set(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && rows[0]) {
                ref.current?.close();
                rows[0].go();
              }
            }}
          />
          <button onClick={() => ref.current?.close()}>Đóng</button>
        </div>
        <small role="status">
          {rows.length
            ? rows.length + " kết quả"
            : "Không tìm thấy trong các môn đang học."}
        </small>
        {rows.slice(0, 40).map((r, i) => (
          <button
            className="pick"
            key={i}
            onClick={() => {
              ref.current?.close();
              r.go();
            }}
          >
            {r.title}
            <small>{r.kind}</small>
          </button>
        ))}
        {rows.length > 40 && (
          <small>Đang hiện 40 kết quả đầu. Hãy nhập thêm từ khóa.</small>
        )}
      </dialog>
    </>
  );
}
