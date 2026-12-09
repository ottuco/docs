import React, { useReducer, useCallback, useEffect, useMemo, useRef } from "react";
import Icon from "@mdi/react";
import { mdiArrowRight, mdiCheck, mdiAlertCircleOutline, mdiChevronDown, mdiOpenInNew } from "@mdi/js";
import {
  ACTIVE_CONNECT,
  callPaymentMethods,
  createSandboxSession,
  extractPgCodes,
} from "@site/src/utils/sandbox";
import { AUTOPAY_PLUGIN as PLUGIN, buildAutoPayRequest } from "@site/src/utils/autoPayRequest";
import { createDemoCallbacks } from "@site/src/utils/checkoutSdk";
import ApiPanel from "@site/src/components/ApiPanel";
import CheckoutSDKEmbed from "@site/src/components/CheckoutSDKEmbed";
import { ZoomImage } from "@site/src/components/Lightbox";
import Admonition from "@theme/Admonition";
import { useWebhookEvents, type WebhookEvent } from "@site/src/components/RecurringDemo/WebhookViewer";
import styles from "@site/src/components/RecurringDemo/styles.module.css";
import own from "./styles.module.css";
import {
  sampleCancelResponse,
  sampleCreateResponse,
  samplePageLink,
  sampleSubscription,
  sampleWebhook,
} from "./samples";

const POLL_MS = 5000;
const MAX_POLLS = 60;
const SUBSCRIPTIONS = "/b/pbl/v2/subscriptions";

const STEPS = [
  { num: 1, title: "Create the subscription", subtitle: "POST /b/checkout/v1/pymt-txn/" },
  { num: 2, title: "Your customer pays the first charge", subtitle: "Checkout SDK · test card" },
  { num: 3, title: "The webhook arrives", subtitle: "Your webhook_url" },
  { num: 4, title: "Retrieve the subscription", subtitle: "GET /b/pbl/v2/subscriptions/{id}/" },
  { num: 5, title: "Open the customer's page", subtitle: "GET …/page-link/" },
  { num: 6, title: "Finish, or see how cancellation works", subtitle: "POST …/cancel/ · optional" },
];

const COMPLETE = STEPS.length + 1;

// Short code boxes: the panel shares the screen with the text beside it.
const CODE_HEIGHT = "170px";

interface State {
  step: number; // 0 = idle, 1..6 = active step, 7 = complete
  busy: boolean;
  error?: string;
  rawError?: string;
  showRaw?: boolean;
  sample?: boolean; // walk-through with sample responses, no live calls
  orderId: string;
  customerId: string;
  pgCodes: string[];
  createReq?: any;
  createRes?: any;
  subscriptionId?: string;
  webhook?: any;
  sub?: any;
  polls: number;
  link?: any;
  cancelReq?: any;
  cancelRes?: any;
  expanded: Set<number>;
}

type Action =
  | { type: "SET"; patch: Partial<State> }
  | { type: "TOGGLE"; num: number }
  | { type: "RESET" };

const initialState: State = {
  step: 0,
  busy: false,
  orderId: "",
  customerId: "",
  pgCodes: [],
  polls: 0,
  expanded: new Set(),
};

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "SET":
      return { ...state, ...action.patch };
    case "TOGGLE": {
      const expanded = new Set(state.expanded);
      if (expanded.has(action.num)) expanded.delete(action.num);
      else expanded.add(action.num);
      return { ...state, expanded };
    }
    case "RESET":
      return { ...initialState, expanded: new Set() };
  }
}

