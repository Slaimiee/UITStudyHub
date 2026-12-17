import { useEffect, useRef, useState } from "react";
import {
  getDocument,
  GlobalWorkerOptions,
  PDFDataRangeTransport,
  type PDFDocumentProxy,
  type PDFPageProxy,
} from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import "./pdf.css";

GlobalWorkerOptions.workerSrc = worker;

// PDF.js requests only the byte ranges it needs from the local Blob.
class LocalRanges extends PDFDataRangeTransport {
  private closed = false;
  constructor(
    private file: Blob,
    private fail: () => void,
  ) {
    super(file.size, null);
  }
  override requestDataRange(begin: number, end: number) {
    void this.file
      .slice(begin, end)
      .arrayBuffer()
      .then((bytes) => {
        if (!this.closed) this.onDataRange(begin, new Uint8Array(bytes));
      })
      .catch(() => {
        if (!this.closed) this.fail();
      });
  }
  override abort() {
    this.closed = true;
  }
}

type Props = { blob: Blob; page: number; onPage: (page: number) => void };
const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll("đ", "d")
    .replace(/\s+/g, " ")
    .trim();

async function textOf(sheet: PDFPageProxy) {
  return (await sheet.getTextContent()).items
    .map((i) => ("str" in i ? i.str : ""))
    .join(" ")
    .trim();
}

