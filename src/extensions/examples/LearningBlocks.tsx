import { useEffect, useId, useRef, useState } from "react";
import Markdown from "react-markdown";
import { z } from "zod";
import type { ExtensionProps } from "../sdk";
import { workloadSchema } from "./models";
import { RoundRobin } from "./RoundRobin";

const line = z.string().trim().min(1).max(180);
const text = z.string().trim().min(1).max(4000);
const question = z
  .strictObject({
    prompt: line,
    options: z.array(line).min(2).max(8),
    answer: z.int().min(0),
    explanation: text,
  })
  .refine(
    (q) =>
      q.answer < q.options.length &&
      new Set(q.options).size === q.options.length,
  );
type Question = z.infer<typeof question>;
const labels = z.array(line).min(1).max(16);
const block = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("markdown"), text }),
  z.strictObject({ type: z.literal("latex"), formula: text.max(500) }),
  z.strictObject({
    type: z.enum(["code", "sql"]),
    source: text,
    language: line.optional(),
  }),
  z.strictObject({ type: z.literal("card"), front: line, back: text }),
  z.strictObject({ type: z.literal("quiz"), question }),
  z.strictObject({
    type: z.literal("exam"),
    questions: z.array(question).min(1).max(40),
  }),
  z.strictObject({
    type: z.literal("map"),
    root: line,
    branches: z
      .array(z.strictObject({ name: line, leaves: labels }))
      .min(1)
      .max(10),
  }),
  z.strictObject({
    type: z.enum(["flow", "timeline", "hints"]),
    steps: labels,
  }),
  z.strictObject({
    type: z.enum(["pdf", "video"]),
    documentId: line.optional(),
  }),
  z.strictObject({
    type: z.literal("chart"),
    values: z
      .array(z.strictObject({ label: line, value: z.number().min(0).max(1e6) }))
      .min(1)
      .max(24),
  }),
  z.strictObject({ type: z.literal("simulation"), work: workloadSchema }),
]);
export const learningSchema = z
  .strictObject({
    blocks: z
      .array(
        z.strictObject({
          id: z.string().regex(/^[a-z][a-z0-9-]{0,49}$/),
          title: line,
          content: block,
        }),
      )
      .min(1)
      .max(40),
  })
  .refine((c) => new Set(c.blocks.map((b) => b.id)).size === c.blocks.length);
type Block = z.infer<typeof block>;
const stateSchema = z.record(z.string(), z.unknown());
const quizState = z.strictObject({
  answers: z.record(z.string(), z.int().min(0).max(7)),
  submitted: z.boolean(),
});

