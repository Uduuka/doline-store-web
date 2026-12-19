"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";

/** The header's menu below the md breakpoint, where the inline links do not fit. */
export function MobileMenu({ links }: { links: [string, string][] }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div ref={root} className="md:hidden">
      <button
        ref={button}
        type="button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen(!open)}
        className="btn w-[46px] cursor-pointer px-0 text-primary hover:bg-surface-high"
      >
        <Icon name={open ? "close" : "menu"} size={26} strokeWidth={2.5} />
      </button>
      <div
        id="mobile-menu"
        hidden={!open}
        className="absolute inset-x-0 top-full max-h-[calc(100dvh-72px)] overflow-y-auto border-t border-outline-variant bg-ground px-6 pt-2 pb-6 shadow-card"
      >
        {links.map(([href, label]) => (
          <Link
            key={label}
            href={href}
            onClick={close}
            className="flex min-h-12 items-center border-b border-outline-variant text-base font-semibold text-ink no-underline hover:text-primary"
          >
            {label}
          </Link>
        ))}
        <Link href="/download" onClick={close} className="btn btn-primary mt-5 w-full">
          <Icon name="download" size={18} strokeWidth={2.5} /> Download
        </Link>
      </div>
    </div>
  );
}
