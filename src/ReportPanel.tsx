import { useState } from "react";
import type { Library } from "./study";
import { reportFor } from "./reports";
import "./reports.css";

function Ratio({
  label,
  value,
  total,
}: {
  label: string;
  value: number;
  total: number;
}) {
  return (
    <div className="reportMetric">
      <div>
        <span>{label}</span>
        <strong>
          {total
            ? value +
              " / " +
              total +
              " · " +
              Math.round((value / total) * 100) +
              "%"
            : "Chưa có dữ liệu"}
        </strong>
      </div>
      {total > 0 && <progress aria-label={label} value={value} max={total} />}
    </div>
  );
}
export function Reports({ data }: { data: Library }) {
  const [course, setCourse] = useState("");
  const report = reportFor(data, course);
  return (
    <div className="studyReports stack">
      <div className="pageTitle">
        <h1>Báo cáo học tập</h1>
        <label>
          Môn học và học kỳ
          <select value={course} onChange={(e) => setCourse(e.target.value)}>
            <option value="">Tất cả học kỳ</option>
            {data.courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.name} · {c.term}
                {c.archived ? " (đã lưu trữ)" : ""}
              </option>
            ))}
          </select>
        </label>
      </div>
      <section className="tile stack">
        <h2>Tiến độ sổ tay</h2>
        <div className="reportPair">
          <Ratio
            label="Bài đã đọc"
            value={report.read}
            total={report.lessons}
          />
          <Ratio
            label="Câu tự đánh giá đã nhớ"
            value={report.remembered}
            total={report.cards}
          />
        </div>
        <p className="sub">
          Mỗi bài chỉ tính một lần. Mỗi câu tự hỏi dùng kết quả tự chấm gần
          nhất.
        </p>
      </section>
      <div className="reportPair">
        <section className="tile stack">
          <h2>Tỷ lệ đúng theo chương</h2>
          <p className="sub">
            Số câu đúng trên tổng câu ở các lượt đã nộp. Câu bỏ trống vẫn tính
            vào mẫu số. Câu thuộc nhiều chương được tính một lần trong từng
            chương.
          </p>
          {report.history.length ? (
            report.chapters.map((row, i) => (
              <Ratio
                key={i}
                label={row.title}
                value={row.correct}
                total={row.total}
              />
            ))
          ) : (
            <p>Chưa có lượt thi đã nộp.</p>
          )}
        </section>
        <section className="tile stack">
          <h2>So sánh các lượt thi</h2>
          <p className="sub">
            Đối chiếu từng đề đã chốt theo thời gian nộp. Mức thay đổi tính theo
            số câu đúng so với lần trước.
          </p>
          {!report.history.length && (
            <p>Hoàn thành một đề có đáp án chính thức để xem kết quả.</p>
          )}
          {report.history.map((exam) => (
            <article key={exam.id}>
              <h3>{exam.title}</h3>
              <small>{exam.course}</small>
              {exam.rows.map((row, i) => {
                const diff = i ? row.correct - exam.rows[i - 1].correct : 0;
                return (
                  <div className="reportTry" key={row.id}>
                    <span>
                      Lượt {i + 1}
                      <small>{new Date(row.at).toLocaleString("vi-VN")}</small>
                    </span>
                    <strong>
                      {row.correct} / {exam.total}
                    </strong>
                    {i > 0 && (
                      <span
                        className={
                          "badge " +
                          (diff > 0 ? "jade" : diff < 0 ? "amber" : "")
                        }
                      >
                        {diff === 0
                          ? "Không đổi"
                          : (diff > 0 ? "+" : "") + diff + " câu"}
                      </span>
                    )}
                  </div>
                );
              })}
            </article>
          ))}
        </section>
      </div>
      <section className="tile stack">
        <h2>Phạm vi của {report.papers} đề đã chốt</h2>
        <p className="sub">
          Trạng thái đáp án tính theo từng câu trong đề. Tần suất chủ đề tính
          theo số đề có chủ đề đó, dù lặp lại nhiều lần trong một đề.
        </p>
        <div className="tools">
          {Object.entries(report.keys).map(([label, count]) => (
            <span key={label} className="badge">
              {label} · {count} câu
            </span>
          ))}
        </div>
        {report.papers ? (
          report.topics.map((t) => (
            <Ratio
              key={t.title}
              label={t.title}
              value={t.count}
              total={report.papers}
            />
          ))
        ) : (
          <p>Chốt đề trong ngân hàng đề để xem độ phủ chủ đề.</p>
        )}
      </section>
    </div>
  );
}
