// Safe localStorage helpers. Storage can be blocked (private mode), so every call is guarded.
export const KEYS = {
  current: "briefready:current",
  history: "briefready:history",
  theme: "briefready:theme",
  lang: "briefready:voice-lang",
};

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore: storage full or blocked */
  }
}

export function remove(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

// A saved session must have the shape the UI expects, otherwise ignore it.
export function isValidSession(s) {
  const a = s?.analysis;
  return Boolean(
    s &&
      typeof s.requestText === "string" &&
      a &&
      ["confirmed", "unclear", "missing", "vague_terms", "clarification_questions"].every((k) => Array.isArray(a[k])) &&
      s.brief &&
      Array.isArray(s.checklist)
  );
}

const MAX_HISTORY = 6;

export function loadHistory() {
  return load(KEYS.history, []).filter(isValidSession);
}

export function upsertHistory(session) {
  const next = [session, ...loadHistory().filter((s) => s.id !== session.id)].slice(0, MAX_HISTORY);
  save(KEYS.history, next);
  return next;
}

export function deleteFromHistory(id) {
  const next = loadHistory().filter((s) => s.id !== id);
  save(KEYS.history, next);
  return next;
}
