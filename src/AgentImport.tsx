import { useRef, useState } from "react";
import { previewPackage } from "./agentPackage";
import type { Library } from "./study";
import type { Payload } from "./files";

const example = {
  version: 1,
  courseCode: "IT004",
  actions: [
    { op: "chapter", ref: "$ch", name: "Luyện SQL từ chat" },
    {
      op: "lesson",
      ref: "$lesson",
      chapter: "$ch",
      title: "Đếm dữ liệu",
      body: "COUNT(*) đếm số dòng. COUNT(cot) chỉ đếm các dòng mà cot khác NULL.",
    },
    {
      op: "card",
      lesson: "$lesson",
      prompt: "COUNT(cot) có đếm NULL không?",
      answer: "Không.",
    },
  ],
};
type Preview = Awaited<ReturnType<typeof previewPackage>> & {
  base: Library;
  raw: string;
};
export default function AgentImport({
  data,
  disabled,
  save,
}: {
  data: Library;
  disabled: boolean;
  save: (d: Library, f: Payload[], audit?: string) => Promise<void>;
}) {
  const [view, setView] = useState<Preview>();
  const [message, status] = useState("");
  const [working, setWorking] = useState(false);
  const gate = useRef(false);
  async function run(work: () => Promise<void>) {
    if (gate.current) return;
    gate.current = true;
    setWorking(true);
    status("");
    try {
      await work();
    } catch (e) {
      status(
        e instanceof Error && e.message.length < 240
          ? e.message
          : "Không thể nhập. Kiểm tra mã môn, cấu trúc và nội dung trùng.",
      );
    } finally {
      gate.current = false;
      setWorking(false);
    }
  }
  const target = data.courses.find((c) => c.id === view?.course);
  return (
    <details>
      <summary>Nhập từ chat bằng tệp .uitagent</summary>
      <div className="stack">
        <p>
          Dùng khi chat không gọi được MCP. Chọn tệp JSON tối đa 2 MiB để xem
          trước. Chỉ thêm nội dung mới sau khi bạn xác nhận.
        </p>
        <details>
          <summary>Mẫu yêu cầu cho Instant</summary>
          <p>
            Hãy chuyển tài liệu tôi gửi thành một tệp JSON UTF-8 có đuôi
            .uitagent theo mẫu sau. Thay mã môn, tên chương và nội dung cho
            đúng. Dùng mã tham chiếu riêng cho từng bài. Ghi nguồn trong bài nếu
            có. Không chứa token hoặc tệp nhúng. Nếu có tệp gốc, thêm trường{" "}
            <code>{'"sources":[{"name":"slide.pdf","ref":"$src"}]'}</code> ở cấp
            ngoài cùng, thay slide.pdf bằng đúng tên tệp. Trong bài dùng{" "}
            <code>{'"source":"$src"'}</code> và thêm trường page khi biết số
            trang.
          </p>
          <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
            {JSON.stringify(example, null, 2)}
          </pre>
        </details>
        <label>
          Chọn một gói .uitagent và các tệp nguồn được liệt kê trong gói (nếu
          có). Chọn cùng lúc, tối đa 20 tệp nguồn và tổng 64 MiB.
          <input
            type="file"
            multiple
            disabled={disabled || working}
            onChange={(e) => {
              const chosen = Array.from(e.target.files ?? []);
              const packages = chosen.filter((x) =>
                /\.uitagent$/i.test(x.name),
              );
              const f = packages[0];
              e.target.value = "";
              if (!chosen.length) return;
              setView(undefined);
              if (packages.length !== 1) {
                status("Cần chọn đúng một tệp .uitagent.");
                return;
              }
              void run(async () => {
                const result = await previewPackage(
                  data,
                  f,
                  chosen.filter((x) => x !== f),
                );
                setView({ ...result, base: data, raw: await f.text() });
              });
            }}
          />
        </label>
        {view && (
          <>
            <strong>
              {target?.code} · {target?.name} · {view.plan.summary.length} thay
              đổi
            </strong>
            <ul>
              {view.plan.summary.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
            <details>
              <summary>Xem toàn bộ nội dung</summary>
              <pre
                style={{
                  whiteSpace: "pre-wrap",
                  overflowWrap: "anywhere",
                  maxHeight: 320,
                  overflow: "auto",
                }}
              >
                {view.raw}
              </pre>
            </details>
            {data !== view.base && (
              <p role="alert">Kho đã thay đổi. Chọn lại tệp để xem trước.</p>
            )}
            <div className="actions">
              <button
                className="outline"
                disabled={working}
                onClick={() => {
                  setView(undefined);
                  status("");
                }}
              >
                Hủy
              </button>
              <button
                className="primary"
                disabled={disabled || working || data !== view.base || !target}
                onClick={() =>
                  void run(async () => {
                    await save(
                      view.plan.data,
                      view.plan.files,
                      "Gói .uitagent · " +
                        target?.code +
                        " · " +
                        view.plan.summary.join(" / ").slice(0, 1300),
                    );
                    setView(undefined);
                    status(
                      "Đã nhập. Mở Nhật ký thay đổi dữ liệu để xem đợt vừa ghi. Nếu cần hoàn tác, hãy tắt Agent trước.",
                    );
                  })
                }
              >
                Xác nhận nhập
              </button>
            </div>
          </>
        )}
        <p role="status">{message}</p>
      </div>
    </details>
  );
}
