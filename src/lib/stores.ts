/**
 * Where to get Doline Store. Since December 2026 the apps ship only through the stores: no APK or
 * installer is downloaded from this site, and the stores keep installed apps up to date.
 */
export const STORE_LINKS = {
  /** Google Play listing for com.doline.store; the referrer tags installs that came from this site. */
  android: "https://play.google.com/store/apps/details?id=com.doline.store&referrer=utm_source%3Dwebsite%26utm_medium%3Dweb%26utm_campaign%3Dstore_site",
  /** Microsoft Store listing. */
  windows: "https://apps.microsoft.com/detail/9NHKXXR3CZ3K",
} as const;

export type StorePlatform = keyof typeof STORE_LINKS;
