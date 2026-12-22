import { Unzip, UnzipInflate } from "fflate";
import { SaxesParser } from "saxes";
export type Segment = {
  text: string;
  page?: number;
  slide?: number;
  seconds?: number;
  section?: string;
};
const MiB = 1024 * 1024,
  limit = 1_000_000;
const ocr =
  "Nguồn chưa có lớp văn bản. Hãy dùng OCR trên máy rồi nhập PDF có thể chọn chữ, hoặc dán đoạn trích được phép kèm vị trí gốc.";
const split = "Tài liệu quá lớn. Hãy chia thành các phần nhỏ hơn rồi thử lại.";
const invalid =
  "Không đọc được cấu trúc tài liệu. Hãy xuất lại thành PDF có văn bản hoặc dán đoạn trích.";
function guard(ok: unknown, message = invalid): asserts ok {
  if (!ok) throw Error(message);
}

function decode(bytes: Uint8Array) {
  const encoding =
    bytes[0] === 255 && bytes[1] === 254
      ? "utf-16le"
      : bytes[0] === 254 && bytes[1] === 255
        ? "utf-16be"
        : "utf-8";
  try {
    return new TextDecoder(encoding, { fatal: true })
      .decode(bytes)
      .replace(/\r\n?/g, "\n");
  } catch {
    throw Error("Mã hóa không hỗ trợ. Hãy lưu lại dưới dạng UTF-8.");
  }
}

async function pdfText(file: File) {
  const pdf = import.meta.env.SSR
    ? await import("pdfjs-dist/legacy/build/pdf.mjs")
    : await import("pdfjs-dist");
  if (!import.meta.env.SSR)
    pdf.GlobalWorkerOptions.workerSrc = (
      await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
    ).default;
  const task = pdf.getDocument({
    data: await file.arrayBuffer(),
    stopAtErrors: true,
    disableFontFace: true,
  });
  const found: Segment[] = [];
  try {
    const doc = await task.promise;
    guard(doc.numPages <= 300, "Tối đa 300 trang mỗi PDF. " + split);
    let size = 0;
    for (let page = 1; page <= doc.numPages; page++) {
      const sheet = await doc.getPage(page);
      try {
        const parts: string[] = [];
        for (const item of (await sheet.getTextContent()).items) {
          if (!("str" in item)) continue;
          size += item.str.length + 1;
          guard(size <= limit, split);
          parts.push(item.str + (item.hasEOL ? "\n" : " "));
        }
        const text = parts.join("").trim();
        if (text) found.push({ page, text });
      } finally {
        sheet.cleanup();
      }
    }
  } catch (e) {
    if (e instanceof Error && e.name === "PasswordException")
      throw Error(
        "PDF yêu cầu mật khẩu. Hãy nhập bản được phép đọc không có khóa.",
      );
    if (e instanceof Error && e.message.endsWith(split)) throw e;
    throw Error(invalid);
  } finally {
    await task.destroy();
  }
  return found;
}

const code =
  /\.(?:txt|md|markdown|csv|tsv|tex|log|sql|py|ipynb|sh|java|cs|cpp|cc|cxx|h|hpp|c|js|mjs|ts|tsx|jsx|go|rs|php|rb|r|html?|xml|json|yaml|yml|css|xaml|asm|kt|swift|srt|vtt)$/i;
export async function extractFile(file: File): Promise<Segment[]> {
  guard(file.size, "Tệp trống. Hãy chọn nguồn khác.");
  guard(file.size <= 64 * MiB, split);
  const name = file.name.toLowerCase();
  const head = decodeSignature(
    new Uint8Array(await file.slice(0, 1024).arrayBuffer()),
  );
  let result: Segment[];
  if (head.includes("%PDF-") && (!code.test(name) || name.endsWith(".pdf")))
    result = await pdfText(file);
  else if (/\.(?:docx|pptx)$/.test(name)) {
    guard(head.startsWith("PK\x03\x04"));
    result = await office(
      new Uint8Array(await file.arrayBuffer()),
      name.endsWith(".pptx"),
    );
  } else if (code.test(name)) {
    guard(file.size <= 4 * MiB, split);
    const text = decode(new Uint8Array(await file.arrayBuffer()));
    guard(text.length <= limit, split);
    guard(
      !text.includes("\0") && text.trim(),
      "Tệp không có văn bản hợp lệ. Hãy chọn bản UTF-8.",
    );
    result = [{ text, section: "Dòng 1–" + text.split("\n").length }];
  } else if (
    /\.(?:png|jpe?g|bmp|webp|tiff?|gif|heic)$/.test(name) ||
    file.type.startsWith("image/")
  )
    throw Error(ocr);
  else if (/\.(doc|ppt)$/.test(name))
    throw Error("Hãy lưu lại dưới dạng DOCX, PPTX hoặc PDF có văn bản.");
  else throw Error(invalid);
  guard(result.length, ocr);
  return result;
}
function decodeSignature(bytes: Uint8Array) {
  return String.fromCharCode(...bytes);
}

