import { useEffect, useState } from "react";
import { version } from "../package.json";
export function Health({ disabled }: { disabled: boolean }) {
  const [checking, check] = useState(false);
  const [waiting, stage] = useState<ServiceWorker>();
  const [notice, report] = useState("");
  async function inspectUpdate() {
    check(true);
    report("Đang kiểm tra bản cập nhật…");
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      if (!registration?.active) {
        report("Bộ nhớ đệm chưa sẵn sàng. Hãy thử lại sau.");
        return;
      }
      await registration.update();
      const candidate = registration.installing ?? registration.waiting;
      if (!candidate) {
        stage(undefined);
        report("Chưa tìm thấy bản mới.");
        return;
      }
      if (candidate.state === "installing") {
        await new Promise<void>((resolve) => {
          const done = () => {
            clearTimeout(timeout);
            candidate.removeEventListener("statechange", done);
            resolve();
          };
          const timeout = window.setTimeout(done, 30000);
          candidate.addEventListener("statechange", done);
        });
      }
      if (candidate.state !== "installed") {
        report("Bản mới chưa sẵn sàng. Hãy kiểm tra lại sau.");
        return;
      }
      stage(candidate);
      report(
        "Có bản mới. Hoàn tất đồng bộ và lưu bài ở các tab trước khi tải lại.",
      );
    } catch {
      report("Không kiểm tra được bản mới. Hãy thử lại khi có mạng.");
    } finally {
      check(false);
    }
  }
  function activate() {
    if (!waiting || disabled || checking) return;
    const modal = document.createElement("dialog");
    modal.textContent = "Đang chuyển sang bản mới…";
    modal.oncancel = (event) => event.preventDefault();
    document.body.append(modal);
    modal.showModal();
    const changed = () => {
      clearTimeout(timeout);
      location.reload();
    };
    const timeout = window.setTimeout(() => {
      navigator.serviceWorker.removeEventListener("controllerchange", changed);
      modal.remove();
      stage(undefined);
      report(
        "Chưa chuyển được phiên bản. Hãy đóng các tab UITStudyHub rồi mở lại.",
      );
    }, 15000);
    navigator.serviceWorker.addEventListener("controllerchange", changed, {
      once: true,
    });
    if (navigator.serviceWorker.controller === waiting) changed();
    else waiting.postMessage({ type: "SKIP_WAITING" });
  }
  const [online, set] = useState(navigator.onLine);
  const [worker, ready] = useState(!!navigator.serviceWorker?.controller);
  const [errors, count] = useState(0);
  useEffect(() => {
    const update = () => {
      set(navigator.onLine);
      ready(!!navigator.serviceWorker?.controller);
    };
    const fail = () => count((n) => n + 1);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    window.addEventListener("error", fail);
    window.addEventListener("unhandledrejection", fail);
    navigator.serviceWorker?.addEventListener("controllerchange", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
      window.removeEventListener("error", fail);
      window.removeEventListener("unhandledrejection", fail);
      navigator.serviceWorker?.removeEventListener("controllerchange", update);
    };
  }, []);
  return (
    <details className="tile">
      <summary>
        Trạng thái ứng dụng · v{version} ·{" "}
        {online ? "Trình duyệt báo có mạng" : "Ngoại tuyến"}
      </summary>
      {worker && (
        <>
          <button
            className="outline"
            disabled={!online || checking || disabled}
            onClick={waiting ? activate : inspectUpdate}
          >
            {waiting ? "Cập nhật và tải lại" : "Kiểm tra bản cập nhật"}
          </button>
          <p role="status">{notice}</p>
        </>
      )}
      <p>
        Để cài trên thiết bị, mở menu trình duyệt rồi chọn Cài đặt ứng dụng hoặc
        Thêm vào màn hình chính nếu có. Mở bản đã cài một lần khi có mạng, sau
        đó thử mở lại khi ngoại tuyến.
      </p>
      <p>
        {worker
          ? "Trang được quản lý bởi bộ nhớ đệm ngoại tuyến."
          : "Chưa có bộ nhớ đệm điều khiển trang. Hãy mở lại bản phát hành khi có mạng."}
      </p>
      <p>
        Lỗi chưa xử lý từ khi mở trang · {errors}. Chỉ đếm tại máy, không gửi
        báo cáo.
      </p>
      <p>
        Trước khi cập nhật, hãy xuất toàn bộ kèm tệp. Nếu có vấn đề, giữ nguyên
        dữ liệu trang và thử khôi phục bản sao trong hồ sơ trình duyệt khác.
      </p>
    </details>
  );
}
