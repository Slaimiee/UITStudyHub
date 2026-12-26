import { useState } from "react";
export function AgentCredentials({
  port,
  token,
}: {
  port: number;
  token: string;
}) {
  const [visible, toggle] = useState(false);
  const [notice, notify] = useState("");
  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      notify("Đã sao chép " + label + ".");
    } catch {
      notify(
        "Không truy cập được bộ nhớ tạm. " +
          (value === token
            ? "Bấm Hiện token, chọn ô token rồi nhấn Ctrl+A, Ctrl+C."
            : "Chọn số cổng rồi nhấn Ctrl+C."),
      );
    }
  }
  return (
    <div className="stack">
      <div className="actions">
        <span>
          UITSTUDY_PORT = <strong>{port}</strong>
        </span>
        <button
          type="button"
          className="outline"
          onClick={() => copy(String(port), "số cổng")}
        >
          Sao chép cổng
        </button>
      </div>
      <label>
        UITSTUDY_TOKEN
        <input
          readOnly
          autoComplete="off"
          spellCheck={false}
          type={visible ? "text" : "password"}
          value={token}
          onFocus={(e) => e.target.select()}
        />
      </label>
      <div className="actions">
        <button
          type="button"
          className="outline"
          onClick={() => toggle(!visible)}
        >
          {visible ? "Ẩn" : "Hiện"} token
        </button>
        <button
          type="button"
          className="outline"
          onClick={() => copy(token, "token")}
        >
          Sao chép token
        </button>
      </div>
      <small role="status">{notice}</small>
      <small>
        Chỉ dán token vào cấu hình MCP trên máy. Không gửi vào chat.
      </small>
    </div>
  );
}