async function connectCall(
  method: "GET" | "POST",
  path: string,
  options: { body?: unknown; headers?: Record<string, string>; keepalive?: boolean } = {},
): Promise<any> {
  const response = await fetch(`${ACTIVE_CONNECT.connectBaseUrl}${path}`, {
    method,
    headers: {
      Authorization: `Api-Key ${ACTIVE_CONNECT.connectApiKey}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
    keepalive: options.keepalive,
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`${method} ${path} failed (${response.status}): ${text || response.statusText}`);
  }
  return JSON.parse(text);
}

/** The body a step sent: folded, so the response stays on the screen. */
function RequestFold({ body }: { body: unknown }) {
  return (
    <details className={own.fold}>
      <summary>Request body</summary>
      <ApiPanel label="JSON" data={body} maxHeight={CODE_HEIGHT} className={own.foldPanel} />
    </details>
  );
}

/** A key to point at in a response: its name and the value it holds. */
type Key = [name: string, value: unknown];

/**
 * A response with the lines that hold the step's keys highlighted, opened
 * scrolled to the first one, so the reader lands on the value to keep
 * (Dacian's final review, #161111 R30; the same highlight as the API
 * Reference's "Set up prerequisites" dialog). A key with no value is skipped.
 */
function KeyedPanel({ label, data, keys }: { label: string; data: unknown; keys: Key[] }) {
  const { text, marked } = useMemo(() => {
    const printed = JSON.stringify(data, null, 2) ?? "";
    const wanted = keys
      .filter(([, value]) => value !== undefined && value !== null && value !== "")
      .map(([name, value]) => `${JSON.stringify(name)}: ${JSON.stringify(value)}`);
    const lines = printed.split("\n");
    return {
      text: printed,
      marked: lines.map((line) => wanted.includes(line.trim().replace(/,$/, ""))),
    };
  }, [data, keys]);
  return <ApiPanel label={label} data={text} marked={marked} scrollToMarked maxHeight={CODE_HEIGHT} />;
}

/**
 * The payment webhook as it reaches the demo's relay, in the same panel as
 * the responses (#161111 R31). Until it arrives, a line says the demo is
 * listening.
 */
function LiveWebhook({
  orderId,
  keys,
  onEvent,
}: {
  orderId: string;
  keys: Key[];
  onEvent: (event: WebhookEvent) => void;
}) {
  const { events, status } = useWebhookEvents(orderId, onEvent);
  const latest = events[events.length - 1];
  if (latest) return <KeyedPanel label="Payment webhook" data={latest.payload} keys={keys} />;
  if (status === "unreachable") {
    return (
      <p className={own.listening} role="status">
        The demo cannot reach its webhook relay, so it cannot show the webhook here. Ottu still sends it
        to the <code>webhook_url</code>. You can continue: the next steps read the subscription directly.
      </p>
    );
  }
  return (
    <p className={own.listening} role="status">
      <span className={styles.spinner} />{" "}
      {status === "connected"
        ? "Waiting for the payment webhook..."
        : status === "reconnecting"
          ? "Reconnecting to the webhook relay..."
          : "Connecting to the webhook relay..."}
    </p>
  );
}

export default function AutoPayDemoInner() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const set = useCallback((patch: Partial<State>) => dispatch({ type: "SET", patch }), []);
  const mounted = useRef(true);
  // The subscription this run created and has not canceled. A ref, so the unmount and pagehide handlers see the current value.
  const liveSubscription = useRef<string | undefined>(undefined);

  // Each run leaves a monthly subscription on the sandbox merchant. Cancel it immediately, best effort.
  const cleanUp = useCallback(() => {
    const id = liveSubscription.current;
    if (!id) return;
    liveSubscription.current = undefined;
    connectCall("POST", `${SUBSCRIPTIONS}/${id}/cancel/`, {
      body: { mode: "immediate" },
      headers: { "Idempotency-Key": crypto.randomUUID() },
      keepalive: true, // lets the request outlive a page unload
    }).catch((err) => console.warn("AutoPay demo: could not cancel the demo subscription", err));
  }, []);

  useEffect(() => {
    mounted.current = true;
    window.addEventListener("pagehide", cleanUp);
    return () => {
      mounted.current = false;
      window.removeEventListener("pagehide", cleanUp);
      cleanUp();
    };
  }, [cleanUp]);

  const restart = useCallback(() => {
    cleanUp();
    dispatch({ type: "RESET" });
  }, [cleanUp]);

  const fail = useCallback(
    (err: unknown) => {
      if (mounted.current) set({ error: err instanceof Error ? err.message : "Something went wrong", busy: false });
    },
    [set],
  );

  // Bring the active step into view if it left the screen: the panel keeps its
  // place, so most steps need no scroll at all.
  useEffect(() => {
    if (state.step < 2) return;
    const timer = setTimeout(() => {
      const target = state.step === COMPLETE ? "[data-autopay-complete]" : `[data-autopay-step="${state.step}"]`;
      document.querySelector(target)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 150);
    return () => clearTimeout(timer);
  }, [state.step]);

  // Step 1: find an auto-debit gateway, then create the subscription.
  const start = useCallback(async () => {
    const orderId = `demo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const customerId = `cust_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    dispatch({ type: "RESET" });
    set({ step: 1, busy: true, orderId, customerId });
    try {
      const methods = await callPaymentMethods({
        plugin: PLUGIN,
        currencies: ["KWD"],
        auto_debit: true,
        type: "sandbox",
        tags: ["subscriptions"],
      });
      const pgCodes = extractPgCodes(methods);
      if (pgCodes.length === 0) {
        throw new Error("No auto-debit connector is enabled for the demo merchant.");
      }
      const createReq = buildAutoPayRequest(orderId, customerId, pgCodes);
      const { type, pg_codes, ...extra } = createReq;
      const createRes = await createSandboxSession({ type, pg_codes, extra });
      const subscriptionId = (createRes as any).extra?.autopay?.subscription_id;
      liveSubscription.current = subscriptionId;
      set({ busy: false, pgCodes, createReq, createRes, subscriptionId });
    } catch (err) {
      // Any create failure ends here with a plain message; the raw response stays visible below it.
      if (mounted.current) {
        set({
          busy: false,
          error: "The sandbox can't create a test subscription right now. Try again later.",
          rawError: err instanceof Error ? err.message : String(err),
        });
      }
    }
  }, [set]);

  // Fallback when the sandbox cannot create a subscription: walk through with labeled sample responses.
  const startSample = useCallback(() => {
    const orderId = "demo-order-1001";
    const createReq = buildAutoPayRequest(orderId, "cust_sample", ["<TOKENIZABLE_PG_CODE>"]);
    dispatch({ type: "RESET" });
    set({
      sample: true,
      step: 1,
      orderId,
      createReq,
      createRes: sampleCreateResponse,
      subscriptionId: sampleSubscription.subscription_id,
    });
  }, [set]);

  const sdkCallbacks = useMemo(() => createDemoCallbacks(() => set({ step: 3 })), [set]);

  // Step 4: retrieve now, then poll while the subscription is still pending_setup.
  const status: string | undefined = state.sub?.status;
  useEffect(() => {
    if (state.step !== 4 || !state.subscriptionId) return;
    if (state.sample) {
      if (!state.sub) set({ sub: sampleSubscription });
      return;
    }
    if (status && status !== "pending_setup") return;
    if (state.polls >= MAX_POLLS) return;
    const timer = setTimeout(
      async () => {
        try {
          const sub = await connectCall("GET", `${SUBSCRIPTIONS}/${state.subscriptionId}/`);
          if (mounted.current) set({ sub, polls: state.polls + 1 });
        } catch (err) {
          fail(err);
        }
      },
      state.polls === 0 ? 0 : POLL_MS,
    );
    return () => clearTimeout(timer);
  }, [state.step, state.subscriptionId, state.polls, state.sample, state.sub, status, set, fail]);

  // Step 5: read the customer's page link (does not rotate it).
  const getPageLink = useCallback(async () => {
    if (state.sample) {
      set({ step: 5, link: samplePageLink });
      return;
    }
    set({ step: 5, busy: true });
    try {
      const link = await connectCall("GET", `${SUBSCRIPTIONS}/${state.subscriptionId}/page-link/`);
      set({ busy: false, link });
    } catch (err) {
      fail(err);
    }
  }, [state.subscriptionId, state.sample, set, fail]);

  // Step 6: at_period_end needs an active or trialing subscription. A pending_setup one only accepts immediate.
  const cancelDemo = useCallback(async () => {
    const cancelReq = { mode: state.sub?.status === "active" || state.sub?.status === "trialing" ? "at_period_end" : "immediate" };
    if (state.sample) {
      set({ cancelReq: { mode: "at_period_end" }, cancelRes: sampleCancelResponse });
      return;
    }
    set({ busy: true, cancelReq });
    try {
      const cancelRes = await connectCall("POST", `${SUBSCRIPTIONS}/${state.subscriptionId}/cancel/`, {
        body: cancelReq,
        headers: { "Idempotency-Key": crypto.randomUUID() },
      });
      if (cancelReq.mode === "immediate") liveSubscription.current = undefined;
      set({ busy: false, cancelRes });
    } catch (err) {
      fail(err);
    }
  }, [state.subscriptionId, state.sample, state.sub?.status, set, fail]);

  const sampleNote = state.sample ? (
    <p className={styles.cardDescription}>
      <strong>Sample response — not from a live call.</strong>
    </p>
  ) : null;

  // The step's main action: full width, so it reads as the way on (#161111 R32).
  const next = (step: number) => (
    <button className={`${styles.primaryBtn} ${own.next}`} onClick={() => set({ step })}>
      Continue <Icon path={mdiArrowRight} size={0.7} />
    </button>
  );

  const renderBody = (num: number) => {
    switch (num) {
      case 1:
        return (
          <>
            {state.busy && (
              <div className={styles.actions}>
                <button className={styles.primaryBtn} disabled>
                  <span className={styles.spinner} /> Creating the subscription...
                </button>
              </div>
            )}
            {state.createReq && (
              <>
                {sampleNote}
                <RequestFold body={state.createReq} />
                <p className={styles.cardDescription}>
                  Store <code>extra.autopay.subscription_id</code>: it is your handle on the subscription.
                  The subscription starts in <code>pending_setup</code> until the customer pays.
                </p>
                <KeyedPanel
                  label="Response 201"
                  data={state.createRes}
                  keys={[["subscription_id", state.subscriptionId]]}
                />
                {state.step === 1 && <div className={styles.actions}>{next(2)}</div>}
              </>
            )}
          </>
        );

      case 2:
        if (state.sample) {
          return (
            <>
              <p className={styles.cardDescription}>
                <strong>What happens here.</strong> Your customer opens Ottu's checkout page, enters a card and pays the first charge. Ottu then sends the webhook in the next step. See{" "}
                <a href="#what-your-customer-sees">what your customer sees</a>.
              </p>
              {state.step === 2 && <div className={styles.actions}>{next(3)}</div>}
            </>
          );
        }
        return state.step === 2 ? (
          <>
            <Admonition type="info" title="How to pay">
              Choose <strong>Ottu Sandbox</strong> and press <strong>Pay</strong>. In the card form, press{" "}
              <strong>Use test card</strong>, then <strong>Pay</strong>, and <strong>Approve</strong> the 3-D Secure step.
            </Admonition>
            <CheckoutSDKEmbed
              sessionId={state.createRes.session_id}
              callbacks={sdkCallbacks}
              setupPreload={state.createRes.sdk_setup_preload_payload}
            />
          </>
        ) : (
          <p className={styles.cardDescription}>The first charge was paid in the Checkout SDK.</p>
        );

      case 3: {
        const webhookKeys: Key[] = [["subscription_id", state.subscriptionId]];
        return (
          <>
            {state.sample && sampleNote}
            <p className={styles.cardDescription}>
              This is "payment received", not "subscription active". Give access when{" "}
              <code>subscription.activated</code> arrives. The <code>autopay</code> block can be missing, so do
              not grant access from it. See{" "}
              <a href="#first-payment-and-activation">First payment and activation</a> for how to match this
              webhook to your subscription.
            </p>
            {state.sample ? (
              <KeyedPanel label="Payment webhook" data={sampleWebhook} keys={webhookKeys} />
            ) : state.webhook ? (
              // Reopened after the step: the webhook it received, no new listener.
              <KeyedPanel label="Payment webhook" data={state.webhook} keys={webhookKeys} />
            ) : (
              <LiveWebhook
                orderId={state.orderId}
                keys={webhookKeys}
                onEvent={(event) => set({ webhook: event.payload })}
              />
            )}
            {state.step === 3 && <div className={styles.actions}>{next(4)}</div>}
          </>
        );
      }

      case 4: {
        const pending = !status || status === "pending_setup";
        return (
          <>
            {state.sub && sampleNote}
            {state.sub &&
              (state.sample ||
                (state.webhook?.extra?.autopay?.subscription_id &&
                  state.webhook.extra.autopay.subscription_id === state.sub.subscription_id)) && (
                <p className={styles.cardDescription}>
                  The webhook's <code>extra.autopay.subscription_id</code> equals this subscription's <code>subscription_id</code>.
                </p>
              )}
            <p className={styles.cardDescription}>
              {pending ? (
                <>
                  <strong><code>pending_setup</code> is normal right after payment.</strong> You do not have to wait:
                  the next steps work while the subscription is <code>pending_setup</code>. See{" "}
                  <a href="#first-payment-and-activation">First payment and activation</a>.{" "}
                  {state.polls >= MAX_POLLS ? "Polling stopped; check again below." : "This page checks every 5 seconds."}
                </>
              ) : (
                <>
                  Status is <code>{status}</code>: Ottu confirmed the first payment.
                </>
              )}
            </p>
            {state.sub && (
              <KeyedPanel
                label="Response 200"
                data={state.sub}
                keys={[
                  ["subscription_id", state.sub.subscription_id],
                  ["status", state.sub.status],
                ]}
              />
            )}
            {state.step === 4 && (
              <div className={styles.actions}>
                {pending && state.polls >= MAX_POLLS && (
                  <button className={styles.secondaryBtn} onClick={() => set({ polls: 0 })}>Check again</button>
                )}
                <button className={`${styles.primaryBtn} ${own.next}`} onClick={getPageLink}>
                  {pending ? "Continue without waiting" : "Continue"} <Icon path={mdiArrowRight} size={0.7} />
                </button>
              </div>
            )}
          </>
        );
      }

      case 5:
        return (
          <>
            {state.link && (
              <>
                {sampleNote}
                <p className={styles.cardDescription}>
                  <code>page_url</code> is your customer's private self-service page. The link is the
                  credential, so you deliver it to your customer yourself. Ottu's emails also link to this page.
                </p>
                <KeyedPanel label="Response 200" data={state.link} keys={[["page_url", state.link.page_url]]} />
                {/* Ottu's page refuses to be framed by another site
                    (frame-ancestors 'self'), so the demo shows what it looks
                    like and the button opens the real one (#161111 R13). */}
                <figure className={own.pagePreview}>
                  <ZoomImage
                    src="/img/developers/autopay/self-service-page.png"
                    alt="The customer's self-service page: subscription summary, saved card and payment history"
                    className={own.pageTop}
                  />
                  <figcaption>
                    {state.sample
                      ? "What your customer sees at page_url."
                      : "What your customer sees at page_url. Open it to see this subscription's own page."}
                  </figcaption>
                </figure>
                <div className={styles.actions}>
                  {!state.sample && (
                  <a
                    className={styles.secondaryBtn}
                    href={state.link.page_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ textDecoration: "none" }}
                  >
                    Open the customer page <Icon path={mdiOpenInNew} size={0.6} />
                  </a>
                  )}
                  {state.step === 5 && next(6)}
                </div>
              </>
            )}
          </>
        );

      case 6: {
        const canSchedule = status === "active" || status === "trialing";
        return (
          <>
            {state.step === 6 && !state.cancelRes && (
              <p className={styles.cardDescription}>
                {state.sample ? "Choose how to end this walk-through." : "Your test subscription is created. Choose how to end the demo."}
                {!state.sample && (
                  <>
                    <br />
                    <strong>Finish here:</strong> the demo cancels its own test subscription when you leave the page or restart.
                  </>
                )}
                <br />
                <strong>See how cancellation works:</strong>{" "}
                {canSchedule ? (
                  <>
                    the demo sends <code>mode: "at_period_end"</code>. The status stays <code>{status}</code>,
                    the customer keeps access until the period ends, and <code>cancellation.at_period_end</code> becomes{" "}
                    <code>true</code>. Then Ottu cancels the subscription and charges nothing more.
                  </>
                ) : (
                  <>
                    <code>at_period_end</code> is refused while the status is <code>{status ?? "pending_setup"}</code>{" "}
                    (<code>422 invalid_transition</code>), so the demo sends <code>mode: "immediate"</code>. The
                    subscription becomes <code>canceled</code> at once.
                  </>
                )}
              </p>
            )}
            {state.cancelRes && sampleNote}
            {state.cancelReq && (
              <RequestFold body={state.cancelReq} />
            )}
            {state.cancelRes && (
              <p className={styles.cardDescription}>
                {state.cancelRes.cancellation?.at_period_end ? (
                  <>
                    The status stays <code>{state.cancelRes.status}</code> and{" "}
                    <code>cancellation.at_period_end</code> is <code>true</code>: your customer keeps access until
                    the period ends, then Ottu cancels and charges nothing more.
                  </>
                ) : (
                  <>
                    The status is <code>{state.cancelRes.status}</code>: billing stopped at once.
                  </>
                )}
              </p>
            )}
            {state.cancelRes && (
              <KeyedPanel
                label="Response 200"
                data={state.cancelRes}
                keys={[
                  ["status", state.cancelRes.status],
                  ["at_period_end", state.cancelRes.cancellation?.at_period_end || undefined],
                ]}
              />
            )}
            {state.step === 6 && (
              <div className={styles.actions}>
                {!state.cancelRes && (
                  <button className={styles.secondaryBtn} onClick={cancelDemo} disabled={state.busy}>
                    {state.busy ? "Cancelling..." : "See how cancellation works"}
                  </button>
                )}
                <button
                  className={`${styles.primaryBtn} ${own.next}`}
                  onClick={() => set({ step: COMPLETE })}
                  disabled={state.busy}
                >
                  {state.cancelRes ? "Finish" : "Finish here"} <Icon path={mdiArrowRight} size={0.7} />
                </button>
              </div>
            )}
          </>
        );
      }

      default:
        return null;
    }
  };

  const errorBox = state.error ? (
    <div className={own.error} role="alert">
      <p className={own.errorText}>
        <Icon path={mdiAlertCircleOutline} size={0.8} /> {state.error}
      </p>
      {state.rawError && state.showRaw && <pre className={own.errorRaw}>{state.rawError}</pre>}
      <div className={own.errorActions}>
        {state.rawError && (
          <>
            <button className={styles.primaryBtn} onClick={startSample}>
              Walk through with sample responses
            </button>
            <button className={styles.secondaryBtn} onClick={() => set({ showRaw: !state.showRaw })}>
              {state.showRaw ? "Hide response" : "Show response"}
            </button>
          </>
        )}
      </div>
    </div>
  ) : null;

  // One panel from start to end: the steps are listed before Start, each opens
  // in its place, and the header holds Start or Restart (#161111 R23).
  return (
    <div className={own.demo}>
      <div className={own.top}>
        <span className={own.title}>Try an AutoPay subscription</span>
        {state.step === 0 ? (
          <button className={own.startBtn} onClick={start}>
            Start demo
          </button>
        ) : (
          <button className={own.restartBtn} onClick={restart}>
            Restart
          </button>
        )}
      </div>
      <ol className={own.steps}>
        {STEPS.map(({ num, title, subtitle }) => {
          const isDone = state.step > num;
          const isActive = state.step === num;
          const isExpanded = isDone && state.expanded.has(num);
          const head = (
            <>
              <span className={own.dot} data-state={isDone ? "done" : isActive ? "active" : "pending"}>
                {isDone ? <Icon path={mdiCheck} size={0.6} /> : num}
              </span>
              <span className={own.stepText}>
                <span className={own.stepTitle}>{title}</span>
                {/* A done, closed step is its title only: the panel stays short. */}
                {(!isDone || isExpanded) && <span className={own.stepSubtitle}>{subtitle}</span>}
              </span>
              {isDone && (
                <Icon path={mdiChevronDown} size={0.75} className={own.chevron} style={{ transform: isExpanded ? "rotate(180deg)" : undefined }} />
              )}
            </>
          );
          return (
            <li key={num} className={own.step} data-autopay-step={num}>
              {isDone ? (
                <button type="button" className={own.stepHead} aria-expanded={isExpanded} onClick={() => dispatch({ type: "TOGGLE", num })}>
                  {head}
                </button>
              ) : (
                <div className={own.stepHead} aria-current={isActive ? "step" : undefined}>
                  {head}
                </div>
              )}
              {(isActive || isExpanded) && (
                <div className={own.stepBody}>
                  {isActive && errorBox ? errorBox : renderBody(num)}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {state.step === COMPLETE && (
        <div className={own.complete} data-autopay-complete>
          <span className={own.completeTitle}>Journey complete</span>
          <p>
            {state.sample
              ? "This walk-through showed how you create a subscription, how your customer pays its first charge, and how you read its status and customer page link."
              : "You created a subscription, paid its first charge, and read its status and customer page link."}{" "}
            From here Ottu bills each cycle, retries failed charges and emails the customer.
          </p>
        </div>
      )}
    </div>
  );
}
