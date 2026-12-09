import type { StoryRun } from "@/content/story";

export type FloatingMemoryDraft = {
  stamp?: string;
  title?: string;
  body?: string;
  notes?: Record<string, string>;
};

export type ChapterDraft = {
  year?: string;
  title?: string;
  paragraphs?: string[];
  notes?: Record<string, string>;
};

export type AccessoryDraftItem = {
  id: string;
  tag: string;
  label: string;
  title: string;
  paragraphs: string[];
  notes?: Record<string, string>;
  isCustom?: boolean;
  deleted?: boolean;
};

export type StoryLangDraft = {
  meta?: { title?: string; lead?: string; notes?: Record<string, string> };
  floatingMemories?: Record<string, FloatingMemoryDraft>;
  actQuotes?: Record<string, string>;
  chapters?: Record<string, ChapterDraft>;
  accessories?: Record<string, AccessoryDraftItem[]>;
};

export type StoryCopyDraft = {
  updatedAt?: string;
  noteForAi?: string;
  zh?: StoryLangDraft;
  en?: StoryLangDraft;
};

const STORAGE_KEY = "story-local-draft-v1";
const DRAFT_API = "/__local-story-draft";

export function runsToPlainText(runs: StoryRun[]): string {
  return runs.map((run) => (typeof run === "string" ? run : run.text)).join("");
}

export function extractFootnotes(
  runs: StoryRun[],
): { index: number; text: string; note: string }[] {
  const out: { index: number; text: string; note: string }[] = [];
  runs.forEach((run, index) => {
    if (typeof run !== "string" && "note" in run) {
      out.push({ index, text: run.text, note: run.note });
    }
  });
  return out;
}

/**
 * Re-attaches preserved footnotes and project links from `original` inside an edited plain-text
 * paragraph whenever their anchor text still appears verbatim in `editedText`.
 */
export function applyPlainTextToRuns(
  original: StoryRun[],
  editedText: string,
  editedNotes?: Record<string, string>,
): StoryRun[] {
  const tokens: { text: string; run: StoryRun }[] = [];
  for (const run of original) {
    if (typeof run !== "string") {
      if ("note" in run) {
        const nextNote = editedNotes?.[run.text];
        tokens.push({
          text: run.text,
          run: nextNote !== undefined ? { text: run.text, note: nextNote } : run,
        });
      } else {
        tokens.push({ text: run.text, run });
      }
    }
  }

  if (tokens.length === 0) return [editedText];

  const result: StoryRun[] = [];
  let cursor = 0;
  let remainingTokens = [...tokens];

  while (cursor < editedText.length && remainingTokens.length > 0) {
    let bestIdx = -1;
    let bestTokenPos = -1;
    for (let i = 0; i < remainingTokens.length; i++) {
      const pos = editedText.indexOf(remainingTokens[i].text, cursor);
      if (pos !== -1 && (bestIdx === -1 || pos < bestIdx)) {
        bestIdx = pos;
        bestTokenPos = i;
      }
    }
    if (bestIdx === -1 || bestTokenPos === -1) break;
    if (bestIdx > cursor) {
      result.push(editedText.slice(cursor, bestIdx));
    }
    const matched = remainingTokens[bestTokenPos];
    result.push(matched.run);
    cursor = bestIdx + matched.text.length;
    remainingTokens = remainingTokens.filter((_, idx) => idx !== bestTokenPos);
  }

  if (cursor < editedText.length) {
    result.push(editedText.slice(cursor));
  }

  return result.length > 0 ? result : [editedText];
}

export function countDraftChanges(draft: StoryCopyDraft | null): number {
  if (!draft) return 0;
  let count = 0;
  if (draft.noteForAi?.trim()) count += 1;
  for (const langKey of ["zh", "en"] as const) {
    const ld = draft[langKey];
    if (!ld) continue;
    if (ld.meta?.title !== undefined) count += 1;
    if (ld.meta?.lead !== undefined) count += 1;
    if (ld.meta?.notes) count += Object.keys(ld.meta.notes).length;
    if (ld.actQuotes) count += Object.keys(ld.actQuotes).length;
    if (ld.floatingMemories) {
      for (const mem of Object.values(ld.floatingMemories)) {
        if (mem.stamp !== undefined) count += 1;
        if (mem.title !== undefined) count += 1;
        if (mem.body !== undefined) count += 1;
        if (mem.notes) count += Object.keys(mem.notes).length;
      }
    }
    if (ld.chapters) {
      for (const ch of Object.values(ld.chapters)) {
        if (ch.year !== undefined) count += 1;
        if (ch.title !== undefined) count += 1;
        if (ch.paragraphs !== undefined) count += 1;
        if (ch.notes) count += Object.keys(ch.notes).length;
      }
    }
    if (ld.accessories) {
      for (const list of Object.values(ld.accessories)) {
        count += list.length;
      }
    }
  }
  return count;
}

export async function loadLocalDraft(): Promise<StoryCopyDraft | null> {
  // The draft lives both on disk (via the preview server) and in localStorage; a save made while
  // the server was down only reached localStorage, so the newer of the two wins.
  const candidates: StoryCopyDraft[] = [];
  try {
    const res = await fetch(DRAFT_API, { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as StoryCopyDraft;
      if (data && typeof data === "object") candidates.push(data);
    }
  } catch {
    // No draft endpoint (plain static serve): localStorage only
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) candidates.push(JSON.parse(raw) as StoryCopyDraft);
  } catch {
    // Ignore unreadable storage
  }
  const withChanges = candidates.filter((d) => countDraftChanges(d) > 0);
  if (withChanges.length === 0) return null;
  return withChanges.reduce((a, b) => ((b.updatedAt ?? "") > (a.updatedAt ?? "") ? b : a));
}

export async function saveLocalDraft(
  draft: StoryCopyDraft,
): Promise<{ savedToDisk: boolean; savedAt: string }> {
  const savedAt = new Date().toISOString();
  const payload: StoryCopyDraft = { ...draft, updatedAt: savedAt };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }

  try {
    const res = await fetch(DRAFT_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const json = (await res.json()) as { savedAt?: string };
      return { savedToDisk: true, savedAt: json.savedAt ?? savedAt };
    }
  } catch {
    // Endpoint unavailable (e.g. plain static serve)
  }

  return { savedToDisk: false, savedAt };
}

export async function clearLocalDraft(): Promise<void> {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  try {
    await fetch(DRAFT_API, { method: "DELETE" });
  } catch {
    // Ignore
  }
}
