import React, { useEffect, useState, useRef } from "react";
import { getWebhookRelayUrl } from "@site/src/utils/sandbox";
import styles from "./styles.module.css";

export interface WebhookEvent {
  payload: any;
  receivedAt: string;
}

interface WebhookViewerProps {
  orderId: string;
  label?: string;
  onEvent?: (event: WebhookEvent) => void;
}

const POLL_INTERVAL_MS = 1500;

export type WebhookStatus = "connecting" | "connected" | "reconnecting" | "unreachable";

/** Failed polls in a row (1.5 s apart) before the relay counts as unreachable. */
const UNREACHABLE_AFTER = 8;

/**
 * The webhooks the relay received for `orderId`, polled every 1.5 s, and the
 * relay's status. WebhookViewer shows them; a demo can render them itself.
 */
export function useWebhookEvents(
  orderId: string,
  onEvent?: (event: WebhookEvent) => void,
): { events: WebhookEvent[]; status: WebhookStatus } {
  const [events, setEvents] = useState<WebhookEvent[]>([]);
  const [status, setStatus] = useState<WebhookStatus>("connecting");
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    if (!orderId) return;

    const url = `${getWebhookRelayUrl()}/webhook/${orderId}/events.json`;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let cursor = -1;
    let hasSucceeded = false;
    let failures = 0;

    const poll = async () => {
      try {
        const res = await fetch(`${url}?since=${cursor}`, { cache: "no-store" });
        if (cancelled) return;
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: { events: Array<WebhookEvent & { id: number }>; lastId: number } = await res.json();
        if (cancelled) return;
        if (data.events.length > 0) {
          setEvents((prev) => [...prev, ...data.events]);
          data.events.forEach((e) => onEventRef.current?.(e));
          cursor = data.lastId;
        }
        hasSucceeded = true;
        failures = 0;
        setStatus("connected");
      } catch {
        // Not the relay (an HTML page answers too) or no answer: keep trying,
        // but say so once it has failed for a while.
        if (cancelled) return;
        failures += 1;
        setStatus(failures >= UNREACHABLE_AFTER ? "unreachable" : hasSucceeded ? "reconnecting" : "connecting");
      } finally {
        if (!cancelled) timer = setTimeout(poll, POLL_INTERVAL_MS);
      }
    };
    poll();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [orderId]);

  return { events, status };
}

export default function WebhookViewer({ orderId, label, onEvent }: WebhookViewerProps) {
  const { events, status } = useWebhookEvents(orderId, onEvent);

  return (
    <div className={styles.webhookViewer}>
      <div className={styles.webhookHeader}>
        <span className={styles.webhookTitle}>
          {label || "Webhook Notifications"}
        </span>
        <span
          className={`${styles.webhookStatus} ${status === "connected" ? styles.webhookConnected : ""}`}
        >
          <span className={styles.webhookDot} />
          {status === "connected"
            ? events.length > 0
              ? "Received"
              : "Listening..."
            : status === "reconnecting"
              ? "Reconnecting..."
              : status === "unreachable"
                ? "Relay unreachable"
                : "Connecting..."}
        </span>
      </div>
      <div className={styles.webhookBody}>
        {events.length === 0 && (
          <div className={styles.webhookEmpty}>
            Waiting for webhook notifications...
          </div>
        )}
        {events.map((event, i) => (
          <div key={i} className={styles.webhookEvent}>
            <div className={styles.webhookEventHeader}>
              <span className={styles.webhookTimestamp}>
                {new Date(event.receivedAt).toLocaleTimeString()}
              </span>
            </div>
            <pre className={styles.webhookPayload}>
              {JSON.stringify(event.payload, null, 2)}
            </pre>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Extract the token string from a CIT webhook payload */
export function extractTokenFromWebhook(events: WebhookEvent[]): string | null {
  for (const event of events) {
    const p = event.payload;
    if (p?.token?.token) return p.token.token;
    if (p?.token && typeof p.token === "string") return p.token;
  }
  return null;
}
