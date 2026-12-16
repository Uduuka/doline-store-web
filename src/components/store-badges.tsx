/* eslint-disable @next/next/no-img-element -- the badges are the stores' own images, served by them */
import { STORE_LINKS } from "@/lib/stores";

/**
 * The official store badges: Google's "Get it on Google Play" and Microsoft's "Download from
 * the Microsoft Store". Both images are the stores' own, served by them, as their badge pages give them:
 * neither store allows redrawing or recolouring its badge.
 *
 * Google's PNG (646 x 250) has clear space built in, so its visible badge is about 74% of the
 * image's height; Microsoft's SVG (161 x 44) has none. [height] is the visible height both share.
 */
const PLAY_BADGE = "https://play.google.com/intl/en_us/badges/static/images/badges/en_badge_web_generic.png";
const MICROSOFT_BADGE = "https://get.microsoft.com/images/en-us%20dark.svg";
const PLAY_VISIBLE = 0.74;

const linkClass =
  "inline-flex shrink-0 items-center rounded-md transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function GooglePlayBadge({ height = 48 }: { height?: number }) {
  const img = Math.round(height / PLAY_VISIBLE);
  return (
    <a href={STORE_LINKS.android} target="_blank" rel="noopener" aria-label="Get Doline Store on Google Play" className={linkClass}>
      {/* Negative margins take back the PNG's built-in clear space, so both badges line up. */}
      <img
        src={PLAY_BADGE}
        alt="Get it on Google Play"
        width={Math.round((img * 646) / 250)}
        height={img}
        style={{ height: img, width: "auto", margin: `${-(img - height) / 2}px ${-Math.round(img * 0.035)}px` }}
      />
    </a>
  );
}

export function MicrosoftStoreBadge({ height = 48 }: { height?: number }) {
  return (
    <a href={STORE_LINKS.windows} target="_blank" rel="noopener" aria-label="Get Doline Store from the Microsoft Store" className={linkClass}>
      <img src={MICROSOFT_BADGE} alt="Download from the Microsoft Store" width={Math.round((height * 161) / 44)} height={height} style={{ height, width: "auto" }} />
    </a>
  );
}

/** Both badges side by side, wrapping on narrow screens. */
export function StoreBadges({ height = 48, className = "" }: { height?: number; className?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      <GooglePlayBadge height={height} />
      <MicrosoftStoreBadge height={height} />
    </div>
  );
}
