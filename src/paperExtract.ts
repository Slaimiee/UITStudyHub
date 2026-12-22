import type { Resource } from "./resources";
import { analyze } from "./importAnalysis";

export type Seed = {
  source: string;
  position: number;
  code: string;
  prompt: string;
  topic: string;
  format: string;
  answer: string;
  status: string;
  evidence: string;
  options: string[];
};

function segments(doc: Resource) {
  return doc.index?.stale ? [] : (doc.index?.segments ?? []);
}

function paperCode(doc: Resource) {
  const text = [doc.title, ...segments(doc).map((s) => s.text)].join("\n");
  const ids = new Set(
    Array.from(text.matchAll(/mã\s*đề(?:\s*thi)?\s*[:#-]?\s*([\w-]+)/gi), (m) =>
      m[1].toUpperCase(),
    ),
  );
  return ids.size > 1 ? null : ([...ids][0] ?? "");
}

type Block = {
  code: string;
  number: string;
  position: number;
  lines: string[];
};
function blocks(doc: Resource) {
  const result: Block[] = [];
  let current: Block | undefined;
  for (const [position, segment] of segments(doc).entries()) {
    for (const line of segment.text.split(
      /\r?\n|(?<=\S)[ \t]+(?=(?:câu|bài|question)\s*\d+[.:)])/i,
    )) {
      if (doc.index?.kind === "Đáp án") {
        if (/^\s*(?:đáp án|lời giải)\s*[:.\s-]*$/i.test(line)) continue;
        const compact = line.replace(/^\s*đáp án\s*:\s*/i, "").trim();
        if (
          /^\d+[.):-]?\s*[A-F](?:[,;\s]+\d+[.):-]?\s*[A-F])*$/i.test(compact)
        ) {
          for (const entry of compact.matchAll(/(\d+)[.):-]?\s*([A-F])/gi)) {
            result.push({
              code: entry[1],
              number: entry[1],
              position,
              lines: [entry[2]],
            });
          }
          current = undefined;
          continue;
        }
      } else if (/^\s*(?:đáp án|lời giải|hết)(?:\s*:.*|[.\s-]*)$/i.test(line))
        return result;
      const match = line.match(
        /^\s*((?:câu|bài|question|q)\s*(\d+[a-z]?)\b|(?:\d+[a-z]?)(?=[.:)](?:\s|$)))\s*[.:)]?\s*(.*)$/i,
      );
      if (match) {
        current = {
          code: match[1],
          number: (match[2] || match[1]).toUpperCase(),
          position,
          lines: [match[3]],
        };
        result.push(current);
      } else if (current) current.lines.push(line);
    }
  }
  return result.filter((b) => b.lines.join("").trim());
}

function choices(text: string) {
  const markers = [...text.matchAll(/(?:^|\s)([A-F])[.)]\s*/g)];
  const options = markers.map((m, i) =>
    text.slice(m.index! + m[0].length, markers[i + 1]?.index).trim(),
  );
  if (
    options.length >= 2 &&
    markers.every((m, i) => m[1] === "ABCDEF"[i] && options[i]) &&
    text.slice(0, markers[0].index).trim()
  )
    return { prompt: text.slice(0, markers[0].index).trim(), options };
  return { prompt: text, options: [] as string[] };
}

function calculate(prompt: string) {
  const m = prompt.match(
    /^(?:tính(?: giá trị)?\s*:?\s*)?(-?\d{1,7})\s*([+\-*/×÷])\s*(-?\d{1,7})\s*=?\s*[?.]?$/i,
  );
  if (!m) return "";
  const a = Number(m[1]),
    b = Number(m[3]),
    op = m[2];
  if (op === "/" || op === "÷") {
    if (!b) return "";
    let divisor = Math.abs(b);
    for (const factor of [2, 5])
      while (divisor % factor === 0) divisor /= factor;
    if (a % divisor !== 0) return "";
  }
  const value =
    op === "+"
      ? a + b
      : op === "-"
        ? a - b
        : op === "*" || op === "×"
          ? a * b
          : a / b;
  return Number.isFinite(value) ? String(value) : "";
}

