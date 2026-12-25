import { useState } from "react";
import { areaOf, cppTasks, traceLoop } from "./cppTasks";

function LoopLab() {
  const [n, setN] = useState(6);
  const [step, setStep] = useState(0);
  const rows = traceLoop(n).slice(0, step);
  return (
    <article className="stack">
      <h3>Mô phỏng vòng lặp trên web</h3>
      <p>Ban đầu tổng bằng 0. Mỗi lượt chỉ cộng i khi i chẵn.</p>
      <label>
        Giới hạn n = {n}
        <input
          type="range"
          min="0"
          max="20"
          value={n}
          onChange={(e) => {
            setN(e.target.valueAsNumber);
            setStep(0);
          }}
        />
      </label>
      <div className="row">
        <button type="button" disabled={!step} onClick={() => setStep(0)}>
          Đặt lại
        </button>
        <button
          type="button"
          disabled={step === n}
          onClick={() => setStep(step + 1)}
        >
          Bước tiếp
        </button>
        <button type="button" disabled={step === n} onClick={() => setStep(n)}>
          Chạy hết
        </button>
      </div>
      <output>
        Lượt {step}/{n} · Tổng = {rows.at(-1)?.sum ?? 0}
        {step === n && " · Kết thúc"}
      </output>
      {step > 0 && (
        <table>
          <thead>
            <tr>
              <th>i</th>
              <th>Trước</th>
              <th>Thao tác</th>
              <th>Sau</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ i, before, sum }) => (
              <tr key={i}>
                <th scope="row">{i}</th>
                <td>{before}</td>
                <td>{sum === before ? "Bỏ qua" : "+" + i}</td>
                <td>{sum}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </article>
  );
}

function MethodLab() {
  const [shape, setShape] = useState<"Square" | "Rectangle">("Square");
  const [w, setW] = useState("4");
  const [h, setH] = useState("3");
  const [result, setResult] = useState("");
  const valid = (shape === "Square" ? [w] : [w, h]).every(
    (d) => Number.isInteger(+d) && +d >= 1 && +d <= 100,
  );
  const expected = areaOf(shape, +w, +h);
  return (
    <article className="stack">
      <h3>UML · Kế thừa và đa hình</h3>
      <p>
        Shape là lớp trừu tượng. Mũi tên chỉ về lớp cơ sở. Dấu − chỉ thuộc tính
        riêng, dấu + chỉ phương thức công khai.
      </p>
      <pre tabIndex={0}>{`       Shape
   + area(): int
         △
         │
    ┌────┴──────┐
  Square    Rectangle
  − side    − width
            − height
+ area()    + area()`}</pre>
      <h3>Kiểm thử area() · Mô phỏng trên web</h3>
      <p>
        Chọn kiểu đối tượng được truyền vào printArea và nhập kết quả phương
        thức trả về. Web so sánh với công thức mẫu, không chạy mã C++.
      </p>
      <div className="igrid">
        <label>
          Lớp
          <select
            value={shape}
            onChange={(e) => {
              setShape(e.target.value === "Square" ? "Square" : "Rectangle");
              setResult("");
            }}
          >
            <option>Square</option>
            <option>Rectangle</option>
          </select>
        </label>
        <label>
          {shape === "Square" ? "Cạnh" : "Chiều rộng"}
          <input
            type="number"
            min="1"
            max="100"
            value={w}
            onChange={(e) => {
              setW(e.target.value);
              setResult("");
            }}
          />
        </label>
        {shape === "Rectangle" && (
          <label>
            Chiều cao
            <input
              type="number"
              min="1"
              max="100"
              value={h}
              onChange={(e) => {
                setH(e.target.value);
                setResult("");
              }}
            />
          </label>
        )}
        <label>
          Kết quả area()
          <input
            type="number"
            value={result}
            onChange={(e) => setResult(e.target.value)}
          />
        </label>
      </div>
      <output>
        {!valid
          ? "Nhập kích thước nguyên từ 1 đến 100."
          : result === ""
            ? "Chờ kết quả."
            : +result === expected
              ? "Đúng · " + shape + ".area() = " + expected
              : "Chưa khớp · Kết quả mẫu là " + expected + "."}
      </output>
    </article>
  );
}

export default function CppLab({ kind }: { kind: string }) {
  const tasks = cppTasks(kind);
  if (!tasks.length) return null;
  return (
    <>
      <details>
        <summary>Biên dịch ngoài web · Cách chạy trên máy</summary>
        <p>
          Lưu mã đã hoàn thành theo đúng tên tệp. Mở PowerShell tại thư mục đó
          với GCC hoặc G++ trong PATH. Chọn lệnh tương ứng, chạy từng dòng rồi
          nhập dữ liệu mẫu và nhấn Enter.
        </p>
        {tasks.map(({ filename }) => (
          <pre key={filename} tabIndex={0}>
            {(filename.endsWith(".c") ? "gcc -std=c17" : "g++ -std=c++17") +
              " -Wall " +
              filename +
              " -o " +
              filename.split(".")[0] +
              ".exe\n.\\" +
              filename.split(".")[0] +
              ".exe"}
          </pre>
        ))}
        <p>
          Nếu dùng Developer PowerShell của Visual Studio có bộ công cụ C++,
          thay dòng biên dịch bằng lệnh tương ứng dưới đây. Giữ nguyên dòng chạy tệp .exe.
        </p>
        {tasks.map(({ filename }) => (
          <pre key={filename} tabIndex={0}>
            {filename.endsWith(".c") ? "cl /std:c17 " : "cl /EHsc /std:c++17 "}
            {filename}
          </pre>
        ))}
        <p>Chỉ sao chép phần chương trình in ra vào ô kết quả để đối chiếu.</p>
      </details>
      {kind === "it001" ? <LoopLab /> : <MethodLab />}
    </>
  );
}
