import { expect, it } from "vitest";
import { checkPublicEnv } from "../publicEnv.ts";
import { ollamaEnv } from "./ollama-env.mjs";

it("permits offline builds and documented public settings", () => {
  checkPublicEnv({});
  checkPublicEnv({
    MODE: "production",
    VITE_PRIVATE_MODE: "true",
    VITE_SYNC_URL: "",
    VITE_SUPABASE_URL: "https://project.supabase.co",
    VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example",
  });
});

it.each([
  ["VITE_UNEXPECTED", "privateMarker"],
  ["VITE_SUPABASE_PUBLISHABLE_KEY", "sb_secret_privateMarker"],
  ["VITE_SUPABASE_URL", "https://privateMarker@example.org"],
  ["VITE_SYNC_URL", "https://example.org?key=privateMarker"],
  ["VITE_PRIVATE_MODE", "privateMarker"],
])("rejects unsafe %s without logging the value", (name, value) => {
  const run = () => checkPublicEnv({ [name]: value });
  expect(run).toThrow(/public/);
  expect(run).not.toThrow(/privateMarker/);
});

it("keeps system paths and GPU options without sharing application credentials", () => {
  const system = {
    Path: "tools",
    USERPROFILE: "home",
    CUDA_VISIBLE_DEVICES: "0",
    OLLAMA_MODELS: "models",
  };
  const child = ollamaEnv({
    ...system,
    INFISICAL_TOKEN: "privateMarker",
    SUPABASE_SERVICE_ROLE_KEY: "privateMarker",
    UITSTUDY_TOKEN: "privateMarker",
    OLLAMA_API_KEY: "privateMarker",
    OLLAMA_HOST: "remote",
    OLLAMA_NO_CLOUD: "0",
    OTHER: "privateMarker",
  });
  expect(child).toMatchObject({
    ...system,
    OLLAMA_HOST: "127.0.0.1:16547",
    OLLAMA_NO_CLOUD: "1",
    OLLAMA_ORIGINS: "",
  });
  expect(Object.values(child)).not.toContain("privateMarker");
});
