"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * The bar at the foot of the window in edit mode, and everything that makes
 * the page's copy editable under it.
 *
 * It is only ever in the page when the server has decided this request is
 * the editor's (components/SiteChrome), so none of it reaches a visitor.
 *
 * HOW IT WORKS
 *
 *   The components that draw copy mark it: `data-edit` is the document,
 *   `data-edit-path` the place in it, `data-edit-kind` what sort of text it
 *   is (components/edit/editable.ts). They are already editing regions when
 *   they arrive. This reads each one as it stood when the page loaded, and
 *   a region is "changed" when reading it again gives something else -- so
 *   typing a word and deleting it again is not a change, and nothing is
 *   sent that was not touched.
 *
 *   line    one line of plain text; Return does nothing
 *   lines   plain text where Return is a line break (a credit's names)
 *   rich    paragraphs, with bold, italics and links; Return is a paragraph
 *
 * SAVE     sends the changed regions to /api/edit/save, which writes the
 *          document's draft. The page is then loaded again, from the draft,
 *          so what is on screen is what was stored rather than what was
 *          typed -- the capital letter the page adds, the tidied spaces.
 * PUBLISH  saves first if there is anything to save, then /api/edit/publish
 *          for every document this page draws from that has a draft -- a
 *          case study is its project and, in the footer, the Site copy --
 *          and names them before it does.
 * DISCARD  loads the page again.
 * EXIT     leaves edit mode (/api/edit?exit).
 *
 * Loading the page again, rather than asking React to re-render it, is on
 * purpose. The browser has been rearranging these nodes under React's feet
 * the whole time anyone was typing; a fresh document is the one state
 * everything agrees on.
 *
 * KEYS     Cmd/Ctrl+S saves. In paragraphs, Cmd/Ctrl+B and +I do what they
 *          do everywhere, and Cmd/Ctrl+K makes the selection a link (or,
 *          given nothing, removes one).
 */

type Span = { text: string; strong?: boolean; em?: boolean; href?: string; blank?: boolean };
type DocInfo = { id: string; title: string; type: string | null; draft: boolean; published: boolean };

const BLOCKS = new Set(["P", "DIV", "LI", "UL", "OL", "H1", "H2", "H3", "H4", "BLOCKQUOTE"]);

/** Plain text: text as typed, <br> and block edges as line breaks. */
function readText(root: Element): string {
  let out = "";
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      out += (node as Text).data;
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as Element;
    if (el.tagName === "BR") {
      out += "\n";
      return;
    }
    const block = BLOCKS.has(el.tagName);
    if (block && out && !out.endsWith("\n")) out += "\n";
    el.childNodes.forEach(walk);
    if (block && !out.endsWith("\n")) out += "\n";
  };
  root.childNodes.forEach(walk);
  return out.replace(/\n+$/, "");
}

const sameFormat = (a: Span, b: Span) =>
  Boolean(a.strong) === Boolean(b.strong) &&
  Boolean(a.em) === Boolean(b.em) &&
  (a.href ?? "") === (b.href ?? "") &&
  Boolean(a.blank) === Boolean(b.blank);

/** Paragraphs, each a run of spans that know their own formatting. */
function readRich(root: Element): Span[][] {
  const paragraphs: Span[][] = [];
  let current: Span[] = [];

  const flush = () => {
    const merged: Span[] = [];
    for (const span of current) {
      const last = merged[merged.length - 1];
      if (last && sameFormat(last, span)) last.text += span.text;
      else merged.push({ ...span });
    }
    if (merged.length) {
      merged[0].text = merged[0].text.replace(/^[\s\u00a0]+/, "");
      const end = merged[merged.length - 1];
      end.text = end.text.replace(/[\s\u00a0]+$/, "");
    }
    const kept = merged.filter((span) => span.text.length > 0);
    if (kept.length) paragraphs.push(kept);
    current = [];
  };

  const walk = (node: Node, format: Omit<Span, "text">) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = (node as Text).data.replace(/\n/g, " ");
      if (text) current.push({ ...format, text });
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    if (el.tagName === "BR") {
      current.push({ ...format, text: "\n" });
      return;
    }
    /* A paragraph by its tag, or by being marked as one where a real <p>
       could not be put (lib/copy/rich.ts). */
    if (BLOCKS.has(el.tagName) || el.hasAttribute("data-edit-para")) {
      flush();
      el.childNodes.forEach((child) => walk(child, format));
      flush();
      return;
    }
    const next = { ...format };
    const weight = el.style?.fontWeight;
    if (el.tagName === "B" || el.tagName === "STRONG" || weight === "bold" || Number(weight) >= 600) {
      next.strong = true;
    }
    if (el.tagName === "I" || el.tagName === "EM" || el.style?.fontStyle === "italic") next.em = true;
    if (el.tagName === "A") {
      const href = el.getAttribute("href") ?? "";
      if (href) {
        next.href = href;
        /* A link the document already had keeps its own answer about a new
           tab; one made here opens a new tab when it leaves the site. */
        next.blank = el.hasAttribute("data-blank") || (!el.hasAttribute("data-kept") && /^https?:/i.test(href));
      }
    }
    el.childNodes.forEach((child) => walk(child, next));
  };

  root.childNodes.forEach((child) => walk(child, {}));
  flush();
  return paragraphs;
}

