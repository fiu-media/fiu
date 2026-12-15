"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { SizedImg } from "@/components/ui/SizedImg";
import { decideLogoTier, type LogoDecision, rememberTooSlow } from "@/features/logo";
import { cn } from "@/lib/cn";
import { usePortrait } from "@/lib/hooks/usePortrait";
import { prefersReducedMotion, subscribeToReducedMotion } from "@/lib/hooks/useReducedMotion";
import type { SizedImage } from "@/lib/sizedImage";

const LogoScene = dynamic(() => import("@/features/logo/LogoScene"), { ssr: false });

const HOLD_MS = 6000;

/** The two sets the splash rotates: landscape for most screens, portrait for phones held upright. */
export type LaunchStillSets = { landscape: SizedImage[]; portrait: SizedImage[] };

/**
 * The splash's middle: the logo, then `children` (the date and slogan), centred as a group, with the stills fading
 * behind it under a scrim. The glass logo refracts whichever still is behind it, as on Home, and is drawn where the
 * flat logo sits (measured, so every screen and slogan length lines up). `logo` is the flat SVG logo: it is what
 * the server renders, and what stays for reduced motion, a device below the glass's floor, or a scene that fails
 * (the same fallbacks as Home's hero). Without stills there is nothing to refract and this is just the group.
 */
export function LaunchStills({
  stills: sets,
  logo,
  children,
}: {
  stills: LaunchStillSets;
  logo: ReactNode;
  children: ReactNode;
}) {
  const portraitScreen = usePortrait();
  const stills = portraitScreen ? sets.portrait : sets.landscape;
  const [position, setCurrent] = useState(0);
  // The other orientation's set may be shorter.
  const current = stills.length > 0 ? position % stills.length : 0;
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  // How far below the middle of the screen the flat logo's centre is, in CSS px; the glass logo is drawn there.
  const [offsetY, setOffsetY] = useState<number | null>(null);
  const screen = useRef<HTMLDivElement>(null);
  const flatLogo = useRef<HTMLDivElement>(null);
  const hasStills = stills.length > 0;
  // "pending" on the server and while hydrating, then the glass's starting tier, or "static" for the SVG.
  const support = useSyncExternalStore(
    subscribeToReducedMotion,
    (): LogoDecision | "pending" => (prefersReducedMotion() ? "static" : decideLogoTier()),
    () => "pending" as const,
  );
  const tier = !hasStills || support === "pending" || support === "static" || failed ? null : support;
  const sceneStills = useMemo(() => stills.map(({ src, width, height }) => ({ src, width, height })), [stills]);

  useEffect(() => {
    // Reduced motion keeps the first still, and a single still has nothing to rotate to.
    if (stills.length < 2 || prefersReducedMotion()) return;
    const id = setInterval(() => setCurrent((i) => (i + 1) % stills.length), HOLD_MS);
    return () => clearInterval(id);
  }, [stills.length]);

  useLayoutEffect(() => {
    const [box, mark] = [screen.current, flatLogo.current];
    if (!box || !mark) return;
    const measure = () => {
      const [b, m] = [box.getBoundingClientRect(), mark.getBoundingClientRect()];
      setOffsetY(m.top + m.height / 2 - (b.top + b.height / 2));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(mark);
    return () => observer.disconnect();
  }, []);

  const fail = () => setFailed(true);
  const glass = tier !== null && offsetY !== null && ready;

  return (
    <>
      {hasStills && (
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
      )}
      <div className="relative my-auto flex flex-col items-center py-16">
        <div
          ref={flatLogo}
          className="motion-safe:transition-opacity motion-safe:duration-700"
          style={{ opacity: glass ? 0 : 1 }}
        >
          {logo}
        </div>
        {children}
      </div>
      {/* Above the flat logo, below the language switcher and the email, which stay clickable. */}
      <div ref={screen} aria-hidden className="absolute inset-0">
        {tier && offsetY !== null && (
          <SceneBoundary onError={fail}>
            <div
              className="absolute inset-0 motion-safe:transition-opacity motion-safe:duration-700"
              // Never fully transparent: a canvas at 0 isn't composited, and the scene's quality probe would read a slow device as fast.
              style={{ opacity: ready ? 1 : 0.001 }}
            >
              <LogoScene
                // Another orientation is another set of textures; the scene only reads its first one once.
                key={portraitScreen ? "portrait" : "landscape"}
                stills={sceneStills}
                index={current}
                onReady={() => setReady(true)}
                splashLogo={{ offsetY }}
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
      </div>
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
