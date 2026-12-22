import type { Segment } from "./extractSource";

const subjects: [string, RegExp][] = [
  ["IT007", /\b(he dieu hanh|operating systems?)\b/],
  [
    "IT003",
    /\b(cau truc du lieu va giai thuat|ctdlgt|data structures and algorithms)\b/,
  ],
  ["IT002", /\b(lap trinh huong doi tuong|object oriented programming|oop)\b/],
  ["IT001", /\bnhap mon lap trinh\b/],
  ["IT005", /\b(mang may tinh|computer networks?)\b/],
  [
    "IT004",
    /\b(co so du lieu|csdl|databases?|sql|create table|insert into|dai so quan he|phu thuoc ham)\b/,
  ],
];
const kinds: [string, RegExp][] = [
  ["Đáp án", /\b(dap an|loi giai|answer key|solutions?)\b/],
  ["Đề cương", /\b(de cuong|syllabus|course outline)\b/],
  [
    "Đề thi",
    /\b(de thi|ck|gk|de kiem tra|thi giua ky|thi cuoi ky|midterm|final exam)\b/,
  ],
  ["Dữ liệu thực hành", /\b(du lieu thuc hanh|dataset|csv|sql$)\b/],
  ["Bài tập", /\b(bai tap|thuc hanh|lab\d*|exercises?|homework)\b/],
  ["Slide", /\b(slides?|bai giang|pptx?)\b/],
];

function fold(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/đ/g, "d")
    .replace(/[_-]/g, " ");
}

export function analyze(name: string, segments: Segment[]) {
  const file = name.split(/[\\/]/).pop() || "";
  const header = segments
    .slice(0, 4)
    .map((s) => s.text.slice(0, 2000))
    .join("\n");
  const source = fold(file + "\n" + header).trim();
  const reasons: string[] = [];
  const codes = new Set(
    Array.from(
      source.matchAll(
        /\b(it|cs|se|is|nt|ce|ma|ph|en|ss|ds|ec|ie|mm)\s?(\d{3})(?!\d)/g,
      ),
      (m) => m[1].toUpperCase() + m[2],
    ),
  );
  let code = "";
  if (codes.size === 1) {
    code = Array.from(codes)[0];
    reasons.push(
      "Tìm thấy mã môn " + code + " trong tên hoặc phần đầu tài liệu.",
    );
  } else if (codes.size > 1) {
    reasons.push(
      "Có nhiều mã môn cần kiểm tra (" + Array.from(codes).join(", ") + ").",
    );
  } else {
    const match = subjects.find(([, pattern]) => pattern.test(source));
    if (match) {
      code = match[0];
      reasons.push(
        "Gợi ý " +
          code +
          " từ cụm “" +
          source.match(match[1])![0] +
          "”. Cần xác nhận môn.",
      );
    } else reasons.push("Chưa đủ dữ kiện xác định môn.");
  }
  const kindMatch =
    kinds.find(([, pattern]) => pattern.test(fold(file))) ??
    kinds.find(([, pattern]) => pattern.test(source));
  const kind =
    kindMatch?.[0] ??
    (segments.some((s) => s.slide !== undefined) ? "Slide" : "");
  reasons.push(
    kindMatch
      ? "Phân loại theo dấu hiệu “" +
          source.match(kindMatch[1])?.[0]?.replace(/^undefined$/, "") +
          "”."
      : kind
        ? "Nguồn có vị trí slide."
        : "Chưa xác định loại tài liệu.",
  );
  const number = source.match(
    /\b(?:chuong|chapter|ch)\s*\.?\s*(\d{1,3}|[ivx]+)\b/,
  )?.[1];
  const chapter = number ? "Chương " + number.toUpperCase() : "";
  const lecturer =
    header
      .match(
        /(?:giảng viên|gvhd|gv|lecturer)\s*[:\-]\s*([^\n|;,]{2,70})/iu,
      )?.[1]
      .trim() ?? "";
  const semester = source.match(
    /\b(?:hoc k[yi]|hk|semester)\s*:?\s*([123]|iii|ii|i)\b/,
  );
  const year = source.match(/\b(20\d\d)\s*[ /]\s*(20\d\d)\b/);
  const term = [
    semester && "HK" + semester[1].toUpperCase(),
    year && year[1] + "-" + year[2],
  ]
    .filter(Boolean)
    .join(" ");
  const title =
    file.replace(/\.[a-z0-9]{1,6}$/i, "") ||
    header.trim().split("\n")[0].slice(0, 120);
  return { code, chapter, lecturer, term, kind, reasons, title };
}

export function transcript(text: string): Segment[] {
  const result: Segment[] = [];
  let page: number | undefined, slide: number | undefined;
  let seconds: number | undefined, section: string | undefined;
  for (const raw of text.split(/\r?\n/)) {
    let line = raw.trim();
    if (!line) continue;
    const loc = line.match(/^\[(trang|slide)\s+([1-9]\d{0,4})\]\s*/i);
    if (loc) {
      page = loc[1].toLowerCase() === "trang" ? Number(loc[2]) : undefined;
      slide = page ? undefined : Number(loc[2]);
      line = line.slice(loc[0].length);
      seconds = undefined;
    }
    const stamp = line.match(
      /^\[?(?:(\d{1,3}):)?(\d{1,3}):([0-5]\d)\]?(?:\s+|$)/,
    );
    if (stamp && (!stamp[1] || +stamp[2] < 60)) {
      seconds =
        Number(stamp[1] || 0) * 3600 + Number(stamp[2]) * 60 + Number(stamp[3]);
      line = line.slice(stamp[0].length);
    }
    if (/^#{1,6}\s/.test(line)) section = line.replace(/^#+\s+/, "");
    if (line)
      result.push({
        text: line,
        ...(page && { page }),
        ...(slide && { slide }),
        ...(seconds !== undefined && { seconds }),
        ...(section && { section }),
      });
  }
  return result;
}
