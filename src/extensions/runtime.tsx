import {
  Component,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  formSchema,
  starter,
  copyData,
  type ExtensionPackage,
  type ExtensionRenderer,
  type ExtensionProps,
  type Permission,
} from "./sdk";
import { createStore, type Change, type Entry } from "./store";

type Options = {
  scope: string;
  courses: ExtensionProps["courses"];
  documents?: ExtensionProps["documents"];
  openDocument?: ExtensionProps["openDocument"];
  renderers?: Record<string, ExtensionRenderer>;
  examples?: ExtensionPackage[];
};
const defaults: Record<string, ExtensionRenderer> = {};
export function useExtensions(options: Options) {
  const {
    scope,
    courses,
    documents = [],
    openDocument,
    renderers = defaults,
    examples = [],
  } = options;
  const store = useMemo(
    () => createStore(scope, renderers),
    [scope, renderers],
  );
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const [issue, setIssue] = useState("");
  const [forced, forceSafe] = useState(
    () =>
      typeof location !== "undefined" &&
      new URLSearchParams(location.search).get("extensionSafe") === "1",
  );
  const safe = store.state.safe || forced;
  useEffect(() => {
    const update = (e: StorageEvent) => {
      if (e.key === store.key || e.key === null) {
        store.read();
        refresh();
      }
    };
    window.addEventListener("storage", update);
    return () => window.removeEventListener("storage", update);
  }, [store]);
  function apply(change: Change) {
    try {
      if (change.action === "save" && safe)
        throw Error("Chế độ an toàn đang bật.");
      store.commit(change);
      if (change.action === "safe") forceSafe(false);
      setIssue("");
      return true;
    } catch (error) {
      if (change.action === "fault") forceSafe(true);
      setIssue(
        error instanceof Error ? error.message : "Chưa thể lưu thay đổi.",
      );
      return false;
    } finally {
      refresh();
    }
  }
  const active = (
    safe ? [] : store.state.entries.filter((e) => e.enabled && !e.fault)
  ).map((e) => e.pkg.manifest);
  const surface = (p: Permission) =>
    active.filter((m) => m.permissions.includes(p));
  return {
    scope,
    store,
    apply,
    active,
    safe,
    issue,
    renderers,
    courses,
    documents,
    openDocument,
    reload: () => {
      store.read();
      setIssue("");
      refresh();
    },
    examples: [
      ...examples.filter((e) => e.manifest.id !== starter.manifest.id),
      starter,
    ],
    sidebar: surface("sidebar"),
    dashboard: surface("dashboard"),
  };
}
export type ExtensionHost = ReturnType<typeof useExtensions>;

class Boundary extends Component<
  { onFault: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFault();
  }
  render() {
    return this.state.failed ? (
      <p role="alert">Đã tạm dừng tiện ích. Mở mục Tiện ích để kiểm tra.</p>
    ) : (
      this.props.children
    );
  }
}

