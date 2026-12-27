import { useExtensions, ExtensionManager, ExtensionView } from "./extensions";
import { examples, renderers } from "./extensions/examples";
import { usePeriodic } from "./hybrid/periodic";
import { LayoutEditor, Ordered, useDesign, useOwnerScope } from "./Personalize";
import { Health } from "./Health";
import {
  CourseDashboard,
  CourseMenu,
  courseLabel,
  destinations,
  type CoursePage,
} from "./CourseWorkspace";
import {
  scopedLibrary,
  mergeScopedLibrary,
  type CourseHit,
} from "./courseScope";
const CourseProfilePanel = lazy(() =>
  import("./CourseProfilePanel").then((m) => ({
    default: m.CourseProfilePanel,
  })),
);
const DiagnosticPanel = lazy(() =>
  import("./DiagnosticPanel").then((m) => ({ default: m.DiagnosticPanel })),
);

import { dueCount } from "./practice";
import { expire } from "./mock";
import { Shelf } from "./Shelf";
import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import Markdown from "react-markdown";
import {
  activeNotes,
  courseFor,
  grade,
  moveLesson,
  mistakes,
  reorder,
  uid,
  updateLesson,
  type Card,
  type Course,
  type Lesson,
  type Library,
} from "./study";
import { useLibrary, download } from "./useLibrary";
import { withSamples } from "./samples";
import { Backup, Modal, CourseForm, CardForm } from "./forms";
import art from "./tables.svg";
import "./styles.css";
import "./phase3.css";
import "./workspace.css";
import { weaknesses } from "./paper";
const SubjectLab = lazy(() => import("./SubjectLab"));
const Studio = lazy(() => import("./Studio"));
const SmartImport = lazy(() => import("./SmartImport"));
const QuickFind = lazy(() =>
  import("./QuickFind").then((m) => ({ default: m.QuickFind })),
);
const KnowledgePanel = lazy(() =>
  import("./KnowledgePanel").then((m) => ({ default: m.KnowledgePanel })),
);
const desktop = import.meta.env.MODE === "desktop";
const AgentPanel = desktop ? lazy(() => import("./AgentPanel")) : null;
const VaultPanel = desktop ? lazy(() => import("./VaultPanel")) : null;
const HybridPanel = lazy(() => import("./hybrid/HybridPanel"));
const CloudPanel = desktop
  ? null
  : lazy(() => import("./CloudPanel").then((m) => ({ default: m.CloudPanel })));
const Exams = lazy(() => import("./Exams").then((m) => ({ default: m.Exams })));
const Reports = lazy(() =>
  import("./ReportPanel").then((m) => ({ default: m.Reports })),
);
const Practice = lazy(() =>
  import("./PracticePanel").then((m) => ({ default: m.Practice })),
);
const paths = {
  home: "M3 10L12 3 21 10V21H15V14H9V21H3Z",
  book: "M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21",
  redo: "M3 5V11H9 M3 11A9 9 0 1 1 5 18",
  right: "M4 12H20M14 6L20 12 14 18",
  back: "M20 12H4M10 6L4 12 10 18",
  moon: "M20 15A9 9 0 0 1 9 3A9 9 0 1 0 20 15Z",
  sun: "M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5",
  db: "M3 6A9 3 0 1 0 21 6A9 3 0 1 0 3 6V18C3 22 21 22 21 18V6M3 12C3 16 21 16 21 12",
  cpu: "M5 5H19V19H5ZM9 9H15V15H9ZM9 2V5M15 2V5M9 19V22M15 19V22M2 9H5M2 15H5M19 9H22M19 15H22",
  check: "M4 12L9 17 20 6",
  chev: "M9 6L15 12 9 18",
  groups:
    "M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21a8 7 0 0 1 16 0M18 5a4 4 0 0 1 0 7M19 15q4 1 4 6",
  account: "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0",
  layers: "M2 7L12 2 22 7 12 12ZM2 12L12 17 22 12M2 17L12 22 22 17",
  eye: "M2 12Q12 -3 22 12Q12 27 2 12ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12",
  more: "M4 6H20M4 12H20M4 18H20",
};
function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg aria-hidden="true" className="ic" viewBox="0 0 24 24">
      <path d={paths[name]} />
    </svg>
  );
}

function Prose({ body }: { body: string }) {
  return (
    <div className="prose">
      <Markdown skipHtml disallowedElements={["img", "a"]} unwrapDisallowed>
        {body}
      </Markdown>
    </div>
  );
}
function Reader({
  note,
  savePosition,
  children,
}: {
  note: Lesson;
  savePosition: (y: number) => void;
  children: ReactNode;
}) {
  const onPosition = useRef(savePosition);
  onPosition.current = savePosition;
  useLayoutEffect(() => {
    window.scrollTo(0, note.position);
    const scroll = () =>
      onPosition.current(Math.round(Math.max(window.scrollY, 0)));
    window.addEventListener("scroll", scroll);
    return () => window.removeEventListener("scroll", scroll);
  }, [note.id]);
  return <>{children}</>;
}
type Page =
  | "import"
  | CoursePage
  | "knowledge"
  | "shelf"
  | "exams"
  | "home"
  | "course"
  | "edit"
  | "read"
  | "practice"
  | "reports"
  | "wrong"
  | "quiz"
  | "backup"
  | "groups"
  | "account"
  | "archives";
