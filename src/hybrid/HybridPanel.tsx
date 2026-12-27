import { useState, useRef, useEffect } from "react";
import type { PrivateSession } from "../PrivateGate";
import {
  archive,
  extract,
  extrasFor,
  checkedPackage,
  importLayouts,
} from "./archive";
import { renderers } from "../extensions/examples";
import { saveFile, type Payload } from "../files";
import type { Library } from "../study";
import { desktopLogin, endpoint, remoteFor, type Status } from "./client";
import { protect, recoveryCode, restore } from "./encryption";
import { groups, groupNames, type Choices, type Group } from "./model";
import {
  snapshot,
  stage,
  apply,
  saveCloudBackup,
  loadCloudBackup,
  type Snapshot,
  type Candidate,
} from "./sync";
import "./hybrid.css";

import { latest, type Periodic } from "./periodic";
type Props = {
  periodic: Periodic;
  data: Library;
  disabled: boolean;
  replace: (data: Library, files: Payload[]) => Promise<void>;
  session?: PrivateSession;
  scope: string;
};
type Account = Awaited<ReturnType<typeof desktopLogin>>;
type Preview = { current: Library; copy: Awaited<ReturnType<typeof extract>> };
const date = (s: string) => new Date(s).toLocaleString("vi-VN");
const size = (b: number) => b.toLocaleString("vi-VN") + " B";
const labels = {
  local: "Gửi lên",
  remote: "Tải về",
  same: "Trùng khớp",
  conflict: "Hai bản khác nhau",
};
const toggle = <T,>(xs: T[], v: T) =>
  xs.includes(v) ? xs.filter((x) => x !== v) : [...xs, v];
const describe = (a: Library) =>
  [
    a.courses.length + " môn",
    a.notes.length + " bài",
    a.docs.length + " tài liệu",
    a.notes.reduce((n, lesson) => n + lesson.cards.length, 0) + " thẻ ôn tập",
    a.questions.length + " câu hỏi ngân hàng",
  ].join(" · ");

