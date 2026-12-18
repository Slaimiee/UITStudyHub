import { useEffect, useState } from "react";
import { version } from "../package.json";
export function Health() {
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
