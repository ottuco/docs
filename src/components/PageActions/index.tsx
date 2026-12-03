// The row of actions beside a docs page's title: the "Build with AI" menu and
// "View as Markdown" (#161111 R20). Only on a page with a coding-agent prompt.
// To add it to a page: write the prompt in src/components/AgentPrompt/prompts,
// list its topic in prompts/index.ts, and set `agent_prompt: <topic>` in the
// page's front matter.
//
// On such a page it takes the place of docusaurus-markdown-source-plugin's
// "Open Markdown" button, which every other page keeps: the plugin adds its own
// only to a header that has no `.markdown-actions-container` yet, and this one
// adds it first.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Icon from "@mdi/react";
import { mdiClose, mdiCreationOutline, mdiMenuDown } from "@mdi/js";
import { useDoc } from "@docusaurus/plugin-content-docs/client";
import { useLocation } from "@docusaurus/router";
import ApiPanel from "../ApiPanel";
import { isPromptTopic, PROMPTS, type PromptTopic } from "../AgentPrompt/prompts";
import styles from "./styles.module.css";

const useClientLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

const withoutSlash = (path: string): string => path.replace(/\/$/, "");

/** The page's Markdown copy, written by scripts/md-export.ts at build time. */
const markdownUrl = (path: string): string => `${withoutSlash(path)}/intro.md`;

type CopyState = "idle" | "copied" | "failed";

/** Copies what `read` returns, and says for two seconds how it went. */
function useCopy(read: () => string | Promise<string>): [CopyState, () => void] {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    let result: CopyState = "copied";
    try {
      await navigator.clipboard.writeText(await read());
    } catch {
      result = "failed";
    }
    setState(result);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2000);
  };
  return [state, copy];
}

const COPY_LABEL: Record<Exclude<CopyState, "idle">, string> = {
  copied: "Copied",
  failed: "Could not copy",
};

async function readMarkdown(path: string): Promise<string> {
  const response = await fetch(markdownUrl(path));
  const type = response.headers.get("content-type") ?? "";
  // The dev server has no Markdown copies and answers with the site's HTML.
  if (!response.ok || type.includes("text/html")) throw new Error("No Markdown copy");
  return response.text();
}

function MenuItem({
  label,
  about,
  state = "idle",
  onClick,
}: {
  label: string;
  about?: string;
  state?: CopyState;
  onClick: () => void;
}) {
  return (
    <li>
      <button type="button" className={styles.item} onClick={onClick}>
        <span aria-live="polite">{state === "idle" ? label : COPY_LABEL[state]}</span>
        {about && <span className={styles.about}>{about}</span>}
      </button>
    </li>
  );
}

function PromptDialog({ topic, onClose }: { topic: PromptTopic; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    close.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return createPortal(
    <div className={styles.overlay} onClick={onClose}>
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="page-actions-prompt"
        onClick={(event) => event.stopPropagation()}
      >
        <h3 id="page-actions-prompt" className={styles.dialogTitle}>
          Integration prompt
        </h3>
        <p className={styles.dialogText}>{PROMPTS[topic].about}</p>
        <ApiPanel label="Prompt" data={PROMPTS[topic].prompt} maxHeight="60vh" language="text" />
        <button
          ref={close}
          type="button"
          className={styles.close}
          aria-label="Close"
          onClick={onClose}
        >
          <Icon path={mdiClose} size={0.8} />
        </button>
      </div>
    </div>,
    document.body,
  );
}

function Actions({ path, topic }: { path: string; topic: PromptTopic }) {
  const [open, setOpen] = useState(false);
  const [reading, setReading] = useState(false);
  const [promptState, copyPrompt] = useCopy(() => PROMPTS[topic].prompt);
  const [pageState, copyPage] = useCopy(() => readMarkdown(path));
  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!menu.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const closeDialog = React.useCallback(() => {
    setReading(false);
    trigger.current?.focus();
  }, []);

  return (
    <div className={styles.row}>
      <div ref={menu} className={styles.menu}>
        <button
          ref={trigger}
          type="button"
          className={styles.action}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <Icon path={mdiCreationOutline} size={0.65} />
          Build with AI
          <Icon path={mdiMenuDown} size={0.65} />
        </button>
        {open && (
          <ul className={styles.list}>
            <MenuItem
              label="Copy integration prompt"
              about={PROMPTS[topic].about}
              state={promptState}
              onClick={copyPrompt}
            />
            <MenuItem
              label="Copy page as Markdown"
              about="The whole page, for any AI tool"
              state={pageState}
              onClick={copyPage}
            />
            <MenuItem
              label="View the prompt"
              about="Read it before you copy it"
              onClick={() => {
                setOpen(false);
                setReading(true);
              }}
            />
          </ul>
        )}
      </div>
      <span className={styles.separator} aria-hidden="true" />
      <a className={styles.action} href={markdownUrl(path)} target="_blank" rel="noopener">
        View as Markdown
      </a>
      {reading && <PromptDialog topic={topic} onClose={closeDialog} />}
    </div>
  );
}

export default function PageActions(): React.JSX.Element | null {
  const { metadata, frontMatter } = useDoc();
  const { pathname } = useLocation();
  const [container, setContainer] = useState<HTMLElement | null>(null);
  // An API page embedded in another page (ApiDocEmbed) is a doc too: only the
  // page the reader is on gets the row.
  const isThisPage = withoutSlash(metadata.permalink) === withoutSlash(pathname);
  const prompt = (frontMatter as Record<string, unknown>).agent_prompt;
  const topic = isThisPage && isPromptTopic(prompt) ? prompt : undefined;

  useClientLayoutEffect(() => {
    const header = document.querySelector("article .markdown header");
    if (!topic || !header) return;
    const element = document.createElement("div");
    element.className = "markdown-actions-container";
    header.append(element);
    setContainer(element);
    return () => {
      element.remove();
      setContainer(null);
    };
  }, [topic, pathname]);

  if (!container || !topic) return null;
  return createPortal(<Actions path={metadata.permalink} topic={topic} />, container);
}