// Stream selected XML entries only. Archive sizes are untrusted; count real
// decompressed bytes too, including ZIPs which use data descriptors.
function office(bytes: Uint8Array, ppt: boolean) {
  const documents = new Map<string, string>(),
    seen = new Set<string>();
  const main = "ppt/presentation.xml",
    rels = "ppt/_rels/presentation.xml.rels";
  const slide = /^ppt\/slides\/slide\d+\.xml$/;
  let total = 0,
    count = 0;
  const zip = new Unzip((entry) => {
    guard(++count <= 6000, split);
    const name = entry.name;
    if (
      ppt
        ? !(name === main || name === rels || slide.test(name))
        : name !== "word/document.xml"
    )
      return;
    guard(!seen.has(name));
    seen.add(name);
    guard(seen.size <= 502 && (entry.originalSize ?? 0) <= 8 * MiB, split);
    let length = 0;
    const chunks: Uint8Array[] = [];
    entry.ondata = (error, chunk, last) => {
      if (error) throw error;
      total += chunk.length;
      length += chunk.length;
      guard(length <= 8 * MiB && total <= 24 * MiB, split);
      if (chunk.length) chunks.push(chunk);
      if (last) {
        const content = new Uint8Array(length);
        let pos = 0;
        for (const c of chunks) {
          content.set(c, pos);
          pos += c.length;
        }
        documents.set(name, decode(content));
      }
    };
    entry.start();
  });
  zip.register(UnzipInflate);
  try {
    for (let i = 0; i < bytes.length; i += 4096)
      zip.push(bytes.subarray(i, i + 4096), i + 4096 >= bytes.length);
    guard(seen.size === documents.size);
    let size = 0;
    const order: string[] = [],
      targets = new Map<string, string>();
    function parse(name: string, root: string) {
      const xml = documents.get(name);
      guard(xml);
      const parser = new SaxesParser({ xmlns: true });
      let depth = 0,
        content = false,
        line = "";
      const lines: string[] = [];
      parser.on("doctype", () => {
        throw Error(invalid);
      });
      parser.on("opentag", (tag) => {
        if (++depth === 1) guard(tag.local === root);
        guard(depth <= 128, split);
        if (name === main && tag.local === "sldId") {
          const id = Object.values(tag.attributes).find(
            (a) => a.local === "id" && a.prefix,
          )?.value;
          guard(id);
          order.push(id);
          guard(order.length <= 500, split);
        } else if (name === rels && tag.local === "Relationship") {
          const attrs = tag.attributes;
          if (attrs.Type?.value.endsWith("/slide")) {
            guard(
              attrs.Id &&
                attrs.Target &&
                attrs.TargetMode?.value !== "External",
            );
            const target = attrs.Target.value.replace(/^\/ppt\//, "");
            guard(
              /^slides\/slide\d+\.xml$/.test(target) &&
                !targets.has(attrs.Id.value),
            );
            targets.set(attrs.Id.value, "ppt/" + target);
          }
        } else if (tag.local === "t") content = true;
        else if (tag.local === "tab") line += "\t";
        else if (tag.local === "br") line += "\n";
      });
      const append = (s: string) => {
        if (content) {
          size += s.length;
          guard(size <= limit, split);
          line += s;
        }
      };
      parser.on("text", append);
      parser.on("cdata", append);
      parser.on("closetag", (tag) => {
        depth--;
        if (tag.local === "t") content = false;
        if (tag.local === "p" && line.trim()) {
          lines.push(line.trim());
          line = "";
        }
      });
      parser.write(xml).close();
      return lines;
    }
    const output: Segment[] = [];
    if (ppt) {
      parse(main, "presentation");
      parse(rels, "Relationships");
      order.forEach((id, i) => {
        const target = targets.get(id);
        guard(target);
        const text = parse(target, "sld").join("\n");
        if (text) output.push({ slide: i + 1, text });
      });
    } else {
      const lines = parse("word/document.xml", "document");
      for (let i = 0; i < lines.length;) {
        const start = ++i;
        let text = lines[i - 1];
        while (i < lines.length && text.length + lines[i].length < 1800)
          text += "\n" + lines[i++];
        output.push({
          section: "Đoạn văn bản " + start + (start === i ? "" : "–" + i),
          text,
        });
      }
    }
    return output;
  } catch (error) {
    if (error instanceof Error && error.message === split) throw error;
    throw Error(invalid);
  }
}
