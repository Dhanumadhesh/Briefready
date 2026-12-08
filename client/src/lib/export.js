export const TBC = "To be confirmed";

const clean = (s) => (typeof s === "string" ? s.trim() : "");
const list = (items) => items.map(clean).filter(Boolean);

// Builds the project brief as Markdown (what "Copy" and "Download" produce).
export function briefToMarkdown(brief) {
  const section = (title, value) => `## ${title}\n${clean(value) || TBC}\n`;
  const bullets = (title, items) => {
    const rows = list(items);
    return `## ${title}\n${rows.length ? rows.map((r) => `- ${r}`).join("\n") : TBC}\n`;
  };

  return [
    "# Project brief\n",
    section("Objective", brief.objective),
    section("Target users", brief.target_users),
    bullets("Features", brief.features),
    bullets("Constraints", brief.constraints),
    section("Timeline", brief.timeline),
    bullets("Deliverables", brief.deliverables),
    `---\nDrafted from confirmed client requirements. Anything marked "${TBC}" still needs the client's input.\n`,
  ].join("\n");
}

export function checklistToMarkdown(items) {
  return items.map((i) => `- [${i.done ? "x" : " "}] ${i.text}`).join("\n");
}

const PRIORITY_RANK = { High: 0, Medium: 1, Low: 2 };

// A ready-to-send message built from the selected clarification questions.
export function questionsToMessage(questions) {
  const sorted = [...questions].sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
  if (sorted.length === 0) return "";
  const lines = sorted.map((q, i) => `${i + 1}. ${q.question}`);
  return [
    "Hi,",
    "",
    "Thanks for sending the project details. Before I start, could you help me with a few questions?",
    "",
    ...lines,
    "",
    "Thanks!",
  ].join("\n");
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for browsers or contexts where the Clipboard API is blocked
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(area);
      return ok;
    } catch {
      return false;
    }
  }
}

export function downloadText(filename, text, type = "text/markdown") {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
