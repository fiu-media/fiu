"use client";

import { useEffect, useState } from "react";

import { SizedImg } from "@/components/ui/SizedImg";
import { cn } from "@/lib/cn";
import type { SizedImage } from "@/lib/sizedImage";

const HOLD_MS = 6000;

/** The splash's background: the stills fade one into the next, dimmed so the logo stays the thing to read. Decorative. */
export function LaunchStills({ stills }: { stills: SizedImage[] }) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    // Reduced motion keeps the first still, and a single still has nothing to rotate to.
    if (stills.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setCurrent((i) => (i + 1) % stills.length), HOLD_MS);
    return () => clearInterval(id);
  }, [stills.length]);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {stills.map((image, i) => (
        <SizedImg
          key={image.src}
          image={image}
          alt=""
          fill
          priority={i === 0}
          sizes="100vw"
          className={cn("opacity-0 transition-opacity duration-[1500ms]", i === current && "opacity-40")}
        />
      ))}
      <div className="absolute inset-0 bg-ink/40" />
    </div>
  );
}
