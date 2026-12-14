// src/views/admin/evaluatorCaptures/EvaluatorCaptures.jsx
// Admin: Subject folder -> Evaluator folder -> Booklet (PDF name) folder -> photos + screenshots
// Also: search a booklet name inside a subject to see who checked it.
import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import {
  Folder,
  User as UserIcon,
  ChevronRight,
  ChevronLeft,
  Camera,
  Monitor,
  X,
  RefreshCw,
  ImageOff,
  FileText,
  Search,
  CheckCircle2,
} from "lucide-react";

const api = () =>
  axios.create({
    baseURL: `${process.env.REACT_APP_API_URL}/api/captures`,
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  });

const EVENTS = {
  eval_start: { label: "Evaluation started", cls: "bg-green-100 text-green-700" },
  interval: { label: "5-minute check", cls: "bg-blue-100 text-blue-700" },
  submit: { label: "Submitted", cls: "bg-purple-100 text-purple-700" },
};

const card = "rounded-xl bg-white p-5 shadow dark:bg-navy-700 dark:text-white";
const fmt = (d) => (d ? new Date(d).toLocaleString() : "-");

// <img> cannot send the login token, so the image is fetched with it and shown from memory.
const AuthImage = ({ id, kind, className = "", onClick }) => {
  const [src, setSrc] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let url = null;
    let alive = true;
    api()
      .get(`/${id}/image/${kind}`, { responseType: "blob" })
      .then((res) => {
        if (!alive) return;
        url = URL.createObjectURL(res.data);
        setSrc(url);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, kind]);

  if (failed) {
    return (
      <div className={`flex items-center justify-center bg-gray-100 text-gray-400 ${className}`}>
        <ImageOff size={22} />
      </div>
    );
  }
  if (!src) return <div className={`animate-pulse bg-gray-200 dark:bg-navy-600 ${className}`} />;
  return (
    <img
      src={src}
      alt={kind}
      onClick={onClick}
      className={`cursor-zoom-in object-cover ${className}`}
    />
  );
};

const Thumb = ({ item, kind, onOpen }) => {
  const has = kind === "webcam" ? item.hasWebcam : item.hasScreen;
  const Icon = kind === "webcam" ? Camera : Monitor;
  return (
    <div className="flex-1">
      <p className="mb-1 flex items-center gap-1 text-xs text-gray-500 dark:text-gray-300">
        <Icon size={12} /> {kind === "webcam" ? "Evaluator" : "Screen"}
      </p>
      {has ? (
        <AuthImage
          id={item._id}
          kind={kind}
          className="h-36 w-full rounded-lg"
          onClick={() => onOpen({ id: item._id, kind })}
        />
      ) : (
        <div className="flex h-36 w-full items-center justify-center rounded-lg bg-gray-100 text-xs text-gray-400 dark:bg-navy-800">
          Not captured
        </div>
      )}
    </div>
  );
};

