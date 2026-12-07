import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { gsap } from 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/index.js';
import { ScrollTrigger } from 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/ScrollTrigger.js';

gsap.registerPlugin(ScrollTrigger);

const root = document.querySelector('.nexus-experience');
if (root) {
  const canvas = root.querySelector('.nexus-sequence-canvas');
  const chapters = [...root.querySelectorAll('.nexus-chapter-copy')];
  const currentIndex = root.querySelector('.nexus-index-current');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = { progress: 0 };
  let renderer, resizeObserver, raf = 0, visible = true, activeChapter = -1, baseCameraDistance = 10;

  const gold = 0xc7a56a;
  const goldLight = 0xe8d2a6;

  try {
    renderer = new THREE.WebGLRenderer({
      canvas, antialias: true, alpha: false,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x080807);
    scene.fog = new THREE.FogExp2(0x080807, 0.026);
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0, 10);

    scene.add(new THREE.AmbientLight(0x9b8a70, 1.25));
    const key = new THREE.PointLight(0xffd99a, 115, 32, 2);
    key.position.set(3.5, 4.5, 5);
    scene.add(key);
    const rim = new THREE.PointLight(0x9b7137, 90, 30, 2);
    rim.position.set(-4, -2, -3);
    scene.add(rim);
    const fill = new THREE.PointLight(0x6d5634, 45, 24, 2);
    fill.position.set(2, -4, 2);
    scene.add(fill);

    const world = new THREE.Group();
    scene.add(world);
    const brand = new THREE.Group();
    brand.position.set(1.5, 0.08, 0);
    world.add(brand);

    const metal = new THREE.MeshPhysicalMaterial({
      color: gold, metalness: 0.94, roughness: 0.2,
      clearcoat: 1, clearcoatRoughness: 0.14
    });
    const softMetal = new THREE.MeshPhysicalMaterial({
      color: goldLight, metalness: 0.88, roughness: 0.28,
      clearcoat: 0.8
    });

    const logoAssembly = new THREE.Group();
    brand.add(logoAssembly);
    const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(2.22, 0.026, 16, 220), metal);
    ringOuter.rotation.set(0.32, 0.12, -0.23);
    logoAssembly.add(ringOuter);
    const ringOrbit = new THREE.Mesh(
      new THREE.TorusGeometry(2.38, 0.009, 8, 200),
      new THREE.MeshBasicMaterial({ color: goldLight, transparent: true, opacity: 0.58 })
    );
    ringOrbit.rotation.set(-0.52, 0.18, 0.43);
    logoAssembly.add(ringOrbit);
    const ringInner = new THREE.Mesh(
      new THREE.TorusGeometry(1.92, 0.008, 8, 180),
      new THREE.MeshBasicMaterial({ color: gold, transparent: true, opacity: 0.32 })
    );
    ringInner.rotation.set(0.1, 0.58, 0.12);
    logoAssembly.add(ringInner);

    const halo = new THREE.Mesh(
      new THREE.CircleGeometry(2.05, 96),
      new THREE.MeshBasicMaterial({ color: 0x8b642d, transparent: true, opacity: 0.07, side: THREE.DoubleSide })
    );
    halo.position.z = -0.38;
    logoAssembly.add(halo);

    const logoMaterial = new THREE.MeshPhysicalMaterial({
      transparent: true, alphaTest: 0.025, side: THREE.DoubleSide,
      roughness: 0.28, metalness: 0.24, clearcoat: 0.95,
      clearcoatRoughness: 0.16
    });
    new THREE.TextureLoader().load('assets/logo-full.webp', (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const width = 3.85;
      const height = width / (texture.image.width / texture.image.height);
      logoMaterial.map = texture;
      logoMaterial.needsUpdate = true;
      const logo = new THREE.Mesh(new THREE.PlaneGeometry(width, height), logoMaterial);
      logo.position.z = 0.18;
      logoAssembly.add(logo);
      canvas.closest('.nexus-visual-shot')?.classList.add('is-sequence-ready');
    }, undefined, () => canvas.closest('.nexus-visual-shot')?.classList.add('is-sequence-error'));

    // Product architecture: precision frames, interface-like panels and a floating cube.
    const productWorld = new THREE.Group();
    productWorld.position.set(1.35, 0, -0.3);
    productWorld.visible = false;
    world.add(productWorld);

    const frameMaterial = new THREE.MeshBasicMaterial({
      color: goldLight, wireframe: true, transparent: true, opacity: 0.42
    });
    const frameA = new THREE.Mesh(new THREE.BoxGeometry(3.9, 2.65, 0.16), frameMaterial);
    frameA.position.set(0.1, 0, -0.25);
    productWorld.add(frameA);
    const frameB = new THREE.Mesh(new THREE.BoxGeometry(3.25, 2.1, 0.12), frameMaterial);
    frameB.position.set(0.1, 0, 0.1);
    productWorld.add(frameB);

    const panelMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x17140e, metalness: 0.62, roughness: 0.32,
      transparent: true, opacity: 0.88, side: THREE.DoubleSide
    });
    for (let i = 0; i < 4; i++) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 1.45), panelMaterial);
      panel.position.set(-1.2 + i * 0.82, 0, 0.28);
      productWorld.add(panel);
      const line = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.018, 0.018),
        new THREE.MeshBasicMaterial({ color: i === 0 ? goldLight : 0x8e754b, transparent: true, opacity: 0.85 })
      );
      line.position.set(-1.2 + i * 0.82, 0.42, 0.32);
      productWorld.add(line);
    }
    const productCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.72, 1), metal);
    productCore.position.set(0.1, 0, 1.05);
    productWorld.add(productCore);

    // Connected engineering world: orbiting nodes and a precise constellation.
    const networkWorld = new THREE.Group();
    networkWorld.position.set(1.35, 0.05, 0);
    networkWorld.visible = false;
    world.add(networkWorld);
    const nodePositions = [];
    const nodeCount = 34;
    for (let i = 0; i < nodeCount; i++) {
      const a = (i / nodeCount) * Math.PI * 2;
      const radius = 1.45 + (i % 4) * 0.23;
      nodePositions.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius * 0.7, (i % 5 - 2) * 0.22));
    }
    const nodeMaterial = new THREE.MeshStandardMaterial({
      color: goldLight, metalness: 0.8, roughness: 0.24,
      emissive: 0x5b3d16, emissiveIntensity: 0.55
    });
    nodePositions.forEach((point, i) => {
      const node = new THREE.Mesh(new THREE.SphereGeometry(i % 5 === 0 ? 0.075 : 0.042, 12, 12), nodeMaterial);
      node.position.copy(point);
      networkWorld.add(node);
      if (i % 2 === 0) {
        const next = nodePositions[(i + 5) % nodeCount];
        const geometry = new THREE.BufferGeometry().setFromPoints([point, next]);
        networkWorld.add(new THREE.Line(geometry, new THREE.LineBasicMaterial({
          color: gold, transparent: true, opacity: 0.42
        })));
      }
    });
    const networkRing = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.012, 8, 180), softMetal);
    networkRing.rotation.set(0.7, 0.25, 0.2);
    networkWorld.add(networkRing);

    // Future / learning chapter: a slowly unfolding orbital sculpture.
    const futureWorld = new THREE.Group();
    futureWorld.position.set(1.45, 0, 0);
    futureWorld.visible = false;
    world.add(futureWorld);
    const futureCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.86, 1), metal);
    futureWorld.add(futureCore);
    for (let i = 0; i < 5; i++) {
      const orbit = new THREE.Mesh(
        new THREE.TorusGeometry(1.3 + i * 0.28, 0.009 + (i % 2) * 0.006, 8, 160),
        new THREE.MeshBasicMaterial({ color: i % 2 ? gold : goldLight, transparent: true, opacity: 0.5 - i * 0.045 })
      );
      orbit.rotation.set(0.25 + i * 0.27, 0.18 + i * 0.22, i * 0.19);
      futureWorld.add(orbit);
    }

    // Shared particle field; warm metal tones only.
    const particleCount = 1250;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      particlePositions[i * 3] = (Math.random() - 0.5) * 19;
      particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 11;
      particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 14 - 2;
    }
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particles = new THREE.Points(
      particleGeometry,
      new THREE.PointsMaterial({
        color: 0xd6b477, size: 0.021, transparent: true,
        opacity: 0.65, depthWrite: false, sizeAttenuation: true
      })
    );
    scene.add(particles);

    const resize = () => {
      const width = Math.max(1, canvas.clientWidth || innerWidth);
      const height = Math.max(1, canvas.clientHeight || innerHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      baseCameraDistance = camera.aspect < 0.8 ? 7.8 / camera.aspect : 10;
      const compact = camera.aspect < 0.8;
      brand.position.x = compact ? 0.15 : 1.5;
      productWorld.position.x = compact ? 0.15 : 1.35;
      networkWorld.position.x = compact ? 0.15 : 1.35;
      futureWorld.position.x = compact ? 0.15 : 1.45;
      camera.updateProjectionMatrix();
    };
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    addEventListener('resize', resize, { passive: true });
    resize();

    const setWorld = (progress) => {
      const phase = Math.min(3, Math.floor(progress * 4));
      logoAssembly.visible = phase === 0;
      productWorld.visible = phase === 1;
      networkWorld.visible = phase === 2;
      futureWorld.visible = phase === 3;
      return phase;
    };

    const render = (time = 0) => {
      raf = requestAnimationFrame(render);
      if (!visible || !renderer) return;
      const t = time * 0.00022;
      const p = state.progress;
      const phase = setWorld(p);
      logoAssembly.rotation.y = Math.sin(t * 0.8) * 0.08 + p * 0.24;
      logoAssembly.rotation.x = Math.sin(t * 0.55) * 0.035;
      ringOrbit.rotation.z = t * 0.22 + p * 0.7;
      productWorld.rotation.y = Math.sin(t * 0.7) * 0.09 + (p - 0.25) * 0.45;
      productCore.rotation.x = t * 0.45;
      productCore.rotation.y = t * 0.62;
      networkWorld.rotation.y = t * 0.13 + p * 0.4;
      networkWorld.rotation.z = Math.sin(t * 0.4) * 0.06;
      networkRing.rotation.z = -t * 0.16;
      futureWorld.rotation.y = t * 0.12 + p * 0.25;
      futureWorld.rotation.x = Math.sin(t * 0.3) * 0.05;
      futureCore.rotation.set(t * 0.18, t * 0.32, t * 0.12);
      particles.rotation.y = t * 0.035;
      particles.rotation.x = Math.sin(t * 0.2) * 0.025;

      const phaseProgress = (p * 4) % 1;
      const drift = Math.sin(phaseProgress * Math.PI) * 0.32;
      camera.position.x = Math.sin(p * Math.PI * 2) * 0.5;
      camera.position.y = Math.cos(p * Math.PI * 2) * 0.16;
      camera.position.z = baseCameraDistance - drift - Math.sin(p * Math.PI) * 0.55;
      camera.lookAt(camera.aspect < 0.8 ? 0 : 0.22, 0, 0);
      key.intensity = 105 + Math.sin(t * 1.2) * 12 + phase * 5;
      renderer.render(scene, camera);
    };

    if (!reducedMotion) render();
    else renderer.render(scene, camera);
  } catch (error) {
    root.classList.add('nexus-webgl-fallback');
    console.warn('LxA Nexus 3D scene unavailable:', error);
  }

  const activateChapter = (index) => {
    const next = Math.max(0, Math.min(chapters.length - 1, index));
    if (next === activeChapter) return;
    activeChapter = next;
    chapters.forEach((chapter, i) => chapter.classList.toggle('is-active', i === next));
    if (currentIndex) currentIndex.textContent = String(next + 1).padStart(2, '0');
    if (!reducedMotion) {
      const heading = chapters[next]?.querySelector('h1, h2');
      if (heading) gsap.fromTo(
        heading, { y: 22, opacity: 0.68 },
        { y: 0, opacity: 1, duration: 0.62, ease: 'power3.out', overwrite: true }
      );
    }
  };

  const updateChapter = () => {
    const progress = Math.max(0, Math.min(0.9999, state.progress));
    activateChapter(Math.floor(progress * chapters.length));
  };
  activateChapter(0);

  if (!reducedMotion && !root.classList.contains('nexus-webgl-fallback')) {
    gsap.to(state, {
      progress: 1,
      ease: 'none',
      onUpdate: updateChapter,
      scrollTrigger: {
        trigger: root,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.55,
        invalidateOnRefresh: true
      }
    });
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    }, { threshold: 0 });
    visibilityObserver.observe(root);
  } else {
    chapters.forEach((chapter) => chapter.classList.add('is-active'));
  }

  addEventListener('pagehide', () => {
    if (raf) cancelAnimationFrame(raf);
    resizeObserver?.disconnect();
    renderer?.dispose();
  }, { once: true });
}