function classify(prompt: string, options: string[], computed: string) {
  const format = options.length
    ? "Trắc nghiệm"
    : /thực hành|thao tác|cấu hình/i.test(prompt)
      ? "Thực hành"
      : /viết (?:hàm|mã|chương trình)|code|lập trình|sql|truy vấn/i.test(prompt)
        ? "Mã nguồn"
        : computed || /^tính\s/i.test(prompt)
          ? "Bài tính"
          : "Tự luận";
  const topics: [RegExp, string][] = [
    [/\bsql\b|truy vấn|\bselect\b/i, "SQL"],
    [/phụ thuộc hàm/i, "Phụ thuộc hàm"],
    [/đại số quan hệ/i, "Đại số quan hệ"],
    [/chuẩn hóa|dạng chuẩn/i, "Chuẩn hóa"],
    [/đệ quy/i, "Đệ quy"],
    [/sắp xếp/i, "Sắp xếp"],
    [/đồ thị/i, "Đồ thị"],
  ];
  return {
    format,
    topic: topics.find(([pattern]) => pattern.test(prompt))?.[1] ?? format,
  };
}

// Only pass answer sheets explicitly confirmed as official for this paper.
export function extractPaper(doc: Resource, keys: Resource[]): Seed[] {
  const id = paperCode(doc);
  const answers = new Map<string, { value: string; ref: string }[]>();
  for (const key of keys) {
    if (
      id === null ||
      key.id === doc.id ||
      key.course !== doc.course ||
      key.index?.kind !== "Đáp án" ||
      paperCode(key) !== id
    )
      continue;
    for (const b of blocks(key)) {
      const rows = answers.get(b.number) ?? [];
      rows.push({
        value: b.lines.join("\n").trim(),
        ref: key.title + " (" + key.id + ", đoạn " + (b.position + 1) + ")",
      });
      answers.set(b.number, rows);
    }
  }
  const questions = blocks(doc);
  const seen = new Set<string>(),
    duplicate = new Set<string>();
  for (const q of questions) {
    if (seen.has(q.number)) duplicate.add(q.number);
    seen.add(q.number);
  }
  return questions.map((q) => {
    const { prompt, options } = choices(q.lines.join("\n").trim());
    const computed = calculate(prompt);
    const rows = answers.get(q.number) ?? [];
    const values = rows.map(({ value }) =>
      options.length && /^[a-f]$/i.test(value)
        ? (options["ABCDEF".indexOf(value.toUpperCase())] ?? "")
        : value,
    );
    const explanation = rows.map((r) => r.ref + " → " + r.value);
    if (computed)
      explanation.push("Tính trực tiếp v1 · " + prompt + " → " + computed);
    const ambiguous = duplicate.has(q.number) || id === null;
    if (ambiguous)
      explanation.push("Trùng số câu hoặc có nhiều mã đề. Cần tách đề.");
    const answer = values[0] ?? computed;
    const conflict =
      ambiguous ||
      new Set(values).size > 1 ||
      !!(computed && computed !== answer) ||
      !!(
        options.length &&
        (computed || rows.length) &&
        !options.includes(answer)
      );
    return {
      source: doc.id,
      position: q.position,
      code: (id ? "Mã đề " + id + " · " : "") + q.code,
      prompt,
      options,
      ...classify(prompt, options, computed),
      answer: conflict ? "" : answer,
      status: conflict
        ? "Mâu thuẫn"
        : rows.length
          ? "Chính thức"
          : computed
            ? "Đã kiểm chứng"
            : "Chưa có",
      evidence: explanation.join("\n") || "Cần bổ sung đáp án có nguồn.",
    };
  });
}

