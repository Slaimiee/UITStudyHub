import { actionsSchema, batchSchema } from "../src/agentSchema.ts";
// MCP over stdio. Only Desktop authorizes and commits changes to the active vault.
import { request } from "node:http";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListToolsResultSchema,
} from "@modelcontextprotocol/sdk/types.js";

import { setTimeout as wait } from "node:timers/promises";

const connectionTool = {
  name: "connection_status",
  description:
    "Kiểm tra lại kết nối với UITStudyHub Desktop. Khi đã kết nối, tải lại danh sách công cụ MCP.",
  inputSchema: { type: "object", properties: {}, additionalProperties: false },
  annotations: { readOnlyHint: true },
};

const qaTunnel = process.argv[2] === "--qa-tunnel";

// Some hosts keep the first discovery result for the whole chat. Only offer
// candidates. Desktop must still advertise and authorize every call.
const deferredReads = ["outline", "contents"].map((name) => ({
  name,
  description:
    (name === "outline"
      ? "Đọc môn và chương"
      : "Đọc bài, thẻ và danh mục tài liệu") +
    " sau khi Desktop kết nối và xác nhận quyền.",
  inputSchema: connectionTool.inputSchema,
  annotations: { readOnlyHint: true, destructiveHint: false },
}));
const deferredTools = [
  ...deferredReads,
  {
    name: "read_file",
    description: "Đọc tối đa 192 KiB khi Desktop cấp quyền đọc tệp.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string" },
        offset: { type: "integer", minimum: 0 },
      },
      required: ["id"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, destructiveHint: false },
  },
  {
    name: "submit",
    description:
      "Chỉ gửi sau khi kiểm tra môn và quyền bằng outline. Dùng ref $alias. Khi pending, chờ duyệt. Không tự gửi lại.",
    inputSchema: {
      type: "object",
      properties: { actions: actionsSchema },
      required: ["actions"],
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: false,
    },
  },
];
const maxBytes = 96 * 1024 * 1024;
const { UITSTUDY_PORT: port, UITSTUDY_TOKEN: token } = process.env;
class SafeError extends Error {}
class DesktopFailure extends SafeError {
  constructor(status) {
    super(
      "Desktop từ chối yêu cầu (HTTP " +
        status +
        "). Kiểm tra quyền và lịch sử trước khi gửi lại.",
    );
    this.status = status;
  }
}
function temporary(error) {
  if (error instanceof DesktopFailure)
    return [408, 409, 429].includes(error.status) || error.status >= 500;
  return [
    "ECONNREFUSED",
    "ECONNRESET",
    "ETIMEDOUT",
    "EPIPE",
    "EHOSTUNREACH",
    "ENETUNREACH",
    "ABORT_ERR",
    "ERR_STREAM_PREMATURE_CLOSE",
  ].includes(error?.code);
}
function message(e) {
  if (e instanceof SafeError) return e.message;
  const warning = " Kiểm tra lịch sử trước khi gửi lại thay đổi.";
  if (e?.code === "ECONNREFUSED")
    return (
      "Desktop từ chối kết nối (ECONNREFUSED). Mở đúng kho, bật Agent và kiểm tra UITSTUDY_PORT." +
      warning
    );
  if (
    ["ETIMEDOUT", "EACCES", "EPERM", "EHOSTUNREACH", "ENETUNREACH"].includes(
      e?.code,
    )
  )
    return (
      "Không truy cập được Desktop trên 127.0.0.1 (" +
      e.code +
      "). Kiểm tra cổng và quyền truy cập mạng cục bộ. Trong Codex, dùng công cụ MCP đã cấu hình thay vì chạy script trong terminal bị giới hạn mạng." +
      warning
    );
  if (temporary(e))
    return "Kết nối Desktop bị gián đoạn (" + e.code + ")." + warning;
  return "Không nhận được phản hồi hợp lệ từ UITStudyHub Desktop." + warning;
}

