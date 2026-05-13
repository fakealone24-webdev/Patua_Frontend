/* PATUA cinematic robot — Three.js (global THREE r160).
   Build a brushed-silver/gold procedural robot, mount into any container.
   Exposes window.PatuaRobot.{ build, mount, speech } */
(function (global) {
  const THREE = global.THREE;
  if (!THREE) { console.warn('[PatuaRobot] THREE not loaded'); return; }

  /* ---------- Robot mesh (procedural) ---------- */
  function buildRobot() {
    const root = new THREE.Group();

    const silver = new THREE.MeshStandardMaterial({
      color: 0xb8b3aa, metalness: 0.92, roughness: 0.32,
    });
    const dark = new THREE.MeshStandardMaterial({
      color: 0x1a1820, metalness: 0.85, roughness: 0.4,
    });
    const gold = new THREE.MeshStandardMaterial({
      color: 0xd4b063, metalness: 1, roughness: 0.25,
      emissive: 0x6a4a10, emissiveIntensity: 0.3,
    });
    const glassEye = new THREE.MeshStandardMaterial({
      color: 0xffd9a0, emissive: 0xd4b063, emissiveIntensity: 2.6,
      metalness: 0.2, roughness: 0.1,
    });
    const visor = new THREE.MeshStandardMaterial({
      color: 0x07060c, metalness: 0.3, roughness: 0.05,
    });

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.55, 0.85), silver);
    torso.position.y = 0.2;
    root.add(torso);

    // Chest plate
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.5, 0.06), dark);
    plate.position.set(0, 0.4, 0.45);
    root.add(plate);

    // Chest core (gold glow)
    const core = new THREE.Mesh(new THREE.CircleGeometry(0.11, 32), gold);
    core.position.set(0, 0.4, 0.49);
    root.add(core);

    // Hips
    const hips = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.32, 0.8), dark);
    hips.position.y = -0.7;
    root.add(hips);

    // Head group
    const headG = new THREE.Group();
    headG.position.y = 1.2;
    root.add(headG);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.82, 0.88), silver);
    headG.add(head);

    const visorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.3, 0.06), visor);
    visorMesh.position.set(0, 0.05, 0.43);
    headG.add(visorMesh);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 24), glassEye);
    eye.position.set(0, 0.05, 0.48);
    headG.add(eye);

    // Ear pods
    [-1, 1].forEach((s) => {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 24), dark);
      ear.rotation.z = Math.PI / 2;
      ear.position.set(0.5 * s, 0, 0);
      headG.add(ear);
    });

    // Antenna
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 12), silver);
    ant.position.set(0, 0.55, 0);
    headG.add(ant);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 16), gold);
    tip.position.set(0, 0.78, 0);
    headG.add(tip);

    // Arms (capsule via cylinder + sphere caps)
    const makeArm = (side) => {
      const g = new THREE.Group();
      g.position.set(0.85 * side, 0.5, 0);
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.21, 24, 24), dark);
      g.add(sh);
      const up = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.6, 20), silver);
      up.position.y = -0.4; g.add(up);
      const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 20), dark);
      elbow.position.y = -0.78; g.add(elbow);
      const fa = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.5, 20), silver);
      fa.position.y = -1.08; g.add(fa);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 20), dark);
      hand.position.y = -1.4; g.add(hand);
      return g;
    };
    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);
    root.add(leftArm); root.add(rightArm);

    // Legs
    const makeLeg = (side) => {
      const g = new THREE.Group();
      g.position.set(0.32 * side, -1, 0);
      const up = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.55, 20), silver);
      up.position.y = -0.35; g.add(up);
      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 20), dark);
      knee.position.y = -0.7; g.add(knee);
      const lo = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 20), silver);
      lo.position.y = -1.0; g.add(lo);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.55), dark);
      foot.position.set(0, -1.32, 0.06); g.add(foot);
      return g;
    };
    root.add(makeLeg(-1)); root.add(makeLeg(1));

    return { root, head: headG, leftArm, rightArm, eye, tip };
  }

  /* ---------- Scene + lighting ---------- */
  function buildScene(canvas, opts = {}) {
    const renderer = new THREE.WebGLRenderer({
      canvas, antialias: true, alpha: true, powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    if (opts.fog !== false) scene.fog = new THREE.FogExp2(0x07060c, 0.07);

    // Three-point cinematic lighting
    const key = new THREE.DirectionalLight(0xffd9a0, 2.4); key.position.set(4, 5, 3); scene.add(key);
    const rim = new THREE.DirectionalLight(0x4a3a78, 1.6); rim.position.set(-4, 2.5, -3); scene.add(rim);
    const fill = new THREE.DirectionalLight(0xb6afc2, 0.5); fill.position.set(0, 3, 5); scene.add(fill);
    scene.add(new THREE.AmbientLight(0x14111a, 0.6));

    // Soft env reflections via PMREM of a tinted gradient
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(50, 32, 32),
      new THREE.MeshBasicMaterial({ color: 0x2a1f3a, side: THREE.BackSide }),
    );
    envScene.add(sphere);
    const sun = new THREE.Mesh(new THREE.SphereGeometry(8, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xd4b063 }));
    sun.position.set(15, 10, -10); envScene.add(sun);
    scene.environment = pmrem.fromScene(envScene, 0.04).texture;

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0.5, 6);
    camera.lookAt(0, 0.2, 0);

    return { renderer, scene, camera };
  }

  /* ---------- Particles + light rays ---------- */
  function addAtmosphere(scene) {
    // dust particles
    const N = 180;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos[i*3]   = (Math.random()-0.5)*14;
      pos[i*3+1] = (Math.random()-0.5)*8;
      pos[i*3+2] = (Math.random()-0.5)*8 - 1;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xd4b063, size: 0.045, transparent: true, opacity: 0.55,
      depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(geo, mat);
    scene.add(points);

    // light rays (cones, additive)
    const rays = new THREE.Group();
    rays.position.set(2.5, 4, -1);
    rays.rotation.z = -0.3;
    for (let i = 0; i < 4; i++) {
      const r = new THREE.Mesh(
        new THREE.PlaneGeometry(0.6, 9),
        new THREE.MeshBasicMaterial({
          color: 0xd4b063, transparent: true, opacity: 0.05,
          depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        }),
      );
      r.position.x = i * 0.35 - 0.5;
      r.rotation.z = i * 0.05;
      rays.add(r);
    }
    scene.add(rays);
    return { points, rays };
  }

  /* ---------- Mount helper ---------- */
  function mount(container, options = {}) {
    if (!container) return null;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const opts = Object.assign({
      pose: { y: 0, scale: 1, rotation: 0 },
      cameraZ: 6, cameraY: 0.5,
      enableIntro: true,
      introDuration: 2.5,
      atmosphere: true,
      trackCursor: true,
      onIntroDone: null,
    }, options);

    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;filter:drop-shadow(0 30px 36px rgba(0,0,0,.7));';
    container.style.position = container.style.position || 'relative';
    container.appendChild(canvas);

    const { renderer, scene, camera } = buildScene(canvas, { fog: opts.atmosphere });
    const robot = buildRobot();
    robot.root.scale.setScalar(opts.pose.scale);
    robot.root.position.y = opts.pose.y;
    robot.root.rotation.y = opts.pose.rotation;
    scene.add(robot.root);

    let atm = null;
    if (opts.atmosphere) atm = addAtmosphere(scene);

    const baseCam = { x: 0, y: opts.cameraY, z: opts.cameraZ };
    camera.position.set(baseCam.x - 3, baseCam.y + 1.5, baseCam.z + 4);

    function resize() {
      const w = container.clientWidth, h = container.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    }
    resize();
    const ro = new ResizeObserver(resize); ro.observe(container);

    const pointer = { x: 0, y: 0 };
    if (opts.trackCursor) {
      window.addEventListener('pointermove', (e) => {
        pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
      });
    }

    const start = performance.now();
    let stopped = false;
    const easeIO = (t) => t < 0.5 ? 2*t*t : 1 - Math.pow(-2*t+2, 2)/2;
    let introNotified = false;

    function frame() {
      if (stopped) return;
      const now = performance.now();
      const t = (now - start) / 1000;
      const intro = reduced ? 1 : Math.min(1, opts.enableIntro ? t / opts.introDuration : 1);
      const eased = easeIO(intro);

      // entrance: emerge from below
      const emergeY = THREE.MathUtils.lerp(-2.4, opts.pose.y, eased);
      const idleY = Math.sin(t * 1.2) * 0.06 * intro;
      robot.root.position.y = emergeY + idleY;
      robot.root.rotation.y = THREE.MathUtils.lerp(-0.7, opts.pose.rotation + Math.sin(t*0.4)*0.1*intro, eased);

      // breathing
      const breath = 1 + Math.sin(t*1.6)*0.012*intro;
      robot.root.scale.setScalar(opts.pose.scale * breath);

      // head tracking
      const hx = opts.trackCursor ? pointer.y * 0.25 : 0;
      const hy = opts.trackCursor ? pointer.x * 0.4 : Math.sin(t*0.6)*0.1;
      robot.head.rotation.x += (hx - robot.head.rotation.x) * 0.05;
      robot.head.rotation.y += (hy - robot.head.rotation.y) * 0.05;

      // arm sway
      robot.leftArm.rotation.x = Math.sin(t*1.1)*0.08*intro;
      robot.rightArm.rotation.x = -Math.sin(t*1.1)*0.08*intro;

      // emissive pulse
      robot.eye.material.emissiveIntensity = 1.8 + Math.sin(t*3)*0.6;
      robot.tip.material.emissiveIntensity = 1.0 + Math.sin(t*2.4+1)*0.6;

      // camera dolly + arc + parallax
      const cx = THREE.MathUtils.lerp(baseCam.x - 3, baseCam.x, eased) + pointer.x * 0.25;
      const cy = THREE.MathUtils.lerp(baseCam.y + 1.5, baseCam.y, eased) + pointer.y * 0.15;
      const cz = THREE.MathUtils.lerp(baseCam.z + 4, baseCam.z, eased);
      camera.position.lerp(new THREE.Vector3(cx, cy, cz), 0.08);
      camera.lookAt(0, 0.2, 0);

      if (atm) atm.points.rotation.y = t * 0.02;

      renderer.render(scene, camera);

      if (!introNotified && intro >= 1 && opts.onIntroDone) {
        introNotified = true; opts.onIntroDone();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    // pause when offscreen
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => { stopped = !e.isIntersecting; if (!stopped) requestAnimationFrame(frame); });
    }, { rootMargin: '200px' });
    io.observe(container);

    return {
      destroy() { stopped = true; ro.disconnect(); io.disconnect(); renderer.dispose(); canvas.remove(); },
    };
  }

  /* ---------- Speech cloud ---------- */
  function speech(container, text, opts = {}) {
    const wrap = document.createElement('div');
    wrap.className = 'patua-speech';
    const dx = opts.x || '60%', dy = opts.y || '10%';
    wrap.style.cssText = `position:absolute;left:${dx};top:${dy};z-index:5;pointer-events:none;
      max-width:280px;animation:pSpeechBob 3.6s ease-in-out infinite;`;
    wrap.innerHTML = `
      <svg viewBox="0 0 280 130" style="width:280px;height:130px;filter:drop-shadow(0 16px 24px rgba(0,0,0,.55)) drop-shadow(0 2px 0 rgba(255,255,255,.05));">
        <defs>
          <linearGradient id="cloudFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#f5efe2"/><stop offset="1" stop-color="#d6cdb8"/>
          </linearGradient>
        </defs>
        <g fill="url(#cloudFill)" stroke="rgba(20,17,26,.18)" stroke-width="1">
          <ellipse cx="80" cy="70" rx="52" ry="36"/>
          <ellipse cx="140" cy="55" rx="58" ry="42"/>
          <ellipse cx="200" cy="72" rx="50" ry="34"/>
          <ellipse cx="115" cy="92" rx="40" ry="22"/>
          <ellipse cx="170" cy="92" rx="38" ry="22"/>
          <polygon points="105,118 95,105 122,108"/>
        </g>
      </svg>
      <div class="patua-speech-text" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;
        padding:22px 38px 30px;font-family:'JetBrains Mono',monospace;font-size:11px;letter-spacing:.08em;
        color:#1a1820;text-align:center;line-height:1.55;text-transform:uppercase;font-weight:600;"></div>`;
    container.style.position = container.style.position || 'relative';
    container.appendChild(wrap);

    const target = wrap.querySelector('.patua-speech-text');
    let i = 0;
    const startDelay = opts.delay || 600;
    setTimeout(function tick() {
      target.textContent = text.slice(0, ++i);
      if (i < text.length) setTimeout(tick, 28);
    }, startDelay);

    if (!document.getElementById('patua-speech-style')) {
      const st = document.createElement('style');
      st.id = 'patua-speech-style';
      st.textContent = `@keyframes pSpeechBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}`;
      document.head.appendChild(st);
    }
    return wrap;
  }

  global.PatuaRobot = { build: buildRobot, mount, speech, scene: buildScene, atmosphere: addAtmosphere };
})(window);
