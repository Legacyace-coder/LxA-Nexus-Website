import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.166.1/build/three.module.js';
import { gsap } from 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/index.js';
import { ScrollTrigger } from 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/ScrollTrigger.js';

gsap.registerPlugin(ScrollTrigger);

const root = document.querySelector('.nexus-experience');
const canvas = root?.querySelector('.nexus-world-canvas');
if (!root || !canvas) {
  // Other pages intentionally do not load this experience.
} else {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = window.matchMedia('(max-width: 760px)').matches;
  const chapters = [...root.querySelectorAll('.nexus-chapter-copy')];
  const currentIndex = root.querySelector('.nexus-index-current');
  const scrollState = { progress: 0 };
  let activeChapter = 0;
  let pointerX = 0;
  let pointerY = 0;
  let visible = true;
  let renderer;

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: !mobile,
      powerPreference: 'high-performance'
    });
  } catch (error) {
    root.classList.add('nexus-webgl-fallback');
    console.warn('LxA Nexus 3D scene unavailable; using the static visual fallback.', error);
  }

  if (renderer) {
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x080807, 0.045);
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0.15, 0.15, 8.6);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.35 : 1.8));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    scene.add(new THREE.AmbientLight(0xc8a66d, 0.72));
    const keyLight = new THREE.PointLight(0xffd99a, 34, 24);
    keyLight.position.set(3.5, 3.2, 4.5);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(0x80643a, 24, 22);
    rimLight.position.set(-4, -2, -1);
    scene.add(rimLight);

    const gold = new THREE.MeshStandardMaterial({
      color: 0xb9955c, metalness: 0.88, roughness: 0.24
    });
    const paleGold = new THREE.MeshStandardMaterial({
      color: 0xe1c58e, metalness: 0.76, roughness: 0.3
    });
    const darkGold = new THREE.MeshStandardMaterial({
      color: 0x554126, metalness: 0.82, roughness: 0.38
    });
    const wireGold = new THREE.MeshBasicMaterial({
      color: 0xc7a66b, wireframe: true, transparent: true, opacity: 0.78
    });

    const world = new THREE.Group();
    const core = new THREE.Group();
    const architecture = new THREE.Group();
    const fragments = new THREE.Group();
    world.add(core, architecture, fragments);
    scene.add(world);

    // The central object: a suspended, machined metallic nucleus.
    [1.18, 1.48, 1.82].forEach((radius, index) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius, index === 1 ? 0.012 : 0.018, 8, 160),
        index === 1 ? paleGold : gold
      );
      ring.rotation.set(index * 0.46, index * 0.7, index * 0.28);
      core.add(ring);
    });
    const nucleus = new THREE.Mesh(new THREE.IcosahedronGeometry(0.72, 1), wireGold);
    core.add(nucleus);
    const innerCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), paleGold);
    core.add(innerCore);

    // Nested architectural portals create the monumental corridor.
    for (let i = 0; i < 5; i += 1) {
      const width = 2.45 + i * 0.48;
      const height = 3.05 + i * 0.58;
      const depth = -i * 0.72;
      const frame = new THREE.Group();
      const beam = new THREE.BoxGeometry(0.026, 0.026, 0.026);
      const points = [
        [0, height / 2, depth, width, 0.025, 0.025],
        [0, -height / 2, depth, width, 0.025, 0.025],
        [-width / 2, 0, depth, 0.025, height, 0.025],
        [width / 2, 0, depth, 0.025, height, 0.025]
      ];
      points.forEach(([x, y, z, sx, sy, sz], j) => {
        const bar = new THREE.Mesh(beam, j === 0 ? paleGold : darkGold);
        bar.position.set(x, y, z);
        bar.scale.set(sx / 0.026, sy / 0.026, sz / 0.026);
        frame.add(bar);
      });
      architecture.add(frame);
    }

    // Floating fragments become a kinetic, reconfigurable constellation.
    const fragmentGeometry = new THREE.BoxGeometry(0.075, 0.075, 0.075);
    const fragmentCount = mobile ? 22 : 38;
    for (let i = 0; i < fragmentCount; i += 1) {
      const mesh = new THREE.Mesh(fragmentGeometry, i % 4 === 0 ? paleGold : (i % 3 === 0 ? darkGold : gold));
      const angle = (i / fragmentCount) * Math.PI * 2;
      const radius = 2.05 + (i % 5) * 0.18;
      mesh.position.set(Math.cos(angle) * radius, Math.sin(angle * 1.7) * 1.4, Math.sin(angle) * 1.2);
      mesh.rotation.set(angle * 0.7, angle, 0);
      mesh.userData.baseY = mesh.position.y;
      fragments.add(mesh);
    }

    const particleCount = mobile ? 420 : 900;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i += 1) {
      particlePositions[i * 3] = (Math.random() - 0.5) * 14;
      particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 9;
      particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 12;
    }
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particles = new THREE.Points(
      particleGeometry,
      new THREE.PointsMaterial({ color: 0xb99a62, size: 0.012, transparent: true, opacity: 0.65 })
    );
    scene.add(particles);

    const resize = () => {
      const width = root.clientWidth;
      const height = window.innerHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const setChapter = (index) => {
      const next = Math.max(0, Math.min(chapters.length - 1, index));
      if (next === activeChapter) return;
      activeChapter = next;
      chapters.forEach((chapter, i) => chapter.classList.toggle('is-active', i === next));
      if (currentIndex) currentIndex.textContent = String(next + 1).padStart(2, '0');
      if (!reducedMotion) {
        const heading = chapters[next]?.querySelector('h1, h2');
        if (heading) gsap.fromTo(heading, { y: 18, skewY: 1.5 }, { y: 0, skewY: 0, duration: 0.75, ease: 'power3.out', overwrite: true });
      }
    };

    if (!reducedMotion) {
      gsap.to(scrollState, {
        progress: 1,
        ease: 'none',
        onUpdate: () => {
          const index = Math.min(3, Math.floor(scrollState.progress * 4));
          setChapter(index);
        },
        scrollTrigger: {
          trigger: root,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 1.25,
          invalidateOnRefresh: true
        }
      });

      window.addEventListener('pointermove', (event) => {
        pointerX = (event.clientX / window.innerWidth - 0.5) * 0.42;
        pointerY = (event.clientY / window.innerHeight - 0.5) * 0.3;
      }, { passive: true });
    } else {
      chapters.forEach((chapter) => chapter.classList.add('is-active'));
    }

    let clock = 0;
    const render = () => {
      clock += 0.006;
      const p = scrollState.progress;
      if (!reducedMotion) {
        core.rotation.x = 0.18 + p * 1.15 + pointerY * 0.35;
        core.rotation.y = clock * 0.18 + p * 2.1 + pointerX * 0.55;
        architecture.rotation.y = -0.08 + p * 0.5;
        architecture.rotation.x = p * 0.12;
        fragments.rotation.y = -clock * 0.08 - p * 1.1;
        fragments.children.forEach((piece, i) => {
          piece.rotation.x += 0.0009 * (i % 3 + 1);
          piece.rotation.z += 0.0007 * (i % 4 + 1);
          piece.position.y = piece.userData.baseY + Math.sin(clock * 1.7 + i) * 0.045;
        });
        camera.position.x += (pointerX * 1.4 - camera.position.x * 0.025) * 0.025;
        camera.position.y += (-pointerY * 1.2 - camera.position.y * 0.025) * 0.025;
        camera.position.z = 8.6 - Math.sin(p * Math.PI) * 1.1 + Math.max(0, p - 0.72) * 1.2;
        camera.lookAt(0.65 + p * 0.2, 0, -0.15);
        world.rotation.z = Math.sin(p * Math.PI * 2) * 0.08;
        world.scale.setScalar(1 + Math.sin(p * Math.PI) * 0.08);
        particles.rotation.y = clock * 0.012 + p * 0.18;
      }
      renderer.render(scene, camera);
    };

    if (reducedMotion) {
      render();
    } else {
      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        renderer.setAnimationLoop(visible ? render : null);
      }, { threshold: 0 });
      observer.observe(root);
      renderer.setAnimationLoop(render);
    }

    root.classList.add('nexus-world-ready');
  }
}
