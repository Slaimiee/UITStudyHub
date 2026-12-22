import { useState } from "react";
import { closure, classify, type StudyPack } from "./studyPack";
import "./itTheory.css";

function Calculator({ pack }: { pack: StudyPack }) {
  const [seed, setSeed] = useState("");
  const { value, steps } = closure(seed, pack);
  return (
    <fieldset>
      <legend>Thử đổi tập X trên R và F ở trên</legend>
      {Array.from(pack.attributes, (x) => (
        <label key={x}>
          <input
            type="checkbox"
            checked={seed.includes(x)}
            onChange={() =>
              setSeed(
                seed.includes(x)
                  ? seed.replace(x, "")
                  : [...seed, x].sort().join(""),
              )
            }
          />
          {x}
        </label>
      ))}
      <p aria-live="polite">
        ({seed || "∅"})⁺ = {value || "∅"} · {classify(seed, pack)}
        <br />
        {steps.join(", ") || "Không thêm được thuộc tính."}
      </p>
    </fieldset>
  );
}

function Impact({ pack }: { pack: StudyPack }) {
  return (
    <table>
      <caption>Thao tác cần kiểm tra theo bảng</caption>
      <thead>
        <tr>
          <th>Bảng</th>
          <th>INSERT</th>
          <th>UPDATE</th>
          <th>DELETE</th>
        </tr>
      </thead>
      <tbody>
        {pack.impact.map((row, i) => (
          <tr key={i}>
            {row.map((v, j) => (
              <td key={j}>{v}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function ITTheory({
  topic,
  pack,
}: {
  topic?: string;
  pack: StudyPack;
}) {
  const { theoryTopics } = pack;
  const initial =
    theoryTopics.find((t) => t.title === topic) ?? theoryTopics[0];
  return (
    <section className="itTheory" key={initial.title}>
      <h3>Chuyên đề lý thuyết</h3>
      {theoryTopics.map((t) => (
        <details key={t.title} name="it004-theory" open={t === initial}>
          <summary>{t.title}</summary>
          <small>
            {t.title === "ERD" ? "Bổ sung" : "Trọng tâm"} · {t.source}
          </small>
          {t.title === "CHECK và TRIGGER" && (
            <p>
              <strong>Bổ sung</strong> · Ví dụ TRIGGER minh họa cách xử lý nhiều
              dòng.
            </p>
          )}
          <p>{t.text}</p>
          {t.title === "Ràng buộc toàn vẹn" && <Impact pack={pack} />}
          <pre>{t.example}</pre>
          {t.title === "Bao đóng và khóa" && <Calculator pack={pack} />}
        </details>
      ))}
    </section>
  );
}
