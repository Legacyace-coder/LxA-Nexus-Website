import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { gsap } from 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/index.js';
import { ScrollTrigger } from 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/ScrollTrigger.js';

gsap.registerPlugin(ScrollTrigger);

const root = document.querySelector('.nexus-experience');
if (root) {
  const canvas = root.querySelector('.nexus-sequence-canvas');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrollState = { progress: 0 };
  let renderer, resizeObserver, raf = 0, visible = true, lastTime = 0;

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.65));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(31, 1, 0.1, 100);
    const ambient = new THREE.HemisphereLight(0xf1dfbd, 0x17120a, 1.7);
    scene.add(ambient);

    const key = new THREE.DirectionalLight(0xffe0ad, 3.1);
    key.position.set(-3.5, 4.5, 6);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xb78b4c, 2.25);
    rim.position.set(4, 1.5, -4);
    scene.add(rim);

    const lowFill = new THREE.PointLight(0x6f5128, 16, 18, 2);
    lowFill.position.set(0, -3.2, 2.5);
    scene.add(lowFill);

    const logoRig = new THREE.Group();
    scene.add(logoRig);

    // A restrained, beveled metal carrier gives the flat brand artwork real depth.
    const plateShape = new THREE.Shape();
    const w = 5.25, h = 2.18, r = 0.16;
    plateShape.moveTo(-w / 2 + r, -h / 2);
    plateShape.lineTo(w / 2 - r, -h / 2);
    plateShape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    plateShape.lineTo(w / 2, h / 2 - r);
    plateShape.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    plateShape.lineTo(-w / 2 + r, h / 2);
    plateShape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    plateShape.lineTo(-w / 2, -h / 2 + r);
    plateShape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);

    const plateGeometry = new THREE.ExtrudeGeometry(plateShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.045,
      bevelThickness: 0.045,
      curveSegments: 8
    });
    plateGeometry.center();

    const plate = new THREE.Mesh(
      plateGeometry,
      new THREE.MeshPhysicalMaterial({
        color: 0x302619,
        metalness: 0.82,
        roughness: 0.29,
        clearcoat: 0.85,
        clearcoatRoughness: 0.22
      })
    );
    logoRig.add(plate);

    const edge = new THREE.Mesh(
      new THREE.BoxGeometry(5.18, 2.11, 0.012),
      new THREE.MeshBasicMaterial({ color: 0x9b7845, transparent: true, opacity: 0.42 })
    );
    edge.position.z = 0.105;
    logoRig.add(edge);

    const logoMaterial = new THREE.MeshBasicMaterial({
      transparent: true,
      alphaTest: 0.015,
      side: THREE.DoubleSide,
      toneMapped: false
    });

    const textureLoader = new THREE.TextureLoader();
    textureLoader.load('assets/logo-full.webp', (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      logoMaterial.map = texture;
      logoMaterial.needsUpdate = true;

      const aspect = texture.image.width / texture.image.height;
      const maxWidth = 4.65;
      const maxHeight = 1.68;
      const width = Math.min(maxWidth, maxHeight * aspect);
      const height = width / aspect;
      const artworkGeometry = new THREE.PlaneGeometry(width, height);

      // Print the same mark on both faces so the logo remains readable
      // throughout a complete 360-degree camera orbit.
      const frontArtwork = new THREE.Mesh(artworkGeometry, logoMaterial);
      frontArtwork.position.set(0, 0, 0.125);
      logoRig.add(frontArtwork);

      const reverseArtwork = new THREE.Mesh(
        artworkGeometry,
        logoMaterial.clone()
      );
      reverseArtwork.position.set(0, 0, -0.125);
      reverseArtwork.rotation.y = Math.PI;
      logoRig.add(reverseArtwork);

      root.classList.add('nexus-logo-ready');
    }, undefined, (error) => {
      root.classList.add('nexus-webgl-fallback');
      console.warn('LxA Nexus logo texture could not be loaded:', error);
    });

    // Sparse, almost imperceptible flecks add depth without creating a separate scene.
    const dustCount = 230;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 15;
      dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 8;
      dustPositions[i * 3 + 2] = -2 - Math.random() * 7;
    }
    const dustGeometry = new THREE.BufferGeometry();
    dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dust = new THREE.Points(
      dustGeometry,
      new THREE.PointsMaterial({
        color: 0xc4a16a,
        size: 0.012,
        transparent: true,
        opacity: 0.28,
        depthWrite: false
      })
    );
    scene.add(dust);

    const resize = () => {
      const width = Math.max(1, canvas.clientWidth || innerWidth);
      const height = Math.max(1, canvas.clientHeight || innerHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      const mobile = width < 760;
      camera.fov = mobile ? 37 : 31;
      camera.position.z = mobile ? 9.5 : 8.2;
      logoRig.position.x = mobile ? 0 : 1.45;
      logoRig.position.y = mobile ? 0.72 : 0.05;
      camera.updateProjectionMatrix();
    };
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    addEventListener('resize', resize, { passive: true });
    resize();

    const render = (time = 0) => {
      raf = requestAnimationFrame(render);
      if (!visible || !renderer) return;

      const elapsed = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
      lastTime = time;
      const p = scrollState.progress;

      // Idle movement never stops. Scrolling adds a separate, scrubbed camera orbit.
      if (!reducedMotion) {
        logoRig.rotation.y += elapsed * 0.105;
        logoRig.rotation.x = Math.sin(time * 0.00022) * 0.035;
        logoRig.rotation.z = Math.sin(time * 0.00016) * 0.012;
        dust.rotation.y += elapsed * 0.006;
      }

      const orbit = p * Math.PI * 2;
      const pitch = Math.sin(p * Math.PI * 2) * 0.16;
      const radius = camera.aspect < 0.72 ? 9.5 : camera.aspect < 1 ? 8.8 : 8.15;
      const targetX = logoRig.position.x;
      const targetY = logoRig.position.y;
      camera.position.x = targetX + Math.sin(orbit) * radius;
      camera.position.y = targetY + pitch * 2.1;
      camera.position.z = Math.cos(orbit) * radius;
      camera.lookAt(targetX, targetY, 0);
      renderer.render(scene, camera);
    };

    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) lastTime = 0;
    }, { threshold: 0 });
    visibilityObserver.observe(root);

    if (!reducedMotion) {
      gsap.to(scrollState, {
        progress: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: root,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.8,
          invalidateOnRefresh: true
        }
      });
    }
    render();
  } catch (error) {
    root.classList.add('nexus-webgl-fallback');
    console.warn('LxA Nexus 3D scene unavailable:', error);
  }

  addEventListener('pagehide', () => {
    if (raf) cancelAnimationFrame(raf);
    resizeObserver?.disconnect();
    renderer?.dispose();
  }, { once: true });
}
