"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

type ScrollSequenceProps = {
  id: string;
  title: ReactNode;
  eyebrow: string;
  description: string;
  scene: "scene-1" | "scene-2" | "scene-3";
  align?: "left" | "right";
  hero?: boolean;
};

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const preloadBehind = 3;
const preloadAhead = 8;
const keepWithin = 11;

/** Full-viewport image sequence, scrubbed by scroll and loaded in a small sliding window. */
export function ScrollSequence({ id, title, eyebrow, description, scene, align = "left", hero = false }: ScrollSequenceProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoOpen, setVideoOpen] = useState(false);

  useEffect(() => {
    if (!videoOpen) return;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setVideoOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = oldOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [videoOpen]);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    let disposed = false;
    let urls: string[] = [];
    let currentFrame = 0;
    let currentProgress = 0;
    let drawFrameRequest = 0;
    let loadedWindowStart = -1;
    let loadedWindowEnd = -1;
    let lastDrawn: HTMLImageElement | undefined;
    const images = new Map<number, HTMLImageElement>();
    const fallback = new window.Image();
    fallback.decoding = "async";
    fallback.src = `${basePath}/brand/logo-horizontal.jpg`;

    const draw = (image: HTMLImageElement | undefined) => {
      if (!image?.complete || !image.naturalWidth) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width * dpr));
      const height = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      ctx.fillStyle = "#08060d";
      ctx.fillRect(0, 0, width, height);
      const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const sourceWidth = Math.min(image.naturalWidth, width / scale);
      const sourceHeight = Math.min(image.naturalHeight, height / scale);
      const focalX = scene === "scene-2" ? 0.68 : 0.5;
      const sourceX = Math.max(0, Math.min(image.naturalWidth - sourceWidth, image.naturalWidth * focalX - sourceWidth / 2));
      const sourceY = Math.max(0, (image.naturalHeight - sourceHeight) / 2);
      ctx.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, width, height);
    };

    const drawCurrentFrame = () => {
      const exact = images.get(currentFrame);
      if (exact?.complete && exact.naturalWidth) {
        if (exact !== lastDrawn) {
          draw(exact);
          lastDrawn = exact;
        }
        return;
      }
      let closest: HTMLImageElement | undefined;
      let distance = Number.POSITIVE_INFINITY;
      for (const [index, image] of images) {
        const nextDistance = Math.abs(index - currentFrame);
        if (nextDistance < distance && image.complete && image.naturalWidth) {
          closest = image;
          distance = nextDistance;
        }
      }
      if (closest && closest !== lastDrawn) {
        draw(closest);
        lastDrawn = closest;
      } else if (!closest && fallback.complete && fallback.naturalWidth && fallback !== lastDrawn) {
        draw(fallback);
        lastDrawn = fallback;
      }
    };

    const requestDraw = () => {
      if (drawFrameRequest) return;
      drawFrameRequest = window.requestAnimationFrame(() => {
        drawFrameRequest = 0;
        drawCurrentFrame();
      });
    };

    const loadFrame = (index: number) => {
      if (index < 0 || index >= urls.length || images.has(index)) return;
      const image = new window.Image();
      image.decoding = "async";
      image.onload = () => {
        if (!disposed && Math.abs(index - currentFrame) <= keepWithin) {
          lastDrawn = undefined;
          requestDraw();
        }
      };
      image.onerror = () => images.delete(index);
      images.set(index, image);
      image.src = `${basePath}${urls[index]}`;
    };

    const preloadAround = (index: number) => {
      const first = Math.max(0, index - preloadBehind);
      const last = Math.min(urls.length - 1, index + preloadAhead);
      if (first === loadedWindowStart && last === loadedWindowEnd) return;
      loadedWindowStart = first;
      loadedWindowEnd = last;
      for (let frame = first; frame <= last; frame += 1) loadFrame(frame);
      for (const [frame, image] of images) {
        if (Math.abs(frame - index) > keepWithin) {
          image.onload = null;
          image.onerror = null;
          image.removeAttribute("src");
          images.delete(frame);
        }
      }
    };

    fallback.onload = () => {
      if (currentFrame === 0 && images.size === 0) {
        requestDraw();
      }
    };
    window.addEventListener("resize", requestDraw);

    const setProgress = (progress: number) => {
      currentProgress = progress;
      currentFrame = urls.length > 1 ? Math.round(progress * (urls.length - 1)) : 0;
      section.style.setProperty("--sequence-progress", String(progress));
      section.style.setProperty("--glow-shift", `${(0.5 - progress) * 26}px`);
      section.style.setProperty("--glow-scale", String(1 + progress * 0.08));
      section.style.setProperty("--copy-shift", `${(0.5 - progress) * 12}px`);
      const edgeFade = Math.max(0, Math.min(1, (1 - progress) / 0.08));
      canvas.style.opacity = String(0.84 * edgeFade);
      section.querySelector<HTMLElement>(".sequence-grid")?.style.setProperty("opacity", String(edgeFade));
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${progress})`;
      preloadAround(currentFrame);
      requestDraw();
    };

    const loadManifest = () => {
      fetch(`${basePath}/images/manifest.json`)
        .then((response) => response.ok ? response.json() : null)
        .then((manifest) => {
          if (disposed || !manifest?.[scene]?.frames?.length) return;
          urls = manifest[scene].frames as string[];
          setProgress(currentProgress);
        })
        .catch(() => undefined);
    };

    const loadObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        loadManifest();
        loadObserver.disconnect();
      }
    }, { rootMargin: "100% 0px" });
    loadObserver.observe(section);

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sequenceProgress = { value: 0 };
    const motion = reduceMotion ? null : gsap.to(sequenceProgress, {
      value: 1,
      ease: "none",
      onUpdate: () => setProgress(sequenceProgress.value),
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.65,
        invalidateOnRefresh: true,
      },
    });

    return () => {
      disposed = true;
      motion?.scrollTrigger?.kill();
      motion?.kill();
      loadObserver.disconnect();
      window.removeEventListener("resize", requestDraw);
      if (drawFrameRequest) window.cancelAnimationFrame(drawFrameRequest);
      for (const image of images.values()) {
        image.onload = null;
        image.onerror = null;
        image.removeAttribute("src");
      }
      images.clear();
      fallback.onload = null;
      fallback.removeAttribute("src");
    };
  }, [scene]);

  return (
    <section
      id={id}
      ref={sectionRef}
      data-align={align}
      className={`sequence-section relative min-h-[240vh] scroll-mt-20 ${hero ? "hero-scroll-sequence" : ""}`}
    >
      <div className="sequence-stage sticky top-0 flex min-h-screen items-center overflow-hidden py-20">
        <div className="sequence-backdrop absolute inset-0" aria-hidden="true">
          <canvas ref={canvasRef} className="sequence-canvas absolute inset-0 h-full w-full" />
          <div className="sequence-particles" />
          <div className="sequence-glow" />
          <div className="sequence-vignette" />
        </div>
        <div className={`sequence-grid relative z-10 mx-auto grid w-full max-w-7xl items-center gap-10 px-5 md:px-10 lg:grid-cols-2 ${align === "right" ? "lg:[&>*:first-child]:order-2" : ""}`}>
          <div className="sequence-copy max-w-xl">
            {hero ? (
              <div className="hero-brand-block">
                <Image src={`${basePath}/brand/logo-horizontal.jpg`} alt="AI AGENTS" width={250} height={78} priority className="hero-brand-logo" />
                <span>VOICE RECEPTIONISTS FOR BUSINESS</span>
              </div>
            ) : (
              <span className="eyebrow"><i />{eyebrow}</span>
            )}
            {hero ? <h1 className="sequence-hero-title mt-7 font-display font-medium leading-[.98] tracking-[-.065em]">{title}</h1> : <h2 className="mt-6 font-display text-4xl font-medium leading-[1.08] tracking-[-.045em] sm:text-5xl lg:text-6xl">{title}</h2>}
            <p className="mt-6 max-w-lg text-base leading-8 text-white/75 sm:text-lg">{description}</p>
            {hero && <div className="mt-9 flex flex-wrap items-center gap-3"><a className="button-primary" href="#contact">Talk about your business <span aria-hidden="true">→</span></a><a className="button-quiet" href="#about">Discover AI AGENTS <span aria-hidden="true">↓</span></a></div>}
            <div className="sequence-tools mt-9 flex flex-wrap items-center gap-x-5 gap-y-3">
              <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[.18em] text-white/60"><span className="sequence-line"><i ref={progressRef} /></span> Scroll to explore</div>
              <button className="sequence-watch-button" type="button" onClick={() => setVideoOpen(true)} aria-label={`Play the original ${eyebrow} video`}><span aria-hidden="true">▶</span> Watch video</button>
            </div>
          </div>
          <div className="sequence-focus-space" aria-hidden="true" />
        </div>
      </div>
      {videoOpen && (
        <div className="sequence-video-overlay" role="dialog" aria-modal="true" aria-label={`${eyebrow} video`} onClick={() => setVideoOpen(false)}>
          <div className="sequence-video-dialog" onClick={(event) => event.stopPropagation()}>
            <button className="sequence-video-close" type="button" onClick={() => setVideoOpen(false)} aria-label="Close video">×</button>
            <video ref={videoRef} src={`${basePath}/videos/${scene}.mp4`} autoPlay muted controls playsInline preload="metadata" />
            <p>Original AI AGENTS video · sound is muted by default</p>
          </div>
        </div>
      )}
    </section>
  );
}