const EvaluatorCaptures = () => {
  const [subjects, setSubjects] = useState([]);
  const [subject, setSubject] = useState(null); // { subjectCode, subjectName }
  const [evaluators, setEvaluators] = useState([]);
  const [evaluator, setEvaluator] = useState(null); // { userId, name }
  const [booklets, setBooklets] = useState([]);
  const [booklet, setBooklet] = useState(null); // { answerPdfId, bookletName }
  const [search, setSearch] = useState("");
  const [searchRes, setSearchRes] = useState(null); // null = not searching
  const [captures, setCaptures] = useState([]);
  const [event, setEvent] = useState("");
  const [date, setDate] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [viewer, setViewer] = useState(null); // { id, kind }

  const run = useCallback(async (fn) => {
    setLoading(true);
    try {
      await fn();
    } catch (e) {
      toast.error(e?.response?.data?.message || "Could not load captures");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadSubjects = useCallback(
    () => run(async () => setSubjects((await api().get("/subjects")).data.data)),
    [run]
  );

  useEffect(() => {
    loadSubjects();
  }, [loadSubjects]);

  const openSubject = (s) =>
    run(async () => {
      const res = await api().get(`/subjects/${encodeURIComponent(s.subjectCode)}/evaluators`);
      setEvaluators(res.data.data);
      setSubject(s);
    });

  const loadBooklets = useCallback(
    () =>
      run(async () => {
        const res = await api().get(
          `/subjects/${encodeURIComponent(subject.subjectCode)}/evaluators/${evaluator.userId}/booklets`
        );
        setBooklets(res.data.data);
      }),
    [run, subject, evaluator]
  );

  useEffect(() => {
    if (subject && evaluator && !booklet) loadBooklets();
  }, [subject, evaluator, booklet, loadBooklets]);

  // "Who checked this booklet?" - search by booklet / PDF name inside the open subject
  useEffect(() => {
    if (!subject || evaluator) return undefined;
    const q = search.trim();
    if (!q) {
      setSearchRes(null);
      return undefined;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await api().get(
          `/subjects/${encodeURIComponent(subject.subjectCode)}/booklets`,
          { params: { q } }
        );
        setSearchRes(res.data.data);
      } catch (e) {
        toast.error(e?.response?.data?.message || "Search failed");
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [search, subject, evaluator]);

  const loadCaptures = useCallback(
    () =>
      run(async () => {
        const res = await api().get("/", {
          params: {
            subjectCode: subject.subjectCode,
            userId: evaluator.userId,
            answerPdfId: booklet.answerPdfId || "none",
            event: event || undefined,
            date: date || undefined,
            page,
            limit: 20,
          },
        });
        setCaptures(res.data.data);
        setPages(res.data.pages);
        setTotal(res.data.total);
      }),
    [run, subject, evaluator, booklet, event, date, page]
  );

  useEffect(() => {
    if (subject && evaluator && booklet) loadCaptures();
  }, [subject, evaluator, booklet, loadCaptures]);

  const goBack = () => {
    if (booklet) {
      setBooklet(null);
      setCaptures([]);
      setEvent("");
      setDate("");
      setPage(1);
    } else if (evaluator) {
      setEvaluator(null);
      setBooklets([]);
    } else {
      setSearch("");
      setSearchRes(null);
      setSubject(null);
      setEvaluators([]);
    }
  };

  return (
    <div className="mt-5 space-y-4">
      {/* Header / breadcrumb */}
      <div className={`${card} flex flex-wrap items-center justify-between gap-3`}>
        <div className="flex items-center gap-2 text-sm">
          {subject && (
            <button
              onClick={goBack}
              className="rounded p-1 hover:bg-gray-100 dark:hover:bg-navy-600"
              title="Back"
            >
              <ChevronLeft size={18} />
            </button>
          )}
          <h2 className="text-lg font-semibold">Evaluator Captures</h2>
          {subject && (
            <>
              <ChevronRight size={14} />
              <span>{subject.subjectName || subject.subjectCode}</span>
            </>
          )}
          {evaluator && (
            <>
              <ChevronRight size={14} />
              <span>{evaluator.name}</span>
            </>
          )}
          {booklet && (
            <>
              <ChevronRight size={14} />
              <span>{booklet.bookletName}</span>
            </>
          )}
        </div>
        <button
          onClick={() =>
            booklet ? loadCaptures() : evaluator ? loadBooklets() : subject ? openSubject(subject) : loadSubjects()
          }
          className="inline-flex items-center gap-2 rounded bg-indigo-600 px-3 py-2 text-sm text-white hover:bg-indigo-700 disabled:opacity-50"
          disabled={loading}
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {/* Level 1: subject folders */}
      {!subject && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {subjects.map((s) => (
            <button
              key={s.subjectCode}
              onClick={() => openSubject(s)}
              className={`${card} flex items-center gap-4 text-left transition hover:shadow-lg`}
            >
              <Folder className="shrink-0 text-amber-500" size={40} />
              <div className="min-w-0">
                <p className="truncate font-semibold">{s.subjectName || s.subjectCode}</p>
                <p className="text-xs text-gray-500 dark:text-gray-300">Code: {s.subjectCode}</p>
                <p className="mt-1 text-xs">
                  {s.evaluatorCount} evaluator(s) · {s.total} capture(s)
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-300">Last: {fmt(s.lastCaptureAt)}</p>
              </div>
            </button>
          ))}
          {!loading && subjects.length === 0 && (
            <p className={`${card} col-span-full text-center text-sm text-gray-500`}>
              No captures yet. They appear here once an evaluator opens a booklet.
            </p>
          )}
        </div>
      )}

      {/* Level 2: evaluators inside the subject folder */}
      {subject && !evaluator && (
        <div className={`${card} space-y-3`}>
          <div className="flex items-center gap-2 rounded border border-gray-300 px-3 py-2 dark:border-navy-600">
            <Search size={16} className="text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search booklet / PDF name to see who checked it"
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>
          {searchRes && (
            <div className="divide-y divide-gray-100 dark:divide-navy-600">
              {searchRes.length === 0 && (
                <p className="py-2 text-sm text-gray-500">No booklet found with this name.</p>
              )}
              {searchRes.map((r) => (
                <button
                  key={`${r.answerPdfId}-${r.userId}`}
                  onClick={() => {
                    setEvaluator({ userId: r.userId, name: r.name, email: r.email });
                    setBooklet({ answerPdfId: r.answerPdfId, bookletName: r.bookletName });
                  }}
                  className="flex w-full flex-wrap items-center justify-between gap-2 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-navy-600"
                >
                  <span className="flex items-center gap-2 font-medium">
                    <FileText size={16} className="text-indigo-500" /> {r.bookletName}
                  </span>
                  <span>
                    Checked by <b>{r.name}</b>
                    <span className="text-xs text-gray-500"> ({r.email})</span>
                  </span>
                  <span className="text-xs text-gray-500">
                    {r.submitted ? "Submitted" : "In progress"} · {r.total} capture(s) · {fmt(r.lastCaptureAt)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {subject && !evaluator && !searchRes && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {evaluators.map((u) => (
            <button
              key={u.userId}
              onClick={() => setEvaluator(u)}
              className={`${card} flex items-center gap-4 text-left transition hover:shadow-lg`}
            >
              <UserIcon className="shrink-0 text-indigo-500" size={34} />
              <div className="min-w-0">
                <p className="truncate font-semibold">{u.name}</p>
                <p className="truncate text-xs text-gray-500 dark:text-gray-300">{u.email}</p>
                <p className="mt-1 text-xs">{u.total} capture(s)</p>
                <p className="text-xs text-gray-500 dark:text-gray-300">Last: {fmt(u.lastCaptureAt)}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Level 3: booklet (PDF) folders of one evaluator */}
      {subject && evaluator && !booklet && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {booklets.map((b) => (
            <button
              key={String(b.answerPdfId)}
              onClick={() => setBooklet({ answerPdfId: b.answerPdfId, bookletName: b.bookletName })}
              className={`${card} flex items-center gap-4 text-left transition hover:shadow-lg`}
            >
              <FileText className="shrink-0 text-rose-500" size={34} />
              <div className="min-w-0">
                <p className="truncate font-semibold">{b.bookletName}</p>
                <p className="mt-1 flex items-center gap-1 text-xs">
                  {b.submitted ? (
                    <>
                      <CheckCircle2 size={12} className="text-green-600" /> Submitted
                    </>
                  ) : (
                    "In progress"
                  )}{" "}
                  · {b.total} capture(s)
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-300">Last: {fmt(b.lastCaptureAt)}</p>
              </div>
            </button>
          ))}
          {!loading && booklets.length === 0 && (
            <p className={`${card} col-span-full text-center text-sm text-gray-500`}>
              No booklets for this evaluator yet.
            </p>
          )}
        </div>
      )}

      {/* Level 4: images of one booklet - shows who checked it and when */}
      {subject && evaluator && booklet && (
        <>
          <div className={`${card} flex flex-wrap items-center gap-x-6 gap-y-1 text-sm`}>
            <span className="flex items-center gap-2 font-semibold">
              <FileText size={16} className="text-rose-500" /> {booklet.bookletName}
            </span>
            <span>
              Checked by: <b>{evaluator.name}</b>
              {evaluator.email && <span className="text-xs text-gray-500"> ({evaluator.email})</span>}
            </span>
            <span className="text-xs text-gray-500 dark:text-gray-300">Subject: {subject.subjectName || subject.subjectCode}</span>
          </div>

          <div className={`${card} flex flex-wrap items-center gap-3`}>
            <div className="flex flex-wrap gap-2">
              {[["", "All"], ...Object.entries(EVENTS).map(([k, v]) => [k, v.label])].map(([k, label]) => (
                <button
                  key={k || "all"}
                  onClick={() => {
                    setEvent(k);
                    setPage(1);
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    event === k
                      ? "bg-indigo-600 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-navy-800 dark:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <input
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setPage(1);
              }}
              className="rounded border border-gray-300 px-3 py-1 text-sm dark:border-navy-600 dark:bg-navy-800"
            />
            {date && (
              <button onClick={() => setDate("")} className="text-xs text-indigo-600 underline">
                Clear date
              </button>
            )}
            <span className="ml-auto text-xs text-gray-500 dark:text-gray-300">{total} result(s)</span>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {captures.map((c) => {
              const ev = EVENTS[c.event] || { label: c.event, cls: "bg-gray-100 text-gray-700" };
              return (
                <div key={c._id} className={card}>
                  <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${ev.cls}`}>{ev.label}</span>
                    <span>{fmt(c.capturedAt)}</span>
                    {c.bookletIndex != null && (
                      <span className="text-xs text-gray-500 dark:text-gray-300">
                        · {c.taskType === "booklet" ? "Booklet" : "Item"} #{c.bookletIndex}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-3">
                    <Thumb item={c} kind="webcam" onOpen={setViewer} />
                    <Thumb item={c} kind="screen" onOpen={setViewer} />
                  </div>
                </div>
              );
            })}
            {!loading && captures.length === 0 && (
              <p className={`${card} col-span-full text-center text-sm text-gray-500`}>
                No captures match these filters.
              </p>
            )}
          </div>

          {pages > 1 && (
            <div className="flex items-center justify-center gap-3 text-sm">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded border px-3 py-1 disabled:opacity-40"
              >
                Previous
              </button>
              <span>
                Page {page} of {pages}
              </span>
              <button
                disabled={page >= pages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded border px-3 py-1 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      {/* Full-size viewer */}
      {viewer && (
        <div
          className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 p-4"
          onClick={() => setViewer(null)}
        >
          <button
            className="absolute right-4 top-4 rounded-full bg-white/20 p-2 text-white hover:bg-white/30"
            onClick={() => setViewer(null)}
          >
            <X size={20} />
          </button>
          <AuthImage
            id={viewer.id}
            kind={viewer.kind}
            className="min-h-[240px] min-w-[320px] max-h-[92vh] max-w-[96vw] rounded-lg !object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};

export default EvaluatorCaptures;
