import { z } from "zod";
const encoder = new TextEncoder();
const random = (length: number) =>
  crypto.getRandomValues(new Uint8Array(length));
const rounds = 600000;
const partSize = 4 * 1024 * 1024;
const magic = "UITENC1";
const invalid = () => Error("Mã mở khóa sai hoặc bản sao bị thay đổi.");
function binary(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes));
}
function bytes(text: string) {
  return Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
}
export function recoveryCode() {
  return binary(random(32));
}
const envelope = z
  .object({
    salt: z.string().length(24),
    iv: z.string().length(16),
    key: z.string().length(64),
  })
  .strict();
export const wrapsSchema = z
  .object({ primary: envelope, recovery: envelope.optional() })
  .strict();
export type Keys = { key: CryptoKey; wraps: z.infer<typeof wrapsSchema> };
async function derive(secret: string, salt: Uint8Array<ArrayBuffer>) {
  const base = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", iterations: rounds, salt },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["wrapKey", "unwrapKey"],
  );
}
async function wrap(key: CryptoKey, secret: string) {
  const salt = random(16),
    iv = random(12);
  const wrapped = await crypto.subtle.wrapKey(
    "raw",
    key,
    await derive(secret, salt),
    { name: "AES-GCM", iv, additionalData: encoder.encode(magic) },
  );
  return {
    salt: binary(salt),
    iv: binary(iv),
    key: binary(new Uint8Array(wrapped)),
  };
}
export async function createKeys(
  pass: string,
  recovery?: string,
): Promise<Keys> {
  if (
    pass.trim().length < 12 ||
    (recovery && !/^[A-Za-z0-9+/]{43}=$/.test(recovery))
  )
    throw Error(
      "Dùng mật khẩu bản sao từ 12 ký tự và mã khôi phục do ứng dụng tạo.",
    );
  const key = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"],
  );
  return {
    key,
    wraps: {
      primary: await wrap(key, pass),
      ...(recovery ? { recovery: await wrap(key, recovery) } : {}),
    },
  };
}
export async function unlock(input: unknown, pass: string): Promise<Keys> {
  const wraps = wrapsSchema.parse(input);
  for (const env of [wraps.primary, wraps.recovery]) {
    if (!env) continue;
    try {
      const key = await crypto.subtle.unwrapKey(
        "raw",
        bytes(env.key),
        await derive(pass, bytes(env.salt)),
        {
          name: "AES-GCM",
          iv: bytes(env.iv),
          additionalData: encoder.encode(magic),
        },
        { name: "AES-GCM" },
        false,
        ["encrypt", "decrypt"],
      );
      return { key, wraps };
    } catch {
      /* the second envelope may be the matching recovery credential */
    }
  }
  throw invalid();
}
export async function sha(blob: Blob) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()),
    ),
    (v) => v.toString(16).padStart(2, "0"),
  ).join("");
}
export async function seal(key: CryptoKey, context: string, plain: Blob) {
  const iv = random(12);
  const body = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: encoder.encode(context) },
    key,
    await plain.arrayBuffer(),
  );
  return new Blob([iv, body]);
}
export async function open(key: CryptoKey, context: string, blob: Blob) {
  try {
    const iv = await blob.slice(0, 12).arrayBuffer();
    const body = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv, additionalData: encoder.encode(context) },
      key,
      await blob.slice(12).arrayBuffer(),
    );
    return new Blob([body]);
  } catch {
    throw invalid();
  }
}
export async function zip(blob: Blob) {
  return new Response(
    blob.stream().pipeThrough(new CompressionStream("gzip")),
  ).blob();
}
export async function unzip(blob: Blob, limit: number) {
  const reader = blob
    .stream()
    .pipeThrough(new DecompressionStream("gzip"))
    .getReader();
  let length = 0;
  const parts: BlobPart[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > limit) {
      void reader.cancel();
      throw invalid();
    }
    parts.push(value);
  }
  return new Blob(parts);
}
export function frame(meta: unknown, body: Blob) {
  const json = new Blob([JSON.stringify(meta)]),
    size = new DataView(new ArrayBuffer(4));
  size.setUint32(0, json.size);
  return new Blob([size, json, body], { type: "application/octet-stream" });
}
export async function unframe(blob: Blob) {
  if (blob.size <= 4) throw invalid();
  const size = new DataView(await blob.slice(0, 4).arrayBuffer()).getUint32(0);
  if (!size || size > 4096 || 4 + size >= blob.size) throw invalid();
  return {
    meta: JSON.parse(await blob.slice(4, 4 + size).text()) as unknown,
    body: blob.slice(4 + size),
  };
}
export async function protect(pack: Blob, pass: string, recovery?: string) {
  return protectWithKeys(pack, await createKeys(pass, recovery));
}
export async function protectWithKeys(pack: Blob, { key, wraps }: Keys) {
  const compressed = await zip(pack);
  const header = {
    format: magic,
    length: pack.size,
    compressed: compressed.size,
    wraps,
  };
  const context = await sha(new Blob([JSON.stringify(header)]));
  const encrypted: Blob[] = [];
  for (let offset = 0; offset < compressed.size; offset += partSize)
    encrypted.push(
      await seal(
        key,
        context + ":" + offset,
        compressed.slice(offset, offset + partSize),
      ),
    );
  return frame(header, new Blob(encrypted));
}
export async function restore(source: Blob, pass: string) {
  const { meta, body } = await unframe(source);
  const schema = z
    .object({
      format: z.literal(magic),
      length: z.number().int().positive(),
      compressed: z.number().int().positive(),
      wraps: wrapsSchema,
    })
    .strict();
  const h = schema.parse(meta);
  if (body.size !== h.compressed + Math.ceil(h.compressed / partSize) * 28)
    throw invalid();
  const { key } = await unlock(h.wraps, pass);
  const context = await sha(new Blob([JSON.stringify(h)])),
    parts: Blob[] = [];
  for (
    let offset = 0, at = 0;
    offset < h.compressed;
    offset += partSize, at += partSize + 28
  )
    parts.push(
      await open(
        key,
        context + ":" + offset,
        body.slice(at, at + partSize + 28),
      ),
    );
  const result = await unzip(new Blob(parts), h.length);
  if (result.size !== h.length) throw invalid();
  return result;
}
