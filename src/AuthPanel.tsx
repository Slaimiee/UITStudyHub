import { useId, useState } from "react";
import "./auth.css";

type Props = {
  privateMode?: boolean;
  onOffline: () => void;
  clear: () => void;
  busy: boolean;
  message: string;
  google?: () => void;
  recover?: (email: string) => void;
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
  privateMode = false,
  busy,
  onOffline,
  google,
  recover,
  signIn,
  message,
  clear,
}: Props) {
  const [forgot, setForgot] = useState(false);
  const [signup, setSignup] = useState(false);
  const [notice, notify] = useState("");
  const disabled = signup || !signIn;
  const heading = forgot
    ? "Khôi phục mật khẩu"
    : signup
      ? "Đăng ký"
      : "Đăng nhập";
  const info = signup
    ? "Chưa mở đăng ký bằng email. Chỉ dùng dữ liệu thử, không nhập mật khẩu thật."
    : "Chưa cấu hình đăng nhập. Chỉ dùng dữ liệu thử, không nhập mật khẩu thật.";
  function switchMode(next: boolean) {
    setForgot(false);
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
          {privateMode ? (
            <p>
              Chỉ chủ sổ đã xác minh mới có thể mở bài học, tài liệu và tiến độ.
            </p>
          ) : (
            <p>
              Bài học và tiến độ vẫn lưu trên trình duyệt này khi bạn chưa đăng
              nhập.
            </p>
          )}
        </div>
        <div>
          <p className="sub">
            Trước khi đổi máy hoặc xóa dữ liệu trình duyệt, hãy xuất bản sao kèm
            tệp.
          </p>
          {!privateMode && (
            <button
              type="button"
              className="outline"
              disabled={busy}
              onClick={onOffline}
            >
              Tiếp tục với tư cách khách
            </button>
          )}
        </div>
      </div>
      <div className="authContent">
        {!privateMode && (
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
        )}
        <h2>
          {forgot
            ? "Khôi phục mật khẩu"
            : signup
              ? "Tạo tài khoản"
              : "Đăng nhập bằng email"}
        </h2>
        <p className="sub">
          {forgot
            ? "Nhập email tài khoản UITStudyHub. Mở liên kết trong cùng trình duyệt trong vòng 15 phút."
            : disabled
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
            if (forgot) {
              notify("");
              recover?.(String(f.get("email")));
              return;
            }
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
          <fieldset disabled={busy || disabled}>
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
            {forgot ? (
              <>
                <button className="primary" type="submit">
                  Gửi liên kết khôi phục
                </button>
                <button type="button" onClick={() => switchMode(false)}>
                  Quay lại đăng nhập
                </button>
              </>
            ) : (
              <>
                <Secret signup={signup} />
                {signup ? (
                  <Secret signup repeat />
                ) : (
                  <button
                    className="authForgot"
                    type="button"
                    disabled={!recover}
                    onClick={() => {
                      clear();
                      notify("");
                      setForgot(true);
                    }}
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
              </>
            )}
          </fieldset>
        </form>
        <div role="status" className="authStatus">
          {busy ? "Đang kiểm tra tài khoản…" : notice || message}
        </div>
      </div>
    </section>
  );
}
