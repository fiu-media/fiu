import { defineQuery } from "next-sanity";

import { IMAGE_FIELDS } from "@/sanity/lib/groq";
/** The one launch document, published only. */
export const LAUNCH_AT_QUERY = defineQuery(`*[_type == "launchGate" && _id == "launchGate"][0].launchAt`);

/** The stills shown behind the logo (landscape, and portrait for phones), in the editors' order. */
export const LAUNCH_STILLS_QUERY = defineQuery(
  `*[_type == "launchGate" && _id == "launchGate"][0]{
    "landscape": stills[defined(asset)]{ _key, ${IMAGE_FIELDS} },
    "portrait": stillsMobile[defined(asset)]{ _key, ${IMAGE_FIELDS} }
  }`,
);
