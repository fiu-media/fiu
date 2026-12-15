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
/** Portrait stills are only drawn on phones, whose screens are at most about 1320 device pixels wide. */
const PORTRAIT_STILL_WIDTH = 1320;

/**
 * The stills for the splash page's background, published only: landscape, and portrait for phones held upright. Either
 * set stands in for the other when it is empty (cropped to fit), and both are empty when the editors added none.
 */
export async function getLaunchStills(lang: Locale): Promise<{ landscape: SizedImage[]; portrait: SizedImage[] }> {
  const data = await fetchContent(LAUNCH_STILLS_QUERY, lang, {}, { draft: false });
  const landscape = (data?.landscape ?? []).flatMap((still) => toSizedImage(still, STILL_WIDTH) ?? []);
  const portrait = (data?.portrait ?? []).flatMap((still) => toSizedImage(still, PORTRAIT_STILL_WIDTH) ?? []);
  return { landscape: landscape.length > 0 ? landscape : portrait, portrait: portrait.length > 0 ? portrait : landscape };
}
