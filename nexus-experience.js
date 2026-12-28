import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { gsap } from 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/index.js';
import { ScrollTrigger } from 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/ScrollTrigger.js';

gsap.registerPlugin(ScrollTrigger);

const root = document.querySelector('.nexus-experience, .nexus-global-experience');
const isGlobalBackground = Boolean(root?.classList.contains('nexus-global-experience'));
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

    // A compact, precision-finished medallion keeps the brand mark as the hero.
    // A camera-facing soft shadow gives the coin believable depth without a hard halo.
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const shadowContext = shadowCanvas.getContext('2d');
    const shadowGradient = shadowContext.createRadialGradient(128, 128, 28, 128, 128, 126);
    shadowGradient.addColorStop(0, 'rgba(0, 0, 0, 0.52)');
    shadowGradient.addColorStop(0.42, 'rgba(0, 0, 0, 0.28)');
    shadowGradient.addColorStop(0.72, 'rgba(0, 0, 0, 0.09)');
    shadowGradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    shadowContext.fillStyle = shadowGradient;
    shadowContext.fillRect(0, 0, 256, 256);
    const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
    const medallionShadow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: shadowTexture,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      toneMapped: false
    }));
    medallionShadow.position.set(0.09, -0.13, -0.22);
    medallionShadow.scale.set(2.05, 1.28, 1);
    logoRig.add(medallionShadow);

    // The plaque follows the logo's wide silhouette, with a restrained rounded
    // edge and a fine metallic contour instead of a large circular carrier.
    const plaqueShape = new THREE.Shape();
    const plaqueWidth = 1.54;
    const plaqueHeight = 0.78;
    const corner = 0.15;
    const halfW = plaqueWidth / 2;
    const halfH = plaqueHeight / 2;
    plaqueShape.moveTo(-halfW + corner, -halfH);
    plaqueShape.lineTo(halfW - corner, -halfH);
    plaqueShape.quadraticCurveTo(halfW, -halfH, halfW, -halfH + corner);
    plaqueShape.lineTo(halfW, halfH - corner);
    plaqueShape.quadraticCurveTo(halfW, halfH, halfW - corner, halfH);
    plaqueShape.lineTo(-halfW + corner, halfH);
    plaqueShape.quadraticCurveTo(-halfW, halfH, -halfW, halfH - corner);
    plaqueShape.lineTo(-halfW, -halfH + corner);
    plaqueShape.quadraticCurveTo(-halfW, -halfH, -halfW + corner, -halfH);

    const plate = new THREE.Mesh(
      new THREE.ExtrudeGeometry(plaqueShape, {
        depth: 0.1,
        bevelEnabled: true,
        bevelSegments: 4,
        steps: 1,
        bevelSize: 0.018,
        bevelThickness: 0.018,
        curveSegments: 16
      }),
      new THREE.MeshPhysicalMaterial({
        color: 0x090909,
        metalness: 0.68,
        roughness: 0.29,
        clearcoat: 0.9,
        clearcoatRoughness: 0.19
      })
    );
    plate.position.z = -0.05;
    logoRig.add(plate);

    const plaqueOutlinePoints = plaqueShape.getPoints(64);
    const plaqueOutlineCurve = new THREE.CatmullRomCurve3(
      plaqueOutlinePoints.map((point) => new THREE.Vector3(point.x, point.y, 0)),
      true
    );
    const goldRimMaterial = new THREE.MeshStandardMaterial({
      color: 0xb9955d,
      metalness: 0.95,
      roughness: 0.2
    });
    const frontRim = new THREE.Mesh(
      new THREE.TubeGeometry(plaqueOutlineCurve, 160, 0.007, 8, true),
      goldRimMaterial
    );
    frontRim.position.z = 0.071;
    logoRig.add(frontRim);

    const backRim = new THREE.Mesh(
      new THREE.TubeGeometry(plaqueOutlineCurve, 160, 0.007, 8, true),
      goldRimMaterial
    );
    backRim.position.z = -0.071;
    backRim.rotation.y = Math.PI;
    logoRig.add(backRim);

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
      const maxWidth = 1.42;
      const maxHeight = 0.66;
      const width = Math.min(maxWidth, maxHeight * aspect);
      const height = width / aspect;
      const artworkGeometry = new THREE.PlaneGeometry(width, height);

      // Print the same mark on both faces so the logo remains readable
      // throughout a complete 360-degree camera orbit.
      const frontArtwork = new THREE.Mesh(artworkGeometry, logoMaterial);
      frontArtwork.position.set(0, 0, 0.076);
      logoRig.add(frontArtwork);

      const reverseArtwork = new THREE.Mesh(
        artworkGeometry,
        logoMaterial.clone()
      );
      reverseArtwork.position.set(0, 0, -0.076);
      reverseArtwork.rotation.y = Math.PI;
      logoRig.add(reverseArtwork);

      root.classList.add('nexus-logo-ready');
    }, undefined, (error) => {
      root.classList.add('nexus-webgl-fallback');
      console.warn('LxA Nexus logo texture could not be loaded:', error);
    });

    // Floating starfield: warm pinpoints at varied depths create gentle parallax
    // around the mark without competing with the logo.
    const starCount = 260;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 19;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 11;
      starPositions[i * 3 + 2] = -1.8 - Math.random() * 10;
      const tint = Math.random() > 0.72 ? new THREE.Color(0xd8b777) : new THREE.Color(0xe8e4da);
      starColors[i * 3] = tint.r;
      starColors[i * 3 + 1] = tint.g;
      starColors[i * 3 + 2] = tint.b;
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeometry.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const stars = new THREE.Points(
      starGeometry,
      new THREE.PointsMaterial({
        size: 0.026,
        sizeAttenuation: true,
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
        depthWrite: false
      })
    );
    scene.add(stars);

    // A smaller, softer layer adds depth behind the brighter star points.
    const dustCount = 190;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 17;
      dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 10;
      dustPositions[i * 3 + 2] = -3 - Math.random() * 9;
    }
    const dustGeometry = new THREE.BufferGeometry();
    dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dust = new THREE.Points(
      dustGeometry,
      new THREE.PointsMaterial({
        color: 0xc4a16a,
        size: 0.012,
        transparent: true,
        opacity: 0.22,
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
      logoRig.position.x = isGlobalBackground ? (mobile ? 0 : 2.15) : (mobile ? 0 : 1.45);
      logoRig.position.y = isGlobalBackground ? (mobile ? 0.35 : 0.05) : (mobile ? 0.72 : 0.05);
      if (isGlobalBackground) camera.position.z = mobile ? 10.8 : 9.8;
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
        logoRig.rotation.y += elapsed * 0.52; // Continuous coin-like spin; never resets at the end of a cycle.
        logoRig.rotation.x = Math.sin(time * 0.00022) * 0.035;
        logoRig.rotation.z = Math.sin(time * 0.00016) * 0.012;
        dust.rotation.y += elapsed * 0.006;
        stars.rotation.y += elapsed * 0.012;
        stars.rotation.x = Math.sin(time * 0.00012) * 0.018;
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

    if (!reducedMotion && !isGlobalBackground) {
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
