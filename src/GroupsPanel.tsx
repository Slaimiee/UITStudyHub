import { useState, useEffect } from "react";
import { courseFor, type Library } from "./study";
import { groupsRpc, type Group, type SharedLesson } from "./groupClient";
import "./groups.css";

const roles = {
  owner: "Chủ bài",
  editor: "Người đề xuất",
  viewer: "Người đọc",
};
const time = (s: string) => new Date(s).toLocaleString("vi-VN");
function Diff({ before, after }: { before: string; after: string }) {
  const a = before.split("\n"),
    b = after.split("\n");
  let start = 0,
    end = 0;
  while (start < a.length && a[start] === b[start]) start++;
  while (
    end < Math.min(a.length, b.length) - start &&
    a[a.length - end - 1] === b[b.length - end - 1]
  )
    end++;
  const old = a.slice(start, a.length - end),
    next = b.slice(start, b.length - end);
  return (
    <div>
      <small>Thay đổi từ dòng {start + 1}</small>
      {old.length > 0 && <pre className="groupOld">− {old.join("\n")}</pre>}
      {next.length > 0 && <pre className="groupNew">+ {next.join("\n")}</pre>}
      {!old.length && !next.length && <p>Hai bản giống nhau.</p>}
    </div>
  );
}
export function GroupsPanel({ data, token }: { data: Library; token: string }) {
  const [list, setList] = useState<Group[]>();
  const [lesson, show] = useState<SharedLesson>();
  const [selected, choose] = useState("");
  const [code, setCode] = useState("");
  const [message, tell] = useState("");
  const [busy, setBusy] = useState(false);
  const note = data.notes.find((n) => n.id === selected);
  const expires = lesson?.expires;
  useEffect(() => {
    if (!expires) return;
    const timer = setInterval(() => {
      if (Date.parse(expires) <= Date.now()) {
        show(undefined);
        setList(undefined);
        tell("Quyền truy cập đã hết hạn.");
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [expires]);
  async function act(fn: () => Promise<string>) {
    if (busy) return;
    setBusy(true);
    tell("");
    setCode("");
    try {
      tell(await fn());
    } catch (e) {
      show(undefined);
      setList(undefined);
      tell(
        e instanceof Error && e.name === "Error"
          ? e.message
          : "Không thể kết nối nhóm. Hãy tải lại danh sách.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function refresh() {
    show(undefined);
    choose("");
    setList(await groupsRpc(token, "list"));
  }
  async function open(id: string) {
    show(await groupsRpc(token, "read", { id }));
    choose("");
  }
  function manage(
    action: "restore" | "revoke" | "approve" | "reject",
    item?: string,
  ) {
    if (!lesson) return;
    void act(async () => {
      await groupsRpc(token, action, { id: lesson.id, item });
      await open(lesson.id);
      return {
        restore: "Đã khôi phục.",
        revoke: "Đã thu hồi.",
        approve: "Đã cập nhật bản chia sẻ.",
        reject: "Đã từ chối đề xuất.",
      }[action];
    });
  }
  return (
    <section className="tile reader stack groupsPanel">
      <h2>Nhóm học riêng</h2>
      <p className="sub">
        Mỗi nhóm dùng một bản sao văn bản. Chỉ chia sẻ nội dung được phép. Người
        có quyền đọc có thể sao chép nội dung.
      </p>
      <fieldset disabled={busy} className="stack">
        <div className="tools">
          <button
            className="outline"
            onClick={() =>
              act(async () => {
                await refresh();
                return "Đã tải danh sách.";
              })
            }
          >
            Tải danh sách nhóm
          </button>
          {lesson && (
            <button
              onClick={() =>
                act(async () => {
                  await open(lesson.id);
                  return "Đã tải lại bài.";
                })
              }
            >
              Tải lại bài
            </button>
          )}
        </div>
        {!lesson ? (
          <>
            {list && (
              <div>
                {list.length === 0 && <small>Chưa tham gia nhóm nào.</small>}
                {list.map((g) => (
                  <button
                    className="subject"
                    key={g.id}
                    onClick={() =>
                      act(async () => {
                        await open(g.id);
                        return "";
                      })
                    }
                  >
                    <span>
                      {g.title}
                      <small>
                        {roles[g.role]} ·{" "}
                        {g.hidden
                          ? "Chờ xử lý"
                          : g.expires
                            ? "Đến " + time(g.expires)
                            : "Đang chia sẻ"}
                      </small>
                    </span>
                  </button>
                ))}
              </div>
            )}
            <form
              className="stack case"
              onSubmit={(e) => {
                e.preventDefault();
                const code = String(
                  new FormData(e.currentTarget).get("code"),
                ).trim();
                void act(async () => {
                  const joined = await groupsRpc(token, "join", { code });
                  await open(joined.id);
                  return "Đã tham gia nhóm.";
                });
              }}
            >
              <label>
                Mã mời một lần
                <input autoComplete="off" required name="code" maxLength={36} />
              </label>
              <button className="outline">Tham gia nhóm</button>
            </form>
            <label>
              Bài muốn chia sẻ
              <select value={selected} onChange={(e) => choose(e.target.value)}>
                <option value="">Chọn bài để xem trước</option>
                {data.notes.map((n) => {
                  const c = courseFor(data, n);
                  return (
                    <option key={n.id} value={n.id}>
                      {c.code || c.name} · {c.term} / {n.title}
                    </option>
                  );
                })}
              </select>
            </label>
            {note && (
              <div className="case stack">
                <h3>{note.title}</h3>
                <pre>{note.body}</pre>
                <p className="sub">
                  Chỉ gửi tiêu đề và nội dung ở trên, gồm cả liên kết trong văn
                  bản. Không gửi tệp, thẻ ôn hay điểm. Hãy bỏ thông tin riêng tư
                  trước khi chia sẻ. Các thay đổi sau này ở sổ riêng không tự
                  gửi lên nhóm.
                </p>
                {!note.body.trim() || note.body.length > 50000 ? (
                  <p>Bài cần từ 1 đến 50.000 ký tự.</p>
                ) : (
                  <button
                    className="primary"
                    onClick={() => {
                      if (
                        !confirm(
                          "Tạo bản sao trên máy chủ mà bạn có quyền chia sẻ?",
                        )
                      )
                        return;
                      void act(async () => {
                        const copy = await groupsRpc(token, "publish", {
                          title: note.title,
                          body: note.body,
                        });
                        await open(copy.id);
                        return "Đã tạo nhóm riêng. Bạn có thể mời thành viên.";
                      });
                    }}
                  >
                    Chia sẻ bản sao này
                  </button>
                )}
              </div>
            )}
          </>
        ) : (
          <>
            <div>
              <small>
                {roles[lesson.role]} · Bản {lesson.revision}
                {lesson.expires && " · Đến " + time(lesson.expires)}
              </small>
              <h3>{lesson.title}</h3>
              <pre>{lesson.body}</pre>
            </div>
            {lesson.role === "owner" ? (
              <>
                {lesson.hidden ? (
                  <div className="case stack">
                    <h3>Đã ẩn để xem xét</h3>
                    {lesson.reasons?.map((r, i) => (
                      <p key={i}>{r}</p>
                    ))}
                    <button onClick={() => manage("restore")}>
                      Khôi phục sau khi xem xét
                    </button>
                  </div>
                ) : (
                  <form
                    className="case stack"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const form = new FormData(e.currentTarget);
                      void act(async () => {
                        const invite = await groupsRpc(token, "invite", {
                          id: lesson.id,
                          days: Number(form.get("days")),
                          role: form.get("role"),
                        });
                        await open(lesson.id);
                        setCode(invite.code);
                        return "Gửi mã qua kênh riêng. Mã chỉ hiển thị lần này.";
                      });
                    }}
                  >
                    <label>
                      Quyền
                      <select name="role">
                        <option value="viewer">Chỉ đọc</option>
                        <option value="editor">Đọc và đề xuất sửa</option>
                      </select>
                    </label>
                    <label>
                      Số ngày truy cập kể từ lúc tạo mã
                      <input
                        name="days"
                        type="number"
                        required
                        min={1}
                        max={30}
                        defaultValue={7}
                      />
                    </label>
                    <button className="primary">Tạo mã mời một lần</button>
                    {code && (
                      <label>
                        Mã mời
                        <input
                          readOnly
                          value={code}
                          onFocus={(e) => e.currentTarget.select()}
                        />
                      </label>
                    )}
                  </form>
                )}
                <h3>Quyền còn hiệu lực</h3>
                {!lesson.passes?.length && (
                  <small>Chưa có mã hoặc thành viên.</small>
                )}
                {lesson.passes?.map((p) => (
                  <div key={p.id} className="pageTitle">
                    <span>
                      {p.member
                        ? "Thành viên " + p.member.slice(0, 8)
                        : "Mã chờ " + p.id.slice(0, 8)}{" "}
                      · {roles[p.role]}
                      <br />
                      <small>Đến {time(p.expires)}</small>
                    </span>
                    <button
                      className="outline"
                      onClick={() => manage("revoke", p.id)}
                    >
                      Thu hồi
                    </button>
                  </div>
                ))}
                {!lesson.hidden &&
                  lesson.edits?.map((edit) => (
                    <article className="case stack" key={edit.id}>
                      <h3>
                        Đề xuất của {edit.author.slice(0, 8)} · Từ bản{" "}
                        {edit.base}
                      </h3>
                      <Diff before={lesson.body} after={edit.body} />
                      {edit.base !== lesson.revision && (
                        <p>Bản gốc đã thay đổi. Cần đề xuất lại.</p>
                      )}
                      <div className="tools">
                        <button onClick={() => manage("reject", edit.id)}>
                          Từ chối
                        </button>
                        <button
                          className="primary"
                          disabled={edit.base !== lesson.revision}
                          onClick={() => manage("approve", edit.id)}
                        >
                          Duyệt sửa
                        </button>
                      </div>
                    </article>
                  ))}
                <button
                  className="outline"
                  onClick={() => {
                    if (
                      confirm(
                        "Gỡ bản chia sẻ và thu hồi mọi quyền? Bài trong sổ riêng không thay đổi.",
                      )
                    )
                      void act(async () => {
                        await groupsRpc(token, "remove", { id: lesson.id });
                        await refresh();
                        return "Đã gỡ bản chia sẻ.";
                      });
                  }}
                >
                  Gỡ bản chia sẻ
                </button>
              </>
            ) : (
              <>
                {lesson.role === "editor" && (
                  <form
                    className="stack"
                    key={lesson.revision}
                    onSubmit={(e) => {
                      e.preventDefault();
                      const body = String(
                        new FormData(e.currentTarget).get("body"),
                      );
                      void act(async () => {
                        await groupsRpc(token, "propose", {
                          id: lesson.id,
                          base: lesson.revision,
                          body,
                        });
                        return "Đã gửi đề xuất để chủ bài duyệt.";
                      });
                    }}
                  >
                    <label>
                      Đề xuất nội dung thay thế
                      <textarea
                        required
                        name="body"
                        defaultValue={lesson.body}
                        maxLength={50000}
                      />
                    </label>
                    <button className="primary">Gửi đề xuất</button>
                  </form>
                )}
                <form
                  className="case stack"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const reason = String(
                      new FormData(e.currentTarget).get("reason"),
                    ).trim();
                    if (
                      reason &&
                      confirm("Ẩn bản chia sẻ cho đến khi chủ bài xem xét?")
                    )
                      void act(async () => {
                        await groupsRpc(token, "report", {
                          id: lesson.id,
                          reason,
                        });
                        await refresh();
                        return "Đã báo cáo và ẩn bài.";
                      });
                  }}
                >
                  <label>
                    Lý do báo cáo
                    <input required maxLength={500} name="reason" />
                  </label>
                  <button className="outline">Báo cáo và ẩn bài</button>
                </form>
              </>
            )}
          </>
        )}
      </fieldset>
      <p role="status">{busy ? "Đang xử lý…" : message}</p>
    </section>
  );
}
