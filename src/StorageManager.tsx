import { useState } from "react";
import { formatBytes, type Stored } from "./files";
import { threshold, estimate, bucketLimit, type Resource } from "./resources";
import type { Library } from "./study";
import "./manager.css";

const number = (n: number) =>
  n.toLocaleString("vi-VN", { maximumFractionDigits: 4 });
const sum = (files: Stored[]) => files.reduce((s, f) => s + f.size, 0);
function Meter({
  label,
  value,
  limit,
  format,
}: {
  label: string;
  value: number;
  limit: number;
  format: (n: number) => string;
}) {
  const level = threshold((100 * value) / limit);
  return (
    <div className="usageMeter">
      <div>
        <b>{label}</b>
        <span>
          {format(value)} / {format(limit)}
        </span>
      </div>
      <progress aria-label={label} value={Math.min(value, limit)} max={limit} />
      <div>
        <small>Còn {format(Math.max(0, limit - value))}</small>
        {level > 0 && (
          <strong>
            {level === 100 ? "Hết hạn mức" : "Đã đạt mốc " + level + "%"}
          </strong>
        )}
      </div>
    </div>
  );
}
function Forecast({ bytes }: { bytes: number }) {
  const [gb, setGb] = useState<string>();
  const [writes, setWrites] = useState("0");
  const [reads, setReads] = useState("0");
  const [egress, setEgress] = useState("0");
  const [rate, setRate] = useState("0.0185");
  const size = gb ?? String(Math.ceil(bytes / 1e5) / 1e4);
  const inputs = [size, writes, reads, egress];
  const valid =
    inputs.every(
      (n) =>
        n !== "" &&
        Number.isFinite(+n) &&
        +n >= 0 &&
        +n <= Number.MAX_SAFE_INTEGER,
    ) &&
    Number.isInteger(+writes) &&
    Number.isInteger(+reads);
  const costs = estimate(+size, +writes, +reads, +rate);
  return (
    <section className="tile stack">
      <h3>Dự toán R2 Standard</h3>
      <p className="sub">
        Mô phỏng một tháng, không kết nối Cloudflare. Nhập tổng mức dùng giả
        định của cả tài khoản, gồm cả bản sao. Dung lượng ban đầu lấy từ tệp cục
        bộ.
      </p>
      <div className="usageGrid">
        <label>
          Dung lượng (GB-tháng)
          <input
            type="number"
            min="0"
            step="any"
            value={size}
            onChange={(e) => setGb(e.target.value)}
          />
        </label>
        <label>
          Đơn giá (USD/GB-tháng)
          <select value={rate} onChange={(e) => setRate(e.target.value)}>
            <option value="0.0185">0,0185 · Mức mới 2027</option>
            <option value="0.015">0,015 · Mức 2026</option>
          </select>
        </label>
        <label>
          Lượt ghi và liệt kê (A)
          <input
            type="number"
            min="0"
            value={writes}
            onChange={(e) => setWrites(e.target.value)}
          />
        </label>
        <label>
          Lượt đọc (B)
          <input
            type="number"
            min="0"
            value={reads}
            onChange={(e) => setReads(e.target.value)}
          />
        </label>
        <label>
          Truyền ra trực tiếp (GB)
          <input
            type="number"
            min="0"
            step="any"
            value={egress}
            onChange={(e) => setEgress(e.target.value)}
          />
        </label>
        <div className="case" role="status">
          {valid ? (
            <>
              <small>Ước tính trước thuế</small>
              <h3>{number(costs)} USD/tháng</h3>
            </>
          ) : (
            "Nhập số không âm và số lượt nguyên."
          )}
        </div>
      </div>
      {valid && (
        <>
          <Meter
            label="Dung lượng miễn phí"
            value={Math.ceil(+size)}
            limit={10}
            format={(n) => number(n) + " GB"}
          />
          <Meter
            label="Thao tác A"
            value={+writes}
            limit={1e6}
            format={number}
          />
          <Meter
            label="Thao tác B"
            value={+reads}
            limit={1e7}
            format={number}
          />
          <small>
            Truyền ra trực tiếp {number(+egress)} GB được miễn phí. Dung lượng
            làm tròn lên theo GB, thao tác theo triệu lượt. Chưa tính dịch vụ
            trung gian.
          </small>
        </>
      )}
    </section>
  );
}
export function StorageManager({
  data,
  files,
  remove,
}: {
  data: Library;
  files: Stored[];
  remove: (hash: string) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const groups = new Map<string, Resource[]>(),
    byType = new Map<string, number>();
  const sizes = new Map(files.map((f) => [f.hash, f.size]));
  const byCourse = new Map<string, Set<string>>();
  for (const doc of data.docs) {
    if (!doc.hash) continue;
    const rows = groups.get(doc.hash) ?? [];
    rows.push(doc);
    groups.set(doc.hash, rows);
    const keys = byCourse.get(doc.course) ?? new Set<string>();
    keys.add(doc.hash);
    byCourse.set(doc.course, keys);
  }
  for (const f of files) byType.set(f.type, (byType.get(f.type) ?? 0) + f.size);
  const used = sum(files),
    orphans = files.filter((f) => !groups.has(f.hash));
  const dupes = files.filter((f) => (groups.get(f.hash)?.length ?? 0) > 1);
  const missing = data.docs.filter((d) => d.hash && !sizes.has(d.hash));
  const lessons = new Map(data.notes.map((n) => [n.id, n.title]));
  const courses = new Map(
    data.courses.map((c) => [
      c.id,
      [c.code, c.name, c.term].filter(Boolean).join(" · "),
    ]),
  );
  async function clean(file: Stored) {
    if (
      !window.confirm(
        "Xóa vĩnh viễn tệp " +
          file.hash.slice(0, 12) +
          "… (" +
          formatBytes(file.size) +
          ") khỏi máy? Hãy kiểm tra bản sao trước khi xóa.",
      )
    )
      return;
    setBusy(true);
    try {
      await remove(file.hash);
      setMessage("Đã xóa tệp không còn tham chiếu.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Không thể xóa tệp.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="storageManager stack">
      <section className="tile stack">
        <div className="pageTitle">
          <h2>Dung lượng trên máy</h2>
          <span className="badge jade">0 USD/tháng</span>
        </div>
        {import.meta.env.MODE === "desktop" ? (
          <p>Tệp đang dùng · {formatBytes(used)}</p>
        ) : (
          <Meter
            label="Hồ sơ hiện tại"
            value={used}
            limit={bucketLimit}
            format={formatBytes}
          />
        )}
        <p className="sub">
          {files.length} tệp riêng biệt ·{" "}
          {data.docs.filter((d) => !d.hash).length} liên kết ngoài.{" "}
          {import.meta.env.MODE === "desktop"
            ? "Dung lượng phụ thuộc ổ đĩa. Mỗi tệp tối đa 64 MiB."
            : "Giới hạn của ứng dụng chỉ áp dụng cho tệp. Dung lượng trình duyệt thực tế có thể thấp hơn."}
        </p>
        {missing.length > 0 && (
          <p className="error" role="alert">
            Thiếu {missing.length} tệp nguồn. Hãy khôi phục từ bản sao đầy đủ.
          </p>
        )}
        <div className="usageGrid">
          <section>
            <h3>Theo môn</h3>
            {[...byCourse].map(([id, hashes]) => (
              <div key={id} className="usageLine">
                <span>{courses.get(id)}</span>
                <b>
                  {formatBytes(
                    [...hashes].reduce((n, h) => n + (sizes.get(h) ?? 0), 0),
                  )}
                </b>
              </div>
            ))}
            {!byCourse.size && <small>Chưa có môn dùng tệp.</small>}
          </section>
          <section>
            <h3>Theo loại tệp</h3>
            {[...byType].map(([type, size]) => (
              <div key={type} className="usageLine">
                <span>{type}</span>
                <b>{formatBytes(size)}</b>
              </div>
            ))}
            {!files.length && <small>Chưa lưu tệp.</small>}
          </section>
        </div>
        <small>
          Tệp dùng chung chỉ lưu một lần, nhưng được tính vào từng môn sử dụng.
        </small>
      </section>
      <section className="tile stack">
        <h3>Tệp dùng chung ({dupes.length})</h3>
        <p className="sub">
          Tiết kiệm{" "}
          {formatBytes(
            dupes.reduce(
              (n, f) => n + f.size * (groups.get(f.hash)!.length - 1),
              0,
            ),
          )}{" "}
          nhờ nhận diện nội dung trùng.
        </p>
        <details>
          <summary>Tệp có tham chiếu · lớn nhất trước</summary>
          {files
            .filter((f) => groups.has(f.hash))
            .sort((a, b) => b.size - a.size)
            .map((f) => (
              <div key={f.hash} className="usageEntry">
                <b>
                  {formatBytes(f.size)} · {groups.get(f.hash)!.length} tham
                  chiếu
                </b>
                {groups.get(f.hash)!.map((d) => (
                  <p key={d.id} className="sub">
                    {[d.title, courses.get(d.course), lessons.get(d.lesson)]
                      .filter(Boolean)
                      .join(" / ")}
                  </p>
                ))}
              </div>
            ))}
        </details>
        <h3>Không còn tham chiếu ({orphans.length})</h3>
        {orphans.length === 0 ? (
          <small>Không có tệp cần dọn.</small>
        ) : (
          <p className="sub">
            Có thể giải phóng {formatBytes(sum(orphans))}. Kiểm tra kỹ trước khi
            xóa.
          </p>
        )}
        {orphans.map((f) => (
          <div key={f.hash} className="usageLine">
            <span>
              {f.type} · {formatBytes(f.size)} · {f.hash.slice(0, 12)}…
            </span>
            <button
              className="outline"
              disabled={busy}
              onClick={() => clean(f)}
            >
              Xóa tệp
            </button>
          </div>
        ))}
        <div role="status">{message}</div>
      </section>
      {import.meta.env.MODE !== "desktop" && <Forecast bytes={used} />}
    </div>
  );
}
