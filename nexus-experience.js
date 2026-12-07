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

    // A single, physically grounded architectural sculpture.
    // The object is designed as a crafted bronze portal, not a floating sci-fi mechanism.
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMappingExposure = 1.05;

    scene.add(new THREE.HemisphereLight(0xe7dfcf, 0x28231b, 1.55));

    const keyLight = new THREE.DirectionalLight(0xffe0ad, 3.1);
    keyLight.position.set(-3.8, 6.5, 5.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
    keyLight.shadow.camera.left = -7;
    keyLight.shadow.camera.right = 7;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -7;
    keyLight.shadow.bias = -0.00025;
    scene.add(keyLight);

    const softFill = new THREE.DirectionalLight(0x9d8765, 1.15);
    softFill.position.set(4, 1.5, -4);
    scene.add(softFill);

    const stone = new THREE.MeshStandardMaterial({
      color: 0x38332a,
      metalness: 0.32,
      roughness: 0.62
    });
    const bronzeEdge = new THREE.MeshStandardMaterial({
      color: 0xb08a50,
      metalness: 0.78,
      roughness: 0.34
    });

    // Thick portal silhouette with a real opening through its centre.
    const outerWidth = 3.05;
    const outerHeight = 4.35;
    const innerWidth = 1.48;
    const innerHeight = 2.92;
    const portalShape = new THREE.Shape();
    portalShape.moveTo(-outerWidth / 2, -outerHeight / 2);
    portalShape.lineTo(-outerWidth / 2, outerHeight / 2);
    portalShape.lineTo(outerWidth / 2, outerHeight / 2);
    portalShape.lineTo(outerWidth / 2, -outerHeight / 2);
    portalShape.closePath();

    const opening = new THREE.Path();
    opening.moveTo(-innerWidth / 2, -innerHeight / 2);
    opening.lineTo(innerWidth / 2, -innerHeight / 2);
    opening.lineTo(innerWidth / 2, innerHeight / 2);
    opening.lineTo(-innerWidth / 2, innerHeight / 2);
    opening.closePath();
    portalShape.holes.push(opening);

    const portalGeometry = new THREE.ExtrudeGeometry(portalShape, {
      depth: 0.52,
      bevelEnabled: true,
      bevelSegments: 5,
      steps: 1,
      bevelSize: 0.075,
      bevelThickness: 0.075,
      curveSegments: 12
    });
    portalGeometry.computeVertexNormals();

    const portal = new THREE.Mesh(portalGeometry, [stone, bronzeEdge]);
    portal.castShadow = true;
    portal.receiveShadow = true;
    portal.position.set(mobile ? 0.48 : 1.72, -0.04, 0);
    portal.rotation.y = -0.12;
    portal.scale.setScalar(mobile ? 0.76 : 1);
    scene.add(portal);

    // A restrained architectural plinth grounds the sculpture in the space.
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(3.55, 0.12, 1.45),
      new THREE.MeshStandardMaterial({ color: 0x171510, metalness: 0.22, roughness: 0.78 })
    );
    plinth.position.set(mobile ? 0.48 : 1.72, -2.27, 0.12);
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    scene.add(plinth);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(200, 200),
      new THREE.MeshStandardMaterial({ color: 0x090908, roughness: 0.94, metalness: 0.04 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -2.34;
    ground.receiveShadow = true;
    scene.add(ground);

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
        pointerX = (event.clientX / window.innerWidth - 0.5) * 0.18;
        pointerY = (event.clientY / window.innerHeight - 0.5) * 0.12;
      }, { passive: true });
    } else {
      chapters.forEach((chapter) => chapter.classList.add('is-active'));
    }

    let clock = 0;
    const render = () => {
      clock += 0.006;
      const p = scrollState.progress;
      if (!reducedMotion) {
        // Slow, deliberate camera drift; the sculpture itself barely moves.
        portal.rotation.y = -0.12 + p * 0.16 + pointerX * 0.35;
        portal.rotation.x = pointerY * 0.16;
        portal.position.y = -0.04 + Math.sin(p * Math.PI) * 0.055;
        camera.position.x += ((mobile ? 0.15 : 0.2) + pointerX * 0.8 - camera.position.x) * 0.018;
        camera.position.y += (0.08 - pointerY * 0.6 - camera.position.y) * 0.018;
        camera.position.z = 8.8 - Math.sin(p * Math.PI) * 0.42;
        camera.lookAt(mobile ? 0.35 : 0.72, 0.05, 0);
        portal.scale.setScalar((mobile ? 0.76 : 1) + Math.sin(p * Math.PI) * 0.018);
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
