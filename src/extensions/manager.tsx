import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  compilePackage,
  decodeJSON,
  packageDigest,
  readPackage,
  newer,
  permissionNames,
  starter,
  type ExtensionPackage,
  type Permission,
} from "./sdk";
import { ExtensionView, type ExtensionHost } from "./runtime";
import type { Origin, Entry } from "./store";

const labels = {
  catalog: "Đi kèm ứng dụng",
  editor: "Soạn trên máy",
  file: "Gói nhập từ máy",
};
const format = (pkg: ExtensionPackage) => JSON.stringify(pkg, null, 2);
function download(text: string, name: string) {
  const url = URL.createObjectURL(
    new Blob([text], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}
function Modal({
  title,
  children,
  cancel,
}: {
  title: string;
  children: ReactNode;
  cancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="ext-dialog"
      aria-label={title}
      ref={ref}
      onCancel={cancel}
    >
      <div className="stack">
        <h2>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}

type Review = {
  pkg: ExtensionPackage;
  source: Origin;
  digest: string;
  previous?: Entry;
  rollback?: boolean;
};
function ReviewDialog({
  review,
  onAccept,
  cancel,
  issue,
}: {
  review: Review;
  onAccept: (permissions: Permission[]) => void;
  cancel: () => void;
  issue: string;
}) {
  const { pkg, digest, source, previous, rollback } = review;
  const m = pkg.manifest;
  const old = previous?.pkg.manifest;
  const [approved, approve] = useState<Permission[]>([]);
  const [trust, setTrust] = useState(false);
  const [expected, expectCode] = useState("");
  const mismatch =
    expected.trim() !== "" && expected.trim().toLowerCase() !== digest;
  const changed =
    old &&
    (old.author !== m.author ||
      previous?.source !== source ||
      previous?.pkg.view.type !== pkg.view.type);
  return (
    <Modal
      title={
        rollback
          ? "Khôi phục phiên bản"
          : old
            ? "Kiểm tra bản cập nhật"
            : "Kiểm tra trước khi cài"
      }
      cancel={cancel}
    >
      <div>
        <h3>
          {m.name} · {old && old.version + " → "}
          {m.version}
        </h3>
        <p>{m.description}</p>
      </div>
      <div className="ext-origin">
        <strong>{labels[source]}</strong>
        <span>
          {m.author} · {m.id}
        </span>
        {source !== "catalog" && (
          <p>
            Tác giả do người đóng gói khai báo. Hãy đối chiếu mã bên dưới với
            người gửi.
          </p>
        )}
        <small>SHA-256 của gói sau khi kiểm tra</small>
        <code>{digest}</code>
        {source === "file" && !rollback && (
          <label>
            Mã SHA-256 do người gửi cung cấp (nếu có)
            <input
              type="text"
              autoComplete="off"
              spellCheck={false}
              value={expected}
              onChange={(e) => expectCode(e.currentTarget.value)}
              aria-invalid={mismatch}
            />
            {mismatch ? (
              <small role="alert">
                Mã không khớp. Hãy kiểm tra lại gói và nguồn gửi.
              </small>
            ) : (
              expected.trim() && (
                <small role="status">Mã khớp với gói đã chọn.</small>
              )
            )}
          </label>
        )}
      </div>
      {changed && !rollback && (
        <p className="ext-warning">
          Nguồn, tác giả hoặc kiểu giao diện đã đổi. Bản cập nhật sẽ bắt đầu với
          dữ liệu mới.
        </p>
      )}
      {old && !rollback && (
        <p>
          Chỉ giữ một phiên bản trước cùng dữ liệu để quay lại. Hãy kiểm tra
          quyền kể cả khi từng cài tiện ích.
        </p>
      )}
      {rollback && (
        <p>
          Gói và dữ liệu sẽ trở về thời điểm cập nhật. Sau khi kiểm tra, bạn có
          thể bật lại tiện ích.
        </p>
      )}
      <details>
        <summary>Xem mã giao diện, cài đặt và tài nguyên</summary>
        <pre>{format(pkg)}</pre>
      </details>
      {!!m.permissions.length && (
        <fieldset>
          <legend>Quyền yêu cầu</legend>
          {m.permissions.map((p) => (
            <label className="ext-check" key={p}>
              <input
                type="checkbox"
                checked={approved.includes(p)}
                onChange={(e) =>
                  approve(
                    e.currentTarget.checked
                      ? [...approved, p]
                      : approved.filter((x) => x !== p),
                  )
                }
              />
              {permissionNames[p]}
              {old && !old.permissions.includes(p) && <strong> · Mới</strong>}
            </label>
          ))}
        </fieldset>
      )}
      <label className="ext-check">
        <input
          type="checkbox"
          checked={trust}
          onChange={(e) => setTrust(e.currentTarget.checked)}
        />
        Tôi đã kiểm tra nguồn và đồng ý dùng gói này.
      </label>
      {issue && <p role="alert">{issue}</p>}
      <div className="ext-actions">
        <button className="outline" onClick={cancel}>
          Hủy
        </button>
        <button
          className="primary"
          disabled={
            !trust || mismatch || approved.length !== m.permissions.length
          }
          onClick={() => onAccept(approved)}
        >
          {rollback ? "Khôi phục" : old ? "Cập nhật" : "Cài tiện ích"}
        </button>
      </div>
    </Modal>
  );
}

function EntryRow({
  entry,
  ext,
  review,
  remove,
  edit,
  open,
}: {
  entry: Entry;
  ext: ExtensionHost;
  review: () => void;
  remove: () => void;
  edit: () => void;
  open: () => void;
}) {
  const m = entry.pkg.manifest;
  return (
    <article className="ext-row">
      <div>
        <h3>{m.name}</h3>
        <small>
          {m.version} · {labels[entry.source]} · {m.author}
        </small>
        <p>{m.description}</p>
        <details>
          <summary>Nguồn và quyền</summary>
          <ul>
            {m.permissions.map((p) => (
              <li key={p}>{permissionNames[p]}</li>
            ))}
          </ul>
          <small>SHA-256 khi cài</small>
          <code>{entry.digest}</code>
          <div className="ext-actions">
            <button className="outline" onClick={edit}>
              Chỉnh gói
            </button>
            <button
              className="outline"
              onClick={() =>
                download(
                  JSON.stringify(entry.pkg),
                  m.id + "-" + m.version + ".uitext",
                )
              }
            >
              Xuất gói chia sẻ
            </button>
            {entry.previous && (
              <button className="outline" onClick={review}>
                Quay lại {entry.previous.pkg.manifest.version}
              </button>
            )}
            <button className="ext-danger" onClick={remove}>
              Gỡ tiện ích
            </button>
          </div>
          <small>
            Chỉ xuất mã giao diện, cài đặt mặc định và tài nguyên. Dữ liệu sử
            dụng được giữ riêng trên máy.
          </small>
        </details>
      </div>
      <div className="ext-actions">
        <small>
          {entry.fault
            ? "Đã tắt do lỗi"
            : entry.enabled
              ? ext.safe
                ? "Đang tạm dừng"
                : "Đang bật"
              : "Đã tắt"}
        </small>
        {entry.enabled && !ext.safe && (
          <button className="outline" onClick={open}>
            Mở
          </button>
        )}
        <button
          className="outline"
          disabled={ext.safe && !entry.enabled}
          onClick={() =>
            ext.apply({ action: "toggle", id: m.id, enabled: !entry.enabled })
          }
        >
          {entry.enabled ? "Tắt" : "Bật"}
        </button>
      </div>
    </article>
  );
}

function PackageManager({ ext }: { ext: ExtensionHost }) {
  const { store, examples } = ext;
  const entries = store.state.entries;
  const [review, setReview] = useState<Review>();
  const [removing, remove] = useState<Entry>();
  const [focus, setFocus] = useState("");
  const [notice, setNotice] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [editor, setEditor] = useState("");
  const [reset, setReset] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"installed" | "catalog" | "import">(
    entries.length ? "installed" : "catalog",
  );
  const folder = useRef<HTMLInputElement>(null);
  useEffect(() => {
    folder.current?.setAttribute("webkitdirectory", "");
  }, [filter]);
  const byId = (id: string) => entries.find((e) => e.pkg.manifest.id === id);
  async function inspect(
    input: () => unknown | Promise<unknown>,
    source: Origin,
    rollback = false,
  ) {
    if (busy) return;
    setNotice("");
    setProblem("");
    setBusy(true);
    try {
      const pkg = compilePackage(await input(), ext.renderers);
      const previous = byId(pkg.manifest.id);
      if (
        !rollback &&
        previous &&
        !newer(pkg.manifest.version, previous.pkg.manifest.version)
      )
        throw Error(
          "Đã có phiên bản này hoặc mới hơn. Khi sửa gói, tăng số phiên bản hoặc đổi mã để cài riêng.",
        );
      const digest = await packageDigest(pkg);
      if (rollback && digest !== previous?.previous?.digest)
        throw Error("Bản trước đã thay đổi. Hãy kiểm tra lại nguồn.");
      setReview({ pkg, source, digest, previous, rollback });
    } catch (error) {
      setProblem(
        error instanceof Error ? error.message : "Không thể kiểm tra gói.",
      );
    } finally {
      setBusy(false);
    }
  }
  function confirm(approved: Permission[]) {
    if (!review) return;
    const { pkg, digest, previous, source, rollback } = review;
    const id = pkg.manifest.id;
    if (previous !== byId(id)) {
      setReview(undefined);
      setProblem("Danh sách đã thay đổi. Hãy xem lại gói.");
      return;
    }
    const ok = ext.apply(
      rollback
        ? { action: "rollback", id, approved }
        : { action: "install", pkg, source, digest, approved },
    );
    if (!ok) return;
    setReview(undefined);
    setFocus("");
    setEditor("");
    setQuery("");
    setFilter("installed");
    setNotice(
      (rollback ? "Đã khôi phục " : "Đã cài ") +
        pkg.manifest.name +
        " " +
        pkg.manifest.version +
        (ext.safe || rollback ? ". Hãy bật khi sẵn sàng." : "."),
    );
  }
  function edit(pkg: ExtensionPackage) {
    setFilter("import");
    setEditor(format(pkg));
    setProblem("");
    setNotice("");
    setFocus("");
  }
  const fileInput = (el: HTMLInputElement) => {
    const files = Array.from(el.files ?? []);
    el.value = "";
    if (files.length) void inspect(() => readPackage(files), "file");
  };
  const match = (pkg: ExtensionPackage) =>
    [pkg.manifest.name, pkg.manifest.id, pkg.manifest.author].some((s) =>
      s.toLocaleLowerCase("vi").includes(query.toLocaleLowerCase("vi").trim()),
    );
  const installed = entries.filter((e) => match(e.pkg));
  const catalog = examples.filter(match);
  return (
    <section className="extensions stack">
      <header className="ext-row">
        <div>
          <h2>Tiện ích</h2>
          <p className="sub">
            Tùy chỉnh kho này trên máy. Mỗi gói cần bạn duyệt quyền trước khi
            chạy.
          </p>
        </div>
        <button
          className="outline"
          disabled={store.damaged}
          onClick={() => ext.apply({ action: "safe", safe: !ext.safe })}
        >
          {ext.safe ? "Thoát chế độ an toàn" : "Bật chế độ an toàn"}
        </button>
      </header>
      {ext.safe && (
        <p className="ext-warning" role="status">
          Chế độ an toàn đang tạm dừng mọi tiện ích. Tắt hoặc khôi phục gói gặp
          lỗi trước khi tiếp tục.
        </p>
      )}
      {(problem || store.message || ext.issue) && (
        <div role="alert" className="ext-warning">
          {problem || store.message || ext.issue}{" "}
          <button
            className="outline"
            onClick={() => {
              setProblem("");
              ext.reload();
            }}
          >
            Tải lại danh sách
          </button>
        </div>
      )}
      {store.damaged ? (
        store.backup !== null && (
          <div className="ext-actions">
            <button
              className="outline"
              onClick={() => {
                download(store.backup!, "kho-tien-ich-can-khoi-phuc.json");
                setReset(true);
              }}
            >
              Tải bản gốc có dữ liệu riêng
            </button>
            {reset && (
              <button
                className="ext-danger"
                onClick={() => {
                  try {
                    store.reset();
                    ext.reload();
                  } catch {
                    setProblem("Chưa thể đặt lại. Kiểm tra bộ nhớ máy.");
                  }
                }}
              >
                Đặt lại và xóa dữ liệu tiện ích trong kho này
              </button>
            )}
          </div>
        )
      ) : (
        <>
          {notice && (
            <p role="status" className="ext-success">
              {notice}
            </p>
          )}
          <div
            className="ext-actions"
            role="group"
            aria-label="Quản lý tiện ích"
          >
            {(
              [
                ["installed", "Đã cài (" + entries.length + ")"],
                ["catalog", "Kho tiện ích"],
                ["import", "Nhập và soạn gói"],
              ] as const
            ).map(([key, title]) => (
              <button
                key={key}
                aria-pressed={filter === key}
                onClick={() => {
                  setFilter(key);
                  setNotice("");
                  setProblem("");
                  setQuery("");
                  setFocus("");
                }}
              >
                {title}
              </button>
            ))}
          </div>
          {filter !== "import" && (
            <input
              type="search"
              aria-label="Tìm theo tên, mã hoặc tác giả"
              placeholder="Tìm theo tên, mã hoặc tác giả…"
              value={query}
              onChange={(e) => setQuery(e.currentTarget.value)}
            />
          )}
          {filter === "installed" && (
            <>
              {focus && byId(focus)?.enabled && !ext.safe && (
                <div className="stack ext-preview">
                  <div className="ext-actions">
                    <h3>{byId(focus)?.pkg.manifest.name}</h3>
                    <button className="outline" onClick={() => setFocus("")}>
                      Đóng
                    </button>
                  </div>
                  <ExtensionView extensions={ext} id={focus} />
                </div>
              )}
              {!installed.length && (
                <p>
                  {entries.length
                    ? "Không tìm thấy tiện ích phù hợp."
                    : "Bạn chưa cài tiện ích. Mở Kho tiện ích để chọn gói mẫu."}
                </p>
              )}
              {installed.map((e) => (
                <EntryRow
                  key={e.pkg.manifest.id}
                  entry={e}
                  ext={ext}
                  open={() => setFocus(e.pkg.manifest.id)}
                  edit={() => edit(e.pkg)}
                  remove={() => remove(e)}
                  review={() =>
                    void inspect(
                      () => e.previous!.pkg,
                      e.previous!.source,
                      true,
                    )
                  }
                />
              ))}
            </>
          )}
          {filter === "catalog" && (
            <>
              <p className="sub">
                Chọn một gói đi kèm hoặc chỉnh mẫu rồi xuất để chia sẻ. Bạn có
                thể nhận gói từ người khác ở mục Nhập và soạn gói.
              </p>
              {!catalog.length && <p>Không tìm thấy gói phù hợp.</p>}
              {catalog.map((pkg) => {
                const m = pkg.manifest,
                  existing = byId(m.id),
                  current =
                    existing &&
                    !newer(m.version, existing.pkg.manifest.version);
                return (
                  <article key={m.id} className="ext-row">
                    <div>
                      <h3>{m.name}</h3>
                      <small>
                        {m.author} · {m.version}
                      </small>
                      <p>{m.description}</p>
                    </div>
                    <div className="ext-actions">
                      <button className="outline" onClick={() => edit(pkg)}>
                        Dùng làm mẫu
                      </button>
                      <button
                        className="primary"
                        disabled={busy || current}
                        onClick={() => void inspect(() => pkg, "catalog")}
                      >
                        {current
                          ? "Đã cài"
                          : existing
                            ? "Xem cập nhật"
                            : "Xem và cài"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </>
          )}
          {filter === "import" && (
            <>
              <p>
                Chọn tệp .uitext hoặc thư mục SDK có manifest.json và view.json.
                Giới hạn 128 KiB mỗi gói. Gói không được chạy JavaScript, tải mã
                ngoài hoặc sửa sổ.
              </p>
              <div className="ext-import">
                <label>
                  Tệp tiện ích
                  <input
                    type="file"
                    accept=".uitext,.json"
                    disabled={busy}
                    onChange={(e) => fileInput(e.currentTarget)}
                  />
                </label>
                <label>
                  Thư mục SDK
                  <input
                    type="file"
                    multiple
                    ref={folder}
                    disabled={busy}
                    onChange={(e) => fileInput(e.currentTarget)}
                  />
                </label>
              </div>
              <label>
                Soạn gói JSON
                <textarea
                  rows={13}
                  value={editor}
                  spellCheck={false}
                  placeholder="Dán gói do Agent tạo tại đây…"
                  onChange={(e) => setEditor(e.currentTarget.value)}
                />
              </label>
              <div className="ext-actions">
                <button
                  className="outline"
                  disabled={!!editor.trim()}
                  onClick={() => edit(starter)}
                >
                  Nạp mẫu
                </button>
                <button
                  className="primary"
                  disabled={busy || !editor.trim()}
                  onClick={() =>
                    void inspect(() => decodeJSON(editor), "editor")
                  }
                >
                  Kiểm tra gói
                </button>
              </div>
            </>
          )}
          {review && (
            <ReviewDialog
              review={review}
              cancel={() => setReview(undefined)}
              onAccept={confirm}
              issue={ext.issue}
            />
          )}
          {removing && (
            <Modal
              title={"Gỡ " + removing.pkg.manifest.name + "?"}
              cancel={() => remove(undefined)}
            >
              <p>
                Thao tác này xóa tiện ích, phiên bản trước và dữ liệu riêng của
                gói trong kho này. Bài học và tài liệu vẫn được giữ nguyên.
              </p>
              <div className="ext-actions">
                <button className="outline" onClick={() => remove(undefined)}>
                  Hủy
                </button>
                <button
                  className="ext-danger"
                  onClick={() => {
                    const id = removing.pkg.manifest.id;
                    if (byId(id) !== removing)
                      setProblem(
                        "Tiện ích đã thay đổi. Vui lòng kiểm tra lại.",
                      );
                    else if (ext.apply({ action: "remove", id })) {
                      setFocus("");
                      setNotice("Đã gỡ " + removing.pkg.manifest.name + ".");
                    }
                    remove(undefined);
                  }}
                >
                  Gỡ và xóa dữ liệu tiện ích
                </button>
              </div>
            </Modal>
          )}
        </>
      )}
    </section>
  );
}
export function ExtensionManager({
  extensions,
}: {
  extensions: ExtensionHost;
}) {
  return <PackageManager key={extensions.scope} ext={extensions} />;
}
