import type { Locale } from "@/lib/i18n/config";
import { fetchContent } from "@/sanity/lib/fetch";
import { type SizedImage, toSizedImage } from "@/sanity/lib/image";

import { LAUNCH_AT_QUERY, LAUNCH_STILLS_QUERY } from "./queries";
import { toLaunchAt } from "./read";

/**
 * The launch date for the splash page, published content only. Unlike the proxy's read (`getLaunchAt`) this goes
 * through the page cache, which Sanity Live refreshes when the date is edited, so the page stays static.
 */
export async function getLaunchDate(lang: Locale): Promise<Date | null> {
  return toLaunchAt(await fetchContent(LAUNCH_AT_QUERY, lang, {}, { draft: false }));
}

const STILL_WIDTH = 2000;

/** The stills for the splash page's background, published only; empty when the editors added none. */
export async function getLaunchStills(lang: Locale): Promise<SizedImage[]> {
  const stills = await fetchContent(LAUNCH_STILLS_QUERY, lang, {}, { draft: false });
  return (stills ?? []).flatMap((still) => toSizedImage(still, STILL_WIDTH) ?? []);
}
