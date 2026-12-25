import { useState } from "react";
import { simulate, simTasks, hints, type Frame } from "./simTasks";
import "./simLab.css";

const complexity: Record<string, string> = {
  sort: "Với n phần tử, dừng sớm cho Θ(n) khi đã tăng dần. Trường hợp xấu nhất Θ(n²), tối đa n(n−1)/2 lần so sánh.",
  tree: "Chèn một khóa mất O(h) với h là chiều cao cây, tối đa O(n) khi cây lệch. Duyệt tiền tự mất Θ(n).",
  graph:
    "BFS dùng danh sách kề mất O(V + E) với V đỉnh và E cạnh. Chỉ duyệt những đỉnh đi tới được từ đỉnh xuất phát.",
};

function Diagram({ frame }: { frame: Frame }) {
  const { cells, positions, edges, focus } = frame;
  const points = cells.map((id, i) => {
    const angle = (2 * Math.PI * i) / cells.length - Math.PI / 2;
    const point = positions?.get(id);
    return {
      id,
      x: point ? 22 + point[0] * 40 : 118 + 94 * Math.sin(angle),
      y: point ? 22 + point[1] * 44 : 118 + 94 * Math.cos(angle),
    };
  });
  const width = positions ? cells.length * 40 + 4 : 236;
  const height = positions ? Math.max(...points.map((p) => p.y)) + 22 : 236;
  return (
    <svg
      width={width}
      height={height}
      viewBox={"0 0 " + width + " " + height}
      role="img"
      aria-label={
        (positions ? "Gốc " + cells[0] + ". Cạnh cha con" : "Đồ thị vô hướng") +
        " · " +
        edges?.map(([a, b]) => a + " đến " + b).join(", ")
      }
    >
      {edges?.map(([a, b], i) => {
        const p = points.find((v) => v.id === a)!,
          q = points.find((v) => v.id === b)!;
        return a === b ? (
          <circle
            key={i}
            cx={p.x}
            cy={p.y + 16}
            r={7}
            fill="none"
            stroke="var(--mut)"
          />
        ) : (
          <line
            key={i}
            x1={p.x}
            x2={q.x}
            y1={p.y}
            y2={q.y}
            stroke="var(--mut)"
            strokeWidth="2"
          />
        );
      })}
      {points.map(({ id, x, y }) => (
        <g key={id}>
          <circle
            cx={x}
            cy={y}
            r="16"
            stroke="var(--blue)"
            fill={focus?.includes(id) ? "var(--blue)" : "var(--paper)"}
          />
          <text
            x={x}
            y={y + 5}
            fill={focus?.includes(id) ? "var(--paper)" : "var(--ink)"}
            textAnchor="middle"
          >
            {id}
          </text>
        </g>
      ))}
    </svg>
  );
}

function Snapshot({ frame, mode }: { frame: Frame; mode: string }) {
  if (frame.timeline)
    return (
      <div>
        Biểu đồ Gantt
        <div className="simGantt">
          {frame.timeline.map(({ id, start, end }) => (
            <span key={start} style={{ flexGrow: end - start }}>
              {id ? "P" + id : "Rảnh"}
              <br />
              {start}–{end}
            </span>
          ))}
        </div>
      </div>
    );
  if (mode === "deadlock")
    return (
      <div className="simCells">
        {frame.edges?.map(([a, b]) => (
          <span key={a} className={frame.focus?.includes(a) ? "current" : ""}>
            P{a} → P{b}
            {frame.focus?.includes(a) ? " · kẹt" : ""}
          </span>
        ))}
      </div>
    );
  if (frame.edges) return <Diagram frame={frame} />;
  return (
    <div className="simCells">
      {frame.cells.map((value, i) => (
        <span key={i} className={frame.focus?.includes(i) ? "current" : ""}>
          {value}
        </span>
      ))}
    </div>
  );
}

export default function SimLab({
  kind,
  mode,
}: {
  kind: string;
  mode?: string;
}) {
  const task = simTasks(kind).find((q) => q.mode === mode) ?? simTasks(kind)[0];
  const [input, setInput] = useState(task?.input ?? "");
  const [step, setStep] = useState(0);
  if (!task) return null;
  const key = task.mode;
  let frames: Frame[] = [],
    error = "";
  try {
    frames = simulate(key, input);
  } catch (e) {
    error = String((e as Error).message);
  }
  const frame = frames[step];
  function change(value: string) {
    setInput(value);
    setStep(0);
  }
  return (
    <section className="simLab">
      <h3>Mô phỏng trên web · {task.title}</h3>
      <label>
        Dữ liệu thử
        <input
          maxLength={96}
          value={input}
          onChange={(e) => change(e.target.value)}
          aria-invalid={!!error}
        />
      </label>
      <small>{hints[key]} Đối chiếu bài làm vẫn dùng bộ mẫu.</small>
      <div className="simControls">
        <button type="button" onClick={() => change(task.input)}>
          Đặt lại mẫu
        </button>
        <button
          type="button"
          disabled={!step}
          onClick={() => setStep(step - 1)}
        >
          Bước trước
        </button>
        <button
          className="current"
          type="button"
          disabled={step >= frames.length - 1}
          onClick={() => setStep(step + 1)}
        >
          Bước tiếp
        </button>
        <button
          type="button"
          disabled={step >= frames.length - 1}
          onClick={() => setStep(frames.length - 1)}
        >
          Đến cuối
        </button>
      </div>
      {frame && <Snapshot frame={frame} mode={key} />}
      <p role="status">
        {error
          ? "Dữ liệu chưa hợp lệ. " + error
          : frame &&
            "Bước " + (step + 1) + "/" + frames.length + " · " + frame.note}
      </p>
      {complexity[key] && <small>Độ phức tạp · {complexity[key]}</small>}
    </section>
  );
}
