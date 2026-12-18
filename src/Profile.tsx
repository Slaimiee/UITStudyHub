import { AvatarEditor } from "./AvatarEditor";
import { useState, type ReactNode } from "react";
import type { CloudClient, Identity } from "./cloudClient";
import "./auth.css";

export function Profile({
  account,
  client,
  busy,
  syncEnabled,
  rename,
  changeAvatar,
  openGroups,
  logout,
  children,
}: {
  account: Identity;
  client: CloudClient;
  busy: boolean;
  syncEnabled: boolean;
  changeAvatar: (blob: Blob) => Promise<void>;
  rename: (name: string) => void;
  openGroups: () => void;
  logout: () => void;
  children: ReactNode;
}) {
  const [edit, setEdit] = useState<"name" | "password" | "avatar" | null>(
    client.linkVerified() ? "password" : null,
  );
  const linked = client.linkVerified();
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState(false);
  const locked = busy || pending;
  const title = account.fullName || account.email || "Tài khoản";
  function select(next: typeof edit) {
    setEdit(next);
    setSent(false);
    setNotice("");
  }
  async function perform(task: () => Promise<void>, error: string) {
    if (locked) return;
    setPending(true);
    setNotice("");
    try {
      await task();
    } catch {
      setNotice(error);
    } finally {
      setPending(false);
    }
  }
  const passwordLabel = account.emailLogin
    ? "Đổi mật khẩu"
    : "Thiết lập / đổi mật khẩu";
  return (
    <section className="tile reader stack profilePage">
      <h1>{client.isRecovery() ? "Đặt lại mật khẩu" : "Trang cá nhân"}</h1>
      <div className="profileHero">
        {account.avatar && !failed ? (
          <img
            src={account.avatar}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
          />
        ) : (
          <span aria-hidden="true">{title.slice(0, 1).toUpperCase()}</span>
        )}
        <div>
          <h2>{title}</h2>
          <p>{account.email}</p>
          <small>
            {account.verified ? "Email đã xác minh" : "Email chưa xác minh"}
            {account.google ? " · Đã liên kết Google" : ""}
          </small>
        </div>
      </div>
      {edit === "avatar" ? (
        <AvatarEditor
          cancel={() => select(null)}
          save={async (blob) => {
            await changeAvatar(blob);
            setFailed(false);
            select(null);
            setNotice("Đã lưu ảnh đại diện trên trình duyệt này.");
          }}
        />
      ) : (
        <div className="profileRow">
          <button
            className="outline"
            disabled={locked}
            onClick={() => select("avatar")}
          >
            Đổi ảnh đại diện
          </button>
          <small>
            Ảnh tùy chỉnh lưu riêng cho tài khoản trên trình duyệt này.
          </small>
        </div>
      )}
      <div className="profileRow">
        <div>
          <strong>Họ tên</strong>
          <p>{account.fullName || "Chưa cập nhật"}</p>
        </div>
        <button
          className="outline"
          disabled={locked}
          onClick={() => select("name")}
        >
          Chỉnh sửa
        </button>
      </div>
      {edit === "name" && (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            const name = String(
              new FormData(e.currentTarget).get("name"),
            ).trim();
            if (!name) return setNotice("Vui lòng nhập họ tên.");
            void perform(async () => {
              rename(await client.rename(name));
              select(null);
              setNotice("Đã lưu họ tên.");
            }, "Chưa lưu được họ tên. Hãy kiểm tra kết nối và thử lại.");
          }}
        >
          <label>
            Họ tên hiển thị
            <input
              autoComplete="name"
              name="name"
              maxLength={100}
              required
              defaultValue={account.fullName}
            />
          </label>
          <div className="tools">
            <button disabled={locked} className="primary">
              Lưu họ tên
            </button>
            <button
              type="button"
              disabled={locked}
              onClick={() => select(null)}
            >
              Hủy
            </button>
          </div>
        </form>
      )}
      <div className="stack profileBlock">
        <h2>Lưu trữ</h2>
        {children}
        <p>
          Đám mây ·{" "}
          {syncEnabled
            ? "Xem trạng thái đồng bộ trong Dữ liệu"
            : "Chưa kết nối"}
        </p>
      </div>
      <div className="stack profileBlock">
        <h2>Bảo mật</h2>
        {account.google && (
          <p>
            Mật khẩu này chỉ dùng cho UITStudyHub. Mật khẩu Google vẫn giữ
            nguyên.
          </p>
        )}
        {edit !== "password" ? (
          <button
            className="outline"
            disabled={locked}
            onClick={() => select("password")}
          >
            {passwordLabel}
          </button>
        ) : (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              if (!sent && !linked) return;
              const fields = new FormData(e.currentTarget),
                next = String(fields.get("next"));
              if (next !== fields.get("confirm"))
                return setNotice("Hai mật khẩu mới chưa khớp.");
              const code = linked
                ? ""
                : String(fields.get("code") ?? "").trim();
              if (!linked && !/^\d{6,10}$/.test(code))
                return setNotice("Mã xác minh phải gồm 6 đến 10 chữ số.");
              void perform(async () => {
                await client.password(
                  next,
                  code,
                  String(fields.get("current") || ""),
                );
                select(null);
                setNotice("Đã cập nhật mật khẩu UITStudyHub.");
              }, "Không thể xác nhận thay đổi. Kiểm tra mã và mật khẩu hiện tại. Nếu mã đã dùng hoặc hết hạn, hãy yêu cầu mã mới.");
            }}
          >
            {linked ? (
              <p>Đã xác minh email. Hãy lưu mật khẩu trong vòng 5 phút.</p>
            ) : (
              <>
                <p>
                  Gửi liên kết xác minh đến {account.email}. Mở liên kết bằng
                  trình duyệt này trong vòng 15 phút.
                </p>
                <button
                  disabled={locked}
                  type="button"
                  className="outline"
                  onClick={() =>
                    void perform(async () => {
                      setSent(false);
                      await client.sendCode();
                      setSent(true);
                      setNotice(
                        "Hãy mở email và chọn Sign in. Nếu email chứa mã số, bạn có thể nhập mã bên dưới.",
                      );
                    }, "Chưa gửi được email. Hãy đợi một lát rồi thử lại.")
                  }
                >
                  {sent ? "Gửi lại email" : "Gửi email xác minh"}
                </button>
              </>
            )}
            {(linked || sent) && (
              <>
                {!linked && (
                  <label>
                    Mã xác minh (nếu email có mã)
                    <input
                      name="code"
                      required
                      autoComplete="one-time-code"
                      inputMode="numeric"
                    />
                  </label>
                )}
                {account.emailLogin && !client.isRecovery() && (
                  <label>
                    Mật khẩu hiện tại
                    <input
                      name="current"
                      type="password"
                      required
                      autoComplete="current-password"
                    />
                  </label>
                )}
                <label>
                  Mật khẩu mới (ít nhất 8 ký tự)
                  <input
                    name="next"
                    type="password"
                    minLength={8}
                    required
                    autoComplete="new-password"
                  />
                </label>
                <label>
                  Xác nhận mật khẩu mới
                  <input
                    name="confirm"
                    type="password"
                    required
                    autoComplete="new-password"
                  />
                </label>
                <button className="primary" disabled={locked}>
                  Lưu mật khẩu
                </button>
              </>
            )}
            <button
              type="button"
              disabled={locked}
              onClick={() => select(null)}
            >
              Hủy
            </button>
          </form>
        )}
      </div>
      <div role="status">{pending ? "Đang xử lý…" : notice}</div>
      <button className="phone outline" onClick={openGroups}>
        Nhóm học tập
      </button>
      <div className="profileBlock stack">
        <small>
          Đăng xuất khi dùng máy chung. Tệp và bài học vẫn được lưu trên trình
          duyệt này.
        </small>
        <button className="profileLogout" disabled={locked} onClick={logout}>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width="19"
            height="19"
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
          >
            <path d="M10 4H4v16h6M9 12h12m-5-5 5 5-5 5" />
          </svg>
          Đăng xuất
        </button>
      </div>
    </section>
  );
}
