import { archive, extract, type Extras } from "./archive";
import { z } from "zod";
import { local, prepare, type Payload, type StorageProvider } from "../files";
import { digest, MiB } from "../resources";
import { maxBytes, type Library } from "../study";
import {
  compare,
  direction,
  fingerprint,
  keyOf,
  merge,
  section,
  type Baseline,
  type Choices,
  type Selection,
  type Section,
  type Change,
} from "./model";
import {
  createKeys,
  unlock,
  sha,
  seal,
  open,
  frame,
  unframe,
  zip,
  unzip,
  type Keys,
} from "./encryption";
import type { Remote, Status } from "./client";

const catalogSchema = z.object({
  version: z.literal(1),
  entries: z.array(
    z.object({
      course: z.string().min(1).max(180),
      name: z.string().max(180),
      group: z.enum(["core", "lessons", "docs", "exams", "lab"]),
      hash: digest,
      object: digest,
    }),
  ),
  files: z.array(
    z.object({ hash: digest, parts: z.array(digest).min(1).max(16) }),
  ),
  backups: z.array(
    z.object({
      id: z.uuid(),
      created: z.string(),
      parts: z.array(digest).min(1),
      size: z.int().positive(),
    }),
  ),
});
export type Catalog = z.infer<typeof catalogSchema>;
export type Snapshot = { catalog: Catalog; keys: Keys; state: Status };
export type Candidate = Snapshot & {
  rows: Change[];
  data: Library;
  base: Baseline;
};
const json = (value: unknown) => new Blob([JSON.stringify(value)]);
const verify = async (remote: Remote, hash: string) => {
  const content = await remote.read(hash);
  if ((await sha(content)) !== hash)
    throw Error("Tệp trực tuyến không khớp dấu kiểm.");
  return content;
};
async function store(remote: Remote, blob: Blob) {
  const hash = await sha(blob);
  await remote.write(hash, blob);
  return hash;
}
export async function snapshot(
  remote: Remote,
  state: Status,
  pass: string,
  recovery?: string,
): Promise<Snapshot> {
  if (!state.digest) {
    if (state.revision !== 0) throw Error("Thiếu thông tin bản sao.");
    return {
      keys: await createKeys(pass, recovery),
      catalog: { version: 1, entries: [], files: [], backups: [] },
      state,
    };
  }
  const { meta, body } = await unframe(await verify(remote, state.digest));
  const keys = await unlock(meta, pass);
  const decoded = await unzip(
    await open(keys.key, state.owner + "/catalog/" + state.revision, body),
    maxBytes,
  );
  const catalog = catalogSchema.parse(JSON.parse(await decoded.text()));
  if (
    new Set(catalog.entries.map((e) => keyOf(e.course, e.group))).size !==
    catalog.entries.length
  )
    throw Error("Trùng danh mục.");
  return { keys, catalog, state };
}
async function publish(remote: Remote, snap: Snapshot, catalog: Catalog) {
  const { keys, state } = snap;
  const plain = json(catalogSchema.parse(catalog));
  if (plain.size > maxBytes) throw Error("Danh mục đồng bộ vượt giới hạn.");
  const body = await seal(
    keys.key,
    state.owner + "/catalog/" + (state.revision + 1),
    await zip(plain),
  );
  const digest = await store(remote, frame(keys.wraps, body));
  const saved = await remote.publish(state.revision, digest);
  if (
    saved.owner !== state.owner ||
    saved.digest !== digest ||
    saved.revision !== state.revision + 1
  )
    throw Error("Phiên bản máy chủ không khớp. Hãy so sánh lại.");
  return saved;
}
async function pushParts(
  remote: Remote,
  keys: Keys,
  context: string,
  source: Blob,
) {
  const parts: string[] = [];
  for (let offset = 0; offset < source.size; offset += 4 * MiB) {
    const encrypted = await seal(
      keys.key,
      context + "/" + parts.length,
      source.slice(offset, offset + 4 * MiB),
    );
    parts.push(await store(remote, encrypted));
  }
  return parts;
}
async function pullParts(
  remote: Remote,
  keys: Keys,
  context: string,
  parts: string[],
) {
  return readPairs(parts, async (hash, index) =>
    open(keys.key, context + "/" + index, await verify(remote, hash)),
  );
}