function FormView({
  config,
  value,
  onChange,
  settings,
  assets,
  courses,
}: ExtensionProps) {
  const { controls } = formSchema.parse(config);
  const values: Record<string, unknown> =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  const get = (id: string) =>
    Object.hasOwn(values, id)
      ? values[id]
      : Object.hasOwn(settings, id)
        ? settings[id]
        : undefined;
  const update = (key: string, v: unknown) => onChange({ ...values, [key]: v });
  return (
    <div className="ext-form">
      {controls.map((c, index) => {
        if (c.kind === "text" || c.kind === "asset")
          return (
            <p key={index}>{c.kind === "text" ? c.text : assets[c.key]}</p>
          );
        if (c.kind === "total") {
          const sum = c.fields.reduce((acc, k) => {
            const v = get(k);
            return (
              acc +
              (c.op === "progress"
                ? Number(v === true)
                : typeof v === "number"
                  ? v
                  : 0)
            );
          }, 0);
          const text =
            c.op === "progress"
              ? sum + " / " + c.fields.length
              : new Intl.NumberFormat("vi-VN", {
                  maximumFractionDigits: 3,
                }).format(c.op === "average" ? sum / c.fields.length : sum);
          return (
            <div key={index} className="ext-total">
              <output>
                {c.label} · {text}
              </output>
              {c.op === "progress" && (
                <progress
                  aria-label={c.label}
                  max={c.fields.length}
                  value={sum}
                />
              )}
            </div>
          );
        }
        const v = get(c.id);
        const text = typeof v === "string" ? v : "";
        if (c.kind === "check")
          return (
            <label key={index} className="ext-check">
              <input
                type="checkbox"
                checked={v === true}
                onChange={(e) => update(c.id, e.currentTarget.checked)}
              />
              {c.label}
            </label>
          );
        return (
          <label key={index}>
            {c.label}
            {c.kind === "select" || c.kind === "course" ? (
              <select
                value={text}
                onChange={(e) => update(c.id, e.currentTarget.value)}
              >
                <option value="">Chọn…</option>
                {c.kind === "select"
                  ? c.choices.map((option, i) => (
                      <option key={i}>{option}</option>
                    ))
                  : courses.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.code} · {course.name}
                      </option>
                    ))}
              </select>
            ) : c.kind === "number" ? (
              <input
                type="number"
                min={c.min ?? -1e9}
                max={c.max ?? 1e9}
                step={c.step ?? "any"}
                value={typeof v === "number" ? v : ""}
                onChange={(e) => {
                  const n = e.currentTarget.valueAsNumber;
                  if (Number.isNaN(n)) update(c.id, null);
                  else
                    update(
                      c.id,
                      Math.max(c.min ?? -1e9, Math.min(c.max ?? 1e9, n)),
                    );
                }}
              />
            ) : (
              <input
                type={c.kind === "date" ? "date" : "text"}
                maxLength={2000}
                value={text}
                onChange={(e) => update(c.id, e.currentTarget.value)}
              />
            )}
          </label>
        );
      })}
    </div>
  );
}

function Mounted({
  extensions,
  entry,
  compact,
}: {
  extensions: ExtensionHost;
  entry: Entry;
  compact: boolean;
}) {
  const { pkg, digest } = entry;
  const { permissions, id } = pkg.manifest;
  const [temporary, setTemporary] = useState<unknown>(null);
  const [notice, setNotice] = useState("");
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const canSave = permissions.includes("storage");
  const View =
    pkg.view.type === "form" ? FormView : extensions.renderers[pkg.view.type];
  const documents = permissions.includes("documents")
    ? extensions.documents.map(({ id, name, course, type }) => ({
        id,
        name,
        course,
        type,
      }))
    : [];
  const open = extensions.openDocument;
  return (
    <section
      aria-label={pkg.manifest.name}
      className="ext-runtime"
      data-accent={pkg.theme?.accent}
      data-density={pkg.theme?.density}
    >
      <View
        compact={compact}
        config={structuredClone(pkg.view.config)}
        settings={structuredClone(pkg.settings ?? {})}
        assets={{ ...pkg.assets }}
        courses={
          permissions.includes("courses")
            ? extensions.courses.map(({ id, code, name }) => ({
                id,
                code,
                name,
              }))
            : []
        }
        documents={documents}
        openDocument={
          open && permissions.includes("documents")
            ? (docId) => {
                if (mounted.current && documents.some((d) => d.id === docId))
                  open(docId);
              }
            : undefined
        }
        value={structuredClone(canSave ? entry.value : temporary)}
        onChange={(value) => {
          if (!mounted.current) return;
          if (canSave) {
            extensions.apply({ action: "save", id, digest, value });
            return;
          }
          try {
            setTemporary(copyData(value));
            setNotice("");
          } catch {
            setNotice("Không thể giữ dữ liệu tạm. Hãy rút gọn nội dung.");
          }
        }}
      />
      {!canSave && !compact && (
        <small>Thay đổi chỉ được giữ khi tiện ích đang mở.</small>
      )}
      {(notice || extensions.issue) && (
        <p role="alert">{notice || extensions.issue}</p>
      )}
    </section>
  );
}

export function ExtensionView({
  extensions,
  id,
  compact = false,
}: {
  extensions: ExtensionHost;
  id: string;
  compact?: boolean;
}) {
  const entry = extensions.store.state.entries.find(
    (e) => e.pkg.manifest.id === id,
  );
  if (!entry?.enabled || entry.fault || extensions.safe)
    return compact ? null : (
      <p>Tiện ích đã tắt. Mở mục Tiện ích để kiểm tra.</p>
    );
  return (
    <Boundary
      key={JSON.stringify([extensions.scope, id, entry.digest])}
      onFault={() =>
        extensions.apply({ action: "fault", id, digest: entry.digest })
      }
    >
      <Mounted entry={entry} extensions={extensions} compact={compact} />
    </Boundary>
  );
}