export default function HybridPanel(props: Props) {
  return (
    <Panel key={props.scope + ":" + props.session?.account.id} {...props} />
  );
}
function Panel({ data, disabled, replace, session, scope, periodic }: Props) {
  const [copy, setCopy] = useState<Awaited<ReturnType<typeof latest>>>();
  const [minutes, interval] = useState(30);
  useEffect(() => {
    let alive = true;
    latest(scope)
      .then((value) => {
        if (alive) setCopy(value);
      })
      .catch(() => {
        if (alive) notify("Không mở được kho sao lưu định kỳ.");
      });
    return () => {
      alive = false;
    };
  }, [scope, periodic.stamp]);
  const [busy, setBusy] = useState(false),
    [message, notify] = useState("");
  const [pass, setPass] = useState(""),
    [recovery, setRecovery] = useState("");
  const [login, setLogin] = useState<Account>(),
    [label, setLabel] = useState("");
  const [state, setState] = useState<Status>(),
    [device, setDevice] = useState("");
  const [snap, setSnap] = useState<Snapshot>(),
    [plan, setPlan] = useState<Candidate>();
  const [courses, setCourses] = useState<string[]>([]),
    [selected, setSelected] = useState<Group[]>(["core"]);
  const [choices, setChoices] = useState<Choices>({});
  const [preview, setPreview] = useState<Preview>();
  const [withExtras, setWithExtras] = useState(false);
  const extras = () =>
    withExtras ? extrasFor(data, scope, renderers) : undefined;
  const [full, setFull] = useState(false);
  const auth = session ?? login;
  const current = useRef({ data, disabled, active: true });
  useEffect(() => {
    current.current = { data, disabled, active: true };
    return () => {
      current.current.active = false;
    };
  }, [data, disabled]);
  useEffect(
    () => () => {
      if (login) void login.client.logout().catch(() => {});
    },
    [login],
  );
  function guard() {
    if (
      !current.current.active ||
      data !== current.current.data ||
      current.current.disabled
    )
      throw Error("Kho đã thay đổi. Hãy kiểm tra lại.");
  }
  async function run(action: () => Promise<void>) {
    if (busy || disabled) return;
    setBusy(true);
    notify("");
    try {
      await action();
    } catch (e) {
      notify(
        e instanceof Error && e.name === "Error"
          ? e.message
          : "Không thực hiện được. Kiểm tra kết nối, tệp và khóa bảo vệ.",
      );
    } finally {
      setBusy(false);
    }
  }
  function reset() {
    setPlan(undefined);
    setSnap(undefined);
    setCourses([]);
    setChoices({});
    setFull(false);
    setWithExtras(false);
    setPreview(undefined);
    setPass("");
    setRecovery("");
    notify("");
  }
  const id = auth?.account.id;
  const remote =
    auth && device
      ? remoteFor(auth.client, auth.account.id, device)
      : undefined;
  const prefix = "uit-hybrid:" + id + ":" + scope;
  const names = new Map(data.courses.map((c) => [c.id, c.name]));
  for (const e of snap?.catalog.entries ?? [])
    if (!names.has(e.course)) names.set(e.course, e.name);
  async function connect() {
    if (!auth || !label.trim()) return;
    const key = "uit-device:" + auth.account.id;
    const local = localStorage.getItem(key) || crypto.randomUUID();
    localStorage.setItem(key, local);
    const status = await remoteFor(auth.client, auth.account.id, local).enroll(
      label.trim(),
    );
    setDevice(local);
    setState(status);
    reset();
    notify("Đã kết nối thiết bị. Chưa gửi học liệu.");
  }
  async function unlock() {
    if (!remote || !state) return;
    const latest = await remote.status();
    if (latest.revision !== state.revision) {
      setState(latest);
      throw Error("Đã có phiên bản khác. Kiểm tra lại và mở khóa.");
    }
    const value = await snapshot(remote, latest, pass, recovery || undefined);
    setState(latest);
    setSnap(value);
    setPass("");
    setRecovery("");
    notify(
      latest.revision === 0
        ? "Kho trực tuyến trống. Khóa được lưu cùng lần gửi đầu tiên."
        : "Đã mở khóa danh mục.",
    );
  }
  async function compare() {
    if (!remote || !snap) return;
    const base = JSON.parse(localStorage.getItem(prefix) || "{}");
    setPlan(undefined);
    setChoices({});
    const value = await stage(
      remote,
      snap,
      data,
      { courses, groups: selected },
      base,
    );
    guard();
    setPlan(value);
    notify("Xem các thay đổi trước khi xác nhận.");
  }
  async function sync() {
    if (!remote || !plan || plan.data !== data) return;
    guard();
    const result = await apply(remote, plan, choices, async (next, files) => {
      guard();
      await replace(next, files);
    });
    reset();
    setState(result.state);
    localStorage.setItem(prefix, JSON.stringify(result.base));
    notify(
      "Đã gửi " +
        result.pushed +
        " nhóm, nhận " +
        result.pulled +
        " nhóm. Danh mục đã khóa.",
    );
  }
  async function backup() {
    if (!remote || !snap || !full) return;
    guard();
    const status = await saveCloudBackup(
      remote,
      snap,
      data,
      undefined,
      extras(),
    );
    reset();
    setState(status);
    notify("Đã lưu bản sao mã hóa toàn bộ sổ và tệp.");
  }
  async function commit() {
    if (preview?.current !== data) return;
    guard();
    await replace(preview.copy.data, preview.copy.files);
    reset();
    notify("Đã khôi phục bản sao.");
  }
  return (
    <section className="tile stack hybrid" aria-busy={busy}>
      <h2>Sao lưu mã hóa và đồng bộ Hybrid</h2>
      <p>
        Chọn phần muốn gửi sau khi đăng nhập. Bạn luôn có thể xuất bản sao trên
        máy. Bản sao gồm sổ học và tệp gốc, có thể kèm gói tiện ích và bố cục.
        Dữ liệu riêng của tiện ích vẫn ở máy.
      </p>
      <fieldset className="stack" disabled={busy || disabled}>
        <legend>Bảo vệ bản sao</legend>
        <label>
          <input
            type="checkbox"
            checked={withExtras}
            onChange={(e) => setWithExtras(e.target.checked)}
          />{" "}
          Kèm bố cục và các gói tiện ích đã cài trong bản sao toàn sổ trên máy
          và cloud
        </label>
        <label>
          Mật khẩu riêng hoặc mã khôi phục
          <input
            type="password"
            autoComplete="off"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
          />
        </label>
        <small>
          Khi tạo bản sao mới, dùng mật khẩu riêng từ 12 ký tự. Nếu mất cả mật
          khẩu và mã khôi phục, bạn sẽ không mở được bản sao.
        </small>
        {recovery ? (
          <div>
            <label>
              Cất mã này ở nơi an toàn trước khi tạo bản sao
              <input
                readOnly
                value={recovery}
                onFocus={(e) => e.target.select()}
              />
            </label>
            <button className="outline" onClick={() => setRecovery("")}>
              Bỏ mã này
            </button>
          </div>
        ) : (
          <button
            className="outline"
            onClick={() => setRecovery(recoveryCode())}
          >
            Tạo mã khôi phục cho bản sao mới
          </button>
        )}
        <button
          className="outline"
          disabled={pass.trim().length < 12}
          onClick={() =>
            run(async () => {
              saveFile(
                await protect(
                  await archive(data, undefined, extras()),
                  pass,
                  recovery || undefined,
                ),
                "UITStudyHub-" + Date.now() + ".uitsecure",
              );
              setPass("");
              setRecovery("");
              notify("Đã tạo bản sao mã hóa. Kiểm tra tệp tải xuống.");
            })
          }
        >
          Xuất bản sao mã hóa trên máy
        </button>
        <label>
          Mở tệp .uitsecure để xem trước
          <input
            type="file"
            accept=".uitsecure"
            disabled={!pass}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file)
                void run(async () => {
                  setPreview(undefined);
                  const copy = await extract(await restore(file, pass));
                  guard();
                  setPreview({ current: data, copy });
                  setPass("");
                });
            }}
          />
        </label>
        <details>
          <summary>
            Sao lưu định kỳ trên máy {periodic.minutes ? "· Đang bật" : ""}
          </summary>
          <p>
            Lưu ngay toàn bộ môn và tệp, sau đó cập nhật khi sổ thay đổi. Máy
            giữ một bản mã hóa trong bộ nhớ ứng dụng, không kèm tiện ích hay bố
            cục. Lịch dừng khi đóng ứng dụng, tải lại hoặc đổi kho. Tải bản sao
            ra ngoài trước khi xóa dữ liệu ứng dụng.
          </p>
          {copy && (
            <button
              className="outline"
              onClick={() =>
                saveFile(copy.body, "UITStudyHub-" + copy.at + ".uitsecure")
              }
            >
              Tải bản ngày {new Date(copy.at).toLocaleString("vi-VN")}
            </button>
          )}
          {periodic.minutes ? (
            <button className="outline" onClick={periodic.stop}>
              Dừng lịch {periodic.minutes} phút
            </button>
          ) : (
            <>
              <label>
                Chu kỳ
                <select
                  value={minutes}
                  onChange={(e) => interval(Number(e.target.value))}
                >
                  {[15, 30, 60].map((n) => (
                    <option key={n} value={n}>
                      {n} phút
                    </option>
                  ))}
                </select>
              </label>
              <button
                className="outline"
                disabled={pass.trim().length < 12}
                onClick={() =>
                  run(async () => {
                    await periodic.start(
                      pass,
                      recovery || undefined,
                      minutes,
                      copy?.serial,
                    );
                    setPass("");
                    setRecovery("");
                    notify("Đã tạo bản sao và bật lịch trong phiên này.");
                  })
                }
              >
                {copy
                  ? "Thay bản gần nhất và bật lịch"
                  : "Sao lưu ngay và bật lịch"}
              </button>
            </>
          )}
        </details>
      </fieldset>
      {!endpoint ? (
        <p>Chưa cấu hình dịch vụ Hybrid.</p>
      ) : (
        <fieldset disabled={busy || disabled || !scope} className="stack">
          <legend>Đồng bộ theo tài khoản</legend>
          {!auth && import.meta.env.MODE === "desktop" ? (
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const fields = new FormData(form);
                form.reset();
                void run(async () => {
                  setLogin(
                    await desktopLogin(
                      String(fields.get("email")),
                      String(fields.get("password")),
                    ),
                  );
                  reset();
                });
              }}
            >
              <label>
                Email
                <input
                  type="email"
                  name="email"
                  autoComplete="username"
                  required
                />
              </label>
              <label>
                Mật khẩu tài khoản
                <input
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  required
                />
              </label>
              <button className="outline">Đăng nhập để đồng bộ</button>
            </form>
          ) : !auth ? (
            <p>Đăng nhập qua trang tài khoản để kết nối thiết bị.</p>
          ) : (
            <>
              <p>{auth.account.email}</p>
              {login && (
                <button
                  className="outline"
                  onClick={() => {
                    reset();
                    setLogin(undefined);
                    setState(undefined);
                    setDevice("");
                  }}
                >
                  Ngắt phiên Hybrid
                </button>
              )}
              {!state ? (
                <>
                  <label>
                    Tên thiết bị
                    <input
                      maxLength={80}
                      placeholder="Ví dụ Laptop học tập"
                      value={label}
                      onChange={(e) => setLabel(e.target.value)}
                    />
                  </label>
                  <button
                    className="outline"
                    disabled={!label.trim()}
                    onClick={() => run(connect)}
                  >
                    Đăng ký thiết bị và kiểm tra dung lượng
                  </button>
                </>
              ) : (
                <>
                  <p>
                    Phiên bản {state.revision} · Đã dùng {size(state.used)} /{" "}
                    {size(state.limit)} · Hybrid {size(state.hybrid)}
                  </p>
                  <progress
                    value={state.used}
                    max={state.limit}
                    aria-label="Dung lượng trực tuyến đã dùng"
                  />
                  <details>
                    <summary>Thiết bị và lịch sử đồng bộ</summary>
                    {state.devices.map((d) => (
                      <p key={d.id}>
                        {d.label} · {date(d.lastSeen)}{" "}
                        {d.revoked ? (
                          " · Đã thu hồi"
                        ) : d.id === device ? (
                          " · Máy này"
                        ) : (
                          <button
                            className="outline"
                            onClick={() =>
                              run(async () => {
                                if (
                                  remote &&
                                  window.confirm(
                                    "Thu hồi quyền đồng bộ của " +
                                      d.label +
                                      "?",
                                  )
                                ) {
                                  setState(await remote.revoke(d.id));
                                  reset();
                                  notify("Đã thu hồi quyền đồng bộ.");
                                }
                              })
                            }
                          >
                            Thu hồi {d.label}
                          </button>
                        )}
                      </p>
                    ))}
                    {state.history.map((h) => (
                      <p key={h.revision}>
                        v{h.revision} · {date(h.created)} ·{" "}
                        {state.devices.find((d) => d.id === h.device)?.label}
                      </p>
                    ))}
                  </details>
                  {!snap ? (
                    <button
                      className="outline"
                      disabled={
                        !pass || (!state.revision && pass.trim().length < 12)
                      }
                      onClick={() => run(unlock)}
                    >
                      {state.revision ? "Mở khóa danh mục" : "Tạo khóa đồng bộ"}
                    </button>
                  ) : (
                    <>
                      <button className="outline" onClick={reset}>
                        Khóa danh mục và hủy lựa chọn
                      </button>
                      <fieldset className="stack">
                        <legend>Môn muốn đồng bộ</legend>
                        {[...names].map(([key, name]) => (
                          <label key={key}>
                            <input
                              type="checkbox"
                              checked={courses.includes(key)}
                              onChange={() => {
                                setCourses(toggle(courses, key));
                                setPlan(undefined);
                              }}
                            />{" "}
                            {name}
                          </label>
                        ))}
                        {!names.size && <small>Chưa có môn để đồng bộ.</small>}
                      </fieldset>
                      <fieldset className="stack">
                        <legend>Loại dữ liệu</legend>
                        {groups.map((group) => (
                          <label key={group}>
                            <input
                              type="checkbox"
                              checked={selected.includes(group)}
                              disabled={group === "core"}
                              onChange={() => {
                                setSelected(toggle(selected, group));
                                setPlan(undefined);
                              }}
                            />{" "}
                            {groupNames[group]}
                          </label>
                        ))}
                      </fieldset>
                      <button
                        className="outline"
                        disabled={!courses.length}
                        onClick={() => run(compare)}
                      >
                        So sánh trước khi đồng bộ
                      </button>
                      {plan && (
                        <>
                          {plan.rows.map((row) => (
                            <div key={row.key}>
                              <strong>
                                {row.name} · {groupNames[row.group]}
                              </strong>{" "}
                              — {labels[row.decision]}
                              {row.decision !== "same" && (
                                <details>
                                  <summary>Xem dữ liệu</summary>
                                  {row.local && (
                                    <>
                                      <p>Trên máy</p>
                                      <pre>
                                        {JSON.stringify(row.local, null, 2)}
                                      </pre>
                                    </>
                                  )}
                                  {row.remote && (
                                    <>
                                      <p>Trực tuyến</p>
                                      <pre>
                                        {JSON.stringify(row.remote, null, 2)}
                                      </pre>
                                    </>
                                  )}
                                </details>
                              )}
                              {row.decision === "conflict" && (
                                <label>
                                  Giữ bản nào?
                                  <select
                                    value={choices[row.key] ?? ""}
                                    onChange={(e) =>
                                      setChoices({
                                        ...choices,
                                        [row.key]: e.target.value as
                                          "local" | "remote",
                                      })
                                    }
                                  >
                                    <option value="">
                                      Chưa quyết định, giữ cả hai
                                    </option>
                                    <option value="local">
                                      Dùng bản trên máy cho cả hai
                                    </option>
                                    <option value="remote">
                                      Dùng bản trực tuyến cho cả hai
                                    </option>
                                  </select>
                                </label>
                              )}
                            </div>
                          ))}
                          {data !== plan.data && (
                            <p>Kho đã thay đổi. Cần so sánh lại.</p>
                          )}
                          <button
                            className="primary"
                            disabled={
                              data !== plan.data ||
                              plan.rows.some(
                                (r) =>
                                  r.decision === "conflict" && !choices[r.key],
                              )
                            }
                            onClick={() => run(sync)}
                          >
                            Xác nhận áp dụng các thay đổi trên
                          </button>
                        </>
                      )}
                      <details>
                        <summary>
                          Bản sao toàn sổ ({snap.catalog.backups.length})
                        </summary>
                        <label>
                          <input
                            type="checkbox"
                            checked={full}
                            onChange={(e) => setFull(e.target.checked)}
                          />{" "}
                          Tôi muốn gửi tất cả môn và tệp, kể cả phần chưa chọn
                        </label>
                        <button
                          className="outline"
                          disabled={!full}
                          onClick={() => run(backup)}
                        >
                          Sao lưu toàn sổ lên cloud
                        </button>
                        {snap.catalog.backups.map((b) => (
                          <p key={b.id}>
                            <button
                              className="outline"
                              onClick={() =>
                                run(async () => {
                                  if (remote) {
                                    setPreview(undefined);
                                    const copy = await loadCloudBackup(
                                      remote,
                                      snap,
                                      b.id,
                                    );
                                    guard();
                                    setPreview({ current: data, copy });
                                  }
                                })
                              }
                            >
                              Xem trước {date(b.created)} · {size(b.size)}
                            </button>
                          </p>
                        ))}
                      </details>
                    </>
                  )}
                </>
              )}
            </>
          )}
        </fieldset>
      )}
      {preview && (
        <fieldset className="stack" disabled={busy || disabled}>
          <legend>Kiểm tra trước khi thay toàn bộ sổ</legend>
          <p>Hiện tại · {describe(data)}</p>
          <p>
            Bản sao · {describe(preview.copy.data)} ·{" "}
            {preview.copy.files.length} tệp
          </p>
          <p>{preview.copy.data.courses.map((c) => c.name).join(" · ")}</p>
          {preview.copy.extras && (
            <details>
              <summary>
                {preview.copy.extras.layouts.length} bố cục và{" "}
                {preview.copy.extras.packages.length} gói tiện ích
              </summary>
              <p>
                Nhập trước khi thay sổ nếu cần. Chỉ thêm bố cục còn thiếu cho
                môn đang có. Mở lại ứng dụng để thấy thay đổi. Tải từng gói và
                dùng mục Tiện ích để xem xét quyền trước khi cài.
              </p>
              <button
                className="outline"
                onClick={() =>
                  run(async () => {
                    guard();
                    notify(
                      "Đã thêm " +
                        importLayouts(preview.copy.extras!, data, scope) +
                        " bộ bố cục.",
                    );
                  })
                }
              >
                Thêm bố cục còn thiếu
              </button>
              {preview.copy.extras.packages.map((item, i) => (
                <button
                  key={i}
                  className="outline"
                  onClick={() =>
                    run(async () => {
                      const pkg = await checkedPackage(item, renderers);
                      saveFile(
                        new Blob([JSON.stringify(pkg)]),
                        pkg.manifest.id + ".uitext",
                      );
                    })
                  }
                >
                  Kiểm tra và tải gói {i + 1} · {item.digest.slice(0, 8)}
                </button>
              ))}
            </details>
          )}
          <p>Xuất bản sao hiện tại trước khi thay thế để có thể quay lại.</p>
          {data !== preview.current && <p>Kho đã đổi, hãy mở lại bản sao.</p>}
          <button className="outline" onClick={() => setPreview(undefined)}>
            Hủy khôi phục
          </button>
          <button
            className="primary"
            disabled={data !== preview.current}
            onClick={() => run(commit)}
          >
            Thay toàn bộ sổ trên máy bằng bản sao
          </button>
        </fieldset>
      )}
      <p role="status">
        {busy ? "Đang xử lý, hãy giữ trang này mở…" : message}
      </p>
    </section>
  );
}
