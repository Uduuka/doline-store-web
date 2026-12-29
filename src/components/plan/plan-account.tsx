"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { bringIntoView, type Choice, Note, PlanForm } from "@/components/plan/plan-form";
import { Receipt } from "@/components/plan/receipt";
import { SignIn } from "@/components/plan/sign-in";
import {
  type Account,
  accountClient,
  day,
  failureText,
  loadAccount,
  localNumber,
  money,
  type MyPlan,
  networkLabel,
  type Order,
  type Payment,
  type PaymentConfig,
  paymentConfig,
  PaymentRefused,
  paymentStatus,
  planText,
  refusalText,
  startPayment,
} from "@/lib/plan-account";
import { PLAN_LABELS } from "@/lib/pricing";

const POLL_MS = 3_000;
/** After this long with no answer, say so; the asking carries on. */
const LONG_WAIT_MS = 120_000;
/** The cloud closes a payment it has no answer for after an hour, so an older one isn't waited for. */
const RESUME_MS = 60 * 60_000;

type Checkout =
  | { step: "choosing"; error: string | null }
  | { step: "starting" }
  | { step: "waiting"; payment: Payment; since: number }
  | { step: "paid"; payment: Payment };

type Who = { id: string; email: string };

/** The page: sign in, then the plan, paying for it, and past payments. */
export function PlanAccount() {
  const [who, setWho] = useState<Who | null | undefined>(undefined); // undefined: not known yet
  const [notice, setNotice] = useState<string>();

  useEffect(() => {
    // Google's answer when signing in was refused or cancelled.
    if (new URLSearchParams(location.search).has("error") || location.hash.includes("error=")) {
      setNotice("Signing in with Google didn't work. Try again, or use your email.");
      history.replaceState(null, "", location.pathname);
    }
    const { data } = accountClient().auth.onAuthStateChange((_event, session) => {
      const now = session ? { id: session.user.id, email: session.user.email ?? "" } : null;
      // The same account's token refreshing must not reload the page under a payment.
      setWho((was) => (was && now && was.id === now.id ? was : now));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (who === undefined) return <Loading />;
  return who ? <SignedIn key={who.id} who={who} /> : <SignIn key={notice} notice={notice} />;
}

function SignedIn({ who }: { who: Who }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [config, setConfig] = useState<PaymentConfig | null>(null);
  const [unreachable, setUnreachable] = useState(false);
  const [checkout, setCheckout] = useState<Checkout>({ step: "choosing", error: null });
  const [choice, setChoice] = useState<Choice | null>(null);
  const [receipt, setReceipt] = useState<Payment | null>(null);
  const starting = useRef(false);

  const load = useCallback(async () => {
    try {
      const a = await loadAccount();
      setAccount(a);
      return a;
    } catch {
      setLoadFailed(true); // shown only when there's nothing loaded yet
      return null;
    }
  }, []);

  const askConfig = useCallback(() => {
    setUnreachable(false);
    paymentConfig().then(setConfig, () => setUnreachable(true));
  }, []);

  useEffect(() => {
    askConfig();
    load().then((a) => {
      if (!a) return;
      const p = a.plan.plan;
      // Starts in the country of the latest plan payment, even one that failed: it may be tried again.
      const country = a.payments[0]?.provider === "mpesa" ? "KE" : "UG";
      setChoice((c) => c ?? { country, plan: p === "free" ? "duka" : p, period: a.plan.period ?? "month", extraStores: a.extraStores, network: null, number: "" });
      // Reopened while a prompt is still on the phone: carry on waiting for it.
      const waiting = a.payments.find((x) => x.status === "pending" && Date.now() - Date.parse(x.created_at) < RESUME_MS);
      if (waiting) setCheckout((c) => (c.step === "choosing" ? { step: "waiting", payment: waiting, since: Date.parse(waiting.created_at) } : c));
    });
  }, [askConfig, load]);

  const waitingId = checkout.step === "waiting" ? checkout.payment.id : null;
  useEffect(() => {
    if (!waitingId) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const ask = async () => {
      // A dropped connection isn't a failed payment: keep asking.
      const p = await paymentStatus(waitingId).catch(() => null);
      if (stopped) return;
      if (p && p.status !== "pending") {
        setCheckout(p.status === "succeeded" ? { step: "paid", payment: p } : { step: "choosing", error: failureText(p.failure_reason) });
        load();
        return;
      }
      // Redraws, so a long wait shows, and what the network has said so far.
      setCheckout((c) => (c.step === "waiting" ? { ...c, payment: p ?? c.payment } : c));
      timer = setTimeout(ask, POLL_MS);
    };
    timer = setTimeout(ask, POLL_MS);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [waitingId, load]);

  const pay = async (order: Order) => {
    if (starting.current) return; // a double tap must not ask twice
    starting.current = true;
    setCheckout({ step: "starting" });
    try {
      const payment = await startPayment(order);
      if (payment.status === "pending") setCheckout({ step: "waiting", payment, since: Date.now() });
      else if (payment.status === "succeeded") setCheckout({ step: "paid", payment });
      else setCheckout({ step: "choosing", error: failureText(payment.failure_reason) });
    } catch (e) {
      setCheckout({ step: "choosing", error: refusalText(e instanceof PaymentRefused ? e.code : "server_error") });
    } finally {
      starting.current = false;
    }
    load();
  };

  const openReceipt = (p: Payment) => {
    setReceipt(p);
    window.scrollTo(0, 0);
  };

  if (receipt) return <Receipt payment={receipt} email={who.email} onClose={() => setReceipt(null)} />;
  if (!account || !choice) {
    if (!loadFailed) return <Loading />;
    return (
      <div className="card flex flex-col items-start gap-4">
        <p className="m-0">Couldn&apos;t load your plan. Check your connection.</p>
        <button type="button" className="btn btn-primary" onClick={() => location.reload()}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <span className="min-w-0 text-sm break-words text-ink-2">Signed in as {who.email}</span>
        {/* This tab only: without a scope it would sign the account out of the shop's devices too. */}
        <button type="button" className="min-h-11 text-sm font-bold text-primary" onClick={() => accountClient().auth.signOut({ scope: "local" })}>
          Sign out
        </button>
      </div>

      <Current plan={account.plan} extraStores={account.extraStores} />

      {checkout.step === "waiting" ? (
        <Waiting
          payment={checkout.payment}
          long={Date.now() - checkout.since > LONG_WAIT_MS}
          onLeave={() => {
            setCheckout({ step: "choosing", error: null });
            load();
          }}
        />
      ) : checkout.step === "paid" ? (
        <Paid payment={checkout.payment} onReceipt={() => openReceipt(checkout.payment)} onDone={() => setCheckout({ step: "choosing", error: null })} />
      ) : (
        <PlanForm
          account={account}
          choice={choice}
          onChange={(c) => {
            setChoice(c);
            if (checkout.step === "choosing" && checkout.error) setCheckout({ step: "choosing", error: null });
          }}
          config={config}
          unreachable={unreachable}
          onRetry={askConfig}
          starting={checkout.step === "starting"}
          error={checkout.step === "choosing" ? checkout.error : null}
          onPay={pay}
        />
      )}

      <Payments payments={account.payments} onReceipt={openReceipt} />
    </div>
  );
}

function Loading() {
  return (
    <p role="status" className="m-0 py-20 text-center text-ink-2">
      Loading…
    </p>
  );
}

function Current({ plan, extraStores }: { plan: MyPlan; extraStores: number }) {
  const until = plan.expires_at ? day(plan.expires_at) : null;
  const line =
    plan.plan === "free"
      ? "Free for as long as you like."
      : plan.status === "trial"
        ? `Free trial until ${until}. After that you're on Free unless you pay.`
        : plan.status === "grace"
          ? `Ended on ${until}.${plan.grace_ends_at ? ` Pay by ${day(plan.grace_ends_at)} to keep it.` : ""}`
          : until
            ? `Runs until ${until}.`
            : "No end date.";
  return (
    <section className={`flex flex-col gap-1 rounded-md p-6 ${plan.status === "grace" ? "bg-amber-c text-ink" : "bg-primary text-white"}`}>
      <span className="text-sm font-bold">Your plan</span>
      <h1 className="m-0 text-[32px] leading-tight font-extrabold">
        {PLAN_LABELS[plan.plan]}
        {extraStores > 0 ? `, ${extraStores} extra ${extraStores === 1 ? "store" : "stores"}` : ""}
      </h1>
      <p className="m-0">{line}</p>
    </section>
  );
}

function Waiting({ payment: p, long, onLeave }: { payment: Payment; long: boolean; onLeave: () => void }) {
  // The network says nobody answered, but the cloud is still making sure (plan-payments, MPESA_TIMEOUT_MINUTES).
  const checking = p.failure_reason === "timeout";
  return (
    <section ref={bringIntoView} role="status" className="card flex flex-col gap-4 sm:p-7">
      <div className="flex items-center gap-3">
        <span className="size-7 flex-none animate-spin rounded-full border-4 border-primary-container border-t-primary" aria-hidden="true" />
        <h2 className="m-0 text-2xl font-extrabold text-ink-strong">{checking ? "Checking your payment" : "Approve on your phone"}</h2>
      </div>
      {checking ? (
        <>
          <p className="m-0 leading-relaxed">
            {networkLabel(p.provider)} says nobody answered the prompt on <strong>{localNumber(p.msisdn)}</strong> for{" "}
            <strong>{money(p.amount, p.currency)}</strong>. We&apos;re making sure it wasn&apos;t paid, which takes about 10 minutes.
          </p>
          <Note>Don&apos;t pay again yet, or you could be charged twice.</Note>
        </>
      ) : (
        <>
          <p className="m-0 leading-relaxed">
            {networkLabel(p.provider)} has sent a prompt to <strong>{localNumber(p.msisdn)}</strong> for <strong>{money(p.amount, p.currency)}</strong>. Enter
            your PIN there to pay for {planText(p)}.
          </p>
          <p className="m-0 text-sm text-ink-2">No prompt yet? Check the phone is on, has signal and the number is right.</p>
        </>
      )}
      {long && !checking && <Note>Still waiting for the phone. If you approved it, it can take a few minutes. Don&apos;t pay again yet.</Note>}
      <button type="button" className="btn btn-tonal w-full" onClick={onLeave}>
        Leave it waiting
      </button>
      <p className="m-0 text-sm text-ink-2">
        {checking
          ? "If you leave, we keep checking. If it was paid, your plan changes by itself."
          : "If you leave, the payment still goes through once it's approved, and your plan changes then."}
      </p>
    </section>
  );
}

function Paid({ payment: p, onReceipt, onDone }: { payment: Payment; onReceipt: () => void; onDone: () => void }) {
  return (
    <section ref={bringIntoView} role="status" className="card flex flex-col gap-4 sm:p-7">
      <div className="flex items-center gap-3 text-success">
        <Icon name="check" size={30} strokeWidth={3} />
        <h2 className="m-0 text-2xl font-extrabold text-ink-strong">{p.simulated ? "Paid (test)" : "Paid"}</h2>
      </div>
      <p className="m-0 leading-relaxed">
        {money(p.amount, p.currency)} by {networkLabel(p.provider)}. You&apos;re on {PLAN_LABELS[p.plan]}
        {p.period_ends_at ? ` until ${day(p.period_ends_at)}` : ""}.
        {Number(p.credit) > 0 ? ` That includes extra days for ${money(p.credit, p.currency)} you hadn't used.` : ""}
      </p>
      <p className="m-0 text-sm text-ink-2">The app shows it once it&apos;s online.</p>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn btn-primary flex-1" onClick={onReceipt}>
          See receipt
        </button>
        <button type="button" className="btn btn-tonal flex-1" onClick={onDone}>
          Done
        </button>
      </div>
    </section>
  );
}

const STATUS = {
  succeeded: ["Paid", "bg-success-container text-on-success-container"],
  failed: ["Failed", "bg-error-container text-on-error-container"],
  pending: ["Waiting", "bg-primary-container text-on-primary-container"],
  unconfirmed: ["Not confirmed", "bg-amber-c text-ink"],
} as const;

function Payments({ payments, onReceipt }: { payments: Payment[]; onReceipt: (p: Payment) => void }) {
  if (!payments.length) return null;
  return (
    <section className="card flex flex-col gap-2 sm:p-7">
      <h2 className="m-0 text-2xl font-extrabold text-ink-strong">Payments</h2>
      <ul className="m-0 flex list-none flex-col p-0">
        {payments.map((p) => {
          const [label, style] = STATUS[p.status === "failed" && p.failure_reason === "unconfirmed" ? "unconfirmed" : p.status];
          return (
            <li key={p.id} className="flex flex-col gap-1 border-b border-surface-variant py-4 last:border-b-0">
              <div className="flex items-start justify-between gap-3">
                <span className="font-bold">{planText(p)}</span>
                <span className={`pill ${style}`}>{label}</span>
              </div>
              <span className="text-sm text-ink-2">
                {[money(p.amount, p.currency), networkLabel(p.provider), day(p.created_at), ...(p.simulated ? ["test"] : [])].join(" · ")}
              </span>
              {p.status === "failed" && <span className="text-sm leading-relaxed text-ink-2">{failureText(p.failure_reason)}</span>}
              {p.status === "succeeded" && (
                <button type="button" className="min-h-11 w-fit text-sm font-bold text-primary" onClick={() => onReceipt(p)}>
                  Receipt
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