export function PdfReader({ blob, page, onPage }: Props) {
  const [loaded, setLoaded] = useState<{ blob: Blob; pdf: PDFDocumentProxy }>();
  const [failure, setFailure] = useState("");
  const [zoom, setZoom] = useState(100);
  const [width, setWidth] = useState(0);
  const [text, setText] = useState<string>();
  const [status, setStatus] = useState("");
  const [results, setResults] = useState<number[]>([]);
  const [searching, setSearching] = useState(false);
  const job = useRef(0);
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pdf = loaded?.blob === blob ? loaded.pdf : undefined;
  const current = Math.max(1, Math.min(page, pdf?.numPages ?? 1));
  const cache = useRef(new Map<number, string>());

  useEffect(() => {
    setFailure("");
    setStatus("");
    setResults([]);
    setSearching(false);
    cache.current.clear();
    let disposed = false;
    const range = new LocalRanges(blob, () => {
      if (!disposed) setFailure("Không đọc được tệp trên máy.");
    });
    const loading = getDocument({
      range,
      disableStream: true,
      disableAutoFetch: true,
      rangeChunkSize: 128 * 1024,
      maxImageSize: 24_000_000,
    });
    void loading.promise
      .then((pdf) => {
        if (!disposed) setLoaded({ blob, pdf });
      })
      .catch((e: unknown) => {
        if (!disposed)
          setFailure(
            e instanceof Error && e.name === "PasswordException"
              ? "PDF có mật khẩu. Hãy mở bằng trình đọc trên máy."
              : "Không mở được PDF. Hãy kiểm tra tệp gốc.",
          );
      });
    return () => {
      disposed = true;
      job.current++;
      range.abort();
      void loading.destroy().catch(() => {});
    };
  }, [blob]);
  useEffect(() => {
    if (pdf && page !== current) onPage(current);
  }, [pdf, current, page, onPage]);
  useEffect(() => {
    if (!pdf || !frame.current) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.floor(entry.contentRect.width)),
    );
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, [pdf]);
  useEffect(() => {
    const target = canvas.current;
    if (!pdf || !target || !width) return;
    let disposed = false;
    let render: ReturnType<PDFPageProxy["render"]> | undefined;
    let sheet: PDFPageProxy | undefined;
    setText(undefined);
    target.width = 0;
    frame.current?.scrollTo(0, 0);
    async function paint(doc: PDFDocumentProxy, output: HTMLCanvasElement) {
      sheet = await doc.getPage(current);
      if (disposed) return;
      const base = sheet.getViewport({ scale: 1 });
      const scale = (width * zoom) / 100 / base.width;
      const ratio = Math.min(
        devicePixelRatio,
        2,
        4096 / (Math.max(base.width, base.height) * scale),
      );
      const viewport = sheet.getViewport({ scale: scale * ratio });
      output.width = Math.floor(viewport.width);
      output.height = Math.floor(viewport.height);
      output.style.width = (width * zoom) / 100 + "px";
      render = sheet.render({ canvas: output, viewport });
      await render.promise;
      if (disposed) return;
      const raw = await textOf(sheet).catch(() => "");
      if (!disposed) setText(raw);
    }
    void paint(pdf, target).catch(() => {
      if (!disposed)
        setFailure("Không thể hiển thị trang này. Hãy kiểm tra tệp gốc.");
    });
    return () => {
      disposed = true;
      render?.cancel();
      sheet?.cleanup();
    };
  }, [pdf, current, width, zoom]);

  async function search(query: string) {
    const needle = normalize(query);
    if (!needle || !pdf) return;
    const id = ++job.current;
    setResults([]);
    setSearching(true);
    const hits: number[] = [];
    let readable = false;
    try {
      for (let i = 1; i <= pdf.numPages; i++) {
        if (id !== job.current) return;
        setStatus("Đang tìm trên trang " + i + " / " + pdf.numPages);
        let raw = cache.current.get(i);
        if (raw === undefined) {
          const sheet = await pdf.getPage(i);
          raw = normalize(await textOf(sheet));
          if (i !== current) sheet.cleanup();
          if (id !== job.current) return;
          if (cache.current.size >= 100) cache.current.clear();
          cache.current.set(i, raw);
        }
        if (raw) readable = true;
        if (raw.includes(needle)) hits.push(i);
      }
      setResults(hits);
      setStatus(
        readable
          ? hits.length + " trang khớp. Chỉ tìm trên phần văn bản đọc được."
          : "Không tìm thấy lớp văn bản. Tệp quét có thể cần OCR.",
      );
    } catch {
      if (id === job.current) setStatus("Không thể tìm hết tài liệu.");
    } finally {
      if (id === job.current) setSearching(false);
    }
  }
  if (failure) return <p role="alert">{failure}</p>;
  if (!pdf) return <p role="status">Đang mở PDF…</p>;
  return (
    <section className="pdf-reader" aria-label="Trình đọc PDF">
      <div className="pdf-tools">
        <button
          type="button"
          aria-label="Trang trước"
          disabled={current <= 1}
          onClick={() => onPage(current - 1)}
        >
          ←
        </button>
        <form
          key={current}
          onSubmit={(e) => {
            e.preventDefault();
            onPage(Number(new FormData(e.currentTarget).get("page")));
          }}
        >
          <input
            type="number"
            name="page"
            aria-label="Số trang PDF"
            min={1}
            max={pdf.numPages}
            defaultValue={current}
            required
          />
          <span>/ {pdf.numPages}</span>
          <button type="submit">Đến</button>
        </form>
        <button
          type="button"
          aria-label="Trang sau"
          disabled={current >= pdf.numPages}
          onClick={() => onPage(current + 1)}
        >
          →
        </button>
        <div>
          <button
            type="button"
            aria-label="Thu nhỏ PDF"
            disabled={zoom <= 50}
            onClick={() => setZoom(zoom - 25)}
          >
            −
          </button>
          <button
            type="button"
            aria-label="Vừa chiều rộng"
            onClick={() => setZoom(100)}
          >
            {zoom}%
          </button>
          <button
            type="button"
            aria-label="Phóng to PDF"
            disabled={zoom >= 250}
            onClick={() => setZoom(zoom + 25)}
          >
            +
          </button>
        </div>
      </div>
      <form
        className="pdf-search"
        onSubmit={(e) => {
          e.preventDefault();
          if (!searching)
            void search(String(new FormData(e.currentTarget).get("query")));
        }}
      >
        <input
          key={blob.size}
          type="search"
          name="query"
          aria-label="Tìm trong PDF"
          placeholder="Tìm trong PDF"
          required
          disabled={searching}
        />
        {searching ? (
          <button
            type="button"
            onClick={() => {
              job.current++;
              setSearching(false);
              setStatus("Đã dừng tìm kiếm.");
            }}
          >
            Dừng
          </button>
        ) : (
          <button className="outline" type="submit">
            Tìm
          </button>
        )}
      </form>
      <small aria-live="polite">{status}</small>
      {results.length > 0 && (
        <div className="pdf-hits">
          {results.map((n) => (
            <button type="button" key={n} onClick={() => onPage(n)}>
              Trang {n}
            </button>
          ))}
        </div>
      )}
      <div
        ref={frame}
        className="pdf-frame"
        tabIndex={0}
        role="region"
        aria-label={"Trang PDF " + current}
      >
        <canvas ref={canvas} aria-label={"Nội dung trang " + current} />
      </div>
      {text === undefined ? (
        <small role="status">Đang tải trang…</small>
      ) : text ? (
        <details>
          <summary>Văn bản trang {current}</summary>
          <p>{text}</p>
        </details>
      ) : (
        <small>
          Trang không có chữ trích xuất được. Bản quét có thể cần OCR.
        </small>
      )}
    </section>
  );
}
