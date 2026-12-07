import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { gsap } from 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/index.js';
import { ScrollTrigger } from 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/ScrollTrigger.js';

gsap.registerPlugin(ScrollTrigger);

const root = document.querySelector('.nexus-experience');
if (root) {
  const canvas = root.querySelector('.nexus-sequence-canvas');
  const chapters = [...root.querySelectorAll('.nexus-chapter-copy')];
  const shots = [...root.querySelectorAll('.nexus-visual-shot')];
  const videos = shots.map((shot) => shot.querySelector('video')).filter(Boolean);
  const currentIndex = root.querySelector('.nexus-index-current');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = { progress: 0 };
  let activeChapter = -1;
  let visible = true;
  let raf = 0;
  let renderer;
  let resizeObserver;

  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
    renderer.setSize(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x080807);
    scene.fog = new THREE.FogExp2(0x080807, 0.035);
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
    camera.position.set(0, 0, 10);
    scene.add(new THREE.AmbientLight(0x9c8b70, 1.2));
    const key = new THREE.PointLight(0xffd99a, 100, 28, 2);
    key.position.set(3, 4, 5);
    scene.add(key);
    const rim = new THREE.PointLight(0x9b7137, 75, 26, 2);
    rim.position.set(-4, -2, -2);
    scene.add(rim);

    const world = new THREE.Group();
    world.position.set(1.55, 0.05, 0);
    scene.add(world);
    const emblem = new THREE.Group();
    world.add(emblem);

    const metal = new THREE.MeshPhysicalMaterial({ color: 0xc7a56a, metalness: 0.94, roughness: 0.22, clearcoat: 1 });
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(2.18, 0.032, 16, 180), metal);
    outerRing.rotation.set(0.35, 0.12, -0.22);
    emblem.add(outerRing);
    const orbitRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.34, 0.009, 8, 180),
      new THREE.MeshBasicMaterial({ color: 0xe8d2a6, transparent: true, opacity: 0.55 })
    );
    orbitRing.rotation.set(-0.55, 0.2, 0.42);
    emblem.add(orbitRing);
    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.94, 0.008, 8, 160),
      new THREE.MeshBasicMaterial({ color: 0xc7a56a, transparent: true, opacity: 0.35 })
    );
    innerRing.rotation.set(0.1, 0.6, 0.1);
    emblem.add(innerRing);

    new THREE.TextureLoader().load('assets/logo-full.webp', (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const width = 3.7;
      const height = width / (texture.image.width / texture.image.height);
      const logo = new THREE.Mesh(
        new THREE.PlaneGeometry(width, height),
        new THREE.MeshPhysicalMaterial({
          map: texture, transparent: true, alphaTest: 0.025, side: THREE.DoubleSide,
          roughness: 0.3, metalness: 0.22, clearcoat: 0.9
        })
      );
      logo.position.z = 0.18;
      emblem.add(logo);
      canvas.closest('.nexus-visual-shot')?.classList.add('is-sequence-ready');
    }, undefined, () => canvas.closest('.nexus-visual-shot')?.classList.add('is-sequence-error'));

    const count = 900;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 11;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 12 - 2;
    }
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particles = new THREE.Points(
      particleGeometry,
      new THREE.PointsMaterial({ color: 0xd6b477, size: 0.022, transparent: true, opacity: 0.62, depthWrite: false })
    );
    scene.add(particles);

    const resize = () => {
      const width = Math.max(1, canvas.clientWidth || innerWidth);
      const height = Math.max(1, canvas.clientHeight || innerHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    addEventListener('resize', resize, { passive: true });

    const draw = (time = 0) => {
      raf = requestAnimationFrame(draw);
      if (!visible) return;
      const t = time * 0.00025;
      const p = state.progress;
      emblem.rotation.y = Math.sin(t * 0.7) * 0.08 + p * 0.34;
      emblem.rotation.x = Math.sin(t * 0.5) * 0.035 - p * 0.08;
      particles.rotation.y = t * 0.045;
      camera.position.x = Math.sin(p * Math.PI * 1.2) * 0.55;
      camera.position.y = Math.cos(p * Math.PI) * 0.18;
      camera.position.z = 10 - Math.sin(p * Math.PI) * 0.8;
      camera.lookAt(0.2, 0, 0);
      renderer.render(scene, camera);
    };
    if (!reducedMotion) draw();
    else renderer.render(scene, camera);
  } catch (error) {
    root.classList.add('nexus-webgl-fallback');
    canvas.closest('.nexus-visual-shot')?.classList.add('is-sequence-error');
    console.warn('LxA Nexus 3D scene unavailable:', error);
  }

  const activateChapter = (index) => {
    const next = Math.max(0, Math.min(chapters.length - 1, index));
    if (next === activeChapter) return;
    activeChapter = next;
    chapters.forEach((chapter, i) => chapter.classList.toggle('is-active', i === next));
    shots.forEach((shot, i) => shot.classList.toggle('is-active', i === next));
    if (currentIndex) currentIndex.textContent = String(next + 1).padStart(2, '0');
    videos.forEach((video) => {
      const current = Number(video.closest('.nexus-visual-shot')?.dataset.visual) === next;
      if (current && visible && !reducedMotion) video.play().catch(() => {});
      else video.pause();
    });
    if (!reducedMotion) {
      const heading = chapters[next]?.querySelector('h1, h2');
      if (heading) gsap.fromTo(heading, { y: 18, opacity: 0.65 }, { y: 0, opacity: 1, duration: 0.48, ease: 'power3.out', overwrite: true });
    }
  };

  videos.forEach((video, index) => {
    video.muted = true;
    video.playsInline = true;
    video.loop = true;
    video.preload = index === 0 ? 'metadata' : 'none';
    video.addEventListener('error', () => video.closest('.nexus-visual-shot')?.classList.add('is-media-fallback'), { once: true });
  });

  const update = () => {
    const progress = Math.max(0, Math.min(1, state.progress));
    activateChapter(Math.min(chapters.length - 1, Math.floor(progress * chapters.length)));
  };
  activateChapter(0);

  if (!reducedMotion) {
    gsap.to(state, {
      progress: 1, ease: 'none', onUpdate: update,
      scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.35, invalidateOnRefresh: true }
    });
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      const activeVideo = shots[activeChapter]?.querySelector('video');
      if (activeVideo) visible ? activeVideo.play().catch(() => {}) : activeVideo.pause();
    }, { threshold: 0 });
    observer.observe(root);
  } else {
    chapters.forEach((chapter) => chapter.classList.add('is-active'));
    shots.forEach((shot, index) => shot.classList.toggle('is-active', index === 0));
  }

  addEventListener('pagehide', () => {
    videos.forEach((video) => video.pause());
    if (raf) cancelAnimationFrame(raf);
    resizeObserver?.disconnect();
    renderer?.dispose();
  }, { once: true });
}