async function limited(stream) {
  const chunks = [];
  let size = 0;
  for await (const chunk of stream) {
    size += chunk.length;
    if (size > maxBytes) throw new SafeError("Dữ liệu Agent quá lớn.");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

async function post(path, data, signal) {
  const body = Buffer.from(JSON.stringify(data));
  if (body.length > maxBytes) throw new SafeError("Dữ liệu Agent quá lớn.");
  const response = await new Promise((resolve, reject) => {
    const timeout = AbortSignal.timeout(90_000);
    const req = request(
      {
        hostname: "127.0.0.1",
        port: Number(port),
        path,
        method: "POST",
        agent: false,
        signal: signal ? AbortSignal.any([timeout, signal]) : timeout,
        headers: {
          "Content-Type": "application/json",
          "Content-Length": body.length,
          Authorization: "Bearer " + token,
        },
      },
      resolve,
    );
    req.on("error", reject);
    req.end(body);
  });
  if (response.statusCode !== 200) {
    response.destroy();
    throw new DesktopFailure(response.statusCode);
  }
  const result = await limited(response);
  if (JSON.stringify(result).includes(token))
    throw new SafeError("Phản hồi chứa thông tin kết nối.");
  return result;
}
async function list(signal) {
  const { tools } = ListToolsResultSchema.parse(
    await post(
      "/tools",
      process.argv[2] && !qaTunnel ? {} : { pid: process.pid },
      signal,
    ),
  );
  if (qaTunnel) {
    return {
      tools: tools
        .filter((t) => ["outline", "contents"].includes(t.name))
        .map((t) => ({
          ...t,
          description:
            t.name === "contents"
              ? "QA IT004: chỉ đọc tên bài và số tài liệu, câu hỏi"
              : "QA IT004: chỉ đọc tên môn và chương",
          annotations: { readOnlyHint: true, destructiveHint: false },
        })),
    };
  }
  return { tools };
}
async function call(params, signal) {
  const { name, arguments: args = {} } = CallToolRequestSchema.parse({
    method: "tools/call",
    params,
  }).params;
  if (!qaTunnel) return post("/call", { name, arguments: args }, signal);
  // Enforce the allowlist even when the caller skipped discovery.
  if (!["outline", "contents"].includes(name) || Object.keys(args).length)
    throw new SafeError("Tunnel QA chỉ hỗ trợ đọc danh mục.");
  const scope = await post("/call", { name: "outline", arguments: {} }, signal);
  if (scope.code !== "IT004" || !scope.permissions.includes("read"))
    throw new SafeError("Sai phạm vi QA hoặc thiếu quyền đọc.");
  if (name === "outline")
    return {
      code: scope.code,
      name: scope.name,
      chapters: scope.chapters.map((c) => c.name),
      permissions: ["read"],
    };
  const data = await post("/call", { name, arguments: {} }, signal);
  return {
    lessons: data.notes.map((n) => n.title),
    documentCount: data.docs.length,
    questionCount: data.questions.length,
  };
}
async function main() {
  if (
    !/^[1-9]\d{0,4}$/.test(port ?? "") ||
    Number(port) > 65535 ||
    !/^[A-Za-z0-9._~+/-]+=*$/.test(token ?? "")
  ) {
    throw new SafeError(
      "Cần UITSTUDY_PORT và UITSTUDY_TOKEN hợp lệ từ Desktop.",
    );
  }
  const mode = process.argv[2];
  if (mode && !qaTunnel) {
    if (!["--tools", "--call"].includes(mode))
      throw new SafeError("Chỉ hỗ trợ --tools hoặc --call.");
    const result =
      mode === "--tools"
        ? await list()
        : await call(await limited(process.stdin));
    process.stdout.write(JSON.stringify(result) + "\n");
    return;
  }
  const server = new Server(
    { name: "uitstudyhub", version: "0.19.2" },
    { capabilities: { tools: { listChanged: true } } },
  );
  // A client may cache its tool list. Register even if it never asks for tools.
  const lifetime = new AbortController();
  let timer, probe, denied;
  let retries = 0,
    lastFailure;
  let lastMessage = "";
  function diagnostic(text) {
    if (lastMessage !== text && !lifetime.signal.aborted) {
      process.stderr.write("[UITStudyHub] " + text + "\n");
      lastMessage = text;
    }
  }
  function revoke(error) {
    denied = error;
    diagnostic(
      "Khóa bị từ chối. Kiểm tra phiên Agent và cập nhật cấu hình MCP.",
    );
    stop();
  }
  function stop() {
    clearTimeout(timer);
    lifetime.abort();
  }
  function schedule(delay) {
    clearTimeout(timer);
    if (lifetime.signal.aborted) return;
    timer = setTimeout(() => void check().catch(() => {}), delay);
    timer.unref();
  }
  function check() {
    if (denied) return Promise.reject(denied);
    if (probe) return probe;
    clearTimeout(timer);
    // Heartbeats and tools/list share a single request and one renewal timer.
    probe = list(AbortSignal.any([lifetime.signal, AbortSignal.timeout(10000)]))
      .then((result) => {
        if (lifetime.signal.aborted)
          throw denied || new SafeError("Phiên đã đóng.");
        lastFailure = undefined;
        if (retries) {
          retries = 0;
          diagnostic("Đã kết nối lại.");
          void server.sendToolListChanged().catch(() => {});
        }
        schedule(12000);
        return result;
      })
      .catch((error) => {
        if (lifetime.signal.aborted) throw error;
        if (temporary(error)) {
          const delay = Math.min(30000, 2000 * 2 ** Math.min(retries++, 4));
          const reason =
            error instanceof DesktopFailure
              ? "HTTP " + error.status
              : error.code;
          diagnostic("Desktop tạm ngắt (" + reason + "). Đang tự kết nối lại.");
          schedule(delay);
          lastFailure = reason;
          return {
            tools: qaTunnel
              ? [connectionTool]
              : [connectionTool, ...deferredTools],
          };
        }
        if ([401, 403].includes(error.status)) revoke(error);
        else
          diagnostic(
            "Desktop phản hồi không hợp lệ. Kiểm tra cổng và cấu hình MCP.",
          );
        throw error;
      })
      .finally(() => {
        probe = undefined;
      });
    return probe;
  }
  server.oninitialized = () => schedule(250);
  server.onclose = stop;
  process.stdin.once("end", stop);
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    try {
      // Give a starting/busy Desktop a short grace period before the client
      // caches discovery. Never replay a call or keep stale permissions.
      let result = await check();
      for (const delay of [250, 600]) {
        if (!["HTTP 409", "ECONNREFUSED", "ECONNRESET"].includes(lastFailure))
          break;
        await wait(delay, undefined, { signal: lifetime.signal });
        result = await check();
      }
      return result;
    } catch (e) {
      throw new SafeError(message(e));
    }
  });
  server.setRequestHandler(CallToolRequestSchema, async ({ params }, extra) => {
    try {
      if (denied) throw denied;
      if (params.name === connectionTool.name) {
        await check();
        const status = lastFailure
          ? { connected: false, reason: lastFailure }
          : { connected: true, refreshTools: true };
        return { content: [{ type: "text", text: JSON.stringify(status) }] };
      }

      if (!qaTunnel && deferredTools.some((t) => t.name === params.name)) {
        if (
          params.name === "submit" &&
          !batchSchema.safeParse(params.arguments?.actions).success
        )
          throw new SafeError("Đợt thay đổi không hợp lệ.");
        if (
          deferredReads.some((t) => t.name === params.name) &&
          Object.keys(params.arguments ?? {}).length
        )
          throw new SafeError("Lệnh đọc này không nhận tham số.");
        const current = await check();
        if (lastFailure)
          throw new SafeError(
            "Desktop chưa kết nối (" +
              lastFailure +
              "). Hãy mở đúng kho và bật Agent.",
          );
        if (!current.tools.some((t) => t.name === params.name))
          throw new SafeError("Desktop chưa cấp quyền cho thao tác này.");
      }
      const result = await call(
        params,
        AbortSignal.any([extra.signal, lifetime.signal]),
      );
      return { content: [{ type: "text", text: JSON.stringify(result) }] };
    } catch (e) {
      // A forbidden action does not imply that all access was revoked.
      // Recheck the tool list only. Retrying a write could duplicate changes.
      if (!lifetime.signal.aborted && !extra.signal.aborted) {
        if (e.status === 401) revoke(e);
        else if (temporary(e) || e.status === 403) schedule(250);
      }
      return { isError: true, content: [{ type: "text", text: message(e) }] };
    }
  });
  await server.connect(
    new StdioServerTransport(process.stdin, process.stdout, {
      maxBufferSize: maxBytes,
    }),
  );
}
main().catch((e) => {
  process.stderr.write(message(e) + "\n");
  process.exitCode = 1;
});
