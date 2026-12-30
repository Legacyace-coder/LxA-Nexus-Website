import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const root = document.querySelector('.nexus-experience, .nexus-global-experience');
const isGlobalBackground = Boolean(root?.classList.contains('nexus-global-experience'));
if (root) {
  const canvas = root.querySelector('.nexus-sequence-canvas');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrollState = { progress: 0 };
  const heroCopy = root.querySelector('.nexus-hero-copy');
  const heroKicker = heroCopy?.querySelector('.nexus-kicker');
  const heroHeading = heroCopy?.querySelector('h1');
  const heroDescription = heroCopy?.querySelector('p');
  const heroChapters = [
    { at: 0, kicker: 'LxA NEXUS / TECHNOLOGY STUDIO', heading: 'Technology<br>that <em>moves you.</em>', description: 'We design and build websites, digital platforms, and practical technology solutions that help businesses move forward.' },
    { at: 0.27, kicker: '01 / BUILD WITH PURPOSE', heading: 'Ideas into<br><em>experiences.</em>', description: 'From the first sketch to the final line of code, we turn ambitious ideas into useful digital products.' },
    { at: 0.53, kicker: '02 / ENGINEER WITH CARE', heading: 'Built to work.<br><em>Made to grow.</em>', description: 'Thoughtful engineering, reliable systems, and clean experiences give your business room to move.' },
    { at: 0.78, kicker: '03 / MOVE WHAT’S NEXT', heading: 'Your next move<br>starts <em>here.</em>', description: 'Whether you are launching, improving, or learning, LxA Nexus is ready to build the next chapter with you.' }
  ];
  let activeHeroChapter = -1;
  const updateHeroCopy = (progress) => {
    if (isGlobalBackground || !heroCopy || !heroHeading || !heroDescription || !heroKicker) return;
    let next = 0;
    for (let i = 1; i < heroChapters.length; i++) {
      if (progress >= heroChapters[i].at) next = i;
    }
    if (next === activeHeroChapter) return;
    activeHeroChapter = next;
    const chapter = heroChapters[next];
    heroCopy.classList.add('is-changing');
    window.setTimeout(() => {
      if (!heroCopy.isConnected || activeHeroChapter !== next) return;
      heroKicker.textContent = chapter.kicker;
      heroHeading.innerHTML = chapter.heading;
      heroDescription.textContent = chapter.description;
      heroCopy.classList.remove('is-changing');
    }, 180);
  };


  let renderer, resizeObserver, visibilityObserver, raf = 0, visible = true, lastTime = 0;
  let previousScatterAmount = -1;
  let handleVisibilityChange = null;
  let updateScrollState = null;
  let handleResize = null;

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 760 ? 1.15 : 1.4));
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
    let logoBaseY = 0;
    let cameraDistance = 8.2;
    scene.add(logoRig);

    // A soft, camera-facing shadow anchors the floating particle mark.
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const shadowContext = shadowCanvas.getContext('2d');
    const shadowGradient = shadowContext.createRadialGradient(128, 128, 24, 128, 128, 126);
    shadowGradient.addColorStop(0, 'rgba(0, 0, 0, 0.44)');
    shadowGradient.addColorStop(0.48, 'rgba(0, 0, 0, 0.2)');
    shadowGradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    shadowContext.fillStyle = shadowGradient;
    shadowContext.fillRect(0, 0, 256, 256);
    const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
    const logoShadow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: shadowTexture,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      toneMapped: false
    }));
    logoShadow.position.set(0.08, -0.18, -0.72);
    logoShadow.scale.set(2.7, 1.45, 1);
    logoRig.add(logoShadow);

    let particlePositionAttribute = null;
    let particleBasePositions = null;
    let particleScatterPositions = null;
    let particleMaterial = null;
    let particleColorAttribute = null;
    const particleGoldFlags = [];
    const particleBrightness = [];
    let starsColorAttribute = null;
    let starsMaterial = null;
    let dustMaterial = null;
    let themeObserver = null;

    // The official artwork supplies both the crisp logo surface and the exact
    // alpha silhouette from which its matching particles are sampled.
    const textureLoader = new THREE.TextureLoader();
    textureLoader.load('assets/logo-full.webp', (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
      const source = texture.image;
      const sampleCanvas = document.createElement('canvas');
      const sampleContext = sampleCanvas.getContext('2d', { willReadFrequently: true });
      const maxSampleWidth = 420;
      const scale = Math.min(1, maxSampleWidth / source.width);
      sampleCanvas.width = Math.max(1, Math.round(source.width * scale));
      sampleCanvas.height = Math.max(1, Math.round(source.height * scale));
      sampleContext.drawImage(source, 0, 0, sampleCanvas.width, sampleCanvas.height);
      const pixels = sampleContext.getImageData(0, 0, sampleCanvas.width, sampleCanvas.height).data;

      const aspect = source.width / source.height;
      const logoWidth = window.innerWidth < 760 ? 2.62 : 2.12;
      const logoHeight = logoWidth / aspect;
      const step = Math.max(2, Math.round(sampleCanvas.width / 180));
      const positions = [];
      const colors = [];
      const random = (min, max) => min + Math.random() * (max - min);

      for (let y = 0; y < sampleCanvas.height; y += step) {
        for (let x = 0; x < sampleCanvas.width; x += step) {
          const index = (y * sampleCanvas.width + x) * 4;
          const alpha = pixels[index + 3] / 255;
          if (alpha < 0.28) continue;

          const luminance = (pixels[index] * 0.2126 + pixels[index + 1] * 0.7152 + pixels[index + 2] * 0.0722) / 255;
          const px = (x / sampleCanvas.width - 0.5) * logoWidth;
          const py = (0.5 - y / sampleCanvas.height) * logoHeight;
          // Keep particles anchored to the exact sampled logo pixels.
          positions.push(px, py, 0);

          const gold = Math.random() > 0.42;
          const brightness = 0.68 + luminance * 0.34;
          particleGoldFlags.push(gold ? 1 : 0);
          particleBrightness.push(brightness);
          colors.push(0, 0, 0);
        }
      }

      const particleGeometry = new THREE.BufferGeometry();
      particleGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      particleGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      particleGeometry.computeBoundingSphere();
      // Include the full dispersed range so Three.js never culls particles mid-transition.
      particleGeometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 5.5);

      particlePositionAttribute = particleGeometry.getAttribute('position');
      particleColorAttribute = particleGeometry.getAttribute('color');
      particleBasePositions = particlePositionAttribute.array.slice();
      particleScatterPositions = new Float32Array(particleBasePositions.length);
      for (let i = 0; i < particleBasePositions.length; i += 3) {
        const dx = random(-1, 1);
        const dy = random(-1, 1);
        const dz = random(-1, 1);
        const length = Math.max(0.001, Math.hypot(dx, dy, dz));
        const distance = random(1.15, 3.35);
        particleScatterPositions[i] = particleBasePositions[i] + (dx / length) * distance;
        particleScatterPositions[i + 1] = particleBasePositions[i + 1] + (dy / length) * distance;
        particleScatterPositions[i + 2] = particleBasePositions[i + 2] + (dz / length) * distance;
      }

      particleMaterial = new THREE.PointsMaterial({
        size: 0.023,
        sizeAttenuation: true,
        vertexColors: true,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const particleLogo = new THREE.Points(particleGeometry, particleMaterial);
      particleLogo.renderOrder = 4;
      logoRig.add(particleLogo);
      applyTheme();

      root.classList.add('nexus-logo-ready');
    }, undefined, (error) => {
      root.classList.add('nexus-webgl-fallback');
      console.warn('LxA Nexus particle logo texture could not be loaded:', error);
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
    starsColorAttribute = starGeometry.getAttribute('color');
    starsMaterial = new THREE.PointsMaterial({
      size: 0.026,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    });
    const stars = new THREE.Points(starGeometry, starsMaterial);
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
    dustMaterial = new THREE.PointsMaterial({
      color: 0xc4a16a,
      size: 0.012,
      transparent: true,
      opacity: 0.22,
      depthWrite: false
    });
    const dust = new THREE.Points(dustGeometry, dustMaterial);
    scene.add(dust);

    // Keep the shared particle field legible against both brand themes.
    const applyTheme = () => {
      const light = document.documentElement.getAttribute('data-theme') === 'light';
      if (particleColorAttribute) {
        for (let i = 0; i < particleGoldFlags.length; i++) {
          const tint = new THREE.Color(light
            ? (particleGoldFlags[i] ? 0x79501d : 0x987447)
            : (particleGoldFlags[i] ? 0xc9a35f : 0xf0e9d9));
          const brightness = particleBrightness[i] * (light ? 1.12 : 1);
          particleColorAttribute.setXYZ(i, tint.r * brightness, tint.g * brightness, tint.b * brightness);
        }
        particleColorAttribute.needsUpdate = true;
      }
      if (particleMaterial) {
        particleMaterial.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
        particleMaterial.opacity = light ? 1 : 0.92;
        particleMaterial.needsUpdate = true;
      }
      if (starsColorAttribute) {
        for (let i = 0; i < starCount; i++) {
          const tint = light
            ? (i % 4 === 0 ? new THREE.Color(0x92703f) : new THREE.Color(0x9a8a70))
            : (i % 4 === 0 ? new THREE.Color(0xd8b777) : new THREE.Color(0xe8e4da));
          starsColorAttribute.setXYZ(i, tint.r, tint.g, tint.b);
        }
        starsColorAttribute.needsUpdate = true;
      }
      if (starsMaterial) starsMaterial.opacity = light ? 0.62 : 0.72;
      if (dustMaterial) {
        dustMaterial.color.setHex(light ? 0x9a7848 : 0xc4a16a);
        dustMaterial.opacity = light ? 0.32 : 0.22;
      }
      if (logoShadow) logoShadow.material.opacity = light ? 0.2 : 0.72;
    };
    applyTheme();
    themeObserver = new MutationObserver(applyTheme);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    const resize = () => {
      const width = Math.max(1, canvas.clientWidth || innerWidth);
      const height = Math.max(1, canvas.clientHeight || innerHeight);
      const pixelRatio = Math.min(devicePixelRatio || 1, width < 760 ? 1.15 : 1.4);
      if (renderer.getPixelRatio() !== pixelRatio) renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      const mobile = width < 760;
      camera.fov = mobile ? 36 : 31;
      cameraDistance = isGlobalBackground ? (mobile ? 8.8 : 9.8) : (mobile ? 8.1 : 8.2);
      camera.position.z = cameraDistance;
      logoRig.position.x = isGlobalBackground ? (mobile ? 0 : 2.15) : (mobile ? 0 : 1.45);
      logoRig.position.y = isGlobalBackground ? (mobile ? 0.35 : 0.05) : (mobile ? 1.18 : 0.05);
      logoBaseY = logoRig.position.y;
      camera.updateProjectionMatrix();
    };
    handleResize = resize;
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    addEventListener('resize', resize, { passive: true });
    resize();

    const render = (time = 0) => {
      raf = 0;
      if (!visible || document.hidden || !renderer) return;

      const elapsed = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
      lastTime = time;
      const p = scrollState.progress;

      // One scroll-driven scatter and regroup sequence across the full page.
      // The logo disperses once, then reforms and stays assembled.
      const smoothStep = (value) => {
        const t = THREE.MathUtils.clamp(value, 0, 1);
        return t * t * (3 - 2 * t);
      };
      const start = 0.14;
      const peak = 0.48;
      const end = 0.82;
      const scatterAmount = p < start || p > end
        ? 0
        : p <= peak
          ? smoothStep((p - start) / (peak - start))
          : 1 - smoothStep((p - peak) / (end - peak));
      if (
        particlePositionAttribute &&
        particleBasePositions &&
        particleScatterPositions &&
        Math.abs(scatterAmount - previousScatterAmount) > 0.0005
      ) {
        const current = particlePositionAttribute.array;
        for (let i = 0; i < current.length; i++) {
          current[i] = THREE.MathUtils.lerp(particleBasePositions[i], particleScatterPositions[i], scatterAmount);
        }
        particlePositionAttribute.needsUpdate = true;
        // The logo is particle-only: dots form the mark, then scatter and regroup.
        const formed = 1 - scatterAmount;
        if (particleMaterial) particleMaterial.opacity = 0.92;
        previousScatterAmount = scatterAmount;
      }

      // Idle movement is limited to a slow, upright turn around the vertical axis.
      if (!reducedMotion) {
        logoRig.rotation.y += elapsed * 0.22; // Upright rotation around the vertical axis.
        // Keep the emblem upright; rotate only around its vertical axis.
        logoRig.rotation.x = 0;
        logoRig.rotation.z = 0;
        logoRig.position.y = logoBaseY + Math.sin(time * 0.0007) * 0.035;
        dust.rotation.y += elapsed * 0.006;
        stars.rotation.y += elapsed * 0.012;
        stars.rotation.x = Math.sin(time * 0.00012) * 0.018;
      }

      // Fixed, level camera: the emblem turns on its own vertical axis.
      camera.position.x = logoRig.position.x;
      camera.position.y = logoRig.position.y;
      camera.position.z = cameraDistance;
      camera.lookAt(logoRig.position.x, logoRig.position.y, 0);
      renderer.render(scene, camera);
      if (visible && !document.hidden) raf = requestAnimationFrame(render);
    };

    visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !document.hidden) {
        lastTime = 0;
        if (!raf) raf = requestAnimationFrame(render);
      } else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    }, { threshold: 0 });
    visibilityObserver.observe(root);

    handleVisibilityChange = () => {
      if (document.hidden && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (!document.hidden && visible && !raf) {
        lastTime = 0;
        raf = requestAnimationFrame(render);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Native scroll progress replaces the GSAP/ScrollTrigger runtime.
    // This keeps the same scrubbed chapter timing without downloading two
    // additional animation modules on every page.
    updateScrollState = () => {
      if (isGlobalBackground) return;
      const bounds = root.getBoundingClientRect();
      const scrollRange = Math.max(1, bounds.height - window.innerHeight);
      const progress = THREE.MathUtils.clamp(-bounds.top / scrollRange, 0, 1);
      scrollState.progress = progress;
      updateHeroCopy(progress);
    };
    if (!isGlobalBackground && !reducedMotion) {
      addEventListener('scroll', updateScrollState, { passive: true });
      addEventListener('resize', updateScrollState, { passive: true });
      updateScrollState();
    }
    render();
  } catch (error) {
    root.classList.add('nexus-webgl-fallback');
    console.warn('LxA Nexus 3D scene unavailable:', error);
  }

  addEventListener('pagehide', () => {
    if (raf) cancelAnimationFrame(raf);
    resizeObserver?.disconnect();
    visibilityObserver?.disconnect();
    themeObserver?.disconnect();
    if (handleVisibilityChange) document.removeEventListener('visibilitychange', handleVisibilityChange);
    if (updateScrollState) {
      removeEventListener('scroll', updateScrollState);
      removeEventListener('resize', updateScrollState);
    }
    if (handleResize) removeEventListener('resize', handleResize);
    renderer?.dispose();
  }, { once: true });
}
