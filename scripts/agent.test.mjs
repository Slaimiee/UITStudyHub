import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { ToolListChangedNotificationSchema } from "@modelcontextprotocol/sdk/types.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
const { test } = process.env.VITEST
  ? await import("vitest")
  : await import("node:test");
const script = fileURLToPath(new URL("agent.mjs", import.meta.url));
const token = randomUUID();
const tool = {
  name: "study",
  description: "Read a lesson",
  inputSchema: { type: "object", properties: { id: { type: "string" } } },
};
const params = { name: tool.name, arguments: { id: "Bài một" } };
const result = { lesson: "Đây là dữ liệu giả." };

async function withDesktop(fn, available = [tool]) {
  const seen = [];
  let status = 200;
  const app = createServer(async (req, res) => {
    let body = "";
    req.setEncoding("utf8");
    for await (const chunk of req) body += chunk;
    seen.push([
      req.method,
      req.url,
      req.headers.authorization === "Bearer " + token,
      JSON.parse(body),
    ]);
    if (status === "disconnect") return req.socket.destroy();
    if (status === 302) res.setHeader("Location", "/unexpected");
    res.writeHead(status, { "content-type": "application/json" });
    res.end(
      JSON.stringify(
        status === 200
          ? req.url === "/tools"
            ? { tools: available }
            : result
          : { error: token },
      ),
    );
  });
  app.listen(0, "127.0.0.1");
  await once(app, "listening");
  try {
    await fn({
      env: { UITSTUDY_TOKEN: token, UITSTUDY_PORT: String(app.address().port) },
      seen,
      setStatus: (n) => (status = n),
    });
  } finally {
    app.close();
  }
}
test("SDK client lists live tools, sends UTF-8 and honors permission revocation", async () => {
  await withDesktop(async ({ env, seen, setStatus }) => {
    const client = new Client({ name: "qa", version: "1.0" });
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [script],
      env,
      stderr: "pipe",
    });
    let errors = "";
    transport.stderr.on("data", (buf) => (errors += buf));
    try {
      await client.connect(transport);
      assert.deepEqual((await client.listTools()).tools, [tool]);
      const answer = await client.callTool(params);
      assert.deepEqual(JSON.parse(answer.content[0].text), result);
      assert.deepEqual(seen, [
        ["POST", "/tools", true, { pid: transport.pid }],
        ["POST", "/call", true, params],
      ]);
      assert.ok(transport.pid > 0);
      await new Promise((resolve) => setTimeout(resolve, 13000));
      assert.deepEqual(seen[2], [
        "POST",
        "/tools",
        true,
        { pid: transport.pid },
      ]);
      setStatus(403);
      const denied = await client.callTool(params);
      assert.equal(denied.isError, true);
      assert.match(denied.content[0].text, /403/);
      assert.equal(JSON.stringify(denied).includes(token), false);
      await assert.rejects(client.listTools(), /403/);
      assert.equal(errors.includes(token), false);
    } finally {
      await client.close();
    }
  });
}, 30000);
test("a client with cached tools registers, retries busy and stops after denial", async () => {
  await withDesktop(async ({ env, seen, setStatus }) => {
    const client = new Client({ name: "cached", version: "1.0" });
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [script],
      env,
      stderr: "pipe",
    });
    try {
      setStatus(409);
      await client.connect(transport);
      const waitForRequests = async (count) => {
        for (let i = 0; i < 120 && seen.length < count; i++)
          await new Promise((resolve) => setTimeout(resolve, 50));
        assert.equal(seen.length, count);
        assert.deepEqual(seen[count - 1], [
          "POST",
          "/tools",
          true,
          { pid: transport.pid },
        ]);
      };
      await waitForRequests(1);
      setStatus(403);
      await waitForRequests(2);
      await new Promise((resolve) => setTimeout(resolve, 13000));
      assert.equal(seen.length, 2);
    } finally {
      await client.close();
    }
  });
}, 30000);
test("SDK survives a dropped socket, announces recovered tools, and never retries a write", async () => {
  await withDesktop(async ({ env, seen, setStatus }) => {
    const client = new Client({ name: "recovery", version: "1" });
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [script],
      env,
      stderr: "pipe",
    });
    let logs = "",
      changes = 0;
    transport.stderr.on("data", (buf) => (logs += buf));
    client.setNotificationHandler(ToolListChangedNotificationSchema, () => {
      changes++;
    });
    try {
      setStatus(503);
      await client.connect(transport);
      assert.equal(client.getServerCapabilities().tools.listChanged, true);
      const fallback = (await client.listTools()).tools;
      assert.deepEqual(
        fallback.map((t) => t.name),
        ["connection_status", "outline", "contents", "read_file", "submit"],
      );
      assert.equal(fallback[0].annotations.readOnlyHint, true);
      setStatus(429);
      const offline = await client.callTool({
        name: "connection_status",
        arguments: {},
      });
      assert.deepEqual(JSON.parse(offline.content[0].text), {
        connected: false,
        reason: "HTTP 429",
      });
      assert.ok(seen.every((row) => row[1] === "/tools"));
      assert.deepEqual((await client.listTools()).tools, fallback);
      setStatus(200);
      for (let i = 0; i < 220 && !changes; i++)
        await new Promise((resolve) => setTimeout(resolve, 50));
      assert.equal(changes, 1);
      const online = await client.callTool({
        name: "connection_status",
        arguments: {},
      });
      assert.deepEqual(JSON.parse(online.content[0].text), {
        connected: true,
        refreshTools: true,
      });
      assert.deepEqual((await client.listTools()).tools, [tool]);
      setStatus("disconnect");
      const dropped = await client.callTool(params);
      assert.equal(dropped.isError, true);
      assert.match(
        dropped.content[0].text,
        /ECONNRESET|EPIPE|ERR_STREAM_PREMATURE_CLOSE/,
      );
      assert.equal(dropped.content[0].text.includes(token), false);
      setStatus(200);
      await new Promise((resolve) => setTimeout(resolve, 1000));
      assert.equal(seen.filter((row) => row[1] === "/call").length, 1);
      assert.equal(seen.at(-1)[1], "/tools");
      setStatus(401);
      await assert.rejects(client.listTools(), /401/);
      const count = seen.length;
      assert.equal((await client.callTool(params)).isError, true);
      assert.equal(seen.length, count);
      assert.equal(logs.includes(token), false);
      assert.match(logs, /Đã kết nối lại/);
    } finally {
      await client.close();
    }
  });
}, 30000);
test("initial discovery waits for a busy Desktop without replaying calls", async () => {
  await withDesktop(async ({ env, seen, setStatus }) => {
    setStatus(409);
    const client = new Client({ name: "startup", version: "1" });
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [script],
      env,
      stderr: "pipe",
    });
    try {
      await client.connect(transport);
      const listing = client.listTools();
      for (let i = 0; i < 50 && !seen.length; i++)
        await new Promise((resolve) => setTimeout(resolve, 20));
      assert.equal(seen.length, 1);
      setStatus(200);
      assert.deepEqual((await listing).tools, [tool]);
      assert.deepEqual(
        seen.map((row) => row[1]),
        ["/tools", "/tools"],
      );
    } finally {
      await client.close();
    }
  });
});
async function cli(mode, env) {
  const child = spawn(process.execPath, [script, mode], {
    env: { ...process.env, ...env },
    windowsHide: true,
  });
  const closed = once(child, "close");
  let out = "",
    err = "";
  child.stdout.setEncoding("utf8").on("data", (s) => (out += s));
  child.stderr.setEncoding("utf8").on("data", (s) => (err += s));
  child.stdin.end(JSON.stringify(params));
  const [code] = await closed;
  assert.equal((out + err).includes(token), false);
  return { code, out, err };
}
test("CLI checks port and token and never follows a redirect", async () => {
  await withDesktop(async ({ env, seen, setStatus }) => {
    assert.deepEqual(JSON.parse((await cli("--tools", env)).out), {
      tools: [tool],
    });
    assert.deepEqual(JSON.parse((await cli("--call", env)).out), result);
    setStatus(302);
    const denied = await cli("--call", env);
    assert.equal(denied.code, 1);
    assert.match(denied.err, /302/);
    assert.equal(
      (await cli("--call", { ...env, UITSTUDY_PORT: "80@other" })).code,
      1,
    );
    assert.equal((await cli("--call", { ...env, UITSTUDY_TOKEN: "" })).code, 1);
    assert.equal(seen.length, 3);
  });
}, 30000);

