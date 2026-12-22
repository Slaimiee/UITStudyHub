import { test, expect } from "vitest";
import { strToU8, zipSync } from "fflate";
import { extractFile } from "./extractSource";
function zip(name: string, files: Record<string, string>) {
  const bytes = zipSync(
    Object.fromEntries(
      Object.entries(files).map(([path, xml]) => [path, strToU8(xml)]),
    ),
  );
  return new File([new Uint8Array(bytes)], name);
}
function pdf(text: string) {
  const stream = "BT /F1 12 Tf 10 80 Td (" + text + ") Tj ET\n";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] /Resources << /Font << /F1 5 0 R >> >> /Contents 6 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Length " + stream.length + " >>\nstream\n" + stream + "endstream",
  ];
  let data = "%PDF-1.4\n";
  const offsets = objects.map((o, i) => {
    const off = data.length;
    data += i + 1 + " 0 obj\n" + o + "\nendobj\n";
    return String(off).padStart(10, "0") + " 00000 n \n";
  });
  data +=
    "xref\n0 7\n0000000000 65535 f \n" +
    offsets.join("") +
    "trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n" +
    data.length +
    "\n%%EOF\n";
  return new File([data], "a.pdf");
}
test("PDF page number survives a blank first page", async () => {
  expect(await extractFile(pdf("IT004"))).toEqual([{ page: 2, text: "IT004" }]);
  await expect(extractFile(pdf(""))).rejects.toThrow("OCR");
}, 20000);
test("DOCX joins runs without inventing page numbers", async () => {
  const doc = zip("quiz.docx", {
    "word/document.xml":
      '<w:document xmlns:w="urn:w"><w:body><w:p><w:r><w:t>Đề </w:t></w:r><w:r><w:t>thi &amp; SQL</w:t></w:r></w:p></w:body></w:document>',
    "word/comments.xml": "private",
  });
  expect(await extractFile(doc)).toEqual([
    { section: "Đoạn văn bản 1", text: "Đề thi & SQL" },
  ]);
});
test("PPTX follows presentation order and preserves empty slide positions", async () => {
  const file = zip("slides.pptx", {
    "ppt/presentation.xml":
      '<presentation xmlns:r="urn:r"><sldIdLst><sldId r:id="B"/><sldId r:id="A"/></sldIdLst></presentation>',
    "ppt/_rels/presentation.xml.rels":
      '<Relationships><Relationship Type="t/slide" Id="A" Target="slides/slide1.xml"/><Relationship Type="t/slide" Id="B" Target="slides/slide2.xml"/></Relationships>',
    "ppt/slides/slide1.xml": "<sld><p><t>Hello</t></p></sld>",
    "ppt/slides/slide2.xml": "<sld/>",
  });
  expect(await extractFile(file)).toEqual([{ slide: 2, text: "Hello" }]);
});
test("invalid data, excessive expansion and entity declarations are rejected", async () => {
  for (const xml of ["<document/>".repeat(2), "<!DOCTYPE document><document/>"])
    await expect(
      extractFile(zip("f.docx", { "word/document.xml": xml })),
    ).rejects.toThrow("cấu trúc");
  await expect(
    extractFile(
      zip("f.docx", { "word/document.xml": "a".repeat(8 * 1024 * 1024 + 1) }),
    ),
  ).rejects.toThrow("quá lớn");
  await expect(extractFile(new File(["scan"], "scan.png"))).rejects.toThrow(
    "OCR",
  );
  await expect(extractFile(new File(["\0"], "bad.sql"))).rejects.toThrow();
});
test("plain code preserves indentation", async () => {
  expect(await extractFile(new File(["SELECT\r\n  1"], "QUERY.SQL"))).toEqual([
    { section: "Dòng 1–2", text: "SELECT\n  1" },
  ]);
});
