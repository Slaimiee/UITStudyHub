// Keep production tokens on the dedicated Worker, even if an old QA URL
// remains in the Render build environment.
export function resolveSyncEndpoint(origin: string, configured?: string) {
  if (origin === "https://uitstudyhub.onrender.com")
    return "https://uitstudyhub-sync.mastergalaxy312.workers.dev";
  return configured && /^https:\/\/[a-z0-9.-]+$/i.test(configured)
    ? configured
    : "";
}

export const syncEndpoint = resolveSyncEndpoint(
  globalThis.location?.origin ?? "",
  import.meta.env.VITE_SYNC_URL,
);