export type Frequency = {
  term: string;
  kind: string;
  topic: string;
  count: number;
  total: number;
  evidence: Seed[];
};
export function frequency(docs: Resource[]): Frequency[] {
  const groups = new Map<
    string,
    {
      term: string;
      kind: string;
      papers: Set<string>;
      topics: Map<string, Seed[]>;
    }
  >();
  for (const doc of docs) {
    if (doc.index?.kind !== "Đề thi") continue;
    const questions = extractPaper(doc, []);
    if (!questions.length) continue;
    const header = [
      doc.title,
      doc.name,
      doc.memo,
      segments(doc)[0]?.text.slice(0, 300),
    ]
      .join(" ")
      .replace(/_/g, " ");
    if (/\b(?:AI|ChatGPT|GenAI)\b/i.test(header)) continue;
    const term =
      analyze("paper", [{ text: header }]).term ||
      header.match(/\b20\d\d\b/)?.[0] ||
      "Chưa rõ kỳ";
    const kind =
      (/thi thử|đề thử|mock/i.test(header) ? "Thi thử · " : "") +
      (/giữa k[ỳì]|\bGK\b|midterm/i.test(header)
        ? "Giữa kỳ"
        : /cuối k[ỳì]|\bCK\b|final/i.test(header)
          ? "Cuối kỳ"
          : "Đề thi");
    const key = JSON.stringify([doc.course, term, kind]);
    const group = groups.get(key) ?? {
      term,
      kind,
      papers: new Set<string>(),
      topics: new Map<string, Seed[]>(),
    };
    const signature = JSON.stringify(
      questions.map((q) =>
        [q.prompt, ...q.options].map((s) => s.normalize().replace(/\s+/g, " ")),
      ),
    );
    if (group.papers.has(signature)) continue;
    group.papers.add(signature);
    for (const [topic, q] of new Map(questions.map((q) => [q.topic, q]))) {
      const examples = group.topics.get(topic) ?? [];
      examples.push(q);
      group.topics.set(topic, examples);
    }
    groups.set(key, group);
  }
  return [...groups.values()].flatMap(({ term, kind, papers, topics }) =>
    [...topics].map(([topic, evidence]) => ({
      term,
      kind,
      topic,
      count: evidence.length,
      total: papers.size,
      evidence,
    })),
  );
}

export function arithmeticConflict(q: {
  prompt: string;
  options: string[];
  answer: string;
  solution: string;
}) {
  const verbal = q.prompt
    .trim()
    .match(
      /^(?:hãy\s+)?(?:tính\s+)?(tích|tổng|hiệu|thương) (?:của )?(?:số )?(-?\d+) (?:và|với) (?:số )?(-?\d+)[.?!]?$/i,
    );
  const op = verbal
    ? ["*", "+", "-", "/"][
        ["tích", "tổng", "hiệu", "thương"].indexOf(verbal[1].toLowerCase())
      ]
    : "";
  const expected = calculate(
    verbal ? verbal[2] + op + verbal[3] : q.prompt.trim(),
  );
  if (!expected) return "";
  const answer = (
    q.options.length ? q.options[q.answer.charCodeAt(0) - 65] : q.answer
  )
    ?.trim()
    .replace(",", ".");
  if (
    !answer ||
    !/^[-+]?\d+(?:\.\d+)?$/.test(answer) ||
    Number(answer) !== Number(expected)
  )
    return (
      "Tính trực tiếp v1 · Kết quả " +
      expected +
      " khác đáp án AI " +
      (answer || "chưa rõ") +
      "."
    );
  const equations = q.solution.matchAll(
    /(?:^|[\s:])(-?\d{1,7}\s*[+×÷*\/-]\s*-?\d{1,7})\s*=\s*(-?\d+(?:[.,]\d+)?)(?=\s*[.\n;]|$)/g,
  );
  for (const [, expr, value] of equations) {
    const check = calculate(expr);
    if (check && Number(check) !== Number(value.replace(",", ".")))
      return "Sai phép tính trong lời giải · " + expr + " = " + check + ".";
  }
  return "";
}
