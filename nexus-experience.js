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
  const canvas = root.querySelector('.nexus-sequence-canvas');
  const context = canvas?.getContext('2d', { alpha: false });
  const sequenceImage = new Image();
  const sequence = { loaded: false, frame: 0, cell: 384, columns: 11, rows: 11 };
  const scrollState = { progress: 0 };
  let activeChapter = -1;
  let visible = true;
  let resizeObserver;

  const resizeCanvas = () => {
    if (!canvas || !context) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    renderFrame(sequence.frame);
  };

  const renderFrame = (frame) => {
    if (!canvas || !context) return;
    sequence.frame = Math.max(0, Math.min(120, Math.round(frame)));
    const width = canvas.width;
    const height = canvas.height;
    context.fillStyle = '#080807';
    context.fillRect(0, 0, width, height);
    if (!sequence.loaded) return;

    // Fill the entire viewport. The source frame is square, so use a
    // centered cover crop rather than rendering it as a small centered tile.
    const scale = Math.max(width / sequence.cell, height / sequence.cell);
    const drawWidth = sequence.cell * scale;
    const drawHeight = sequence.cell * scale;
    const x = (width - drawWidth) / 2;
    const y = (height - drawHeight) / 2;
    const col = sequence.frame % sequence.columns;
    const row = Math.floor(sequence.frame / sequence.columns);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(
      sequenceImage,
      col * sequence.cell, row * sequence.cell, sequence.cell, sequence.cell,
      x, y, drawWidth, drawHeight
    );
  };

  sequenceImage.onload = () => {
    sequence.loaded = true;
    renderFrame(sequence.frame);
    if (canvas) canvas.closest('.nexus-visual-shot')?.classList.add('is-sequence-ready');
  };
  sequenceImage.onerror = () => {
    canvas?.closest('.nexus-visual-shot')?.classList.add('is-sequence-error');
  };
  sequenceImage.src = 'assets/nexus/chapter-01-atlas.jpg';

  if (canvas) {
    resizeObserver = new ResizeObserver(resizeCanvas);
    resizeObserver.observe(canvas);
    resizeCanvas();
  }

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

  const updateExperience = () => {
    const progress = Math.max(0, Math.min(1, scrollState.progress));
    const index = Math.min(chapters.length - 1, Math.floor(progress * chapters.length));
    activateChapter(index);
    if (index === 0) renderFrame(progress * chapters.length * 120);
  };

  activateChapter(0);
  renderFrame(0);

  if (!reducedMotion) {
    gsap.to(scrollState, {
      progress: 1,
      ease: 'none',
      onUpdate: updateExperience,
      scrollTrigger: {
        trigger: root,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.35,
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
    shots.forEach((shot, index) => shot.classList.toggle('is-active', index === 0));
  }

  window.addEventListener('pagehide', () => {
    videos.forEach((video) => video.pause());
    resizeObserver?.disconnect();
  }, { once: true });
}
