// MCP over stdio. Only Desktop authorizes and commits changes to the active vault.
import { request } from "node:http";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListToolsResultSchema,
} from "@modelcontextprotocol/sdk/types.js";

const maxBytes = 96 * 1024 * 1024;
const { UITSTUDY_PORT: port, UITSTUDY_TOKEN: token } = process.env;
class SafeError extends Error {}
const message = (e) =>
  e instanceof SafeError
    ? e.message
    : "Không kết nối được UITStudyHub. Kiểm tra Desktop và quyền Agent. Kiểm tra lịch sử trước khi gửi lại.";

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
    throw new SafeError(
      "Desktop từ chối yêu cầu (HTTP " +
        response.statusCode +
        "). Kiểm tra quyền và lịch sử trước khi gửi lại.",
    );
  }
  const result = await limited(response);
  if (JSON.stringify(result).includes(token))
    throw new SafeError("Phản hồi chứa thông tin kết nối.");
  return result;
}
async function list(signal) {
  const { tools } = ListToolsResultSchema.parse(
    await post("/tools", process.argv[2] ? {} : { pid: process.pid }, signal),
  );
  return { tools };
}
async function call(params, signal) {
  const { name, arguments: args = {} } = CallToolRequestSchema.parse({
    method: "tools/call",
    params,
  }).params;
  return post("/call", { name, arguments: args }, signal);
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
  if (mode) {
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
    { name: "uitstudyhub", version: "0.19.0" },
    { capabilities: { tools: {} } },
  );
  // One lease per stdio process. Stop probing when Desktop closes the port.
  let timer;
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      try {
        await post("/tools", { pid: process.pid }, AbortSignal.timeout(10000));
        schedule();
      } catch {
        // A subsequent successful tools/list can restart the lease.
      }
    }, 12000);
    timer.unref();
  }
  server.setRequestHandler(ListToolsRequestSchema, async (_, extra) => {
    try {
      const result = await list(extra.signal);
      schedule();
      return result;
    } catch (e) {
      throw new SafeError(message(e));
    }
  });
  server.setRequestHandler(CallToolRequestSchema, async ({ params }, extra) => {
    try {
      const result = await call(params, extra.signal);
      return { content: [{ type: "text", text: JSON.stringify(result) }] };
    } catch (e) {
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
