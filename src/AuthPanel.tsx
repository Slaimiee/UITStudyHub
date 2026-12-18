import { useId, useState } from "react";
import "./auth.css";

type Props = {
  onOffline: () => void;
  clear: () => void;
  busy: boolean;
  message: string;
  google?: () => void;
  signIn?: (email: string, password: string) => void;
};

function Secret({
  signup,
  repeat = false,
}: {
  signup: boolean;
  repeat?: boolean;
}) {
  const [visible, toggle] = useState(false);
  const id = useId();
  const label = repeat ? "Xác nhận mật khẩu" : "Mật khẩu";
  const action = visible ? "Ẩn" : "Hiện";
  return (
    <div className="authField">
      <label htmlFor={id}>{label}</label>
      <div className="authSecret">
        <input
          id={id}
          name={repeat ? "confirmation" : "password"}
          required
          autoComplete={signup ? "new-password" : "current-password"}
          type={visible ? "text" : "password"}
        />
        <button
          type="button"
          aria-label={action + (repeat ? " mật khẩu xác nhận" : " mật khẩu")}
          aria-controls={id}
          onClick={() => toggle(!visible)}
        >
          {action}
        </button>
      </div>
    </div>
  );
}

export function AuthPanel({
  busy,
  onOffline,
  google,
  signIn,
  message,
  clear,
}: Props) {
  const [signup, setSignup] = useState(false);
  const [notice, notify] = useState("");
  const disabled = signup || !signIn;
  const heading = signup ? "Đăng ký" : "Đăng nhập";
  const info = signup
    ? "Chưa mở đăng ký bằng email. Chỉ dùng dữ liệu thử, không nhập mật khẩu thật."
    : "Chưa cấu hình đăng nhập. Chỉ dùng dữ liệu thử, không nhập mật khẩu thật.";
  function switchMode(next: boolean) {
    if (next === signup) return;
    clear();
    notify("");
    setSignup(next);
  }
  return (
    <section className="authPanel tile" aria-label="Tài khoản cá nhân">
      <div className="authAside">
        <div>
          <span className="cap">UITStudyHub</span>
          <h2>Sổ tay cá nhân</h2>
          <p>
            Bài học và tiến độ vẫn lưu trên trình duyệt này khi bạn chưa đăng
            nhập.
          </p>
        </div>
        <div>
          <p className="sub">
            Trước khi đổi máy hoặc xóa dữ liệu trình duyệt, hãy xuất bản sao kèm
            tệp.
          </p>
          <button
            type="button"
            className="outline"
            disabled={busy}
            onClick={onOffline}
          >
            Tiếp tục với tư cách khách
          </button>
        </div>
      </div>
      <div className="authContent">
        <div
          role="group"
          aria-label="Chọn màn hình tài khoản"
          className="authChoice"
        >
          <button
            type="button"
            aria-pressed={!signup}
            disabled={busy}
            onClick={() => switchMode(false)}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            aria-pressed={signup}
            disabled={busy}
            onClick={() => switchMode(true)}
          >
            Đăng ký
          </button>
        </div>
        <h2>{signup ? "Tạo tài khoản" : "Đăng nhập bằng email"}</h2>
        <p className="sub">
          {disabled
            ? info
            : "Chỉ dùng trên thiết bị cá nhân. Đăng xuất không xóa dữ liệu đã lưu trên máy."}
        </p>
        <form
          className="authForm"
          key={heading}
          method="post"
          autoComplete={disabled ? "off" : "on"}
          onSubmit={(e) => {
            e.preventDefault();
            if (busy) return;
            const f = new FormData(e.currentTarget);
            if (signup && f.get("password") !== f.get("confirmation")) {
              notify("Mật khẩu xác nhận chưa khớp.");
              e.currentTarget
                .querySelector<HTMLInputElement>('input[name="confirmation"]')
                ?.focus();
              return;
            }
            if (signup || !signIn) {
              notify(
                "Không gửi thông tin. " +
                  (signup
                    ? "Đăng ký chưa mở."
                    : "Đăng nhập chưa được cấu hình."),
              );
              return;
            }
            notify("");
            e.currentTarget.reset();
            signIn(String(f.get("email")).trim(), String(f.get("password")));
          }}
        >
          <fieldset disabled={busy}>
            <label>
              Email
              <input
                required
                name="email"
                type="email"
                autoComplete={signup ? "email" : "username"}
                placeholder="ban@example.com"
                autoCapitalize="none"
                spellCheck={false}
              />
            </label>
            <Secret signup={signup} />
            {signup ? (
              <Secret signup repeat />
            ) : (
              <button
                className="authForgot"
                type="button"
                onClick={() =>
                  notify(
                    "Chưa hỗ trợ đặt lại mật khẩu. Không có email nào được gửi.",
                  )
                }
              >
                Quên mật khẩu?
              </button>
            )}
            <button type="submit" className="primary">
              {busy
                ? "Đang đăng nhập…"
                : signup
                  ? "Tạo tài khoản"
                  : "Đăng nhập bằng email"}
            </button>
            <button
              className="outline"
              type="button"
              disabled={!google}
              onClick={() => {
                notify("");
                google?.();
              }}
            >
              Tiếp tục với Google
            </button>
          </fieldset>
        </form>
        <div role="status" className="authStatus">
          {busy ? "Đang kiểm tra tài khoản…" : notice || message}
        </div>
      </div>
    </section>
  );
}