// Preserve authenticated part positions even when the second read wins.
// Drain both requests on failure before the user can start another transfer.
export async function readPairs(
  parts: string[],
  read: (hash: string, index: number) => Promise<Blob>,
) {
  const blocks: Blob[] = [];
  for (let start = 0; start < parts.length; start += 2) {
    const batch = await Promise.allSettled(
      parts
        .slice(start, start + 2)
        .map(async (hash, i) => read(hash, start + i)),
    );
    for (const part of batch) {
      if (part.status === "rejected") throw part.reason;
      blocks.push(part.value);
    }
  }
  return new Blob(blocks);
}
export async function saveCloudBackup(
  remote: Remote,
  snap: Snapshot,
  data: Library,
  provider: Pick<StorageProvider, "read"> = local,
  extras?: Extras,
) {
  const body = await archive(data, provider, extras);
  const compressed = await zip(body);
  const { state, keys } = snap;
  if (compressed.size + state.used > state.limit)
    throw Error("Không đủ dung lượng cho bản sao.");
  const id = crypto.randomUUID();
  const parts = await pushParts(
    remote,
    keys,
    state.owner + "/backup/" + id,
    compressed,
  );
  const catalog = structuredClone(snap.catalog);
  catalog.backups.unshift({
    id,
    parts,
    created: new Date().toISOString(),
    size: body.size,
  });
  return publish(remote, snap, catalog);
}
export async function loadCloudBackup(
  remote: Remote,
  snap: Snapshot,
  id: string,
) {
  const b = snap.catalog.backups.find((x) => x.id === id);
  if (!b) throw Error("Không tìm thấy bản sao.");
  const compressed = await pullParts(
    remote,
    snap.keys,
    snap.state.owner + "/backup/" + id,
    b.parts,
  );
  const file = await unzip(compressed, b.size);
  if (file.size !== b.size) throw Error("Thiếu dữ liệu trong bản sao.");
  return extract(file);
}
export async function stage(
  remote: Remote,
  snap: Snapshot,
  data: Library,
  selected: Selection,
  base: Baseline,
): Promise<Candidate> {
  if (!selected.courses.length) throw Error("Chọn ít nhất một môn.");
  const rows = await compare(
    data,
    snap.catalog.entries,
    selected,
    base,
    async (e) => {
      const context = snap.state.owner + "/group/" + keyOf(e.course, e.group);
      const source = await open(
        snap.keys.key,
        context,
        await verify(remote, e.object),
      );
      return JSON.parse(
        await (await unzip(source, maxBytes)).text(),
      ) as Section;
    },
  );
  return { ...snap, rows, data, base };
}
export async function apply(
  remote: Remote,
  plan: Candidate,
  choices: Choices,
  replace: (data: Library, files: Payload[]) => Promise<void>,
  provider: Pick<StorageProvider, "read" | "list"> = local,
) {
  const { state, keys, rows } = plan;
  const latest = await remote.status();
  if (
    latest.owner !== state.owner ||
    latest.revision !== state.revision ||
    latest.digest !== state.digest
  )
    throw Error("Máy khác đã đồng bộ. Hãy so sánh lại.");
  const next = merge(plan.data, rows, choices);
  const catalog = structuredClone(plan.catalog);
  const base = { ...plan.base };
  const push = rows.filter((r) => direction(r, choices) === "local");
  const pull = rows.filter((r) => direction(r, choices) === "remote");
  const files: Payload[] = [];
  const available = new Set((await provider.list()).map((f) => f.hash));
  const references = new Map(catalog.files.map((f) => [f.hash, f.parts]));
  for (const d of next.docs) {
    if (!d.hash || available.has(d.hash)) continue;
    const parts = references.get(d.hash);
    if (!parts) throw Error("Thiếu tệp gốc. Kiểm tra kho trước khi đồng bộ.");
    const file = await prepare(
      await pullParts(remote, keys, state.owner + "/file/" + d.hash, parts),
      d.name,
    );
    if (file.hash !== d.hash || file.type !== d.type || file.size !== d.size)
      throw Error("Tệp không khớp bản đã chọn.");
    files.push(file);
    available.add(d.hash);
  }
  // Only changed categories and unknown files are transmitted. A failed CAS
  // leaves both the previous remote revision and the local library intact.
  for (const row of rows) {
    const part = section(next, row.course, row.group);
    if (!part) throw Error("Môn không còn tồn tại.");
    const hash = await fingerprint(part);
    base[row.key] = hash;
    if (!push.includes(row)) continue;
    if ("docs" in part) {
      for (const d of part.docs) {
        if (!d.hash || references.has(d.hash)) continue;
        const payload = await prepare(await provider.read(d.hash), d.name);
        if (payload.hash !== d.hash || payload.size !== d.size)
          throw Error("Dữ liệu tệp trên máy bị thay đổi.");
        const parts = await pushParts(
          remote,
          keys,
          state.owner + "/file/" + d.hash,
          payload.blob,
        );
        references.set(d.hash, parts);
        catalog.files.push({ hash: d.hash, parts });
      }
    }
    const object = await store(
      remote,
      await seal(
        keys.key,
        state.owner + "/group/" + row.key,
        await zip(json(part)),
      ),
    );
    catalog.entries = catalog.entries.filter(
      (e) => keyOf(e.course, e.group) !== row.key,
    );
    catalog.entries.push({
      course: row.course,
      name: row.name,
      group: row.group,
      hash,
      object,
    });
  }
  const saved = push.length ? await publish(remote, plan, catalog) : latest;
  if (pull.length || files.length) await replace(next, files);
  return { base, state: saved, pushed: push.length, pulled: pull.length };
}
