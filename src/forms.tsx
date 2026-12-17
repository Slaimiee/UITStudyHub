import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  uid,
  parseLibrary,
  maxBytes,
  type Card,
  type Course,
  type Library,
} from "./study";
import { download } from "./useLibrary";
type Close = { close: () => void };
export function Modal({
  title,
  children,
  close,
  submit,
}: Close & {
  title: string;
  children: ReactNode;
  submit: (form: FormData) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog ref={dialog} aria-labelledby="dialogTitle" onCancel={close}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          for (const value of form.values())
            if (!String(value).trim()) {
              setError("Vui lòng nhập đủ thông tin.");
              return;
            }
          submit(form);
        }}
      >
        <h2 id="dialogTitle">{title}</h2>
        {children}
        {error && <p role="alert">{error}</p>}
        <div className="actions">
          <button type="button" onClick={close}>
            Hủy
          </button>
          <button className="primary">Lưu</button>
        </div>
      </form>
    </dialog>
  );
}
export function CourseForm({
  initial,
  close,
  save,
  courses,
}: Close & {
  initial?: Course;
  save: (course: Course) => void;
  courses: Course[];
}) {
  const [error, setError] = useState("");
  return (
    <Modal
      title={initial ? "Sửa môn" : "Thêm môn"}
      close={close}
      submit={(form) => {
        const code = String(form.get("code")).trim().toUpperCase(),
          name = String(form.get("name")).trim(),
          term = String(form.get("term")).trim();
        if (
          courses.some(
            (c) =>
              c.id !== initial?.id &&
              c.code.toUpperCase() === code &&
              c.term.toLowerCase() === term.toLowerCase(),
          )
        ) {
          setError("Mã môn đã có trong kỳ này. Kiểm tra cả mục lưu trữ.");
          return;
        }
        save({
          code,
          name,
          term,
          id: initial?.id ?? uid(),
          archived: false,
          chapters: initial?.chapters ?? [
            { id: uid(), name: String(form.get("chapter")).trim() },
          ],
        });
      }}
    >
      <label>
        Mã môn
        <input
          name="code"
          maxLength={32}
          defaultValue={initial?.code}
          placeholder="IT004"
          required
        />
      </label>
      <label>
        Tên môn
        <input
          name="name"
          maxLength={180}
          defaultValue={initial?.name}
          placeholder="Cơ sở dữ liệu"
          required
        />
      </label>
      <label>
        Năm học và học kỳ
        <input
          name="term"
          maxLength={180}
          defaultValue={initial?.term}
          required
          placeholder="2026–2027 · HK1"
        />
      </label>
      {!initial && (
        <label>
          Chương đầu tiên
          <input
            name="chapter"
            required
            maxLength={180}
            defaultValue="Chương 1"
          />
        </label>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </Modal>
  );
}
export function CardForm({
  close,
  save,
}: Close & { save: (card: Card) => void }) {
  return (
    <Modal
      close={close}
      title="Thêm câu tự hỏi"
      submit={(form) =>
        save({
          id: uid(),
          prompt: String(form.get("prompt")).trim(),
          answer: String(form.get("answer")).trim(),
          attempts: [],
        })
      }
    >
      <label>
        Câu hỏi
        <textarea name="prompt" required rows={3} />
      </label>
      <label>
        Đáp án
        <textarea name="answer" required rows={4} />
      </label>
    </Modal>
  );
}
export function Backup({
  data,
  disabled,
  replace,
}: {
  data: Library;
  disabled: boolean;
  replace: (next: Library) => void;
}) {
  const [pending, preview] = useState<Library>();
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  async function load(file: File) {
    preview(undefined);
    setError("");
    setReading(true);
    try {
      if (file.size > maxBytes) throw Error();
      preview(parseLibrary(JSON.parse(await file.text())));
    } catch {
      setError(
        "Không thể nhập tệp. Kiểm tra định dạng, mã trùng và giới hạn 5 MB. Kho hiện tại vẫn nguyên vẹn.",
      );
    } finally {
      setReading(false);
    }
  }
  return (
    <section className="tile reader stack">
      <h1>Dữ liệu cá nhân</h1>
      <p>
        {data.courses.length} môn · {data.notes.length} bài ·{" "}
        {data.notes.reduce((sum, n) => sum + n.cards.length, 0)} câu hỏi
      </p>
      <p className="sub">
        Lưu trên trình duyệt này. Tệp sao lưu gồm cả môn lưu trữ và lịch sử ôn.
        Tệp không mã hóa, hãy giữ riêng tư.
      </p>
      <button className="primary" onClick={() => download(data)}>
        Xuất bản sao
      </button>
      <label>
        Khôi phục từ tệp JSON
        <input
          ref={input}
          type="file"
          accept=".json"
          disabled={disabled || reading}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void load(file);
          }}
        />
      </label>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {pending && (
        <div className="case stack">
          <h2>
            Xem trước · {pending.courses.length} môn · {pending.notes.length}{" "}
            bài
          </h2>
          <p>
            {pending.notes
              .slice(0, 3)
              .map((n) => n.title)
              .join(" · ")}
          </p>
          <p>
            Nhập sẽ thay toàn bộ kho trên máy. Nên xuất bản sao trước khi xác
            nhận.
          </p>
          <div className="actions">
            <button
              onClick={() => {
                preview(undefined);
                if (input.current) input.current.value = "";
              }}
            >
              Hủy
            </button>
            <button
              className="primary"
              disabled={disabled}
              onClick={() => replace(pending)}
            >
              Xác nhận thay thế
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
