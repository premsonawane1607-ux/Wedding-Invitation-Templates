/* ============================================================
   Three.js background field for the 3D invitation collection.
   Reads <body data-theme="cinematic | floral | modern | mughal">
   and builds a matching scene: gold dust + floating rings /
   arcs / jali lattice. Fails silently if WebGL is unavailable.
   ============================================================ */

import * as THREE from "three";

const canvas = document.getElementById("bg3d");
const themeKey = document.body.dataset.theme || "cinematic";
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- helpers ---------------------------------------- */

function dustTexture(color, stops = [1, 0.55, 0]) {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  const rgb = new THREE.Color(color);
  const r = Math.round(rgb.r * 255);
  const g = Math.round(rgb.g * 255);
  const b = Math.round(rgb.b * 255);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, `rgba(${r},${g},${b},${stops[0]})`);
  grad.addColorStop(0.35, `rgba(${r},${g},${b},${stops[1]})`);
  grad.addColorStop(1, `rgba(${r},${g},${b},${stops[2]})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildDust(config) {
  const count = config.count;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * config.spread;
    positions[i * 3 + 1] = (Math.random() - 0.5) * config.spread * 0.85;
    positions[i * 3 + 2] = Math.random() * 10 - 7;
    phases[i] = Math.random() * Math.PI * 2;
    speeds[i] = 0.15 + Math.random() * 0.55;
  }

  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const material = new THREE.PointsMaterial({
    size: config.size,
    map: dustTexture(config.color),
    transparent: true,
    opacity: config.opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geometry, material);
  points.userData = { positions, phases, speeds, spread: config.spread };
  return points;
}

/* ---------- per-theme object groups ------------------------ */

function cinematicObjects() {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: 0xdcb87f,
    transparent: true,
    opacity: 0.42,
  });

  const outer = new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.008, 3, 220), mat);
  outer.rotation.set(1.18, 0.3, 0);

  const inner = new THREE.Mesh(
    new THREE.TorusGeometry(3.1, 0.006, 3, 200),
    mat.clone()
  );
  inner.material.opacity = 0.26;
  inner.rotation.set(-0.55, 0.95, 0.45);

  group.add(outer, inner);
  group.position.set(0, 0.2, -2.4);
  return group;
}

function floralObjects() {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: 0xbe9a4c,
    transparent: true,
    opacity: 0.5,
  });

  const ringA = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.035, 12, 150), mat);
  const ringB = new THREE.Mesh(
    new THREE.TorusGeometry(2.5, 0.035, 12, 150),
    mat.clone()
  );
  ringB.material.opacity = 0.38;
  ringB.rotation.x = Math.PI / 2.15;
  ringB.position.x = 1.35;

  group.add(ringA, ringB);
  group.position.set(0, 0.25, -2.6);
  return group;
}

function modernObjects() {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: 0xe8b9a6,
    transparent: true,
    opacity: 0.3,
  });

  for (let i = 0; i < 3; i++) {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(3.4 + i * 0.55, 0.006, 3, 180, Math.PI * 1.15),
      mat.clone()
    );
    arc.material.opacity = 0.32 - i * 0.07;
    arc.rotation.set(0.35 + i * 0.32, i * 0.5, 0.2 - i * 0.2);
    group.add(arc);
  }

  group.position.set(0, 0.1, -2.4);
  return group;
}

function mughalObjects() {
  const group = new THREE.Group();

  const lattice = new THREE.LineSegments(
    new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(2.9, 1)),
    new THREE.LineBasicMaterial({
      color: 0xdcb267,
      transparent: true,
      opacity: 0.2,
    })
  );

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(4.1, 0.008, 3, 210),
    new THREE.MeshBasicMaterial({
      color: 0xdcb267,
      transparent: true,
      opacity: 0.34,
    })
  );
  ring.rotation.set(1.3, 0.2, 0.4);

  group.add(lattice, ring);
  group.position.set(0, 0.15, -2.5);
  return group;
}

const THEMES = {
  cinematic: {
    fog: 0x04151b,
    dust: { count: 900, color: 0xffd9a0, size: 0.075, spread: 22, opacity: 0.85 },
    build: cinematicObjects,
    spin: 0.055,
  },
  floral: {
    fog: 0xf6ecdb,
    dust: { count: 520, color: 0xd9b978, size: 0.08, spread: 20, opacity: 0.6 },
    build: floralObjects,
    spin: 0.08,
  },
  modern: {
    fog: 0x1b1119,
    dust: { count: 650, color: 0xf3d3c6, size: 0.07, spread: 21, opacity: 0.7 },
    build: modernObjects,
    spin: 0.04,
  },
  mughal: {
    fog: 0x031a14,
    dust: { count: 820, color: 0xf0cd8f, size: 0.072, spread: 22, opacity: 0.8 },
    build: mughalObjects,
    spin: 0.05,
  },
};

/* ---------- scene setup ------------------------------------ */

let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
} catch (error) {
  if (canvas) canvas.style.display = "none";
}

if (renderer) {
  const config = THEMES[themeKey] || THEMES.cinematic;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.setClearAlpha(0);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(config.fog, 0.028);

  const camera = new THREE.PerspectiveCamera(
    46,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );
  camera.position.set(0, 0, 9.2);

  const dust = buildDust(config.dust);
  scene.add(dust);

  const group = config.build();
  scene.add(group);

  /* pointer parallax */
  const pointer = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };
  if (!reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    window.addEventListener(
      "pointermove",
      (event) => {
        target.x = (event.clientX / window.innerWidth - 0.5) * 2;
        target.y = (event.clientY / window.innerHeight - 0.5) * 2;
      },
      { passive: true }
    );
  }

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);

  const clock = new THREE.Clock();
  const dustPositions = dust.userData.positions;
  const dustPhases = dust.userData.phases;
  const dustSpeeds = dust.userData.speeds;
  const spread = dust.userData.spread;
  let visible = true;

  document.addEventListener("visibilitychange", () => {
    visible = !document.hidden;
    if (visible) clock.getDelta();
  });

  function animateDust(elapsed) {
    const half = spread / 2;
    for (let i = 0; i < dustPhases.length; i++) {
      const index = i * 3;
      dustPositions[index] += Math.sin(elapsed * 0.4 + dustPhases[i]) * 0.0009;
      dustPositions[index + 1] += dustSpeeds[i] * 0.0022;
      if (dustPositions[index + 1] > half) dustPositions[index + 1] = -half;
      if (dustPositions[index] > half) dustPositions[index] = -half;
      if (dustPositions[index] < -half) dustPositions[index] = half;
    }
    dust.geometry.attributes.position.needsUpdate = true;
  }

  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;

    if (reduceMotion) {
      renderer.render(scene, camera);
      return;
    }

    const delta = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    pointer.x += (target.x - pointer.x) * 0.045;
    pointer.y += (target.y - pointer.y) * 0.045;

    group.rotation.y += delta * config.spin;
    group.rotation.x = Math.sin(elapsed * 0.18) * 0.16;
    group.rotation.z = Math.cos(elapsed * 0.13) * 0.05;

    camera.position.x = pointer.x * 0.7;
    camera.position.y = -pointer.y * 0.45;
    camera.lookAt(0, 0, 0);

    animateDust(elapsed);
    renderer.render(scene, camera);
  }

  frame();
}
