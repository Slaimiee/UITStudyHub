import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  compilePackage,
  starter,
  copyData,
  decodeJSON,
  limits,
  packageDigest,
  readPackage,
  sharePackage,
  type ExtensionPackage,
  type ExtensionRenderer,
  type ExtensionProps,
} from "./sdk";
import {
  createStore,
  decodeCatalog,
  changeCatalog,
  type Change,
} from "./store";
import { ExtensionView, useExtensions } from "./runtime";

function memory() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => {
      m.set(k, v);
    },
  };
}
const digest = "a".repeat(64);
const update: ExtensionPackage = {
  ...starter,
  manifest: {
    ...starter.manifest,
    version: "1.0.10",
    permissions: ["storage", "documents"],
  },
};
const install: Change = {
  action: "install",
  pkg: starter,
  source: "file",
  approved: starter.manifest.permissions,
  digest,
};
const install2: Change = {
  ...install,
  pkg: update,
  approved: update.manifest.permissions,
  digest: "b".repeat(64),
};
const id = starter.manifest.id;
const save: Change = {
  action: "save",
  id,
  digest,
  value: { answer: "private answer" },
};
const scope = "owner/path";

describe("SDK isolation and package compiler", () => {
  it("rejects unsupported versions, scripts, CSS, extra permissions and prototype keys", () => {
    for (const patch of [
      { sdk: 2 },
      { version: "2" },
      { version: "1.02.0" },
      { permissions: ["write"] },
      { permissions: ["storage", "storage"] },
      { id: "constructor" },
      { name: "spoof\u202etest" },
    ])
      expect(() =>
        compilePackage({
          ...starter,
          manifest: { ...starter.manifest, ...patch },
        }),
      ).toThrow();
    for (const patch of [
      { script: "alert(1)" },
      { theme: { url: "http://domain" } },
      { view: { type: "constructor", config: {} } },
      {
        view: { type: "form", config: { controls: [{ kind: "javascript" }] } },
      },
      { assets: JSON.parse('{"__proto__":"bad"}') },
      { settings: JSON.parse('{"prefs":{"constructor":"bad"}}') },
    ])
      expect(() => compilePackage({ ...starter, ...patch })).toThrow();
    expect(() => copyData({ x: Number.NaN })).toThrow();
    expect(() => copyData({ x: () => true })).toThrow();
  });
  it("limits source bytes, state bytes and nested JSON", () => {
    expect(() => decodeJSON("Đ".repeat(limits.package / 2 + 1))).toThrow(/128/);
    expect(() => copyData("x".repeat(limits.state))).toThrow(/256/);
    expect(() =>
      copyData(Array.from({ length: 18 }).reduce<unknown>((v) => [v], true)),
    ).toThrow();
    expect(() =>
      compilePackage({
        ...starter,
        settings: { choices: Array(101).fill("x") },
      }),
    ).toThrow();
  });
  it("checks trusted renderer configuration without running the component", () => {
    const render = vi.fn(() => null);
    const renderers = {
      task: Object.assign(render, {
        validateConfig: (config: Record<string, unknown>) => config.limit === 5,
      }),
    };
    const pkg = { ...starter, view: { type: "task", config: { limit: 6 } } };
    expect(() => compilePackage(pkg, renderers)).toThrow(/Cấu hình/);
    pkg.view.config.limit = 5;
    expect(compilePackage(pkg, renderers).view.type).toBe("task");
    expect(render).not.toHaveBeenCalled();
  });
  it("validates declared dependencies and typed aggregates before rendering", () => {
    const control = { kind: "number", id: "sample", label: "Điểm" };
    const total = {
      kind: "total",
      op: "average",
      label: "TB",
      fields: ["sample"],
    };
    const compile = (controls: unknown[]) =>
      compilePackage({
        ...starter,
        view: { type: "form", config: { controls } },
      });
    expect(compile([control, total]).view.type).toBe("form");
    for (const rows of [
      [control, control],
      [{ kind: "asset", key: "missing" }],
      [{ kind: "course", id: "course", label: "Môn" }],
      [{ ...control, max: 0, min: 1 }],
      [total],
      [control, { ...total, op: "progress" }],
      [control, { ...total, fields: ["sample", "sample"] }],
    ])
      expect(() => compile(rows)).toThrow();
  });
  it("accepts one package or a folder with matching normalized digest and rejects unexpected files", async () => {
    const file = (name: string, object: unknown) =>
      new File([JSON.stringify(object)], name);
    const folder = Object.entries(starter).map(([key, value]) =>
      file(key + ".json", value),
    );
    const loose = compilePackage(await readPackage(folder.reverse()));
    const packed = compilePackage(
      await readPackage([file("test.uitext", starter)]),
    );
    expect(await packageDigest(loose)).toBe(await packageDigest(packed));
    expect(await packageDigest(update)).not.toBe(await packageDigest(packed));
    expect(await packageDigest(starter)).toMatch(/^[a-f0-9]{64}$/);
    await expect(readPackage([file("payload.js", {})])).rejects.toThrow();
    await expect(readPackage([folder[0], folder[0]])).rejects.toThrow();
  });
});
describe("catalog lifecycle", () => {
  it("requires renewed permission approval on install, update and rollback", () => {
    const db = memory();
    const store = createStore(scope, {}, db);
    expect(() => store.commit({ ...install, approved: [] })).toThrow();
    store.commit(install);
    store.commit(save);
    expect(() => store.commit(install)).toThrow();
    expect(() =>
      store.commit({ ...install2, approved: install.approved }),
    ).toThrow();
    store.commit(install2);
    expect(() => store.commit(save)).toThrow();
    store.commit({ ...save, digest: install2.digest, value: "new state" });
    expect(() =>
      store.commit({ action: "rollback", id, approved: [] }),
    ).toThrow();
    store.commit({ action: "rollback", id, approved: install.approved });
    expect(store.state.entries[0]).toMatchObject({
      enabled: false,
      value: save.value,
      digest,
      previous: { value: "new state" },
    });
    expect(() => store.commit(save)).toThrow();
    store.commit({ action: "toggle", id, enabled: true });
    store.commit(save);
    expect(createStore(scope, {}, db).state.entries[0].enabled).toBe(true);
    expect(createStore(scope + "-2", {}, db).state.entries).toEqual([]);
    expect(JSON.stringify(store.state.entries[0].pkg)).not.toContain(
      "private answer",
    );
    store.commit({ action: "remove", id });
    expect(createStore(scope, {}, db).state.entries).toEqual([]);
    expect(store.backup).not.toContain("private answer");
  });
  it("never reuses state with a changed source and never persists without permission", () => {
    const store = createStore(scope, {}, memory());
    store.commit(install);
    store.commit(save);
    store.commit({ ...install2, source: "editor" });
    expect(store.state.entries[0].value).toBeNull();
    const pkg = {
      ...starter,
      manifest: { ...starter.manifest, version: "2.0.0", permissions: [] },
    };
    store.commit({ ...install, pkg, approved: [] });
    expect(() => store.commit(save)).toThrow();
  });
  it("quarantines a fault on restart and allows repair in safe mode", () => {
    const db = memory();
    const store = createStore(scope, {}, db);
    store.commit(install);
    store.commit({ action: "fault", id, digest });
    const reopened = createStore(scope, {}, db);
    expect(reopened.state.safe).toBe(true);
    expect(reopened.state.entries[0]).toMatchObject({
      enabled: false,
      fault: true,
    });
    expect(() =>
      reopened.commit({ action: "toggle", id, enabled: true }),
    ).toThrow();
    reopened.commit(install2);
    expect(reopened.state.entries[0].enabled).toBe(false);
    reopened.commit({ action: "safe", safe: false });
    reopened.commit({ action: "toggle", id, enabled: true });
    expect(reopened.state.entries[0].enabled).toBe(true);
  });
  it("preserves damaged data and rejects stale writes, stale removals and over-quota saves", () => {
    const db = memory();
    const one = createStore(scope, {}, db),
      two = createStore(scope, {}, db);
    one.commit(install);
    expect(() => two.commit(install)).toThrow(/cửa sổ/);
    db.setItem(one.key, "broken");
    const damaged = createStore(scope, {}, db);
    expect(damaged.damaged).toBe(true);
    expect(damaged.backup).toBe("broken");
    expect(() => damaged.commit(install)).toThrow();
    expect(() => one.commit({ action: "remove", id })).toThrow();
    expect(db.getItem(one.key)).toBe("broken");
    damaged.reset();
    expect(damaged.state.safe).toBe(true);
    damaged.commit({ action: "safe", safe: false });
    damaged.commit(install);
    db.setItem = () => {
      throw Error("QuotaExceeded");
    };
    expect(() => damaged.commit(save)).toThrow(/bộ nhớ/);
    expect(damaged.state.entries[0].value).toBe(null);
    expect(() => damaged.commit({ action: "fault", id, digest })).toThrow();
    expect(damaged.state.safe).toBe(true);
  });
  it("rejects duplicate or mismatched catalog entries", () => {
    const state = changeCatalog(
      { version: 1, safe: false, entries: [] },
      install,
    );
    expect(() =>
      decodeCatalog(
        JSON.stringify({
          ...state,
          entries: [...state.entries, ...state.entries],
        }),
      ),
    ).toThrow();
    expect(() =>
      decodeCatalog(
        JSON.stringify({
          ...state,
          entries: [
            {
              ...state.entries[0],
              previous: {
                ...state.entries[0],
                pkg: {
                  ...starter,
                  manifest: { ...starter.manifest, id: "different" },
                },
              },
            },
          ],
        }),
      ),
    ).toThrow();
  });
});
describe("least privilege rendering", () => {
  it("selectively exposes library metadata and allows only listed document IDs", () => {
    const db = memory(),
      open = vi.fn(),
      props: ExtensionProps[] = [];
    const renderers = {
      test: (p: ExtensionProps) => {
        props.push(p);
        return null;
      },
    };
    const store = createStore(scope, renderers, db);
    const pkg: ExtensionPackage = {
      ...starter,
      manifest: { ...starter.manifest, permissions: ["documents", "courses"] },
      view: { type: "test", config: {} },
    };
    store.commit({ ...install, pkg, approved: pkg.manifest.permissions });
    vi.stubGlobal("window", { localStorage: db });
    const course = {
      id: "id1",
      code: "IT",
      name: "Tên",
      privateNote: "secret",
    };
    const doc = {
      id: "id2",
      name: "doc",
      course: "id1",
      type: "pdf",
      hash: "private",
    };
    function Page() {
      const ext = useExtensions({
        scope,
        renderers,
        courses: [course],
        documents: [doc],
        openDocument: open,
      });
      return <ExtensionView extensions={ext} id={id} />;
    }
    try {
      renderToStaticMarkup(<Page />);
      expect(props[0].documents[0]).not.toHaveProperty("hash");
      expect(props[0].courses[0]).not.toHaveProperty("privateNote");
      props[0].openDocument!("other");
      expect(open).not.toHaveBeenCalled();
      props[0].openDocument!("id2");
      expect(open).toHaveBeenCalledWith("id2");
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it("renders text literally, strips host metadata and suppresses ungranted capabilities", () => {
    const db = memory();
    const spy = vi.fn();
    const View: ExtensionRenderer = (p: ExtensionProps) => {
      spy(p);
      return <span>visible</span>;
    };
    const renderers = { test: View };
    const store = createStore(scope, renderers, db);
    store.commit({
      ...install,
      pkg: { ...starter, view: { type: "test", config: {} } },
    });
    vi.stubGlobal("window", { localStorage: db });
    function Page() {
      const ext = useExtensions({
        scope,
        renderers,
        courses: [{ id: "1", name: "Secret", code: "IT" }],
        documents: [{ id: "2", name: "Secret.pdf", course: "1", type: "pdf" }],
        openDocument: vi.fn(),
      });
      return <ExtensionView extensions={ext} id={id} />;
    }
    try {
      expect(renderToStaticMarkup(<Page />)).toContain("visible");
      expect(spy.mock.calls[0][0]).toMatchObject({
        courses: [],
        documents: [],
        openDocument: undefined,
      });
      const pkg = {
        ...update,
        view: {
          type: "form",
          config: {
            controls: [{ kind: "text", text: "<script>alert(1)</script>" }],
          },
        },
      };
      store.commit({ ...install2, pkg });
      expect(renderToStaticMarkup(<Page />)).toContain("&lt;script&gt;");
      store.commit({ action: "safe", safe: true });
      expect(renderToStaticMarkup(<Page />)).not.toContain("script");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

it("reimports exported .uitext bytes in another vault with fresh consent", async () => {
  const db = memory(),
    from = createStore(scope, {}, db),
    to = createStore("recipient", {}, db);
  const original = await packageDigest(compilePackage(starter));
  from.commit({ ...install, digest: original });
  from.commit({ ...save, digest: original });
  expect(JSON.stringify(from.state)).toContain("private answer");
  const file = sharePackage(from.state.entries[0].pkg);
  expect(file.name.endsWith(".uitext")).toBe(true);
  expect(file.text).not.toContain("private answer");
  const pkg = compilePackage(
    await readPackage([new File([file.text], file.name)]),
  );
  const hash = await packageDigest(pkg);
  expect(hash).toBe(original);
  const change = { ...install, pkg, digest: hash };
  expect(() => to.commit({ ...change, approved: [] })).toThrow();
  expect(to.state.entries).toHaveLength(0);
  to.commit(change);
  const restored = createStore("recipient", {}, db);
  expect(restored.state.entries[0].pkg).toEqual(pkg);
  expect(JSON.stringify(restored.state)).not.toContain("private answer");
});
