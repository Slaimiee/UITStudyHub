import { pack, unpack, saveFile, type Payload } from "./files";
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
import {
  additionalChapters,
  profileSchema,
  sameOffering,
  templates,
  toolLabels,
  tools,
  type CourseProfile,
} from "./courseProfile";
import "./courseProfile.css";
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
  const [profile, setProfile] = useState(
    () => initial?.profile ?? profileSchema.parse({}),
  );
  const template = templates[profile.template];
  const [courseCode, codeInput] = useState(initial?.code ?? "");
  const [courseName, nameInput] = useState(initial?.name ?? "");

  const [append, setAppend] = useState(false);
  const extra = additionalChapters(profile.template, initial?.chapters ?? []);
  return (
    <Modal
      title={initial ? "Sửa môn" : "Thêm môn"}
      close={close}
      submit={(form) => {
        const code = String(form.get("code")).trim().toUpperCase(),
          name = String(form.get("name")).trim(),
          term = String(form.get("term")).trim();
        const nextProfile = {
          ...profile,
          className: profile.className.trim(),
          year: profile.year.trim(),
        };
        if (
          courses.some(
            (c) =>
              c.id !== initial?.id &&
              sameOffering(c, { code, term, profile: nextProfile }),
          )
        ) {
          setError(
            "Mã môn và lớp đã có trong kỳ này. Kiểm tra cả mục lưu trữ.",
          );
          return;
        }
        save({
          ...initial,
          profile: nextProfile,
          code,
          name,
          term,
          id: initial?.id ?? uid(),
          archived: initial?.archived ?? false,
          chapters: initial
            ? [
                ...initial.chapters,
                ...(append ? extra.map((name) => ({ id: uid(), name })) : []),
              ]
            : [
                { id: uid(), name: String(form.get("chapter")).trim() },
                ...template.chapters
                  .slice(1)
                  .map((name) => ({ id: uid(), name })),
              ],
        });
      }}
    >
      <label>
        Mã môn
        <input
          name="code"
          maxLength={32}
          value={courseCode}
          onChange={(e) => codeInput(e.target.value)}
          placeholder="IT004"
          required
        />
      </label>
      <label>
        Tên môn
        <input
          name="name"
          maxLength={180}
          value={courseName}
          onChange={(e) => nameInput(e.target.value)}
          placeholder="Cơ sở dữ liệu"
          required
        />
      </label>
      <label>
        Học kỳ
        <input
          name="term"
          maxLength={180}
          defaultValue={initial?.term}
          required
          placeholder="HK1"
        />
      </label>
      <div className="courseFields">
        <label>
          Năm học
          <input
            value={profile.year}
            maxLength={180}
            placeholder="2026–2027"
            onChange={(e) => setProfile({ ...profile, year: e.target.value })}
          />
        </label>
        <label>
          Lớp học phần
          <input
            value={profile.className}
            maxLength={180}
            placeholder="IT004.Q11"
            onChange={(e) =>
              setProfile({ ...profile, className: e.target.value })
            }
          />
        </label>
      </div>
      <label>
        Mẫu môn học
        <select
          value={profile.template}
          onChange={(e) => {
            setAppend(false);
            const next = e.target.value as CourseProfile["template"];
            if (!initial) {
              const old = template.label.split(" · "),
                parts = templates[next].label.split(" · ");
              if (
                !courseCode ||
                courseCode === old[0] ||
                (courseCode === "IT004" && profile.template === "database")
              )
                codeInput(
                  next.startsWith("it")
                    ? parts[0]
                    : next === "database"
                      ? "IT004"
                      : "",
                );
              if (!courseName || courseName === old.at(-1))
                nameInput(
                  next === "custom"
                    ? ""
                    : next.startsWith("it")
                      ? parts[1]
                      : templates[next].label,
                );
            }
            setProfile({
              ...profile,
              template: e.target.value as CourseProfile["template"],
            });
          }}
        >
          {Object.entries(templates).map(([id, t]) => (
            <option key={id} value={id}>
              {t.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Công cụ thực hành
        <select
          value={profile.lab ?? ""}
          onChange={(e) =>
            setProfile({
              ...profile,
              lab: (e.target.value || undefined) as CourseProfile["lab"],
            })
          }
        >
          <option value="">Theo mẫu hoặc mã môn</option>
          {Object.entries(templates)
            .filter(([id]) => id !== "programming")
            .map(([id, t]) => (
              <option key={id} value={id}>
                {t.label}
              </option>
            ))}
        </select>
      </label>
      {initial && (
        <small>
          Đổi công cụ vẫn giữ bài làm và lịch sử. Chọn lại công cụ cũ để tiếp
          tục.
        </small>
      )}
      {initial ? (
        <>
          <small>Đổi mẫu vẫn giữ các chương, bài và kết quả đã lưu.</small>
          {extra.length > 0 && profile.template !== "custom" && (
            <div className="courseTools">
              <label>
                <input
                  type="checkbox"
                  checked={append}
                  onChange={(e) => setAppend(e.target.checked)}
                />
                Thêm chương còn thiếu gồm {extra.join(", ")}
              </label>
            </div>
          )}
        </>
      ) : (
        <label>
          Chương đầu tiên
          <input
            key={profile.template}
            name="chapter"
            required
            maxLength={180}
            defaultValue={template.chapters[0]}
          />
          {template.chapters.length > 1 && (
            <small>
              Các chương tiếp theo gồm {template.chapters.slice(1).join(", ")}.
            </small>
          )}
        </label>
      )}
      <fieldset className="courseTools">
        <legend>Công cụ trong môn</legend>
        {tools.map((tool) => (
          <label key={tool}>
            <input
              type="checkbox"
              checked={profile.tools.includes(tool)}
              onChange={(e) =>
                setProfile({
                  ...profile,
                  tools: e.target.checked
                    ? [...profile.tools, tool]
                    : profile.tools.filter((t) => t !== tool),
                })
              }
            />
            {toolLabels[tool]}
          </label>
        ))}
      </fieldset>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </Modal>
  );
}
export function CardForm({
  excerpt,
  close,
  save,
}: Close & { excerpt: string; save: (card: Card) => void }) {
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
        <textarea defaultValue={excerpt} name="answer" required rows={4} />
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
  replace: (next: Library, files: Payload[]) => Promise<void>;
}) {
  const [files, setFiles] = useState<Payload[]>([]);
  const [pending, preview] = useState<Library>();
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  async function load(file: File) {
    preview(undefined);
    setError("");
    setReading(true);
    try {
      setFiles([]);
      if (file.name.endsWith(".uitpack")) {
        const copy = await unpack(file);
        setFiles(copy.files);
        preview(copy.data);
        return;
      }
      if (file.size > maxBytes) throw Error();
      preview(parseLibrary(JSON.parse(await file.text())));
    } catch {
      setError(
        "Không thể nhập tệp. Kiểm tra định dạng, mã trùng hoặc tệp bị hỏng. Kho hiện tại vẫn nguyên vẹn.",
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
        {import.meta.env.MODE === "desktop"
          ? "Lưu trên máy này."
          : "Lưu trên trình duyệt này."}{" "}
        Tệp sao lưu gồm cả môn lưu trữ và lịch sử ôn. Tệp không mã hóa, hãy giữ
        riêng tư.
      </p>
      <button className="primary" onClick={() => download(data)}>
        {data.docs.some((d) => d.hash)
          ? "Xuất JSON (không kèm tệp)"
          : "Xuất bản sao"}
      </button>
      <button
        className="outline"
        disabled={disabled || reading}
        onClick={async () => {
          setReading(true);
          setError("");
          try {
            saveFile(await pack(data), "UITStudyHub.uitpack");
          } catch {
            setError(
              "Không thể tạo bản sao. Kiểm tra tệp nguồn và dung lượng.",
            );
          } finally {
            setReading(false);
          }
        }}
      >
        Xuất toàn bộ kèm tệp
      </button>
      <small>
        Chọn .uitpack để chuyển thiết bị. JSON chỉ khôi phục được khi các tệp
        gốc đã có trong kho.
      </small>
      <label>
        Khôi phục từ JSON hoặc .uitpack
        <input
          ref={input}
          type="file"
          accept=".json,.uitpack"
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
            bài · {files.length} tệp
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
              onClick={async () => {
                setError("");
                try {
                  await replace(pending, files);
                } catch (e) {
                  setError(
                    e instanceof Error ? e.message : "Khôi phục thất bại.",
                  );
                }
              }}
            >
              Xác nhận thay thế
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
