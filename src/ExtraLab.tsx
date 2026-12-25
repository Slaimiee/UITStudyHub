import { useState } from "react";
import { strToU8, zipSync } from "fflate";
import { saveFile } from "./files";
import {
  byteView,
  counterProject,
  polynomial,
  subnet,
  words,
} from "./extraTasks";
import "./extraLab.css";

function Network() {
  const [cidr, setCidr] = useState("192.168.1.130/26");
  const net = subnet(cidr);
  return (
    <>
      <label>
        IPv4 và độ dài tiền tố
        <input
          value={cidr}
          maxLength={24}
          onChange={(e) => setCidr(e.target.value)}
          aria-invalid={!net}
        />
      </label>
      <output>
        {net
          ? `Địa chỉ mạng ${net.network} · Mặt nạ ${net.mask} · Địa chỉ cuối ${net.last} · Tổng ${net.size} địa chỉ`
          : "Nhập bốn số từ 0 đến 255 và tiền tố /0 đến /32, chẳng hạn 10.0.0.1/24."}
      </output>
      <details>
        <summary>Giao thức TCP và UDP</summary>
        <p>
          IP chuyển gói giữa các mạng. TCP cung cấp luồng byte tin cậy, đúng thứ
          tự. UDP gửi từng bản tin riêng và không đảm bảo bản tin đến đích hay
          đúng thứ tự.
        </p>
      </details>
    </>
  );
}

