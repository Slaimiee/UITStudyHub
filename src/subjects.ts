import type { Course } from "./study";
export const templates = {
  custom: { label: "Tùy chỉnh", chapters: ["Chương 1"] },
  database: {
    label: "Cơ sở dữ liệu",
    chapters: [
      "Mô hình dữ liệu",
      "Đại số quan hệ",
      "Truy vấn SQL",
      "Chuẩn hóa",
    ],
  },
  programming: {
    label: "Lập trình",
    chapters: ["Nền tảng", "Thuật toán", "Thực hành", "Đồ án"],
  },
  theory: { label: "Lý thuyết", chapters: ["Khái niệm", "Ứng dụng", "Ôn tập"] },
  it001: {
    label: "IT001 · Nhập môn lập trình",
    chapters: [
      "Kiểu dữ liệu và nhập xuất",
      "Rẽ nhánh",
      "Vòng lặp",
      "Hàm và mảng",
    ],
  },
  it002: {
    label: "IT002 · Lập trình hướng đối tượng",
    chapters: ["Lớp và đối tượng", "Đóng gói", "Kế thừa", "Đa hình và UML"],
  },
  it003: {
    label: "IT003 · Cấu trúc dữ liệu và giải thuật",
    chapters: ["Độ phức tạp", "Sắp xếp", "Danh sách", "Cây", "Đồ thị"],
  },
  it007: {
    label: "IT007 · Hệ điều hành",
    chapters: [
      "Tiến trình",
      "Lập lịch CPU",
      "Đồng bộ và deadlock",
      "Quản lý bộ nhớ",
    ],
  },
  it005: {
    label: "IT005 · Nhập môn mạng máy tính",
    chapters: ["Giao thức", "IPv4 và chia mạng", "Định tuyến"],
  },
  it006: {
    label: "IT006 · Kiến trúc máy tính",
    chapters: ["Hệ cơ số", "Biểu diễn dữ liệu", "Thanh ghi"],
  },
  wpf: {
    label: "Lập trình trực quan · WPF",
    chapters: ["XAML", "Điều khiển", "Sự kiện", "Liên kết dữ liệu"],
  },
  math: { label: "Toán học", chapters: ["Công thức", "Đồ thị", "Bài tập"] },
  language: {
    label: "Ngoại ngữ",
    chapters: ["Từ vựng", "Luyện nghe", "Ứng dụng"],
  },
};
export type Subject = keyof typeof templates;
export const ids = Object.keys(templates) as [Subject, ...Subject[]];
export function suggested(code: string): Subject {
  const k = code.trim().toLowerCase();
  return k === "it004"
    ? "database"
    : (ids.find((t) => t.startsWith("it") && t === k) ?? "custom");
}
export function subject(c: Course): Subject {
  const t = c.profile?.template;
  return c.profile?.lab ?? (t && t !== "custom" ? t : suggested(c.code));
}
export function taskKind(s: Subject) {
  return s === "programming" ? "it001" : s;
}
