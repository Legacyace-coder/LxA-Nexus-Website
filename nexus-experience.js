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

    // LxA Nexus: ideas become products, products connect to systems, and people learn to build.
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    scene.add(new THREE.HemisphereLight(0xe7dfcf, 0x211d17, 1.45));
    const keyLight = new THREE.DirectionalLight(0xffe0ad, 3.0);
    keyLight.position.set(-3.8, 6.5, 5.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
    keyLight.shadow.camera.left = -7; keyLight.shadow.camera.right = 7;
    keyLight.shadow.camera.top = 7; keyLight.shadow.camera.bottom = -7;
    keyLight.shadow.bias = -0.00025; scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0x9d8765, 1.1);
    fillLight.position.set(4, 1.5, -4); scene.add(fillLight);

    const gold = new THREE.MeshStandardMaterial({color:0xc3a36b,metalness:0.78,roughness:0.28});
    const goldLight = new THREE.MeshStandardMaterial({color:0xe0c58f,metalness:0.52,roughness:0.36});
    const dark = new THREE.MeshStandardMaterial({color:0x26231e,metalness:0.62,roughness:0.38});
    const screen = new THREE.MeshStandardMaterial({color:0x10110f,metalness:0.18,roughness:0.48});
    const pale = new THREE.MeshStandardMaterial({color:0xd9d0bd,metalness:0.12,roughness:0.62});
    const muted = new THREE.MeshStandardMaterial({color:0x746b5b,metalness:0.25,roughness:0.58});

    const studio = new THREE.Group(); scene.add(studio);
    const ideaGroup = new THREE.Group(), productGroup = new THREE.Group();
    const systemsGroup = new THREE.Group(), learningGroup = new THREE.Group();
    studio.add(ideaGroup,productGroup,systemsGroup,learningGroup);
    const box = (group,size,material,pos,rot=[0,0,0]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(...size),material);
      m.position.set(...pos); m.rotation.set(...rot); m.castShadow=true; m.receiveShadow=true; group.add(m); return m;
    };
    const line = (group,a,b,material,r=0.012) => {
      const from=new THREE.Vector3(...a), to=new THREE.Vector3(...b), delta=new THREE.Vector3().subVectors(to,from);
      const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,delta.length(),8),material);
      m.position.copy(from).add(to).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()); group.add(m); return m;
    };
    const node = (group,pos,size=0.12,material=goldLight) => {
      const m=new THREE.Mesh(new THREE.IcosahedronGeometry(size,1),material);
      m.position.set(...pos); m.castShadow=true; group.add(m); return m;
    };

    // Raw idea: one precise object with a few points of possibility.
    const ideaCore=box(ideaGroup,[0.82,0.82,0.82],gold,[1.7,0.05,0],[0.35,0.48,0.18]);
    box(ideaGroup,[0.48,0.48,0.48],dark,[1.7,0.05,0.02],[0.35,0.48,0.18]);
    [[0.35,1.25,0.1],[2.9,1.05,-0.25],[0.2,-1.1,0.1],[3,-0.95,-0.2]].forEach((p,i)=>{
      line(ideaGroup,[1.7,0.05,0],p,muted,0.009); node(ideaGroup,p,i%2?0.075:0.11,i%2?gold:goldLight);
    });

    // Digital product: a crafted interface with clear hierarchy and real content structure.
    const product=new THREE.Group(); productGroup.add(product); product.position.set(1.78,0.02,0);
    box(product,[3.05,2.28,0.18],gold,[0,0,0]);
    box(product,[2.94,2.17,0.16],dark,[0,0,0.105]);
    box(product,[2.82,2.04,0.035],screen,[0,0,0.205]);
    box(product,[2.55,0.075,0.025],muted,[0,0.78,0.235]);
    [-1.19,-1.04,-0.89].forEach((x,i)=>node(product,[x,0.78,0.26],0.035,i===0?gold:muted));
    box(product,[1.14,0.82,0.035],dark,[-0.76,0.12,0.245]);
    box(product,[0.84,0.11,0.025],goldLight,[-0.82,0.39,0.27]);
    [-0.9,-1.03,-1.08].forEach((x,i)=>box(product,[0.62-i*0.08,0.05,0.02],muted,[x,0.19-i*0.13,0.27]));
    box(product,[0.68,0.48,0.035],gold,[0.82,0.28,0.245]);
    box(product,[0.48,0.055,0.02],pale,[0.82,0.28,0.27]);
    box(product,[0.38,0.045,0.02],pale,[0.82,0.13,0.27]);
    box(product,[0.48,0.055,0.02],muted,[0.82,0,0.27]);
    box(product,[0.68,0.48,0.035],dark,[0.82,-0.48,0.245]);
    box(product,[0.48,0.055,0.02],goldLight,[0.82,-0.38,0.27]);
    box(product,[0.38,0.045,0.02],muted,[0.82,-0.54,0.27]);
    box(product,[1,0.08,0.62],dark,[0,-1.22,0.03]);
    box(product,[0.44,0.035,0.12],gold,[0,-1.17,0.18]);

    // Connected infrastructure and security: a network with a visible protective centre.
    const pts=[[0.45,0.92,-0.05],[1.75,1.18,-0.12],[3.02,0.72,-0.08],[0.45,-0.72,-0.05],[1.78,-1.02,-0.12],[3.02,-0.62,-0.08]];
    [[0,1],[1,2],[0,3],[1,4],[2,5],[3,4],[4,5],[0,4],[2,4]].forEach(([i,j])=>line(systemsGroup,pts[i],pts[j],muted,0.014));
    pts.forEach((p,i)=>node(systemsGroup,p,i===1||i===4?0.17:0.12,i===1||i===4?gold:goldLight));
    const shieldShape=new THREE.Shape();
    shieldShape.moveTo(0,0.52); shieldShape.lineTo(0.43,0.34); shieldShape.lineTo(0.36,-0.18);
    shieldShape.lineTo(0,-0.55); shieldShape.lineTo(-0.36,-0.18); shieldShape.lineTo(-0.43,0.34); shieldShape.closePath();
    const shield=new THREE.Mesh(new THREE.ExtrudeGeometry(shieldShape,{depth:0.12,bevelEnabled:true,bevelSegments:2,bevelSize:0.035,bevelThickness:0.035}),gold);
    shield.position.set(1.77,-0.02,0.12); shield.castShadow=true; systemsGroup.add(shield);
    line(systemsGroup,[1.77,0.16,0.28],[1.77,-0.2,0.28],screen,0.025);
    line(systemsGroup,[1.77,-0.2,0.28],[1.98,-0.02,0.28],screen,0.025);

    // Learning: code becomes a sequence of tangible building blocks.
    const codePanel=new THREE.Group(); learningGroup.add(codePanel); codePanel.position.set(1.8,0,0);
    box(codePanel,[2.6,1.82,0.13],dark,[0,0,0]);
    box(codePanel,[2.48,1.7,0.04],screen,[0,0,0.09]);
    [[-0.82,-0.56,1.15],[-0.56,-0.15,0.82],[-0.3,-0.72,1.42],[-0.04,-0.24,0.96],[0.22,-0.62,1.24]].forEach(([y,x,w],i)=>{
      box(codePanel,[w,0.065,0.025],i===0?gold:muted,[x,y,0.13]);
      box(codePanel,[w*0.56,0.045,0.02],goldLight,[x-w*0.28,y-0.12,0.14]);
    });
    const skillBlocks=new THREE.Group(); learningGroup.add(skillBlocks);
    [[0.65,0.42,0.3],[0.92,0.68,0.42],[1.18,0.94,0.54]].forEach(([x,y,h],i)=>{
      box(skillBlocks,[0.24,h,0.24],i===2?gold:dark,[x,y-0.5,0.35]);
      box(skillBlocks,[0.28,0.035,0.28],goldLight,[x,y-0.5+h/2,0.35]);
    });

    const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0x11100d,metalness:0.08,roughness:0.92}));
    floor.rotation.x=-Math.PI/2; floor.position.y=-2.1; floor.receiveShadow=true; scene.add(floor);
    const smooth=(a,b,x)=>{const t=THREE.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
    const setOpacity=(group,opacity)=>{
      group.traverse(o=>{
        if(!o.isMesh)return;
        const mats=Array.isArray(o.material)?o.material:[o.material];
        mats.forEach(m=>{if(m.userData.baseOpacity===undefined)m.userData.baseOpacity=m.opacity;m.transparent=true;m.opacity=m.userData.baseOpacity*opacity;m.depthWrite=opacity>0.96;});
      });
    };
    const animateStory=p=>{
      const idea=1-smooth(0.08,0.34,p);
      const productFade=smooth(0.05,0.25,p)*(1-smooth(0.48,0.68,p)*0.58);
      const systems=smooth(0.34,0.58,p)*(1-smooth(0.72,0.9,p)*0.25);
      const learning=smooth(0.68,0.94,p);
      setOpacity(ideaGroup,idea); setOpacity(productGroup,productFade);
      setOpacity(systemsGroup,systems); setOpacity(learningGroup,learning);
      ideaGroup.position.x=-0.12*smooth(0.08,0.34,p);
      ideaCore.rotation.y=0.48+p*1.1;
      product.rotation.y=-0.12+smooth(0.08,0.45,p)*0.12;
      product.position.y=0.02+Math.sin(p*Math.PI)*0.07;
      systemsGroup.rotation.y=-0.08+smooth(0.36,0.9,p)*0.18;
      learningGroup.rotation.y=0.12-smooth(0.68,1,p)*0.12;
      codePanel.rotation.y=-0.08+Math.sin(p*Math.PI)*0.08;
      skillBlocks.rotation.z=-0.08+p*0.12;
    };
    studio.position.x=mobile?0.18:0.78; studio.scale.setScalar(mobile?0.72:1);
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
        if (heading) gsap.fromTo(heading, { y: 18, skewY: 1.5 }, { y: 0, skewY: 0, duration: 0.48, ease: 'power3.out', overwrite: true });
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
          scrub: 0.55,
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
        portal.rotation.y = -0.12 + p * 0.22 + pointerX * 0.35;
        portal.rotation.x = pointerY * 0.16;
        portal.position.y = -0.04 + Math.sin(p * Math.PI) * 0.055;
        camera.position.x += ((mobile ? 0.15 : 0.2) + pointerX * 0.8 - camera.position.x) * 0.018;
        camera.position.y += (0.08 - pointerY * 0.6 - camera.position.y) * 0.018;
        camera.position.z = 9.0 - p * 1.25 - Math.sin(p * Math.PI) * 0.35;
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
