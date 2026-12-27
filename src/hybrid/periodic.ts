import { openDB } from "idb";
import { useEffect, useRef, useState } from "react";
import type { Library } from "../study";
import type { Keys } from "./encryption";

type Copy = { at: number; body: Blob; serial: string };
async function database() {
  return openDB("uit-periodic", 1, {
    upgrade(db) {
      db.createObjectStore("copies");
    },
  });
}
export async function latest(scope: string): Promise<Copy | undefined> {
  const db = await database();
  try {
    return await db.get("copies", scope);
  } finally {
    db.close();
  }
}
export async function commitCopy(
  scope: string,
  previous: string | undefined,
  body: Blob,
  valid: () => boolean,
) {
  const db = await database();
  try {
    const tx = db.transaction("copies", "readwrite");
    const before: Copy | undefined = await tx.store.get(scope);
    if (!valid() || before?.serial !== previous) {
      await tx.done;
      throw Error("Bản sao đã thay đổi. Hãy tải lại trước khi bật lịch.");
    }
    const copy = { at: Date.now(), serial: crypto.randomUUID(), body };
    await tx.store.put(copy, scope);
    await tx.done;
    return copy;
  } finally {
    db.close();
  }
}
export function usePeriodic(
  scope: string,
  data: Library | null | undefined,
  disabled: boolean,
) {
  const current = useRef({ scope, data, disabled });
  const [active, setActive] = useState<{
    scope: string;
    keys: Keys;
    minutes: number;
    last: Library;
    serial: string;
  }>();
  const [stamp, changed] = useState(0);
  const [issue, warn] = useState("");
  useEffect(() => {
    current.current = { scope, data, disabled };
    return () => {
      current.current.disabled = true;
    };
  }, [scope, data, disabled]);
  useEffect(() => {
    setActive(undefined);
    warn("");
  }, [scope]);
  async function make(
    keys: Keys,
    previous: string | undefined,
    alive: () => boolean,
  ) {
    const item = current.current;
    const ok = () =>
      alive() &&
      item.scope === scope &&
      current.current === item &&
      !item.disabled;
    if (!item.data || !ok()) throw Error("Kho đang thay đổi.");
    const { archive } = await import("./archive");
    const { protectWithKeys } = await import("./encryption");
    const body = await protectWithKeys(await archive(item.data), keys);
    const saved = await commitCopy(scope, previous, body, ok);
    changed(saved.at);
    return { last: item.data, serial: saved.serial };
  }
  useEffect(() => {
    if (!active || active.scope !== scope) return;
    let alive = true,
      running = false;
    const timer = setInterval(async () => {
      const item = current.current;
      if (
        !alive ||
        running ||
        item.disabled ||
        !item.data ||
        item.data === active.last
      )
        return;
      running = true;
      try {
        const next = await make(active.keys, active.serial, () => alive);
        if (alive) setActive({ ...active, ...next });
      } catch {
        if (alive) {
          warn(
            "Sao lưu định kỳ đã dừng. Kiểm tra dung lượng và bản sao gần nhất rồi bật lại.",
          );
          setActive(undefined);
        }
      } finally {
        running = false;
      }
    }, active.minutes * 60000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [active, scope]);
  return {
    stamp,
    issue,
    minutes: active?.scope === scope ? active.minutes : 0,
    stop: () => setActive(undefined),
    start: async (
      pass: string,
      recovery: string | undefined,
      minutes: number,
      previous?: string,
    ) => {
      const { createKeys } = await import("./encryption");
      const keys = await createKeys(pass, recovery);
      const next = await make(keys, previous, () => true);
      if (current.current.scope === scope && !current.current.disabled) {
        setActive({ scope, keys, minutes, ...next });
        warn("");
      }
    },
  };
}
export type Periodic = ReturnType<typeof usePeriodic>;
