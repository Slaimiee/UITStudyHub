import { expect, test } from "vitest";
import {
  getDocument,
  PDFDataRangeTransport,
} from "pdfjs-dist/legacy/build/pdf.mjs";
import { createSearchIndex, normalizeSearch } from "./searchIndex";

function percentile(samples: number[], fraction: number) {
  return Number(
    [...samples]
      .sort((a, b) => a - b)
      [Math.ceil(samples.length * fraction) - 1].toFixed(3),
  );
}

test("tìm chuỗi liên tiếp, giữ thứ tự, bỏ dấu và giới hạn kết quả", () => {
  const rows = ["ĐỒ THỊ", "Đồ    thị đồ thị", "CNTT", "AAAAA", "SQL"];
  const find = createSearchIndex(rows, (s) => s);
  expect(find("do thi")).toEqual(rows.slice(0, 2));
  expect(find("đồ\tTHỊ", 1)).toEqual([rows[0]]);
  expect(find("đ")).toEqual(rows.slice(0, 2));
  expect(find("  ", 2)).toEqual(rows.slice(0, 2));
  expect(find("do thi", 0)).toEqual([]);
  expect(find("aaaa")).toEqual(["AAAAA"]);
  expect(find("đồ thị cntt")).toEqual([]);
  expect(find(".*")).toEqual([]);
});

test("p95 tìm trên 10.000 câu và 1.000 tên tài liệu dưới 300 ms", () => {
  const rows = Array.from({ length: 11000 }, (_, i) =>
    i < 10000
      ? "IT00" +
        (1 + (i % 8)) +
        " · Câu " +
        i +
        " · Chương " +
        (1 + (i % 12)) +
        " · " +
        [
          "Sắp xếp và tìm kiếm",
          "Độ phức tạp tính toán",
          "Truy vấn nhóm dữ liệu",
          "Bộ nhớ và tiến trình",
          "Mạng máy tính",
        ][i % 5] +
        " · Hãy phân tích trường hợp số " +
        i
      : "Tài liệu " +
        (i - 9999) +
        " · Đề thi học kỳ " +
        ((i % 2) + 1) +
        " năm " +
        (2018 + (i % 9)) +
        " · Bài giảng đại học.pdf",
  );
  const queries = [
    "do phuc tap",
    "dE THI hoc ky",
    "tài liệu 1000",
    "CÂU 9999",
    "IT004",
    "tiến trình",
    "truy van",
    "so 555",
    "không có kết quả",
    "Đ",
    "mạng máy tính",
    "pdf",
  ];
  const start = performance.now();
  const find = createSearchIndex(rows, (s) => s);
  const buildMs = performance.now() - start;
  const keys = rows.map(normalizeSearch);
  const expected = queries.map((q) => {
    const needle = normalizeSearch(q);
    return rows.filter((_, i) => keys[i].includes(needle));
  });
  queries.forEach((q, i) => expect(find(q)).toEqual(expected[i]));
  const elapsed: number[] = [];
  for (let round = 0; round < 30; round++) {
    for (const [index, query] of queries.entries()) {
      const begin = performance.now();
      const results = find(query);
      elapsed.push(performance.now() - begin);
      expect(results.length).toBe(expected[index].length);
    }
  }
  const p95 = percentile(elapsed, 0.95);
  console.info("Search ms", {
    buildMs: Math.round(buildMs),
    count: elapsed.length,
    p50: percentile(elapsed, 0.5),
    p95,
    max: percentile(elapsed, 1),
  });
  expect(p95).toBeLessThan(300);
}, 30000);

