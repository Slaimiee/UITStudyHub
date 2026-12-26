import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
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

async function withDesktop(fn) {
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
    if (status === 302) res.setHeader("Location", "/unexpected");
    res.writeHead(status, { "content-type": "application/json" });
    res.end(
      JSON.stringify(
        status === 200
          ? req.url === "/tools"
            ? { tools: [tool] }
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
