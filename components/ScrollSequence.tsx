"use client";

import { useEffect, useRef } from "react";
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

/** Canvas sequence: frame index follows scroll progress in either direction. */
export function ScrollSequence({ id, title, eyebrow, description, scene, align = "left", hero = false }: ScrollSequenceProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;
    let disposed = false;
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    const manifestUrl = `${basePath}/images/manifest.json`;
    const images: HTMLImageElement[] = [];
    let frame = 0;
    let lastDrawn: HTMLImageElement | undefined;
    const fallback = new Image();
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
      const w = image.naturalWidth * scale;
      const h = image.naturalHeight * scale;
      ctx.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
    };
    const drawFrame = () => {
      const image = images[frame] || fallback;
      if (image.complete && image.naturalWidth && image !== lastDrawn) {
        draw(image);
        lastDrawn = image;
      }
    };
    const resize = () => { lastDrawn = undefined; drawFrame(); };
    fallback.onload = () => { lastDrawn = undefined; drawFrame(); };
    window.addEventListener("resize", resize);

    const loadFrames = () => {
      fetch(manifestUrl)
        .then((response) => response.ok ? response.json() : null)
        .then((manifest) => {
          if (disposed || !manifest?.[scene]?.frames?.length) return;
          const urls: string[] = manifest[scene].frames;
          images.push(...urls.map((url) => {
            const image = new Image();
            image.decoding = "async";
            image.src = `${basePath}${url}`;
            image.onload = () => { if (images[frame] === image) { lastDrawn = undefined; drawFrame(); } };
            return image;
          }));
        })
        .catch(() => undefined);
    };
    const loadObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        loadFrames();
        loadObserver.disconnect();
      }
    }, { rootMargin: "100% 0px" });
    loadObserver.observe(section);

    const trigger = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? null : ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const nextFrame = images.length > 1 ? Math.round(self.progress * (images.length - 1)) : 0;
        if (frame !== nextFrame) {
          frame = nextFrame;
          lastDrawn = undefined;
          drawFrame();
        }
        if (progressRef.current) progressRef.current.style.transform = `scaleX(${self.progress})`;
      },
    });
    drawFrame();
    return () => {
      disposed = true;
      trigger?.kill();
      loadObserver.disconnect();
      window.removeEventListener("resize", resize);
      images.forEach((image) => { image.onload = null; });
    };
  }, [scene]);

  return (
    <section id={id} ref={sectionRef} className={`sequence-section relative min-h-[175vh] scroll-mt-20 ${hero ? "hero-scroll-sequence" : ""}`}>
      <div className="sticky top-0 flex min-h-screen items-center overflow-hidden py-20">
        <div className="sequence-glow" aria-hidden="true" />
        <div className={`sequence-grid relative z-10 mx-auto grid w-full max-w-7xl items-center gap-10 px-5 md:px-10 lg:grid-cols-2 ${align === "right" ? "lg:[&>*:first-child]:order-2" : ""}`}>
          <div className="sequence-copy max-w-xl">
            <span className="eyebrow"><i />{eyebrow}</span>
            {hero ? <h1 className="sequence-hero-title mt-7 font-display font-medium leading-[.98] tracking-[-.065em]">{title}</h1> : <h2 className="mt-6 font-display text-4xl font-medium leading-[1.08] tracking-[-.045em] sm:text-5xl lg:text-6xl">{title}</h2>}
            <p className="mt-6 max-w-lg text-base leading-8 text-white/60 sm:text-lg">{description}</p>
            {hero && <div className="mt-9 flex flex-wrap items-center gap-3"><a className="button-primary" href="#contact">Talk about your business <span aria-hidden="true">→</span></a><a className="button-quiet" href="#about">Discover AI AGENTS <span aria-hidden="true">↓</span></a></div>}
            <div className="mt-9 flex items-center gap-3 text-xs font-semibold uppercase tracking-[.18em] text-white/40"><span className="sequence-line"><i ref={progressRef} /></span> Scroll to explore</div>
          </div>
          <div className="sequence-frame relative aspect-video overflow-hidden rounded-[1.7rem] border border-white/10 bg-[#08060d] shadow-[0_40px_120px_rgba(104,42,194,.18)]">
            <canvas ref={canvasRef} className="absolute inset-0 h-full w-full object-cover" aria-label={`${eyebrow} cinematic image sequence`} role="img" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-white/[.03]" />
          </div>
        </div>
      </div>
    </section>
  );
}