function Register() {
  const [text, setText] = useState("13");
  const n = Number(text);
  const valid = /^-?\d+$/.test(text) && n >= -128 && n <= 255;
  const byte = byteView(n);
  return (
    <>
      <label>
        Giá trị thập phân (−128 đến 255)
        <input
          maxLength={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-invalid={!valid}
        />
      </label>
      {valid ? (
        <>
          <div className="register">
            {[...byte.bits].map((bit, i) => (
              <button
                type="button"
                key={i}
                aria-label={`Bit ${7 - i}`}
                aria-pressed={bit === "1"}
                onClick={() => setText(String(byte.raw ^ (1 << (7 - i))))}
              >
                {bit}
              </button>
            ))}
          </div>
          <output>
            Nhị phân {byte.bits} · Hex 0x{byte.hex} · Có dấu {byte.signed} ·
            Không dấu {byte.raw}
          </output>
          <small>
            Nhấn từng bit để đảo giá trị. Bit ngoài cùng bên trái là bit dấu
            trong mã bù hai.
          </small>
        </>
      ) : (
        <output>Nhập số nguyên từ −128 đến 255.</output>
      )}
    </>
  );
}

function WindowsLab() {
  function download() {
    const bytes = zipSync(
      Object.fromEntries(
        Object.entries(counterProject).map(([file, content]) => [
          file,
          strToU8(content),
        ]),
      ),
    );
    saveFile(
      new Blob([new Uint8Array(bytes)], { type: "application/zip" }),
      "Counter.zip",
    );
  }
  return (
    <>
      <div>
        <button type="button" onClick={download}>
          Tải dự án WPF (.zip)
        </button>
      </div>
      <p>
        Trên Windows, cài .NET 10 SDK và giải nén dự án. Mở PowerShell tại thư
        mục chứa Counter.csproj rồi chạy <code>dotnet run</code>. Sửa giao diện
        ở MainWindow.xaml và xử lý sự kiện ở MainWindow.xaml.cs.
      </p>
      <details>
        <summary>Xem mã C#</summary>
        <pre>{counterProject["MainWindow.xaml.cs"]}</pre>
      </details>
    </>
  );
}

function Graph() {
  const [formula, setFormula] = useState("x^{2}-2x-3");
  const f = polynomial(formula);
  return (
    <>
      <label>
        Hàm bậc hai (LaTeX)
        <input
          maxLength={40}
          value={formula}
          aria-invalid={!f}
          onChange={(e) => setFormula(e.target.value)}
        />
      </label>
      <small>
        Nhập dạng ax^{"{2}"}+bx+c với hệ số nguyên từ −99 đến 99, a khác 0. Có
        thể bỏ hạng tử có hệ số 0.
      </small>
      {f ? (
        <>
          <strong>y = {formula.replace(/\^(?:2|\{2\})/, "²")}</strong>
          <svg
            viewBox="-120 -120 240 240"
            role="img"
            aria-label={`Đồ thị của ${formula}, trục x và y từ âm 6 đến 6`}
          >
            {Array.from({ length: 11 }, (_, i) => (
              <g
                key={i}
                transform={`translate(${20 * (i - 5)},${20 * (i - 5)})`}
              >
                <path
                  d="M-240 0H240M0 -240V240"
                  stroke={i === 5 ? "currentColor" : "var(--line)"}
                />
              </g>
            ))}
            <polyline
              fill="none"
              stroke="var(--blue)"
              strokeWidth="2"
              points={Array.from({ length: 601 }, (_, i) => {
                const x = (i - 300) / 50;
                return `${20 * x},${-20 * f(x)}`;
              }).join(" ")}
            />
            <g fill="currentColor" fontSize="10">
              <text x="110" y="-5">
                x
              </text>
              <text x="4" y="-108">
                y
              </text>
              <text x="2" y="11">
                0
              </text>
              <text x="96" y="11">
                5
              </text>
              <text x="-106" y="11">
                −5
              </text>
            </g>
          </svg>
          <output>
            Mỗi ô bằng 1 đơn vị. f(−1) = {f(-1)}, f(0) = {f(0)}, f(1) = {f(1)}.
          </output>
        </>
      ) : (
        <output>Chưa đọc được công thức. Thử x^2−2x−3.</output>
      )}
    </>
  );
}

function Listening() {
  const [error, setError] = useState("");
  function listen(word: string) {
    const fallback =
      "Không phát được âm thanh. Kiểm tra giọng đọc tiếng Anh của thiết bị hoặc mở bảng từ vựng để luyện viết.";
    try {
      const utterance = new SpeechSynthesisUtterance(word);
      utterance.lang = "en-US";
      utterance.rate = 0.85;
      utterance.onerror = (e) => {
        if (!["canceled", "interrupted"].includes(e.error)) setError(fallback);
      };
      speechSynthesis.cancel();
      setError("");
      speechSynthesis.speak(utterance);
    } catch {
      setError(fallback);
    }
  }
  return (
    <>
      <div className="actions">
        {words.map(([word], i) => (
          <button type="button" key={word} onClick={() => listen(word)}>
            Nghe từ {i + 1}
          </button>
        ))}
      </div>
      {error && <output>{error}</output>}
      <details>
        <summary>Xem bảng từ vựng</summary>
        {words.map(([word, meaning], i) => (
          <p key={word}>
            {i + 1}. <strong lang="en">{word}</strong> · {meaning}
          </p>
        ))}
      </details>
    </>
  );
}

function Comparison() {
  return (
    <table>
      <thead>
        <tr>
          <th scope="col">Tiêu chí</th>
          <th scope="col">Đọc lại</th>
          <th scope="col">Tự kiểm tra</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Cách làm</th>
          <td>Xem lại ghi chú</td>
          <td>Đóng vở, tự trả lời rồi đối chiếu</td>
        </tr>
        <tr>
          <th scope="row">Dấu hiệu tiến bộ</th>
          <td>Nhận ra ý chính khi đọc</td>
          <td>Giải thích được mà không cần nhìn tài liệu</td>
        </tr>
      </tbody>
    </table>
  );
}

const tools: Record<string, () => React.JSX.Element> = {
  it005: Network,
  it006: Register,
  wpf: WindowsLab,
  math: Graph,
  language: Listening,
  theory: Comparison,
  custom: () => (
    <p>
      Dùng tệp mẫu để ghi lại cách làm hoặc nhập kết quả từ công cụ bạn chọn.
      Ghi thêm nguồn tham khảo để lần sau có thể kiểm tra lại.
    </p>
  ),
};
export default function ExtraLab({ kind }: { kind: string; mode?: string }) {
  if (!Object.hasOwn(tools, kind)) return null;
  const Tool = tools[kind];
  return (
    <div className="extraLab">
      <Tool />
    </div>
  );
}
