"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

type SceneId = "scene-1" | "scene-2" | "scene-3";
type SequenceChapter = {
  id?: string;
  scene: SceneId;
  eyebrow?: string;
  title: ReactNode;
  description: string;
};
type ScrollSequenceProps = {
  id: string;
  chapters: SequenceChapter[];
};
type FrameSegment = { scene: SceneId; start: number; end: number };
type SequenceTransition = { start: number; end: number; fromIndex: number };

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const preloadBehind = 3;
const preloadAhead = 8;
const keepWithin = 11;
const videoLabels: Record<SceneId, string> = {
  "scene-1": "AI receptionist introduction",
  "scene-2": "restaurant receptionist",
  "scene-3": "business receptionist",
};

/** One scroll timeline for the complete, ordered three-part image sequence. */
export function ScrollSequence({ id, chapters }: ScrollSequenceProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chapterCopiesRef = useRef<HTMLDivElement>(null);
  const activeSceneRef = useRef<SceneId>(chapters[0]?.scene ?? "scene-1");
  const [videoOpen, setVideoOpen] = useState(false);
  const [videoScene, setVideoScene] = useState<SceneId>(chapters[0]?.scene ?? "scene-1");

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
    let segments: FrameSegment[] = [];
    let transitions: SequenceTransition[] = [];
    let currentFrame = 0;
    let currentPosition = 0;
    let currentProgress = 0;
    let drawFrameRequest = 0;
    let loadedWindowStart = -1;
    let loadedWindowEnd = -1;
    let lastDrawn: HTMLImageElement | undefined;
    let activeChapterIndex = 0;
    const images = new Map<number, HTMLImageElement>();
    const chapterElements = Array.from(chapterCopiesRef.current?.querySelectorAll<HTMLElement>("[data-sequence-chapter]") ?? []);
    const progressFills = Array.from(section.querySelectorAll<HTMLElement>(".sequence-line i"));
    const fallback = new window.Image();
    fallback.decoding = "async";
    fallback.src = `${basePath}/brand/logo-horizontal.jpg`;

    const segmentAt = (index: number) => segments.find((segment) => index >= segment.start && index <= segment.end) ?? segments[0];

    const draw = (image: HTMLImageElement | undefined, frameIndex: number, alpha = 1, clear = true) => {
      if (!image?.complete || !image.naturalWidth) return;
      const maxDpr = window.innerWidth < 700 ? 1 : 1.5;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width * dpr));
      const height = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      if (clear) {
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#08060d";
        ctx.fillRect(0, 0, width, height);
      }
      const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const sourceWidth = Math.min(image.naturalWidth, width / scale);
      const sourceHeight = Math.min(image.naturalHeight, height / scale);
      const focalX = segmentAt(frameIndex)?.scene === "scene-2" ? 0.68 : 0.5;
      const sourceX = Math.max(0, Math.min(image.naturalWidth - sourceWidth, image.naturalWidth * focalX - sourceWidth / 2));
      const sourceY = Math.max(0, (image.naturalHeight - sourceHeight) / 2);
      ctx.globalAlpha = alpha;
      ctx.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, width, height);
      ctx.globalAlpha = 1;
    };

    const drawCurrentFrame = () => {
      const transition = transitions.find((item) => currentPosition >= item.start && currentPosition <= item.end);
      if (transition) {
        const fromImage = images.get(transition.fromIndex);
        const toIndex = Math.round(currentPosition);
        const toImage = images.get(toIndex);
        if (fromImage?.complete && fromImage.naturalWidth && toImage?.complete && toImage.naturalWidth) {
          const blend = Math.max(0, Math.min(1, (currentPosition - transition.start) / (transition.end - transition.start)));
          draw(fromImage, transition.fromIndex);
          draw(toImage, toIndex, blend, false);
          lastDrawn = undefined;
          return;
        }
      }

      const exact = images.get(currentFrame);
      if (exact?.complete && exact.naturalWidth) {
        if (exact !== lastDrawn) {
          draw(exact, currentFrame);
          lastDrawn = exact;
        }
        return;
      }
      let closest: HTMLImageElement | undefined;
      let closestIndex = currentFrame;
      let distance = Number.POSITIVE_INFINITY;
      for (const [index, image] of images) {
        const nextDistance = Math.abs(index - currentPosition);
        if (nextDistance < distance && image.complete && image.naturalWidth) {
          closest = image;
          closestIndex = index;
          distance = nextDistance;
        }
      }
      if (closest && closest !== lastDrawn) {
        draw(closest, closestIndex);
        lastDrawn = closest;
      } else if (!closest && fallback.complete && fallback.naturalWidth && fallback !== lastDrawn) {
        draw(fallback, 0);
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
        if (!disposed && Math.abs(index - currentPosition) <= keepWithin) {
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
      loadFrame(index);
      for (let distance = 1; distance <= Math.max(preloadAhead, preloadBehind); distance += 1) {
        loadFrame(index + distance);
        loadFrame(index - distance);
      }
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
      if (currentFrame === 0 && images.size === 0) requestDraw();
    };
    const handleResize = () => {
      lastDrawn = undefined;
      requestDraw();
    };
    window.addEventListener("resize", handleResize);

    const setProgress = (progress: number) => {
      currentProgress = progress;
      currentPosition = urls.length > 1 ? progress * (urls.length - 1) : 0;
      currentFrame = Math.round(currentPosition);
      const currentSegment = segmentAt(currentFrame);
      const nextActiveChapter = currentSegment ? Math.max(0, segments.indexOf(currentSegment)) : 0;
      if (nextActiveChapter !== activeChapterIndex) {
        activeChapterIndex = nextActiveChapter;
        chapterElements.forEach((element, index) => element.setAttribute("aria-hidden", index === activeChapterIndex ? "false" : "true"));
      }
      activeSceneRef.current = currentSegment?.scene ?? "scene-1";

      section.style.setProperty("--sequence-progress", String(progress));
      section.style.setProperty("--glow-shift", `${(0.5 - progress) * 26}px`);
      section.style.setProperty("--glow-scale", String(1 + progress * 0.08));
      section.style.setProperty("--copy-shift", `${(0.5 - progress) * 12}px`);
      const edgeFade = Math.max(0, Math.min(1, (1 - progress) / 0.025));
      canvas.style.opacity = String(0.84 * (0.45 + edgeFade * 0.55));
      chapterElements.forEach((element, index) => {
        let opacity = index === activeChapterIndex ? 1 : 0;
        segments.slice(1).forEach((segment, boundaryIndex) => {
          const blendStart = segment.start - 6;
          const blendEnd = segment.start + 6;
          if (currentPosition >= blendStart && currentPosition <= blendEnd) {
            const blend = (currentPosition - blendStart) / (blendEnd - blendStart);
            if (index === boundaryIndex) opacity = 1 - blend;
            if (index === boundaryIndex + 1) opacity = blend;
          }
        });
        element.style.opacity = String(opacity * edgeFade);
        element.style.transform = `translate3d(0,${(1 - opacity) * 12}px,0)`;
      });
      progressFills.forEach((fill) => { fill.style.transform = `scaleX(${progress})`; });
      preloadAround(currentFrame);
      requestDraw();
    };

    const loadManifest = () => {
      fetch(`${basePath}/images/manifest.json`)
        .then((response) => response.ok ? response.json() : null)
        .then((manifest) => {
          const journey = manifest?.journey;
          if (disposed || !journey?.frames?.length) return;
          urls = journey.frames as string[];
          segments = journey.segments as FrameSegment[];
          transitions = journey.transitions as SequenceTransition[];
          setProgress(currentProgress);
        })
        .catch(() => undefined);
    };

    const loadObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        loadManifest();
        loadObserver.disconnect();
      }
    }, { rootMargin: "80% 0px" });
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
        scrub: 0.7,
        invalidateOnRefresh: true,
      },
    });

    return () => {
      disposed = true;
      motion?.scrollTrigger?.kill();
      motion?.kill();
      loadObserver.disconnect();
      window.removeEventListener("resize", handleResize);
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
  }, [chapters.length]);

  const openCurrentVideo = () => {
    setVideoScene(activeSceneRef.current);
    setVideoOpen(true);
  };

  return (
    <section
      id={id}
      ref={sectionRef}
      className="sequence-section journey-sequence relative min-h-[500vh] scroll-mt-20"
    >
      <div className="sequence-stage sticky top-0 flex min-h-screen items-center overflow-hidden py-20">
        <div className="sequence-backdrop absolute inset-0" aria-hidden="true">
          <canvas ref={canvasRef} className="sequence-canvas absolute inset-0 h-full w-full" />
          <div className="sequence-particles" />
          <div className="sequence-glow" />
          <div className="sequence-vignette" />
        </div>
        <div className="sequence-grid relative z-10 mx-auto grid w-full max-w-7xl items-center gap-10 px-5 md:px-10 lg:grid-cols-2">
          <div ref={chapterCopiesRef} className="sequence-chapters">
            {chapters.map((chapter, index) => (
              <div
                key={chapter.scene}
                id={chapter.id}
                data-sequence-chapter={index}
                aria-hidden={index !== 0}
                className={`sequence-copy sequence-chapter ${index === 0 ? "sequence-chapter-hero" : "sequence-chapter-copy"}`}
              >
                {index === 0 ? (
                  <div className="hero-brand-block">
                    <Image src={`${basePath}/brand/logo-horizontal.jpg`} alt="AI AGENTS" width={250} height={78} priority className="hero-brand-logo" />
                    <span>VOICE RECEPTIONISTS FOR BUSINESS</span>
                  </div>
                ) : (
                  <span className="eyebrow"><i />{chapter.eyebrow}</span>
                )}
                {index === 0 ? (
                  <h1 className="sequence-hero-title mt-7 font-display font-medium leading-[.98] tracking-[-.065em]">{chapter.title}</h1>
                ) : (
                  <h2 className="mt-6 font-display text-4xl font-medium leading-[1.08] tracking-[-.045em] sm:text-5xl lg:text-6xl">{chapter.title}</h2>
                )}
                <p className="mt-6 max-w-lg text-base leading-8 text-white/75 sm:text-lg">{chapter.description}</p>
                {index === 0 && <div className="mt-9 flex flex-wrap items-center gap-3"><a className="button-primary" href="#contact">Talk about your business <span aria-hidden="true">→</span></a><a className="button-quiet" href="#about">Discover AI AGENTS <span aria-hidden="true">↓</span></a></div>}
                <div className="sequence-tools mt-9 flex flex-wrap items-center gap-x-5 gap-y-3">
                  <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[.18em] text-white/60"><span className="sequence-line"><i /></span> Scroll to explore</div>
                  <button className="sequence-watch-button" type="button" onClick={openCurrentVideo} aria-label={`Play the original ${videoLabels[chapter.scene]} video`}><span aria-hidden="true">▶</span> Watch video</button>
                </div>
              </div>
            ))}
          </div>
          <div className="sequence-focus-space" aria-hidden="true" />
        </div>
      </div>
      {videoOpen && (
        <div className="sequence-video-overlay" role="dialog" aria-modal="true" aria-label={`${videoLabels[videoScene]} video`} onClick={() => setVideoOpen(false)}>
          <div className="sequence-video-dialog" onClick={(event) => event.stopPropagation()}>
            <button className="sequence-video-close" type="button" onClick={() => setVideoOpen(false)} aria-label="Close video">×</button>
            <video src={`${basePath}/videos/${videoScene}.mp4`} autoPlay muted controls playsInline preload="metadata" />
            <p>Original AI AGENTS video · sound is muted by default</p>
          </div>
        </div>
      )}
    </section>
  );
}
