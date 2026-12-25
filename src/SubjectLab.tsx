import { lazy, useState } from "react";
import type { Props } from "./ITLab";
import { subject, taskKind, templates } from "./subjects";
import { recordFor, withRecord, evaluateLab } from "./labTasks";
import { cppTasks } from "./cppTasks";
import { simTasks } from "./simTasks";
import { extraTasks } from "./extraTasks";
import { saveFile } from "./files";
import "./smart.css";
const Database = lazy(() => import("./ITLab"));
const Cpp = lazy(() => import("./CppLab"));
const Sim = lazy(() => import("./SimLab"));
const Extra = lazy(() => import("./ExtraLab"));
const download = (s: string, name: string) =>
  saveFile(new Blob([s], { type: "text/plain;charset=utf-8" }), name);
export default function SubjectLab(props: Props) {
  const kind = taskKind(subject(props.course));
  return kind === "database" ? (
    <Database {...props} />
  ) : (
    <Practice key={props.course.id + ":" + kind} {...props} />
  );
}
function Practice({ course, update }: Props) {
  const kind = taskKind(subject(course));
  const cpp = kind === "it001" || kind === "it002",
    sim = kind === "it003" || kind === "it007";
  const tasks = (cpp ? cppTasks : sim ? simTasks : extraTasks)(kind);
  const [index, set] = useState(0);
  const [error, warn] = useState("");
  const q = tasks[index];
  if (!q) return <p>Chưa có bài thực hành cho công cụ này.</p>;
  const r = recordFor(course, kind, q);
  const last = r.history.at(-1);
  const check = (self?: boolean) => {
    try {
      update(withRecord(course, evaluateLab(r, q, self)));
      warn("");
    } catch (e) {
      warn((e as Error).message);
    }
  };
  return (
    <section
      className="smart stack"
      style={{ minWidth: 0, overflowWrap: "anywhere" }}
    >
      <h2>{templates[kind].label}</h2>
      {kind === "it007" && (
        <div className="tools">
          {["OsxsIX2zUng", "alhqYSJTDzw", "J2SDv8kKkq4"].map((id, i) => (
            <a
              key={id}
              href={"https://www.youtube.com/watch?v=" + id}
              target="_blank"
              rel="noreferrer"
            >
              Video Hệ điều hành {i + 1} ↗
            </a>
          ))}
        </div>
      )}
      <label>
        Bài thực hành
        <select
          value={index}
          onChange={(e) => {
            set(Number(e.target.value));
            warn("");
          }}
        >
          {tasks.map((t, i) => (
            <option key={t.id} value={i}>
              {t.title}
            </option>
          ))}
        </select>
      </label>
      <p>{q.prompt}</p>
      {q.input && (
        <div>
          Dữ liệu mẫu<pre style={{ whiteSpace: "pre-wrap" }}>{q.input}</pre>
        </div>
      )}
      <div className="tools">
        <button
          className="outline"
          onClick={() => download(q.starter, q.filename)}
        >
          Tải {q.filename}
        </button>
        {q.input && (
          <button
            className="outline"
            onClick={() => download(q.input, "input.txt")}
          >
            Tải đầu vào
          </button>
        )}
      </div>
      {cpp ? (
        <Cpp kind={kind} />
      ) : sim ? (
        <Sim key={q.id} kind={kind} mode={q.mode} />
      ) : (
        <Extra key={q.id} kind={kind} mode={q.mode} />
      )}
      {(["draft", "result"] as const).map((k) => (
        <label key={k}>
          {k === "draft" ? "Bài làm nháp" : "Kết quả của bạn"}
          <textarea
            rows={k === "draft" ? 6 : 3}
            maxLength={30000}
            value={r[k]}
            onChange={(e) => {
              warn("");
              update(withRecord(course, { ...r, [k]: e.target.value }));
            }}
          />
        </label>
      ))}
      <div className="tools">
        <button
          className="outline"
          disabled={!r.draft}
          onClick={() => download(r.draft, q.filename)}
        >
          Tải bài làm
        </button>
        {q.expected ? (
          <button className="primary" onClick={() => check()}>
            So với dữ liệu mẫu
          </button>
        ) : (
          <>
            <button className="primary" onClick={() => check(true)}>
              Tự đánh giá đạt
            </button>
            <button className="outline" onClick={() => check(false)}>
              Cần ôn thêm
            </button>
          </>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      <p role="status">
        {last &&
          "Lần " +
            r.history.length +
            " · " +
            (last.passed ? "Đạt" : last.errors.join(" "))}
      </p>
      <details>
        <summary>
          {q.expected ? "Xem đáp án mẫu và giải thích" : "Tiêu chí tự đánh giá"}
        </summary>
        <pre style={{ whiteSpace: "pre-wrap" }}>{q.expected}</pre>
        {q.explanation}
      </details>
      <details>
        <summary>Lịch sử bài này ({r.history.length})</summary>
        {r.history
          .slice()
          .reverse()
          .map((h, i) => (
            <details key={i}>
              <summary>
                {new Date(h.at).toLocaleString("vi-VN")} ·{" "}
                {h.passed ? "Đạt" : "Cần ôn thêm"}
              </summary>
              <pre style={{ whiteSpace: "pre-wrap" }}>
                {[h.version, h.draft, h.result, ...h.errors].join("\n")}
              </pre>
            </details>
          ))}
      </details>
    </section>
  );
}
