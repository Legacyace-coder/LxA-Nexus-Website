import { gsap } from 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/index.js';
import { ScrollTrigger } from 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/ScrollTrigger.js';

gsap.registerPlugin(ScrollTrigger);

const root = document.querySelector('.nexus-experience');
if (root) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const chapters = [...root.querySelectorAll('.nexus-chapter-copy')];
  const shots = [...root.querySelectorAll('.nexus-visual-shot')];
  const videos = shots.map((shot) => shot.querySelector('video')).filter(Boolean);
  const currentIndex = root.querySelector('.nexus-index-current');
  const scrollState = { progress: 0 };
  let activeChapter = -1;
  let visible = true;

  const activateChapter = (index) => {
    const next = Math.max(0, Math.min(chapters.length - 1, index));
    if (next === activeChapter) return;
    activeChapter = next;

    chapters.forEach((chapter, i) => chapter.classList.toggle('is-active', i === next));
    shots.forEach((shot, i) => shot.classList.toggle('is-active', i === next));
    if (currentIndex) currentIndex.textContent = String(next + 1).padStart(2, '0');

    videos.forEach((video) => {
      const isCurrent = Number(video.closest('.nexus-visual-shot')?.dataset.visual) === next;
      if (isCurrent && visible && !reducedMotion) {
        const playPromise = video.play();
        if (playPromise?.catch) playPromise.catch(() => {});
      } else {
        video.pause();
      }
    });

    if (!reducedMotion) {
      const heading = chapters[next]?.querySelector('h1, h2');
      if (heading) gsap.fromTo(heading,
        { y: 18, opacity: 0.65 },
        { y: 0, opacity: 1, duration: 0.48, ease: 'power3.out', overwrite: true }
      );
    }
  };

  videos.forEach((video, index) => {
    video.muted = true;
    video.playsInline = true;
    video.loop = true;
    video.preload = index === 0 ? 'metadata' : 'none';
    video.addEventListener('error', () => {
      video.closest('.nexus-visual-shot')?.classList.add('is-media-fallback');
    }, { once: true });
  });

  activateChapter(0);

  if (!reducedMotion) {
    gsap.to(scrollState, {
      progress: 1,
      ease: 'none',
      onUpdate: () => {
        const index = Math.min(chapters.length - 1, Math.floor(scrollState.progress * chapters.length));
        activateChapter(index);
      },
      scrollTrigger: {
        trigger: root,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.55,
        invalidateOnRefresh: true
      }
    });

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      const activeVideo = shots[activeChapter]?.querySelector('video');
      if (!activeVideo) return;
      if (visible) {
        const playPromise = activeVideo.play();
        if (playPromise?.catch) playPromise.catch(() => {});
      } else {
        activeVideo.pause();
      }
    }, { threshold: 0 });
    observer.observe(root);
  } else {
    chapters.forEach((chapter) => chapter.classList.add('is-active'));
  }

  // Keep the opening frame available if autoplay is blocked by the browser.
  const firstVideo = videos[0];
  if (firstVideo && !reducedMotion) {
    const playPromise = firstVideo.play();
    if (playPromise?.catch) playPromise.catch(() => {});
  }
}