function read(el: Element): unknown {
  const kind = el.getAttribute("data-edit-kind");
  if (kind === "rich") return readRich(el);
  const text = readText(el);
  return kind === "line" ? text.replace(/\s*\n\s*/g, " ").trim() : text.trim();
}

const regions = () => Array.from(document.querySelectorAll<HTMLElement>("[data-edit]"));

const CSS = `
[data-edit] {
  outline: 1px dashed color-mix(in srgb, currentColor 32%, transparent);
  outline-offset: 4px;
  border-radius: 2px;
  cursor: text;
  min-width: 2ch;
}
[data-edit]:hover { outline-style: solid; }
[data-edit]:focus { outline: 2px solid #4f6bff; }
[data-edit][data-edit-changed] {
  outline-color: #d99000;
  background-color: color-mix(in srgb, #ffb300 12%, transparent);
}
[data-edit]:empty::before {
  content: attr(data-edit-placeholder);
  opacity: 0.4;
}
[data-edit-kind="lines"] { white-space: pre-wrap; }
[data-edit-kind="rich"] p { all: unset; display: block; }
[data-edit-kind="rich"] p + p { margin-top: 1em; }
[data-edit-para] { display: block; }
[data-edit-kind="rich"] a { text-decoration: underline; cursor: text; }
.edit-bar {
  position: fixed;
  left: 50%;
  bottom: 20px;
  translate: -50% 0;
  z-index: 2147483000;
  display: flex;
  align-items: center;
  gap: 6px;
  max-width: calc(100vw - 24px);
  padding: 6px 6px 6px 16px;
  border-radius: 999px;
  background: #0b0c0d;
  color: #fff;
  font: 500 13px/1 var(--font-text, system-ui), system-ui, sans-serif;
  letter-spacing: 0.01em;
  box-shadow: 0 8px 30px rgb(0 0 0 / 0.28), 0 0 0 0.5px rgb(255 255 255 / 0.16);
}
.edit-bar__state { display: flex; align-items: center; gap: 8px; margin-right: 8px; white-space: nowrap; }
.edit-bar__dot { width: 8px; height: 8px; border-radius: 50%; background: #6f7780; }
.edit-bar__dot[data-tone="changed"] { background: #ffb300; }
.edit-bar__dot[data-tone="draft"] { background: #4f6bff; }
.edit-bar__dot[data-tone="live"] { background: #35c46a; }
.edit-bar__dot[data-tone="error"] { background: #ff5a4f; }
.edit-bar__note { color: rgb(255 255 255 / 0.62); overflow: hidden; text-overflow: ellipsis; }
.edit-bar button {
  appearance: none;
  border: 0;
  border-radius: 999px;
  padding: 9px 14px;
  background: rgb(255 255 255 / 0.1);
  color: inherit;
  font: inherit;
  cursor: pointer;
  white-space: nowrap;
}
.edit-bar button:hover:not(:disabled) { background: rgb(255 255 255 / 0.18); }
.edit-bar button:disabled { opacity: 0.38; cursor: default; }
.edit-bar button[data-primary] { background: #fff; color: #0b0c0d; }
.edit-bar button[data-primary]:hover:not(:disabled) { background: #e9eaeb; }
.edit-bar button[data-quiet] { background: transparent; color: rgb(255 255 255 / 0.7); }
@media (max-width: 640px) {
  .edit-bar { left: 12px; right: 12px; translate: none; flex-wrap: wrap; border-radius: 20px; padding: 10px; }
  .edit-bar__state { flex: 1 0 100%; margin: 0 0 4px 6px; }
}
`;

const NOTE = "mp-edit-note";

