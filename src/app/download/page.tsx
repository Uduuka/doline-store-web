import type { Metadata } from "next";
import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { PlatformHint } from "@/components/platform-hint";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { STORE_LINKS, type StorePlatform } from "@/lib/stores";

export const metadata: Metadata = {
  title: "Download",
  description: "Get Doline Store free on Google Play for Android and on the Microsoft Store for Windows.",
};

const PLATFORMS: { key: StorePlatform; label: string; icon: IconName; needs: string; store: string; cta: string }[] = [
  { key: "android", label: "Android", icon: "phone", needs: "Phones and tablets", store: "Google Play", cta: "Get it on Google Play" },
  { key: "windows", label: "Windows", icon: "desktop", needs: "Windows 10 and 11 computers", store: "the Microsoft Store", cta: "Get it from Microsoft" },
];

export default function DownloadPage() {
  return (
    <div className="min-h-screen bg-ground">
      <SiteHeader />
      <main className="mx-auto flex max-w-[960px] flex-col gap-10 px-4 pt-12 pb-24 sm:px-6">
        <header className="flex flex-col gap-4">
          <span className="eyebrow">DOWNLOAD</span>
          <h1 className="m-0 text-[clamp(34px,5vw,52px)] leading-[1.05] font-extrabold text-ink-strong">Get Doline Store</h1>
          <p className="m-0 max-w-[38em] text-lg leading-relaxed text-ink-2">
            <strong className="text-ink">Free to download and free to use.</strong> You only pay for the paid services listed under{" "}
            <Link href="/#pricing" className="font-bold text-primary">
              Pricing
            </Link>
            , and only if you choose them.
          </p>
          <PlatformHint />
        </header>

        <div className="grid gap-4 md:grid-cols-2">
          {PLATFORMS.map((p) => (
            <PlatformCard key={p.key} label={p.label} icon={p.icon} needs={p.needs} store={p.store} cta={p.cta} href={STORE_LINKS[p.key]} />
          ))}
        </div>

        <section className="flex flex-col gap-4 rounded-md bg-surface p-6 sm:p-8">
          <h2 className="m-0 text-[24px] font-extrabold">Installing</h2>
          <ol className="m-0 flex list-decimal flex-col gap-3 pl-6 text-base leading-relaxed">
            <li>
              Tap <strong>Get it on Google Play</strong> on your Android phone or tablet, or <strong>Get it from Microsoft</strong> on your Windows
              computer. You can also search for <strong>Doline Store</strong> in either store.
            </li>
            <li>
              Tap <strong>Install</strong> (or <strong>Get</strong>), then open Doline Store and create your account or sign in.
            </li>
          </ol>
          <p className="m-0 text-[15px] leading-relaxed text-ink-2">
            The store keeps the app up to date for you. New to the app? The{" "}
            <Link href="/docs" className="font-bold text-primary">
              user manual
            </Link>{" "}
            walks through every screen.
          </p>
        </section>

        <p className="m-0 text-[15px] text-ink-2">
          Want to know what changed?{" "}
          <Link href="/whats-new" className="font-bold text-primary">
            See what&apos;s new
          </Link>
          .
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}

function PlatformCard({ label, icon, needs, store, cta, href }: { label: string; icon: IconName; needs: string; store: string; cta: string; href: string }) {
  return (
    <section className="flex flex-col gap-5 rounded-md bg-surface p-6 sm:p-7">
      <div className="flex items-center gap-4">
        <span className="flex h-[52px] w-[52px] items-center justify-center rounded-sm bg-primary-container text-primary">
          <Icon name={icon} size={26} />
        </span>
        <div className="flex flex-col">
          <h2 className="m-0 text-[22px] font-extrabold">{label}</h2>
          <span className="text-[14px] text-ink-2">{needs}</span>
        </div>
      </div>
      <p className="m-0 text-[15px] text-ink-2">Free on {store}.</p>
      <div className="mt-auto flex flex-wrap gap-3">
        <a href={href} target="_blank" rel="noopener" className="btn btn-primary h-[52px] px-6 text-base" style={{ letterSpacing: 1 }}>
          <Icon name="download" size={20} strokeWidth={2.5} /> {cta}
        </a>
      </div>
    </section>
  );
}
