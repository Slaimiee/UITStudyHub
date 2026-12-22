import { createServer } from "node:http";
import { spawn } from "node:child_process";
const host = "127.0.0.1";
const origins = new Set([
  "https://uitstudyhub.onrender.com",
  "http://127.0.0.1:4251",
  "http://127.0.0.1:5173",
  "http://localhost:5173",
]);
const fields = [
  "title",
  "chapter",
  "goal",
  "requires",
  "focus",
  "lesson",
  "check",
];
const outlineSchema = {
  type: "object",
  required: ["items"],
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        required: ["source", ...fields],
        properties: {
          source: { type: "integer" },
          ...Object.fromEntries(
            fields.map((k) => [
              k,
              {
                type: "string",
                minLength: 1,
                maxLength: k === "lesson" ? 3000 : 180,
              },
            ]),
          ),
        },
      },
    },
  },
};
function tutorSchema(prompt) {
  const field = { type: "string", minLength: 1, maxLength: 3000 };
  const choices = prompt.includes("Tự tạo phương án");
  const fields = prompt.includes("Trả comment là chuỗi")
    ? { comment: field, points: { type: "number", minimum: 0, maximum: 10 } }
    : {
        prompt: field,
        options: {
          type: "array",
          items: field,
          minItems: choices ? 4 : 0,
          maxItems: choices ? 4 : 0,
        },
        answer: choices
          ? { type: "string", enum: ["A", "B", "C", "D"] }
          : field,
        solution: field,
        hint1: field,
        hint2: field,
        criteria: {
          type: "array",
          minItems: 1,
          maxItems: 4,
          items: { type: "string", minLength: 1, maxLength: 300 },
        },
      };
  return {
    type: "object",
    properties: { ...fields, error: { type: "string" } },
    required: Object.keys(fields),
    additionalProperties: false,
  };
}
let busy = false;
const server = createServer(async (req, res) => {
  const origin = req.headers.origin;
  const fail = (status) => {
    res.writeHead(status);
    res.end();
  };
  if (
    req.headers.host !== "127.0.0.1:16548" ||
    !origins.has(origin) ||
    req.url !== "/draft"
  )
    return fail(403);
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "POST");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Private-Network", "true");
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") return fail(204);
  if (
    req.method !== "POST" ||
    req.headers["content-type"] !== "application/json"
  )
    return fail(400);
  if (busy) return fail(429);
  busy = true;
  try {
    const parts = [];
    let length = 0;
    for await (const chunk of req) {
      length += chunk.length;
      if (length > 64000) return fail(413);
      parts.push(chunk);
    }
    const { prompt } = JSON.parse(Buffer.concat(parts).toString("utf8"));
    if (typeof prompt !== "string" || !prompt.length || prompt.length > 12000)
      return fail(400);
    const answer = await fetch("http://127.0.0.1:16547/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      redirect: "error",
      body: JSON.stringify({
        model: "qwen3.5:4b",
        stream: false,
        think: false,
        format: prompt.startsWith("Dùng tiếng Việt. Dữ liệu JSON")
          ? outlineSchema
          : tutorSchema(prompt),
        prompt,
        options: { temperature: 0, num_ctx: 8192, num_predict: 2048 },
        keep_alive: "1m",
      }),
      signal: AbortSignal.timeout(300000),
    });
    if (!answer.ok) return fail(502);
    const result = await answer.json();
    if (result.done_reason === "length" || !result.response) return fail(422);
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ response: result.response }));
  } catch {
    fail(503);
  } finally {
    busy = false;
  }
});
server.requestTimeout = 15000;
server.listen(16548, host, () => {
  const worker = spawn("ollama", ["serve"], {
    windowsHide: true,
    stdio: "ignore",
    env: {
      ...process.env,
      OLLAMA_HOST: "127.0.0.1:16547",
      OLLAMA_NO_CLOUD: "1",
      OLLAMA_ORIGINS: "",
      OLLAMA_NUM_PARALLEL: "1",
    },
  });
  worker.on("error", () => {
    console.error("Không mở được Ollama.");
    server.close();
  });
  worker.on("exit", () => {
    server.close();
    console.log("Đã dừng AI cục bộ.");
  });
  for (const signal of ["SIGINT", "SIGTERM"])
    process.once(signal, () => {
      worker.kill();
      server.close();
    });
  process.on("exit", () => worker.kill());
  console.log("UITStudyHub · AI trên máy · Ctrl+C để dừng");
});
