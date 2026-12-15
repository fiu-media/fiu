"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode, useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { SizedImg } from "@/components/ui/SizedImg";
import { decideLogoTier, type LogoDecision, rememberTooSlow } from "@/features/logo";
import { cn } from "@/lib/cn";
import { prefersReducedMotion, subscribeToReducedMotion } from "@/lib/hooks/useReducedMotion";
import type { SizedImage } from "@/lib/sizedImage";

const LogoScene = dynamic(() => import("@/features/logo/LogoScene"), { ssr: false });

const HOLD_MS = 6000;

/**
 * The splash's background and logo. The stills fade one into the next under a scrim, and the glass logo refracts
 * whichever is behind it, as on Home. `logo` is the flat SVG logo: it is what the server renders, and what stays for
 * reduced motion, a device below the glass's floor, or a scene that fails (the same fallbacks as Home's hero).
 * Everything here is decorative.
 */
export function LaunchStills({ stills, logo }: { stills: SizedImage[]; logo: ReactNode }) {
  const [current, setCurrent] = useState(0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  // "pending" on the server and while hydrating, then the glass's starting tier, or "static" for the SVG.
  const support = useSyncExternalStore(
    subscribeToReducedMotion,
    (): LogoDecision | "pending" => (prefersReducedMotion() ? "static" : decideLogoTier()),
    () => "pending" as const,
  );
  const tier = support === "pending" || support === "static" || failed ? null : support;
  const sceneStills = useMemo(() => stills.map(({ src, width, height }) => ({ src, width, height })), [stills]);

  useEffect(() => {
    // Reduced motion keeps the first still, and a single still has nothing to rotate to.
    if (stills.length < 2 || prefersReducedMotion()) return;
    const id = setInterval(() => setCurrent((i) => (i + 1) % stills.length), HOLD_MS);
    return () => clearInterval(id);
  }, [stills.length]);

  const fail = () => setFailed(true);
  const glass = tier !== null && ready;

  return (
    <>
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        {stills.map((image, i) => (
          <SizedImg
            key={image.src}
            image={image}
            alt=""
            fill
            priority={i === 0}
            sizes="100vw"
            className={cn("opacity-0 transition-opacity duration-[1600ms] ease-in-out", i === current && "opacity-100")}
          />
        ))}
        <div className="absolute inset-0 bg-ink/60" />
      </div>
      <div
        className={cn("absolute inset-0 grid place-items-center motion-safe:transition-opacity motion-safe:duration-700")}
        style={{ opacity: glass ? 0 : 1 }}
      >
        {logo}
      </div>
      {tier && (
        <SceneBoundary onError={fail}>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 motion-safe:transition-opacity motion-safe:duration-700"
            // Never fully transparent: a canvas at 0 isn't composited, and the scene's quality probe would read a slow device as fast.
            style={{ opacity: ready ? 1 : 0.001 }}
          >
            <LogoScene
              stills={sceneStills}
              index={current}
              onReady={() => setReady(true)}
              centered
              interactive={false}
              onContextLost={fail}
              tier={tier}
              onTooSlow={() => {
                rememberTooSlow();
                fail();
              }}
            />
          </div>
        </SceneBoundary>
      )}
    </>
  );
}

/** If the 3D scene throws (model or texture failed), the SVG logo stays. */
class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch(error: unknown) {
    console.error("[LaunchStills] glass logo failed, showing the SVG logo:", error);
    this.props.onError();
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}
