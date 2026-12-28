import {
  Children,
  Fragment,
  useState,
  useMemo,
  useSyncExternalStore,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { Modal } from "./forms";
import {
  chosen,
  original,
  move,
  prefKey,
  readBook,
  sorted,
  storeBook,
  watchBook,
  type Book,
  type Design,
} from "./layout";
import "./layout.css";
export function useOwnerScope(desktop: boolean, account?: string) {
  const [vault, setVault] = useState("");
  useEffect(() => {
    if (!desktop) return;
    let open = true;
    void import("@tauri-apps/api/core")
      .then((m) => m.invoke<string>("vault_path"))
      .then(async (path) => {
        const digest = await crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(path),
        );
        if (open)
          setVault(
            "vault-" +
              Array.from(new Uint8Array(digest), (n) =>
                n.toString(16).padStart(2, "0"),
              ).join(""),
          );
      })
      .catch(() => {});
    return () => {
      open = false;
    };
  }, [desktop]);
  return desktop ? vault : account ? "account-" + account : "browser-local";
}
function layoutSource(key: string) {
  return {
    read() {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    subscribe(notify: () => void) {
      let storage: Storage;
      try {
        storage = localStorage;
      } catch {
        return () => {};
      }
      const stop = watchBook(storage, key, notify);
      const update = (event: StorageEvent) => {
        if (
          event.storageArea === storage &&
          (event.key === null || event.key === key)
        )
          notify();
      };
      window.addEventListener("storage", update);
      return () => {
        stop();
        window.removeEventListener("storage", update);
      };
    },
  };
}
export function useDesign(owner: string, course?: string) {
  const key = prefKey(owner, course);
  const source = useMemo(() => layoutSource(key), [key]);
  const raw = useSyncExternalStore(source.subscribe, source.read, () => null);
  const b = useMemo(() => readBook(raw), [raw]);
  const [editor, edit] = useState("");
  const d = chosen(b);
  return {
    d,
    b,
    key,
    style:
      " palette-" +
      d.accent +
      " type-" +
      d.font +
      " profile-" +
      d.profile +
      (d.single ? " oneColumn" : ""),
    editing: owner && editor === key,
    open: () => edit(key),
    close: () => edit(""),
    save: (next: Book) => {
      if (!owner) return;
      storeBook(localStorage, key, next);
      edit("");
    },
  };
}
type Items = Record<string, string>;
export function Ordered({
  d,
  ids,
  children,
  menu = false,
}: {
  d: Design;
  ids: string[];
  children: ReactNode;
  menu?: boolean;
}) {
  const parts = Children.map(children, (x) => <Fragment>{x}</Fragment>) ?? [];
  return (
    <>
      {sorted(ids, menu ? d.menu : d.order)
        .filter((id) => !(menu ? d.omit : d.hidden).includes(id))
        .map((id) => (
          <Fragment key={id}>{parts[ids.indexOf(id)]}</Fragment>
        ))}
    </>
  );
}
function Arrange({
  items,
  order,
  hidden,
  onChange,
  pinned,
}: {
  items: Items;
  order: string[];
  hidden: string[];
  onChange: (ids: string[], hide: string[]) => void;
  pinned: string[];
}) {
  const ids = sorted(Object.keys(items), order);
  const drag = useRef("");
  return (
    <ol className="arrange">
      {ids.map((id, i) => (
        <li
          key={id}
          draggable
          onDragStart={(e) => {
            drag.current = id;
            e.dataTransfer.setData("text/plain", id);
          }}
          onDragEnd={() => (drag.current = "")}
          onDragOver={(e) => {
            if (drag.current) e.preventDefault();
          }}
          onDrop={(e) => {
            e.preventDefault();
            if (drag.current) onChange(move(ids, drag.current, id), hidden);
            drag.current = "";
          }}
        >
          <span aria-hidden="true">⠿</span>
          <label>
            <input
              type="checkbox"
              disabled={pinned.includes(id)}
              checked={!hidden.includes(id)}
              onChange={() =>
                onChange(
                  ids,
                  hidden.includes(id)
                    ? hidden.filter((x) => x !== id)
                    : [...hidden, id],
                )
              }
            />
            {items[id]}
          </label>
          {[-1, 1].map((dir) => (
            <button
              key={dir}
              type="button"
              aria-label={(dir === 1 ? "Đưa xuống " : "Đưa lên ") + items[id]}
              disabled={!ids[i + dir]}
              onClick={() => onChange(move(ids, id, ids[i + dir]), hidden)}
            >
              {dir === 1 ? "↓" : "↑"}
            </button>
          ))}
        </li>
      ))}
    </ol>
  );
}
export function LayoutEditor({
  ui,
  widgets,
  menu,
  course,
}: {
  ui: ReturnType<typeof useDesign>;
  widgets: Items;
  menu: Items;
  course?: string;
}) {
  const [b, set] = useState(ui.b),
    [name, rename] = useState(""),
    [err, alert] = useState("");
  const d = chosen(b);
  function patch(ch: Partial<Design>) {
    set({
      ...b,
      layouts: b.layouts.map((x) =>
        x.name === b.current ? { ...x, design: { ...d, ...ch } } : x,
      ),
    });
  }
  function add() {
    const n = name.trim();
    if (!n || b.layouts.some((x) => x.name === n))
      return alert("Đặt tên mới, khác các bố cục đã lưu.");
    set({ current: n, layouts: [...b.layouts, { name: n, design: d }] });
    rename("");
    alert("");
  }
  return (
    <Modal
      title={course ? "Bố cục · " + course : "Cá nhân hóa"}
      close={ui.close}
      submit={() => {
        try {
          ui.save(b);
        } catch {
          alert("Không thể lưu bố cục. Kiểm tra dung lượng trên máy.");
        }
      }}
    >
      <label>
        Bố cục đang dùng
        <select
          value={b.current}
          onChange={(e) => set({ ...b, current: e.target.value })}
        >
          {b.layouts.map((l) => (
            <option key={l.name}>{l.name}</option>
          ))}
        </select>
      </label>
      <div className="layoutClone">
        <input
          value={name}
          maxLength={50}
          placeholder="Tên bố cục mới"
          aria-label="Tên bố cục mới"
          onChange={(e) => rename(e.target.value)}
        />
        <button
          type="button"
          className="outline"
          disabled={b.layouts.length >= 12}
          onClick={add}
        >
          Tạo bản sao
        </button>
      </div>
      <div className="layoutFields">
        <label>
          Màu chủ đạo
          <select
            value={d.accent}
            onChange={(e) =>
              patch({ accent: e.target.value as Design["accent"] })
            }
          >
            <option value="blue">Xanh lam</option>
            <option value="jade">Ngọc bích</option>
            <option value="violet">Tím</option>
            <option value="clay">Đất nung</option>
          </select>
        </label>
        <label>
          Phông chữ
          <select
            value={d.font}
            onChange={(e) => patch({ font: e.target.value as Design["font"] })}
          >
            <option value="default">Mặc định</option>
            <option value="serif">Georgia</option>
            <option value="system">Hệ thống</option>
          </select>
        </label>
        <label>
          Bảng tổng quan
          <select
            value={d.single ? "1" : "2"}
            onChange={(e) => patch({ single: e.target.value === "1" })}
          >
            <option value="2">Hai cột</option>
            <option value="1">Một cột</option>
          </select>
        </label>
        {!course && (
          <label>
            Hồ sơ
            <select
              value={d.profile}
              onChange={(e) =>
                patch({ profile: e.target.value as Design["profile"] })
              }
            >
              <option value="classic">Tiêu chuẩn</option>
              <option value="center">Căn giữa</option>
              <option value="private">Ẩn email</option>
            </select>
          </label>
        )}
      </div>
      <p className="sub">Kéo để sắp xếp hoặc dùng mũi tên. Bỏ chọn để ẩn.</p>
      <strong>Tiện ích tổng quan</strong>
      <Arrange
        items={widgets}
        order={d.order}
        hidden={d.hidden}
        pinned={[course ? "lead" : "continue"]}
        onChange={(order, hidden) => patch({ order, hidden })}
      />
      <details>
        <summary>Thanh bên</summary>
        <Arrange
          items={menu}
          order={d.menu}
          hidden={d.omit}
          pinned={["home", "backup", "course"]}
          onChange={(menu, omit) => patch({ menu, omit })}
        />
      </details>
      <div className="tools">
        <button type="button" onClick={() => patch(original)}>
          Khôi phục mặc định
        </button>
        {b.layouts.length > 1 && (
          <button
            type="button"
            onClick={() => {
              const layouts = b.layouts.filter((x) => x.name !== b.current);
              set({ current: layouts[0].name, layouts });
            }}
          >
            Xóa bố cục này
          </button>
        )}
      </div>
      {err && <p role="alert">{err}</p>}
    </Modal>
  );
}