function Equation({ formula }: { formula: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    setError(false);
    const el = ref.current;
    if (el) el.textContent = formula;
    void Promise.all([import("katex"), import("katex/dist/katex.min.css")])
      .then(([{ default: katex }]) => {
        if (active && el)
          katex.render(formula, el, {
            displayMode: true,
            trust: false,
            maxExpand: 200,
            maxSize: 10,
            strict: "error",
            throwOnError: true,
          });
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [formula]);
  return (
    <>
      <div className="ex-scroll" ref={ref} />
      {error && (
        <small role="alert">
          Không thể hiển thị công thức. Kiểm tra cú pháp LaTeX.
        </small>
      )}
    </>
  );
}

function Assessment({
  questions,
  value,
  onChange,
}: {
  questions: Question[];
  value: unknown;
  onChange: ExtensionProps["onChange"];
}) {
  const attempt = quizState.safeParse(value);
  const { answers, submitted } = attempt.success
    ? attempt.data
    : { answers: {} as Record<string, number>, submitted: false };
  const uid = useId();
  const count = questions.filter((q, i) => answers[i] === q.answer).length;
  return (
    <form
      className="ex-test"
      onSubmit={(e) => {
        e.preventDefault();
        onChange({ answers, submitted: true });
      }}
    >
      {questions.map((q, i) => (
        <fieldset key={i} disabled={submitted}>
          <legend>
            {questions.length > 1 ? i + 1 + ". " : ""}
            {q.prompt}
          </legend>
          {q.options.map((option, k) => (
            <label key={k}>
              <input
                type="radio"
                name={uid + "q" + i}
                required
                checked={answers[i] === k}
                onChange={() =>
                  onChange({
                    submitted: false,
                    answers: { ...answers, [i]: k },
                  })
                }
              />
              {option}
            </label>
          ))}
          {submitted && (
            <p>
              {answers[i] === q.answer
                ? "Đúng."
                : "Đáp án đúng là " + q.options[q.answer] + "."}{" "}
              {q.explanation}
            </p>
          )}
        </fieldset>
      ))}
      {!submitted ? (
        <button className="primary" type="submit">
          Nộp bài
        </button>
      ) : (
        <div className="ex-tools">
          <strong role="status">
            Đúng {count}/{questions.length} ·{" "}
            {((count * 10) / questions.length).toFixed(1)}/10
          </strong>
          <button
            className="outline"
            type="button"
            onClick={() => onChange({ answers: {}, submitted: false })}
          >
            Làm lại
          </button>
        </div>
      )}
    </form>
  );
}
function BlockView(props: ExtensionProps & { block: Block }) {
  const { block: b, documents, openDocument, onChange, value } = props;
  const [shown, setShown] = useState(0);
  const [selected, setSelected] = useState(0);
  switch (b.type) {
    case "markdown":
      return (
        <Markdown
          allowedElements={[
            "p",
            "strong",
            "em",
            "code",
            "pre",
            "ol",
            "ul",
            "li",
            "blockquote",
            "br",
            "hr",
            "h3",
            "h4",
          ]}
          unwrapDisallowed
          skipHtml
        >
          {b.text}
        </Markdown>
      );
    case "latex":
      return <Equation formula={b.formula} />;
    case "sql":
    case "code":
      return (
        <>
          <small>
            {b.type === "sql" ? "SQL" : (b.language ?? "Mã nguồn")} · Chỉ đọc
          </small>
          <pre>
            <code>{b.source}</code>
          </pre>
        </>
      );
    case "card":
      return (
        <details>
          <summary>{b.front}</summary>
          <p>{b.back}</p>
        </details>
      );
    case "exam":
    case "quiz":
      return (
        <Assessment
          questions={b.type === "quiz" ? [b.question] : b.questions}
          value={value}
          onChange={onChange}
        />
      );
    case "map":
      return (
        <div className="ex-map">
          <b>{b.root}</b>
          {b.branches.map((branch, i) => (
            <details key={i}>
              <summary>{branch.name}</summary>
              <ul>
                {branch.leaves.map((leaf, j) => (
                  <li key={j}>{leaf}</li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      );
    case "flow":
      return (
        <ol className="ex-flow">
          {b.steps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      );
    case "timeline":
      return (
        <ol className="ex-timeline">
          {b.steps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      );
    case "hints":
      return (
        <>
          <ol aria-live="polite">
            {b.steps.slice(0, shown).map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
          <button
            type="button"
            className="outline"
            onClick={() => setShown(shown >= b.steps.length ? 0 : shown + 1)}
          >
            {shown >= b.steps.length
              ? "Ẩn gợi ý"
              : "Gợi ý " + (shown + 1) + " / " + b.steps.length}
          </button>
        </>
      );
    case "pdf":
    case "video": {
      const type = b.type === "pdf" ? "PDF" : "Video";
      const options = documents.filter((d) => d.type === type);
      const id = typeof value === "string" ? value : b.documentId;
      const doc = options.find((d) => d.id === id);
      if (!openDocument)
        return (
          <p>
            Tiện ích chưa có quyền mở tài liệu. Kiểm tra mục Nguồn và quyền.
          </p>
        );
      if (!options.length)
        return (
          <p>
            Chưa có {type} trong thư viện. Thêm tệp ở mục Thư viện rồi quay lại
            đây để liên kết.
          </p>
        );
      return (
        <div className="ex-tools">
          <label>
            Liên kết {type}
            <select
              name={b.type}
              value={doc?.id ?? ""}
              onChange={(e) => onChange(e.target.value)}
            >
              <option value="">Chọn tệp trong kho</option>
              {options.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={!doc}
            className="outline"
            onClick={() => doc && openDocument(doc.id)}
          >
            Mở {type}
          </button>
        </div>
      );
    }
    case "chart": {
      const peak = Math.max(1, ...b.values.map((point) => point.value));
      const total = b.values.reduce((sum, point) => sum + point.value, 0);
      return (
        <div className="ex-chart">
          {b.values.map((point, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={selected === i}
              onClick={() => setSelected(i)}
            >
              <span>{point.label}</span>
              <meter
                min={0}
                max={peak}
                value={point.value}
                aria-label={point.label}
              />
              <b>{point.value}</b>
            </button>
          ))}
          <p role="status">
            {b.values[selected]?.label} ·{" "}
            {total
              ? (((b.values[selected]?.value ?? 0) * 100) / total).toFixed(1)
              : 0}
            % tổng số
          </p>
        </div>
      );
    }
    case "simulation":
      return <RoundRobin {...props} config={b.work} />;
  }
}

export function LearningBlocks(props: ExtensionProps) {
  const config = learningSchema.safeParse(props.config);
  const restored = stateSchema.safeParse(props.value);
  const values = restored.success ? restored.data : {};
  if (!config.success)
    return (
      <p role="alert">
        Chưa hỗ trợ khối hoặc cấu hình không hợp lệ. Yêu cầu Agent kiểm tra lại
        cấu trúc và đề xuất tiện ích cho khối còn thiếu.
      </p>
    );
  const { blocks } = config.data;
  const tried = blocks.filter(
    (b) => quizState.safeParse(values[b.id]).data?.submitted,
  ).length;
  if (props.compact)
    return (
      <div className="ex21">
        <strong>
          {blocks.length} khối học · {tried} lượt nộp
        </strong>
        <small>
          {blocks
            .slice(0, 3)
            .map((b) => b.title)
            .join(" · ")}
        </small>
      </div>
    );
  return (
    <div className="ex21 ex-blocks">
      {blocks.map(({ id, title, content }, i) => (
        <section key={id}>
          <h3>
            {i + 1}. {title}
          </h3>
          <BlockView
            {...props}
            block={content}
            value={values[id]}
            onChange={(v) => props.onChange({ ...values, [id]: v })}
          />
        </section>
      ))}
    </div>
  );
}