test("QA tunnel rejects writes, files and arguments before Desktop, and only returns IT004 metadata", async () => {
  await withDesktop(async ({ env, seen }) => {
    const c = new Client({ name: "qa-tunnel", version: "1" });
    const t = new StdioClientTransport({
      command: process.execPath,
      args: [fileURLToPath(new URL("tunnel-qa.mjs", import.meta.url))],
      env: { ...env, UITSTUDY_QA19: "readonly" },
      stderr: "pipe",
    });
    try {
      await c.connect(t);
      assert.deepEqual((await c.listTools()).tools, []);
      for (const name of ["submit", "read_file", "study", "contents"]) {
        const response = await c.callTool({
          name,
          arguments: name === "contents" ? { id: "invalid" } : {},
        });
        assert.equal(response.isError, true);
      }
      assert.ok(seen.every((row) => row[1] === "/tools"));
      assert.equal(
        (await c.callTool({ name: "outline", arguments: {} })).isError,
        true,
      );
    } finally {
      await c.close();
    }
  });
});

test("cached initial read requests recover without relisting and cannot exceed the live grant", async () => {
  const available = ["outline", "contents"].map((name) => ({ ...tool, name }));
  await withDesktop(async ({ env, setStatus, seen }) => {
    const client = new Client({ name: "cached-discovery", version: "1" });
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [script],
      env,
      stderr: "pipe",
    });
    try {
      setStatus(503);
      await client.connect(transport);
      const first = (await client.listTools()).tools;
      assert.deepEqual(
        first.map((t) => t.name),
        ["connection_status", "outline", "contents", "read_file", "submit"],
      );
      assert.ok(first.slice(0, -1).every((t) => t.annotations.readOnlyHint));
      assert.equal(first.at(-1).annotations.readOnlyHint, false);
      const read = (name) => client.callTool({ name, arguments: {} });
      assert.equal((await read("contents")).isError, true);
      assert.equal(seen.filter((r) => r[1] === "/call").length, 0);
      setStatus(200);
      for (const name of ["outline", "contents"])
        assert.deepEqual(
          JSON.parse((await read(name)).content[0].text),
          result,
        );
      available.pop();
      assert.equal((await read("contents")).isError, true);
      assert.deepEqual(
        seen.filter((r) => r[1] === "/call").map((r) => r[3].name),
        ["outline", "contents"],
      );
    } finally {
      await client.close();
    }
  }, available);
}, 20000);

test("cached submit requires a live grant, never queues offline or retries", async () => {
  const available = [{ ...tool, name: "submit" }];
  await withDesktop(async ({ env, seen, setStatus }) => {
    const c = new Client({ name: "qa", version: "1.0" });
    try {
      setStatus(503);
      await c.connect(
        new StdioClientTransport({
          command: process.execPath,
          args: [script],
          env,
          stderr: "pipe",
        }),
      );
      assert.ok((await c.listTools()).tools.find((t) => t.name === "submit"));
      const send = () =>
        c.callTool({
          name: "submit",
          arguments: { actions: [{ op: "chapter", name: "QA" }] },
        });
      assert.equal((await send()).isError, true);
      setStatus(200);
      assert.deepEqual(JSON.parse((await send()).content[0].text), result);
      available.pop();
      assert.equal((await send()).isError, true);
      assert.equal(seen.filter((r) => r[1] === "/call").length, 1);
    } finally {
      await c.close();
    }
  }, available);
}, 20000);
