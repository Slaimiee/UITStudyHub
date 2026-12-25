import { useState } from "react";
import { uid, type Library, type Course } from "./study";
import { diagnosticSummary } from "./diagnostic";
import { packSchema, compareTsv, type StudyPack } from "./studyPack";
import { prepare, saveFile, type Payload } from "./files";
import ITTheory from "./ITTheoryPanel";
import type { LabRecord } from "./labProgress";
import "./smart.css";
import "./itLab.css";
function download(name: string, body: string) {
  saveFile(
    new Blob(["\uFEFF", body], { type: "text/plain;charset=utf-8" }),
    name + ".sql",
  );
}
export type Props = {
  data: Library;
  course: Course;
  topic?: string;
  update: (c: Course) => void;
  go: (s: "diagnostic" | "studio") => void;
  save: (data: Library, f: Payload[]) => Promise<void>;
};
export default function ITLab(props: Props) {
  const [notice, say] = useState("");
  if (props.course.pack)
    return <Loaded {...props} bundle={props.course.pack} />;
  return (
    <section className="tile stack smart">
      <h1>Phòng thực hành IT004</h1>
      <p>
        Chọn gói IT004.study.json của bạn. Gói được lưu trong sổ môn học và đi
        cùng sổ khi bạn đồng bộ. Web không thực thi nội dung SQL.
      </p>
      <label>
        Nạp gói riêng IT004
        <input
          type="file"
          accept=".json"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              if (f.size > 1024 * 1024) throw Error();
              const pack = packSchema.parse(JSON.parse(await f.text()));
              await props.save(
                { ...props.data, courses: [{ ...props.course, pack }] },
                [],
              );
            } catch {
              say(
                "Không thể lưu gói. Kiểm tra phiên bản, nội dung và dung lượng trống.",
              );
            }
          }}
        />
      </label>
      <p role="status">{notice}</p>
    </section>
  );
}
function Loaded({
  bundle,
  data,
  course,
  topic,
  update,
  go,
  save,
}: Props & { bundle: StudyPack }) {
  const { sqlTables, sqlExercises, blankSql, schemaSql, dataSql, testSql } =
    bundle;
  const itPapers = (source: string) =>
    bundle.papers.map((p) => ({
      ...p,
      items: p.items.map((q) => ({ ...q, source })),
    }));

  const summary = diagnosticSummary(course, data);
  const labs = course.labs ?? [];
  const [selected, pick] = useState(sqlExercises[0].id),
    [view, set] = useState(topic ? "Lý thuyết" : "Luyện SQL"),
    [lesson, read] = useState(topic),
    [busy, lock] = useState(false),
    [msg, say] = useState("");
  const q = sqlExercises.find((x) => x.id === selected)!;
  const record: LabRecord = labs.find((r) => r.id === selected) ?? {
    id: selected,
    draft: "",
    result: "",
    history: [],
  };
  const last = record.history.at(-1);
  function patch(change: Partial<LabRecord>) {
    update({
      ...course,
      labs: [
        ...labs.filter((r) => r.id !== selected),
        { ...record, ...change },
      ],
    });
  }
  function check() {
    const result = compareTsv(q, record.result);
    patch({
      history: [
        ...record.history,
        {
          at: Date.now(),
          draft: record.draft,
          result: record.result,
          version: "IT004 sales v1 · TSV",
          passed: result.ok,
          errors: result.errors,
        },
      ],
    });
  }
  const state = (id: string) => labs.find((r) => r.id === id)?.history.at(-1);
  const done = sqlExercises.filter((x) => state(x.id)?.passed).length;
  const route = sqlExercises
    .filter((x) => !state(x.id)?.passed)
    .sort((a, b) => Number(!!state(b.id)) - Number(!!state(a.id)));
  const pack = itPapers("");
  const added = pack.every((p) =>
    course.studio?.papers.some((x) => x.id === p.id),
  );
  async function install() {
    if (added) {
      go("studio");
      return;
    }
    lock(true);
    try {
      const id = uid(),
        papers = itPapers(id)
          .filter((p) => !course.studio?.papers.some((x) => x.id === p.id))
          .map((p) => ({ ...p, created: Date.now() }));
      const segments = pack.map((p) => ({
        section: p.title,
        text: [
          p.title,
          ...p.items.map((q) =>
            [q.code, q.prompt, q.starter, q.evidence].join("\n"),
          ),
        ].join("\n\n"),
      }));
      const name = "IT004-practice-v1.txt",
        file = await prepare(
          new Blob([segments.map((s) => s.text).join("\n\n")]),
          name,
        );
      const { blob, ...meta } = file;
      const studio = course.studio ?? { papers: [], runs: [] };
      await save(
        {
          ...data,
          courses: [
            {
              ...course,
              studio: { ...studio, papers: [...studio.papers, ...papers] },
            },
          ],
          docs: [
            ...data.docs,
            {
              id,
              ...meta,
              name,
              title: "IT004 · Bộ đề luyện",
              source: "UITStudyHub · Tự biên v1",
              course: course.id,
              rights: "Cá nhân",
              url: "",
              page: 1,
              start: 0,
              end: 0,
              resume: 0,
              lesson: "",
              memo: "",
              index: { version: "IT004-v1", kind: "Bài tập", segments },
            },
          ],
        },
        [file],
      );
      go("studio");
    } catch (e) {
      say(String(e).slice(0, 180));
    } finally {
      lock(false);
    }
  }
  return (
    <section className="smart itLab stack">
      <div className="tile stack">
        <div className="tools">
          <h1>Thực hành cơ sở dữ liệu</h1>
          <button className="outline" onClick={() => go("diagnostic")}>
            Chẩn đoán 25 phút
          </button>
        </div>
        <strong>Tiến độ SQL · {done}/21 bài đạt</strong>
        <progress max={21} value={done} />
        <div className="tools">
          {summary.weak.map((t) => (
            <button
              key={t}
              className="outline"
              onClick={() => {
                read(t);
                set("Lý thuyết");
              }}
            >
              Ôn · {t}
            </button>
          ))}
          {route[0] && (
            <button
              className="primary"
              onClick={() => {
                set("Luyện SQL");
                pick(route[0].id);
              }}
            >
              Tiếp tục · {route[0].id}
            </button>
          )}
        </div>
      </div>
      <div className="tools">
        {["Luyện SQL", "Lý thuyết", "Đề tham chiếu", "Báo cáo lab"].map((t) => (
          <button
            key={t}
            aria-pressed={view === t}
            className={view === t ? "primary" : "outline"}
            onClick={() => set(t)}
          >
            {t}
          </button>
        ))}
      </div>
      {view === "Lý thuyết" ? (
        <ITTheory pack={bundle} key={lesson} topic={lesson} />
      ) : view === "Đề tham chiếu" ? (
        <div className="tile stack">
          <p>
            Đề tự soạn dựa trên chủ đề trong học liệu. Đề 302 dành 15 phút tạo
            bảng, 15 phút ràng buộc, 35 phút truy vấn và 10 phút rà soát.
          </p>
          {pack.map((p) => (
            <div key={p.id}>
              <strong>{p.title}</strong>
              <p>
                {p.minutes} phút ·{" "}
                {p.items.map((x) => x.weight + " điểm").join(" / ")}
              </p>
            </div>
          ))}
          <button className="primary" disabled={busy} onClick={install}>
            {added ? "Mở đề đã lưu" : "Thêm 4 đề vào môn"}
          </button>
          {msg && <p role="alert">{msg}</p>}
        </div>
      ) : view === "Báo cáo lab" ? (
        <div className="tile stack">
          <h2>Kết quả lần gần nhất</h2>
          {[...new Set(sqlExercises.map((t) => t.group))].map((g) => {
            const group = sqlExercises.filter((x) => x.group === g);
            return (
              <div key={g}>
                <strong>
                  {g} · {group.filter((x) => state(x.id)?.passed).length}/
                  {group.length}
                </strong>
                <div className="tools">
                  {group.map((x) => (
                    <button
                      key={x.id}
                      onClick={() => {
                        pick(x.id);
                        set("Luyện SQL");
                      }}
                    >
                      {x.id} ·{" "}
                      {!state(x.id)
                        ? "Chưa làm"
                        : state(x.id)?.passed
                          ? "Đạt"
                          : "Cần ôn"}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <>
          <details className="tile">
            <summary>Chuẩn bị SQL Server 2022 và SSMS</summary>
            <ol>
              <li>
                Mở cửa sổ truy vấn mới trong SSMS, kết nối môi trường thực hành
                riêng. Dùng cùng cửa sổ cho toàn bộ bài.
              </li>
              <li>
                Chạy lần lượt lược đồ, dữ liệu rồi kiểm thử ngoài giao dịch. Các
                bảng tạm có tiền tố #, đóng kết nối sẽ mất dữ liệu mẫu.
              </li>
              <li>
                Viết và chạy truy vấn trong SSMS. Chọn bảng kết quả, dùng Copy
                with Headers rồi dán bên dưới. Nếu kết quả rỗng, chỉ dán hàng
                tiêu đề.
              </li>
            </ol>
            <div className="tools">
              {[
                ["01-luoc-do", schemaSql],
                ["02-du-lieu", dataSql],
                ["03-kiem-thu", testSql],
                ["04-bai-lam", blankSql],
              ].map(([name, sql]) => (
                <button
                  className="outline"
                  key={name}
                  onClick={() => download(name, sql)}
                >
                  {name}.sql
                </button>
              ))}
            </div>
          </details>
          <article key={selected} className="tile stack">
            <label>
              Bài SQL
              <select value={selected} onChange={(e) => pick(e.target.value)}>
                {[...new Set(sqlExercises.map((x) => x.group))].map((g) => (
                  <optgroup label={g} key={g}>
                    {sqlExercises
                      .filter((x) => x.group === g)
                      .map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.id} · {x.prompt.slice(0, 55)}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <h2>
              {q.id} · {q.group}
            </h2>
            <p>{q.prompt}</p>
            <small>
              Bài tự soạn · Gói riêng IT004 ·{" "}
              {q.ordered
                ? "Kiểm tra đúng thứ tự dòng"
                : "Chấp nhận thứ tự dòng bất kỳ"}
            </small>
            <details>
              <summary>Lược đồ, khóa và dữ liệu</summary>
              <div className="igrid">
                {sqlTables.map((t) => (
                  <div key={t.name}>
                    <strong>{t.name}</strong>
                    <p>{t.keys}</p>
                    <table>
                      <tbody>
                        {t.tsv.split("\n").map((row, r) => (
                          <tr key={r}>
                            {row
                              .split("\t")
                              .map((v, c) =>
                                r ? <td key={c}>{v}</td> : <th key={c}>{v}</th>,
                              )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            </details>
            <label>
              Nháp T-SQL
              <textarea
                rows={5}
                maxLength={30000}
                value={record.draft}
                onChange={(e) => patch({ draft: e.target.value })}
              />
            </label>
            <button
              className="outline"
              onClick={() => download(q.id, record.draft)}
            >
              Tải bài làm SQL
            </button>
            <label>
              Kết quả SSMS (TSV gồm tên cột)
              <textarea
                maxLength={30000}
                rows={4}
                value={record.result}
                onChange={(e) => patch({ result: e.target.value })}
              />
            </label>
            <p>
              Web chỉ so sánh bảng kết quả trên dữ liệu mẫu. Truy vấn được chạy
              trong SSMS.
            </p>
            <button
              className="primary"
              disabled={!record.result.trim()}
              onClick={check}
            >
              Kiểm tra kết quả
            </button>
            {last &&
              last.result === record.result &&
              last.draft === record.draft && (
                <div role="status">
                  {last.passed
                    ? "Đạt trên bộ dữ liệu mẫu"
                    : last.errors.map((e, i) => <p key={i}>{e}</p>)}
                </div>
              )}
            <details>
              <summary>Lịch sử · {record.history.length} lượt</summary>
              {record.history
                .slice()
                .reverse()
                .map((a, i) => (
                  <details key={i}>
                    <summary>
                      {new Date(a.at).toLocaleString("vi-VN")} ·{" "}
                      {a.passed ? "Đạt" : "Cần sửa"}
                    </summary>
                    <pre>
                      {a.draft}
                      {"\n"}
                      {a.result}
                    </pre>
                    {a.errors.join(" ")}
                  </details>
                ))}
            </details>
            <details>
              <summary>Xem đáp án và bảng kỳ vọng</summary>
              <pre>{q.answer}</pre>
              <pre>{q.expected}</pre>
              <button onClick={() => download(q.id + "-dap-an", q.answer)}>
                Tải đáp án
              </button>
            </details>
          </article>
        </>
      )}
    </section>
  );
}
