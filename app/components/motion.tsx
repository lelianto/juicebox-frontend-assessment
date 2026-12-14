"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import type Lenis from "lenis";
import type { AnimationItem } from "lottie-web";

const motionQuery = "(prefers-reduced-motion: reduce)";

function subscribe(listener: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

export function useReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(motionQuery).matches,
    () => true,
  );
}

export function useSmoothScroll(reduced: boolean) {
  const instance = useRef<Lenis | null>(null);

  useEffect(() => {
    if (reduced) return;
    const finePointer = window.matchMedia("(any-pointer: fine)");
    let active = true;
    let loading = false;

    function canSmoothScroll() {
      return finePointer.matches && document.documentElement.scrollHeight > window.innerHeight;
    }

    function update() {
      if (!canSmoothScroll()) {
        instance.current?.destroy();
        instance.current = null;
        return;
      }
      if (instance.current || loading) return;

      loading = true;
      void import("lenis")
        .then(({ default: Lenis }) => {
          if (active && canSmoothScroll()) {
            instance.current = new Lenis({ autoRaf: true, duration: 0.65 });
          }
        })
        .catch(() => {
          // Native scrolling remains available if the enhancement cannot load.
        })
        .finally(() => { loading = false; });
    }

    const resize = new ResizeObserver(update);
    resize.observe(document.body);
    window.addEventListener("resize", update);
    finePointer.addEventListener("change", update);
    update();

    return () => {
      active = false;
      resize.disconnect();
      window.removeEventListener("resize", update);
      finePointer.removeEventListener("change", update);
      instance.current?.destroy();
      instance.current = null;
    };
  }, [reduced]);

  return instance;
}

let animationSource: Promise<string> | undefined;

function loadAnimationSource() {
  animationSource ??= fetch("/reality-check.json")
    .then((response) => {
      if (!response.ok) throw new Error("Unable to load the Lottie animation");
      return response.text();
    })
    .catch((error: unknown) => {
      animationSource = undefined;
      throw error;
    });

  return animationSource;
}

function LottieAccent({ reduced }: { reduced: boolean }) {
  const surface = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = surface.current;
    if (!container || reduced) return;
    delete container.dataset.finished;
    let active = true;
    let animation: AnimationItem | undefined;

    void Promise.all([import("lottie-web/build/player/lottie_light_canvas"), loadAnimationSource()]).then(([{ default: lottie }, source]) => {
      if (!active) return;
      animation = lottie.loadAnimation({
        container,
        renderer: "canvas",
        loop: false,
        autoplay: true,
        // The player mutates its input. Each playback gets a fresh object from the same response.
        animationData: JSON.parse(source),
        rendererSettings: {
          preserveAspectRatio: "xMidYMid meet",
          dpr: Math.min(window.devicePixelRatio, 2),
        },
      });
      animation.addEventListener("complete", () => { container.dataset.finished = ""; });
    }).catch(() => {
      // The decorative CSS artwork is available independently of this enhancement.
    });

    return () => {
      active = false;
      animation?.destroy();
    };
  }, [reduced]);

  return <div ref={surface} className="lottie-accent" aria-hidden="true" />;
}

const observations = [
  "WA businesses feel confident about future growth",
  "AI can’t replace creativity",
  "Sales measure true success",
  "Human connection drives WA business",
  "The primary barrier to digital transformation is financial investment",
];

export function Artwork({ variant, reduced }: {
  variant: "home" | "tutorial" | "field" | "result";
  reduced: boolean;
}) {
  const surface = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (variant !== "home" || reduced || !surface.current) return;
    const artwork = surface.current;
    let active = true;
    let restore: (() => void) | undefined;

    void import("gsap").then(({ gsap }) => {
      if (!active) return;
      const context = gsap.context(() => {
        gsap.from(".orb", { scale: 0.975, duration: 0.6, ease: "power2.out" });
        gsap.from(".observation", { y: 5, duration: 0.45, stagger: 0.08 });
      }, artwork);
      restore = () => context.revert();
    }).catch(() => {
      // The artwork is fully visible while the animation code loads.
    });

    return () => {
      active = false;
      restore?.();
    };
  }, [reduced, variant]);

  return (
    <div ref={surface} className={`artwork artwork--${variant}`} aria-hidden="true">
      <div className="orb" />
      {(variant === "home" || variant === "result") && <LottieAccent reduced={reduced} />}
      {variant === "home" && observations.map((observation) => (
        <span key={observation} className="observation">{observation}</span>
      ))}
    </div>
  );
}