import type { PrivateSession } from "./PrivateGate";
function App({ session }: { session?: PrivateSession }) {
  const {
    data,
    error,
    change: changeAll,
    saving,
    flush,
    transact: transactAll,
    importing,
  } = useLibrary();
  const returning =
    !desktop &&
    (session?.client.isRecovery() ||
      /[?&](code|error)=/.test(location.search) ||
      location.hash.startsWith("#error="));
  const [avatar, setAvatar] = useState<{ url: string; letter: string }>({
    url: "",
    letter: "",
  });
  const [accountOpened, openAccount] = useState(() => {
    if (desktop) return false;
    if (session) return true;
    try {
      return (
        returning ||
        !!sessionStorage.getItem(
          "uit-auth-" + new URL(import.meta.env.VITE_SUPABASE_URL).hostname,
        )
      );
    } catch {
      return returning;
    }
  });
  const [topic, setTopic] = useState<string>();
  const [agentBadge, setAgentBadge] = useState("");
  const [page, setPage] = useState<Page>(returning ? "account" : "home");
  const [source, setSource] = useState<{
    id: string;
    page?: number;
    seconds?: number;
    position?: number;
  }>({
    id: "",
  });
  const [courseId, selectCourse] = useState("");
  const ownerScope = useOwnerScope(desktop, session?.account.id);
  const layout = useDesign(ownerScope, courseId || undefined);
  const [questionId, selectQuestion] = useState("");
  const [anchor, jump] = useState("");
  const [noteId, selectNote] = useState("");
  const [cardId, selectCard] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const proseRef = useRef<HTMLDivElement>(null);
  const [modal, setModal] = useState<
    | "course"
    | "rename"
    | "chapter"
    | "chapterName"
    | "card"
    | "move"
    | "lesson"
    | null
  >(null);
  const [chapterId, selectChapter] = useState("");
  const [revealed, reveal] = useState(false);
  const [night, setNight] = useState(() => {
    try {
      return localStorage.getItem("uit-theme") === "night";
    } catch {
      return false;
    }
  });
  useEffect(() => {
    if (!ownerScope) return;
    try {
      setNight(
        (localStorage.getItem("uit-theme:" + ownerScope) ??
          localStorage.getItem("uit-theme")) === "night",
      );
    } catch {}
  }, [ownerScope]);
  const [font, setFont] = useState(17);
  const [notice, setNotice] = useState("");
  const main = useRef<HTMLElement>(null);
  const [sequence, bump] = useState(0);
  const linked = useRef(false);
  useEffect(() => {
    if (!data || returning || linked.current) return;
    linked.current = true;
    function follow() {
      const params = new URLSearchParams(location.hash.slice(1));
      const c = data!.courses.find(
        (c) => c.id === params.get("course") && !c.archived,
      );
      if (!c) return;
      const local = scopedLibrary(data!, c);
      const lesson = local.notes.find((n) => n.id === params.get("lesson"));
      const route =
        destinations(c).find(([id]) => id === params.get("view"))?.[0] ??
        "course";
      selectCourse(c.id);
      if (lesson) {
        selectNote(lesson.id);
        selectChapter(lesson.chapter);
      }
      setPage(lesson ? "read" : route);
      setSource({
        id: local.docs.find((d) => d.id === params.get("doc"))?.id ?? "",
      });
      selectQuestion(
        local.questions.find((q) => q.id === params.get("question"))?.id ?? "",
      );
    }
    follow();
  }, [data, returning]);
  useEffect(() => {
    if (!data || !linked.current || returning) return;
    const course = data.courses.find((c) => c.id === courseId && !c.archived);
    if (!course) {
      if (location.hash.startsWith("#course="))
        history.replaceState(null, "", location.pathname + location.search);
      return;
    }
    const params = new URLSearchParams({
      course: courseId,
      view: page === "edit" ? "read" : page,
    });
    if (["read", "edit", "quiz"].includes(page) && noteId)
      params.set("lesson", noteId);
    if (page === "shelf" && source.id) params.set("doc", source.id);
    if (page === "exams" && questionId) params.set("question", questionId);
    const hash = "#" + params.toString();
    if (location.hash !== hash) history.replaceState(null, "", hash);
  }, [courseId, page, noteId, source.id, questionId, data, returning]);
  useEffect(() => {
    if (page === "lessons" && anchor)
      document
        .getElementById("chapter-" + anchor)
        ?.scrollIntoView({ block: "center" });
  }, [page, anchor, sequence]);
  useLayoutEffect(() => {
    main.current?.focus({ preventScroll: true });
    if (page !== "read") window.scrollTo(0, 0);
  }, [sequence, page]);

  const live = data?.runs.find((r) => r.submittedAt === null);
  useEffect(() => {
    if (!data || !live || live.paused || importing) return;
    const check = () => {
      const finished = expire(live);
      if (finished !== live)
        changeAll({
          ...data,
          runs: data.runs.map((r) => (r.id === live.id ? finished : r)),
        });
    };
    const timer = window.setTimeout(
      check,
      Math.max(0, live.deadline - Date.now()),
    );
    document.addEventListener("visibilitychange", check);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [live, data, importing]);
  const [panel, showPanel] = useState("");
  const pane = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (panel && pane.current) pane.current.showModal();
  }, [panel]);
  useEffect(() => showPanel(""), [ownerScope, courseId]);
  const allowed =
    data?.courses.filter(
      (c) => !c.archived && (!courseId || courseId === c.id),
    ) ?? [];
  const extensions = useExtensions({
    scope: ownerScope || "",
    examples,
    renderers,
    courses: allowed.map(({ id, code, name }) => ({ id, code, name })),
    documents: data?.docs
      .filter((d) => allowed.some((c) => c.id === d.course))
      .map(({ id, title, course, type }) => ({
        id,
        name: title,
        course,
        type,
      })),
    openDocument: (id) => {
      showPanel("");
      openSource(id);
    },
  });
  const periodic = usePeriodic(
    ownerScope,
    data,
    saving || !!error || !!live || !!importing,
  );
  if (!data)
    return (
      <div role="status" className="hub">
        {error || "Đang mở sổ…"}
        {error && VaultPanel && (
          <Suspense fallback={null}>
            <VaultPanel />
          </Suspense>
        )}
      </div>
    );
  const library = data;
  const course = library.courses.find((c) => c.id === courseId);
  const scope = course && !course.archived ? course : undefined;
  const lib = scope ? scopedLibrary(library, scope) : library;
  const allActive = library.courses.filter((c) => !c.archived);
  function change(next: Library, delay = 0) {
    try {
      changeAll(scope ? mergeScopedLibrary(library, scope, next) : next, delay);
    } catch (e) {
      setNotice(
        e instanceof Error
          ? e.message
          : "Không lưu được thay đổi trong môn này.",
      );
    }
  }
  const transact: typeof transactAll = (next, files) =>
    transactAll(scope ? mergeScopedLibrary(library, scope, next) : next, files);
  function openSource(
    id: string,
    page?: number,
    seconds?: number,
    position?: number,
  ) {
    setSource({ id, page, seconds, position });
    go("shelf");
  }
  const active = lib.courses.filter((c) => !c.archived);
  const archived = lib.courses.filter((c) => c.archived);
  const note = lib.notes.find((n) => n.id === noteId);
  const card = note?.cards.find((q) => q.id === cardId);
  const nextCard =
    note && card ? note.cards[note.cards.indexOf(card) + 1] : undefined;
  const chapter = course?.chapters.find((h) => h.id === chapterId);
  const notes = activeNotes(lib);
  const latest = notes.find((n) => n.id === lib.current) ?? notes[0];
  const wrong = mistakes(lib);
  const paperErrors = active.flatMap((c) =>
    c.studio ? weaknesses(c.studio).map((q) => ({ q, c })) : [],
  );
  const latestCourse = latest && courseFor(lib, latest);
  function go(dest: Page, message = "") {
    if (dest !== "lab") setTopic(undefined);
    if (["home", "archives", "backup", "account", "groups"].includes(dest))
      selectCourse("");
    selectQuestion("");
    jump("");
    if (["account", "backup", "groups"].includes(dest)) openAccount(true);
    setPage(dest);
    bump((v) => v + 1);
    setModal(null);
    setNotice(message);
    reveal(false);
  }
  function openCourse(c: Course) {
    setSource({ id: "" });
    selectCourse(c.id);
    go("course");
  }
  function navigate(target: CoursePage) {
    if (target === "shelf") return openSource("");
    go(target);
  }
  function openHit(c: Course, hit: CourseHit) {
    selectCourse(c.id);
    if (hit.kind === "note") {
      const n = lib.notes.find((n) => n.id === hit.id);
      if (n) openLesson(n);
    } else if (hit.kind === "doc") openSource(hit.id);
    else if (hit.kind === "chapter") {
      go("lessons");
      jump(hit.id);
    } else {
      go("exams");
      selectQuestion(hit.id);
    }
  }
  function openLesson(
    n: Lesson,
    dest: "edit" | "read" | "quiz" = "read",
    q?: Card,
  ) {
    selectCourse(courseFor(lib, n).id);
    selectNote(n.id);
    selectChapter(n.chapter);
    selectCard(q?.id ?? "");
    if (library.current !== n.id || courseFor(library, n).lastLesson !== n.id)
      changeAll({
        ...library,
        current: n.id,
        courses: library.courses.map((c) =>
          c.id === courseFor(library, n).id ? { ...c, lastLesson: n.id } : c,
        ),
      });
    go(dest);
  }
  function updateCourse(c: Course) {
    change({
      ...lib,
      courses: lib.courses.map((x) => (x.id === c.id ? c : x)),
    });
  }
  function startNew() {
    if (!active.length) {
      setModal("course");
      return;
    }
    selectChapter(
      (scope ?? latestCourse)?.chapters[0].id ?? active[0].chapters[0].id,
    );
    setModal("lesson");
  }
  function ask(n: Lesson, q: Card) {
    openLesson(n, "quiz", q);
  }
  function score(remembered: boolean) {
    if (!revealed || !note || !card) return;
    change(grade(lib, note.id, card.id, remembered));
    go(
      "wrong",
      remembered
        ? "Đã nhớ · Câu này không còn trong sổ sai."
        : "Đã ghi nhận lượt quên. Hãy thử lại khi sẵn sàng.",
    );
  }
  const saveText = error
    ? "Chưa lưu"
    : saving
      ? "Đang lưu…"
      : "Đã lưu trên máy";
  const brand = (
    <button className="brand" onClick={() => go("home")}>
      <img src="/book.svg" alt="" width="30" height="30" />
      <span>
        UIT<b>StudyHub</b>
      </span>
    </button>
  );
  const mainMenu = {
    home: "Hôm nay",
    notes: "Sổ tay",
    review: "Ôn tập",
    shelf: "Thư viện",
    exams: "Đề thi",
    backup: "Dữ liệu",
  };
  const widgetNames: Record<string, string> = scope
    ? {
        lead: "Học tiếp",
        progress: "Tiến độ",
        priority: "Ưu tiên ôn tập",
        schedule: "Lịch thi",
        docs: "Tài liệu gần đây",
        lookup: "Tra cứu",
      }
    : { continue: "Học tiếp", review: "Sổ sai" };
  const nav = (
    <Ordered d={layout.d} ids={Object.keys(mainMenu)} menu>
      <button
        className={page === "home" ? "on" : ""}
        onClick={() => go("home")}
      >
        <Icon name="home" />
        Hôm nay
      </button>
      <button
        className={
          ["read", "edit", "course", "archives"].includes(page) ? "on" : ""
        }
        onClick={() =>
          latest
            ? openCourse(courseFor(lib, latest))
            : active.length
              ? openCourse(active[0])
              : go("home")
        }
      >
        <Icon name="book" />
        Sổ tay
      </button>
      <button
        className={
          ["practice", "reports", "wrong", "quiz"].includes(page) ? "on" : ""
        }
        onClick={() => go("practice")}
      >
        <Icon name="redo" />
        Ôn tập
      </button>
      <button
        className={page === "shelf" ? "on" : ""}
        onClick={() => openSource("")}
      >
        <Icon name="layers" />
        Thư viện
      </button>
      <button
        className={page === "exams" ? "on" : ""}
        onClick={() => go("exams")}
      >
        <Icon name="check" />
        Đề thi
      </button>
      <button
        className={page === "backup" ? "on" : ""}
        onClick={() => go("backup")}
      >
        <Icon name="db" />
        Dữ liệu
      </button>
    </Ordered>
  );
  const back = (text: string, fn: () => void) => (
    <button onClick={fn}>
      <Icon name="back" />
      {text}
    </button>
  );
  const chapterSelect = (
    <label>
      Môn học và chương
      <select value={chapterId} onChange={(e) => selectChapter(e.target.value)}>
        {active.map((c) => (
          <optgroup key={c.id} label={c.code + " · " + c.name + " · " + c.term}>
            {c.chapters.map((h) => (
              <option key={h.id} value={h.id}>
                {c.code || c.name} · {c.term} / {h.name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
  const courseList = (rows: Course[]) => (
    <div className="tile list">
      {rows.map((c, i) => {
        const count = lib.notes.filter((n) =>
          c.chapters.some((h) => h.id === n.chapter),
        ).length;
        return (
          <button className="subject" key={c.id} onClick={() => openCourse(c)}>
            <span className={"badge " + (i % 2 ? "jade" : "")}>
              <Icon name={i % 2 ? "cpu" : "db"} />
            </span>
            <span>
              <strong>{c.name}</strong>
              <small>
                {courseLabel(c)} · {count} bài
              </small>
            </span>
            <span className="push">
              <Icon name="chev" />
            </span>
          </button>
        );
      })}
    </div>
  );
  const newCourse = (
    <button className="outline" onClick={() => setModal("course")}>
      ＋ Thêm môn
    </button>
  );
  return (
    <div
      className={"hub " + layout.style + (night ? " night" : "")}
      inert={importing}
      aria-busy={importing}
    >
      <a href="#workspace" className="skip">
        Bỏ qua điều hướng
      </a>
      <aside>
        {brand}
        {scope ? (
          <CourseMenu
            design={layout.d}
            course={scope}
            all={allActive}
            page={page}
            go={navigate}
            switchTo={openCourse}
            exit={() => go("home")}
          />
        ) : (
          <>
            <nav aria-label="Chính">
              {nav}
              {ownerScope &&
                extensions.sidebar.map((m) => (
                  <button key={m.id} onClick={() => showPanel(m.id)}>
                    {m.name}
                  </button>
                ))}
              {!desktop && (
                <button
                  className={page === "groups" ? "on" : ""}
                  onClick={() => go("groups")}
                >
                  <Icon name="groups" />
                  Nhóm học tập
                </button>
              )}
              <button
                className={page === "knowledge" ? "on" : ""}
                onClick={() => go("knowledge")}
              >
                <Icon name="book" />
                Tra cứu
              </button>
            </nav>
            <nav aria-label="Môn học">
              <div className="cap">Môn học</div>
              {active.map((c) => (
                <button key={c.id} onClick={() => openCourse(c)}>
                  <span className="pin" />
                  {courseLabel(c)}
                </button>
              ))}
            </nav>
          </>
        )}
        <div className="menuBottom">
          <small role="status">{saveText}</small>
        </div>
      </aside>
      <div style={{ minWidth: 0 }}>
        <header className="row between">
          <div className="phone">{brand}</div>
          <div className="desk sub">
            {scope ? courseLabel(scope) : "Sổ tay cá nhân"}　/{"　"}
            {page === "import"
              ? "Nhập học liệu"
              : page === "groups"
                ? "Nhóm học tập"
                : page === "account"
                  ? "Tài khoản"
                  : page === "knowledge"
                    ? "Tra cứu"
                    : page === "practice"
                      ? "Ôn tập"
                      : page === "reports"
                        ? "Báo cáo"
                        : page === "shelf"
                          ? "Thư viện"
                          : page === "exams"
                            ? "Ngân hàng đề"
                            : page === "home"
                              ? "Hôm nay"
                              : page === "wrong"
                                ? "Sổ sai"
                                : page === "backup"
                                  ? "Dữ liệu"
                                  : page === "archives"
                                    ? "Lưu trữ"
                                    : scope
                                      ? (destinations(scope).find(
                                          ([id]) => id === page,
                                        )?.[1] ?? "Bài học")
                                      : course?.code || "Bài học"}
          </div>
          <div className="row">
            <Suspense fallback={null}>
              <QuickFind data={lib} choose={openHit} />
            </Suspense>
            <button
              aria-label={night ? "Giao diện sáng" : "Giao diện tối"}
              onClick={() => {
                setNight(!night);
                try {
                  if (ownerScope)
                    localStorage.setItem(
                      "uit-theme:" + ownerScope,
                      night ? "day" : "night",
                    );
                } catch {}
              }}
            >
              <Icon name={night ? "sun" : "moon"} />
            </button>
            {desktop ? (
              agentBadge ? (
                <button
                  className="outline"
                  onClick={() => go("backup")}
                  title="Quản lý phiên Agent"
                >
                  {agentBadge}
                </button>
              ) : (
                <small className="sub">Trên máy</small>
              )
            ) : (
              <button
                aria-label="Tài khoản"
                title="Tài khoản"
                aria-current={page === "account" ? "page" : undefined}
                onClick={() => go("account")}
              >
                {avatar.url ? (
                  <img
                    src={avatar.url}
                    alt=""
                    referrerPolicy="no-referrer"
                    width="30"
                    height="30"
                    style={{ borderRadius: "50%" }}
                    onError={() =>
                      setAvatar((v) =>
                        v.url === avatar.url ? { ...v, url: "" } : v,
                      )
                    }
                  />
                ) : avatar.letter ? (
                  <span aria-hidden="true" className="avatarInitial">
                    {avatar.letter}
                  </span>
                ) : (
                  <Icon name="account" />
                )}
              </button>
            )}
          </div>
        </header>
        {ownerScope && panel && (
          <dialog
            className="ext-dialog"
            ref={pane}
            aria-label="Tiện ích"
            onCancel={() => showPanel("")}
          >
            <button className="outline" onClick={() => showPanel("")}>
              Đóng tiện ích
            </button>
            {panel === ":manager" ? (
              <ExtensionManager extensions={extensions} />
            ) : (
              <ExtensionView key={panel} extensions={extensions} id={panel} />
            )}
          </dialog>
        )}
        <main id="workspace" tabIndex={-1} ref={main}>
          {scope && (
            <CourseMenu
              design={layout.d}
              mobile
              course={scope}
              all={allActive}
              page={page}
              go={navigate}
              switchTo={openCourse}
              exit={() => go("home")}
            />
          )}
          {!desktop && (
            <div hidden={page !== "backup"}>
              <Health disabled={saving || importing || !!live || !!error} />
            </div>
          )}
          {live && page !== "exams" && (
            <button
              className="outline"
              onClick={() => {
                selectCourse(
                  library.exams.find((e) => e.id === live.exam)?.course ?? "",
                );
                go("exams");
              }}
            >
              {live.paused ? "Đang tạm dừng" : "Đang thi"} · Trở lại đề thi
            </button>
          )}
          {["practice", "wrong", "reports"].includes(page) && (
            <div className="tools studyTabs">
              {(
                [
                  ["practice", "Lịch ôn"],
                  ["wrong", "Sổ sai"],
                  ["reports", "Báo cáo"],
                ] as const
              ).map(([dest, label]) => (
                <button
                  key={dest}
                  className={page === dest ? "primary" : "outline"}
                  aria-current={page === dest ? "page" : undefined}
                  onClick={() => go(dest)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          <Suspense fallback={<p role="status">Đang mở…</p>}>
            {scope && page === "info" && (
              <CourseProfilePanel
                key={scope.id}
                course={scope}
                onChange={(profile) => updateCourse({ ...scope, profile })}
              />
            )}
            {scope && page === "lab" && (
              <SubjectLab
                key={scope.id}
                topic={topic}
                data={lib}
                course={scope}
                update={updateCourse}
                go={go}
                save={transact}
              />
            )}
            {scope && page === "diagnostic" && (
              <DiagnosticPanel
                onTopic={(s) => {
                  setTopic(s);
                  go("lab");
                }}
                key={scope.id}
                course={scope}
                data={lib}
                onChange={(diagnostic) =>
                  updateCourse({ ...scope, diagnostic })
                }
                onLesson={(id) => {
                  const n = lib.notes.find((n) => n.id === id);
                  if (n) openLesson(n);
                }}
              />
            )}
            {page === "knowledge" && (
              <KnowledgePanel
                data={lib}
                openSource={openSource}
                openLesson={openLesson}
              />
            )}
            {page === "practice" && (
              <Practice
                courseId={scope?.id}
                data={lib}
                change={change}
                openLesson={openLesson}
              />
            )}
            {page === "reports" && <Reports data={lib} />}
            {["course", "shelf", "exams"].includes(page) && !live && (
              <button className="outline" onClick={() => go("import")}>
                Nhập học liệu
              </button>
            )}
            {page === "import" && (
              <SmartImport
                data={library}
                course={scope?.id}
                save={transactAll}
                done={(id) => {
                  selectCourse(id);
                  go("lessons", "Đã lưu học liệu.");
                }}
              />
            )}
            {page === "shelf" && (
              <Shelf
                key={sequence}
                data={lib}
                saving={saving}
                transact={transact}
                change={change}
                source={source}
                read={openLesson}
                create={() => setModal("course")}
              />
            )}
            {scope && page === "studio" && (
              <Studio
                key={scope.id}
                data={lib}
                course={scope}
                update={updateCourse}
                read={(id) => {
                  const n = lib.notes.find((n) => n.id === id);
                  if (n) openLesson(n);
                }}
                open={openSource}
                upload={() => go("import")}
              />
            )}
            {scope && page === "exams" && (
              <button className="outline" onClick={() => go("studio")}>
                Kho đề và AI
              </button>
            )}
            {page === "exams" &&
              (scope && live && !lib.runs.some((r) => r.id === live.id) ? (
                <p role="status">
                  Hãy hoàn tất lượt thi đang mở ở môn khác trước khi thi môn
                  này.
                </p>
              ) : (
                <Exams
                  key={sequence}
                  focusQuestion={questionId}
                  data={lib}
                  change={change}
                  openSource={openSource}
                />
              ))}
          </Suspense>
          {error && (
            <div role="alert" className="case alert">
              <p>{error}</p>
              <button className="outline" onClick={() => download(lib)}>
                Tải bản nháp
              </button>
              <button onClick={() => void flush()}>Thử lưu lại</button>
            </div>
          )}
          {periodic.issue && (
            <p role="alert" className="case alert">
              {periodic.issue}
            </p>
          )}
          {notice && (
            <p role="status" className="highlight alert">
              {notice}
            </p>
          )}
          {ownerScope && ["home", "course", "backup"].includes(page) && (
            <button className="outline" onClick={() => showPanel(":manager")}>
              Tiện ích
            </button>
          )}
          {ownerScope && ["home", "course", "account"].includes(page) && (
            <div className="personalTools">
              <button onClick={layout.open} aria-label="Tùy chỉnh bố cục">
                <Icon name="layers" />{" "}
                {layout.b.current === "Mặc định" ? "Bố cục" : layout.b.current}
              </button>
            </div>
          )}
          {ownerScope &&
            ["home", "course"].includes(page) &&
            extensions.dashboard.map((m) => (
              <section className="panel" key={m.id}>
                <button className="outline" onClick={() => showPanel(m.id)}>
                  Mở {m.name}
                </button>
                <ExtensionView extensions={extensions} id={m.id} compact />
              </section>
            ))}
          {layout.editing && (
            <LayoutEditor
              key={layout.key}
              ui={layout}
              widgets={widgetNames}
              menu={
                scope
                  ? Object.fromEntries(
                      destinations(scope).map(([id, name]) => [id, name]),
                    )
                  : mainMenu
              }
              course={scope?.code || scope?.name}
            />
          )}
          {page === "home" && (
            <>
              <div className="pageTitle">
                <div>
                  <p className="cap">
                    {new Intl.DateTimeFormat("vi-VN", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                    }).format(new Date())}
                  </p>
                  <h1>Hôm nay</h1>
                </div>
                {active.length ? (
                  <button className="outline" onClick={startNew}>
                    ＋ Tạo bài
                  </button>
                ) : (
                  newCourse
                )}
              </div>
              <div className="tools studyTabs">
                <button className="outline" onClick={() => go("practice")}>
                  <Icon name="redo" />
                  Lịch ôn · {dueCount(lib)} mục
                </button>
                <button className="outline" onClick={() => go("knowledge")}>
                  Tra cứu theo nguồn
                </button>
                <button onClick={() => go("reports")}>
                  Báo cáo <Icon name="right" />
                </button>
              </div>
              <div className="grid">
                <Ordered d={layout.d} ids={["continue", "review"]}>
                  <section className="hero">
                    <img className="art" src={art} alt="" />
                    <span className="cap">
                      {latestCourse
                        ? latestCourse.code + " · " + latestCourse.term
                        : "Sổ tay cá nhân"}
                    </span>
                    <h2>
                      {latest?.title ??
                        (active.length ? "Bài học đầu tiên" : "Bắt đầu học kỳ")}
                    </h2>
                    <small>
                      {latestCourse?.name ??
                        (active.length
                          ? "Tạo bài và thêm câu tự kiểm tra."
                          : "Tạo môn học hoặc thử với IT004 và IT007.")}
                    </small>
                    <button
                      onClick={() => (latest ? openLesson(latest) : startNew())}
                    >
                      {latest
                        ? "Học tiếp"
                        : active.length
                          ? "Viết bài đầu tiên"
                          : "Tạo môn đầu tiên"}
                      <Icon name="right" />
                    </button>
                  </section>
                  <section className="tile stack review">
                    <span className="badge amber">
                      <Icon name="redo" /> Sổ sai
                    </span>
                    <div>
                      <h2>
                        {wrong.length + paperErrors.length
                          ? wrong.length + paperErrors.length + " câu cần ôn"
                          : "Sổ sai đang trống"}
                      </h2>
                      <small>
                        {wrong.length + paperErrors.length
                          ? "Thử lại các câu chưa nhớ."
                          : "Câu chưa nhớ sẽ xuất hiện ở đây."}
                      </small>
                    </div>
                    <button className="outline" onClick={() => go("wrong")}>
                      {wrong.length + paperErrors.length
                        ? "Ôn lại"
                        : "Xem sổ sai"}
                    </button>
                  </section>
                </Ordered>
              </div>
              <div className="pageTitle">
                <h2>Môn học của bạn</h2>
                {active.length > 0 && newCourse}
              </div>
              {active.length > 0 && courseList(active)}
              {!lib.courses.length && (
                <section className="tile gap stack">
                  <h3>Thử với hai môn mẫu</h3>
                  <p className="sub">
                    Cơ sở dữ liệu và Hệ điều hành · 6 bài, 10 câu tự kiểm tra.
                    {desktop
                      ? "Dữ liệu mẫu được lưu trên máy này."
                      : "Dữ liệu mẫu được lưu trên trình duyệt này."}
                  </p>
                  <div>
                    <button
                      className="outline"
                      onClick={() => change(withSamples(lib))}
                    >
                      Thêm bài mẫu <Icon name="right" />
                    </button>
                  </div>
                </section>
              )}
              {archived.length > 0 && (
                <button className="gap" onClick={() => go("archives")}>
                  Đã lưu trữ ({archived.length}) <Icon name="chev" />
                </button>
              )}
            </>
          )}
          {page === "archives" && (
            <>
              {back("Hôm nay", () => go("home"))}
              <h1>Môn đã lưu trữ</h1>
              {archived.length ? (
                courseList(archived)
              ) : (
                <p className="sub gap">Chưa có môn lưu trữ.</p>
              )}
            </>
          )}
          {page === "course" && scope && (
            <CourseDashboard
              design={layout.d}
              data={lib}
              course={scope}
              go={navigate}
              open={openLesson}
              source={openSource}
            />
          )}
          {(page === "lessons" || (page === "course" && course?.archived)) &&
            course && (
              <div className="stack">
                <div className="pageTitle">
                  {scope
                    ? back("Tổng quan", () => go("course"))
                    : back("Hôm nay", () => go("home"))}
                  <button
                    className="outline"
                    onClick={() => {
                      updateCourse({ ...course, archived: !course.archived });
                      go(
                        "home",
                        course.archived
                          ? "Đã khôi phục môn học."
                          : "Đã lưu trữ môn học. Bạn có thể khôi phục từ mục Đã lưu trữ.",
                      );
                    }}
                  >
                    {course.archived ? "Khôi phục môn" : "Lưu trữ môn"}
                  </button>
                </div>
                <div>
                  <span className="cap">
                    {course.code} · {course.term}
                  </span>
                  <h1>{course.name}</h1>
                </div>
                {course.archived ? (
                  <p>Khôi phục môn để mở các bài và lượt ôn đã lưu.</p>
                ) : (
                  <>
                    <div className="tools">
                      <button className="primary" onClick={startNew}>
                        ＋ Tạo bài
                      </button>
                      <button
                        className="outline"
                        onClick={() => setModal("chapter")}
                      >
                        Thêm chương
                      </button>
                      <button onClick={() => setModal("rename")}>
                        Sửa môn
                      </button>
                    </div>
                    {course.chapters.map((h, i) => {
                      const rows = lib.notes.filter((n) => n.chapter === h.id);
                      return (
                        <section
                          className="tile"
                          key={h.id}
                          id={"chapter-" + h.id}
                        >
                          <div className="pageTitle">
                            <h2>{h.name}</h2>
                            <div className="tools">
                              <button
                                aria-label={"Đổi tên " + h.name}
                                onClick={() => {
                                  selectChapter(h.id);
                                  setModal("chapterName");
                                }}
                              >
                                Sửa
                              </button>
                              {course.chapters.length > 1 && (
                                <Arrows
                                  index={i}
                                  count={course.chapters.length}
                                  label={h.name}
                                  move={(step) =>
                                    updateCourse({
                                      ...course,
                                      chapters: reorder(
                                        course.chapters,
                                        h.id,
                                        step,
                                      ),
                                    })
                                  }
                                />
                              )}
                            </div>
                          </div>
                          {rows.map((n, j) => (
                            <div key={n.id} className="lessonRow">
                              <button
                                className="lessonLink"
                                onClick={() => openLesson(n)}
                              >
                                <Icon name="book" />
                                <span>
                                  {n.title}
                                  <small>
                                    {n.cards.length} câu tự kiểm tra
                                  </small>
                                </span>
                              </button>
                              {rows.length > 1 && (
                                <Arrows
                                  index={j}
                                  count={rows.length}
                                  label={n.title}
                                  move={(step) =>
                                    change(moveLesson(lib, n, step))
                                  }
                                />
                              )}
                            </div>
                          ))}
                          <button
                            className="highlight"
                            onClick={() => {
                              selectChapter(h.id);
                              setModal("lesson");
                            }}
                          >
                            ＋ Thêm bài vào chương
                          </button>
                        </section>
                      );
                    })}
                  </>
                )}
              </div>
            )}

          {page === "read" && note && course && (
            <Reader
              key={note.id}
              note={note}
              savePosition={(position) => {
                if (position !== note.position)
                  change(updateLesson(lib, { ...note, position }), 180);
              }}
            >
              <div className="pageTitle">
                {back("Chương và bài", () => go("lessons"))}
                {lib.docs
                  .filter((d) => d.lesson === note.id && d.index)
                  .map((d) => {
                    const pos = d.index?.position ?? 0,
                      seg = d.index?.segments[pos],
                      page = seg?.page ?? seg?.slide ?? d.page,
                      seconds = seg?.seconds ?? d.start;
                    return (
                      <button
                        key={d.id}
                        className="outline"
                        onClick={() => openSource(d.id, page, seconds, pos)}
                      >
                        {d.index?.stale ? "Nguồn cũ cần xem lại · " : ""}Mở
                        nguồn ·{" "}
                        {d.type === "PDF"
                          ? "Trang " + page
                          : d.type === "PowerPoint"
                            ? "Slide " + page
                            : seconds
                              ? seconds + " giây"
                              : d.title}
                      </button>
                    );
                  })}
                <div className="tools">
                  <button
                    aria-label="Giảm cỡ chữ"
                    disabled={font <= 15}
                    onClick={() => setFont(font - 2)}
                  >
                    A−
                  </button>
                  <button
                    aria-label="Tăng cỡ chữ"
                    disabled={font >= 25}
                    onClick={() => setFont(font + 2)}
                  >
                    A+
                  </button>
                  <button className="outline" onClick={() => go("edit")}>
                    Sửa bài
                  </button>
                </div>
              </div>
              <article className="tile reader stack" style={{ fontSize: font }}>
                <span className="cap">
                  {course.name} / {chapter?.name}
                </span>
                <h1>{note.title}</h1>
                <div ref={proseRef}>
                  <Prose body={note.body || "Bài này chưa có ghi chú."} />
                </div>
                <div className="tools">
                  {notes
                    .filter(
                      (n) =>
                        courseFor(lib, n).id === course.id &&
                        n.id !== note.id &&
                        n.chapter === note.chapter,
                    )
                    .slice(0, 2)
                    .map((n) => (
                      <button key={n.id} onClick={() => openLesson(n)}>
                        Liên quan · {n.title}
                      </button>
                    ))}
                  {(() => {
                    const order = course.chapters.flatMap((h) =>
                      notes.filter((n) => n.chapter === h.id),
                    );
                    const next = order[order.indexOf(note) + 1];
                    return (
                      next && (
                        <button
                          className="outline"
                          onClick={() => openLesson(next)}
                        >
                          Bài tiếp · {next.title}
                        </button>
                      )
                    );
                  })()}
                  <button
                    className="outline"
                    aria-pressed={lib.readLessons.includes(note.id)}
                    onClick={() =>
                      change({
                        ...lib,
                        readLessons: lib.readLessons.includes(note.id)
                          ? lib.readLessons.filter((id) => id !== note.id)
                          : [...lib.readLessons, note.id],
                      })
                    }
                  >
                    {lib.readLessons.includes(note.id)
                      ? "✓ Đã đọc"
                      : "Đánh dấu đã đọc"}
                  </button>
                  <button
                    className="outline"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      const selection = window.getSelection();
                      const text =
                        selection &&
                        proseRef.current?.contains(selection.anchorNode) &&
                        proseRef.current.contains(selection.focusNode)
                          ? selection.toString().trim()
                          : "";
                      setExcerpt(text);
                      setModal("card");
                    }}
                  >
                    Tạo thẻ từ đoạn đã chọn
                  </button>
                </div>
                {lib.docs
                  .filter((d) => d.lesson === note.id)
                  .map((d) => (
                    <button
                      key={d.id}
                      className="outline"
                      onClick={() => openSource(d.id)}
                    >
                      <Icon name="layers" />
                      {d.title} · {d.url ? "Mở nguồn" : "Trang " + d.page}
                    </button>
                  ))}
                {note.cards.length > 0 && (
                  <button
                    className="primary"
                    onClick={() => ask(note, note.cards[0])}
                  >
                    Tự kiểm tra <Icon name="right" />
                  </button>
                )}
                <div className="pageTitle">
                  <h2>Câu tự hỏi</h2>
                  <button
                    className="outline"
                    onClick={() => {
                      setExcerpt("");
                      setModal("card");
                    }}
                  >
                    ＋ Thêm câu
                  </button>
                </div>
                {note.cards.length === 0 && (
                  <p className="sub">
                    Thêm câu hỏi và lời giải để tự ôn sau khi đọc.
                  </p>
                )}
                {note.cards.map((q) => (
                  <div className="lessonRow" key={q.id}>
                    <button className="lessonLink" onClick={() => ask(note, q)}>
                      <span>
                        {q.prompt}
                        <small>
                          {q.attempts.length} lượt{" "}
                          {q.attempts.length > 0 &&
                            (q.attempts.at(-1)?.remembered
                              ? "· Đã nhớ"
                              : "· Cần ôn")}
                        </small>
                      </span>
                      <Icon name="chev" />
                    </button>
                  </div>
                ))}
              </article>
            </Reader>
          )}
          {page === "edit" && note && course && (
            <div className="stack">
              <div className="pageTitle">
                {back("Đọc bài", () => go("read"))}
                <button
                  onClick={() => {
                    selectChapter(note.chapter);
                    setModal("move");
                  }}
                >
                  Chuyển chương
                </button>
              </div>
              <section className="tile stack">
                <span className="cap">
                  {course.code} · {course.term} / {chapter?.name}
                </span>
                <label>
                  Tên bài
                  <input
                    maxLength={180}
                    key={note.id}
                    defaultValue={note.title}
                    required
                    onBlur={(e) => {
                      if (!e.currentTarget.value.trim())
                        e.currentTarget.value = note.title;
                    }}
                    onChange={(e) =>
                      e.target.value.trim() &&
                      change(
                        updateLesson(lib, { ...note, title: e.target.value }),
                        450,
                      )
                    }
                  />
                </label>
                <div className="split">
                  <label>
                    Ghi chú Markdown
                    <textarea
                      rows={14}
                      value={note.body}
                      onChange={(e) =>
                        change(
                          updateLesson(lib, { ...note, body: e.target.value }),
                          450,
                        )
                      }
                      placeholder="## Ý chính"
                    />
                  </label>
                  <div className="preview">
                    <b>Xem trước</b>
                    <Prose body={note.body} />
                  </div>
                </div>
                <div className="tools">
                  <small role="status">
                    {!note.title.trim() ? "Nhập tên bài để lưu." : saveText}
                  </small>
                  <button className="outline" onClick={() => setModal("card")}>
                    ＋ Thêm câu ({note.cards.length})
                  </button>
                  <button
                    className="primary"
                    disabled={saving || !note.title.trim()}
                    onClick={() => {
                      void flush();
                      go("read");
                    }}
                  >
                    Đọc bài <Icon name="right" />
                  </button>
                </div>
              </section>
            </div>
          )}
          {page === "quiz" && note && card && (
            <div className="stack q">
              <div>{back("Bài học", () => go("read"))}</div>
              <section className="tile stack">
                <span className="cap">{course?.code} · Tự kiểm tra</span>
                <h1>{card.prompt}</h1>
                {!revealed ? (
                  <>
                    <p className="sub">
                      Thử trả lời trước khi đối chiếu với lời giải.
                    </p>
                    <button className="primary" onClick={() => reveal(true)}>
                      <Icon name="eye" />
                      Xem đáp án
                    </button>
                  </>
                ) : (
                  <>
                    <div className="call" aria-live="polite">
                      <Prose body={card.answer} />
                    </div>
                    <h3>Bạn nhớ đến đâu?</h3>
                    <div className="actions">
                      <button className="outline" onClick={() => score(false)}>
                        <Icon name="redo" />
                        Chưa nhớ
                      </button>
                      <button className="primary" onClick={() => score(true)}>
                        <Icon name="check" />
                        Đã nhớ
                      </button>
                    </div>
                  </>
                )}
                {card.attempts.length > 0 && (
                  <details>
                    <summary>Lịch sử · {card.attempts.length} lượt</summary>
                    {card.attempts
                      .slice()
                      .reverse()
                      .map((a, i) => (
                        <p key={i} className="sub">
                          {new Date(a.at).toLocaleString("vi-VN")} ·{" "}
                          {a.remembered ? "Đã nhớ" : "Chưa nhớ"}
                        </p>
                      ))}
                  </details>
                )}
              </section>
            </div>
          )}
          {page === "wrong" && (
            <div className="stack q">
              <div className="pageTitle">
                <h1>Sổ sai</h1>
                {notice && note && nextCard && (
                  <button
                    className="outline"
                    onClick={() => ask(note, nextCard)}
                  >
                    Câu tiếp theo <Icon name="right" />
                  </button>
                )}
              </div>
              {paperErrors.map(({ q, c }, i) => (
                <button
                  className="tile"
                  key={i}
                  onClick={() => {
                    selectCourse(c.id);
                    go("studio");
                  }}
                >
                  {c.code} · {q.topic} · {q.code} · Luyện lại
                </button>
              ))}
              {wrong.length === 0 && !paperErrors.length ? (
                <section className="tile stack center">
                  <span className="badge jade">
                    <Icon name="check" />
                    Không có câu cần ôn
                  </span>
                  <p>Câu bạn đánh dấu chưa nhớ sẽ xuất hiện ở đây.</p>
                  <button className="primary" onClick={() => go("home")}>
                    Về hôm nay
                  </button>
                </section>
              ) : (
                wrong.map(({ note: n, card: q }) => (
                  <section key={q.id} className="tile stack">
                    <span className="cap">
                      {courseFor(lib, n).code} · {courseFor(lib, n).term} /{" "}
                      {n.title}
                    </span>
                    <h2>{q.prompt}</h2>
                    <small>{q.attempts.length} lượt</small>
                    <div className="actions">
                      <button className="outline" onClick={() => openLesson(n)}>
                        Đọc bài
                      </button>
                      <button className="primary" onClick={() => ask(n, q)}>
                        Luyện lại
                      </button>
                    </div>
                  </section>
                ))
              )}
            </div>
          )}
          {CloudPanel && accountOpened && (
            <Suspense
              fallback={
                page === "account" ? (
                  <p role="status">Đang mở tài khoản…</p>
                ) : null
              }
            >
              <CloudPanel
                session={session}
                view={page}
                onAvatar={setAvatar}
                openAccount={() => go("account")}
                openGroups={() => go("groups")}
                onOffline={() => go("home")}
                data={library}
                replace={transactAll}
                disabled={saving || !!error || !!live}
              />
            </Suspense>
          )}
          {AgentPanel && (
            <Suspense fallback={null}>
              <AgentPanel
                visible={page === "backup"}
                onBadge={setAgentBadge}
                data={library}
                save={transactAll}
                disabled={saving || !!error || !!live}
              />
            </Suspense>
          )}
          {page === "backup" && ownerScope && !scope && (
            <Suspense fallback={<p role="status">Đang mở sao lưu…</p>}>
              <HybridPanel
                periodic={periodic}
                data={library}
                disabled={saving || !!error || !!live}
                replace={transactAll}
                session={session}
                scope={ownerScope}
              />
            </Suspense>
          )}
          {page === "backup" && VaultPanel && (
            <Suspense fallback={<p>Đang mở kho…</p>}>
              <VaultPanel
                disabled={saving || !!error || !!live}
                open={(id) => {
                  const lesson = library.notes.find((n) => n.id === id);
                  if (lesson) openLesson(lesson);
                }}
                restore={async (next, files) => {
                  await transactAll(next, files);
                  go("home");
                }}
              />
            </Suspense>
          )}
          {page === "backup" && (
            <Backup
              data={lib}
              disabled={saving || !!error}
              replace={async (next, files) => {
                await transact(next, files);
                go("home");
              }}
            />
          )}
        </main>
        {!scope && <nav className="phone dock">{nav}</nav>}
      </div>
      {(modal === "course" || modal === "rename") && (
        <CourseForm
          courses={library.courses}
          initial={modal === "rename" ? course : undefined}
          close={() => setModal(null)}
          save={(c) => {
            if (modal === "rename") updateCourse(c);
            else changeAll({ ...library, courses: [...library.courses, c] });
            openCourse(c);
          }}
        />
      )}
      {(modal === "chapter" || modal === "chapterName") && course && (
        <Modal
          title={modal === "chapter" ? "Thêm chương" : "Đổi tên chương"}
          close={() => setModal(null)}
          submit={(form) => {
            const name = String(form.get("name")).trim();
            updateCourse({
              ...course,
              chapters:
                modal === "chapter"
                  ? [...course.chapters, { id: uid(), name }]
                  : course.chapters.map((h) =>
                      h.id === chapterId ? { ...h, name } : h,
                    ),
            });
            setModal(null);
          }}
        >
          <label>
            Tên chương
            <input
              name="name"
              required
              maxLength={180}
              defaultValue={modal === "chapterName" ? chapter?.name : ""}
            />
          </label>
        </Modal>
      )}
      {(modal === "lesson" || modal === "move") && (
        <Modal
          title={modal === "move" ? "Chuyển chương" : "Tạo bài"}
          close={() => setModal(null)}
          submit={(form) => {
            const n: Lesson =
              modal === "move" && note
                ? { ...note, chapter: chapterId }
                : {
                    id: uid(),
                    title: String(form.get("title")).trim(),
                    body: "",
                    cards: [],
                    position: 0,
                    chapter: chapterId,
                  };
            const next = updateLesson(lib, n);
            if (
              next.docs.some(
                (d) => d.lesson === n.id && d.course !== courseFor(lib, n).id,
              )
            ) {
              if (
                !confirm(
                  "Chuyển sang môn khác sẽ gỡ liên kết với bài này. Nguồn vẫn nằm trong thư viện môn cũ. Tiếp tục?",
                )
              )
                return;
              next.docs = next.docs.map((d) =>
                d.lesson === n.id ? { ...d, lesson: "" } : d,
              );
            }
            change(next);
            openCourse(
              lib.courses.find((c) =>
                c.chapters.some((h) => h.id === chapterId),
              )!,
            );
            selectNote(n.id);
            go("edit");
          }}
        >
          {chapterSelect}
          {modal === "lesson" && (
            <label>
              Tên bài
              <input name="title" required maxLength={180} />
            </label>
          )}
        </Modal>
      )}
      {modal === "card" && note && (
        <CardForm
          excerpt={excerpt}
          close={() => setModal(null)}
          save={(q) => {
            change(updateLesson(lib, { ...note, cards: [...note.cards, q] }));
            setModal(null);
          }}
        />
      )}
    </div>
  );
}
function Arrows({
  index,
  count,
  label,
  move,
}: {
  index: number;
  count: number;
  label: string;
  move: (step: number) => void;
}) {
  return (
    <div className="arrows">
      {[-1, 1].map((step) => (
        <button
          key={step}
          disabled={index + step < 0 || index + step >= count}
          aria-label={(step === -1 ? "Đưa lên " : "Đưa xuống ") + label}
          onClick={() => move(step)}
        >
          {step === -1 ? "↑" : "↓"}
        </button>
      ))}
    </div>
  );
}
const root = createRoot(document.getElementById("root")!);
if (desktop) {
  root.render(<App />);
} else if (
  location.hostname === "uitstudyhub.onrender.com" ||
  import.meta.env.VITE_PRIVATE_MODE === "true"
) {
  void import("./PrivateGate").then(({ PrivateGate }) =>
    root.render(
      <PrivateGate>{(session) => <App session={session} />}</PrivateGate>,
    ),
  );
} else root.render(<App />);
