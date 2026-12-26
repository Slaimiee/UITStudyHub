import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { legacyDesktopPack } from "./storage";
import { unpack, type Payload } from "./files";
import type { Library } from "./study";
type Hit = { id: string; title: string; snippet: string };
export default function VaultPanel({
  disabled = false,
  open,
  restore,
}: {
  disabled?: boolean;
  open?: (id: string) => void;
  restore?: (data: Library, files: Payload[]) => Promise<void>;
}) {
  const [path, show] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, status] = useState("");
  const [query, queryText] = useState("");
  const [hits, results] = useState<Hit[]>([]);
  const [copy, preview] = useState<Awaited<ReturnType<typeof unpack>>>();
  useEffect(() => {
    void invoke<string>("vault_path")
      .then(show)
      .catch((e) => status(String(e)));
  }, []);
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    status("");
    try {
      await fn();
    } catch (e) {
      status(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="tile stack" aria-label="Kho học tập trên máy">
      <h2>Kho học tập trên máy</h2>
      <p style={{ overflowWrap: "anywhere" }}>{path}</p>
      <small>
        Chọn thư mục trống để tạo kho mới hoặc mở thư mục có study.db. Ứng dụng
        sẽ tải lại. Kho hiện tại vẫn ở vị trí cũ.
      </small>
      <div className="tools">
        <button
          className="outline"
          disabled={busy || disabled}
          onClick={() =>
            run(async () => {
              if (await invoke("vault_choose")) location.reload();
            })
          }
        >
          Chọn thư mục kho
        </button>
        {restore && (
          <button
            className="outline"
            disabled={busy || disabled}
            onClick={() =>
              run(async () => preview(await unpack(await legacyDesktopPack())))
            }
          >
            Xem kho Desktop cũ
          </button>
        )}
      </div>
      {copy && restore && (
        <div className="stack">
          <p>
            {copy.data.courses.length} môn · {copy.data.notes.length} bài ·{" "}
            {copy.files.length} tệp. Nhập sẽ thay toàn bộ nội dung kho đang mở.
            Hãy xuất bản sao kèm tệp trước khi thay.
          </p>
          <div className="tools">
            <button className="outline" onClick={() => preview(undefined)}>
              Hủy
            </button>
            <button
              className="primary"
              disabled={busy || disabled}
              onClick={() => run(() => restore(copy.data, copy.files))}
            >
              Xác nhận thay bằng kho cũ
            </button>
          </div>
        </div>
      )}
      {open && (
        <>
          <form
            className="tools"
            onSubmit={(e) => {
              e.preventDefault();
              void run(async () => {
                const list = await invoke<Hit[]>("vault_search", { query });
                results(list);
                status(
                  list.length
                    ? list.length + " kết quả"
                    : "Không tìm thấy bài phù hợp.",
                );
              });
            }}
          >
            <input
              aria-label="Tìm trong kho"
              placeholder="Tìm trong kho"
              value={query}
              maxLength={150}
              onChange={(e) => {
                queryText(e.target.value);
                results([]);
                status("");
              }}
            />
            <button
              className="primary"
              disabled={busy || disabled || !query.trim()}
            >
              Tìm bài
            </button>
          </form>
          {hits.map((hit) => (
            <button
              className="outline"
              key={hit.id}
              onClick={() => open(hit.id)}
            >
              {hit.title} · {hit.snippet}
            </button>
          ))}
        </>
      )}
      <p role="status">{busy ? "Đang xử lý…" : message}</p>
    </section>
  );
}
