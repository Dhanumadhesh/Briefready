import { useEffect, useRef, useState } from "react";
import Header from "./components/Header";
import Landing from "./components/Landing";
import Workspace from "./components/Workspace";
import ToastProvider from "./components/ToastProvider";
import { analyzeRequest } from "./api";
import { useTheme } from "./hooks/useTheme";
import { KEYS, deleteFromHistory, isValidSession, load, loadHistory, remove, save, upsertHistory } from "./lib/storage";
import "./App.css";

// A "session" is one analysed request plus everything the user edits afterwards.
function createSession(requestText, { analysis, meta }) {
  return {
    id: globalThis.crypto?.randomUUID?.() ?? String(Date.now()),
    createdAt: Date.now(),
    requestText,
    analysis,
    meta,
    brief: analysis.project_brief, // editable copy
    checklist: analysis.checklist.map((text, i) => ({ id: `k${i}`, text, done: false })),
  };
}

export default function App() {
  const [theme, toggleTheme] = useTheme();
  const [text, setText] = useState("");
  const [status, setStatus] = useState("idle"); // "idle" | "loading" | "error"
  const [error, setError] = useState("");
  const [session, setSession] = useState(() => {
    const saved = load(KEYS.current, null);
    return isValidSession(saved) ? saved : null; // survive a page refresh
  });
  const [history, setHistory] = useState(loadHistory);
  const abortRef = useRef(null);

  // Save edits automatically (briefly delayed so typing doesn't hammer storage)
  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(() => {
      save(KEYS.current, session);
      setHistory(upsertHistory(session));
    }, 400);
    return () => clearTimeout(timer);
  }, [session]);

  async function handleAnalyse() {
    const requestText = text.trim();
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus("loading");
    setError("");
    try {
      const data = await analyzeRequest(requestText, { signal: controller.signal });
      setSession(createSession(requestText, data));
      setStatus("idle");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      if (err.cancelled) {
        setStatus("idle");
        return;
      }
      setError(err.message);
      setStatus("error");
    }
  }

  function handleCancel() {
    abortRef.current?.abort();
  }

  function handleNew() {
    abortRef.current?.abort();
    remove(KEYS.current);
    setSession(null);
    setText("");
    setError("");
    setStatus("idle");
    window.scrollTo({ top: 0 });
  }

  function handleOpenHistory(saved) {
    setSession(saved);
    window.scrollTo({ top: 0 });
  }

  function handleDeleteHistory(id) {
    setHistory(deleteFromHistory(id));
  }

  return (
    <ToastProvider>
      <div className="app">
        <Header onNew={handleNew} showNew={Boolean(session) || text.length > 0} theme={theme} onToggleTheme={toggleTheme} />
        <main className="container">
          {session ? (
            <Workspace session={session} onUpdate={(patch) => setSession((s) => ({ ...s, ...patch }))} />
          ) : (
            <Landing
              value={text}
              onChange={setText}
              onSubmit={handleAnalyse}
              status={status}
              error={error}
              onCancel={handleCancel}
              history={history}
              onOpenHistory={handleOpenHistory}
              onDeleteHistory={handleDeleteHistory}
            />
          )}
        </main>
        <footer className="footer">
          <p>BriefReady helps you ask better questions. It never replaces the client&rsquo;s answers.</p>
        </footer>
      </div>
    </ToastProvider>
  );
}
