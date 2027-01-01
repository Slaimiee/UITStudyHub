const httpsOrigin = /^https:\/\/[a-z0-9.-]+$/i;
const publicSettings = new Map([
  ["VITE_SUPABASE_URL", httpsOrigin],
  ["VITE_SYNC_URL", httpsOrigin],
  ["VITE_SUPABASE_PUBLISHABLE_KEY", /^sb_publishable_[A-Za-z0-9_-]+$/],
  ["VITE_PRIVATE_MODE", /^(true|false)$/],
]);

// Runs in Vite only. Never interpolate a value (or an arbitrary key) into logs.
export function checkPublicEnv(env: Record<string, unknown>) {
  for (const [name, value] of Object.entries(env)) {
    if (!name.startsWith("VITE_")) continue;
    const pattern = publicSettings.get(name);
    if (!pattern)
      throw Error(
        "Unknown public VITE_ variable. Check CLOUD.md before exposing a setting.",
      );
    if (typeof value !== "string" || (value && !pattern.test(value)))
      throw Error("Invalid public setting: " + name + ". See CLOUD.md.");
  }
}
