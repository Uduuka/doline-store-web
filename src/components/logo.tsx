import Image from "next/image";
import Link from "next/link";

/**
 * The Doline Store lockup: the app's own launcher mark (white map pin with a shop on brand blue) and
 * the name, always written "Doline Store".
 *  - "color": the blue mark, for light grounds and the dark footer.
 *  - "white": the white knockout mark, for a brand-blue ground.
 */
export function Logo({
  href = "/",
  variant = "color",
  size = 40,
  textClass = "text-[26px] text-primary",
}: {
  href?: string;
  variant?: "color" | "white";
  size?: number;
  textClass?: string;
}) {
  return (
    <Link href={href} className="flex items-center gap-2.5 no-underline">
      {variant === "color" ? (
        <Image src="/store-icon.png" alt="" width={size} height={size} className="rounded-sm" priority />
      ) : (
        <Image src="/store-mark-white.png" alt="" width={Math.round(size * (377 / 500))} height={size} priority />
      )}
      <span className={`font-display font-extrabold tracking-[-0.01em] whitespace-nowrap ${textClass}`}>Doline Store</span>
    </Link>
  );
}
