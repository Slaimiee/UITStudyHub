// Dedicated entry point: fail closed if tunnel-client drops the QA environment.
for (const key of Object.keys(process.env)) {
  if (/^(CONTROL_PLANE_|OPENAI_|CLOUDFLARED_)/i.test(key))
    delete process.env[key];
}
if (process.env.UITSTUDY_QA19 !== "readonly") process.exit(1);
process.argv.splice(2, Infinity, "--qa-tunnel");
await import("./agent.mjs");