export default function EditBar() {
  const pathname = usePathname();
  const initial = useRef(new WeakMap<Element, string>());
  const [changed, setChanged] = useState(0);
  const [docs, setDocs] = useState<string[]>([]);
  const [info, setInfo] = useState<DocInfo[]>([]);
  const [busy, setBusy] = useState<"save" | "publish" | null>(null);
  const [note, setNote] = useState<{ text: string; error?: boolean } | null>(null);

  /* Read every region as it stands now; whatever has not been read before
     is taken as how it arrived. */
  const survey = useCallback(() => {
    let count = 0;
    const ids = new Set<string>();
    for (const el of regions()) {
      ids.add(el.dataset.edit ?? "");
      const now = JSON.stringify(read(el));
      if (!initial.current.has(el)) initial.current.set(el, now);
      const dirty = initial.current.get(el) !== now;
      el.toggleAttribute("data-edit-changed", dirty);
      if (dirty) count += 1;
    }
    setChanged(count);
    setDocs((before) => {
      const next = [...ids].filter(Boolean);
      return before.join() === next.join() ? before : next;
    });
    return count;
  }, []);

  /* A new page: a moment for it to arrive, then look at what it holds. */
  useEffect(() => {
    const first = window.setTimeout(survey, 50);
    const settled = window.setTimeout(survey, 900);
    return () => {
      window.clearTimeout(first);
      window.clearTimeout(settled);
    };
  }, [pathname, survey]);

  /* What the last page load wanted said, once. */
  useEffect(() => {
    const said = window.sessionStorage.getItem(NOTE);
    if (!said) return;
    window.sessionStorage.removeItem(NOTE);
    setNote({ text: said });
    const clear = window.setTimeout(() => setNote(null), 4000);
    return () => window.clearTimeout(clear);
  }, []);

  /* Where the page's documents stand: a draft, something published, both. */
  const ids = docs.join(",");
  const stand = useCallback(async (): Promise<DocInfo[]> => {
    if (!ids) return [];
    try {
      const response = await fetch(`/api/edit/status?ids=${encodeURIComponent(ids)}`, { cache: "no-store" });
      return response.ok ? ((await response.json()) as DocInfo[]) : [];
    } catch {
      return [];
    }
  }, [ids]);

  useEffect(() => {
    let live = true;
    void stand().then((found) => {
      if (live) setInfo(found);
    });
    return () => {
      live = false;
    };
  }, [stand]);

  const save = useCallback(async (): Promise<boolean> => {
    const byDoc = new Map<string, { path: string[]; value: unknown }[]>();
    for (const el of regions()) {
      if (!el.hasAttribute("data-edit-changed")) continue;
      const list = byDoc.get(el.dataset.edit ?? "") ?? [];
      list.push({ path: (el.dataset.editPath ?? "").split("/"), value: read(el) });
      byDoc.set(el.dataset.edit ?? "", list);
    }
    for (const [docId, changes] of byDoc) {
      const response = await fetch("/api/edit/save", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: docId, changes }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setNote({ text: body?.error ?? `Could not save (${response.status}).`, error: true });
        if (Array.isArray(body?.path)) {
          document.querySelector<HTMLElement>(`[data-edit-path="${body.path.join("/")}"]`)?.focus();
        }
        return false;
      }
    }
    return true;
  }, []);

  const reloadSaying = (text: string) => {
    window.sessionStorage.setItem(NOTE, text);
    window.location.reload();
  };

  const onSave = useCallback(async () => {
    if (busy || survey() === 0) return;
    setBusy("save");
    setNote(null);
    if (await save()) reloadSaying("Saved to the draft.");
    else setBusy(null);
  }, [busy, save, survey]);

  const onPublish = useCallback(async () => {
    if (busy || !ids) return;
    /* What would go out: whatever has a draft now, and whatever is about to
       get one from what is unsaved on this page. */
    const touched = new Set(
      regions()
        .filter((el) => el.hasAttribute("data-edit-changed"))
        .map((el) => el.dataset.edit ?? ""),
    );
    const going = info.filter((doc) => doc.draft || touched.has(doc.id));
    if (!going.length) return;
    const names = going.map((doc) => doc.title).join(" and ");
    const first = going.filter((doc) => doc.type === "project" && !doc.published);
    const ask =
      `Publish ${names}? This replaces what is on the site now.` +
      (first.length
        ? ` ${first.map((doc) => doc.title).join(" and ")} has never been published: this puts the page on the site, in the work list and the menu.`
        : "");
    if (!window.confirm(ask)) return;
    setBusy("publish");
    setNote(null);
    if (survey() > 0 && !(await save())) {
      setBusy(null);
      return;
    }
    for (const doc of going) {
      const response = await fetch("/api/edit/publish", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: doc.id }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setNote({ text: `${doc.title}: ${body?.error ?? `could not publish (${response.status}).`}`, error: true });
        setBusy(null);
        return;
      }
    }
    reloadSaying(`Published ${names}.`);
  }, [busy, ids, info, save, survey]);

  const onDiscard = () => {
    if (window.confirm("Discard what has not been saved?")) window.location.reload();
  };

  const onExit = () => {
    if (changed > 0 && !window.confirm("Leave edit mode? What has not been saved will be lost.")) return;
    window.location.href = `/api/edit?exit=1&to=${encodeURIComponent(pathname)}`;
  };

  /* Typing, keys, pasting and clicks, for every region at once. */
  useEffect(() => {
    let frame = 0;
    const onInput = (event: Event) => {
      if (!(event.target as Element | null)?.closest?.("[data-edit]")) return;
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(survey);
    };

    const onKey = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey;
      if (mod && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void onSave();
        return;
      }
      const region = (event.target as Element | null)?.closest?.<HTMLElement>("[data-edit]");
      if (!region) return;
      const kind = region.dataset.editKind;
      if (event.key === "Enter" && kind === "line") event.preventDefault();
      if (event.key === "Enter" && kind === "lines") {
        event.preventDefault();
        document.execCommand("insertLineBreak");
      }
      if (mod && event.key.toLowerCase() === "k" && kind === "rich") {
        event.preventDefault();
        const selection = window.getSelection();
        const inside = selection?.anchorNode?.parentElement?.closest("a");
        const href = window.prompt("Link to (leave empty to remove the link)", inside?.getAttribute("href") ?? "");
        if (href === null) return;
        if (href.trim()) document.execCommand("createLink", false, href.trim());
        else document.execCommand("unlink");
        survey();
      }
    };

    /* Only ever words: what is pasted comes in as plain text, whatever it
       was where it was copied from. */
    const onPaste = (event: ClipboardEvent) => {
      const region = (event.target as Element | null)?.closest?.<HTMLElement>("[data-edit]");
      if (!region) return;
      event.preventDefault();
      let text = event.clipboardData?.getData("text/plain") ?? "";
      if (region.dataset.editKind === "line") text = text.replace(/\s*\n\s*/g, " ");
      document.execCommand("insertText", false, text);
    };

    /* A link that is being edited is not followed, and a link anywhere else
       does not take the page away from unsaved work without asking. */
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const link = target?.closest?.("a[href]");
      if (!link || link.closest(".edit-bar")) return;
      if (link.closest("[data-edit]") || link.querySelector("[data-edit]")) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (survey() > 0 && !window.confirm("Leave this page? What has not been saved will be lost.")) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    const onLeave = (event: BeforeUnloadEvent) => {
      if (regions().some((el) => el.hasAttribute("data-edit-changed")) && !window.sessionStorage.getItem(NOTE)) {
        event.preventDefault();
      }
    };

    document.addEventListener("input", onInput, true);
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("paste", onPaste, true);
    window.addEventListener("click", onClick, true);
    window.addEventListener("beforeunload", onLeave);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("input", onInput, true);
      window.removeEventListener("keydown", onKey, true);
      document.removeEventListener("paste", onPaste, true);
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("beforeunload", onLeave);
    };
  }, [onSave, survey]);

  const editable = docs.length > 0;
  const waiting = info.filter((doc) => doc.draft);
  const tone = note?.error
    ? "error"
    : changed > 0
      ? "changed"
      : waiting.length
        ? "draft"
        : info.some((doc) => doc.published)
          ? "live"
          : undefined;
  const standing = note
    ? note.text
    : !editable
      ? "Nothing on this page can be edited here."
      : changed > 0
        ? `${changed} unsaved ${changed === 1 ? "change" : "changes"}`
        : waiting.length
          ? `Not published: ${waiting.map((doc) => doc.title).join(", ")}`
          : info.some((doc) => doc.published)
            ? "Everything here is published."
            : "";

  return (
    <>
      <style>{CSS}</style>
      <div className="edit-bar" role="region" aria-label="Edit mode">
        <div className="edit-bar__state">
          <span className="edit-bar__dot" data-tone={tone} aria-hidden="true" />
          <span>Editing</span>
          <span className="edit-bar__note" role="status">
            {standing}
          </span>
        </div>
        {editable ? (
          <>
            <button type="button" data-primary="" onClick={onSave} disabled={changed === 0 || busy !== null}>
              {busy === "save" ? "Saving…" : "Save"}
            </button>
            <button
              type="button"
              onClick={onPublish}
              disabled={busy !== null || (changed === 0 && waiting.length === 0)}
            >
              {busy === "publish" ? "Publishing…" : "Publish"}
            </button>
            <button type="button" onClick={onDiscard} disabled={changed === 0 || busy !== null}>
              Discard
            </button>
          </>
        ) : null}
        <button type="button" data-quiet="" onClick={onExit} disabled={busy !== null}>
          Exit
        </button>
      </div>
    </>
  );
}
