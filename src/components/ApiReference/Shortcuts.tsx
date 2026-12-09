// The box at the top of the page, Stripe style
// (https://docs.stripe.com/api/payment_intents): the page's opening text on
// the left and, filling the right half, a box of shortcuts: every endpoint the
// page shows (each links to its section) and the webhook events, one line each
// (each links to its own entry, in groups). With both, they are two tabs: the
// endpoints show in full and set the box's height, the events scroll inside it
// (#161111 R11, R21, R28); with one, only that tab shows. Below 1200px the box
// sits above the text.
//
// Usage in MDX, around the page's opening text, right under the title (any
// <ReferenceCard> child goes under the box, in the right half):
//   <ApiShortcuts events={autopayEvents}>
//   Intro paragraphs…
//   </ApiShortcuts>
// `endpoints` is filled in by src/remark/apiReferenceData.ts from the page's
// <ApiReference>s (labels from their <TabItem>s): never write it by hand.
import React, { useState } from "react";
import Link from "@docusaurus/Link";
import Icon from "@mdi/react";
import { mdiChevronRight } from "@mdi/js";
import { endpointOf, type ApiSlug, type GeneratedPage } from "./sources";
import ReferenceAside from "@site/src/components/ReferenceAside";
import styles from "./styles.module.css";
// The GET / POST badge looks the same as in the reference and the run panel.
import runStyles from "@site/src/components/ApiExecute/styles.module.css";

export type ShortcutEndpoint = {
  api: ApiSlug;
  run?: string;
  /** The label of the tab it sits in. */
  label?: string;
  source: GeneratedPage;
};

export type ShortcutEvent = {
  /** The event name, e.g. `payment.paid`. */
  name: string;
  /** What it means here, in a few words: it shares one line with the name. */
  meaning: string;
  /** Its own entry, on this page or another. */
  href: string;
  /** Events with the same group are listed together under it, in order. */
  group?: string;
};

type Tab = "endpoints" | "events";

/** Events in their groups, groups in the order they first appear. */
function groupEvents(
  events: ShortcutEvent[],
): [string | undefined, ShortcutEvent[]][] {
  const groups = new Map<string | undefined, ShortcutEvent[]>();
  events.forEach((event) => {
    const list = groups.get(event.group) ?? [];
    list.push(event);
    groups.set(event.group, list);
  });
  return [...groups.entries()];
}

export default function ApiShortcuts({
  endpoints = [],
  events = [],
  eventsLabel = "Events",
  children,
}: {
  endpoints?: ShortcutEndpoint[];
  events?: ShortcutEvent[];
  /** The events tab's name, when its lines are not webhook events (the Ottu MCP's "Tools"). */
  eventsLabel?: string;
  children?: React.ReactNode;
}): React.JSX.Element {
  const tabs: [Tab, string][] = [];
  if (endpoints.length > 0) tabs.push(["endpoints", "Endpoints"]);
  if (events.length > 0) tabs.push(["events", eventsLabel]);
  const [picked, setTab] = useState<Tab>();
  const tab = picked ?? tabs[0]?.[0];
  if (!tab) return <ReferenceAside>{children}</ReferenceAside>;
  // The other tab stays in the page, hidden: it keeps the box's height.
  const hidden = (value: Tab) => (tab === value ? undefined : "");

  const box = (
    <nav className={styles.shortcutsBox} aria-label="API shortcuts">
      {/* Toggle buttons, not ARIA tabs: no tabpanel or arrow keys here. */}
      <div className={styles.shortcutsTabs} role="group" aria-label="Show">
        {tabs.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={tab === value}
            className={styles.shortcutsTab}
            onClick={() => setTab(value)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className={styles.shortcutsPanels}>
        {endpoints.length > 0 && (
          <ul
            className={`${styles.shortcutsList} ${styles.shortcutsGrid}`}
            data-hidden={hidden("endpoints")}
          >
            {endpoints.map(({ api, run, label, source }) => {
              const { method, path } = endpointOf(source).operation;
              const verb = method.toUpperCase();
              return (
                <li key={run ?? api}>
                  {/* The anchor ApiReference gives the endpoint: following it
                        opens its tab and scrolls to it. */}
                  <Link to={`#${run ?? api}-api`} className={styles.shortcut}>
                    <span className={styles.shortcutText}>
                      <span className={styles.shortcutTitle}>
                        {label ?? source.title ?? api}
                      </span>
                      <span className={styles.shortcutPath}>
                        <span className={runStyles.method} data-method={verb}>
                          {verb}
                        </span>
                        <code title={path}>{path}</code>
                      </span>
                    </span>
                    <Icon path={mdiChevronRight} size={0.7} />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        {events.length > 0 && (
          <div
            className={`${styles.shortcutsList} ${endpoints.length > 0 ? styles.shortcutsFollow : ""}`}
            data-hidden={hidden("events")}
          >
            {groupEvents(events).map(([group, list]) => (
              <section key={group ?? "events"} className={styles.eventGroup}>
                {group && <h4 className={styles.eventGroupTitle}>{group}</h4>}
                <ul className={styles.eventList}>
                  {list.map(({ name, meaning, href }) => (
                    <li key={name}>
                      <Link to={href} className={styles.event}>
                        <code>{name}</code>
                        <span className={styles.eventMeaning}>{meaning}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </nav>
  );

  return <ReferenceAside top={box}>{children}</ReferenceAside>;
}
