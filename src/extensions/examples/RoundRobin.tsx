import { useState } from "react";
import type { ExtensionProps } from "../sdk";
import {
  answerMatches,
  simulate,
  workloadSchema,
  type Workload,
} from "./models";

export const baseline: Workload = {
  quantum: 2,
  processes: [
    { name: "P1", arrival: 0, burst: 5 },
    { name: "P2", arrival: 1, burst: 3 },
    { name: "P3", arrival: 2, burst: 1 },
  ],
};
const numbered = (work: Workload) =>
  work.processes.map((r) => ({
    name: r.name,
    arrival: String(r.arrival),
    burst: String(r.burst),
  }));

export function RoundRobin({
  config,
  compact,
  value,
  onChange,
}: ExtensionProps) {
  const spec = workloadSchema.safeParse(
    Object.keys(config).length ? config : baseline,
  );
  if (!spec.success)
    return (
      <p role="alert">
        Kiểm tra Quantum và dữ liệu tiến trình trong gói IT007.
      </p>
    );
  const restored = workloadSchema.safeParse(value);
  return (
    <Processor
      key={JSON.stringify(spec.data)}
      initial={restored.success ? restored.data : spec.data}
      compact={compact}
      onChange={onChange}
      defaultWork={spec.data}
    />
  );
}
function Processor({
  initial,
  defaultWork,
  onChange,
  compact,
}: {
  initial: Workload;
  defaultWork: Workload;
  onChange: ExtensionProps["onChange"];
  compact: boolean;
}) {
  const [rows, setRows] = useState(() => numbered(initial));
  const [q, setQ] = useState(initial.quantum);
  const [step, setStep] = useState(0);
  const [practice, setPractice] = useState(false);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<boolean | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [hint, setHint] = useState(false);
  const [saved, setSaved] = useState(false);
  const current = compact ? numbered(initial) : rows;
  const parsed = workloadSchema.safeParse({
    quantum: compact ? initial.quantum : q,
    processes: current.map((p) => ({
      name: p.name,
      arrival: p.arrival === "" ? NaN : Number(p.arrival),
      burst: Number(p.burst),
    })),
  });
  const work = parsed.success ? parsed.data : null;
  const sim = work ? simulate(work) : null;
  const sel = sim?.slices[step];
  function clear() {
    setStep(0);
    setFeedback(null);
    setRevealed(false);
    setAnswer("");
    setHint(false);
    setSaved(false);
  }
  if (compact)
    return (
      <div className="ex21">
        <strong>
          {initial.processes.length} tiến trình · Quantum {initial.quantum}
        </strong>
        <p>
          Thời gian CPU {initial.processes.reduce((sum, p) => sum + p.burst, 0)}{" "}
          đơn vị. Tự tính thời gian chờ rồi đối chiếu với sơ đồ Gantt.
        </p>
      </div>
    );
  return (
    <div className="ex21">
      <div className="ex-tools">
        <button
          type="button"
          aria-pressed={!practice}
          onClick={() => {
            clear();
            setPractice(false);
          }}
        >
          Mô phỏng
        </button>
        <button
          type="button"
          aria-pressed={practice}
          onClick={() => {
            clear();
            setPractice(true);
          }}
        >
          Tự giải
        </button>
      </div>
      <label>
        Quantum · {q} đơn vị thời gian
        <input
          aria-label="Quantum"
          name="quantum"
          type="range"
          min="1"
          max="30"
          value={q}
          onChange={(e) => {
            setQ(Number(e.target.value));
            clear();
          }}
        />
      </label>
      <div className="ex-scroll">
        <table>
          <caption>Tiến trình theo thứ tự ưu tiên khi cùng lúc đến</caption>
          <thead>
            <tr>
              <th scope="col">Tên</th>
              <th scope="col">Đến</th>
              <th scope="col">CPU</th>
              <th scope="col">Gỡ</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {(["name", "arrival", "burst"] as const).map((field, j) => (
                  <td key={field}>
                    <input
                      name={field + i}
                      aria-label={["Tên", "Đến", "CPU"][j] + " dòng " + (i + 1)}
                      type={j ? "number" : "text"}
                      maxLength={8}
                      min={j === 1 ? 0 : 1}
                      max={j === 1 ? 120 : 60}
                      value={r[field]}
                      onChange={(e) => {
                        setRows(
                          rows.map((p, index) =>
                            i === index ? { ...p, [field]: e.target.value } : p,
                          ),
                        );
                        clear();
                      }}
                    />
                  </td>
                ))}
                <td>
                  <button
                    type="button"
                    disabled={rows.length === 1}
                    aria-label={"Gỡ dòng " + (i + 1)}
                    onClick={() => {
                      setRows(rows.filter((_, k) => i !== k));
                      clear();
                    }}
                  >
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="ex-tools">
        <button
          className="outline"
          type="button"
          disabled={rows.length === 8}
          onClick={() => {
            const name = Array.from(
              { length: 8 },
              (_, i) => "P" + (i + 1),
            ).find((n) => !rows.some((r) => r.name === n))!;
            setRows([...rows, { name, arrival: "0", burst: "1" }]);
            clear();
          }}
        >
          Thêm tiến trình
        </button>
        <button
          type="button"
          disabled={!work}
          onClick={() => {
            if (work) {
              onChange(work);
              setSaved(true);
            }
          }}
        >
          Lưu bảng
        </button>
        <button
          type="button"
          onClick={() => {
            setRows(numbered(defaultWork));
            setQ(defaultWork.quantum);
            clear();
          }}
        >
          Đặt lại
        </button>
        {saved && <span role="status">Đã gửi bảng để lưu</span>}
      </div>
      {!sim ? (
        <p role="alert">
          Tên không trùng, bắt đầu bằng chữ cái Latin, tối đa 8 ký tự. Nhập số
          nguyên cho lúc đến (0–120) và thời gian CPU (1–60).
        </p>
      ) : (
        <>
          <small>
            Tiến trình mới đến ở cuối Quantum được xếp trước tiến trình vừa
            nhường CPU. Chi phí chuyển ngữ cảnh bằng 0.
          </small>
          {practice && (
            <form
              className="ex-editor"
              onSubmit={(ev) => {
                ev.preventDefault();
                setFeedback(answerMatches(answer, sim.meanWaiting));
              }}
            >
              <label>
                Thời gian chờ trung bình là bao nhiêu?
                <input
                  name="mean-wait"
                  type="text"
                  inputMode="decimal"
                  placeholder="Làm tròn 2 chữ số thập phân"
                  required
                  value={answer}
                  onChange={(e) => {
                    setAnswer(e.target.value);
                    setFeedback(null);
                  }}
                />
              </label>
              <div className="ex-tools">
                <button type="submit" className="primary">
                  Chấm bài
                </button>
                <button
                  type="button"
                  aria-expanded={hint}
                  onClick={() => setHint(!hint)}
                >
                  Gợi ý
                </button>
                {feedback !== null && (
                  <button type="button" onClick={() => setRevealed(true)}>
                    Xem lời giải
                  </button>
                )}
              </div>
              {hint && (
                <p>
                  Mỗi tiến trình chờ tổng cộng bằng thời điểm hoàn tất trừ lúc
                  đến và thời gian dùng CPU. Lấy trung bình các kết quả.
                </p>
              )}
              {feedback !== null && (
                <strong role="status">
                  {feedback
                    ? "Chính xác."
                    : "Chưa đúng. Kiểm tra thứ tự vào hàng đợi và thử lại."}
                </strong>
              )}
            </form>
          )}
          {(!practice || revealed) && (
            <>
              <h3>Biểu đồ Gantt · {sim.slices.length} khoảng</h3>
              <div
                className="ex-scroll"
                tabIndex={0}
                role="region"
                aria-label="Biểu đồ Gantt"
              >
                <div className="ex-gantt">
                  {sim.slices.map((s, i) => (
                    <button
                      key={s.start}
                      type="button"
                      aria-pressed={step === i}
                      data-color={rows.findIndex((r) => r.name === s.name) % 3}
                      style={{ width: Math.max(82, (s.end - s.start) * 42) }}
                      onClick={() => setStep(i)}
                    >
                      <b>{s.name ?? "Rỗi"}</b>
                      <span>
                        {s.start}–{s.end}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              {sel && (
                <div className="ex-editor">
                  <div className="ex-tools">
                    <button
                      type="button"
                      disabled={step === 0}
                      onClick={() => setStep(step - 1)}
                    >
                      Bước trước
                    </button>
                    <strong>
                      {step + 1} / {sim.slices.length}
                    </strong>
                    <button
                      type="button"
                      disabled={step >= sim.slices.length - 1}
                      onClick={() => setStep(step + 1)}
                    >
                      Bước sau
                    </button>
                  </div>
                  <div aria-live="polite">
                    {sel.name ? sel.name + " dùng CPU" : "CPU rỗi"} từ{" "}
                    {sel.start} đến {sel.end}. Hàng đợi sau bước này ·{" "}
                    {sel.queue.join(" → ") || "Trống"}
                  </div>
                </div>
              )}
              <div className="ex-scroll">
                <table>
                  <caption>Thời gian theo tiến trình</caption>
                  <thead>
                    <tr>
                      <th>Tên</th>
                      <th>Hoàn tất</th>
                      <th>Lưu lại</th>
                      <th>Chờ</th>
                      <th>Đáp ứng</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sim.results.map((r) => (
                      <tr key={r.name}>
                        <th scope="row">{r.name}</th>
                        <td>{r.completion}</td>
                        <td>{r.turnaround}</td>
                        <td>{r.waiting}</td>
                        <td>{r.response}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>
                Chờ trung bình = (
                {sim.results.map((r) => r.waiting).join(" + ")}) / {rows.length}{" "}
                = <strong>{sim.meanWaiting.toFixed(2)}</strong>
              </p>
            </>
          )}
        </>
      )}
    </div>
  );
}
