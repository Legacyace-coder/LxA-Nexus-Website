import { gsap } from 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/index.js';
import { ScrollTrigger } from 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/ScrollTrigger.js';

gsap.registerPlugin(ScrollTrigger);

const root = document.querySelector('.nexus-experience');
if (root) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const chapters = [...root.querySelectorAll('.nexus-chapter-copy')];
  const shots = [...root.querySelectorAll('.nexus-visual-shot')];
  const currentIndex = root.querySelector('.nexus-index-current');
  const canvas = root.querySelector('.nexus-sequence-canvas');
  const context = canvas?.getContext('2d', { alpha: false });
  const sequenceImage = new Image();
  const sequence = { loaded: false, frame: 0, cell: 384, columns: 11 };
  const scrollState = { progress: 0 };
  let activeChapter = -1;
  let resizeObserver;
  let visibilityObserver;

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
    if (!width || !height) return;
    context.clearRect(0, 0, width, height);
    context.fillStyle = '#080807';
    context.fillRect(0, 0, width, height);
    if (!sequence.loaded) return;

    const col = sequence.frame % sequence.columns;
    const row = Math.floor(sequence.frame / sequence.columns);
    const sx = col * sequence.cell;
    const sy = row * sequence.cell;

    // Atmospheric full-bleed layer: the low-resolution source is blurred,
    // darkened and used only for colour and movement behind the composition.
    const coverScale = Math.max(width / sequence.cell, height / sequence.cell);
    const coverW = sequence.cell * coverScale;
    const coverH = sequence.cell * coverScale;
    context.save();
    context.filter = `blur(${Math.max(12, Math.round(Math.min(width, height) * 0.035))}px) brightness(.43) saturate(.72)`;
    context.drawImage(sequenceImage, sx, sy, sequence.cell, sequence.cell,
      (width - coverW) / 2, (height - coverH) / 2, coverW, coverH);
    context.restore();

    // A deep editorial vignette keeps the real brand copy readable.
    const shade = context.createLinearGradient(0, 0, width, 0);
    shade.addColorStop(0, 'rgba(7,7,6,.96)');
    shade.addColorStop(.38, 'rgba(7,7,6,.74)');
    shade.addColorStop(.72, 'rgba(7,7,6,.20)');
    shade.addColorStop(1, 'rgba(7,7,6,.30)');
    context.fillStyle = shade;
    context.fillRect(0, 0, width, height);
    const bottomShade = context.createLinearGradient(0, height * .55, 0, height);
    bottomShade.addColorStop(0, 'rgba(7,7,6,0)');
    bottomShade.addColorStop(1, 'rgba(7,7,6,.72)');
    context.fillStyle = bottomShade;
    context.fillRect(0, height * .55, width, height * .45);

    // Keep the actual 384px source frame intact instead of stretching it
    // across the viewport. Its size and placement respond to the device.
    const mobile = width / height < .78;
    const size = mobile
      ? Math.min(width * .92, height * .47)
      : Math.min(height * .76, width * .43, 620 * (window.devicePixelRatio || 1));
    const x = mobile ? (width - size) / 2 : width - size - width * .065;
    const y = mobile ? height * .105 : (height - size) / 2;
    context.save();
    context.shadowColor = 'rgba(0,0,0,.5)';
    context.shadowBlur = Math.max(12, size * .035);
    context.drawImage(sequenceImage, sx, sy, sequence.cell, sequence.cell, x, y, size, size);
    context.restore();
    context.strokeStyle = 'rgba(210,178,119,.38)';
    context.lineWidth = Math.max(1, window.devicePixelRatio || 1);
    context.strokeRect(x + .5, y + .5, size - 1, size - 1);
  };

  sequenceImage.onload = () => {
    sequence.loaded = true;
    renderFrame(sequence.frame);
    canvas?.closest('.nexus-visual-shot')?.classList.add('is-sequence-ready');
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

    if (!reducedMotion) {
      const heading = chapters[next]?.querySelector('h1, h2');
      if (heading) gsap.fromTo(heading,
        { y: 22, opacity: 0 },
        { y: 0, opacity: 1, duration: .62, ease: 'power3.out', overwrite: true }
      );
    }
  };

  const updateExperience = () => {
    const progress = Math.max(0, Math.min(1, scrollState.progress));
    const index = Math.min(chapters.length - 1, Math.floor(progress * chapters.length));
    activateChapter(index);
    if (index === 0) renderFrame((progress * chapters.length) * 120);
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
        scrub: .55,
        invalidateOnRefresh: true
      }
    });
  } else {
    chapters.forEach((chapter) => chapter.classList.add('is-active'));
    shots.forEach((shot, index) => shot.classList.toggle('is-active', index === 0));
  }

  visibilityObserver = new IntersectionObserver(([entry]) => {
    root.classList.toggle('is-experience-visible', entry.isIntersecting);
  }, { threshold: 0 });
  visibilityObserver.observe(root);

  window.addEventListener('pagehide', () => {
    resizeObserver?.disconnect();
    visibilityObserver?.disconnect();
  }, { once: true });
}
