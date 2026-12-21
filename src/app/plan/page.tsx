import type { Metadata } from "next";
import { PlanAccount } from "@/components/plan/plan-account";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";

export const metadata: Metadata = {
  title: "Your plan",
  description: "Sign in with your Doline account to see your Doline Store plan, pay for it by mobile money and get your receipts.",
  robots: { index: false },
};

/** Paying for a plan. Everything on it needs the owner's sign-in, so it all runs in the browser. */
export default function PlanPage() {
  return (
    <div className="flex min-h-screen flex-col bg-ground print:bg-surface">
      <div className="contents print:hidden">
        <SiteHeader />
      </div>
      <main className="mx-auto w-full max-w-[720px] flex-1 px-4 pt-8 pb-24 sm:px-6 print:p-0">
        <PlanAccount />
      </main>
      <div className="print:hidden">
        <SiteFooter />
      </div>
    </div>
  );
}
