import type { CloudClient } from "./cloudClient";
import { local, offlineName, offlineOwnerName, prepare } from "./files";
import { createRepository, purgeOfflineCopy } from "./storage";
import { parseLibrary, type Library } from "./study";

// Supabase jsonb reorders object keys; array order remains meaningful.
function snapshot(data: Library) {
  return JSON.stringify(data, (_key, value) =>
    value && typeof value === "object" && !Array.isArray(value)
      ? Object.fromEntries(
          Object.keys(value)
            .sort()
            .map((key) => [key, value[key]]),
        )
      : value,
  );
}

export async function verifiedPurge(
  uuid: string,
  data: Library,
  client: CloudClient,
  revision: number,
) {
  const name = offlineOwnerName(uuid);
  const token = client.token();
  function check() {
    if (!token || offlineName() !== name || client.token() !== token)
      throw Error("Phiên đã thay đổi. Hãy kiểm tra lại bản sao.");
  }
  check();
  if (!Number.isSafeInteger(revision) || revision < 1)
    throw Error("Chưa có bản sao trực tuyến.");
  const current = snapshot(data);
  const store = local;
  const saved = await createRepository().load();
  if (!saved.revision || snapshot(saved.data) !== current)
    throw Error("Có thay đổi chưa lưu. Chưa dọn.");
  const copy = await client.pull(revision);
  check();
  if (
    snapshot(parseLibrary(copy.data)) !== current ||
    snapshot(copy.data) !== current
  )
    throw Error("Bản trực tuyến khác bản trên máy. Chưa dọn.");
  const docs = new Map(
    saved.data.docs.filter((d) => d.hash).map((d) => [d.hash, d]),
  );
  for (const file of copy.files) {
    const doc = docs.get(file.hash);
    if (!doc || doc.size !== file.size || doc.type !== file.type)
      throw Error("Danh sách tệp không khớp. Chưa dọn.");
    for (const blob of [file.blob, await store.read(file.hash)]) {
      if (
        blob.size !== doc.size ||
        (await prepare(blob, doc.name)).hash !== doc.hash
      )
        throw Error("Nội dung tệp không khớp. Chưa dọn.");
    }
    docs.delete(file.hash);
  }
  if (docs.size) throw Error("Bản trực tuyến thiếu tệp. Chưa dọn.");
  const latest = await client.get();
  if (
    latest.revision !== revision ||
    !latest.data ||
    snapshot(latest.data) !== current
  )
    throw Error("Bản trực tuyến vừa thay đổi. Chưa dọn.");
  await purgeOfflineCopy(uuid, saved.revision, {
    files: copy.files,
    check() {
      check();
      if (snapshot(data) !== current)
        throw Error("Bản trên máy vừa thay đổi. Chưa dọn.");
    },
  });
}
