import type { Database } from "@/lib/database.types";
import { publicClient } from "@/lib/supabase";

/**
 * The plans Doline Store sells. What each one allows comes from the cloud's public
 * `plan_limits` table — the same rows the Android and desktop apps read — so a limit changed
 * there shows here without a release.
 *
 * Prices come from the same rows (`monthly_price`, `extra_store_price`, `currency`), the one
 * place they're kept: the website and the apps read them there too, so a price changed in the
 * table shows everywhere without a release.
 */
export type PlanCode = "free" | "duka" | "business" | "chain";

/** A year costs this many months. */
export const MONTHS_PER_YEAR_PRICE = 10;
export const TRIAL_DAYS = 14;
export const ONLINE_ORDER_FEE_PERCENT = 0.5;

export const PLAN_LABELS: Record<PlanCode, string> = { free: "Free", duka: "Duka", business: "Business", chain: "Enterprise" };
export const PLAN_TAGLINES: Record<PlanCode, string> = {
  free: "Get your shop organised",
  duka: "One shop with a few helpers",
  business: "A busy shop, or two",
  chain: "A chain of stores",
};

type LimitsRow = Database["public"]["Tables"]["plan_limits"]["Row"];

export type Plan = {
  code: PlanCode;
  label: string;
  tagline: string;
  monthly: number;
  yearly: number;
  currency: string;
  extraStore: number | null;
  /** The lines every card shows, in the same order on each plan. */
  highlights: Feature[];
  /** The rest, folded under "More features". */
  more: Feature[];
};

export type Feature = { text: string; included: boolean };

const n = (v: number | null | undefined, unit: string, unlimited = "Unlimited") =>
  v == null ? `${unlimited} ${unit}` : `${v.toLocaleString("en-US")} ${unit}`;

const count = (v: number, unit: string) => `${v.toLocaleString("en-US")} ${unit}${v === 1 ? "" : "s"}`;

function highlights(r: LimitsRow): Feature[] {
  const devices = r.devices == null ? "unlimited devices" : r.devices_per_store ? `${count(r.devices, "device")} each` : count(r.devices, "device");
  return [
    { text: `${count(r.stores ?? 0, "store")}, ${devices}`, included: true },
    { text: n(r.items, "items"), included: true },
    r.staff === 0 ? { text: "No staff accounts", included: false } : { text: n(r.staff, "staff"), included: true },
    r.marketplace ? { text: n(r.listings, "DolineMarket listings"), included: true } : { text: "No DolineMarket listings", included: false },
    { text: n(r.lilli_messages, "Lilli messages a month"), included: true },
  ];
}

function more(r: LimitsRow, code: PlanCode, extraStore: number | null, currency: string): Feature[] {
  const f: string[] = [];
  if (code === "chain" && extraStore) f.push(`Extra stores: ${currency} ${extraStore.toLocaleString("en-US")} a month each`);
  f.push(n(r.suppliers, "suppliers"));
  if (r.staff !== 0) f.push(r.staff_permissions === "presets" ? "Ready-made staff roles" : r.staff_permissions === "custom" ? "Custom staff permissions" : "Store admins");
  f.push(r.report_days == null ? "Full report history" : `Last ${r.report_days} days of reports`);
  if (r.featured_listings) f.push("Featured listings");
  if (r.promotions) f.push("Promotions and discounts");
  if (r.pdf_export) f.push("PDF reports");
  if (r.combined_reports) f.push("Combined reports across stores");
  if (r.report_email_frequency !== "none") {
    const who = r.email_recipients == null ? "unlimited people" : `${r.email_recipients} ${r.email_recipients === 1 ? "person" : "people"}`;
    f.push(`${titleFreq(r.report_email_frequency)} report emails to ${who}`);
  }
  if (r.log_days !== 0) f.push(r.log_days == null ? "Unlimited activity log" : `${r.log_days === 365 ? "1-year" : `${r.log_days}-day`} activity log`);
  f.push(code === "free" ? "Daily backup" : "Continuous backup");
  return f.map((text) => ({ text, included: true }));
}

function titleFreq(f: string) {
  return f.charAt(0).toUpperCase() + f.slice(1);
}

/** Every plan, smallest first, from the cloud. Public data: read with the anonymous key. */
export async function getPlans(): Promise<Plan[]> {
  const { data, error } = await publicClient().from("plan_limits").select("*").order("rank");
  if (error || !data?.length) return [];
  return (data as LimitsRow[]).map((r) => {
    const code = r.plan as PlanCode;
    const currency = r.currency;
    const monthly = Number(r.monthly_price);
    const extraStore = r.extra_store_price == null ? null : Number(r.extra_store_price);
    return {
      code,
      label: PLAN_LABELS[code] ?? r.plan,
      tagline: PLAN_TAGLINES[code] ?? "",
      monthly,
      yearly: monthly * MONTHS_PER_YEAR_PRICE,
      currency,
      extraStore,
      highlights: highlights(r),
      more: more(r, code, extraStore, currency),
    };
  });
}
