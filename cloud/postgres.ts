import { parseLibrary, type Library } from "../src/study";

type Env = { SUPABASE_URL: string; SUPABASE_SERVICE_ROLE_KEY: string };

async function call(
  env: Env,
  name: "studyhub_read" | "studyhub_save",
  args: object,
) {
  const url = new URL("/rest/v1/rpc/" + name, env.SUPABASE_URL);
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key || url.protocol !== "https:")
    throw Error("Cấu hình đồng bộ không hợp lệ.");
  const response = await fetch(url, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
    redirect: "manual",
  });
  if (!response.ok) throw Error("Không thể truy cập kho đồng bộ.");
  const result: unknown = await response.json();
  if (!result || typeof result !== "object" || !("revision" in result))
    throw Error("Phản hồi đồng bộ không hợp lệ.");
  return result;
}

export async function readState(
  env: Env,
  userId: string,
): Promise<{ revision: number; data: Library | null }> {
  const result = await call(env, "studyhub_read", { p_owner: userId });
  const { revision } = result;
  if (
    !("data" in result) ||
    typeof revision !== "number" ||
    !Number.isSafeInteger(revision) ||
    revision < 0
  )
    throw Error("Phiên bản không hợp lệ.");
  if (revision === 0 && result.data === null) return { revision, data: null };
  if (!revision) throw Error("Kho đồng bộ thiếu phiên bản.");
  return { revision, data: parseLibrary(result.data) };
}

export async function saveState(
  env: Env,
  userId: string,
  expected: number,
  data: Library,
): Promise<number | null> {
  if (
    !Number.isSafeInteger(expected) ||
    expected < 0 ||
    expected >= Number.MAX_SAFE_INTEGER
  )
    throw Error("Phiên bản không hợp lệ.");
  const { revision } = await call(env, "studyhub_save", {
    p_owner: userId,
    p_expected: expected,
    p_data: parseLibrary(data),
  });
  if (revision !== null && revision !== expected + 1)
    throw Error("Phiên bản đồng bộ không khớp.");
  return revision;
}
