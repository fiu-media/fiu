import { defineField, defineType } from "sanity";

import { imageArrayMember } from "../../sanity/schema/fields";

export const launchGate = defineType({
  name: "launchGate",
  title: "Launch",
  type: "document",
  fields: [
    defineField({
      name: "launchAt",
      title: "Launch date and time",
      type: "datetime",
      description:
        "Until this moment the public sees only the logo, and only signed-in staff can see the site. Set it to a time in the past to open the site now. It applies to the live site within a minute.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "stills",
      title: "Stills",
      type: "array",
      description:
        "Optional. Stills that fade one after another behind the logo while the site is closed (up to 6, in this order). Leave empty to show the logo alone. Landscape works best; they are cropped to fill the screen around the hotspot. Their alt text is left empty on the page, since they only set the mood.",
      validation: (rule) => rule.max(6),
      of: [imageArrayMember()],
    }),
    defineField({
      name: "stillsMobile",
      title: "Stills (mobile)",
      type: "array",
      description:
        "Optional. Portrait (9:16) stills for phones held upright, in the same way (up to 6). Without them phones get the stills above, cropped to fit.",
      validation: (rule) => rule.max(6),
      of: [imageArrayMember()],
    }),
  ],
  preview: {
    select: { launchAt: "launchAt" },
    prepare: ({ launchAt }: { launchAt?: string }) => ({
      title: "Launch",
      subtitle: launchAt ? new Date(launchAt).toUTCString() : "No date set: the site stays closed",
    }),
  },
});