// Plain ASCII keeps byte offsets identical to string offsets, including xref.
function syntheticPdf(pages: number, interleaved = false) {
  const pageId = (i: number) => 4 + i * (interleaved ? 2 : 1);
  const pageObject = (p: number) =>
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents " +
    (interleaved ? pageId(p - 1) + 1 : 3 + pages + p) +
    " 0 R >>";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Count " +
      pages +
      " /Kids [" +
      Array.from({ length: pages }, (_, i) => pageId(i) + " 0 R").join(" ") +
      "] >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  for (let p = 1; p <= pages; p++) {
    if (!interleaved) objects.push(pageObject(p));
  }
  for (let p = 1; p <= pages; p++) {
    if (interleaved) objects.push(pageObject(p));
    const stream =
      "BT /F1 12 Tf 50 785 Td 15 TL (StudyHub page " +
      p +
      ") Tj T*\n" +
      Array.from(
        { length: 44 },
        (_, i) =>
          "(Lesson " +
          p +
          ", row " +
          i +
          " - index and verify the answer.) Tj T*",
      ).join("\n") +
      "\nET\n" +
      Array.from(
        { length: 512 },
        (_, i) => 35 + i + " 30 1 " + (10 + ((i * p) % 45)) + " re f",
      ).join("\n") +
      "\n";
    objects.push(
      "<< /Length " + stream.length + " >>\nstream\n" + stream + "endstream",
    );
  }
  let body = "%PDF-1.4\n";
  const offsets = objects.map((object, i) => {
    const offset = body.length;
    body += i + 1 + " 0 obj\n" + object + "\nendobj\n";
    return String(offset).padStart(10, "0") + " 00000 n \n";
  });
  const count = objects.length + 1;
  const xref =
    "xref\n0 " +
    count +
    "\n0000000000 65535 f \n" +
    offsets.join("") +
    "trailer\n<< /Size " +
    count +
    " /Root 1 0 R >>\nstartxref\n" +
    body.length +
    "\n%%EOF\n";
  return new TextEncoder().encode(body + xref);
}

test.each([false, true])(
  "PDF.js đọc 200 trang, mô tả xen kẽ nội dung: %s",
  async (interleaved) => {
    const bytes = syntheticPdf(200, interleaved);
    let transferred = 0;
    class Ranges extends PDFDataRangeTransport {
      requestDataRange(start: number, end: number) {
        const chunk = bytes.slice(start, end);
        transferred += chunk.length;
        queueMicrotask(() => this.onDataRange(start, chunk));
      }
    }
    const begin = performance.now();
    const task = getDocument({
      standardFontDataUrl: "node_modules/pdfjs-dist/standard_fonts/",
      range: new Ranges(bytes.length, new Uint8Array()),
      disableStream: true,
      disableAutoFetch: true,
      rangeChunkSize: 128 * 1024,
    });
    try {
      const doc = await task.promise;
      expect(doc.numPages).toBe(200);
      const opened = performance.now();
      const times: number[] = [];
      let firstPageBytes = 0;
      const canvasFactory = doc.canvasFactory as {
        create: (
          w: number,
          h: number,
        ) => { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D };
      };
      const renderTimes: number[] = [];
      for (let n = 1; n <= doc.numPages; n++) {
        const now = performance.now();
        const page = await doc.getPage(n);
        const text = (await page.getTextContent()).items
          .map((item) => ("str" in item ? item.str : ""))
          .join(" ");
        times.push(performance.now() - now);
        if (n === 1) firstPageBytes = transferred;
        expect(text).toContain("StudyHub page " + n);
        expect(text).toContain("Lesson " + n + ", row 43");
        if ([1, 100, 200].includes(n)) {
          const start = performance.now();
          const viewport = page.getViewport({ scale: 1 });
          const { canvas, context } = canvasFactory.create(
            viewport.width,
            viewport.height,
          );
          await page.render({ canvas, canvasContext: context, viewport })
            .promise;
          renderTimes.push(Math.round(performance.now() - start));
          expect(context.getImageData(35, 810, 1, 1).data[0]).toBe(0);
          canvas.width = canvas.height = 0;
        }
        page.cleanup();
      }
      console.info("PDF ms", {
        bytes: bytes.length,
        firstPageBytes,
        transferred,
        renderTimes,
        open: Math.round(opened - begin),
        first: times[0].toFixed(2),
        p95: percentile(times, 0.95),
        total: Math.round(performance.now() - begin),
      });
      if (!interleaved) expect(firstPageBytes).toBeLessThan(bytes.length);
      expect(transferred).toBe(bytes.length);
    } finally {
      await task.destroy();
    }
  },
  30000,
);
